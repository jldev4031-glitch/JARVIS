@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo O Node.js nao foi encontrado. Consulte LEIA-ME.txt.
  pause
  exit /b 1
)
node server.js
if errorlevel 1 pause
