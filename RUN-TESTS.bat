@echo off
REM One-click start for the B2B LMS tests. Double-click this file.
REM It asks: institution name, RO user, up to which module (Leads ... Disbursement), fast (API) or browser.
REM Everything (packages, browser) installs by itself on the first run.
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Opening the download page - install the LTS version, then run this file again.
  start https://nodejs.org/en/download
  pause
  exit /b 1
)

node run.cjs
echo.
pause
