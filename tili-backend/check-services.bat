@echo off
echo ============================================================
echo   Checking Services Status
echo ============================================================
echo.

echo Checking Node.js Backend (port 5000)...
curl -s http://localhost:5000/health
echo.
echo.

echo Checking Python TTS Service (port 5001)...
curl -s http://localhost:5001/health
echo.
echo.

echo Checking TTS API (through backend)...
curl -s http://localhost:5000/api/tts/health
echo.
echo.

echo ============================================================
echo   Status Check Complete
echo ============================================================
echo.
echo If you see JSON responses above, services are running!
echo.
echo If you see errors:
echo   - Node.js Backend: Run "npm run dev" in tili-backend folder
echo   - Python Service: Run "start.bat" in voicecraft-service folder
echo.
pause
