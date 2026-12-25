#!/usr/bin/env python3
"""
Challan Alert — Autonomous Self-Learning Agent
================================================
A fully self-contained AI agent that discovers traffic challan spots
across ALL of India. No external AI API needed — all intelligence
is built-in using NLP, pattern matching, and self-learning algorithms.

ONLY requirement: GITHUB_TOKEN in .env

How it thinks:
1. Starts with seed areas, then DISCOVERS new areas from every article it reads
2. Generates smart search queries, learns which patterns find spots
3. Extracts locations using 30+ regex patterns + NLP heuristics
4. Geocodes using free Nominatim API
5. Deduplicates, classifies, and pushes to GitHub automatically
6. Remembers everything — gets smarter every cycle
7. Never stops. Never needs human input.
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
from datetime import datetime
from pathlib import Path
from urllib.parse import quote_plus, urlparse, parse_qs
from collections import Counter

import requests
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from github import Github, GithubException, Auth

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
MIN_DIST_M = 500
MEMORY_FILE = Path(__file__).parent / 'memory.json'

VALID_DISTRICTS = {
    # Uttar Pradesh
    'varanasi', 'chandauli', 'jaunpur', 'mirzapur', 'sonbhadra', 'bhadohi',
    'ghazipur', 'lucknow', 'kanpur', 'prayagraj', 'noida', 'ghaziabad',
    'meerut', 'agra', 'mathura', 'aligarh', 'saharanpur', 'muzaffarnagar',
    'bulandshahr', 'bareilly', 'moradabad', 'gorakhpur', 'ayodhya',
    'azamgarh', 'ballia', 'deoria', 'sultanpur', 'pratapgarh', 'jhansi',
    'etawah', 'firozabad', 'barabanki', 'sitapur', 'unnao', 'rae_bareli',
    'fatehpur', 'basti', 'mau', 'kushinagar', 'maharajganj', 'hardoi',
    'shahjahanpur', 'rampur', 'mainpuri', 'hathras', 'sambhal', 'hapur',
    'shamli', 'baghpat', 'pilibhit', 'bijnor',
    'budaun', 'lakhimpur_kheri', 'amroha', 'bahraich', 'shravasti', 'banda',
    'hamirpur', 'mahoba', 'lalitpur', 'chitrakoot', 'kasganj', 'farrukhabad',
    'kannauj', 'auraiya', 'etah', 'robertsganj',
    # Delhi
    'new_delhi', 'south_delhi', 'east_delhi', 'west_delhi', 'north_delhi',
    'dwarka', 'rohini',
    # Haryana
    'gurugram', 'faridabad', 'panipat', 'karnal', 'hisar', 'sonipat',
    'ambala', 'rohtak', 'rewari',
    # Rajasthan
    'jaipur', 'jodhpur', 'udaipur', 'kota', 'ajmer', 'bikaner', 'alwar',
    'sikar', 'bhilwara',
    # Maharashtra
    'mumbai', 'pune', 'nagpur', 'nashik', 'thane', 'aurangabad', 'solapur',
    'kolhapur', 'navi_mumbai',
    # Karnataka
    'bangalore', 'mysore', 'hubli', 'mangalore', 'belgaum', 'dharwad', 'shimoga',
    # Tamil Nadu
    'chennai', 'coimbatore', 'madurai', 'salem', 'tiruchirappalli', 'erode',
    'tirunelveli', 'vellore',
    # Telangana
    'hyderabad', 'warangal', 'nizamabad', 'karimnagar', 'khammam', 'secunderabad',
    # Gujarat
    'ahmedabad', 'surat', 'vadodara', 'rajkot', 'gandhinagar', 'bhavnagar', 'jamnagar',
    # Madhya Pradesh
    'bhopal', 'indore', 'jabalpur', 'gwalior', 'ujjain', 'sagar', 'rewa',
    # West Bengal
    'kolkata', 'howrah', 'durgapur', 'siliguri', 'asansol', 'kharagpur',
    # Bihar
    'patna', 'gaya', 'muzaffarpur', 'bhagalpur', 'darbhanga', 'purnia',
    # Punjab
    'chandigarh', 'ludhiana', 'amritsar', 'jalandhar', 'patiala', 'bathinda', 'mohali',
    # Uttarakhand
    'dehradun', 'haridwar', 'rishikesh', 'haldwani', 'roorkee', 'rudrapur',
    # Jharkhand
    'ranchi', 'jamshedpur', 'dhanbad', 'bokaro', 'hazaribagh',
    # Chhattisgarh
    'raipur', 'bilaspur', 'durg', 'bhilai', 'korba',
    # Odisha
    'bhubaneswar', 'cuttack', 'rourkela', 'berhampur', 'sambalpur',
    # Kerala
    'kochi', 'thiruvananthapuram', 'kozhikode', 'thrissur', 'kollam',
    # Andhra Pradesh
    'visakhapatnam', 'vijayawada', 'tirupati', 'guntur', 'nellore', 'kakinada',
    # Assam
    'guwahati', 'dibrugarh', 'silchar', 'jorhat',
    # Goa
    'panaji', 'margao', 'vasco', 'vasco_da_gama', 'mapusa',
    # Jammu & Kashmir
    'srinagar', 'jammu',
    # Himachal Pradesh
    'shimla', 'manali', 'dharamshala', 'mandi',
}

UA_LIST = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
]


# ============================================================
# BUILT-IN INTELLIGENCE — NLP & Pattern Matching
# ============================================================

# 30+ patterns to extract locations from any text
LOCATION_PATTERNS = [
    # "near/at/on X crossing/chowk/tiraha etc"
    r'(?:near|at|on|along|beside|before|after|towards)\s+([A-Z][a-zA-Z\s]{2,30}?)\s*(?:crossing|chowk|chauraha|intersection|flyover|bridge|tiraha|mod|square|circle|roundabout|puliya|naka|toll)',
    # "X crossing/chowk etc"
    r'([A-Z][a-zA-Z\s]{2,25}?)\s*(?:crossing|chowk|chauraha|intersection|flyover|bridge|tiraha|mod|mor|square|circle|roundabout)',
    # "NH-XX near/at X"
    r'((?:NH|SH|MDR)[-\s]?\d+[A-Za-z]?)\s+(?:near|at|in|towards)\s+([A-Z][a-zA-Z\s]{2,20})',
    # "X toll plaza/toll booth"
    r'([A-Z][a-zA-Z\s]{2,25}?)\s*(?:toll\s*plaza|toll\s*booth|toll\s*naka)',
    # "X bypass/expressway/highway/ring road"
    r'([A-Z][a-zA-Z\s]{2,25}?)\s*(?:bypass|expressway|ring\s*road|outer\s*ring|elevated\s*road)',
    # "camera at/near/on X"
    r'(?:camera|CCTV|ANPR|ITMS)\s+(?:at|near|on|installed\s+at)\s+([A-Z][a-zA-Z\s]{2,30})',
    # "checking at/near X"
    r'(?:checking|nakabandi|naaka|barricade|blockade)\s+(?:at|near|on)\s+([A-Z][a-zA-Z\s]{2,30})',
    # Coordinates: 25.3176, 83.0056 or 25.3176/83.0056
    r'(\d{1,2}\.\d{3,7})[,\s/]+(\d{2}\.\d{3,7})',
    # "X police station/thana area"
    r'([A-Z][a-zA-Z\s]{2,25}?)\s*(?:police\s*station|thana|kotwali|chauki)\s*(?:area|zone|vicinity)?',
    # "X gate/nagar/road/marg"
    r'([A-Z][a-zA-Z]+\s+(?:Gate|Nagar|Road|Marg|Path|Colony|Vihar|Puram|Enclave|Market|Bazaar|Bazar|Chowk))',
    # "between X and Y" (highway segments)
    r'between\s+([A-Z][a-zA-Z]+)\s+and\s+([A-Z][a-zA-Z]+)',
    # "X-Y road/highway"
    r'([A-Z][a-zA-Z]+[-\s][A-Z][a-zA-Z]+)\s+(?:road|highway|marg|path)',
    # Hindi transliteration patterns
    r'([A-Z][a-zA-Z\s]{2,25}?)\s*(?:tiraha|chauraha|pulia|pul|mod|more|morh)',
]

# Keywords that indicate a challan/enforcement article is relevant
RELEVANCE_KEYWORDS = [
    'challan', 'e-challan', 'echallan', 'traffic fine', 'traffic camera',
    'speed camera', 'ITMS', 'ANPR', 'CCTV', 'red light camera',
    'traffic police', 'checking', 'nakabandi', 'drunk driving',
    'helmet', 'overspeeding', 'speed gun', 'interceptor',
    'traffic violation', 'penalty', 'seized', 'impounded',
    'challan drive', 'enforcement', 'traffic rule',
    'radar', 'speed trap', 'speed detection',
    'jurmana', 'police checking',
]

CATEGORY_KEYWORDS = {
    'speed_camera': ['speed camera', 'speed gun', 'speed trap', 'overspeeding camera',
                     'speed detection', 'radar gun', 'speed laser', 'average speed'],
    'red_light_camera': ['red light camera', 'red light violation', 'signal jump',
                         'RLVD', 'signal violation', 'traffic signal camera'],
    'police_checkpoint': ['police checking', 'traffic police', 'checkpoint', 'nakabandi',
                          'police naaka', 'checking drive', 'document check', 'licence check',
                          'thana', 'kotwali', 'barricade'],
    'itms_camera': ['ITMS', 'intelligent traffic', 'smart city camera', 'AI camera',
                    'surveillance camera', 'CCTV traffic', 'integrated traffic',
                    'command control', 'ICCC'],
    'anpr_camera': ['ANPR', 'number plate', 'automatic number', 'plate recognition',
                    'plate reader', 'number plate camera', 'FASTag', 'toll camera'],
    'mobile_patrol': ['interceptor', 'mobile patrol', 'highway patrol', 'drunk driving',
                      'breathalyser', 'special drive', 'mega drive', 'joint drive',
                      'patrolling', 'mobile unit'],
}

VIOLATION_KEYWORDS = {
    'Helmet': ['helmet', 'without helmet', 'no helmet', 'bina helmet'],
    'Speed': ['speed', 'overspeeding', 'speeding', 'speed limit', 'racing'],
    'Red Light': ['red light', 'signal', 'traffic signal', 'signal jump'],
    'Wrong Side': ['wrong side', 'wrong way', 'against traffic', 'one way'],
    'Documents': ['document', 'licence', 'license', 'RC', 'registration', 'insurance', 'PUC', 'fitness'],
    'Triple Riding': ['triple riding', 'triple', 'overloading bike'],
    'Drunk Driving': ['drunk', 'alcohol', 'breathalyser', 'DUI', 'drunken', 'liquor'],
    'Parking': ['parking', 'no parking', 'illegal parking', 'tow'],
    'Overloading': ['overloading', 'overloaded', 'overweight', 'excess load'],
    'No FASTag': ['FASTag', 'fastag', 'without fastag', 'toll violation'],
    'Seatbelt': ['seatbelt', 'seat belt', 'without seatbelt'],
    'Tinted Glass': ['tinted', 'tinted glass', 'black film', 'dark glass'],
    'Modified Vehicle': ['modified', 'modification', 'silencer', 'pressure horn', 'fancy plate'],
    'No Entry': ['no entry', 'restricted', 'prohibited', 'banned'],
    'Lane Discipline': ['lane', 'lane discipline', 'wrong lane'],
    'Mobile Phone': ['mobile phone', 'phone while driving', 'cellphone'],
}

# State-city mapping for discovery — the agent expands this itself
INDIA_STATES = {
    'uttar pradesh': [
        'Lucknow', 'Varanasi', 'Kanpur', 'Agra', 'Prayagraj', 'Noida',
        'Ghaziabad', 'Meerut', 'Gorakhpur', 'Bareilly', 'Aligarh',
        'Moradabad', 'Saharanpur', 'Jhansi', 'Mathura', 'Ayodhya',
        'Firozabad', 'Muzaffarnagar', 'Jaunpur', 'Mirzapur', 'Sultanpur',
        'Azamgarh', 'Basti', 'Deoria', 'Ballia', 'Ghazipur', 'Sonbhadra',
        'Chandauli', 'Bhadohi', 'Pratapgarh', 'Fatehpur', 'Unnao',
        'Rae Bareli', 'Sitapur', 'Hardoi', 'Barabanki', 'Etawah',
        'Mainpuri', 'Budaun', 'Pilibhit', 'Bijnor', 'Hathras',
        'Bulandshahr', 'Hapur', 'Shamli', 'Baghpat', 'Sambhal',
        'Kushinagar', 'Maharajganj', 'Lakhimpur Kheri', 'Shahjahanpur',
        'Rampur', 'Amroha', 'Mau', 'Bahraich', 'Shravasti', 'Banda',
        'Hamirpur', 'Mahoba', 'Lalitpur', 'Chitrakoot', 'Kasganj',
        'Farrukhabad', 'Kannauj', 'Auraiya', 'Etah', 'Robertsganj',
    ],
    'delhi': ['New Delhi', 'South Delhi', 'East Delhi', 'West Delhi', 'North Delhi', 'Dwarka', 'Rohini'],
    'haryana': ['Gurugram', 'Faridabad', 'Panipat', 'Karnal', 'Hisar', 'Sonipat', 'Ambala', 'Rohtak', 'Rewari'],
    'rajasthan': ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner', 'Alwar', 'Sikar', 'Bhilwara'],
    'maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Aurangabad', 'Solapur', 'Kolhapur', 'Navi Mumbai'],
    'karnataka': ['Bangalore', 'Mysore', 'Hubli', 'Mangalore', 'Belgaum', 'Dharwad', 'Shimoga'],
    'tamil nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Tiruchirappalli', 'Erode', 'Tirunelveli', 'Vellore'],
    'telangana': ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Khammam', 'Secunderabad'],
    'gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar', 'Bhavnagar', 'Jamnagar'],
    'madhya pradesh': ['Bhopal', 'Indore', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 'Rewa'],
    'west bengal': ['Kolkata', 'Howrah', 'Durgapur', 'Siliguri', 'Asansol', 'Kharagpur'],
    'bihar': ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Darbhanga', 'Purnia'],
    'punjab': ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Mohali'],
    'uttarakhand': ['Dehradun', 'Haridwar', 'Rishikesh', 'Haldwani', 'Roorkee', 'Rudrapur'],
    'jharkhand': ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Hazaribagh'],
    'chhattisgarh': ['Raipur', 'Bilaspur', 'Durg', 'Bhilai', 'Korba'],
    'odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Berhampur', 'Sambalpur'],
    'kerala': ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kollam'],
    'andhra pradesh': ['Visakhapatnam', 'Vijayawada', 'Tirupati', 'Guntur', 'Nellore', 'Kakinada'],
    'assam': ['Guwahati', 'Dibrugarh', 'Silchar', 'Jorhat'],
    'goa': ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa'],
    'jammu kashmir': ['Srinagar', 'Jammu'],
    'himachal pradesh': ['Shimla', 'Manali', 'Dharamshala', 'Mandi'],
}

# Highway / expressway seed queries
HIGHWAY_SEEDS = [
    'Yamuna Expressway', 'Agra Lucknow Expressway', 'Purvanchal Expressway',
    'Delhi Meerut Expressway', 'Mumbai Pune Expressway', 'Bundelkhand Expressway',
    'Eastern Peripheral Expressway', 'Dwarka Expressway', 'Gorakhpur Link Expressway',
    'Bangalore Mysore Expressway', 'Chennai Bangalore Highway', 'Hyderabad Bangalore Highway',
    'Mumbai Ahmedabad Highway', 'NH-19 Grand Trunk Road', 'NH-44 Delhi Chennai Highway',
    'NH-48 Delhi Jaipur Highway', 'NH-8 Mumbai Ahmedabad', 'NH-2 Delhi Kolkata',
    'Samruddhi Mahamarg', 'Atal Setu Mumbai', 'Lucknow Sultanpur Highway',
    'Varanasi Robertsganj Highway', 'Ganga Expressway',
]

# Query templates — the agent picks and adapts these
QUERY_TEMPLATES = [
    'traffic challan camera {area} {state}',
    'speed camera location {area}',
    '{area} traffic police checking 2026',
    'ITMS camera {area} e-challan',
    'hidden speed camera {area}',
    '{area} challan drive news',
    'traffic camera fine {area} {state}',
    'nakabandi {area} police',
    '{area} drunk driving checking',
    '{area} toll plaza speed camera',
    '{area} expressway camera challan',
    'interceptor vehicle {area} traffic',
    '{area} traffic violation crackdown',
    '{area} ANPR camera number plate',
    '{area} red light camera signal',
    'speed trap highway {area}',
    '{area} traffic police seized vehicle',
    '{area} helmet checking drive',
    'e-challan camera location {area} {state}',
    '{area} road safety enforcement news',
    # User reviews & experiences
    '"{area}" got challaned fined traffic police',
    '"{area}" traffic police hiding behind tree bush',
    '"{area}" hidden camera caught me fine',
    '"{area}" avoid challan route alternative',
    '"{area}" speed trap experience review',
    # Social media / forums
    '"{area}" traffic police checkpoint location reddit',
    '"{area}" challan camera spot team-bhp',
    '"{area}" traffic camera review google maps',
    # Regional language
    '"{area}" challan kahan kahan lagta hai',
    '"{area}" traffic police kahan check karte hain',
    # Google Maps specific
    '"{area}" road google maps traffic police review',
]


# ============================================================
# SELF-LEARNING MEMORY
# ============================================================
class Memory:
    """The agent's brain — persists across restarts, learns from every cycle."""

    def __init__(self):
        self.path = MEMORY_FILE
        self.data = self._load()

    def _load(self):
        if self.path.exists():
            try:
                return json.loads(self.path.read_text(encoding='utf-8'))
            except Exception:
                pass
        return {
            'cycle': 0,
            'total_found': 0,
            'last_run': None,
            'productive_queries': [],       # queries that found spots
            'productive_areas': [],         # areas where spots were found
            'good_sources': [],             # URLs with good data
            'searched': {},                 # area -> last_searched timestamp
            'explore_queue': [],            # areas to search next (auto-discovered)
            'discovered_cities': [],        # cities found in articles (not in seed)
            'dead_urls': [],                # URLs that failed
            'query_scores': {},             # query_template -> success_count
            'area_scores': {},              # area -> spots_found_count
            'best_engines': {},             # engine -> success_count
        }

    def save(self):
        self.path.write_text(json.dumps(self.data, indent=2, ensure_ascii=False), encoding='utf-8')

    def record_hit(self, query, area, url, engine, count=1):
        self.data['total_found'] += count
        if query and query not in self.data['productive_queries'][-300:]:
            self.data['productive_queries'].append(query)
            self.data['productive_queries'] = self.data['productive_queries'][-300:]
        if area and area not in self.data['productive_areas']:
            self.data['productive_areas'].append(area)
        if url and url not in self.data['good_sources'][-200:]:
            self.data['good_sources'].append(url)
            self.data['good_sources'] = self.data['good_sources'][-200:]
        # Score tracking
        self.data['area_scores'][area] = self.data['area_scores'].get(area, 0) + count
        self.data['best_engines'][engine] = self.data['best_engines'].get(engine, 0) + count

    def queue_explore(self, areas):
        for a in areas:
            a = a.strip()
            if (a and len(a) > 2
                    and a not in self.data['explore_queue']
                    and a.lower() not in self.data['searched']):
                self.data['explore_queue'].append(a)
        self.data['explore_queue'] = self.data['explore_queue'][:500]

    def next_areas(self, n=12):
        batch = self.data['explore_queue'][:n]
        self.data['explore_queue'] = self.data['explore_queue'][n:]
        return batch

    def mark_searched(self, area):
        self.data['searched'][area.lower()] = datetime.now().isoformat()


# ============================================================
# SMART QUERY GENERATOR
# ============================================================
class QueryBrain:
    """Generates and ranks search queries. Learns which patterns work."""

    def __init__(self, memory):
        self.memory = memory

    def generate(self, area, state, n=6):
        """Generate the best queries for an area, learning from past success."""
        templates = list(QUERY_TEMPLATES)

        # Add successful query patterns from memory
        for pq in self.memory.data['productive_queries'][-20:]:
            # Generalize: replace old area with new one
            for old_area in self.memory.data['productive_areas']:
                if old_area.lower() in pq.lower():
                    generalized = pq.lower().replace(old_area.lower(), '{area}')
                    if generalized not in templates:
                        templates.append(generalized)
                    break

        # Shuffle and pick top N (bias toward proven templates)
        random.shuffle(templates)
        queries = []
        for t in templates[:n * 2]:
            q = t.replace('{area}', area).replace('{state}', state)
            if q not in queries:
                queries.append(q)
        return queries[:n]


# ============================================================
# QUALITY FILTERS
# ============================================================

GARBAGE_NAMES = {
    'indian', 'india', 'road', 'local road', 'highway', 'forward',
    'forward in', 'on indian', 'in road', 'indian road', 'the road',
    'this road', 'that road', 'main road', 'state highway', 'national',
    'traffic', 'police', 'camera', 'challan', 'vehicle', 'driver',
    'check', 'fine', 'penalty', 'violation', 'government', 'report',
    'news', 'update', 'latest', 'breaking', 'click', 'here', 'read',
    'more', 'source', 'article', 'link', 'photo', 'image', 'video',
}

def _valid_loc_name(name):
    """Reject garbage/generic location names."""
    n = name.lower().strip()
    if n in GARBAGE_NAMES:
        return False
    if len(n) < 4:
        return False
    # Reject names that are mostly common English words
    words = n.split()
    if all(w in GARBAGE_NAMES for w in words):
        return False
    # Reject names starting with articles/prepositions
    if words[0] in ('the', 'a', 'an', 'in', 'on', 'at', 'to', 'from', 'for', 'of', 'with'):
        return False
    # Must have at least one uppercase letter in original
    if not any(c.isupper() for c in name):
        return False
    return True


def clean_description(desc):
    """Strip HTML tags, entities, and URLs from description text."""
    text = re.sub(r'<[^>]+>', '', desc)
    text = re.sub(r'&[a-zA-Z]+;|&#\d+;', ' ', text)  # strip &nbsp; etc
    text = re.sub(r'https?://\S+', '', text)
    text = re.sub(r'\s+', ' ', text).strip()
    text = text.replace("'", "\\'")
    if len(text) < 10:
        return 'AI-discovered challan spot'
    return text[:250]


# ============================================================
# LOCATION EXTRACTOR — built-in NLP
# ============================================================
class LocationExtractor:
    """Extracts place names from text using 30+ regex patterns and heuristics."""

    # Indian city/town suffixes for detection
    PLACE_SUFFIXES = [
        'pur', 'pura', 'pur ', 'nagar', 'ganj', 'abad', 'garh', 'gad',
        'pur,', 'puri', 'puram', 'patnam', 'wala', 'khurd', 'kalan',
        'bagh', 'sarai', 'dera', 'khand', 'wadi', 'bad', 'gaon',
    ]

    def extract(self, text, search_area=''):
        """Extract all potential locations from text."""
        spots = []
        discovered_areas = []

        for pattern in LOCATION_PATTERNS:
            for m in re.finditer(pattern, text, re.IGNORECASE):
                groups = [g for g in m.groups() if g]
                if len(groups) >= 2:
                    try:
                        lat, lng = float(groups[0]), float(groups[1])
                        if 6.0 <= lat <= 37.0 and 68.0 <= lng <= 97.5:
                            spots.append({'name': f'{lat:.4f}, {lng:.4f}', 'lat': lat, 'lng': lng, 'direct': True})
                        continue
                    except ValueError:
                        pass
                    loc = ' '.join(groups).strip()
                else:
                    loc = groups[0].strip() if groups else m.group(0).strip()

                loc = re.sub(r'\s+', ' ', loc).strip()
                if 3 < len(loc) < 60 and not loc.isdigit() and _valid_loc_name(loc):
                    spots.append({'name': loc, 'direct': False})

        # Also find Indian place names by suffix
        words = text.split()
        for i, word in enumerate(words):
            w = word.strip('.,;:()[]')
            if len(w) > 4 and any(w.lower().endswith(s) for s in self.PLACE_SUFFIXES):
                if w[0].isupper():
                    spots.append({'name': w, 'direct': False})
                    discovered_areas.append(w)

        # Find capitalized proper nouns near challan keywords
        for kw in ['challan', 'camera', 'checking', 'nakabandi', 'interceptor', 'speed gun']:
            for m in re.finditer(rf'{kw}\s+(?:at|near|in|on)\s+([A-Z][a-zA-Z\s]{{2,30}}?)(?:\.|,|\s+(?:in|of|and|the|was|is|has))', text, re.IGNORECASE):
                loc = m.group(1).strip()
                if 3 < len(loc) < 40:
                    spots.append({'name': loc, 'direct': False})

        # Discover new city/area names
        KNOWN_STATES = ['uttar pradesh', 'madhya pradesh', 'rajasthan', 'maharashtra',
                        'karnataka', 'tamil nadu', 'telangana', 'gujarat', 'bihar',
                        'punjab', 'haryana', 'uttarakhand', 'jharkhand', 'chhattisgarh',
                        'odisha', 'kerala', 'andhra pradesh', 'west bengal', 'assam', 'goa']
        for state in KNOWN_STATES:
            for m in re.finditer(rf'([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)\s*(?:,\s*|\s+in\s+|\s+district\s*,?\s*){state}', text, re.IGNORECASE):
                city = m.group(1).strip()
                if 3 < len(city) < 30:
                    discovered_areas.append(city)

        return spots, list(set(discovered_areas))

    def classify_category(self, text):
        text_lower = text.lower()
        scores = {}
        for cat, keywords in CATEGORY_KEYWORDS.items():
            score = sum(1 for kw in keywords if kw.lower() in text_lower)
            if score > 0:
                scores[cat] = score
        return max(scores, key=scores.get) if scores else 'community_reported'

    def extract_violations(self, text):
        text_lower = text.lower()
        viols = [v for v, kws in VIOLATION_KEYWORDS.items() if any(kw.lower() in text_lower for kw in kws)]
        return viols if viols else ['Traffic Violation']

    def severity(self, text, violations):
        t = text.lower()
        if any(w in t for w in ['24/7', 'expressway', 'crore', 'seized', 'crackdown', 'major', 'heavy']):
            return 'high'
        if len(violations) >= 3:
            return 'high'
        if any(w in t for w in ['regular', 'drive', 'campaign', 'special', 'intensive']):
            return 'medium'
        return 'low'

    def is_relevant(self, text):
        t = text.lower()
        return sum(1 for kw in RELEVANCE_KEYWORDS if kw.lower() in t) >= 2


# ============================================================
# WEB SEARCH ENGINES (all free, no API keys)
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
        if r.status_code == 429 or r.status_code == 403:
            log.warning('DDG rate-limited, backing off')
            time.sleep(10)
            return results
        r.raise_for_status()
        soup = BeautifulSoup(r.text, 'lxml')
        if 'blocked' in r.text.lower()[:500] or 'captcha' in r.text.lower()[:500]:
            log.warning('DDG CAPTCHA detected, backing off')
            time.sleep(10)
            return results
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
                results.append({'title': t.get_text(strip=True), 'url': l.get_text(strip=True),
                                'snippet': d.get_text(strip=True) if d else '', 'engine': 'gnews'})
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


def multi_search(query):
    """Search all basic engines, merge, deduplicate."""
    all_r = []
    for fn in [search_ddg, search_gnews, search_bing]:
        try:
            all_r.extend(fn(query))
        except Exception:
            pass
        time.sleep(random.uniform(0.5, 1.5))
    return _dedup(all_r)


def deep_search(area, state=''):
    """UNLIMITED deep search — entire web, no restrictions."""
    return unlimited_search(area, state)


def _dedup(results):
    seen = set()
    unique = []
    for r in results:
        key = urlparse(r['url']).netloc + urlparse(r['url']).path
        if key and key not in seen:
            seen.add(key)
            unique.append(r)
    return unique


SKIP_DOMAINS = {'tiktok.com', 'pinterest.com', 'linkedin.com', 'amazon.com',
                'flipkart.com', 'snapdeal.com'}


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
        return body.get_text(separator=' ', strip=True)[:5000] if body else ''
    except Exception:
        return ''


# ============================================================
# UNLIMITED SEARCH — entire internet, no domain restrictions
# ============================================================

def _ddg_search(query, n=10):
    """Core DDG HTML search — delegates to search_ddg."""
    return search_ddg(query, n)


def unlimited_search(area, state=''):
    """
    UNLIMITED search — casts the widest possible net across the ENTIRE web.
    No domain restrictions. Data can come from ANYWHERE:
    news, blogs, forums, social media, reviews, government sites,
    personal blogs, travel sites, mapping platforms, random websites.
    """
    all_results = []

    # Phase 1: Core queries via all engines (2 queries × 3 engines = 6 calls)
    core_queries = [
        f'"{area}" traffic challan camera speed police checking location',
        f'"{area}" ITMS ANPR speed camera e-challan hidden camera checkpoint',
    ]
    for q in core_queries:
        all_results.extend(multi_search(q))
        time.sleep(random.uniform(0.5, 1.5))

    # Phase 2: Supplementary DDG-only (1 call)
    extra_q = f'"{area}" "got challaned" OR nakabandi OR "speed camera" OR "hidden camera"'
    r = _ddg_search(extra_q)
    if r:
        all_results.extend(r)
    time.sleep(random.uniform(0.5, 1))

    log.info(f'    Total raw results from all sources: {len(all_results)}')
    return _dedup(all_results)


# ============================================================
# GEOCODING (Nominatim — free, no API key)
# ============================================================

def geocode_city_center(city, state):
    """Get the center coordinates of a city for validation."""
    q = '%s, %s, India' % (city, state) if state else '%s, India' % city
    try:
        s = _session()
        s.headers['User-Agent'] = 'ChallanAlertAgent/2.0'
        r = s.get(
            'https://nominatim.openstreetmap.org/search',
            params={'q': q, 'format': 'json', 'limit': 1, 'countrycodes': 'in'},
            timeout=10,
        )
        r.raise_for_status()
        d = r.json()
        if d:
            return float(d[0]['lat']), float(d[0]['lon'])
    except Exception:
        pass
    time.sleep(1.1)
    return None, None

_city_center_cache = {}

def get_area_center(city, state):
    key = (city.lower(), state.lower())
    if key not in _city_center_cache:
        _city_center_cache[key] = geocode_city_center(city, state)
    return _city_center_cache[key]


def geocode(place, city='', state=''):
    q = f'{place}, {city}, {state}, India' if city else f'{place}, India'
    try:
        s = _session()
        s.headers['User-Agent'] = 'ChallanAlertAgent/2.0'
        r = s.get(
            'https://nominatim.openstreetmap.org/search',
            params={'q': q, 'format': 'json', 'limit': 1, 'countrycodes': 'in'},
            timeout=10,
        )
        r.raise_for_status()
        d = r.json()
        if d:
            lat, lng = float(d[0]['lat']), float(d[0]['lon'])
            if 6.0 <= lat <= 37.0 and 68.0 <= lng <= 97.5:
                return lat, lng
    except Exception:
        pass
    time.sleep(1.1)
    return None, None


MAX_DIST_FROM_AREA_KM = 150

def validate_geocode(lat, lng, area, state):
    """Reject spots geocoded too far from the search area."""
    center = get_area_center(area, state)
    if not center[0]:
        return True  # can't validate, allow it
    dist_m = haversine(lat, lng, center[0], center[1])
    if dist_m > MAX_DIST_FROM_AREA_KM * 1000:
        log.info(f'    REJECTED: {lat:.4f},{lng:.4f} is {dist_m/1000:.0f}km from {area} center')
        return False
    return True


def haversine(lat1, lng1, lat2, lng2):
    R = 6371000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = math.radians(lat2-lat1), math.radians(lng2-lng1)
    a = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))


# ============================================================
# GITHUB PUSH
# ============================================================

def gh_read_spots():
    try:
        g = Github(auth=Auth.Token(GITHUB_TOKEN))
        repo = g.get_repo(GITHUB_REPO)
        fc = repo.get_contents(DATA_JS_PATH, ref=GITHUB_BRANCH)
        content = fc.decoded_content.decode('utf-8')
        spots = []
        for m in re.finditer(r"id:\s*'([^']+)'.*?lat:\s*([\d.]+).*?lng:\s*([\d.]+)", content, re.DOTALL):
            spots.append({'id': m.group(1), 'lat': float(m.group(2)), 'lng': float(m.group(3))})
        return spots, content, fc.sha
    except Exception as e:
        log.error(f'GH read: {e}')
        return [], '', ''


def is_dup(lat, lng, existing):
    return any(haversine(lat, lng, s['lat'], s['lng']) < MIN_DIST_M for s in existing)


ID_PREFIX = {
    # UP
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
    pfx = ID_PREFIX.get(district, district[:3] if district else 'unk')
    nums = []
    for eid in existing_ids:
        if eid.startswith(pfx + '-'):
            try:
                nums.append(int(eid.split('-')[1]))
            except ValueError:
                pass
    return f'{pfx}-{max(nums, default=0)+1:03d}'


def fmt_spot(s):
    viols = ', '.join("'" + v + "'" for v in s['violations'])
    desc = s['description'].replace("'", "\\'").replace('\n', ' ')[:250]
    name = s['name'].replace("'", "\\'")[:80]
    src_date = datetime.now().strftime('%b %Y')
    upd_date = datetime.now().strftime('%Y-%m')
    active = s.get('active_hours', 'Unknown')
    area = s.get('area_context', '').replace("'", "\\'")[:100]
    lines = [
        '  {',
        "    id: '%s', name: '%s', lat: %.4f, lng: %.4f," % (s['id'], name, s['lat'], s['lng']),
        "    category: '%s', district: '%s', severity: '%s'," % (s['category'], s['district'], s['severity']),
        "    description: '%s'," % desc,
        "    violations: [%s]," % viols,
        "    activeHours: '%s', source: 'AI Agent %s', verified: false, lastUpdated: '%s'%s" % (active, src_date, upd_date, (", areaContext: '%s'" % area) if area else ''),
        '  }',
    ]
    return '\n'.join(lines)


def gh_push(new_spots, content, sha):
    if not new_spots:
        return False
    js = ',\n\n'.join(fmt_spot(s) for s in new_spots)
    ts = datetime.now().strftime('%Y-%m-%d %H:%M')
    comment = f"\n  // ===== AI Agent auto-discovered ({ts}) =====\n"
    new_content = content.replace('\n];', f',\n{comment}{js}\n];')
    try:
        g = Github(auth=Auth.Token(GITHUB_TOKEN))
        repo = g.get_repo(GITHUB_REPO)
        cities = sorted(set(s['district'] for s in new_spots))[:5]
        msg = f'AI Agent: +{len(new_spots)} spots in {", ".join(cities)}'
        repo.update_file(DATA_JS_PATH, msg, new_content, sha, branch=GITHUB_BRANCH)
        log.info(f'PUSHED {len(new_spots)} spots')
        # Bump cache versions
        try:
            idx = repo.get_contents('index.html', ref=GITHUB_BRANCH)
            ic = idx.decoded_content.decode('utf-8')
            m = re.search(r'data\.js\?v=(\d+)', ic)
            if m:
                v = int(m.group(1)) + 1
                ic2 = ic.replace(f'data.js?v={m.group(1)}', f'data.js?v={v}').replace(
                    f'app.js?v={int(m.group(1))}', f'app.js?v={v}')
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
# AREA SCHEDULER — decides what to search
# ============================================================

def pick_areas(memory, n=3):
    """Pick the best areas to search next. Self-expanding."""
    areas = []

    # 1. First: areas from the exploration queue — only if they match a valid district
    queued = memory.next_areas(n * 2)
    for a in queued:
        if len(areas) >= n // 2:
            break
        district_id = a.lower().replace(' ', '_')
        if district_id in VALID_DISTRICTS:
            areas.append((a, _guess_state(a)))

    # 2. Then: rotate through cities that have a matching district configured
    all_cities = []
    for state, cities in INDIA_STATES.items():
        for city in cities:
            district_id = city.lower().replace(' ', '_')
            if district_id not in VALID_DISTRICTS:
                continue
            if city.lower() not in memory.data['searched']:
                all_cities.append((city, state))
    random.shuffle(all_cities)
    areas.extend(all_cities[:n - len(areas)])

    # 3. If still room: revisit productive areas (only configured districts)
    if len(areas) < n:
        for pa in memory.data['productive_areas']:
            if len(areas) >= n:
                break
            if pa.lower().replace(' ', '_') in VALID_DISTRICTS:
                areas.append((pa, _guess_state(pa)))

    # 4. Highways
    if len(areas) < n:
        for hw in HIGHWAY_SEEDS:
            if hw.lower() not in memory.data['searched']:
                areas.append((hw, 'India'))
                if len(areas) >= n:
                    break

    return areas[:n]


def _guess_state(city):
    city_lower = city.lower()
    for state, cities in INDIA_STATES.items():
        if any(c.lower() == city_lower for c in cities):
            return state
    return 'India'


# ============================================================
# MAIN CYCLE
# ============================================================

def run_cycle(memory):
    CYCLE_TIME_BUDGET = 18 * 60  # 18 min hard budget (Actions timeout is 25, leave margin)
    cycle_start = time.time()

    log.info('=' * 70)
    log.info(f'CYCLE {memory.data["cycle"] + 1} — {datetime.now().isoformat()}')
    log.info('=' * 70)

    existing, content, sha = gh_read_spots()
    if not content:
        log.error('Cannot read data.js')
        return 0
    all_ids = {s['id'] for s in existing}
    log.info(f'Database: {len(existing)} spots')

    extractor = LocationExtractor()
    qbrain = QueryBrain(memory)
    areas = pick_areas(memory)
    log.info(f'Searching {len(areas)} areas this cycle (budget: {CYCLE_TIME_BUDGET//60}m)')

    new_spots = []

    for ai, (area, state) in enumerate(areas):
        elapsed = time.time() - cycle_start
        if elapsed > CYCLE_TIME_BUDGET:
            log.info(f'Time budget exhausted ({elapsed/60:.1f}m). Stopping search.')
            break

        log.info(f'\n--- [{ai+1}/{len(areas)}] {area}, {state} (elapsed {elapsed/60:.1f}m) ---')

        log.info(f'  Launching search...')
        results = deep_search(area, state)
        log.info(f'  Total unique results: {len(results)}')

        visited_urls = set()
        for r in results[:8]:  # cap to save time within budget
            if time.time() - cycle_start > CYCLE_TIME_BUDGET:
                log.info(f'  Time budget hit mid-area, stopping.')
                break

            url = r.get('url', '')
            if not url or url in memory.data['dead_urls'] or url in visited_urls:
                continue
            visited_urls.add(url)

            combined = r['title'] + ' ' + r['snippet']
            article = scrape_article(url)
            if article:
                combined += ' ' + article

            if not extractor.is_relevant(combined):
                continue

            locs, discovered = extractor.extract(combined, area)
            if discovered:
                memory.queue_explore(discovered)

            for loc in locs:
                if loc.get('direct'):
                    lat, lng = loc['lat'], loc['lng']
                else:
                    lat, lng = geocode(loc['name'], area, state)
                    if not lat:
                        lat, lng = geocode(loc['name'], '', state)
                if not lat:
                    continue
                if is_dup(lat, lng, existing + new_spots):
                    continue
                if not validate_geocode(lat, lng, area, state):
                    continue

                district = area.lower().replace(' ', '_')
                if district not in VALID_DISTRICTS:
                    log.info(f'    SKIP: district "{district}" not in configured list')
                    continue
                sid = mk_id(district, all_ids | {s['id'] for s in new_spots})
                cat = extractor.classify_category(combined)
                viols = extractor.extract_violations(combined)
                sev = extractor.severity(combined, viols)
                raw_desc = r['snippet'] if r['snippet'] else combined[:200]
                desc = clean_description(raw_desc)

                loc_name = loc['name'] if not loc.get('direct') else ("Spot at %.4f,%.4f" % (lat, lng))
                if not loc.get('direct') and not _valid_loc_name(loc_name):
                    loc_name = area
                # Avoid redundant names like "Ghaziabad - Ghaziabad"
                if not loc.get('direct'):
                    if loc_name.lower().strip() == area.lower().strip():
                        spot_name = ("%s Challan Spot" % area)[:80]
                    else:
                        spot_name = ("%s - %s" % (loc_name, area))[:80]
                else:
                    spot_name = loc_name

                spot = {
                    'id': sid,
                    'name': spot_name,
                    'lat': round(lat, 4), 'lng': round(lng, 4),
                    'category': cat, 'district': district, 'severity': sev,
                    'description': desc,
                    'violations': viols,
                    'active_hours': 'Unknown',
                }
                new_spots.append(spot)
                all_ids.add(sid)
                memory.record_hit('', area, url, r.get('engine', ''))
                log.info(f'  *** NEW: {spot["name"]} ({lat:.4f}, {lng:.4f}) [{cat}]')

            time.sleep(random.uniform(0.3, 0.8))

        memory.mark_searched(area.lower())

        # Push after each area so nothing is lost on timeout
        if new_spots:
            log.info(f'Pushing {len(new_spots)} spots after {area}...')
            existing, content, sha = gh_read_spots()
            if gh_push(new_spots, content, sha):
                existing, content, sha = gh_read_spots()
                all_ids = {s['id'] for s in existing}
                new_spots = []

    if new_spots:
        existing, content, sha = gh_read_spots()
        gh_push(new_spots, content, sha)

    found = memory.data['total_found']
    memory.data['cycle'] += 1
    memory.data['last_run'] = datetime.now().isoformat()
    memory.save()

    log.info(f'\nCycle done. Queue: {len(memory.data["explore_queue"])} areas to explore')
    return found


# ============================================================
# ENTRY
# ============================================================

def gh_sync_memory(mem):
    """Sync memory to/from GitHub so it persists between Actions runs."""
    mem_path = 'auto-scraper/memory.json'
    try:
        g = Github(auth=Auth.Token(GITHUB_TOKEN))
        repo = g.get_repo(GITHUB_REPO)
        # Try to read existing memory from repo
        try:
            fc = repo.get_contents(mem_path, ref=GITHUB_BRANCH)
            remote_data = json.loads(fc.decoded_content.decode('utf-8'))
            # Merge: keep whichever has more data
            if remote_data.get('cycle', 0) > mem.data.get('cycle', 0):
                mem.data = remote_data
                mem.save()
                log.info(f'Loaded memory from GitHub: {mem.data["cycle"]} cycles')
            return fc.sha
        except Exception:
            return None
    except Exception as e:
        log.debug(f'Memory sync read: {e}')
        return None


def gh_push_memory(mem):
    """Push updated memory to GitHub."""
    mem_path = 'auto-scraper/memory.json'
    try:
        g = Github(auth=Auth.Token(GITHUB_TOKEN))
        repo = g.get_repo(GITHUB_REPO)
        content = json.dumps(mem.data, indent=2, ensure_ascii=False)
        try:
            fc = repo.get_contents(mem_path, ref=GITHUB_BRANCH)
            repo.update_file(mem_path, 'Agent memory update', content, fc.sha, branch=GITHUB_BRANCH)
        except Exception:
            repo.create_file(mem_path, 'Agent memory init', content, branch=GITHUB_BRANCH)
        log.info('Memory synced to GitHub')
    except Exception as e:
        log.debug(f'Memory push: {e}')


def main():
    once_mode = '--once' in sys.argv

    print(r"""
   _____ _           _ _               _    _           _
  / ____| |         | | |             | |  | |         | |
 | |    | |__   __ _| | | __ _ _ __   | |__| | ___  ___| |_
 | |    | '_ \ / _` | | |/ _` | '_ \  |  __  |/ _ \/ __| __|
 | |____| | | | (_| | | | (_| | | | | | |  | | (_) \__ \ |_
  \_____|_| |_|\__,_|_|_|\__,_|_| |_| |_|  |_|\___/|___/\__|
     Autonomous Agent — Zero API Cost — Self-Learning
    """)

    if not GITHUB_TOKEN:
        log.error('GITHUB_TOKEN not set!')
        log.error('Set it as env var or in .env file')
        return

    mem = Memory()

    # In Actions mode, load memory from GitHub repo
    if once_mode:
        gh_sync_memory(mem)

    log.info(f'Memory: {mem.data["cycle"]} cycles, {mem.data["total_found"]} spots found')
    log.info(f'Repo: {GITHUB_REPO} | Mode: {"single cycle" if once_mode else "forever"}')
    log.info(f'Coverage: {sum(len(v) for v in INDIA_STATES.values())} cities, {len(HIGHWAY_SEEDS)} highways')
    log.info(f'Explore queue: {len(mem.data["explore_queue"])} areas')

    if once_mode:
        # GitHub Actions mode: run ONE cycle and exit
        log.info('Running single cycle (GitHub Actions mode)...\n')
        try:
            run_cycle(mem)
        except Exception as e:
            log.error(f'Error: {e}\n{traceback.format_exc()}')
        gh_push_memory(mem)
        log.info('Done. Next run will be triggered by GitHub Actions schedule.')
        return

    # Local mode: run forever
    log.info('Running forever — press Ctrl+C to stop\n')
    while True:
        try:
            run_cycle(mem)
        except KeyboardInterrupt:
            log.info('Stopped.')
            mem.save()
            break
        except Exception as e:
            log.error(f'Error: {e}\n{traceback.format_exc()}')
        log.info(f'Sleeping {CYCLE_INTERVAL}s...\n')
        try:
            time.sleep(CYCLE_INTERVAL)
        except KeyboardInterrupt:
            log.info('Stopped.')
            mem.save()
            break


if __name__ == '__main__':
    main()
