$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$EngineDir = Join-Path $Root "engine"
$VenvDir = Join-Path $EngineDir "venv"
$VenvPython = Join-Path $VenvDir "Scripts\python.exe"
$ConfigPath = Join-Path $EngineDir "config.json"
$ExampleConfigPath = Join-Path $EngineDir "config.example.json"
$SecretsPath = Join-Path $EngineDir "secrets.json"

Write-Host "[1/4] Installing UI build dependencies & building ui/panel.html..." -ForegroundColor Cyan
Set-Location $Root
npm install
node ui/build.mjs

Write-Host "[2/4] Setting up Python virtual environment in engine\venv..." -ForegroundColor Cyan
Set-Location $EngineDir
if (-not (Test-Path $VenvPython)) {
    if (Get-Command uv -ErrorAction SilentlyContinue) {
        uv venv --python 3.12 $VenvDir
    } else {
        python -m venv $VenvDir
    }
}

Write-Host "[3/4] Installing Python engine dependencies..." -ForegroundColor Cyan
if (Get-Command uv -ErrorAction SilentlyContinue) {
    uv pip install --python $VenvPython fastapi uvicorn websockets httpx python-multipart
} else {
    & $VenvPython -m pip install --upgrade pip
    & $VenvPython -m pip install fastapi uvicorn websockets httpx python-multipart
}

Write-Host "[4/4] Initializing config.json & secrets.json..." -ForegroundColor Cyan
if (-not (Test-Path $ConfigPath) -and (Test-Path $ExampleConfigPath)) {
    Copy-Item $ExampleConfigPath $ConfigPath
}
if (-not (Test-Path $SecretsPath)) {
    & $VenvPython -c "import json, secrets, pathlib; pathlib.Path(r'$SecretsPath').write_text(json.dumps({'bridge_token': 'gwb_' + secrets.token_urlsafe(32)}, indent=2) + '\n', encoding='utf-8')"
}

Write-Host ""
Write-Host "Done! Next steps:" -ForegroundColor Green
Write-Host "  1. Restart Antigravity (or toggle 'gemini-web-bridge' in Plugins Manager)."
Write-Host "  2. Open the 'Gemini Web' side-pane (or ask Antigravity to call web_gemini_browser)."
Write-Host "  3. Click 'Browser', sign into https://gemini.google.com/app, and ensure engine\extension is loaded in edge://extensions."
Write-Host "  4. Click 'Browser' again to hide it in the background."
