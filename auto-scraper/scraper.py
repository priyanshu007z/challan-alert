#!/usr/bin/env python3
"""
Challan Alert — spot discovery agent (every city in DISTRICTS, all India)
=========================================================================
Rotates through every district/city listed in DISTRICTS in js/data.js (least
recently searched first, so the whole list is covered every few days and new
reports are picked up on the next pass). Adds a spot ONLY when it can:

  1. find a specific named place in the text (a chauraha, crossing, flyover,
     toll plaza, thana, gate ...), not just a city or an expressway name;
  2. geocode that exact place with Nominatim to a point feature (not a
     city/suburb centroid) in the right state;
  3. map that point to a district/city in DISTRICTS (same state), and that
     place is named in the same article;
  4. see an enforcement keyword (camera, challan, checking ...) right next to
     the place mention in the text.

Anything vaguer is skipped. Descriptions are short neutral text written by the
agent, never the article headline. New spots are always `verified: false`.

Usage:
  python scraper.py --once                 # one cycle, push to GitHub (Actions)
  python scraper.py                        # run forever, push to GitHub
  python scraper.py --dry-run [--areas Varanasi,Lucknow] [--max-results 8]
                                           # local data.js, no GitHub, no memory save
"""

import os
import re
import sys
import json
import time
import math
import random
import logging
import traceback
import unicodedata
import base64
from datetime import datetime
from pathlib import Path
from urllib.parse import quote_plus, urlparse, parse_qs

import requests
from bs4 import BeautifulSoup
from dotenv import load_dotenv

load_dotenv()

# ============================================================
# LOGGING
# ============================================================
LOG_DIR = Path(__file__).parent / 'logs'
LOG_DIR.mkdir(exist_ok=True)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler(LOG_DIR / 'agent.log', encoding='utf-8'),
    ]
)
log = logging.getLogger('challan-agent')

# ============================================================
# CONFIG
# ============================================================
GITHUB_TOKEN = os.getenv('GITHUB_TOKEN', '')
GITHUB_REPO = os.getenv('GITHUB_REPO', 'priyanshu007z/challan-alert')
GITHUB_BRANCH = os.getenv('GITHUB_BRANCH', 'master')
CYCLE_INTERVAL = int(os.getenv('CYCLE_INTERVAL', '1800'))
DATA_JS_PATH = 'js/data.js'
LOCAL_DATA_JS = Path(__file__).resolve().parent.parent / 'js' / 'data.js'
MEMORY_FILE = Path(__file__).parent / 'memory.json'
MIN_DIST_M = 500                 # closer than this to an existing spot = duplicate
MAX_DIST_NO_ADDR_KM = 30         # fallback district match radius
AREAS_PER_CYCLE = int(os.getenv('AREAS_PER_CYCLE', '6'))
NOMINATIM_UA = 'ChallanAlertAgent/3.0'

DRY_RUN = False                  # set from argv in main()

# DISTRICTS entries before the first "// --- STATE ---" comment are UP.
FIRST_STATE = 'Uttar Pradesh'

# Other names a district goes by (Nominatim / news usage) -> district id
DISTRICT_ALIASES = {
    'allahabad': 'prayagraj', 'faizabad': 'ayodhya',
    'sant ravidas nagar': 'bhadohi', 'sant ravidas nagar bhadohi': 'bhadohi',
    'raebareli': 'rae_bareli', 'rae bareli': 'rae_bareli',
    'gautam buddha nagar': 'noida', 'gautam budh nagar': 'noida',
    'greater noida': 'noida', 'kanpur nagar': 'kanpur',
    'jyotiba phule nagar': 'amroha', 'kheri': 'lakhimpur_kheri',
    'lakhimpur': 'lakhimpur_kheri', 'robertsganj': 'sonbhadra',
    'kashi': 'varanasi', 'banaras': 'varanasi', 'benares': 'varanasi',
    'gurgaon': 'gurugram', 'bombay': 'mumbai', 'mumbai suburban': 'mumbai',
    'mumbai city': 'mumbai', 'bengaluru': 'bangalore', 'bengaluru urban': 'bangalore',
    'bangalore urban': 'bangalore', 'mysuru': 'mysore', 'hubballi': 'hubli',
    'mangaluru': 'mangalore', 'dakshina kannada': 'mangalore', 'belagavi': 'belgaum',
    'shivamogga': 'shimoga', 'madras': 'chennai', 'trichy': 'tiruchirappalli',
    'tiruchi': 'tiruchirappalli', 'trivandrum': 'thiruvananthapuram',
    'calicut': 'kozhikode', 'cochin': 'kochi', 'ernakulam': 'kochi',
    'vizag': 'visakhapatnam', 'baroda': 'vadodara', 'chhatrapati sambhajinagar': 'aurangabad',
    'calcutta': 'kolkata', 'gaya ji': 'gaya', 'panjim': 'panaji', 'madgaon': 'margao',
    'sahibzada ajit singh nagar': 'mohali', 'sas nagar': 'mohali',
    'brahmapur': 'berhampur', 'kamrup metropolitan': 'guwahati',
    'north goa': 'mapusa', 'south goa': 'margao',
}

# Extra words that count as "the article names this place" (one name can
# cover several DISTRICTS entries, so this is id -> names, not an alias).
EXTRA_MENTIONS = {
    'new_delhi': ['delhi'], 'south_delhi': ['delhi'], 'east_delhi': ['delhi'],
    'west_delhi': ['delhi'], 'north_delhi': ['delhi'], 'dwarka': ['delhi'],
    'rohini': ['delhi'], 'secunderabad': ['hyderabad'], 'bhilai': ['durg'],
    'durg': ['bhilai'], 'navi_mumbai': ['mumbai'], 'thane': ['mumbai'],
    'noida': ['noida'], 'mohali': ['chandigarh'],
}

# Expressways — searched as areas; the district comes from geocoding.
HIGHWAY_SEEDS = [
    'Mumbai Pune Expressway', 'Samruddhi Mahamarg', 'Dwarka Expressway',
    'Bangalore Mysore Expressway', 'Delhi Mumbai Expressway', 'Atal Setu',
    'Yamuna Expressway', 'Agra Lucknow Expressway', 'Purvanchal Expressway',
    'Delhi Meerut Expressway', 'Bundelkhand Expressway', 'Ganga Expressway',
    'Gorakhpur Link Expressway', 'Eastern Peripheral Expressway Ghaziabad',
    'Varanasi Ring Road', 'Lucknow Kisan Path',
]

UA_LIST = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
]


# ============================================================
# TEXT KNOWLEDGE
# ============================================================

# Article must mention at least 2 of these to be considered at all
RELEVANCE_KEYWORDS = [
    'challan', 'e-challan', 'echallan', 'traffic fine', 'traffic camera',
    'speed camera', 'itms', 'anpr', 'cctv', 'red light camera',
    'traffic police', 'checking', 'nakabandi', 'drunk driving',
    'helmet', 'overspeeding', 'speed gun', 'interceptor',
    'traffic violation', 'penalty', 'seized', 'impounded',
    'enforcement', 'traffic rule', 'radar', 'speed trap', 'jurmana',
]

# One of these must appear in the same sentence as the place mention
# ('challan' alone is not enough: articles about paying challans list police
# stations and junctions that are not enforcement points.)
ENFORCEMENT_NEAR = [
    'camera', 'cctv', 'itms', 'anpr', 'rlvd', 'checking', 'nakabandi',
    'naka bandi', 'speed gun', 'interceptor', 'red light violation',
    'barricad', 'checkpoint', 'check post', 'speed limit', 'overspeed',
    'breath', 'drunk driving', 'enforcement drive', 'special drive',
]
CONTEXT_CHARS = 200

# Pages that are about challans in general, not about a place (SEO pages,
# "check your challan status", explainers). Skipped by title/URL.
SKIP_PAGE_PATTERNS = [
    r'challan\s+status', r'check\s+(?:e-?)?challan', r'pay\s+(?:e-?)?challan',
    r'how\s+to\s+(?:check|pay)', r'challan\s+online', r'echallan\.parivahan',
    r'/challan-status', r'vahan', r'parivahan\.gov',
]

SKIP_DOMAINS = {'tiktok.com', 'pinterest.com', 'linkedin.com', 'amazon.com',
                'flipkart.com', 'snapdeal.com', 'youtube.com', 'instagram.com',
                'facebook.com', 'x.com', 'twitter.com'}

CATEGORY_KEYWORDS = {
    'speed_camera': ['speed camera', 'speed gun', 'speed trap', 'overspeeding camera',
                     'speed detection', 'radar', 'speed laser', 'average speed', 'overspeed'],
    'red_light_camera': ['red light', 'signal jump', 'rlvd', 'signal violation',
                         'traffic signal camera'],
    'police_checkpoint': ['police checking', 'checkpoint', 'check post', 'nakabandi',
                          'naka', 'checking drive', 'document check', 'licence check',
                          'barricade', 'checking'],
    'itms_camera': ['itms', 'intelligent traffic', 'smart city camera', 'ai camera',
                    'iccc', 'integrated traffic', 'command control', 'cctv'],
    'anpr_camera': ['anpr', 'number plate', 'automatic number', 'plate recognition',
                    'plate reader', 'fastag'],
    'mobile_patrol': ['interceptor', 'mobile patrol', 'highway patrol', 'breathalyser',
                      'patrolling', 'mobile unit'],
}

CATEGORY_LABELS = {
    'speed_camera': 'Speed camera',
    'red_light_camera': 'Red-light camera',
    'police_checkpoint': 'Traffic police checking point',
    'itms_camera': 'ITMS traffic camera',
    'anpr_camera': 'ANPR (number-plate) camera',
    'mobile_patrol': 'Traffic interceptor / patrol',
    'community_reported': 'Traffic enforcement',
}

VIOLATION_KEYWORDS = {
    'Helmet': ['helmet'],
    'Speed': ['overspeed', 'speeding', 'speed limit', 'speed camera', 'speed gun'],
    'Red Light': ['red light', 'signal jump', 'signal violation'],
    'Wrong Side': ['wrong side', 'wrong way'],
    'Documents': ['document', 'licence', 'license', 'insurance', 'puc', 'fitness'],
    'Triple Riding': ['triple riding'],
    'Drunk Driving': ['drunk', 'breathalyser', 'drunken'],
    'Parking': ['parking'],
    'Overloading': ['overloading', 'overloaded'],
    'No FASTag': ['fastag'],
    'Seatbelt': ['seatbelt', 'seat belt'],
    'Tinted Glass': ['tinted', 'black film'],
    'Modified Vehicle': ['modified silencer', 'pressure horn', 'fancy plate'],
    'Mobile Phone': ['phone while driving', 'mobile phone'],
}

# Suffixes that mark a SPECIFIC point on the ground. Roads, marg, bypass,
# expressway, highway are deliberately absent: they are long lines, and placing
# a spot on one would be a guess.
LANDMARK_SUFFIX = (
    r'(?:crossing|chauraha|chaurahe|chowk|tiraha|tirahe|intersection|'
    r'flyover|over\s?bridge|bridge|setu|puliya|pulia|toll\s+plaza|'
    r'mod|mor|gate|chowki|chauki|naka|'
    r'square|circle|roundabout|bus\s+stand|bus\s+station|railway\s+station|'
    r'chungi|junction)'
)
PLACE_RE = re.compile(
    r"\b((?:[A-Z][A-Za-z'-]+\s+){1,3})(?i:" + LANDMARK_SUFFIX + r")\b"
)

# Words that cannot be the distinctive part of a place name
GENERIC_WORDS = {
    'the', 'a', 'an', 'at', 'near', 'on', 'in', 'of', 'from', 'to', 'by', 'and',
    'via', 'under', 'over', 'this', 'that', 'its', 'his', 'her', 'their',
    'traffic', 'police', 'speed', 'camera', 'cameras', 'itms', 'anpr', 'cctv',
    'ai', 'new', 'main', 'city', 'district', 'local', 'smart', 'signal',
    'red', 'light', 'challan', 'e-challan', 'echallan', 'uttar', 'pradesh',
    'up', 'india', 'indian', 'national', 'state', 'highway', 'expressway',
    'road', 'busy', 'major', 'every', 'each', 'all', 'one', 'two', 'three',
    'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
    'sunday', 'january', 'february', 'march', 'april', 'may', 'june', 'july',
    'august', 'september', 'october', 'november', 'december', 'said', 'says',
    'sp', 'ssp', 'dcp', 'acp', 'si', 'inspector', 'officer', 'officers',
    'toll', 'plaza', 'railway', 'bus', 'station', 'gate', 'check', 'post',
    'checking', 'drive', 'special', 'campaign', 'news', 'latest', 'read',
    'more', 'also', 'photo', 'video', 'times', 'hindustan', 'jagran',
    'amar', 'ujala', 'live', 'today', 'when', 'while', 'after', 'before',
}


def norm(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode()
    return re.sub(r'\s+', ' ', s).strip()


# ============================================================
# DISTRICTS (read from js/data.js)
# ============================================================
DISTRICT_RE = re.compile(
    r"\{\s*id:\s*'([a-z_]+)',\s*label:\s*'([^']+)',\s*center:\s*\[\s*([\d.]+),\s*([\d.]+)\s*\]")
STATE_COMMENT_RE = re.compile(r'//\s*-+\s*([A-Za-z &]+?)\s*-+')


def norm_state(s):
    s = norm(s).lower().replace('&', ' and ')
    s = re.sub(r'^(nct of|national capital territory of)\s+', '', s)
    return re.sub(r'[^a-z]+', ' ', s).strip()


def load_districts(data_js):
    """Return {id: {'id','label','state','lat','lng','names'}} for every entry in
    DISTRICTS. The state comes from the "// --- STATE ---" comment above it."""
    m = re.search(r'const\s+DISTRICTS\s*=\s*\{(.*?)\n\};', data_js, re.DOTALL)
    block = m.group(1) if m else ''
    out, state = {}, FIRST_STATE
    for line in block.splitlines():
        c = STATE_COMMENT_RE.search(line)
        if c:
            state = c.group(1).strip().title()
            continue
        d = DISTRICT_RE.search(line)
        if not d:
            continue
        did, label, lat, lng = d.groups()
        names = {label.lower(), did.replace('_', ' ')}
        names |= {a for a, t in DISTRICT_ALIASES.items() if t == did}
        out[did] = {'id': did, 'label': label, 'state': state, 'lat': float(lat),
                    'lng': float(lng), 'names': names,
                    'mentions': names | set(EXTRA_MENTIONS.get(did, []))}
    return out


def match_district_name(name, districts):
    """Map a free-text district name (from Nominatim or text) to a district id."""
    n = norm(name).lower()
    n = re.sub(r'\b(district|tahsil|tehsil|division|zila)\b', '', n).strip(' ,-')
    if not n:
        return None
    if n in DISTRICT_ALIASES and DISTRICT_ALIASES[n] in districts:
        return DISTRICT_ALIASES[n]
    for did, d in districts.items():
        if n in d['names']:
            return did
    return None


def text_mentions_district(text, district):
    t = text.lower()
    return any(re.search(r'\b' + re.escape(n) + r'\b', t) for n in district['mentions'])


# ============================================================
# SELF-LEARNING MEMORY
# ============================================================
class Memory:
    def __init__(self):
        self.path = MEMORY_FILE
        self.data = self._load()

    def _load(self):
        base = {
            'cycle': 0, 'total_found': 0, 'last_run': None,
            'productive_areas': [], 'good_sources': [], 'searched': {},
            'dead_urls': [], 'seen_urls': [], 'area_scores': {}, 'best_engines': {},
        }
        if self.path.exists():
            try:
                base.update(json.loads(self.path.read_text(encoding='utf-8')))
            except Exception:
                pass
        # Drop state from the old all-India agent
        base['explore_queue'] = []
        base['discovered_cities'] = []
        return base

    def save(self):
        if DRY_RUN:
            return
        self.path.write_text(json.dumps(self.data, indent=2, ensure_ascii=False), encoding='utf-8')

    def record_hit(self, area, url, engine, count=1):
        self.data['total_found'] += count
        if area and area not in self.data['productive_areas']:
            self.data['productive_areas'].append(area)
        if url and url not in self.data['good_sources']:
            self.data['good_sources'] = (self.data['good_sources'] + [url])[-200:]
        self.data['area_scores'][area] = self.data['area_scores'].get(area, 0) + count
        self.data['best_engines'][engine] = self.data['best_engines'].get(engine, 0) + count

    def mark_seen(self, url):
        seen = self.data.setdefault('seen_urls', [])
        if url not in seen:
            self.data['seen_urls'] = (seen + [url])[-1500:]

    def mark_searched(self, area):
        self.data['searched'][area.lower()] = datetime.now().isoformat()


# ============================================================
# EXTRACTION
# ============================================================
class LocationExtractor:

    def is_relevant(self, text):
        t = text.lower()
        return sum(1 for kw in RELEVANCE_KEYWORDS if kw in t) >= 2

    def extract_places(self, text):
        """Return [{'name', 'core', 'context'}] for specific named landmarks
        that sit next to an enforcement keyword."""
        out, seen = [], set()
        for m in PLACE_RE.finditer(text):
            words = m.group(1).split()
            # strip generic leading words: "Traffic Police Lanka" -> "Lanka"
            while words and words[0].lower().strip(".'") in GENERIC_WORDS:
                words.pop(0)
            if not words:
                continue
            core = [w for w in words if w.lower().strip(".'") not in GENERIC_WORDS]
            if not core or max(len(w) for w in core) < 3:
                continue
            suffix = re.sub(r'\s+', ' ', text[m.end(1):m.end()]).strip()
            name = ' '.join(words) + ' ' + suffix.title()
            key = name.lower()
            if key in seen:
                continue
            # context = the sentence the place is in (capped), so a keyword from
            # a neighbouring sentence can't vouch for it
            lo = max(text.rfind(c, 0, m.start()) for c in '.;!?|\n') + 1
            ends = [i for i in (text.find(c, m.end()) for c in '.;!?|\n') if i >= 0]
            hi = min(ends) if ends else len(text)
            lo, hi = max(lo, m.start() - CONTEXT_CHARS), min(hi, m.end() + CONTEXT_CHARS)
            context = text[lo:hi]
            if not any(k in context.lower() for k in ENFORCEMENT_NEAR):
                continue
            seen.add(key)
            out.append({'name': name, 'core': core, 'context': context})
        return out

    def classify_category(self, text):
        t = text.lower()
        scores = {c: sum(1 for kw in kws if kw in t) for c, kws in CATEGORY_KEYWORDS.items()}
        scores = {c: s for c, s in scores.items() if s}
        return max(scores, key=scores.get) if scores else 'community_reported'

    def extract_violations(self, text):
        t = text.lower()
        v = [name for name, kws in VIOLATION_KEYWORDS.items() if any(kw in t for kw in kws)]
        return v[:4] if v else ['Traffic Violation']

    def severity(self, text, category):
        t = text.lower()
        if category in ('speed_camera', 'anpr_camera', 'itms_camera', 'red_light_camera'):
            return 'high'
        if any(w in t for w in ['24/7', 'daily', 'regular', 'every day', 'round the clock']):
            return 'high'
        return 'medium'


def is_skip_page(title, url):
    s = (title + ' ' + url).lower()
    return any(re.search(p, s) for p in SKIP_PAGE_PATTERNS)


def build_description(category, place, district_label, url):
    label = CATEGORY_LABELS.get(category, 'Traffic enforcement')
    domain = urlparse(url).netloc.lower().replace('www.', '')
    desc = f'{label} reported at {place}, {district_label}. From a news report ({domain}); not yet verified on the ground.'
    return desc[:250]


# ============================================================
# WEB SEARCH (free, no API keys)
# ============================================================
_shared_session = None


def _session():
    global _shared_session
    if _shared_session is None:
        _shared_session = requests.Session()
        _shared_session.headers.update({
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9,hi;q=0.8',
        })
    _shared_session.headers['User-Agent'] = random.choice(UA_LIST)
    return _shared_session


def search_ddg(query, n=8):
    results = []
    try:
        r = _session().get(f'https://html.duckduckgo.com/html/?q={quote_plus(query)}', timeout=15)
        if r.status_code in (429, 403):
            log.warning('DDG rate-limited, backing off')
            time.sleep(10)
            return results
        r.raise_for_status()
        head = r.text.lower()[:500]
        if 'blocked' in head or 'captcha' in head:
            log.warning('DDG CAPTCHA detected, backing off')
            time.sleep(10)
            return results
        soup = BeautifulSoup(r.text, 'lxml')
        for el in soup.select('.result__body')[:n]:
            a = el.select_one('.result__title a')
            sn = el.select_one('.result__snippet')
            if a:
                href = a.get('href', '')
                if '//duckduckgo.com/l/?' in href:
                    href = parse_qs(urlparse(href).query).get('uddg', [href])[0]
                results.append({'title': a.get_text(strip=True), 'url': href,
                                'snippet': sn.get_text(strip=True) if sn else '', 'engine': 'ddg'})
    except Exception as e:
        log.debug(f'DDG: {e}')
    return results


def search_gnews(query, n=8):
    results = []
    try:
        r = _session().get(
            f'https://news.google.com/rss/search?q={quote_plus(query)}&hl=en-IN&gl=IN&ceid=IN:en', timeout=15)
        r.raise_for_status()
        try:
            soup = BeautifulSoup(r.text, 'xml')
        except Exception:
            soup = BeautifulSoup(r.text, 'lxml')
        for item in soup.find_all('item')[:n]:
            t, l, d = item.find('title'), item.find('link'), item.find('description')
            if t and l:
                snippet = BeautifulSoup(d.get_text(), 'lxml').get_text(' ', strip=True) if d else ''
                results.append({'title': t.get_text(strip=True), 'url': l.get_text(strip=True),
                                'snippet': snippet, 'engine': 'gnews'})
    except Exception as e:
        log.debug(f'GNews: {e}')
    return results


def search_bing(query, n=8):
    results = []
    try:
        r = _session().get(f'https://www.bing.com/search?q={quote_plus(query)}&count={n}', timeout=10)
        if r.status_code in (429, 403):
            log.warning('Bing rate-limited')
            return results
        r.raise_for_status()
        soup = BeautifulSoup(r.text, 'lxml')
        for li in soup.select('#b_results > li.b_algo')[:n]:
            a = li.select_one('h2 a')
            p = li.select_one('.b_caption p')
            if a:
                results.append({'title': a.get_text(strip=True), 'url': a.get('href', ''),
                                'snippet': p.get_text(strip=True) if p else '', 'engine': 'bing'})
    except Exception as e:
        log.debug(f'Bing: {e}')
    return results


def _dedup(results):
    seen, unique = set(), []
    for r in results:
        key = urlparse(r['url']).netloc + urlparse(r['url']).path
        if key and key not in seen:
            seen.add(key)
            unique.append(r)
    return unique


def search_bing_news(query, n=10):
    results = []
    try:
        r = _session().get('https://www.bing.com/news/search',
                           params={'q': query, 'format': 'rss'}, timeout=15)
        r.raise_for_status()
        soup = BeautifulSoup(r.text, 'xml')
        for item in soup.find_all('item')[:n]:
            t, l, d = item.find('title'), item.find('link'), item.find('description')
            if t and l:
                results.append({'title': t.get_text(strip=True), 'url': l.get_text(strip=True),
                                'snippet': d.get_text(strip=True) if d else '', 'engine': 'bingnews'})
    except Exception as e:
        log.debug(f'Bing News: {e}')
    return results


def resolve_url(url):
    """Unwrap search-engine redirect links to the publisher URL, so the
    article itself can be read (not just the headline)."""
    try:
        u = urlparse(url)
        qs = parse_qs(u.query)
        if 'bing.com' in u.netloc and u.path.startswith('/ck/'):
            enc = qs.get('u', [''])[0]
            if enc.startswith('a1'):
                b = enc[2:] + '=' * (-len(enc[2:]) % 4)
                return base64.urlsafe_b64decode(b).decode('utf-8', 'ignore')
        if 'bing.com' in u.netloc and 'apiclick' in u.path and 'url' in qs:
            return qs['url'][0]
        if 'duckduckgo.com' in u.netloc and 'uddg' in qs:
            return qs['uddg'][0]
    except Exception:
        pass
    return url


def multi_search(query):
    all_r = []
    for fn in (search_gnews, search_bing_news, search_bing, search_ddg):
        try:
            for r in fn(query):
                r['url'] = resolve_url(r['url'])
                all_r.append(r)
        except Exception:
            pass
        time.sleep(random.uniform(0.5, 1.5))
    return _dedup(all_r)


def area_search(area_query):
    queries = [
        f'{area_query} traffic challan camera',
        f'{area_query} e-challan chauraha',
        f'{area_query} traffic police checking',
        f'{area_query} ITMS camera crossing',
    ]
    results = []
    for q in queries:
        results.extend(multi_search(q))
    log.info(f'    Raw results: {len(results)}')
    return _dedup(results)


def scrape_article(url):
    domain = urlparse(url).netloc.lower()
    if any(d in domain for d in SKIP_DOMAINS):
        return ''
    try:
        r = _session().get(url, timeout=8)
        r.raise_for_status()
        soup = BeautifulSoup(r.text, 'lxml')
        for tag in soup(['script', 'style', 'nav', 'footer', 'header', 'aside', 'form']):
            tag.decompose()
        body = soup.find('article') or soup.find('main') or soup.find('body')
        return body.get_text(separator=' ', strip=True)[:8000] if body else ''
    except Exception:
        return ''


# ============================================================
# GEOCODING (Nominatim — free, 1 request/second)
# ============================================================
# Nominatim results that are areas, not points: never accept these.
AREA_PLACE_TYPES = {
    'city', 'town', 'village', 'hamlet', 'county', 'state', 'state_district',
    'district', 'suburb', 'region', 'municipality', 'country', 'city_district',
    'borough', 'province', 'island', 'administrative',
}
AREA_ADDRESSTYPES = AREA_PLACE_TYPES | {'postcode'}

_last_nominatim = 0.0
_geocode_cache = {}


def _nominatim(q, viewbox=None):
    global _last_nominatim
    if q in _geocode_cache:
        return _geocode_cache[q]
    wait = 1.1 - (time.time() - _last_nominatim)
    if wait > 0:
        time.sleep(wait)
    params = {'q': q, 'format': 'jsonv2', 'limit': 5, 'countrycodes': 'in',
              'addressdetails': 1}
    if viewbox:
        params['viewbox'] = viewbox
    data = []
    try:
        r = requests.get('https://nominatim.openstreetmap.org/search', params=params,
                         headers={'User-Agent': NOMINATIM_UA}, timeout=12)
        r.raise_for_status()
        data = r.json()
    except Exception as e:
        log.debug(f'Nominatim: {e}')
    _last_nominatim = time.time()
    _geocode_cache[q] = data
    return data


def haversine(lat1, lng1, lat2, lng2):
    R = 6371000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = math.radians(lat2 - lat1), math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def districts_in_state(state, districts):
    st = norm_state(state)
    return {k: d for k, d in districts.items()
            if st and (norm_state(d['state']) == st or st in d['names'])}


def district_for_result(res, districts):
    """District/city for a geocoded point: by address name inside the point's
    state, else the nearest DISTRICTS centre in that state within 30 km."""
    addr = res.get('address', {})
    cands = districts_in_state(addr.get('state', ''), districts)
    if not cands:
        return None
    for key in ('suburb', 'city', 'town', 'city_district', 'state_district', 'county'):
        did = match_district_name(addr.get(key, ''), cands)
        if did:
            return did
    lat, lng = float(res['lat']), float(res['lon'])
    best = min(cands.values(), key=lambda d: haversine(lat, lng, d['lat'], d['lng']))
    if haversine(lat, lng, best['lat'], best['lng']) <= MAX_DIST_NO_ADDR_KM * 1000:
        return best['id']
    return None


# OSM spells the same junction differently ("Sigra Chauraha" vs "Sigra Crossing").
# Only junction words are swapped; the distinctive name is never dropped.
SUFFIX_VARIANTS = [
    ['Chauraha', 'Crossing', 'Chowk', 'Chaurahe', 'Intersection'],
    ['Tiraha', 'Tirahe', 'Mod', 'Mor', 'Crossing'],
    ['Puliya', 'Pulia', 'Bridge'],
    ['Overbridge', 'Over Bridge', 'Flyover'],
]


def name_variants(name, limit=3):
    out = [name]
    for group in SUFFIX_VARIANTS:
        for suf in group:
            if name.lower().endswith(' ' + suf.lower()):
                base = name[:-len(suf)].strip()
                out += [f'{base} {s}' for s in group if s != suf]
                return out[:limit]
    return out


def geocode_place(place, districts, hint=None):
    """Geocode a specific landmark. Returns (lat, lng, district_id, reason).
    lat is None when the place can't be pinned to a point in a DISTRICTS entry."""
    core = [w.lower().strip(".'") for w in place['core']]
    names = name_variants(place['name'])
    queries = []
    viewbox = None
    if hint:
        d = districts[hint]
        queries += [f"{n}, {d['label']}, {d['state']}" for n in names]
        viewbox = f"{d['lng']-0.6},{d['lat']+0.6},{d['lng']+0.6},{d['lat']-0.6}"
        queries.append(f"{place['name']}, {d['state']}")
    else:
        queries.append(f"{place['name']}, India")

    reason = 'not found'
    for q in queries:
        for res in _nominatim(q, viewbox):
            addr = res.get('address', {})
            if hint and not districts_in_state(addr.get('state', ''), {hint: districts[hint]}):
                reason = f"wrong state ({addr.get('state', '?')})"
                continue
            cat, typ = res.get('category', ''), res.get('type', '')
            if cat == 'boundary' or (cat == 'place' and typ in AREA_PLACE_TYPES) \
                    or res.get('addresstype', '') in AREA_ADDRESSTYPES:
                reason = f'area-level result ({cat}/{typ})'
                continue
            # the result's own name must contain the distinctive word(s) of the place
            rname = norm(res.get('name') or res.get('display_name', '').split(',')[0]).lower()
            if not any(c[:5] in rname for c in core if len(c) >= 3):
                reason = f'name mismatch ("{rname}")'
                continue
            did = district_for_result(res, districts)
            if not did:
                reason = 'no matching district in DISTRICTS'
                continue
            # area-level results (city/suburb centroids) were rejected above, so
            # this is a named point feature: a junction, road node, gate, thana ...
            return float(res['lat']), float(res['lon']), did, 'ok'
    return None, None, None, reason


# ============================================================
# GITHUB / LOCAL DATA
# ============================================================
def parse_spots(content):
    spots = []
    for m in re.finditer(r"id:\s*'([^']+)'.*?lat:\s*([\d.]+).*?lng:\s*([\d.]+)", content, re.DOTALL):
        spots.append({'id': m.group(1), 'lat': float(m.group(2)), 'lng': float(m.group(3))})
    return spots


def _repo():
    from github import Github, Auth
    return Github(auth=Auth.Token(GITHUB_TOKEN)).get_repo(GITHUB_REPO)


def read_spots():
    if DRY_RUN:
        content = LOCAL_DATA_JS.read_text(encoding='utf-8')
        return parse_spots(content), content, ''
    try:
        fc = _repo().get_contents(DATA_JS_PATH, ref=GITHUB_BRANCH)
        content = fc.decoded_content.decode('utf-8')
        return parse_spots(content), content, fc.sha
    except Exception as e:
        log.error(f'GH read: {e}')
        return [], '', ''


def is_dup(lat, lng, existing):
    return any(haversine(lat, lng, s['lat'], s['lng']) < MIN_DIST_M for s in existing)


ID_PREFIX = {
    'lucknow': 'lko', 'varanasi': 'vns', 'kanpur': 'knp', 'agra': 'agr',
    'prayagraj': 'pyg', 'noida': 'nda', 'ghaziabad': 'gzb', 'meerut': 'mrt',
    'gorakhpur': 'grk', 'bareilly': 'brl', 'aligarh': 'alg', 'moradabad': 'mbd',
    'sonbhadra': 'snb', 'mirzapur': 'mzp', 'jaunpur': 'jnp', 'chandauli': 'chl',
    'bhadohi': 'bhd', 'ghazipur': 'ghz', 'azamgarh': 'azm', 'ballia': 'bla',
    'jhansi': 'jhs', 'mathura': 'mth', 'ayodhya': 'ayd', 'sultanpur': 'slp',
    'pratapgarh': 'ptg', 'etawah': 'etw', 'firozabad': 'frz', 'barabanki': 'brb',
    'sitapur': 'stp', 'unnao': 'unn', 'rae_bareli': 'rae', 'fatehpur': 'ftp',
    'basti': 'bst', 'mau': 'mau', 'kushinagar': 'ksh', 'maharajganj': 'mgj',
    'hardoi': 'hrd', 'shahjahanpur': 'sjp', 'rampur': 'rmp', 'mainpuri': 'mnp',
    'hathras': 'hth', 'sambhal': 'smb', 'hapur': 'hpr', 'shamli': 'sml',
    'baghpat': 'bgp', 'pilibhit': 'plb', 'bijnor': 'bjn', 'bulandshahr': 'bls',
    'muzaffarnagar': 'mzn', 'saharanpur': 'shr', 'deoria': 'deo',
    # Delhi
    'new_delhi': 'ndl', 'south_delhi': 'sdl', 'east_delhi': 'edl',
    'west_delhi': 'wdl', 'north_delhi': 'nrd', 'dwarka': 'dwk', 'rohini': 'rhn',
    # Haryana
    'gurugram': 'ggn', 'faridabad': 'fbd', 'panipat': 'pnp', 'karnal': 'krn',
    'hisar': 'hsr', 'sonipat': 'snp', 'ambala': 'amb', 'rohtak': 'rtk', 'rewari': 'rwr',
    # Rajasthan
    'jaipur': 'jai', 'jodhpur': 'jdp', 'udaipur': 'udp', 'kota': 'kot',
    'ajmer': 'ajm', 'bikaner': 'bkn', 'alwar': 'alw', 'sikar': 'skr', 'bhilwara': 'bhl',
    # Maharashtra
    'mumbai': 'mum', 'pune': 'pun', 'nagpur': 'ngp', 'nashik': 'nsk',
    'thane': 'thn', 'aurangabad': 'aur', 'solapur': 'slr', 'kolhapur': 'klp',
    'navi_mumbai': 'nvm',
    # Karnataka
    'bangalore': 'blr', 'mysore': 'mys', 'hubli': 'hbl', 'mangalore': 'mgl',
    'belgaum': 'blg', 'dharwad': 'dhw', 'shimoga': 'shm',
    # Tamil Nadu
    'chennai': 'che', 'coimbatore': 'cbe', 'madurai': 'mdu', 'salem': 'slm',
    'tiruchirappalli': 'trc', 'erode': 'erd', 'tirunelveli': 'tnv', 'vellore': 'vlr',
    # Telangana
    'hyderabad': 'hyd', 'warangal': 'wrg', 'nizamabad': 'nzb',
    'karimnagar': 'kmn', 'khammam': 'khm', 'secunderabad': 'sec',
    # Gujarat
    'ahmedabad': 'amd', 'surat': 'srt', 'vadodara': 'vdr', 'rajkot': 'rjk',
    'gandhinagar': 'gng', 'bhavnagar': 'bvn', 'jamnagar': 'jmn',
    # Madhya Pradesh
    'bhopal': 'bpl', 'indore': 'idr', 'jabalpur': 'jab', 'gwalior': 'gwl',
    'ujjain': 'ujn', 'sagar': 'sgr', 'rewa': 'rew',
    # West Bengal
    'kolkata': 'kol', 'howrah': 'hwr', 'durgapur': 'dgp', 'siliguri': 'slg',
    'asansol': 'asn', 'kharagpur': 'kgp',
    # Bihar
    'patna': 'pat', 'gaya': 'gay', 'muzaffarpur': 'mfp', 'bhagalpur': 'bgp2',
    'darbhanga': 'dbg', 'purnia': 'prn',
    # Punjab
    'chandigarh': 'chd', 'ludhiana': 'ldh', 'amritsar': 'asr', 'jalandhar': 'jlr',
    'patiala': 'ptl', 'bathinda': 'btd', 'mohali': 'mhl',
    # Uttarakhand
    'dehradun': 'ddn', 'haridwar': 'hdw', 'rishikesh': 'rsk', 'haldwani': 'hld',
    'roorkee': 'rkk', 'rudrapur': 'rdp',
    # Jharkhand
    'ranchi': 'rnc', 'jamshedpur': 'jsp', 'dhanbad': 'dnb', 'bokaro': 'bkr',
    'hazaribagh': 'hzb',
    # Chhattisgarh
    'raipur': 'rpr', 'bilaspur': 'bsp', 'durg': 'drg', 'bhilai': 'bli', 'korba': 'krb',
    # Odisha
    'bhubaneswar': 'bbr', 'cuttack': 'ctk', 'rourkela': 'rkl', 'berhampur': 'bhp',
    'sambalpur': 'sbp',
    # Kerala
    'kochi': 'kch', 'thiruvananthapuram': 'tvm', 'kozhikode': 'kzk',
    'thrissur': 'tsr', 'kollam': 'klm',
    # Andhra Pradesh
    'visakhapatnam': 'vsp', 'vijayawada': 'vjw', 'tirupati': 'trp',
    'guntur': 'gnt', 'nellore': 'nlr', 'kakinada': 'kkd',
    # Assam
    'guwahati': 'gwh', 'dibrugarh': 'dbr', 'silchar': 'slc', 'jorhat': 'jrh',
    # Goa
    'panaji': 'pnj', 'margao': 'mrg', 'vasco': 'vsc', 'mapusa': 'mps',
    # J&K
    'srinagar': 'srn', 'jammu': 'jmu',
    # Himachal Pradesh
    'shimla': 'sml2', 'manali': 'mnl', 'dharamshala': 'dms', 'mandi': 'mnd',
}


def mk_id(district, existing_ids):
    pfx = ID_PREFIX.get(district, district[:3])
    nums = []
    for eid in existing_ids:
        if eid.startswith(pfx + '-'):
            try:
                nums.append(int(eid.split('-')[1]))
            except ValueError:
                pass
    return f'{pfx}-{max(nums, default=0) + 1:03d}'


def _js(s, n):
    return str(s).replace('\\', '\\\\').replace("'", "\\'").replace('\n', ' ')[:n]


def fmt_spot(s):
    viols = ', '.join("'" + _js(v, 40) + "'" for v in s['violations'])
    src_date = datetime.now().strftime('%b %Y')
    upd_date = datetime.now().strftime('%Y-%m')
    return '\n'.join([
        '  {',
        "    id: '%s', name: '%s', lat: %.4f, lng: %.4f," % (s['id'], _js(s['name'], 80), s['lat'], s['lng']),
        "    category: '%s', district: '%s', severity: '%s'," % (s['category'], s['district'], s['severity']),
        "    description: '%s'," % _js(s['description'], 250),
        "    violations: [%s]," % viols,
        "    activeHours: 'Unknown', source: 'AI Agent %s', verified: false, lastUpdated: '%s'" % (src_date, upd_date),
        '  }',
    ])


def insert_spots(content, new_spots):
    js = ',\n\n'.join(fmt_spot(s) for s in new_spots)
    ts = datetime.now().strftime('%Y-%m-%d %H:%M')
    comment = f"\n  // ===== AI Agent auto-discovered ({ts}) =====\n"
    i = content.rfind('\n];')
    if i < 0:
        raise ValueError('CHALLAN_SPOTS closing bracket not found')
    return content[:i] + f',\n{comment}{js}' + content[i:]


def gh_push(new_spots, content, sha):
    if not new_spots:
        return False
    new_content = insert_spots(content, new_spots)
    if DRY_RUN:
        log.info(f'[dry-run] would push {len(new_spots)} spot(s):\n' + '\n'.join(fmt_spot(s) for s in new_spots))
        return True
    try:
        repo = _repo()
        cities = sorted(set(s['district'] for s in new_spots))[:5]
        repo.update_file(DATA_JS_PATH, f'AI Agent: +{len(new_spots)} spots in {", ".join(cities)}',
                         new_content, sha, branch=GITHUB_BRANCH)
        log.info(f'PUSHED {len(new_spots)} spots')
        try:
            idx = repo.get_contents('index.html', ref=GITHUB_BRANCH)
            ic = idx.decoded_content.decode('utf-8')
            m = re.search(r'data\.js\?v=(\d+)', ic)
            if m:
                v = int(m.group(1)) + 1
                ic2 = ic.replace(f'data.js?v={m.group(1)}', f'data.js?v={v}').replace(
                    f'app.js?v={m.group(1)}', f'app.js?v={v}')
                repo.update_file('index.html', f'Cache v{v}', ic2, idx.sha, branch=GITHUB_BRANCH)
        except Exception:
            pass
        try:
            sw = repo.get_contents('sw.js', ref=GITHUB_BRANCH)
            sc = sw.decoded_content.decode('utf-8')
            m2 = re.search(r'challan-alert-v(\d+)', sc)
            if m2:
                sv = int(m2.group(1)) + 1
                repo.update_file('sw.js', f'SW v{sv}',
                                 sc.replace(f'challan-alert-v{m2.group(1)}', f'challan-alert-v{sv}'),
                                 sw.sha, branch=GITHUB_BRANCH)
        except Exception:
            pass
        return True
    except Exception as e:
        log.error(f'Push failed: {e}')
        return False


# ============================================================
# AREA SCHEDULER
# ============================================================
def pick_areas(memory, districts, n=AREAS_PER_CYCLE, override=None):
    """Return [(query, district_id_or_None)]: DISTRICTS entries, least recently
    searched first (full rotation every few days); one expressway slot every
    few cycles."""
    if override:
        out = []
        for a in override:
            did = match_district_name(a, districts)
            out.append((districts[did]['label'] if did else a, did))
        return out
    searched = memory.data['searched']
    ds = list(districts.values())
    random.shuffle(ds)
    ds.sort(key=lambda d: searched.get(d['label'].lower(), ''))
    areas = [(d['label'], d['id']) for d in ds[:n]]
    if memory.data['cycle'] % 4 == 3:
        hw = sorted(HIGHWAY_SEEDS, key=lambda h: searched.get(h.lower(), ''))[0]
        areas[-1] = (hw, None)
    return areas


# ============================================================
# MAIN CYCLE
# ============================================================
def run_cycle(memory, override_areas=None, max_results=8):
    CYCLE_TIME_BUDGET = 18 * 60
    cycle_start = time.time()
    log.info('=' * 70)
    log.info(f'CYCLE {memory.data["cycle"] + 1} — {datetime.now().isoformat()}'
             + (' [DRY RUN]' if DRY_RUN else ''))
    log.info('=' * 70)

    existing, content, sha = read_spots()
    if not content:
        log.error('Cannot read data.js')
        return 0
    districts = load_districts(content)
    if not districts:
        log.error('No districts parsed from DISTRICTS in data.js')
        return 0
    all_ids = {s['id'] for s in existing}
    log.info(f'Database: {len(existing)} spots, {len(districts)} districts/cities')

    extractor = LocationExtractor()
    areas = pick_areas(memory, districts, override=override_areas)
    log.info('Areas: ' + ', '.join(a for a, _ in areas))
    new_spots = []
    stats = {}

    def skip(reason):
        stats[reason] = stats.get(reason, 0) + 1

    for ai, (area, hint) in enumerate(areas):
        if time.time() - cycle_start > CYCLE_TIME_BUDGET:
            log.info('Time budget exhausted.')
            break
        log.info(f'\n--- [{ai + 1}/{len(areas)}] {area} ---')
        results = area_search(area)
        log.info(f'  Unique results: {len(results)}')

        visited = 0
        for r in results:
            if visited >= max_results or time.time() - cycle_start > CYCLE_TIME_BUDGET:
                break
            url = r.get('url', '')
            if not url or url in memory.data['dead_urls'] or url in memory.data.get('seen_urls', []):
                continue
            if is_skip_page(r['title'], url):
                skip('challan-status / generic page')
                continue
            visited += 1
            text = r['title'] + '. ' + r['snippet']
            article = scrape_article(url)
            if article:
                text += ' ' + article
            memory.mark_seen(url)

            if not extractor.is_relevant(text):
                skip('not about enforcement')
                continue
            places = extractor.extract_places(text)
            if not places:
                skip('no specific named place')
                log.info(f'  - skip (no specific place): {r["title"][:90]}')
                continue

            for place in places:
                lat, lng, did, why = geocode_place(place, districts, hint)
                if not lat:
                    skip(f'geocode: {why}')
                    log.info(f'  - skip "{place["name"]}": {why}')
                    continue
                d = districts[did]
                if not text_mentions_district(text, d):
                    skip('district not named in article')
                    log.info(f'  - skip "{place["name"]}": article does not name {d["label"]}')
                    continue
                if is_dup(lat, lng, existing + new_spots):
                    skip('duplicate of existing spot')
                    continue
                cat = extractor.classify_category(place['context'])
                viols = extractor.extract_violations(place['context'])
                spot = {
                    'id': mk_id(did, all_ids | {s['id'] for s in new_spots}),
                    'name': place['name'],
                    'lat': round(lat, 4), 'lng': round(lng, 4),
                    'category': cat, 'district': did,
                    'severity': extractor.severity(place['context'], cat),
                    'description': build_description(cat, place['name'], d['label'], url),
                    'violations': viols,
                }
                new_spots.append(spot)
                all_ids.add(spot['id'])
                memory.record_hit(area, url, r.get('engine', ''))
                log.info(f'  *** NEW: {spot["name"]}, {d["label"]} ({lat:.4f}, {lng:.4f}) [{cat}] <- {url}')
            time.sleep(random.uniform(0.3, 0.8))

        memory.mark_searched(area)
        if new_spots and not DRY_RUN:
            existing, content, sha = read_spots()
            if gh_push(new_spots, content, sha):
                existing, content, sha = read_spots()
                all_ids = {s['id'] for s in existing}
                new_spots = []

    if new_spots:
        if DRY_RUN:
            gh_push(new_spots, content, sha)
        else:
            existing, content, sha = read_spots()
            gh_push(new_spots, content, sha)

    log.info('Skip reasons: ' + json.dumps(stats, sort_keys=True))
    memory.data['cycle'] += 1
    memory.data['last_run'] = datetime.now().isoformat()
    memory.save()
    return memory.data['total_found']


# ============================================================
# ENTRY
# ============================================================
def gh_sync_memory(mem):
    try:
        fc = _repo().get_contents('auto-scraper/memory.json', ref=GITHUB_BRANCH)
        remote = json.loads(fc.decoded_content.decode('utf-8'))
        if remote.get('cycle', 0) > mem.data.get('cycle', 0):
            mem.data.update(remote)
            mem.data['explore_queue'] = []
            mem.data['discovered_cities'] = []
            log.info(f'Loaded memory from GitHub: {mem.data["cycle"]} cycles')
    except Exception as e:
        log.debug(f'Memory sync read: {e}')


def gh_push_memory(mem):
    if DRY_RUN:
        return
    path = 'auto-scraper/memory.json'
    try:
        repo = _repo()
        content = json.dumps(mem.data, indent=2, ensure_ascii=False)
        try:
            fc = repo.get_contents(path, ref=GITHUB_BRANCH)
            repo.update_file(path, 'Agent memory update', content, fc.sha, branch=GITHUB_BRANCH)
        except Exception:
            repo.create_file(path, 'Agent memory init', content, branch=GITHUB_BRANCH)
        log.info('Memory synced to GitHub')
    except Exception as e:
        log.debug(f'Memory push: {e}')


def _arg(name, default=None):
    if name in sys.argv:
        i = sys.argv.index(name)
        if i + 1 < len(sys.argv):
            return sys.argv[i + 1]
    return default


def main():
    global DRY_RUN
    DRY_RUN = '--dry-run' in sys.argv
    once_mode = '--once' in sys.argv or DRY_RUN
    override = [a.strip() for a in _arg('--areas', '').split(',') if a.strip()] or None
    max_results = int(_arg('--max-results', '8'))

    if not DRY_RUN and not GITHUB_TOKEN:
        log.error('GITHUB_TOKEN not set (use --dry-run to test locally)')
        return

    mem = Memory()
    if once_mode and not DRY_RUN:
        gh_sync_memory(mem)
    log.info(f'Memory: {mem.data["cycle"]} cycles, {mem.data["total_found"]} spots found')
    log.info(f'Repo: {GITHUB_REPO} | Mode: {"dry run" if DRY_RUN else "single cycle" if once_mode else "forever"}')

    if once_mode:
        try:
            run_cycle(mem, override, max_results)
        except Exception as e:
            log.error(f'Error: {e}\n{traceback.format_exc()}')
        gh_push_memory(mem)
        return

    while True:
        try:
            run_cycle(mem, override, max_results)
            gh_push_memory(mem)
        except KeyboardInterrupt:
            mem.save()
            break
        except Exception as e:
            log.error(f'Error: {e}\n{traceback.format_exc()}')
        try:
            time.sleep(CYCLE_INTERVAL)
        except KeyboardInterrupt:
            mem.save()
            break


if __name__ == '__main__':
    main()
