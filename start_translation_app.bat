@echo off
:: -------------------------------------------------------
:: start_translation_app.bat
:: One-click launcher for the Language Translation Tool
:: -------------------------------------------------------

set "PROJECT_DIR=C:\Users\Samarth upadhyay\Language-Translator"
set "BACKEND_DIR=%PROJECT_DIR%\backend"
set "FRONTEND_DIR=%PROJECT_DIR%\frontend"

:: Detect Python executable
set "PYTHON_EXE="
for /f "tokens=*" %%P in ('dir /b "%BACKEND_DIR%\venv\Scripts\python.exe"') do set "PYTHON_EXE=%%P"
if "%PYTHON_EXE%"=="" (
    echo ERROR: Python executable not found in venv\Scripts
    pause
    exit /b 1
)

:: Check that the engine environment exists
if not exist "%BACKEND_DIR%\venv\Scripts\libretranslate.exe" (
    echo WARNING: LibreTranslate executable not found at venv\Scripts\libretranslate.exe
)

echo.
echo === Language Translation Tool - Startup ===
echo Project directory: %PROJECT_DIR%
echo.

:: Step 1: Start the FastAPI backend
echo Starting FastAPI backend...
cd /d "%BACKEND_DIR%"
echo Running in development mode
%PYTHON_EXE% -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload --log-level info > "%PROJECT_DIR%\backend.log" 2>&1
set BACKEND_PID=%%
echo Backend started with PID %BACKEND_PID%
echo.

:: Step 2: Wait for backend to be ready
echo Waiting for backend to initialize (up to 60 seconds)...
:wait_backend
timeout /t 2 >nul
if "%TIME%"=="%START_TIME%" goto wait_backend
:: Check if backend is responding
for /L %%A in (1,1,30) do (
    curl -s http://127.0.0.1:8000/api/health >nul 2>&1
    if errorlevel==0 (
        echo Backend is ready.
        goto backend_ready
    )
    timeout /t 2 >nul
)
echo ERROR: Backend did not become ready within expected time.
type "%PROJECT_DIR%\backend.log"
pause
exit /b 1

:backend_ready
echo.
echo === Backend ready ===
echo.

:: Step 3: Start the frontend
echo Starting frontend development server...
cd /d "%FRONTEND_DIR%"
npm run dev -- --host 0.0.0.0 --port 5173 >> "%PROJECT_DIR%\frontend.log" 2>&1 &
echo Frontend starting on http://localhost:5173
echo.

:: Step 4: Wait for frontend and open browser
timeout /t 5 >nul
echo Opening application in default browser...
start "" "http://localhost:5173"

echo.
echo === Application is running ===
echo Backend:  http://127.0.0.1:8000
echo Frontend: http://localhost:5173
echo.
echo Press Ctrl+C to stop the application, or run stop_translation_app.bat
echo.

:: Wait for user to stop
:wait_loop
timeout /t 5 >nul
goto wait_loop