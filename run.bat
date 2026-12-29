@echo off
title FairScreen — Bias-Aware AI Resume Screening Server
echo ============================================================
echo   FairScreen Full-Stack Launcher (Flask + SQLite + ML)
echo ============================================================
echo.
where python >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Python is not installed or not in PATH.
    pause
    exit /b 1
)
echo Starting server at http://127.0.0.1:5000 ...
echo Demo Candidate: candidate@fairscreen.demo / FairDemo@2026
echo Demo Recruiter: recruiter@fairscreen.demo / FairAdmin@2026
echo.
start "" "http://127.0.0.1:5000"
python app.py
pause
