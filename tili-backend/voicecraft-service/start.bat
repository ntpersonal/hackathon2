@echo off
echo ============================================================
echo   Starting Google Text-to-Speech Service
echo ============================================================
echo.

if not exist venv (
    echo ERROR: Virtual environment not found!
    echo Please run setup.bat first
    pause
    exit /b 1
)

echo Activating virtual environment...
call venv\Scripts\activate.bat

echo Starting service on http://localhost:5001...
echo Press Ctrl+C to stop
echo.

python app.py
