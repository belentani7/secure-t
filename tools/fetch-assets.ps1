[CmdletBinding()]
param([switch]$ScanOnly, [switch]$Offline)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$paths = @('client','campus','public','assets','conceptos') | Where-Object { Test-Path $_ }
$manus = 'manus\.(space|im|app|computer)|files\.manus'
$remote = 'https?://(?!127\.0\.0\.1|localhost)[^\s"''<>`) ]+'
$violations = @()
foreach ($file in Get-ChildItem -Path $paths -Recurse -File -Include *.html,*.css,*.js,*.mjs,*.ts,*.tsx,*.json,*.svg) {
  if ($file.FullName -match 'node_modules|dist|_deploy|__manus__') { continue }
  $text = Get-Content -Raw -LiteralPath $file.FullName
  foreach ($m in [regex]::Matches($text, $manus)) { $violations += "MANUS`t$($file.FullName)`t$($m.Value)" }
  foreach ($m in [regex]::Matches($text, $remote)) { $violations += "REMOTE`t$($file.FullName)`t$($m.Value)" }
}
New-Item -ItemType Directory -Force -Path _ops | Out-Null
$violations | Set-Content -Encoding utf8 _ops/sovereignty-violations.tsv
if ($violations.Count -gt 0) { Write-Error "SOVEREIGNTY FAIL: $($violations.Count) findings in _ops/sovereignty-violations.tsv"; exit 1 }
if ($ScanOnly) { Write-Host 'SOVEREIGNTY PASS: no remote runtime URLs'; exit 0 }
if ($Offline) { if (-not (Test-Path assets.lock.json)) { throw 'assets.lock.json missing in Offline mode' }; Write-Host 'OFFLINE PASS: lockfile exists'; exit 0 }
Write-Host 'SOVEREIGNTY PASS: runtime scan complete. Large optional models remain release-asset PENDING by policy.'
