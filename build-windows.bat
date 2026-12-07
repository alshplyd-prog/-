@echo off
chcp 65001 >nul
echo ======================================================
echo   Building Al-Karrar Desktop for Windows 10 / 11 (.exe)
echo ======================================================
echo.

if exist package-lock.json del /f /q package-lock.json

call npm install --legacy-peer-deps
if errorlevel 1 (
  echo [ERROR] npm install failed.
  pause
  exit /b 1
)

call npm install --no-save --legacy-peer-deps @rollup/rollup-win32-x64-msvc electron electron-builder
if errorlevel 1 (
  echo [ERROR] Failed to install Electron packager.
  pause
  exit /b 1
)

call npm run build
if errorlevel 1 (
  echo [ERROR] Web & server build failed.
  pause
  exit /b 1
)

set CSC_IDENTITY_AUTO_DISCOVERY=false
call node_modules\.bin\electron-builder.cmd --config electron-builder.json --win --x64 --publish never
if errorlevel 1 (
  echo [ERROR] Windows packaging failed.
  pause
  exit /b 1
)

echo.
echo [SUCCESS] Windows 10/11 installer & portable EXE generated in: release\
explorer release
pause
