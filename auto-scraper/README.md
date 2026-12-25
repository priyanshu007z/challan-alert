# Challan Alert Auto-Scraper

Continuously scrapes the entire web for traffic challan spots across India and auto-updates the Challan Alert website.

## What it does

- Searches DuckDuckGo, Google News RSS, and Bing for challan/traffic camera news
- Scrapes article text and extracts location names
- Geocodes locations using OpenStreetMap Nominatim (free)
- Deduplicates against existing spots (500m radius)
- Classifies spots by category (speed camera, ITMS, police checkpoint, etc.)
- Pushes new spots to GitHub automatically
- Bumps cache version so the live site updates
- Runs forever in a loop, one cycle per hour

## Coverage

- All 75 districts of Uttar Pradesh
- Delhi NCR
- Major cities across all Indian states
- Expressways, highways, toll plazas

## Setup

### 1. Create a GitHub Personal Access Token

Go to https://github.com/settings/tokens and create a token with `repo` scope.

### 2. Configure

```bash
cp .env.example .env
# Edit .env and add your GITHUB_TOKEN
```

### 3. Run locally (Windows)

```
run.bat
```

### 3. Deploy on Badal Cloud / Linux server

```bash
chmod +x deploy.sh
./deploy.sh
```

This creates a systemd service that runs forever and auto-restarts.

## Commands (after deployment)

```bash
sudo systemctl status challan-scraper    # Check status
sudo journalctl -u challan-scraper -f    # Live logs
sudo systemctl restart challan-scraper   # Restart
sudo systemctl stop challan-scraper      # Stop
tail -f scraper.log                      # Scraper log file
```

## Configuration (.env)

| Variable | Default | Description |
|----------|---------|-------------|
| GITHUB_TOKEN | (required) | GitHub PAT with repo scope |
| GITHUB_REPO | priyanshu007z/challan-alert | Target repository |
| GITHUB_BRANCH | master | Branch to push to |
| SEARCH_INTERVAL | 3600 | Seconds between full search cycles |
| MAX_PAGES_PER_QUERY | 3 | Search pages per query |
| MIN_DISTANCE_METERS | 500 | Min distance between spots |
| LOG_LEVEL | INFO | DEBUG/INFO/WARNING/ERROR |
