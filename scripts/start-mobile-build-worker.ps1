$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$serverRoot = Join-Path $repoRoot 'server'
$envFile = Join-Path $serverRoot '.env'

if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) {
  Write-Host 'Node.js 22 ou une version plus recente est requis.' -ForegroundColor Red
  exit 1
}
$nodeVersion = [version]((& node.exe -p 'process.versions.node').Trim())
if ($nodeVersion.Major -lt 22) {
  Write-Host "Node.js 22+ est requis pour compiler Android (version detectee : $nodeVersion)." -ForegroundColor Red
  exit 1
}

if (-not (Test-Path -LiteralPath $envFile)) {
  Copy-Item -LiteralPath (Join-Path $serverRoot 'env.example') -Destination $envFile
  Write-Host 'server/.env a ete cree depuis server/env.example.' -ForegroundColor Yellow
}
$envText = Get-Content -LiteralPath $envFile -Raw
$secretMatch = [regex]::Match($envText, '(?m)^\s*MOBILE_BUILD_TOKEN_SECRET\s*=\s*(.*?)\s*$')
$workerSecret = if ($secretMatch.Success) { $secretMatch.Groups[1].Value.Trim() } else { '' }
if ([Text.Encoding]::UTF8.GetByteCount($workerSecret) -lt 32 -or $workerSecret -match 'replace-with') {
  Write-Host 'Ajoutez un secret aleatoire d au moins 32 octets dans server/.env sous MOBILE_BUILD_TOKEN_SECRET.' -ForegroundColor Red
  Write-Host 'Le meme secret devra etre renseigne dans le backend heberge.' -ForegroundColor Yellow
  exit 1
}

Push-Location $serverRoot
try {
  if (-not (Test-Path -LiteralPath (Join-Path $serverRoot 'node_modules/express/package.json'))) {
    Write-Host 'Installation des dependances du worker...'
    & npm.cmd install
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  }

  & node.exe --input-type=module -e "import('./src/mobile-build.js').then(({ mobileBuildPlatforms }) => { const platforms = mobileBuildPlatforms(); console.log('Plateformes disponibles : ' + (platforms.join(', ') || 'aucune')); if (!platforms.includes('android')) process.exit(1); })"
  if ($LASTEXITCODE -ne 0) {
    Write-Host 'Android indisponible : verifiez Java et le SDK Android (platforms + build-tools).' -ForegroundColor Red
    exit 1
  }

  Write-Host 'Worker local : http://localhost:3010'
  Write-Host 'Pour un backend heberge, ce worker doit etre expose via une URL HTTPS publique et securisee.' -ForegroundColor Yellow
  & npm.cmd run start:build-worker
  exit $LASTEXITCODE
}
finally {
  Pop-Location
}
