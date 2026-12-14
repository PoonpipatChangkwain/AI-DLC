#!/usr/bin/env node
/*
 * TS/JS import graph for the code map (uses dependency-cruiser from the project).
 *
 *   node extract_ts.js --src src [--depth 2] --out graph.json      (run from the repo root)
 *
 * Files are collapsed to --depth folder levels under --src (depth 1 = top folders).
 * Every edge carries file:line evidence of one real import and a count.
 * Needs a TypeScript version dependency-cruiser supports (`npx depcruise --info`).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, v, i, a) => (v.startsWith('--') ? [...acc, [v.slice(2), a[i + 1]]] : acc), []));
const src = (args.src || 'src').replace(/\/$/, '');
const depth = Number(args.depth || 2);
if (!args.out) { console.error('usage: node extract_ts.js --src src [--depth 2] --out graph.json'); process.exit(2); }

const cruiseArgs = ['--no-install', 'depcruise', src, '--output-type', 'json', '--no-config', '--ts-pre-compilation-deps'];
if (fs.existsSync('tsconfig.json')) cruiseArgs.push('--ts-config', 'tsconfig.json');
const r = spawnSync('npx', cruiseArgs, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, shell: process.platform === 'win32' });
if (r.status !== 0 && !r.stdout) { console.error(r.stderr); process.exit(1); }
const res = JSON.parse(r.stdout);
if (!res.summary.totalCruised) {
    console.error('dependency-cruiser cruised 0 files: check `npx depcruise --info` (unsupported TypeScript version?)');
    process.exit(1);
}

const inSrc = (f) => f.startsWith(`${src}/`);
const cut = (f) => {
    const parts = f.slice(src.length + 1).split('/');
    return parts.length <= depth ? f : `${src}/${parts.slice(0, depth).join('/')}`;
};
const lineOf = (file, spec) => {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    const i = lines.findIndex((l) => l.includes(`'${spec}'`) || l.includes(`"${spec}"`));
    return i >= 0 ? `${file}:${i + 1}` : file;
};

const nodes = {};
const agg = new Map();
for (const m of res.modules) {
    if (!inSrc(m.source) || m.coreModule) continue;
    const id = cut(m.source);
    const n = (nodes[id] ??= { kind: fs.existsSync(id) && fs.statSync(id).isDirectory() ? 'folder' : 'module',
        label: path.basename(id), group: id.slice(src.length + 1).split('/')[0], facts: { file: id, files: 0, 'lines of code': 0 } });
    n.facts.files += 1;
    n.facts['lines of code'] += fs.readFileSync(m.source, 'utf8').split('\n').length;
    for (const d of m.dependencies) {
        if (!inSrc(d.resolved)) continue;
        const to = cut(d.resolved);
        if (to === id) continue;
        const key = `${id}\u0000${to}`;
        if (!agg.has(key)) agg.set(key, []);
        agg.get(key).push(lineOf(m.source, d.module));
    }
}
const edges = [...agg].map(([k, ev]) => {
    const [from, to] = k.split('\u0000');
    return { from, to, rel: `imports (${ev.length})`, evidence: ev[0] + (ev.length > 1 ? ` (+${ev.length - 1} more)` : '') };
}).filter((e) => nodes[e.to]);
fs.writeFileSync(args.out, JSON.stringify({ source: `ts/js imports under ${src} (depth ${depth})`, nodes, edges }, null, 2));
console.log(`${Object.keys(nodes).length} nodes, ${edges.length} edges -> ${args.out}`);
