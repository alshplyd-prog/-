@echo off
chcp 65001 >nul
echo ======================================================
echo   Building Al-Karrar Desktop for Windows 10 / 11 (.exe)
echo ======================================================
echo.

call npm install
if errorlevel 1 (
  echo [ERROR] npm install failed.
  pause
  exit /b 1
)

call npm install --no-save electron electron-builder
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

call npx electron-builder --config electron-builder.json --win
if errorlevel 1 (
  echo [ERROR] Windows packaging failed.
  pause
  exit /b 1
)

echo.
echo [SUCCESS] Windows 10/11 installer & portable EXE generated in: release-windows\
explorer release-windows
pause
