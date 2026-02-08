@echo off
echo ============================================================
echo   Google Text-to-Speech Service - Quick Setup
echo ============================================================
echo.

echo Step 1: Creating virtual environment...
python -m venv venv
if errorlevel 1 (
    echo ERROR: Failed to create virtual environment
    echo Make sure Python 3.8+ is installed
    pause
    exit /b 1
)
echo ✓ Virtual environment created
echo.

echo Step 2: Activating virtual environment...
call venv\Scripts\activate.bat
echo ✓ Virtual environment activated
echo.

echo Step 3: Installing dependencies...
pip install -r requirements.txt
if errorlevel 1 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)
echo ✓ Dependencies installed
echo.

echo ============================================================
echo   Setup Complete! 🎉
echo ============================================================
echo.
echo To start the service:
echo   1. Activate virtual environment: venv\Scripts\activate
echo   2. Run the service: python app.py
echo.
echo The service will run on http://localhost:5001
echo ============================================================
pause
