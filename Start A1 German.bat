@echo off
title A1 German - keep this window open while practicing
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  python server.py
) else (
  py server.py
)
if errorlevel 1 (
  echo.
  echo Could not start the app. Is Python installed?
  pause
)
