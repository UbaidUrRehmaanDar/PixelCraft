@echo off
setlocal
cd /d "%~dp0"
title PixelCraft Compiler Studio - compile
echo ==================================================
echo   PixelCraft Compiler Studio  -  COMPILE (build)
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [error] Node.js was not found on PATH.
  echo         Install Node 20 or newer from https://nodejs.org, then run this again.
  goto :failed
)

for /f "delims=" %%v in ('node -v') do set "NODE_VERSION=%%v"
echo [info] Node %NODE_VERSION%
echo.

if not exist "node_modules\" (
  echo [setup] Installing dependencies ^(first run, this takes a minute^)...
  if exist "package-lock.json" (
    call npm ci
  ) else (
    call npm install
  )
  if errorlevel 1 goto :failed
  echo.
)

echo [build] Type-checking and bundling into dist\ ...
call npm run build
if errorlevel 1 goto :failed

echo.
echo [ok] Build finished. The studio is ready in dist\.
echo.
set "OPEN_IT="
set /p "OPEN_IT=Open it now? [Y/n] "
if /i "%OPEN_IT%"=="n" goto :done
call "%~dp0run.bat"
goto :done

:failed
echo.
echo [failed] The build did not finish. Read the messages above.
pause
exit /b 1

:done
if /i not "%OPEN_IT%"=="n" exit /b 0
echo.
echo Double-click run.bat whenever you want to open the last build.
pause
exit /b 0
