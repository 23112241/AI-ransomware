@echo off
title RansomGuard AI - Start Demo Services
echo ===================================================
echo     RansomGuard AI - Starting Services
echo ===================================================
echo.

:: 1. Start Python AI Microservice in background via WSL
echo [*] Starting Python AI Microservice on http://localhost:8000 ...
start /B wsl -e bash -c "cd '/mnt/c/Users/yuhon/OneDrive/ドキュメント/Ransomware/ai-service' && python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000" > nul 2>&1

:: 2. Start Frontend Console on http://localhost:3000
echo [*] Starting SOC Security Console on http://localhost:3000 ...
cd /d "%~dp0frontend"
start "RansomGuard Frontend" cmd /c "npm.cmd run dev"

echo.
echo ===================================================
echo   SUCCESS! Services are starting up:
echo   - SOC Console:    http://localhost:3000
echo   - AI Microservice: http://localhost:8000
echo   - AI Swagger Docs: http://localhost:8000/docs
echo ===================================================
echo.
echo Opening browser in 3 seconds...
timeout /t 3 > nul
start http://localhost:3000
