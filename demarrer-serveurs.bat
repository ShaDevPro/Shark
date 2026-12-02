@echo off
setlocal
cd /d "%~dp0"

where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js est introuvable. Installez Node.js 22 ou une version plus recente.
  pause
  exit /b 1
)

for /f "tokens=1 delims=." %%v in ('node -p "process.versions.node"') do set "NODE_MAJOR=%%v"
if %NODE_MAJOR% LSS 22 (
  echo Android requiert Node.js 22 ou une version plus recente.
  echo Version detectee :
  node --version
  pause
  exit /b 1
)

if not exist "%~dp0server\node_modules\express\package.json" (
  echo Installation des dependances Shark...
  pushd "%~dp0server"
  call npm install
  if errorlevel 1 (
    popd
    echo L'installation a echoue.
    pause
    exit /b 1
  )
  popd
)

if not exist "%~dp0server\.env" copy "%~dp0server\env.example" "%~dp0server\.env" >nul

curl.exe --fail --silent http://127.0.0.1:3001/api/health >nul 2>&1
if errorlevel 1 (
  echo Demarrage de Shark...
  start "Shark - journaux du serveur" cmd.exe /d /k "cd /d ""%~dp0server"" && npm start"
  for /l %%i in (1,1,30) do (
    timeout /t 1 /nobreak >nul
    curl.exe --fail --silent http://127.0.0.1:3001/api/health >nul 2>&1
    if not errorlevel 1 goto :ready
  )
  echo Shark met trop longtemps a demarrer. Consultez la fenetre Shark - journaux du serveur.
  pause
  exit /b 1
) else (
  echo Shark fonctionne deja sur le port 3001.
)

:ready
echo.
echo Shark est disponible sur http://localhost:3001
echo Les requetes API et erreurs restent visibles dans la fenetre Shark - journaux du serveur.
echo Les builds APK locaux utilisent d'abord Java et le SDK integres aux donnees de Shark.
echo Ouvrez Configuration locale pour integrer les outils Android. Aucun emulateur n'est installe.
echo Aucune URL de worker n'est necessaire pour le build local.
start "" http://localhost:3001
endlocal
