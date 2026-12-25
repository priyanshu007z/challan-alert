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

# Install Python if missing
if ! command -v python3 &> /dev/null; then
    echo "Installing Python3..."
    sudo apt-get update && sudo apt-get install -y python3 python3-pip python3-venv
fi

# Setup
cd "$(dirname "$0")"
python3 -m venv venv
source venv/bin/activate
pip install -q -r requirements.txt

# Check .env
if [ ! -f .env ]; then
    cp .env.example .env
    echo ""
    echo "EDIT .env and add your GitHub token:"
    echo "  nano .env"
    echo ""
    echo "Get token: https://github.com/settings/tokens (repo scope)"
    exit 1
fi

# Create systemd service — runs FOREVER, auto-restarts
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
sudo systemctl start challan-agent

echo ""
echo "============================================"
echo " AI Agent is LIVE and running forever!"
echo "============================================"
echo ""
echo " It will:"
echo "  - Search the entire web every 30 minutes"
echo "  - Discover new cities and areas on its own"
echo "  - Learn from every cycle and get smarter"
echo "  - Auto-push new spots to your website"
echo "  - Never stop (auto-restarts on crash/reboot)"
echo ""
echo " Commands:"
echo "  sudo systemctl status challan-agent     # Status"
echo "  sudo journalctl -u challan-agent -f     # Live logs"
echo "  sudo systemctl restart challan-agent    # Restart"
echo "  sudo systemctl stop challan-agent       # Stop"
echo "  cat logs/agent.log                      # Log file"
echo "  cat memory.json | python3 -m json.tool  # Agent memory"
echo ""
