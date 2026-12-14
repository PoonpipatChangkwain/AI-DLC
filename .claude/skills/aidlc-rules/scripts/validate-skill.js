#!/usr/bin/env node
/*
 * validate-skill — lint the aidlc-rules skill itself (clean input in, clean work out).
 *
 *   node .claude/skills/aidlc-rules/scripts/validate-skill.js
 *
 * Fails (exit 1) when:
 *   - SKILL.md frontmatter is missing name/description, or name != folder name
 *   - a file path mentioned in the skill does not exist          (broken reference)
 *   - a file under rule-details/, templates/, examples/, scripts/ or reference/
 *     is not mentioned by any other file                          (orphan = dead input)
 *
 * Path mentions it understands (in .md, .js, .json and .yml files):
 *   markdown links (path.md) and `backticked` paths that start with
 *   rule-details/, reference/, templates/, examples/, scripts/, a stage folder
 *   (common/, inception/, construction/, operations/, extensions/), or .claude/.
 * Bare file names (`audit.md`) are files the workflow writes into the user's project,
 * so they are not required to exist. Paths with {placeholders}, [brackets], * or "..." are skipped.
 * Extensions follow the opt-in convention: X.opt-in.md and X.md are loaded by scan.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const SKILL = path.resolve(__dirname, '..');
const REPO = path.resolve(SKILL, '..', '..', '..'); // <repo>/.claude/skills/aidlc-rules
const RULES = path.join(SKILL, 'rule-details');
const STAGE_DIRS = ['common', 'inception', 'construction', 'operations', 'extensions'];
const MUST_BE_REFERENCED = ['rule-details', 'templates', 'examples', 'scripts', 'reference'];
const TEXT = /\.(md|js|cjs|json|ya?ml|toml|ini|py|tla|cfg)$/;

function walk(dir, acc = []) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) { if (e.name !== 'vendor') walk(full, acc); } // vendored libraries are not skill input
        else acc.push(full);
    }
    return acc;
}

const rel = (p) => path.relative(SKILL, p).split(path.sep).join('/');

function resolveMention(mention, fromFile) {
    const m = mention.replace(/^\.\//, '').replace(/#.*$/, '').replace(/[:,.]$/, '');
    if (/[{}[\]*]|\.\.\.|…/.test(m) || !/\.[a-z]+$/i.test(m)) return null;
    const candidates = [];
    if (m.startsWith('.claude/')) candidates.push(path.join(REPO, m));
    else if (/^(rule-details|reference|templates|examples|scripts)\//.test(m)) candidates.push(path.join(SKILL, m));
    else if (STAGE_DIRS.some((d) => m.startsWith(`${d}/`))) candidates.push(path.join(RULES, m));
    else if (m.startsWith('../')) candidates.push(path.resolve(path.dirname(fromFile), m));
    else return null; // bare names (audit.md, design.md) are project outputs, not skill files
    return candidates;
}

function main() {
    const errors = [];
    const files = walk(SKILL);
    const outside = ['.claude/agents', '.claude/hooks', '.claude/settings.json', 'README.md']
        .map((p) => path.join(REPO, p)).filter((p) => fs.existsSync(p))
        .flatMap((p) => (fs.statSync(p).isDirectory() ? walk(p) : [p]));
    const scanned = [...files, ...outside].filter((f) => TEXT.test(f));

    // 1. frontmatter
    const skillMd = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
    const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(skillMd);
    if (!fm) errors.push('SKILL.md has no YAML frontmatter');
    else {
        if (!/^name:\s*\S/m.test(fm[1])) errors.push('SKILL.md frontmatter has no name');
        if (!/^description:\s*\S/m.test(fm[1])) errors.push('SKILL.md frontmatter has no description');
        const name = /^name:\s*(\S+)/m.exec(fm[1]);
        if (name && name[1] !== path.basename(SKILL)) errors.push(`SKILL.md name "${name[1]}" != folder "${path.basename(SKILL)}"`);
    }

    // 2. broken references + collect what is referenced
    const referenced = new Set();
    const mentionRe = /\]\(([^)\s]+)\)|`([^`\s]+)`/g;
    for (const f of scanned) {
        const text = fs.readFileSync(f, 'utf8');
        for (const m of text.matchAll(mentionRe)) {
            const mention = m[1] || m[2];
            if (/^https?:/.test(mention)) continue;
            const cands = resolveMention(mention, f);
            if (!cands) continue;
            const hit = cands.find((c) => fs.existsSync(c));
            if (hit) { if (path.resolve(hit) !== path.resolve(f)) referenced.add(path.resolve(hit)); }
            else errors.push(`broken reference in ${path.relative(REPO, f)}: ${mention}`);
        }
        // bare basename mentions count as references too (e.g. "load python.md")
        for (const g of files) if (g !== f && text.includes(path.basename(g)) && path.basename(g) !== 'SKILL.md') referenced.add(path.resolve(g));
    }

    // 3. orphans
    for (const f of files) {
        const r = rel(f);
        if (!MUST_BE_REFERENCED.some((d) => r.startsWith(`${d}/`))) continue;
        if (r.startsWith('rule-details/extensions/')) {
            const base = r.replace(/\.opt-in\.md$|\.md$/, '');
            if (fs.existsSync(path.join(SKILL, `${base}.opt-in.md`))) continue; // loaded by scan convention
        }
        if (!referenced.has(path.resolve(f))) errors.push(`orphan (nothing mentions it): ${r}`);
    }

    console.log(`aidlc-rules: ${files.length} files, ${scanned.length} scanned`);
    if (errors.length) {
        errors.forEach((e) => console.log(`FAIL ${e}`));
        console.log(`${errors.length} problem(s)`);
        return 1;
    }
    console.log('All checks passed.');
    return 0;
}

process.exitCode = main();
