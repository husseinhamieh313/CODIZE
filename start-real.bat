@echo off
rem Starts the REAL Codize backend (local SQL Server database "codize-new", no demo mode) and the website.
rem The server window asks for the SQL password; the website window opens a moment later.
cd /d %~dp0
start "Codize SERVER (SQL Server)" cmd /k "cd /d %~dp0server-demo && npm install && node dev-real.js"
timeout /t 15 /nobreak >nul
start "Codize CLIENT" cmd /k "cd /d %~dp0client && npm install && npm run dev"
