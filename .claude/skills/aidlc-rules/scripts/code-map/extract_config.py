"""Config / infrastructure graph for the code map (needs PyYAML).

  python extract_config.py [--root .] --out graph.json

Reads Kubernetes manifests, docker-compose files, Dockerfiles and scripts (py/sh/js/ts)
and links them by what they reference: Service selectors, URLs in env, ConfigMap/Secret
refs, volumes, Ingress backends, compose depends_on, images, kubectl targets, port-forwards.
Every edge carries the file:line where the reference was found. Nothing is inferred
from names alone except where a script literally names a workload or service.
"""
import argparse, json, pathlib, re
import yaml

ap = argparse.ArgumentParser(); ap.add_argument("--root", default="."); ap.add_argument("--out", required=True)
a = ap.parse_args(); root = pathlib.Path(a.root).resolve()
SKIP = {".git", "node_modules", ".venv", "venv", "aidlc-docs", ".claude", "__pycache__", "dist", "build", ".github"}
WORKLOADS = {"Deployment", "StatefulSet", "DaemonSet", "Job", "CronJob", "ReplicaSet", "Pod"}
GROUP = {**{k: "workload" for k in WORKLOADS}, "Service": "network", "Ingress": "network", "ConfigMap": "config",
         "Secret": "config", "PersistentVolumeClaim": "storage", "hostPath": "storage", "RuntimeClass": "runtime",
         "compose": "workload", "Dockerfile": "build", "script": "scripts", "image": "build"}
nodes, edges = {}, []

def files(*pats):
    for pat in pats:
        for p in sorted(root.rglob(pat)):
            if p.is_file() and not (set(p.relative_to(root).parts) & SKIP): yield p
def rel(p): return str(p.relative_to(root)).replace("\\", "/")
def line_of(p, needle):
    for i, l in enumerate(p.read_text(encoding="utf-8", errors="replace").splitlines(), 1):
        if needle and needle in l: return f"{rel(p)}:{i}"
    return rel(p)
def doc_line(p, kind, name):
    """Line of `name: <name>` inside the YAML document whose kind is <kind>."""
    lines = p.read_text(encoding="utf-8", errors="replace").splitlines(); in_doc = False
    for i, l in enumerate(lines, 1):
        if l.startswith("---"): in_doc = False
        if re.match(rf"^kind:\s*{kind}\s*$", l): in_doc = True
        if in_doc and re.match(rf"^\s+name:\s*{re.escape(name)}\s*$", l): return f"{rel(p)}:{i}"
    return line_of(p, f"name: {name}")
def node(nid, kind, label, **facts):
    n = nodes.setdefault(nid, {"kind": kind, "label": label, "group": GROUP.get(kind, "other"), "facts": {}})
    n["facts"].update({k: v for k, v in facts.items() if v not in (None, [], {}, "")}); return nid
def edge(x, y, rel_, ev): edges.append({"from": x, "to": y, "rel": rel_, "evidence": ev})
URL = re.compile(r"https?://([a-z0-9][a-z0-9-]*)(?:\.[a-z0-9.-]+)?:(\d+)")

# ---------- Kubernetes ----------
docs = []
for p in files("*.yaml", "*.yml"):
    try: ds = [d for d in yaml.safe_load_all(p.read_text(encoding="utf-8")) if isinstance(d, dict)]
    except yaml.YAMLError: continue
    docs += [(p, d) for d in ds if "apiVersion" in d and "kind" in d and "metadata" in d]

def pod_spec(d):
    s = d.get("spec") or {}
    if d["kind"] == "CronJob": s = ((s.get("jobTemplate") or {}).get("spec") or {})
    if d["kind"] == "Pod": return s, d["metadata"].get("labels") or {}
    t = s.get("template") or {}
    return t.get("spec") or {}, (t.get("metadata") or {}).get("labels") or {}

workloads, services = {}, {}
for p, d in docs:
    k, name = d["kind"], d["metadata"]["name"]; nid = f"{k}/{name}"
    if k in WORKLOADS:
        spec, labels = pod_spec(d); cs = spec.get("containers") or []
        c0 = cs[0] if cs else {}
        node(nid, k, name, file=doc_line(p, k, name), image=c0.get("image"), replicas=(d.get("spec") or {}).get("replicas"),
             strategy=((d.get("spec") or {}).get("strategy") or {}).get("type"), labels=labels, args=c0.get("args"),
             command=c0.get("command"), ports=[x.get("containerPort") for c in cs for x in c.get("ports") or []],
             gpu=any("nvidia.com/gpu" in str((c.get("resources") or {}).get("limits")) for c in cs) or None)
        workloads[nid] = labels
        if spec.get("runtimeClassName"):
            edge(nid, node(f"RuntimeClass/{spec['runtimeClassName']}", "RuntimeClass", spec["runtimeClassName"]), "runs with", line_of(p, "runtimeClassName"))
        for c in cs:
            for e in c.get("env") or []:
                v = str(e.get("value", ""))
                for m in URL.finditer(v): edge(nid, f"Service/{m.group(1)}", f"calls :{m.group(2)} ({e['name']})", line_of(p, v))
                ref = (e.get("valueFrom") or {})
                for rk, kind in (("configMapKeyRef", "ConfigMap"), ("secretKeyRef", "Secret")):
                    if ref.get(rk): edge(nid, node(f"{kind}/{ref[rk]['name']}", kind, ref[rk]["name"]), f"reads {e['name']}", line_of(p, ref[rk]["name"]))
            for ef in c.get("envFrom") or []:
                for rk, kind in (("configMapRef", "ConfigMap"), ("secretRef", "Secret")):
                    if ef.get(rk): edge(nid, node(f"{kind}/{ef[rk]['name']}", kind, ef[rk]["name"]), "loads env from", line_of(p, ef[rk]["name"]))
        for v in spec.get("volumes") or []:
            if "hostPath" in v:
                hp = v["hostPath"]["path"]; edge(nid, node(f"host:{hp}", "hostPath", hp), "mounts", line_of(p, hp))
            for vk, kind, key in (("configMap", "ConfigMap", "name"), ("secret", "Secret", "secretName"), ("persistentVolumeClaim", "PersistentVolumeClaim", "claimName")):
                if vk in v and v[vk].get(key): edge(nid, node(f"{kind}/{v[vk][key]}", kind, v[vk][key]), "mounts", line_of(p, v[vk][key]))
    elif k == "Service":
        services[nid] = d
        node(nid, k, name, file=doc_line(p, k, name), type=(d.get("spec") or {}).get("type", "ClusterIP"),
             ports=[x.get("port") for x in (d.get("spec") or {}).get("ports") or []], selector=(d.get("spec") or {}).get("selector"))
    elif k == "Ingress":
        node(nid, k, name, file=doc_line(p, k, name))
        for m in re.finditer(r"name:\s*([a-z0-9-]+)", yaml.safe_dump((d.get("spec") or {}).get("rules") or [])):
            if f"Service/{m.group(1)}" in [f"Service/{x['metadata']['name']}" for _, x in docs if x["kind"] == "Service"]:
                edge(nid, f"Service/{m.group(1)}", "routes to", line_of(p, m.group(1)))
    elif k in ("ConfigMap", "Secret", "RuntimeClass", "PersistentVolumeClaim"):
        node(nid, k, name, file=doc_line(p, k, name))
        if k == "ConfigMap":
            for key, val in (d.get("data") or {}).items():
                for m in URL.finditer(str(val)): edge(nid, f"Service/{m.group(1)}", f"points to :{m.group(2)} ({key})", line_of(p, m.group(0)))
                # Prometheus kubernetes_sd: jobs that keep pods by app label
                for job in re.split(r"\n\s*- job_name:", str(val))[1:]:
                    jm = re.search(r"__meta_kubernetes_pod_label_app\]\s*\n\s*regex:\s*\(?([a-z0-9|-]+)\)?", job)
                    if jm: nodes[nid]["facts"].setdefault("scrapes app labels", []).extend(jm.group(1).split("|"))

for sid, d in services.items():
    sel = (d.get("spec") or {}).get("selector") or {}
    for wid, labels in workloads.items():
        if sel and all(labels.get(k) == v for k, v in sel.items()):
            edge(sid, wid, "selects", nodes[sid]["facts"]["file"])
for cid, n in list(nodes.items()):
    for app in n["facts"].get("scrapes app labels", []):
        for wid, labels in workloads.items():
            if labels.get("app") == app: edge(cid, wid, f"scrape config targets app={app}", n["facts"]["file"])

# ---------- docker-compose ----------
for p in [*files("docker-compose*.yml", "docker-compose*.yaml", "compose.yml", "compose.yaml")]:
    d = yaml.safe_load(p.read_text(encoding="utf-8")) or {}
    for name, s in (d.get("services") or {}).items():
        nid = node(f"compose/{name}", "compose", name, file=line_of(p, f"{name}:"), image=s.get("image"),
                   ports=s.get("ports"), command=s.get("command"))
        dep = s.get("depends_on") or []
        for x in (dep if isinstance(dep, list) else list(dep)): edge(nid, f"compose/{x}", "depends_on", line_of(p, x))
        env = s.get("environment") or {}
        for k, v in (env.items() if isinstance(env, dict) else (e.split("=", 1) + [""])[:2] for e in env):
            for m in URL.finditer(str(v)): edge(nid, f"compose/{m.group(1)}", f"calls :{m.group(2)} ({k})", line_of(p, str(v)))
        for v in s.get("volumes") or []:
            hp = (v.split(":")[0] if isinstance(v, str) else v.get("source", ""))
            if hp.startswith((".", "/", "~")): edge(nid, node(f"host:{hp}", "hostPath", hp), "mounts", line_of(p, hp))
        b = s.get("build")
        if b:
            ctx = b if isinstance(b, str) else b.get("context", ".")
            df = (p.parent / ctx / ("Dockerfile" if isinstance(b, str) else b.get("dockerfile", "Dockerfile"))).resolve()
            if df.exists(): edge(nid, f"Dockerfile:{rel(df)}", "builds from", line_of(p, "build"))

# ---------- Dockerfiles ----------
for p in [*files("Dockerfile"), *files("*.Dockerfile"), *files("Dockerfile.*")]:
    t = p.read_text(encoding="utf-8", errors="replace"); m = re.search(r"^FROM\s+(\S+)", t, re.M)
    nid = node(f"Dockerfile:{rel(p)}", "Dockerfile", rel(p), file=rel(p), base=m.group(1) if m else None)

# ---------- scripts ----------
known = {nid.split("/", 1)[1]: nid for nid in nodes if nid.split("/")[0] in WORKLOADS | {"Service", "compose"}}
pf, serves, scripts = {}, {}, []
for p in [*files("*.py"), *files("*.sh"), *files("*.js"), *files("*.ts"), *files("*.mjs")]:
    if p.name.startswith("extract_") or p.suffix in (".ts",) and p.name.endswith(".d.ts"): continue
    t = p.read_text(encoding="utf-8", errors="replace"); scripts.append((p, t))
    for m in re.finditer(r"port-forward\W+(?:svc|service)/([a-z0-9-]+)\W+[^\n]*?(\d{2,5}):\d{2,5}", t): pf[int(m.group(2))] = m.group(1)
    for m in re.finditer(r"port-forward\W+(?:svc|service)/([a-z0-9-]+)\W+[^\n]*?\{?(\w+)\}?:\d{2,5}", t):
        v = re.search(rf"\b{m.group(2)}\s*=\s*(\d{{2,5}})\b", t)
        if v: pf[int(v.group(1))] = m.group(1)
    for m in re.finditer(r"(\w*PORT)\W+[^\n]*?\"(\d{4,5})\"", t):
        if re.search(r"uvicorn\.run|app\.listen|\.serve\(|http\.server", t): serves[int(m.group(2))] = f"script:{rel(p)}"
for p, t in scripts:
    sid = f"script:{rel(p)}"; found = False
    def add(to, r_, needle):
        global found
        node(sid, "script", rel(p), file=rel(p)); edge(sid, to, r_, line_of(p, needle)); found = True
    for m in re.finditer(r"(?:svc|service)/([a-z0-9-]+)", t):
        if f"Service/{m.group(1)}" in nodes: add(f"Service/{m.group(1)}", "kubectl … svc", m.group(0))
    for m in re.finditer(r"(?:deployment|deploy|statefulset|daemonset)/([a-z0-9-]+)", t, re.I):
        for k in ("Deployment", "StatefulSet", "DaemonSet"):
            if f"{k}/{m.group(1)}" in nodes: add(f"{k}/{m.group(1)}", "kubectl … workload", m.group(0))
    for m in re.finditer(r"[\"']([a-z0-9][a-z0-9-]{3,})[\"']", t):
        nid = known.get(m.group(1))
        if nid and nid.startswith(tuple(WORKLOADS)): add(nid, "names this workload", m.group(0))
    for m in re.finditer(r"localhost:(\d{2,5})", t):
        port = int(m.group(1))
        if port in serves and serves[port] != sid: add(serves[port], f"calls localhost:{port} (served by this script)", m.group(0))
        elif port in pf and "port-forward" not in t: add(f"Service/{pf[port]}", f"calls localhost:{port} (port-forward of svc/{pf[port]})", m.group(0))
    for m in URL.finditer(t):
        if f"Service/{m.group(1)}" in nodes: add(f"Service/{m.group(1)}", f"calls :{m.group(2)}", m.group(0))
    if p.suffix == ".py":
        for m in re.finditer(r"^from (\w+) import", t, re.M):
            tgt = p.parent / f"{m.group(1)}.py"
            if tgt.exists(): add(f"script:{rel(tgt)}", "imports", m.group(0))
    for port, owner in serves.items():
        if owner == sid: node(sid, "script", rel(p), file=rel(p), serves=f":{port}")

# images: link Dockerfiles to workloads running the same image name
for nid, n in list(nodes.items()):
    if n["kind"] == "Dockerfile" and n["facts"].get("base"):
        base = n["facts"]["base"].split("/")[-1]
        for wid in workloads:
            img = (nodes[wid]["facts"].get("image") or "").split("/")[-1]
            if img and img == base: edge(nid, wid, "same image as (check: is the Dockerfile built?)", n["facts"]["file"])

# endpoints referenced but not defined anywhere
for e in edges:
    for end in (e["from"], e["to"]):
        if end not in nodes:
            kind = end.split(":")[0] if ":" in end and not end.startswith(("Service/", "compose/")) else end.split("/")[0]
            node(end, kind, end.split("/", 1)[-1].split(":", 1)[-1], missing="referenced but not defined in this repo")
seen = set()
edges = [e for e in edges if (k := (e["from"], e["to"], e["rel"])) not in seen and not seen.add(k)]
json.dump({"source": f"config graph of {root.name}", "nodes": nodes, "edges": edges}, open(a.out, "w"), indent=2, ensure_ascii=False)
print(f"{len(nodes)} nodes, {len(edges)} edges -> {a.out}")
