@echo off
echo ============================================
echo  Challan Alert Auto-Scraper (Windows)
echo ============================================

REM Check if venv exists
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

REM Activate venv
call venv\Scripts\activate.bat

REM Install dependencies
echo Installing dependencies...
pip install -r requirements.txt

REM Check .env
if not exist ".env" (
    echo.
    echo ERROR: .env file not found!
    echo Copy .env.example to .env and add your GitHub token.
    echo Get a token at: https://github.com/settings/tokens
    pause
    exit /b 1
)

echo Starting scraper...
python scraper.py
