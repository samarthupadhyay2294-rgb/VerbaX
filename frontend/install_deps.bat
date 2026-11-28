@echo off
cd /d %~dp0
:: Add Node.js to PATH if not already there
set PATH=C:\Program Files\nodejs;%PATH%
:: Install Tailwind CSS and dependencies
npm install tailwindcss@latest postcss@latest autoprefixer@latest 2>nul
echo.
echo === Tailwind CSS installation complete ===
echo.
:: Install React ecosystem packages
npm install lucide-react axios 2>nul
echo === Ecosystem packages installation complete ===
echo.
:: Initialize Tailwind CSS
npx tailwindcss init -p 2>nul
echo === Tailwind initialization complete ===
echo.
pause