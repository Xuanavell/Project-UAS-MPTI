@echo off
title SiagaGempa Jateng - Server Demo PWA (SKPL-SC-08)
cd /d "%~dp0"

echo ==============================================================
echo   SiagaGempa Jateng - Aplikasi Demo PWA (SKPL-SC-08 Rev. B)
echo   Sistem Informasi ^& Peringatan Dini Gempa (BMKG)
echo ==============================================================
echo.

set PHP_BIN=php
if exist "D:\php-8.5.8\php.exe" set PHP_BIN=D:\php-8.5.8\php.exe

echo Menjalankan server lokal di http://localhost:8085 ...
echo Tekan Ctrl+C untuk menghentikan server.
echo.

start "" http://localhost:8085
"%PHP_BIN%" -S localhost:8085
pause
