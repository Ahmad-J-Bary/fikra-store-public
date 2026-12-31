@echo off
setlocal EnableExtensions EnableDelayedExpansion
title Fikra Store - Start

rem Frontend folder is where this script lives; backend is the sibling folder.
set "FRONTEND_DIR=%~dp0"
if "%FRONTEND_DIR:~-1%"=="\" set "FRONTEND_DIR=%FRONTEND_DIR:~0,-1%"
for %%I in ("%FRONTEND_DIR%\..") do set "PARENT_DIR=%%~fI"
set "BACKEND_DIR=%PARENT_DIR%\fikra-store-backend"
set "BACKEND_EXE=%BACKEND_DIR%\target\debug\fikra-store-rust.exe"
set "DOCKER_EXE=%ProgramFiles%\Docker\Docker\Docker Desktop.exe"

echo [1/5] Checking Docker...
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
echo [2/5] Starting database...
if not exist "%BACKEND_DIR%\docker-compose.yml" goto no_backend
pushd "%BACKEND_DIR%"
docker compose up -d --wait
if errorlevel 1 goto db_failed
popd

echo [3/5] Starting backend on http://127.0.0.1:3000 ...
call :port_open 3000
if not errorlevel 1 goto backend_already
if exist "%BACKEND_EXE%" goto run_backend
echo Backend binary not found. Building it, this can take a few minutes...
pushd "%BACKEND_DIR%"
cargo build
if errorlevel 1 goto build_failed
popd
:run_backend
start "Fikra Backend" /D "%BACKEND_DIR%" cmd /k ""%BACKEND_EXE%""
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

echo [4/5] Starting storefront on http://127.0.0.1:8090 ...
call :port_open 8090
if not errorlevel 1 goto frontend_already
if exist "%FRONTEND_DIR%\node_modules" goto run_frontend
echo Installing frontend packages...
pushd "%FRONTEND_DIR%"
call pnpm install
if errorlevel 1 goto install_failed
popd
:run_frontend
start "Fikra Storefront" /D "%FRONTEND_DIR%" cmd /k "set FIKRA_DEV_PORT=8090&& set FIKRA_API_PROXY=http://127.0.0.1:3000&& pnpm dev"
set /a TRIES=0
:wait_frontend
call :port_open 8090
if not errorlevel 1 goto frontend_ready
set /a TRIES+=1
if !TRIES! GEQ 30 goto frontend_timeout
"%SystemRoot%\System32\ping.exe" -n 2 127.0.0.1 >nul
goto wait_frontend
:frontend_already
echo Storefront is already running.
:frontend_ready

echo [5/5] Starting admin on http://127.0.0.1:8091 ...
call :port_open 8091
if not errorlevel 1 goto admin_already
start "Fikra Admin" /D "%FRONTEND_DIR%" cmd /k "set FIKRA_ADMIN_PORT=8091&& set FIKRA_API_PROXY=http://127.0.0.1:3000&& set VITE_STORE_ORIGIN=http://127.0.0.1:8090&& pnpm dev:admin"
set /a TRIES=0
:wait_admin
call :port_open 8091
if not errorlevel 1 goto admin_ready
set /a TRIES+=1
if !TRIES! GEQ 30 goto admin_timeout
"%SystemRoot%\System32\ping.exe" -n 2 127.0.0.1 >nul
goto wait_admin
:admin_already
echo Admin is already running.
:admin_ready

echo.
echo All parts are running:
echo   Storefront      : http://127.0.0.1:8090
echo   Admin           : http://127.0.0.1:8091/admin
echo   Backend API     : http://127.0.0.1:3000/api/v1
echo   Database        : 127.0.0.1:5433
echo.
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
echo ERROR: Storefront did not start. Check the "Fikra Storefront" window.
exit /b 1
:admin_timeout
echo ERROR: Admin did not start. Check the "Fikra Admin" window.
exit /b 1
