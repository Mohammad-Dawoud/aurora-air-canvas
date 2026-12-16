@echo off
setlocal
chcp 65001 >nul
set "PYTHONUTF8=1"

py -3 -c "import sys; raise SystemExit(sys.version_info < (3, 10))" >nul 2>&1
if not errorlevel 1 goto run_py
python -c "import sys; raise SystemExit(sys.version_info < (3, 10))" >nul 2>&1
if not errorlevel 1 goto run_python

echo تعذّر تشغيل التطبيق. يلزم توفر Python 3.10 أو أحدث على هذا الجهاز.
goto failed

:run_py
py -3 "%~dp0scripts\serve_air_canvas.py" %*
goto finished

:run_python
python "%~dp0scripts\serve_air_canvas.py" %*

:finished
if not errorlevel 1 exit /b 0

:failed
echo اضغط أي مفتاح لإغلاق النافذة.
pause >nul
exit /b 1
