@echo off
chcp 65001 >nul
cd /d "%~dp0"
powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\uninstall.ps1"
if errorlevel 1 (
  echo.
  echo Uninstall failed. Exit code: %errorlevel%
  pause
  exit /b %errorlevel%
)
pause
