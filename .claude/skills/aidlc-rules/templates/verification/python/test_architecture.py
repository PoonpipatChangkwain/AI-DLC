"""Architecture tests that import-linter contracts cannot express.

Generated from the approved Application Design. Changing this file weakens a
guardrail: it is locked in environment.lock.json.
"""

import ast
from pathlib import Path

PACKAGE = Path(__file__).resolve().parents[2] / "src" / "reconcile"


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
