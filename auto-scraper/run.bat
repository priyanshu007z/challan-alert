@echo off
title Challan Alert AI Agent - Running Forever
echo ============================================
echo  Challan Alert AI Agent
echo  Unlimited Search - Self-Learning - Forever
echo ============================================
echo.

cd /d "%~dp0"

REM Install dependencies
pip install -q requests beautifulsoup4 lxml python-dotenv PyGithub 2>nul

echo Starting agent... Press Ctrl+C to stop.
echo.

:loop
python scraper.py
echo.
echo Agent crashed or stopped. Restarting in 30s...
timeout /t 30 /nobreak >nul
goto loop
