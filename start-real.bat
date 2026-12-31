@echo off
rem Starts the REAL Codize site on this computer, connected to MongoDB (settings: server-demo\.env.local, see DEPLOY.md).
cd /d %~dp0
start "Codize SERVER (MongoDB)" cmd /k "cd /d %~dp0server-demo && npm install && node dev-real.js"
timeout /t 15 /nobreak >nul
start "Codize CLIENT" cmd /k "cd /d %~dp0client && npm install && npm run dev"
