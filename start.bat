@echo off
rem Installs what is missing, then starts the backend and the web page.
cd /d "%~dp0backend"
if not exist .venv python -m venv .venv
.venv\Scripts\python -m pip install -q --disable-pip-version-check -r requirements.txt || goto failed
start "Backend (keep open)" .venv\Scripts\python manage.py runserver

cd /d "%~dp0frontend"
call npm install --no-audit --no-fund || goto failed
call npm run dev -- --open
exit /b

:failed
echo Setup failed. Check that Python 3.12+ and Node 20+ are installed and that you are online.
pause
