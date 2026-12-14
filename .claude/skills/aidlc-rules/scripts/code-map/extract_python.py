"""Python import graph for the code map (uses grimp, installed with import-linter).

  python extract_python.py --src src --package mypkg [--depth 2] --out graph.json   (run from the repo root)

Modules are collapsed to --depth levels below the package (depth 1 = layers, 2 = one
level inside). Every edge carries file:line evidence of one real import and a count.
"""
import argparse, json, pathlib, sys
from collections import defaultdict

ap = argparse.ArgumentParser()
ap.add_argument("--src", required=True); ap.add_argument("--package", required=True)
ap.add_argument("--depth", type=int, default=2); ap.add_argument("--out", required=True)
a = ap.parse_args()
src = pathlib.Path(a.src).resolve(); sys.path.insert(0, str(src))
import grimp  # noqa: E402

g = grimp.build_graph(a.package)
cut = lambda m: ".".join(m.split(".")[: a.depth + 1])

def path_of(mod):
    base = src.joinpath(*mod.split("."))
    for p in (base / "__init__.py", base.with_suffix(".py")):
        if p.exists(): return p
    return None

ROOT = pathlib.Path.cwd().resolve()
def rel(p):
    try: return str(p.resolve().relative_to(ROOT)).replace("\\", "/")
    except ValueError: return str(p)

nodes, members = {}, defaultdict(list)
for m in g.modules:
    if m == a.package: continue
    members[cut(m)].append(m)
for nid, mods in members.items():
    p = path_of(nid); lines = sum(len(pp.read_text(encoding="utf-8").splitlines()) for pp in map(path_of, mods) if pp)
    parts = nid.split(".")
    nodes[nid] = {"kind": "package" if p and p.name == "__init__.py" else "module", "label": parts[-1],
                  "group": parts[1] if len(parts) > 1 else parts[0],
                  "facts": {"file": rel(p.parent if p and p.name == "__init__.py" else p) if p else nid,
                            "modules": len(mods), "lines of code": lines}}

agg = defaultdict(list)
for imp in g.modules:
    for imd in g.find_modules_directly_imported_by(imp):
        a1, b1 = cut(imp), cut(imd)
        if a1 == b1 or a1 not in nodes or b1 not in nodes: continue
        for d in g.get_import_details(importer=imp, imported=imd):
            p = path_of(imp); agg[(a1, b1)].append(f"{rel(p) if p else imp}:{d['line_number']}")
edges = [{"from": x, "to": y, "rel": f"imports ({len(ev)})", "evidence": ev[0] + (f" (+{len(ev)-1} more)" if len(ev) > 1 else "")}
         for (x, y), ev in sorted(agg.items())]
touched = {e["from"] for e in edges} | {e["to"] for e in edges}
for k in [k for k, v in nodes.items() if v["facts"]["lines of code"] == 0 and k not in touched]:
    del nodes[k]  # empty package __init__ with nothing pointing at it
json.dump({"source": f"python imports of {a.package} (depth {a.depth})", "nodes": nodes, "edges": edges},
          open(a.out, "w"), indent=2, ensure_ascii=False)
print(f"{len(nodes)} nodes, {len(edges)} edges -> {a.out}")
