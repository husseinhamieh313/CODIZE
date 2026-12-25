@echo off
rem Starts the Codize DEMO backend (no database, port 3000) and the frontend, each in its own window.
start "Codize SERVER (demo)" cmd /k "cd /d %~dp0server-demo && set DEMO_MODE=true&& set PORT=3000&& set ADMIN_PASSWORD=codize-demo-2026&& npm install && npm run dev"
timeout /t 8 /nobreak >nul
start "Codize CLIENT" cmd /k "cd /d %~dp0client && npm install && npm run dev"
