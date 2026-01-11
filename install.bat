@echo off
echo 🚀 WhatsApp Bot Installation Script
echo ===================================

echo.
echo 📋 Checking prerequisites...

:: Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 16+ from https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js found: 
node --version

:: Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm.
    pause
    exit /b 1
)

echo ✅ npm found: 
npm --version

echo.
echo 📦 Installing dependencies...
npm install

if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo ⚙️ Setting up environment...
if not exist .env (
    copy .env.example .env
    echo ✅ Created .env file from template
    echo 📝 Please edit .env file with your configuration
) else (
    echo ℹ️ .env file already exists
)

echo.
echo 🏗️ Building project...
npm run build

if %errorlevel% neq 0 (
    echo ❌ Build failed
    pause
    exit /b 1
)

echo.
echo 📁 Creating required directories...
if not exist "chat_files" mkdir chat_files
if not exist "sessions" mkdir sessions
if not exist "logs" mkdir logs

echo ✅ Directories created

echo.
echo 🎉 Installation completed successfully!
echo.
echo 🚀 To start the bot:
echo    npm run dev    (development mode)
echo    npm start      (production mode)
echo.
echo 📖 Check README.md for detailed instructions
echo.

pause
