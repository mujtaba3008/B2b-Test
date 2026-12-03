@echo off
REM One-click setup and run for the B2B LMS Playwright tests.
REM Double-click this file. It installs everything and runs the full flow with the browser visible.
cd /d "%~dp0b2b-lms-e2e"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Opening the download page - install the LTS version, then run this file again.
  start https://nodejs.org/en/download
  pause
  exit /b 1
)

echo === Installing dependencies ===
call npm install || goto :fail
echo === Installing Chromium browser ===
call npx playwright install chromium || goto :fail
echo === Type check ===
call npm run typecheck || goto :fail
echo.
echo Where should the run stop? Press Enter to run all 5 modules.
echo   Examples:  onboarding    cp:submit    cp:CO    fol:am-print    disbursement:CRCO
set "STOP_AT="
set /p "STOP_AT=Stop at: "
echo === Running full flow (browser visible) ===
call npm run test:headed
echo === Opening HTML report ===
call npx playwright show-report
pause
exit /b 0

:fail
echo.
echo Something failed above. Take a screenshot of this window and send it to Claude.
pause
exit /b 1
