param(
  [ValidateSet('snapshot','publish')][string]$Mode = 'snapshot',
  [string]$Repo = (Join-Path $PSScriptRoot '..')
)
$ErrorActionPreference = 'Stop'
$data = Join-Path $Repo 'data'
$snap = Join-Path $Repo 'snapshots'
if (-not (Test-Path $data)) { throw "data dir not found: $data" }
New-Item -ItemType Directory -Force -Path $snap | Out-Null

# 只快照活数据：workbench.json + exports/*.csv，不含 seed 与 exports.generated
$files = @()
if (Test-Path (Join-Path $data 'workbench.json')) { $files += Get-Item (Join-Path $data 'workbench.json') }
if (Test-Path (Join-Path $data 'exports')) { $files += Get-ChildItem (Join-Path $data 'exports') -File -Filter '*.csv' }
if ($files.Count -eq 0) { throw "no live data under $data (workbench.json / exports/*.csv missing)" }

$hash = ($files | Sort-Object FullName | ForEach-Object { (Get-FileHash $_.FullName -Algorithm SHA256).Hash }) -join ''
$stateFile = Join-Path $snap '.last-hash'
$last = if (Test-Path $stateFile) { (Get-Content $stateFile -Raw).Trim() } else { '' }

$made = $false
if ($hash -ne $last) {
  $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
  $zip = Join-Path $snap "$stamp.zip"
  Compress-Archive -Path ($files | ForEach-Object { $_.FullName }) -DestinationPath $zip -Force
  Set-Content -Path $stateFile -Value $hash -Encoding ascii
  $made = $true
  Get-ChildItem $snap -Filter '*.zip' | Sort-Object LastWriteTime -Descending | Select-Object -Skip 5 | Remove-Item -Force
}

$pushed = $false
if ($Mode -eq 'publish') {
  Push-Location $Repo
  try {
    git diff --cached --quiet
    if ($LASTEXITCODE -ne 0) { throw "Review staged changes before publishing." }
    $paths = @('index.html','scripts','docs','README.md','.gitignore') | Where-Object { Test-Path (Join-Path $Repo $_) }
    if ($paths.Count -gt 0) {
      git add -u -- $paths
      if ($LASTEXITCODE -ne 0) { throw "git add failed ($LASTEXITCODE)" }
    }
    git diff --cached --quiet
    $stagedCode = $LASTEXITCODE
    if ($stagedCode -ne 0 -and $stagedCode -ne 1) { throw "git diff --cached failed ($stagedCode)" }
    if ($stagedCode -eq 1) {
      git commit -m "chore: update workbench $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
      if ($LASTEXITCODE -ne 0) { throw "git commit failed ($LASTEXITCODE)" }
    }
    git push
    if ($LASTEXITCODE -ne 0) { throw "git push failed ($LASTEXITCODE)" }
    $pushed = $true
  } finally { Pop-Location }
}

$zips = (Get-ChildItem $snap -Filter '*.zip' | Measure-Object).Count
"mode=$Mode snapshot_created=$made kept=$zips pushed=$pushed data_files=$($files.Count)"
