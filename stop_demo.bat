@echo off
title RansomGuard AI - Stop Demo Services
echo ===================================================
echo     RansomGuard AI - Stopping All Services
echo ===================================================
echo.

:: 1. Free Port 3000 (Frontend Vite / Node)
echo [*] Stopping Frontend on port 3000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000') do (
    taskkill /F /PID %%a > nul 2>&1
)

:: 2. Stop Python AI Microservice (Uvicorn / WSL)
echo [*] Stopping AI Microservice on port 8000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000') do (
    taskkill /F /PID %%a > nul 2>&1
)
wsl -e bash -c "pkill -f uvicorn" > nul 2>&1

:: 3. Stop Backend if running on port 8080
echo [*] Freeing port 8080...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8080') do (
    taskkill /F /PID %%a > nul 2>&1
)

:: 4. Stop Docker containers if active
docker compose down > nul 2>&1

echo.
echo ===================================================
echo   All RansomGuard services have been shut down.
echo ===================================================
echo.
pause
