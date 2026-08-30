@echo off
title Eorzea Loot Ledger Launcher
echo ========================================================
echo   Eorzea Loot Ledger - FFXIV Inventory ^& Utility Tracker
echo ========================================================
echo.

if not exist node_modules (
    echo [1/3] First run detected. Installing dependencies...
    call npm install
)

if not exist dist\server.cjs (
    echo [2/3] Building application bundle...
    call npm run build
)

echo [3/3] Launching Standalone Desktop Window...
call npx electron electron/main.cjs
if %errorlevel% neq 0 (
    echo Launching web mode fallback...
    start http://localhost:3000
    call npm start
)
