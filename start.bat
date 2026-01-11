@echo off
title WhatsApp Bot
echo 🤖 Starting WhatsApp Bot...
echo ========================

:: Check if built files exist
if not exist "dist\main.js" (
    echo 📦 Building project first...
    npm run build
    if %errorlevel% neq 0 (
        echo ❌ Build failed
        pause
        exit /b 1
    )
)

:: Start the bot
echo 🚀 Launching bot...
npm start

pause
