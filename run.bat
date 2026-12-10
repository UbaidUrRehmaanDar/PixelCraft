@echo off
setlocal
cd /d "%~dp0"
title PixelCraft Compiler Studio - run last build
echo ==================================================
echo   PixelCraft Compiler Studio  -  RUN LAST BUILD
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [error] Node.js was not found on PATH.
  echo         Install Node 20 or newer from https://nodejs.org, then run this again.
  pause
  exit /b 1
)

if not exist "dist\index.html" (
  echo [error] There is no build in dist\ yet.
  echo.
  set "BUILD_NOW="
  set /p "BUILD_NOW=Compile it now? [Y/n] "
  if /i "%BUILD_NOW%"=="n" (
    echo Double-click compile.bat first, then run.bat.
    pause
    exit /b 1
  )
  call "%~dp0compile.bat"
  exit /b
)

node "scripts\run-dist.mjs" %*
set "RUN_CODE=%errorlevel%"
rem 0 = clean stop; 130 and -1073741510 = Ctrl+C, which is how you stop the server.
if not "%RUN_CODE%"=="0" if not "%RUN_CODE%"=="130" if not "%RUN_CODE%"=="-1073741510" (
  echo.
  echo [failed] The studio server stopped with an error. Read the messages above.
  pause
  exit /b 1
)
echo.
echo [ok] Server stopped.
exit /b 0
