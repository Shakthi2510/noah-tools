@echo off
cd /d "%~dp0"
where py >nul 2>&1
if %errorlevel% equ 0 (
  py -3 server.py --open
) else (
  where python >nul 2>&1
  if errorlevel 1 (
    echo Python is required. Install Python 3, then run this script again.
    pause
    exit /b 1
  )
  python server.py --open
)
pause
