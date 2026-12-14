"""Architecture tests that import-linter contracts cannot express.

Generated from the approved Application Design. Changing this file weakens a
guardrail: it is locked in environment.lock.json.
"""

import ast
from pathlib import Path

PACKAGE = Path(__file__).resolve().parents[2] / "src" / "reconcile"
ROOT = PACKAGE.name
# Feature modules from dependency-map.md §3. Each exposes only its public interface.
FEATURES = PACKAGE / "features"
PUBLIC = {"api"}  # public submodule name(s) of a feature
FEATURE_SUBMODULE_DEPTH = 4  # <root>.features.<name>.<submodule>


def _modules(layer: str) -> list[Path]:
    return sorted((PACKAGE / layer).rglob("*.py"))


def test_domain_has_no_io_calls() -> None:
    """Domain code must not open files, sockets or processes directly."""
    banned = {"open", "exec", "eval", "__import__"}
    offenders = []
    for path in _modules("domain"):
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if (
                isinstance(node, ast.Call)
                and isinstance(node.func, ast.Name)
                and node.func.id in banned
            ):
                offenders.append(f"{path.name}:{node.lineno} {node.func.id}()")
    assert not offenders, (
        "Domain must stay pure. Move I/O to infrastructure behind an "
        f"application interface: {offenders}"
    )


def test_money_layers_never_use_float() -> None:
    """Money is Decimal end to end: no float() calls or float annotations."""
    offenders = []
    for path in _modules("domain") + _modules("application"):
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if isinstance(node, ast.Name) and node.id == "float":
                offenders.append(f"{path.name}:{node.lineno}")
    assert not offenders, (
        "Use decimal.Decimal for money, never float. Convert external values "
        f"at the boundary with Decimal(str(value)): {offenders}"
    )


def test_application_ports_are_protocols() -> None:
    """Every module in application/interfaces defines typing.Protocol classes only."""
    for path in _modules("application/interfaces"):
        tree = ast.parse(path.read_text(encoding="utf-8"))
        for node in tree.body:
            if isinstance(node, ast.ClassDef):
                bases = {ast.unparse(b) for b in node.bases}
                assert bases & {"Protocol", "typing.Protocol"}, (
                    f"{path.name}:{node.lineno} {node.name} must be a Protocol; "
                    "concrete adapters belong in infrastructure."
                )


def _imported_modules(tree: ast.AST) -> list[tuple[int, str]]:
    found = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            found += [(node.lineno, a.name) for a in node.names]
        elif isinstance(node, ast.ImportFrom) and node.module and node.level == 0:
            found.append((node.lineno, node.module))
            found += [(node.lineno, f"{node.module}.{a.name}") for a in node.names]
    return found


def test_features_used_only_through_public_interface() -> None:
    """Outside a feature, import only `<root>.features.<name>` or its public API."""
    if not FEATURES.is_dir():
        return  # layers-only project (dependency-map.md granularity)
    names = {
        p.name for p in FEATURES.iterdir() if p.is_dir() and not p.name.startswith("_")
    }
    offenders = []
    for path in sorted(PACKAGE.rglob("*.py")):
        parts = path.relative_to(PACKAGE).parts
        own = parts[1] if parts[0] == "features" and len(parts) > 1 else None
        tree = ast.parse(path.read_text(encoding="utf-8"))
        for line, mod in _imported_modules(tree):
            bits = mod.split(".")
            if bits[:2] != [ROOT, "features"] or len(bits) < FEATURE_SUBMODULE_DEPTH:
                continue  # not a feature, or the feature package itself
            feature, sub = bits[2], bits[3]
            if feature in names and feature != own and sub not in PUBLIC:
                offenders.append(f"{path.relative_to(PACKAGE)}:{line} imports {mod}")
    assert not offenders, (
        "Use another feature only through its public interface "
        f"(`{ROOT}.features.<name>.api`), never its internals: {offenders}"
    )
