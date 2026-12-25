#!/bin/bash
# ============================================================
# Challan Alert Auto-Scraper - Deployment Script
# Deploy on Badal Cloud, any VPS, or any Linux server
# ============================================================

set -e

echo "============================================"
echo " Challan Alert Auto-Scraper Deployment"
echo "============================================"

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "Installing Python3..."
    sudo apt-get update && sudo apt-get install -y python3 python3-pip python3-venv
fi

# Create virtual environment
echo "Setting up virtual environment..."
python3 -m venv venv
source venv/bin/activate

# Install dependencies
echo "Installing dependencies..."
pip install -r requirements.txt

# Check for .env file
if [ ! -f .env ]; then
    echo ""
    echo "ERROR: .env file not found!"
    echo "Copy .env.example to .env and add your GitHub token:"
    echo "  cp .env.example .env"
    echo "  nano .env"
    echo ""
    echo "Get a GitHub token at: https://github.com/settings/tokens"
    echo "Select 'repo' scope."
    exit 1
fi

# Create systemd service for auto-start
echo "Creating systemd service..."
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
sudo tee /etc/systemd/system/challan-scraper.service > /dev/null << EOF
[Unit]
Description=Challan Alert Auto-Scraper
After=network.target
Wants=network-online.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$SCRIPT_DIR
ExecStart=$SCRIPT_DIR/venv/bin/python3 $SCRIPT_DIR/scraper.py
Restart=always
RestartSec=60
Environment=PYTHONUNBUFFERED=1

[Install]
WantedBy=multi-user.target
EOF

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable challan-scraper.service
sudo systemctl start challan-scraper.service

echo ""
echo "============================================"
echo " Deployment Complete!"
echo "============================================"
echo ""
echo "The scraper is now running as a system service."
echo "It will automatically restart on reboot."
echo ""
echo "Useful commands:"
echo "  sudo systemctl status challan-scraper    # Check status"
echo "  sudo journalctl -u challan-scraper -f    # View live logs"
echo "  sudo systemctl restart challan-scraper   # Restart"
echo "  sudo systemctl stop challan-scraper      # Stop"
echo "  tail -f scraper.log                      # View scraper log"
echo ""
