@echo off
title Bumi Charcoal - server lokal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js belum terpasang. & pause & exit /b 1)
if not exist node_modules (echo Folder node_modules belum ada. Jalankan setup-lokal.bat dulu. & pause & exit /b 1)
echo Menyalakan website di http://localhost:3000 ...
echo Tutup jendela ini untuk mematikan server.
start "" http://localhost:3000
call npm run dev
pause
