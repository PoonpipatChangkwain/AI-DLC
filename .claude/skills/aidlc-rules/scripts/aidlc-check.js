#!/usr/bin/env node
/*
 * aidlc-check — run the project's verification checks and record evidence.
 *
 * Reads   aidlc-docs/construction/environment/checks.json
 * Writes  aidlc-docs/construction/environment/check-results.json   (full run)
 *         aidlc-docs/construction/environment/environment.lock.json (--lock)
 *
 * Usage (from the project root, or pass --project DIR):
 *   node aidlc-check.js              run every check, write check-results.json
 *   node aidlc-check.js --gate       run only checks with "gate": true (fast); no file written
 *   node aidlc-check.js --only a,b   run the named checks only; no file written
 *   node aidlc-check.js --canary     prove each canary makes its check FAIL; no file written
 *   node aidlc-check.js --lock       run canaries, then record hashes of guardrail files
 *   node aidlc-check.js --verify-lock  exit 1 if a guardrail file changed since --lock
 *
 * A check with "expect_fail": true passes only when its command FAILS (negative control).
 * Exit code: 0 all selected checks passed, 1 a check failed, 2 bad config/usage.
 * Cross-platform: Node.js only. Commands are argument arrays, not shell strings.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ENV_DIR = path.join('aidlc-docs', 'construction', 'environment');
const CONFIG = path.join(ENV_DIR, 'checks.json');
const RESULTS = path.join(ENV_DIR, 'check-results.json');
const LOCK = path.join(ENV_DIR, 'environment.lock.json');
const TAIL = 4000;

// Never part of the source fingerprint: tool caches, deps, VCS, docs, agent config.
const DEFAULT_EXCLUDES = [
    '.git', 'aidlc-docs', '.claude', 'node_modules', '.venv', 'venv', 'env',
    '__pycache__', '.mypy_cache', '.pytest_cache', '.ruff_cache', '.hypothesis',
    '.tox', '.nox', 'dist', 'build', 'coverage', 'htmlcov', '.coverage', '.next',
    '.turbo', 'states', 'mutants', '.stryker-tmp', '.import_linter_cache', '.DS_Store',
];

class ConfigError extends Error {}

const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');

function loadConfig(root) {
    const file = path.join(root, CONFIG);
    if (!fs.existsSync(file)) throw new ConfigError(`missing ${CONFIG}`);
    const raw = fs.readFileSync(file);
    let cfg;
    try { cfg = JSON.parse(raw.toString('utf8')); } catch (e) { throw new ConfigError(`${CONFIG} is not valid JSON: ${e.message}`); }
    if (!Array.isArray(cfg.checks) || cfg.checks.length === 0) throw new ConfigError(`${CONFIG} has no "checks"`);
    const ids = new Set();
    for (const c of cfg.checks) {
        if (!c.id || !Array.isArray(c.run) || c.run.length === 0) throw new ConfigError(`each check needs "id" and a non-empty "run" array (bad: ${JSON.stringify(c)})`);
        if (ids.has(c.id)) throw new ConfigError(`duplicate check id "${c.id}"`);
        ids.add(c.id);
    }
    for (const k of cfg.canaries || []) {
        if (!ids.has(k.check) || !k.file || typeof k.content !== 'string') throw new ConfigError(`canary needs a known "check", a "file" and "content" (bad: ${JSON.stringify(k)})`);
    }
    return { cfg, sha: sha256(raw) };
}

// {python} → the project's virtualenv interpreter if there is one, else python3/python.
function resolvePython(root) {
    const candidates = process.platform === 'win32'
        ? [path.join(root, '.venv', 'Scripts', 'python.exe'), path.join(root, 'venv', 'Scripts', 'python.exe')]
        : [path.join(root, '.venv', 'bin', 'python'), path.join(root, 'venv', 'bin', 'python')];
    for (const c of candidates) if (fs.existsSync(c)) return c;
    for (const name of process.platform === 'win32' ? ['python', 'py'] : ['python3', 'python']) {
        const r = spawnSync(name, ['--version'], { encoding: 'utf8' });
        if (r.status === 0) return name;
    }
    return 'python';
}

function expand(arg, root, vars) {
    return arg.replace(/\{(python|project|tmp)\}/g, (_, k) => {
        if (k === 'python') return (vars.python ??= resolvePython(root));
        if (k === 'project') return root;
        return os.tmpdir();
    });
}

function runOne(root, check, vars) {
    const argv = check.run.map((a) => expand(String(a), root, vars));
    const started = Date.now();
    const r = spawnSync(argv[0], argv.slice(1), {
        cwd: check.cwd ? path.join(root, check.cwd) : root,
        encoding: 'utf8',
        timeout: (check.timeout_s || 600) * 1000,
        shell: process.platform === 'win32', // resolve .cmd/.bat shims on Windows
        env: { ...process.env, ...(check.env || {}) },
        maxBuffer: 64 * 1024 * 1024,
    });
    const out = `${r.stdout || ''}${r.stderr || ''}${r.error ? `\n[aidlc-check] ${r.error.message}` : ''}`;
    const timedOut = r.error && r.error.code === 'ETIMEDOUT';
    return {
        id: check.id,
        layer: check.layer || 'other',
        command: argv,
        exit: r.status,
        // expect_fail: a negative control (e.g. a TLA+ model with the fix switched off)
        // must FAIL, proving the check can detect the bug it guards against.
        expect_fail: Boolean(check.expect_fail),
        ok: check.expect_fail ? (r.status !== 0 && r.status !== null && !r.error) : (r.status === 0 && !r.error),
        timed_out: Boolean(timedOut),
        duration_ms: Date.now() - started,
        output_tail: out.length > TAIL ? `…${out.slice(-TAIL)}` : out,
    };
}

function walk(root, rel, excludes, acc) {
    for (const ent of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
        if (excludes.has(ent.name)) continue;
        const r = rel ? `${rel}/${ent.name}` : ent.name;
        if (excludes.has(r)) continue;
        if (ent.isDirectory()) walk(root, r, excludes, acc);
        else if (ent.isFile()) acc.push(r);
    }
    return acc;
}

// Content hash of every source file, so stale results (code changed after the run) are detectable.
function fingerprint(root, cfg) {
    const excludes = new Set([...DEFAULT_EXCLUDES, ...((cfg && cfg.fingerprint_exclude) || [])]);
    const h = crypto.createHash('sha256');
    for (const f of walk(root, '', excludes, []).sort()) {
        h.update(f).update('\0').update(fs.readFileSync(path.join(root, f))).update('\0');
    }
    return h.digest('hex');
}

function guardedFiles(root, cfg) {
    const files = new Set([CONFIG.split(path.sep).join('/')]);
    for (const g of cfg.guarded_paths || []) {
        const full = path.join(root, g);
        if (!fs.existsSync(full)) { files.add(g); continue; }
        if (fs.statSync(full).isDirectory()) walk(root, g.replace(/\/$/, ''), new Set(['__pycache__']), []).forEach((f) => files.add(f));
        else files.add(g);
    }
    return [...files].sort();
}

function hashGuarded(root, cfg) {
    const out = {};
    for (const f of guardedFiles(root, cfg)) {
        const full = path.join(root, f);
        out[f] = fs.existsSync(full) ? sha256(fs.readFileSync(full)) : null;
    }
    return out;
}

function verifyLock(root, cfg) {
    const file = path.join(root, LOCK);
    if (!fs.existsSync(file)) return { ok: false, problems: [`missing ${LOCK} (run --lock after Gate 3 approval)`] };
    const lock = JSON.parse(fs.readFileSync(file, 'utf8'));
    const now = hashGuarded(root, cfg);
    const problems = [];
    const names = new Set([...Object.keys(lock.files || {}), ...Object.keys(now)]);
    for (const f of [...names].sort()) {
        const before = (lock.files || {})[f];
        if (before === undefined) problems.push(`new guarded file: ${f}`);
        else if (now[f] === undefined) problems.push(`missing (deleted, moved, or path removed from guarded_paths): ${f}`);
        else if (before !== now[f]) problems.push(now[f] === null ? `deleted: ${f}` : `changed: ${f}`);
    }
    return { ok: problems.length === 0, problems };
}

// A canary plants a deliberate violation and expects its check to FAIL. A rule that
// cannot catch its own canary is decoration, not enforcement.
function runCanaries(root, cfg, vars) {
    const byId = new Map(cfg.checks.map((c) => [c.id, c]));
    const results = [];
    for (const k of cfg.canaries || []) {
        const full = path.join(root, k.file);
        if (fs.existsSync(full)) throw new ConfigError(`canary file already exists: ${k.file}`);
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, k.content);
        let r;
        try { r = runOne(root, byId.get(k.check), vars); } finally { fs.rmSync(full, { force: true }); }
        const caught = !r.ok && !r.timed_out && r.exit !== null;
        results.push({ canary: k.name || k.file, check: k.check, caught, exit: r.exit, output_tail: r.output_tail.slice(-1200) });
    }
    return results;
}

function parseArgs(argv) {
    const a = { project: process.cwd(), mode: 'all', only: null, quiet: false };
    for (let i = 0; i < argv.length; i++) {
        const x = argv[i];
        if (x === '--project') a.project = path.resolve(argv[++i]);
        else if (x === '--gate') a.mode = 'gate';
        else if (x === '--only') { a.mode = 'only'; a.only = new Set(String(argv[++i]).split(',')); }
        else if (x === '--canary') a.mode = 'canary';
        else if (x === '--lock') a.mode = 'lock';
        else if (x === '--verify-lock') a.mode = 'verify-lock';
        else if (x === '--quiet') a.quiet = true;
        else throw new ConfigError(`unknown argument ${x}`);
    }
    return a;
}

function main(argv) {
    const args = parseArgs(argv);
    const root = args.project;
    const { cfg, sha } = loadConfig(root);
    const vars = {};
    const log = (s) => { if (!args.quiet) process.stdout.write(`${s}\n`); };

    if (args.mode === 'verify-lock') {
        const v = verifyLock(root, cfg);
        v.problems.forEach((p) => log(`LOCK  ${p}`));
        log(v.ok ? 'guardrails unchanged since lock' : 'guardrails changed since lock');
        return v.ok ? 0 : 1;
    }

    if (args.mode === 'canary' || args.mode === 'lock') {
        const canaries = runCanaries(root, cfg, vars);
        canaries.forEach((c) => log(`${c.caught ? 'CAUGHT ' : 'MISSED '} canary ${c.canary} → check ${c.check} (exit ${c.exit})`));
        const missed = canaries.filter((c) => !c.caught);
        if (missed.length) { log(`${missed.length} canary(ies) were NOT caught — fix the rule before locking.`); return 1; }
        if (args.mode === 'canary') return 0;
        const lock = { locked_at: new Date().toISOString(), checks_sha256: sha, canaries, files: hashGuarded(root, cfg) };
        fs.writeFileSync(path.join(root, LOCK), `${JSON.stringify(lock, null, 2)}\n`);
        log(`locked ${Object.keys(lock.files).length} guardrail file(s) → ${LOCK}`);
        return 0;
    }

    let selected = cfg.checks;
    if (args.mode === 'gate') selected = cfg.checks.filter((c) => c.gate);
    if (args.mode === 'only') {
        const unknown = [...args.only].filter((id) => !cfg.checks.some((c) => c.id === id));
        if (unknown.length) throw new ConfigError(`unknown check id(s): ${unknown.join(', ')}`);
        selected = cfg.checks.filter((c) => args.only.has(c.id));
    }

    const results = [];
    for (const c of selected) {
        const r = runOne(root, c, vars);
        results.push(r);
        log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.id.padEnd(22)} ${r.layer.padEnd(13)} ${(r.duration_ms / 1000).toFixed(1)}s`);
        if (!r.ok) log(r.output_tail.split('\n').slice(-25).map((l) => `      ${l}`).join('\n'));
    }
    const passed = results.every((r) => r.ok);

    if (args.mode === 'all') {
        const record = {
            ran_at: new Date().toISOString(),
            tool: 'aidlc-check',
            checks_sha256: sha,
            tree_sha256: fingerprint(root, cfg),
            passed,
            results,
        };
        fs.writeFileSync(path.join(root, RESULTS), `${JSON.stringify(record, null, 2)}\n`);
        log(`results → ${RESULTS}`);
    }
    log(passed ? `all ${results.length} check(s) passed` : `${results.filter((r) => !r.ok).length} of ${results.length} check(s) FAILED`);
    return passed ? 0 : 1;
}

module.exports = { loadConfig, fingerprint, verifyLock, runOne, CONFIG, RESULTS, LOCK, ConfigError };

if (require.main === module) {
    try {
        process.exitCode = main(process.argv.slice(2));
    } catch (e) {
        process.stderr.write(`[aidlc-check] ${e instanceof ConfigError ? e.message : e.stack}\n`);
        process.exitCode = 2;
    }
}
