@echo off
title Dither gullar
cd /d "%~dp0"
echo Dither gullar: http://localhost:5189  (to'xtatish uchun shu oynani yoping)
start "" http://localhost:5189
where python >nul 2>nul && (python -m http.server 5189 --bind 127.0.0.1 & goto :eof)
where py >nul 2>nul && (py -m http.server 5189 --bind 127.0.0.1 & goto :eof)
echo Python kerak.
pause
