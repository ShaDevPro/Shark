@echo off
setlocal
cd /d "%~dp0"

where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js est introuvable. Installe Node.js 20.16 ou 22.3+.
  exit /b 1
)

if not exist "%~dp0server\node_modules\express\package.json" (
  echo Dependances du backend absentes. Lance "npm install" dans le dossier server.
  exit /b 1
)

curl.exe --fail --silent --show-error http://127.0.0.1:3001/api/health >nul 2>&1
if errorlevel 1 (
  echo Demarrage du backend Shark sur le port 3001...
  start "Shark API 3001" /min cmd.exe /d /c "cd /d ""%~dp0server"" && node src/server.js"
) else (
  echo Le backend Shark fonctionne deja sur http://localhost:3001.
)

curl.exe --fail --silent --show-error http://127.0.0.1:3000/ >nul 2>&1
if errorlevel 1 (
  echo Demarrage de l'interface Shark sur le port 3000...
  start "Shark Web 3000" /min cmd.exe /d /c "cd /d ""%~dp0"" && npx --yes serve . -l 3000"
) else (
  echo L'interface Shark fonctionne deja sur http://localhost:3000.
)

echo.
echo Shark   : http://localhost:3000
echo API     : http://localhost:3001
echo.
pause
endlocal
