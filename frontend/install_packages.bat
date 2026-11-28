@echo off
cd /d %~dp0
npm install tailwindcss@latest postcss@latest autoprefixer@latest 2>&1
npm install lucide-react axios 2>&1
echo Installation complete
pause