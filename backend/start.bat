@echo off
rem Start the Genda API on 0.0.0.0:8000 with the project venv.
rem Usage: double-click this file, or run start.bat in a terminal.
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
  echo No venv found. Run: python -m venv .venv ^&^& .venv\Scripts\python.exe -m pip install -r requirements.txt
  exit /b 1
)

if not defined API_HOST set "API_HOST=0.0.0.0"
if not defined API_PORT set "API_PORT=8000"

".venv\Scripts\python.exe" -m app.cli serve %*
