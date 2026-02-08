@echo off
echo ============================================================
echo   Installing Axios and Starting Server
echo ============================================================
echo.

echo Step 1: Installing axios...
call npm install axios
echo.

if errorlevel 1 (
    echo ERROR: Failed to install axios
    pause
    exit /b 1
)

echo ✓ Axios installed successfully!
echo.

echo Step 2: Starting server...
echo.
npm run dev
