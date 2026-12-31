@echo off
setlocal EnableExtensions EnableDelayedExpansion
title Fikra Store - Fast Start

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"
set "BACKEND_DIR=%ROOT_DIR%\fikra-store-backend"
set "FRONTEND_DIR=%ROOT_DIR%\fikra-store-frontend"
set "BACKEND_EXE=%BACKEND_DIR%\target\debug\fikra-store-rust.exe"
set "DOCKER_EXE=%ProgramFiles%\Docker\Docker\Docker Desktop.exe"

set "FORCE_BUILD=0"
if /I "%~1"=="--build" set "FORCE_BUILD=1"

echo [1/4] Checking Docker...
where docker >nul 2>&1
if errorlevel 1 goto no_docker
docker info >nul 2>&1
if not errorlevel 1 goto docker_ready

echo Docker is not running. Starting Docker Desktop...
if not exist "%DOCKER_EXE%" goto no_docker_desktop
start "" "%DOCKER_EXE%"
set /a TRIES=0
:wait_docker
docker info >nul 2>&1
if not errorlevel 1 goto docker_ready
set /a TRIES+=1
if !TRIES! GEQ 90 goto docker_timeout
"%SystemRoot%\System32\ping.exe" -n 3 127.0.0.1 >nul
goto wait_docker

:docker_ready
echo [2/4] Starting PostgreSQL...
if not exist "%BACKEND_DIR%\docker-compose.yml" goto no_backend
pushd "%BACKEND_DIR%"
docker compose up -d --wait
if errorlevel 1 goto db_failed
popd

echo [3/4] Starting backend on http://127.0.0.1:3000 ...
call :port_open 3000
if not errorlevel 1 (
    if "%FORCE_BUILD%"=="0" goto backend_already
    echo Port 3000 is already in use; stop the running backend first to rebuild.
    goto backend_already
)
if "%FORCE_BUILD%"=="1" goto build_backend
if exist "%BACKEND_EXE%" goto run_backend
:build_backend
echo Building backend binary...
pushd "%BACKEND_DIR%"
cargo build
if errorlevel 1 goto build_failed
popd
:run_backend
start "Fikra Backend" /D "%BACKEND_DIR%" cmd /k "set DATABASE_URL=&& "%BACKEND_EXE%""
set /a TRIES=0
:wait_backend
call :port_open 3000
if not errorlevel 1 goto backend_ready
set /a TRIES+=1
if !TRIES! GEQ 30 goto backend_timeout
"%SystemRoot%\System32\ping.exe" -n 2 127.0.0.1 >nul
goto wait_backend
:backend_already
echo Backend is already running.
:backend_ready

echo [4/4] Starting frontend on http://127.0.0.1:8080 ...
call :port_open 8080
if not errorlevel 1 goto frontend_already
if exist "%FRONTEND_DIR%\node_modules" goto run_frontend
echo Installing frontend packages...
pushd "%FRONTEND_DIR%"
call pnpm install
if errorlevel 1 goto install_failed
popd
:run_frontend
start "Fikra Frontend" /D "%FRONTEND_DIR%" cmd /k pnpm dev
set /a TRIES=0
:wait_frontend
call :port_open 8080
if not errorlevel 1 goto frontend_ready
set /a TRIES+=1
if !TRIES! GEQ 30 goto frontend_timeout
"%SystemRoot%\System32\ping.exe" -n 2 127.0.0.1 >nul
goto wait_frontend
:frontend_already
echo Frontend is already running.
:frontend_ready

echo.
echo Fikra Store is ready:
echo   Store ^& Admin : http://127.0.0.1:8080
echo   Backend API   : http://127.0.0.1:3000/api/v1
echo   Health Check  : http://127.0.0.1:3000/health
echo   PostgreSQL    : 127.0.0.1:5433
echo.
echo Tip: run "start.cmd --build" after editing Rust files.
exit /b 0

:port_open
netstat -ano | findstr /R /C:"127\.0\.0\.1:%1 .*LISTENING" /C:"0\.0\.0\.0:%1 .*LISTENING" >nul
exit /b %errorlevel%

:no_docker
echo ERROR: Docker is not installed or not in PATH.
exit /b 1
:no_docker_desktop
echo ERROR: Docker Desktop was not found. Start Docker manually and run this script again.
exit /b 1
:docker_timeout
echo ERROR: Docker did not start in time.
exit /b 1
:no_backend
echo ERROR: Backend folder not found at %BACKEND_DIR%.
exit /b 1
:db_failed
popd
echo ERROR: Database failed to start.
exit /b 1
:build_failed
popd
echo ERROR: Backend build failed.
exit /b 1
:backend_timeout
echo ERROR: Backend did not start. Check the "Fikra Backend" window.
exit /b 1
:install_failed
popd
echo ERROR: pnpm install failed.
exit /b 1
:frontend_timeout
echo ERROR: Frontend did not start. Check the "Fikra Frontend" window.
exit /b 1
