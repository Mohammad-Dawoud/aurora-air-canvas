@echo off
setlocal
set "PYTHONUTF8=1"

py -3 -c "import sys; raise SystemExit(sys.version_info < (3, 10))" >nul 2>&1
if not errorlevel 1 goto run_py
python -c "import sys; raise SystemExit(sys.version_info < (3, 10))" >nul 2>&1
if not errorlevel 1 goto run_python

echo AIR CANVAS - OFFLINE MODE
echo [ERROR] Python 3.10 or later is required.
goto failed

:run_py
py -3 "%~dp0scripts\serve_air_canvas.py" %*
goto finished

:run_python
python "%~dp0scripts\serve_air_canvas.py" %*

:finished
if not errorlevel 1 exit /b 0

:failed
echo [INFO] Press any key to close this window.
pause >nul
exit /b 1
