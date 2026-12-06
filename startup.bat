@echo off
chcp 65001 >nul
title Maintenance System

echo.
echo ==============================
echo   设备维保管理系统 v1.0.0
echo ==============================
echo.

for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr "IPv4"') do set LAN_IP=%%a
set LAN_IP=%LAN_IP:~1%

echo [1/2] Starting PocketBase (:8090)...
start "PocketBase" /min cmd /c "cd /d %~dp0pb && pocketbase.exe serve --http=0.0.0.0:8090"

timeout /t 2 /nobreak >nul

echo [2/2] Starting Web Server (:3001)...
start "Web" /min cmd /c "cd /d %~dp0 && npx vite preview --host --port 3001"

timeout /t 3 /nobreak >nul

echo.
echo ==============================
echo   ALL DONE
echo.
echo   Local:   http://localhost:3001
echo   Mobile:  http://%LAN_IP%:3001
echo   PB Admin: http://localhost:8090/_/
echo ==============================
echo.
echo   Tip: run "npm run build" after code changes
echo.

pause
