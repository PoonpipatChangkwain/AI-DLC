<#
.SYNOPSIS
    Validate the aidlc-rules skill structure.
.DESCRIPTION
    Checks that SKILL.md exists with valid frontmatter (name + description),
    that the reference workflow and rule-detail directories are present, and
    that the common rule files referenced at workflow start exist.
.EXAMPLE
    powershell -File scripts\validate-skill.ps1
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$skillRoot = Split-Path -Parent $PSScriptRoot
$errors = New-Object System.Collections.Generic.List[string]
$ok     = New-Object System.Collections.Generic.List[string]

function Test-File($relPath) {
    $full = Join-Path $skillRoot $relPath
    if (Test-Path $full) { $ok.Add("OK   $relPath") }
    else { $errors.Add("MISSING  $relPath") }
}

# --- Required top-level files & folders ---
Test-File 'SKILL.md'
Test-File 'VERSION'
Test-File 'reference\core-workflow.md'
Test-File 'rule-details'
Test-File 'templates'
Test-File 'examples'

# --- Common rule files loaded at workflow start (per SKILL.md) ---
$commonFiles = @(
    'common\process-overview.md',
    'common\session-continuity.md',
    'common\content-validation.md',
    'common\question-format-guide.md',
    'common\welcome-message.md'
)
foreach ($f in $commonFiles) { Test-File (Join-Path 'rule-details' $f) }

# --- Construction rules and verification assets ---
foreach ($f in @(
    'rule-details\construction\environment-setup.md',
    'rule-details\construction\code-generation.md',
    'rule-details\construction\build-and-test.md',
    'rule-details\construction\verification\python.md',
    'rule-details\construction\verification\typescript.md',
    'rule-details\construction\verification\formal-methods.md',
    'rule-details\construction\verification\correct-loop.md',
    'scripts\aidlc-check.js',
    'templates\verification\python\checks.json',
    'templates\verification\typescript\checks.json',
    'templates\verification\formal\ReconcileWorkers.tla'
)) { Test-File $f }

# --- SKILL.md frontmatter validation ---
$skillPath = Join-Path $skillRoot 'SKILL.md'
if (Test-Path $skillPath) {
    $content = Get-Content $skillPath -Raw
    if ($content -match '(?s)^---\s*\r?\n(.*?)\r?\n---') {
        $front = $Matches[1]
        if ($front -match '(?m)^name:\s*\S') { $ok.Add('OK   frontmatter has name') }
        else { $errors.Add('SKILL.md frontmatter missing name:') }
        if ($front -match '(?m)^description:\s*\S') { $ok.Add('OK   frontmatter has description') }
        else { $errors.Add('SKILL.md frontmatter missing description:') }
        if ($front -match '(?m)^name:\s*aidlc-rules\b') { $ok.Add('OK   name matches folder (aidlc-rules)') }
        else { $errors.Add('SKILL.md name: should be aidlc-rules to match the folder') }
    } else {
        $errors.Add('SKILL.md is missing a YAML frontmatter block (--- ... ---)')
    }
}

# --- Report ---
Write-Host "aidlc-rules skill validation" -ForegroundColor Cyan
Write-Host "Root: $skillRoot`n"
$ok | ForEach-Object { Write-Host $_ -ForegroundColor Green }
if ($errors.Count -gt 0) {
    Write-Host ""
    $errors | ForEach-Object { Write-Host "FAIL $_" -ForegroundColor Red }
    Write-Host "`n$($errors.Count) problem(s) found." -ForegroundColor Red
    exit 1
}
Write-Host "`nAll checks passed." -ForegroundColor Green
exit 0
