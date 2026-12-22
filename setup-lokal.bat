@echo off
setlocal
title Bumi Charcoal - setup lokal
cd /d "%~dp0"

echo ============================================================
echo  Bumi Charcoal - instalasi dan verifikasi lokal (Fase 0-1)
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [X] Node.js belum terpasang.
  echo     Install versi LTS dari https://nodejs.org lalu klik file ini lagi.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do echo Node.js %%v terdeteksi.
echo.

echo [1/6] Menghapus node_modules lama (versi Mac)...
if exist node_modules rmdir /s /q node_modules
if exist .next rmdir /s /q .next

echo [2/6] Memasang paket (npm install), bisa beberapa menit...
call npm install
if errorlevel 1 goto :gagal

echo [3/6] Membuat ulang database lokal (hanya berisi data demo)...
if exist prisma\dev.db del /q prisma\dev.db
if exist prisma\dev.db-journal del /q prisma\dev.db-journal
call npx prisma migrate dev --name fase-0-1 --skip-seed
if errorlevel 1 goto :gagal

echo [4/6] Mengisi data demo...
call npm run db:seed
if errorlevel 1 goto :gagal

echo [5/6] Pemeriksaan TypeScript dan unit test...
call npm run typecheck
if errorlevel 1 goto :gagal
call npm test
if errorlevel 1 goto :gagal

echo.
echo [6/6] SEMUA LULUS. Menjalankan aplikasi di http://localhost:3000
echo       Tutup jendela ini untuk menghentikan aplikasi.
echo.
start "" http://localhost:3000/login
call npm run dev
goto :eof

:gagal
echo.
echo [X] Ada langkah yang gagal. Salin pesan error di atas dan kirim ke Claude.
pause
exit /b 1
