#!/usr/bin/env node
/*
 * AI-DLC Stop hook: hard-enforce the independent LLM-as-Judge.
 *
 * Fires when the main agent tries to end its turn. If aidlc-state.md marks
 * "Build and Test" COMPLETE but build-and-test-summary.md has no PASSING verdict
 * (total >= 75, pass: true) from the `llm-as-judge-for-aidlc` subagent, the hook
 * blocks the stop (exit 2). A run that failed all iterations must be marked
 * ESCALATED instead of COMPLETE, which this hook allows.
 *
 * Fail-open: any unexpected error exits 0 so a broken hook never bricks a session.
 * Wired via .claude/settings.json -> hooks.Stop. Requires Node.js on PATH.
 * Runs the same way on Windows, macOS and Linux.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const THRESHOLD = 75;

const REASON = `[AI-DLC GATE GUARD] Build & Test is marked COMPLETE but the build-and-test summary has
no PASSING independent LLM-as-Judge verdict. You must NOT self-grade the code or present Gate 4.

Do this before stopping:
1. Invoke the Opus subagent \`llm-as-judge-for-aidlc\` (Agent/Task tool,
   subagent_type: "llm-as-judge-for-aidlc"), passing the changed files,
   aidlc-docs/inception/requirements/requirements.md, and the latest test results.
2. Run the score>=75 / max-5-iteration loop: the subagent judges, YOU apply its fixes.
3. Record the result in aidlc-docs/construction/build-and-test/build-and-test-summary.md,
   including a line naming the judge, e.g.:
   "Judge: llm-as-judge-for-aidlc (independent Opus subagent) - final total: NN/100 - pass: true"
   and the per-iteration VERDICT scores.
If it is still below 75 after 5 judge iterations, mark Build and Test as ESCALATED
(not COMPLETE) in aidlc-state.md and report the unresolved issues to the user.
Then finish. (To bypass this guard, the user can disable the Stop hook in .claude/settings.json.)
`;

function read(file) {
    return fs.readFileSync(file, 'utf8');
}

function isBuildAndTestComplete(state) {
    return state.split('\n').some(
        (line) => /build\s*and\s*test/i.test(line) && /COMPLETE|\[x\]/i.test(line));
}

// The last verdict line wins.
function hasPassingVerdict(summary) {
    const pattern = /^.*llm-as-judge-for-aidlc.*?final\s*total\s*:\s*(\d{1,3})\s*\/\s*100.*?pass\s*:\s*(true|false)\b/gim;
    const last = [...summary.matchAll(pattern)].pop();
    if (!last) return false;
    const total = Number(last[1]);
    return last[2].toLowerCase() === 'true' && total >= THRESHOLD && total <= 100;
}

function main() {
    let cwd = process.cwd();
    try {
        const payload = JSON.parse(fs.readFileSync(0, 'utf8'));
        if (payload.cwd) cwd = String(payload.cwd);
    } catch {
        // no or invalid payload: keep the process working directory
    }

    const docs = path.join(cwd, 'aidlc-docs');
    const statePath = path.join(docs, 'aidlc-state.md');
    const summaryPath = path.join(docs, 'construction', 'build-and-test', 'build-and-test-summary.md');

    // Not an AI-DLC project, or Build & Test not finished: nothing to enforce.
    if (!fs.existsSync(statePath) || !isBuildAndTestComplete(read(statePath))) return 0;
    if (fs.existsSync(summaryPath) && hasPassingVerdict(read(summaryPath))) return 0;

    process.stderr.write(REASON);
    return 2;
}

try {
    process.exitCode = main();
} catch {
    process.exitCode = 0;
}
