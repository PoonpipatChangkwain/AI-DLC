<#
.SYNOPSIS
    Scaffold the aidlc-docs/ tracking tree for an AI-DLC project.
.DESCRIPTION
    Creates the aidlc-docs/ directory structure plus seeded aidlc-state.md and
    audit.md (copied from this skill's templates/) in the target project.
    Existing files are NOT overwritten.
.PARAMETER ProjectPath
    Target project root. Defaults to the current directory.
.PARAMETER ProjectName
    Name written into the seeded aidlc-state.md. Defaults to the folder name.
.EXAMPLE
    powershell -File scripts\init-project.ps1 -ProjectPath C:\code\my-app -ProjectName my-app
#>
[CmdletBinding()]
param(
    [string]$ProjectPath = (Get-Location).Path,
    [string]$ProjectName
)

$ErrorActionPreference = 'Stop'
$skillRoot = Split-Path -Parent $PSScriptRoot

if (-not (Test-Path $ProjectPath)) { throw "Project path not found: $ProjectPath" }
if (-not $ProjectName) { $ProjectName = Split-Path $ProjectPath -Leaf }

# Minimal-by-default scaffold: only the always-needed folders. Conditional
# folders (reverse-engineering, user-stories, application-design, per-unit dirs)
# are created on demand by the relevant stage — not pre-seeded as empty dirs.
$docs = Join-Path $ProjectPath 'aidlc-docs'
$dirs = @(
    $docs,
    (Join-Path $docs 'inception\requirements'),
    (Join-Path $docs 'inception\plans'),
    (Join-Path $docs 'construction\build-and-test'),
    (Join-Path $docs 'operations')
)
foreach ($d in $dirs) {
    if (-not (Test-Path $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null; Write-Host "created  $d" -ForegroundColor Green }
    else { Write-Host "exists   $d" -ForegroundColor DarkGray }
}

# --- Seed aidlc-state.md from template ---
$statePath = Join-Path $docs 'aidlc-state.md'
if (-not (Test-Path $statePath)) {
    $tpl = Get-Content (Join-Path $skillRoot 'templates\aidlc-state.md') -Raw
    # Strip the leading "> Copy this file..." guidance block from the template.
    $tpl = $tpl -replace '(?s)> Copy this file.*?session-continuity.md`\).\r?\n\r?\n', ''
    $tpl = $tpl -replace '\[name\]', $ProjectName
    $tpl = $tpl -replace '\[absolute path\]', $ProjectPath
    Set-Content -Path $statePath -Value $tpl -Encoding utf8
    Write-Host "created  $statePath" -ForegroundColor Green
} else { Write-Host "exists   $statePath" -ForegroundColor DarkGray }

# --- Seed audit.md ---
$auditPath = Join-Path $docs 'audit.md'
if (-not (Test-Path $auditPath)) {
    $header = "# AI-DLC Audit Trail`n`nAppend one block per interaction. Capture COMPLETE RAW user input; never overwrite.`n`n---`n"
    Set-Content -Path $auditPath -Value $header -Encoding utf8
    Write-Host "created  $auditPath" -ForegroundColor Green
} else { Write-Host "exists   $auditPath" -ForegroundColor DarkGray }

Write-Host "`naidlc-docs scaffolded for '$ProjectName' at $docs" -ForegroundColor Cyan
