#!/usr/bin/env node
/*
 * code-map — build one offline, clickable HTML map from extractor graphs + AI notes.
 *
 *   node code-map.js --graph graph.json [--graph more.json] [--notes code-map.notes.json]
 *                    [--title "..."] [--lang th|en] --out code-map.html
 *
 * Graph JSON (written by extract_python.py, extract_ts.js, extract_config.py):
 *   { "source": "...", "nodes": { "<id>": { "kind", "label", "group", "facts": {...} } },
 *     "edges": [ { "from", "to", "rel", "evidence": "file:line" } ] }
 * Notes JSON (written by the agent; see templates/code-map.notes.json):
 *   { "title", "lang", "start", "groups": { "<id>": "<group>" },
 *     "notes": { "<id>": "plain-language explanation" },
 *     "findings": [ { "title", "text", "nodes": ["<id>", ...] } ] }
 *
 * Facts and edges come only from the graphs. Notes are shown labelled as AI-written.
 * Notes that name an id missing from the graphs make the build fail (stale notes).
 */
'use strict';
const fs = require('fs');
const path = require('path');

const argv = process.argv.slice(2);
const opt = { graph: [] };
for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i].replace(/^--/, '');
    if (k === 'graph') opt.graph.push(argv[i + 1]); else opt[k] = argv[i + 1];
}
if (!opt.graph.length || !opt.out) {
    console.error('usage: node code-map.js --graph graph.json [--graph ...] [--notes notes.json] [--title T] [--lang th|en] --out code-map.html');
    process.exit(2);
}

const nodes = {};
const edges = [];
const sources = [];
for (const g of opt.graph.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')))) {
    sources.push(g.source);
    for (const [id, n] of Object.entries(g.nodes)) nodes[id] = { ...(nodes[id] || {}), ...n, facts: { ...((nodes[id] || {}).facts), ...n.facts } };
    edges.push(...g.edges);
}
const notes = opt.notes ? JSON.parse(fs.readFileSync(opt.notes, 'utf8')) : {};
const stale = [
    ...Object.keys(notes.notes || {}), ...Object.keys(notes.groups || {}),
    ...(notes.findings || []).flatMap((f) => f.nodes), ...(notes.start ? [notes.start] : []),
].filter((id) => !nodes[id]);
if (stale.length) {
    console.error(`notes refer to ids that are not in the graph (stale notes?):\n  ${[...new Set(stale)].join('\n  ')}`);
    process.exit(1);
}
const degree = {};
for (const e of edges) { degree[e.from] = (degree[e.from] || 0) + 1; degree[e.to] = (degree[e.to] || 0) + 1; }
const start = notes.start || Object.keys(nodes).sort((a, b) => (degree[b] || 0) - (degree[a] || 0))[0];

const data = {
    title: opt.title || notes.title || 'Code map',
    lang: opt.lang || notes.lang || 'en',
    start,
    source: sources.join(' + '),
    generated: new Date().toISOString().slice(0, 10),
    nodes: Object.entries(nodes).map(([id, n]) => ({
        id, kind: n.kind || 'node', label: n.label || id, group: (notes.groups || {})[id] || n.group || n.kind || 'other',
        facts: n.facts || {}, note: (notes.notes || {})[id] || '',
    })),
    edges,
    findings: notes.findings || [],
};

const dir = __dirname;
const libs = ['vendor/cytoscape.min.js', 'vendor/dagre.min.js', 'vendor/cytoscape-dagre.js']
    .map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n').replace(/<\/script/gi, '<\\/script');
const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const html = fs.readFileSync(path.join(dir, 'template.html'), 'utf8')
    .split('__TITLE__').join(escHtml(data.title))
    .replace('__LANG__', data.lang === 'th' ? 'th' : 'en')
    .replace('/*__DATA__*/', () => JSON.stringify(data).replace(/</g, '\\u003c'))
    .replace('/*__LIBS__*/', () => libs);
fs.writeFileSync(opt.out, html);
console.log(`${data.nodes.length} nodes, ${edges.length} edges, ${data.findings.length} findings -> ${opt.out} (${Math.round(html.length / 1024)} KB)`);
