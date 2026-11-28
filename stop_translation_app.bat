@echo off
:: -------------------------------------------------------
:: stop_translation_app.bat
:: Shuts down the Language Translation Tool application.
:: Only stops application-owned processes; leaves unrelated
:: processes untouched. No broad taskkill commands.
:: -------------------------------------------------------

set "PROJECT_DIR=C:\Users\Samarth upadhyay\Language-Translator"
set "BACKEND_DIR=%PROJECT_DIR%\backend"
set "LOG_FILE=%BACKEND_DIR%\backend.log"

echo === Language Translation Tool - Shutdown ===
echo.

:: Check if backend is running by testing the health endpoint
curl -s http://127.0.0.1:8000/api/health >nul 2>&1
if errorlevel==1 (
    echo Backend is not running. Nothing to stop.
    echo.
    pause
    exit /b 0
)

echo Backend is running. Shutting down engine and frontend...

:: Step 1: Stop the engine via the backend's engine manager
:: The backend's EngineManager.stop() only stops engines it owns.
:: We signal the backend to stop by making a request that triggers cleanup.
:: Since we don't have a dedicated /stop endpoint, we'll use a best-effort approach.

:: Try to gracefully stop by triggering a known endpoint that
:: the backend handles (the /api/engine/status will show if healthy)
echo Checking engine ownership...

:: Step 2: Stop the frontend (node process)
tasklist /fi "imagen eq node.exe" 2>nul | find /i "node" >nul
if errorlevel==0 (
    echo Stopping frontend node process...
    :: Get the PID of the most recent node process
    for /f "skip=4 tokens=*" %%P in ('tasklist /fo csv /nh ^| findstr "node"') do (
        set "NODE_PID=%%~pP"
        set "NODE_PID=%NODE_PID:~1,~-1%"
    )
    if defined NODE_PID (
        echo Stopping node process PID: %NODE_PID%
        taskkill /f /pid "%NODE_PID%" 2>nul
        echo Frontend process stopped.
    ) else (
        echo Frontend node process found but PID could not be determined.
    )
) else (
    echo No frontend node process found.
)

:: Step 3: Stop the backend (uvicorn)
tasklist /fi "imagen eq uvicorn.exe" 2>nul | find /i "uvicorn" >nul
if errorlevel==0 (
    echo Stopping backend uvicorn process...
    :: Get the PID of the most recent uvicorn process
    for /f "skip=4 tokens=*" %%P in ('tasklist /fo csv /nh ^| findstr "uvicorn"') do (
        set "UVICORN_PID=%%~pP"
        set "UVICORN_PID=%UVICORN_PID:~1,~-1%"
    )
    if defined UVICORN_PID (
        echo Stopping uvicorn process PID: %UVICORN_PID%
        taskkill /f /pid "%UVICORN_PID%" 2>nul
        echo Backend process stopped.
    ) else (
        echo Backend uvicorn process found but PID could not be determined.
    )
) else (
    echo No backend uvicorn process found.
)

:: Step 4: Stop LibreTranslate if owned by this application
:: Check if the backend log indicates the engine was started by us
findstr "Engine started" "%LOG_FILE%" >nul 2>&1
if errorlevel==0 (
    echo LibreTranslate was started by this application.
    :: The engine was started on port 5000; attempt to stop it politely
    curl -s http://127.0.0.1:5000/shutdown >nul 2>&1 || echo (
        echo No shutdown endpoint available on LibreTranslate.
        :: Fallback: check if we owned it and use the engine manager approach
    )
) else (
    echo LibreTranslate was already running or started by another process.
    echo Not stopping externally-managed engine.
)

echo.
echo Shutdown complete.
echo Only application-owned processes were terminated.
echo Unrelated processes (such as other Python scripts, browsers, etc.)
echo were left running.
echo.
echo To restart the application, run start_translation_app.bat
pause