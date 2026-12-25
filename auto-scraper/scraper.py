#!/usr/bin/env python3
"""
Challan Alert Auto-Scraper
Continuously scrapes the web for traffic challan spots across India.
Pushes new spots to GitHub automatically.
Designed to run forever on Badal Cloud or any server.
"""

import os
import re
import json
import time
import math
import hashlib
import logging
import random
import base64
from datetime import datetime, timezone
from urllib.parse import quote_plus, urljoin, urlparse

import requests
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from github import Github, GithubException

load_dotenv()

logging.basicConfig(
    level=getattr(logging, os.getenv('LOG_LEVEL', 'INFO')),
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('scraper.log', encoding='utf-8')
    ]
)
log = logging.getLogger('challan-scraper')

# ============================================================
# CONFIGURATION
# ============================================================

GITHUB_TOKEN = os.getenv('GITHUB_TOKEN', '')
GITHUB_REPO = os.getenv('GITHUB_REPO', 'priyanshu007z/challan-alert')
GITHUB_BRANCH = os.getenv('GITHUB_BRANCH', 'master')
SEARCH_INTERVAL = int(os.getenv('SEARCH_INTERVAL', '3600'))
MAX_PAGES = int(os.getenv('MAX_PAGES_PER_QUERY', '3'))
MIN_DIST = int(os.getenv('MIN_DISTANCE_METERS', '500'))
DATA_JS_PATH = 'js/data.js'

USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
]

# All Indian states and major cities to search
INDIA_REGIONS = {
    # Uttar Pradesh districts
    'uttar_pradesh': [
        'Lucknow', 'Varanasi', 'Kanpur', 'Agra', 'Prayagraj', 'Noida',
        'Ghaziabad', 'Meerut', 'Gorakhpur', 'Bareilly', 'Aligarh',
        'Moradabad', 'Saharanpur', 'Jhansi', 'Mathura', 'Ayodhya',
        'Firozabad', 'Muzaffarnagar', 'Shahjahanpur', 'Rampur',
        'Jaunpur', 'Mirzapur', 'Sultanpur', 'Azamgarh', 'Basti',
        'Deoria', 'Ballia', 'Ghazipur', 'Mau', 'Sonbhadra',
        'Chandauli', 'Bhadohi', 'Pratapgarh', 'Fatehpur', 'Unnao',
        'Rae Bareli', 'Sitapur', 'Hardoi', 'Barabanki', 'Etawah',
        'Mainpuri', 'Budaun', 'Pilibhit', 'Bijnor', 'Hathras',
        'Bulandshahr', 'Hapur', 'Shamli', 'Baghpat', 'Sambhal',
        'Kushinagar', 'Maharajganj', 'Lakhimpur Kheri',
    ],
    # Other states (expand over time)
    'delhi': ['Delhi', 'New Delhi', 'South Delhi', 'East Delhi', 'West Delhi'],
    'maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Aurangabad'],
    'karnataka': ['Bangalore', 'Mysore', 'Hubli', 'Mangalore'],
    'tamil_nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Salem'],
    'telangana': ['Hyderabad', 'Warangal', 'Nizamabad'],
    'rajasthan': ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer'],
    'madhya_pradesh': ['Bhopal', 'Indore', 'Jabalpur', 'Gwalior'],
    'gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
    'west_bengal': ['Kolkata', 'Howrah', 'Durgapur', 'Siliguri'],
    'bihar': ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur'],
    'punjab': ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar'],
    'haryana': ['Gurugram', 'Faridabad', 'Panipat', 'Karnal', 'Hisar'],
    'uttarakhand': ['Dehradun', 'Haridwar', 'Rishikesh', 'Haldwani'],
    'jharkhand': ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro'],
    'chhattisgarh': ['Raipur', 'Bilaspur', 'Durg'],
    'odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela'],
    'kerala': ['Kochi', 'Thiruvananthapuram', 'Kozhikode'],
    'andhra_pradesh': ['Visakhapatnam', 'Vijayawada', 'Tirupati'],
    'assam': ['Guwahati', 'Dibrugarh'],
    'goa': ['Panaji', 'Margao'],
}

SEARCH_QUERIES = [
    'traffic challan camera {city} {state}',
    'speed camera location {city}',
    'ITMS camera {city} challan',
    'ANPR camera {city} traffic',
    'traffic police checking {city} {state}',
    'hidden speed camera {city}',
    'e-challan spot {city}',
    'traffic violation camera {city} 2026',
    'red light camera {city} {state}',
    'challan drive {city} police',
    'speed trap {city} highway',
    'traffic camera fine {city}',
    'interceptor vehicle {city} traffic',
    'drunk driving checking {city}',
    'toll plaza speed camera {city}',
    'expressway camera {city}',
]

CATEGORY_KEYWORDS = {
    'speed_camera': ['speed camera', 'speed gun', 'speed trap', 'overspeeding', 'speed limit', 'speed detection', 'radar gun', 'speed laser'],
    'red_light_camera': ['red light camera', 'red light violation', 'signal jump', 'RLVD', 'signal violation'],
    'police_checkpoint': ['police checking', 'traffic police', 'checkpoint', 'nakabandi', 'police naaka', 'checking drive', 'document check', 'licence check'],
    'itms_camera': ['ITMS', 'intelligent traffic', 'smart city camera', 'AI camera', 'surveillance camera', 'CCTV traffic'],
    'anpr_camera': ['ANPR', 'number plate', 'automatic number', 'number plate recognition', 'plate reader', 'number plate camera'],
    'mobile_patrol': ['interceptor', 'mobile patrol', 'highway patrol', 'drunk driving', 'breathalyser', 'special drive', 'mega drive'],
    'community_reported': ['hidden camera', 'hidden spot', 'secret camera', 'unreported'],
}

VIOLATION_KEYWORDS = {
    'Helmet': ['helmet', 'without helmet', 'no helmet', 'bina helmet'],
    'Speed': ['speed', 'overspeeding', 'speeding', 'speed limit'],
    'Red Light': ['red light', 'signal', 'traffic signal', 'signal jump'],
    'Wrong Side': ['wrong side', 'wrong way', 'against traffic'],
    'Documents': ['document', 'licence', 'license', 'RC', 'registration', 'insurance', 'PUC', 'fitness'],
    'Triple Riding': ['triple riding', 'triple', 'overloading bike', 'triple ride'],
    'Drunk Driving': ['drunk', 'alcohol', 'breathalyser', 'DUI', 'drunken'],
    'Parking': ['parking', 'no parking', 'illegal parking'],
    'Overloading': ['overloading', 'overloaded', 'overweight'],
    'No FASTag': ['FASTag', 'fastag', 'toll', 'without fastag'],
    'Seatbelt': ['seatbelt', 'seat belt', 'without seatbelt'],
    'Tinted Glass': ['tinted', 'tinted glass', 'black film', 'dark glass'],
    'Modified Vehicle': ['modified', 'modification', 'silencer', 'pressure horn'],
    'No Entry': ['no entry', 'restricted', 'prohibited'],
    'Lane Discipline': ['lane', 'lane discipline', 'wrong lane', 'lane violation'],
}

# ============================================================
# HELPER FUNCTIONS
# ============================================================

def get_session():
    s = requests.Session()
    s.headers.update({
        'User-Agent': random.choice(USER_AGENTS),
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,hi;q=0.8',
    })
    return s


def haversine(lat1, lng1, lat2, lng2):
    R = 6371000
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def is_in_india(lat, lng):
    return 6.0 <= lat <= 37.0 and 68.0 <= lng <= 97.5


def classify_category(text):
    text_lower = text.lower()
    scores = {}
    for cat, keywords in CATEGORY_KEYWORDS.items():
        score = sum(1 for kw in keywords if kw.lower() in text_lower)
        if score > 0:
            scores[cat] = score
    if scores:
        return max(scores, key=scores.get)
    return 'community_reported'


def extract_violations(text):
    text_lower = text.lower()
    violations = []
    for viol, keywords in VIOLATION_KEYWORDS.items():
        if any(kw.lower() in text_lower for kw in keywords):
            violations.append(viol)
    return violations if violations else ['Traffic Violation']


def determine_severity(text, violations):
    text_lower = text.lower()
    if any(w in text_lower for w in ['heavy', 'major', 'crackdown', 'seized', 'crore', 'lakh', '24/7', 'expressway']):
        return 'high'
    if len(violations) >= 3:
        return 'high'
    if any(w in text_lower for w in ['regular', 'drive', 'campaign', 'special']):
        return 'medium'
    return 'low'


def map_to_district(city_name):
    city_lower = city_name.lower().strip()
    district_map = {
        'lucknow': 'lucknow', 'varanasi': 'varanasi', 'kanpur': 'kanpur',
        'agra': 'agra', 'prayagraj': 'prayagraj', 'allahabad': 'prayagraj',
        'noida': 'noida', 'greater noida': 'noida', 'ghaziabad': 'ghaziabad',
        'meerut': 'meerut', 'gorakhpur': 'gorakhpur', 'bareilly': 'bareilly',
        'aligarh': 'aligarh', 'moradabad': 'moradabad', 'saharanpur': 'saharanpur',
        'jhansi': 'jhansi', 'mathura': 'mathura', 'ayodhya': 'ayodhya',
        'firozabad': 'firozabad', 'muzaffarnagar': 'muzaffarnagar',
        'shahjahanpur': 'shahjahanpur', 'rampur': 'rampur', 'jaunpur': 'jaunpur',
        'mirzapur': 'mirzapur', 'sultanpur': 'sultanpur', 'azamgarh': 'azamgarh',
        'basti': 'basti', 'deoria': 'deoria', 'ballia': 'ballia',
        'ghazipur': 'ghazipur', 'mau': 'mau', 'sonbhadra': 'sonbhadra',
        'chandauli': 'chandauli', 'bhadohi': 'bhadohi', 'pratapgarh': 'pratapgarh',
        'fatehpur': 'fatehpur', 'unnao': 'unnao', 'rae bareli': 'rae_bareli',
        'sitapur': 'sitapur', 'hardoi': 'hardoi', 'barabanki': 'barabanki',
        'etawah': 'etawah', 'mainpuri': 'mainpuri', 'budaun': 'budaun',
        'pilibhit': 'pilibhit', 'bijnor': 'bijnor', 'hathras': 'hathras',
        'bulandshahr': 'bulandshahr', 'hapur': 'hapur', 'shamli': 'shamli',
        'baghpat': 'baghpat', 'sambhal': 'sambhal', 'kushinagar': 'kushinagar',
        'maharajganj': 'maharajganj', 'lakhimpur kheri': 'lakhimpur_kheri',
        # Other states - use city name as district for now
        'delhi': 'delhi', 'new delhi': 'delhi',
        'mumbai': 'mumbai', 'pune': 'pune', 'bangalore': 'bangalore',
        'chennai': 'chennai', 'hyderabad': 'hyderabad', 'kolkata': 'kolkata',
        'jaipur': 'jaipur', 'bhopal': 'bhopal', 'ahmedabad': 'ahmedabad',
        'patna': 'patna', 'chandigarh': 'chandigarh', 'dehradun': 'dehradun',
        'gurugram': 'gurugram', 'gurgaon': 'gurugram',
    }
    return district_map.get(city_lower, city_lower.replace(' ', '_').lower())


# ============================================================
# WEB SEARCH (DuckDuckGo HTML scraping - no API key needed)
# ============================================================

def search_duckduckgo(query, max_results=10):
    """Search DuckDuckGo and return list of {title, url, snippet}."""
    results = []
    session = get_session()
    try:
        url = f'https://html.duckduckgo.com/html/?q={quote_plus(query)}'
        resp = session.get(url, timeout=15)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'lxml')
        for r in soup.select('.result__body')[:max_results]:
            title_el = r.select_one('.result__title a')
            snippet_el = r.select_one('.result__snippet')
            if title_el:
                href = title_el.get('href', '')
                if '//duckduckgo.com/l/?' in href:
                    from urllib.parse import parse_qs
                    parsed = parse_qs(urlparse(href).query)
                    href = parsed.get('uddg', [href])[0]
                results.append({
                    'title': title_el.get_text(strip=True),
                    'url': href,
                    'snippet': snippet_el.get_text(strip=True) if snippet_el else ''
                })
    except Exception as e:
        log.warning(f'DuckDuckGo search failed for "{query}": {e}')
    return results


def search_google_news_rss(query, max_results=10):
    """Search Google News RSS feed - no API key needed."""
    results = []
    session = get_session()
    try:
        url = f'https://news.google.com/rss/search?q={quote_plus(query)}&hl=en-IN&gl=IN&ceid=IN:en'
        resp = session.get(url, timeout=15)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'lxml')
        for item in soup.find_all('item')[:max_results]:
            title = item.find('title')
            link = item.find('link')
            desc = item.find('description')
            if title and link:
                results.append({
                    'title': title.get_text(strip=True),
                    'url': link.get_text(strip=True),
                    'snippet': desc.get_text(strip=True) if desc else ''
                })
    except Exception as e:
        log.warning(f'Google News RSS failed for "{query}": {e}')
    return results


def search_bing(query, max_results=10):
    """Search Bing and return results."""
    results = []
    session = get_session()
    try:
        url = f'https://www.bing.com/search?q={quote_plus(query)}&count={max_results}'
        resp = session.get(url, timeout=15)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'lxml')
        for li in soup.select('#b_results > li.b_algo')[:max_results]:
            title_el = li.select_one('h2 a')
            snippet_el = li.select_one('.b_caption p')
            if title_el:
                results.append({
                    'title': title_el.get_text(strip=True),
                    'url': title_el.get('href', ''),
                    'snippet': snippet_el.get_text(strip=True) if snippet_el else ''
                })
    except Exception as e:
        log.warning(f'Bing search failed for "{query}": {e}')
    return results


# ============================================================
# ARTICLE SCRAPING
# ============================================================

def scrape_article(url, session=None):
    """Scrape article text from a URL."""
    if not session:
        session = get_session()
    try:
        resp = session.get(url, timeout=15)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'lxml')
        for tag in soup(['script', 'style', 'nav', 'footer', 'header', 'aside']):
            tag.decompose()
        article = soup.find('article') or soup.find('main') or soup.find('body')
        if article:
            return article.get_text(separator=' ', strip=True)[:5000]
    except Exception as e:
        log.debug(f'Failed to scrape {url}: {e}')
    return ''


# ============================================================
# LOCATION EXTRACTION & GEOCODING
# ============================================================

LOCATION_PATTERNS = [
    # "near X", "at X", "on X road/highway"
    r'(?:near|at|on|along|beside|before|after)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})\s+(?:crossing|chowk|chauraha|intersection|flyover|bridge|road|highway|toll|plaza|circle|square|tiraha|mod|mor)',
    # "X crossing/chowk etc"
    r'([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})\s+(?:crossing|chowk|chauraha|intersection|flyover|bridge|tiraha|mod|square|circle)',
    # "NH-XX near X"
    r'(NH[-\s]?\d+[A-Z]?)\s+(?:near|at|in)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})',
    # "X toll plaza"
    r'([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\s+(?:toll\s+plaza|toll\s+booth|toll)',
    # "X bypass/expressway"
    r'([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\s+(?:bypass|expressway|ring\s+road)',
    # Coordinates in text: 25.3176, 83.0056
    r'(\d{1,2}\.\d{3,7})[,\s]+(\d{2}\.\d{3,7})',
]


def extract_locations_from_text(text, city):
    """Extract potential location names from article text."""
    locations = []
    for pattern in LOCATION_PATTERNS:
        matches = re.finditer(pattern, text)
        for m in matches:
            if m.lastindex and m.lastindex >= 2:
                try:
                    lat, lng = float(m.group(1)), float(m.group(2))
                    if is_in_india(lat, lng):
                        locations.append({'name': f'{lat}, {lng}', 'lat': lat, 'lng': lng, 'direct': True})
                except ValueError:
                    loc_name = ' '.join(m.groups())
                    if len(loc_name) > 3:
                        locations.append({'name': loc_name, 'city': city})
            else:
                loc_name = m.group(1) if m.lastindex else m.group(0)
                if len(loc_name) > 3:
                    locations.append({'name': loc_name, 'city': city})
    return locations


def geocode_location(place_name, city='', state=''):
    """Geocode a place name using Nominatim (free, no API key)."""
    query = f'{place_name}, {city}, {state}, India' if city else f'{place_name}, India'
    try:
        resp = requests.get(
            'https://nominatim.openstreetmap.org/search',
            params={'q': query, 'format': 'json', 'limit': 1, 'countrycodes': 'in'},
            headers={'User-Agent': 'ChallanAlertBot/1.0'},
            timeout=10
        )
        resp.raise_for_status()
        data = resp.json()
        if data:
            lat, lng = float(data[0]['lat']), float(data[0]['lon'])
            if is_in_india(lat, lng):
                return lat, lng
    except Exception as e:
        log.debug(f'Geocode failed for "{query}": {e}')
    time.sleep(1.1)  # Nominatim rate limit: 1 req/sec
    return None, None


# ============================================================
# GITHUB OPERATIONS
# ============================================================

def get_existing_spots():
    """Fetch current data.js from GitHub and parse existing spots."""
    try:
        g = Github(GITHUB_TOKEN)
        repo = g.get_repo(GITHUB_REPO)
        file_content = repo.get_contents(DATA_JS_PATH, ref=GITHUB_BRANCH)
        content = file_content.decoded_content.decode('utf-8')

        spots = []
        # Extract spot objects using regex
        spot_pattern = r"\{\s*id:\s*'([^']+)'.*?lat:\s*([\d.]+).*?lng:\s*([\d.]+)"
        for m in re.finditer(spot_pattern, content, re.DOTALL):
            spots.append({
                'id': m.group(1),
                'lat': float(m.group(2)),
                'lng': float(m.group(3))
            })
        return spots, content, file_content.sha
    except Exception as e:
        log.error(f'Failed to read data.js from GitHub: {e}')
        return [], '', ''


def is_duplicate(lat, lng, existing_spots):
    """Check if a spot already exists within MIN_DIST meters."""
    for spot in existing_spots:
        if haversine(lat, lng, spot['lat'], spot['lng']) < MIN_DIST:
            return True
    return False


def generate_spot_id(district, existing_ids):
    """Generate a unique spot ID like 'lko-011'."""
    prefix_map = {
        'lucknow': 'lko', 'varanasi': 'vns', 'kanpur': 'knp', 'agra': 'agr',
        'prayagraj': 'pyg', 'noida': 'nda', 'ghaziabad': 'gzb', 'meerut': 'mrt',
        'gorakhpur': 'grk', 'bareilly': 'brl', 'aligarh': 'alg', 'moradabad': 'mbd',
        'saharanpur': 'shp', 'jhansi': 'jhs', 'mathura': 'mth', 'ayodhya': 'ayd',
        'muzaffarnagar': 'mzn', 'jaunpur': 'jnp', 'mirzapur': 'mzp',
        'sonbhadra': 'snb', 'chandauli': 'chl', 'bhadohi': 'bhd',
        'ghazipur': 'ghz', 'azamgarh': 'azm', 'ballia': 'bla',
        'deoria': 'deo', 'sultanpur': 'slp', 'pratapgarh': 'ptg',
    }
    prefix = prefix_map.get(district, district[:3])
    existing_nums = []
    for eid in existing_ids:
        if eid.startswith(prefix + '-'):
            try:
                existing_nums.append(int(eid.split('-')[1]))
            except ValueError:
                pass
    next_num = max(existing_nums, default=0) + 1
    return f'{prefix}-{next_num:03d}'


def format_spot_js(spot):
    """Format a spot object as JavaScript source code."""
    violations_str = ', '.join(f"'{v}'" for v in spot['violations'])
    return (
        f"  {{\n"
        f"    id: '{spot['id']}', name: '{spot['name']}', lat: {spot['lat']:.4f}, lng: {spot['lng']:.4f},\n"
        f"    category: '{spot['category']}', district: '{spot['district']}', severity: '{spot['severity']}',\n"
        f"    description: '{spot['description']}',\n"
        f"    violations: [{violations_str}],\n"
        f"    activeHours: '{spot.get('activeHours', 'Unknown')}', "
        f"source: 'Auto-Scraper {datetime.now().strftime(\"%b %Y\")}', "
        f"verified: false, lastUpdated: '{datetime.now().strftime(\"%Y-%m\")}'\n"
        f"  }}"
    )


def push_new_spots(new_spots, existing_content, file_sha):
    """Add new spots to data.js and push to GitHub."""
    if not new_spots:
        return False

    # Build JS for new spots
    spots_js = ',\n\n'.join(format_spot_js(s) for s in new_spots)
    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M')
    comment = f"\n  // ===== Auto-Scraper additions ({timestamp} UTC) =====\n"

    # Insert before the closing ];
    new_content = existing_content.replace(
        '\n];',
        f',\n{comment}{spots_js}\n];'
    )

    # Also bump the cache version in the data
    # (the HTML cache-bust is separate)

    try:
        g = Github(GITHUB_TOKEN)
        repo = g.get_repo(GITHUB_REPO)
        count = len(new_spots)
        cities = set(s['district'] for s in new_spots)
        commit_msg = f'Auto-scraper: add {count} new challan spot(s) in {", ".join(sorted(cities))}'

        repo.update_file(
            DATA_JS_PATH,
            commit_msg,
            new_content,
            file_sha,
            branch=GITHUB_BRANCH
        )
        log.info(f'Pushed {count} new spots to GitHub: {commit_msg}')

        # Also bump cache version in index.html
        bump_cache_version(repo)

        return True
    except GithubException as e:
        log.error(f'GitHub push failed: {e}')
        return False


def bump_cache_version(repo):
    """Increment the ?v=N cache-busting parameter in index.html."""
    try:
        file = repo.get_contents('index.html', ref=GITHUB_BRANCH)
        content = file.decoded_content.decode('utf-8')
        match = re.search(r'data\.js\?v=(\d+)', content)
        if match:
            old_v = int(match.group(1))
            new_v = old_v + 1
            new_content = content.replace(f'data.js?v={old_v}', f'data.js?v={new_v}')
            new_content = new_content.replace(f'app.js?v={old_v}', f'app.js?v={new_v}')
            repo.update_file(
                'index.html',
                f'Bump cache version to v{new_v}',
                new_content,
                file.sha,
                branch=GITHUB_BRANCH
            )
            log.info(f'Cache version bumped to v{new_v}')
    except Exception as e:
        log.warning(f'Failed to bump cache version: {e}')


# Also bump service worker cache
def bump_sw_cache(repo):
    try:
        file = repo.get_contents('sw.js', ref=GITHUB_BRANCH)
        content = file.decoded_content.decode('utf-8')
        match = re.search(r"challan-alert-v(\d+)", content)
        if match:
            old_v = int(match.group(1))
            new_v = old_v + 1
            new_content = content.replace(f'challan-alert-v{old_v}', f'challan-alert-v{new_v}')
            repo.update_file(
                'sw.js',
                f'Bump SW cache to v{new_v}',
                new_content,
                file.sha,
                branch=GITHUB_BRANCH
            )
    except Exception:
        pass


# ============================================================
# MAIN SCRAPING LOOP
# ============================================================

def run_search_cycle():
    """Run one full search cycle across all regions."""
    log.info('=' * 60)
    log.info('Starting new search cycle...')
    log.info('=' * 60)

    existing_spots, existing_content, file_sha = get_existing_spots()
    if not existing_content:
        log.error('Could not read existing data. Skipping cycle.')
        return

    existing_ids = {s['id'] for s in existing_spots}
    log.info(f'Current database: {len(existing_spots)} spots')

    new_spots = []
    total_searched = 0
    session = get_session()

    for state, cities in INDIA_REGIONS.items():
        state_name = state.replace('_', ' ').title()
        for city in cities:
            for query_template in SEARCH_QUERIES:
                query = query_template.format(city=city, state=state_name)
                total_searched += 1

                # Rotate between search engines
                engine = total_searched % 3
                if engine == 0:
                    results = search_duckduckgo(query, max_results=5)
                elif engine == 1:
                    results = search_google_news_rss(query, max_results=5)
                else:
                    results = search_bing(query, max_results=5)

                for result in results:
                    combined_text = f"{result['title']} {result['snippet']}"

                    # Try to scrape the full article for more location data
                    if result['url'] and not any(x in result['url'] for x in ['youtube.com', 'twitter.com', 'facebook.com', 'instagram.com']):
                        article_text = scrape_article(result['url'], session)
                        if article_text:
                            combined_text += ' ' + article_text

                    # Extract locations
                    locations = extract_locations_from_text(combined_text, city)

                    for loc in locations:
                        if loc.get('direct'):
                            lat, lng = loc['lat'], loc['lng']
                        else:
                            lat, lng = geocode_location(
                                loc['name'],
                                city=loc.get('city', city),
                                state=state_name
                            )

                        if lat and lng and not is_duplicate(lat, lng, existing_spots + new_spots):
                            category = classify_category(combined_text)
                            violations = extract_violations(combined_text)
                            severity = determine_severity(combined_text, violations)
                            district = map_to_district(city)

                            spot_name = loc['name']
                            if not any(c in spot_name for c in [',', '.']):
                                spot_name = f'{loc["name"]} - {city}'

                            desc = result['snippet'][:200] if result['snippet'] else combined_text[:200]
                            desc = desc.replace("'", "\\'").replace('\n', ' ').strip()
                            spot_name = spot_name.replace("'", "\\'")

                            new_id = generate_spot_id(district, existing_ids | {s['id'] for s in new_spots})

                            new_spot = {
                                'id': new_id,
                                'name': spot_name,
                                'lat': round(lat, 4),
                                'lng': round(lng, 4),
                                'category': category,
                                'district': district,
                                'severity': severity,
                                'description': desc,
                                'violations': violations,
                                'activeHours': 'Unknown',
                            }
                            new_spots.append(new_spot)
                            log.info(f'NEW SPOT: {new_spot["name"]} ({lat:.4f}, {lng:.4f}) [{category}]')

                # Rate limiting between queries
                time.sleep(random.uniform(2, 5))

            # Longer pause between cities
            time.sleep(random.uniform(5, 10))

            # Push in batches of 20 to avoid massive single commits
            if len(new_spots) >= 20:
                log.info(f'Pushing batch of {len(new_spots)} spots...')
                if push_new_spots(new_spots, existing_content, file_sha):
                    existing_spots, existing_content, file_sha = get_existing_spots()
                    existing_ids = {s['id'] for s in existing_spots}
                    new_spots = []

    # Push remaining spots
    if new_spots:
        log.info(f'Pushing final batch of {len(new_spots)} spots...')
        push_new_spots(new_spots, existing_content, file_sha)

    log.info(f'Search cycle complete. Searched {total_searched} queries. Found {len(new_spots)} new spots.')


# ============================================================
# ENTRY POINT
# ============================================================

def main():
    log.info('Challan Alert Auto-Scraper starting...')
    log.info(f'Repository: {GITHUB_REPO}')
    log.info(f'Search interval: {SEARCH_INTERVAL} seconds')
    log.info(f'Total regions: {sum(len(v) for v in INDIA_REGIONS.values())} cities across {len(INDIA_REGIONS)} states')

    if not GITHUB_TOKEN:
        log.error('GITHUB_TOKEN not set! Create a token at github.com/settings/tokens with repo scope.')
        log.error('Copy .env.example to .env and add your token.')
        return

    cycle = 0
    while True:
        cycle += 1
        log.info(f'\n{"#" * 60}')
        log.info(f'CYCLE {cycle} - {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}')
        log.info(f'{"#" * 60}')

        try:
            run_search_cycle()
        except KeyboardInterrupt:
            log.info('Scraper stopped by user.')
            break
        except Exception as e:
            log.error(f'Cycle {cycle} failed: {e}', exc_info=True)

        log.info(f'Sleeping {SEARCH_INTERVAL} seconds until next cycle...')
        try:
            time.sleep(SEARCH_INTERVAL)
        except KeyboardInterrupt:
            log.info('Scraper stopped by user.')
            break


if __name__ == '__main__':
    main()
