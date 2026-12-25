#!/bin/bash
# ============================================================
# Challan Alert AI Agent — One-Command Deploy
# Works on: Badal Cloud, any Ubuntu/Debian VPS, any Linux server
# ============================================================
set -e

echo "============================================"
echo " Challan Alert AI Agent — Auto Deploy"
echo " Zero API cost. Self-learning. Runs forever."
echo "============================================"

# Install dependencies
echo "[1/5] Installing system packages..."
sudo apt-get update -qq
sudo apt-get install -y -qq python3 python3-pip python3-venv python3-dev git lxml 2>/dev/null || true

# Clone repo
echo "[2/5] Cloning repository..."
cd ~
if [ -d "challan-alert" ]; then
    cd challan-alert && git pull origin master
else
    git clone https://github.com/priyanshu007z/challan-alert.git
    cd challan-alert
fi
cd auto-scraper

# Python env
echo "[3/5] Setting up Python environment..."
python3 -m venv venv
source venv/bin/activate
pip install -q --upgrade pip
pip install -q -r requirements.txt

# .env — create if missing, check for token
if [ ! -f .env ]; then
    if [ -n "$GITHUB_TOKEN" ]; then
        cat > .env << ENVEOF
GITHUB_TOKEN=$GITHUB_TOKEN
GITHUB_REPO=priyanshu007z/challan-alert
GITHUB_BRANCH=master
CYCLE_INTERVAL=1800
ENVEOF
        echo "   .env created with provided token"
    else
        cp .env.example .env
        echo ""
        echo "============================================"
        echo " SETUP NEEDED: Add your GitHub token"
        echo "============================================"
        echo ""
        echo "  nano ~/challan-alert/auto-scraper/.env"
        echo ""
        echo "  Replace ghp_your_token_here with your real token."
        echo "  Then re-run: bash ~/challan-alert/auto-scraper/deploy.sh"
        echo ""
        exit 1
    fi
fi

# Verify token works
echo "[4/5] Verifying GitHub connection..."
source venv/bin/activate
python3 -c "
from dotenv import load_dotenv; load_dotenv()
import os
from github import Github, Auth
g = Github(auth=Auth.Token(os.getenv('GITHUB_TOKEN')))
r = g.get_repo('priyanshu007z/challan-alert')
print(f'   Connected: {r.full_name} ({r.get_commits().totalCount} commits)')
" || {
    echo "ERROR: GitHub token is invalid! Edit .env and fix it."
    exit 1
}

# Create systemd service
echo "[5/5] Creating systemd service..."
SCRIPT_DIR="$(pwd)"
sudo tee /etc/systemd/system/challan-agent.service > /dev/null << EOF
[Unit]
Description=Challan Alert AI Agent
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$SCRIPT_DIR
ExecStart=$SCRIPT_DIR/venv/bin/python3 $SCRIPT_DIR/scraper.py
Restart=always
RestartSec=30
Environment=PYTHONUNBUFFERED=1

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable challan-agent
sudo systemctl restart challan-agent

sleep 2
STATUS=$(sudo systemctl is-active challan-agent)

echo ""
echo "============================================"
if [ "$STATUS" = "active" ]; then
    echo " AI Agent is LIVE and running forever!"
else
    echo " Agent installed but may need attention."
    echo " Check: sudo journalctl -u challan-agent -n 20"
fi
echo "============================================"
echo ""
echo " What it does:"
echo "  - Searches the entire web every 30 minutes"
echo "  - Discovers new cities and areas on its own"
echo "  - Learns from every cycle and gets smarter"
echo "  - Auto-pushes new spots to your live website"
echo "  - Never stops (auto-restarts on crash/reboot)"
echo ""
echo " Useful commands:"
echo "  sudo systemctl status challan-agent     # Status"
echo "  sudo journalctl -u challan-agent -f     # Live logs"
echo "  sudo systemctl restart challan-agent    # Restart"
echo "  sudo systemctl stop challan-agent       # Stop"
echo "  cat logs/agent.log                      # Full log"
echo "  cat memory.json | python3 -m json.tool  # Agent memory"
echo ""
echo " Website: https://priyanshu007z.github.io/challan-alert/"
echo ""
