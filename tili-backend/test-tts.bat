@echo off
echo ============================================================
echo   Testing TTS Setup
echo ============================================================
echo.

echo Step 1: Testing Python Service...
curl http://localhost:5001/health
echo.
echo.

echo Step 2: Testing Backend API...
curl http://localhost:5000/api/tts/health
echo.
echo.

echo ============================================================
echo   Test Complete
echo ============================================================
echo.
echo If both tests returned JSON responses, everything is working!
echo If you see errors, make sure:
echo   1. Python service is running (start.bat)
echo   2. Backend is running (npm start)
echo   3. Axios is installed (npm install axios)
echo.
pause
