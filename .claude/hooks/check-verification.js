#!/usr/bin/env node
/*
 * AI-DLC Stop hook: the verification environment must be green before Gate 4.
 *
 * Fires when the main agent tries to end its turn. Does nothing unless
 * aidlc-state.md marks "Build and Test" COMPLETE. Then it blocks (exit 2) unless:
 *   1. aidlc-docs/construction/environment/checks.json exists
 *      (or the state marks "Environment Setup" SKIPPED, approved at Gate 3);
 *   2. the guardrail files still match environment.lock.json (no silent weakening);
 *   3. check-results.json exists, passed, was produced from the CURRENT checks.json
 *      and the CURRENT source tree (no stale or hand-written evidence);
 *   4. a fresh re-run of the fast "gate" checks passes right now.
 *
 * Fail-open only on unexpected hook errors, so a broken hook never bricks a session.
 * Requires Node.js. Wired via .claude/settings.json -> hooks.Stop.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const RUNNER_REL = path.join('.claude', 'skills', 'aidlc-rules', 'scripts', 'aidlc-check.js');
const GATE_TIMEOUT_MS = 300 * 1000;

function stateRow(state, label) {
    return state.split('\n').find((l) => new RegExp(label, 'i').test(l)) || '';
}

function findRunner(cwd) {
    const candidates = [
        process.env.CLAUDE_PROJECT_DIR && path.join(process.env.CLAUDE_PROJECT_DIR, RUNNER_REL),
        path.join(cwd, RUNNER_REL),
        path.join(os.homedir(), RUNNER_REL),
    ].filter(Boolean);
    return candidates.find((c) => fs.existsSync(c)) || null;
}

function block(problems) {
    process.stderr.write(`[AI-DLC VERIFICATION GUARD] Build & Test is marked COMPLETE but the verification
environment is not green. Do NOT present Gate 4 yet.

Problems:
${problems.map((p) => `  - ${p}`).join('\n')}

Fix it, do not work around it:
- Fix the CODE until \`node ${RUNNER_REL.split(path.sep).join('/')}\` passes, then re-run it so
  check-results.json matches the current source tree. Never edit check-results.json by hand.
- Never weaken a guardrail (checks.json, lint/type/import contracts, architecture tests,
  formal specs) to make it pass. If a guardrail is genuinely wrong, ask the user; only
  after they approve, change it, log the approval in audit.md, and re-run with --lock.
- If you cannot get it green, mark Build and Test as ESCALATED (not COMPLETE) in
  aidlc-state.md and report the failing checks to the user.
`);
    return 2;
}

function main() {
    let cwd = process.cwd();
    try {
        const payload = JSON.parse(fs.readFileSync(0, 'utf8'));
        if (payload.cwd) cwd = String(payload.cwd);
    } catch {
        // keep process cwd
    }

    const statePath = path.join(cwd, 'aidlc-docs', 'aidlc-state.md');
    if (!fs.existsSync(statePath)) return 0;
    const state = fs.readFileSync(statePath, 'utf8');
    if (!/COMPLETE|\[x\]/i.test(stateRow(state, 'build\\s*and\\s*test'))) return 0;
    if (/SKIPPED/i.test(stateRow(state, 'environment\\s*setup'))) return 0;

    const runnerPath = findRunner(cwd);
    if (!runnerPath) {
        // Without the runner we cannot verify freshness; check what we can.
        const results = path.join(cwd, 'aidlc-docs', 'construction', 'environment', 'check-results.json');
        if (!fs.existsSync(results)) return block(['check-results.json is missing and the aidlc-check runner was not found']);
        const r = JSON.parse(fs.readFileSync(results, 'utf8'));
        return r.passed === true ? 0 : block(['check-results.json records failing checks']);
    }

    const runner = require(runnerPath);
    let cfg;
    let sha;
    try {
        ({ cfg, sha } = runner.loadConfig(cwd));
    } catch (e) {
        if (e instanceof runner.ConfigError) return block([e.message]);
        throw e;
    }

    const problems = [];

    const lock = runner.verifyLock(cwd, cfg);
    if (!lock.ok) problems.push(...lock.problems.map((p) => `guardrail ${p}`));

    const resultsPath = path.join(cwd, runner.RESULTS);
    if (!fs.existsSync(resultsPath)) {
        problems.push('check-results.json is missing: run the full aidlc-check');
    } else {
        const r = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
        if (r.passed !== true) {
            const failed = (r.results || []).filter((x) => !x.ok).map((x) => x.id);
            problems.push(`last full run failed: ${failed.join(', ') || 'unknown'}`);
        }
        if (r.checks_sha256 !== sha) problems.push('check-results.json was produced from a different checks.json');
        if (r.tree_sha256 !== runner.fingerprint(cwd, cfg)) problems.push('source changed after the last full run (results are stale)');
        const ran = new Set((r.results || []).map((x) => x.id));
        const missing = cfg.checks.filter((c) => !ran.has(c.id)).map((c) => c.id);
        if (missing.length) problems.push(`checks never run: ${missing.join(', ')}`);
    }

    if (cfg.checks.some((c) => c.gate)) {
        const g = spawnSync(process.execPath, [runnerPath, '--project', cwd, '--gate'], { encoding: 'utf8', timeout: GATE_TIMEOUT_MS });
        if (g.status !== 0) {
            const tail = `${g.stdout || ''}${g.stderr || ''}`.trim().split('\n').slice(-15).join('\n      ');
            problems.push(`fresh re-run of gate checks failed:\n      ${tail}`);
        }
    }

    return problems.length ? block(problems) : 0;
}

try {
    process.exitCode = main();
} catch (e) {
    process.stderr.write(`[AI-DLC VERIFICATION GUARD] hook error, allowing stop: ${e.message}\n`);
    process.exitCode = 0;
}
