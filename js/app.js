// ============================================================
// Challan Alert - Main Application Logic
// ============================================================

(function() {
  'use strict';

  function esc(s) { return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // ---- STATE ----
  const state = {
    map: null,
    markers: [],
    markerCluster: null,
    userMarker: null,
    userPulse: null,
    userPosition: null,
    watchId: null,
    gpsActive: false,
    speed: 0,
    heading: null,
    activeCategories: new Set(Object.keys(CHALLAN_CATEGORIES).map(k => CHALLAN_CATEGORIES[k].id)),
    activeDistricts: new Set(Object.keys(DISTRICTS).map(k => DISTRICTS[k].id)),
    activeSources: new Set(['manual', 'ai']),
    settings: {
      alertDistance: 500,
      soundEnabled: true,
      vibrationEnabled: true,
      autoCenter: false,
      verifiedOnly: false,
      satelliteView: false
    },
    alertedSpots: new Set(),
    currentAlert: null,
    reportMode: false,
    reportLatLng: null,
    filteredSpots: [],
    tileLayer: null,
    satelliteTileLayer: null,
    audioContext: null,
    heatLayer: null,
    routeLine: null,
    activeSeverity: 'all',
    favorites: new Set(JSON.parse(localStorage.getItem('favoriteSpots') || '[]')),
    showFavoritesOnly: false,
    hideStaleSpots: false
  };

  function isAiSpot(spot) {
    return spot.source && spot.source.indexOf('AI Agent') !== -1;
  }

  // ---- HINDI TRANSLATIONS ----
  var LANG = {
    en: {
      districts: 'Districts', categories: 'Categories', severity: 'Severity',
      source: 'Source', routeChecker: 'Route Checker', recentlyAdded: 'Recently Added',
      spotCount: 'Showing', spots: 'spots', of: 'of',
      totalSpots: 'Total Spots', highRisk: 'High Risk',
      manual: 'Manual', aiAgent: 'AI Agent', all: 'All', highOnly: 'High Only', medium: 'Medium', low: 'Low',
      checkRoute: 'Check Route', from: 'From', to: 'To',
      findSpots: 'Find challan spots along your route',
      searchPlaceholder: 'Search spots...',
      gpsOff: 'GPS Off', gpsOn: 'GPS Active',
      challanZone: 'Challan Zone Ahead!',
      driveMode: 'Driving Alert Mode',
      nearestSpot: 'Nearest Challan Zone',
      voicePrefix: '', voiceSuffix: ' ahead',
      disclaimer: 'Spot locations are approximate and based on news reports, official sources, and community contributions. Always follow traffic rules.',
      export: 'Export', install: 'Install App', nearby: 'Nearby Spots'
    },
    hi: {
      districts: 'जिले', categories: 'श्रेणियाँ', severity: 'गंभीरता',
      source: 'स्रोत', routeChecker: 'रूट चेकर', recentlyAdded: 'हाल ही में जोड़े गए',
      spotCount: 'दिखा रहे हैं', spots: 'स्पॉट', of: 'में से',
      totalSpots: 'कुल स्पॉट', highRisk: 'उच्च जोखिम',
      manual: 'मैनुअल', aiAgent: 'AI एजेंट', all: 'सभी', highOnly: 'केवल उच्च', medium: 'मध्यम', low: 'कम',
      checkRoute: 'रूट चेक करें', from: 'कहाँ से', to: 'कहाँ तक',
      findSpots: 'अपने रूट पर चालान स्पॉट खोजें',
      searchPlaceholder: 'स्पॉट खोजें...',
      gpsOff: 'GPS बंद', gpsOn: 'GPS चालू',
      challanZone: 'चालान ज़ोन आगे!',
      driveMode: 'ड्राइविंग अलर्ट मोड',
      nearestSpot: 'निकटतम चालान ज़ोन',
      voicePrefix: 'आगे ', voiceSuffix: ' है',
      disclaimer: 'स्पॉट स्थान अनुमानित हैं। कृपया हमेशा ट्रैफिक नियमों का पालन करें।',
      export: 'डाउनलोड', install: 'ऐप इंस्टॉल', nearby: 'आस-पास के स्पॉट'
    }
  };
  var currentLang = localStorage.getItem('lang') || 'en';

  // ---- TILE LAYERS ----
  const TILES = {
    street: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    dark: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
  };

  // ---- INIT ----
  function setLoadProgress(pct, text) {
    var bar = document.getElementById('loadingBar');
    var lt = document.getElementById('loadingText');
    if (bar) bar.style.width = pct + '%';
    if (lt && text) lt.textContent = text;
  }

  function init() {
    setLoadProgress(10, 'Initializing map...');
    initMap();
    setLoadProgress(25, 'Loading ' + CHALLAN_SPOTS.length + ' spots...');
    initMarkers();
    setLoadProgress(50, 'Building sidebar...');
    initSidebar();
    setLoadProgress(60, 'Setting up controls...');
    initControls();
    initSearch();
    setLoadProgress(75, 'Loading settings...');
    initSettings();
    initReport();
    initDriveMode();
    setLoadProgress(90, 'Starting GPS...');
    initGPS();
    initRouteChecker();
    updateSpotList();
    setLoadProgress(100, 'Loaded ' + CHALLAN_SPOTS.length + ' spots across ' + Object.keys(DISTRICTS).length + ' districts');

    var lt = document.getElementById('loadingText');
    if (lt) lt.textContent = 'Loaded ' + CHALLAN_SPOTS.length + ' challan spots across ' + Object.keys(DISTRICTS).length + ' districts';
    setTimeout(() => {
      document.getElementById('loadingScreen').classList.add('hidden');
      // Handle URL parameters (for Android app shortcuts)
      var params = new URLSearchParams(window.location.search);
      if (params.get('mode') === 'drive') {
        setTimeout(function() { document.getElementById('btnDriveMode').click(); }, 500);
      } else if (params.get('mode') === 'report') {
        setTimeout(function() { document.getElementById('btnReport').click(); }, 500);
      }
      // Links from the city pages: ?lat=..&lng=..&z=..
      var pLat = parseFloat(params.get('lat')), pLng = parseFloat(params.get('lng'));
      if (isFinite(pLat) && isFinite(pLng) && state.map) {
        var pZoom = parseInt(params.get('z'), 10);
        state.map.setView([pLat, pLng], isFinite(pZoom) ? Math.min(Math.max(pZoom, 5), 19) : 17);
      }
    }, 1200);
  }

  // ---- MAP INITIALIZATION ----
  function initMap() {
    var savedView = JSON.parse(localStorage.getItem('lastMapView') || 'null');
    state.map = L.map('map', {
      center: savedView ? [savedView.lat, savedView.lng] : [25.3176, 83.0056],
      zoom: savedView ? savedView.zoom : 13,
      zoomControl: false,
      attributionControl: true
    });

    state.tileLayer = L.tileLayer(TILES.street, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(state.map);

    state.satelliteTileLayer = L.tileLayer(TILES.satellite, {
      attribution: '&copy; Esri',
      maxZoom: 19
    });

    state.darkTileLayer = L.tileLayer(TILES.dark, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      className: 'dark-tiles'
    });

    state.markerCluster = L.markerClusterGroup({
      maxClusterRadius: 50,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      iconCreateFunction: function(cluster) {
        var count = cluster.getChildCount();
        var size = count < 10 ? 'small' : count < 30 ? 'medium' : 'large';
        return L.divIcon({
          html: '<div>' + count + '</div>',
          className: 'marker-cluster marker-cluster-' + size,
          iconSize: L.point(40, 40)
        });
      }
    });

    state.map.addLayer(state.markerCluster);

    // Scale bar
    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(state.map);

    // Save map position
    state.map.on('moveend', function() {
      var c = state.map.getCenter();
      localStorage.setItem('lastMapView', JSON.stringify({ lat: c.lat, lng: c.lng, zoom: state.map.getZoom() }));
    });

    state.map.on('click', function(e) {
      if (state.reportMode) {
        state.reportLatLng = e.latlng;
      }
    });

    // Double-click to quick report
    state.map.on('dblclick', function(e) {
      L.DomEvent.stopPropagation(e);
      state.reportLatLng = e.latlng;
      var reportPanel = document.getElementById('reportPanel');
      if (reportPanel) {
        reportPanel.classList.add('open');
        var coordsEl = document.getElementById('reportCoords');
        if (coordsEl) coordsEl.textContent = e.latlng.lat.toFixed(6) + ', ' + e.latlng.lng.toFixed(6);
      }
    });

    // Right-click to see spots in area
    state.map.on('contextmenu', function(e) {
      var nearSpots = [];
      CHALLAN_SPOTS.forEach(function(s) {
        var d = getDistance(e.latlng.lat, e.latlng.lng, s.lat, s.lng);
        if (d <= 3000) nearSpots.push({ spot: s, distance: d });
      });
      nearSpots.sort(function(a, b) { return a.distance - b.distance; });
      var html = '<div style="max-width:280px"><strong style="color:var(--accent)">' + nearSpots.length + ' spots within 3km</strong>';
      if (nearSpots.length > 0) {
        html += '<div style="margin-top:6px;max-height:200px;overflow-y:auto;font-size:12px">';
        nearSpots.forEach(function(n) {
          var cat = getCategoryById(n.spot.category);
          html += '<div style="padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.05)">' +
            '<span style="color:' + (cat ? cat.color : '#888') + '"><i class="fa-solid ' + (cat ? cat.icon : '') + '"></i></span> ' +
            esc(n.spot.name) + ' <span style="color:var(--text-muted)">(' + formatDistance(n.distance) + ')</span></div>';
        });
        html += '</div>';
      }
      html += '</div>';
      L.popup().setLatLng(e.latlng).setContent(html).openOn(state.map);
    });
  }

  // ---- MARKERS ----
  function initMarkers() {
    CHALLAN_SPOTS.forEach(function(spot) {
      var cat = getCategoryById(spot.category);
      if (!cat) return;

      var pulseRing = spot.severity === 'high'
        ? '<div class="marker-pulse" style="position:absolute;width:40px;height:40px;border-radius:50%;border:2px solid ' + cat.color + ';animation:markerPulse 2s ease-out infinite;top:-5px;left:-5px"></div>'
        : '';
      var aiDot = isAiSpot(spot)
        ? '<div style="position:absolute;top:-2px;right:-2px;width:8px;height:8px;background:#4285f4;border-radius:50%;border:1px solid #1a1f2e"></div>'
        : '';
      var freshness = getSpotFreshness(spot);
      var markerOpacity = freshness.score >= 40 ? 1.0 : (freshness.score >= 15 ? 0.6 : 0.35);
      var staleFilter = freshness.score < 15 ? 'grayscale(80%)' : (freshness.score < 40 ? 'grayscale(30%)' : 'none');
      var icon = L.divIcon({
        className: 'custom-marker-wrapper',
        html: '<div style="position:relative;opacity:' + markerOpacity + ';filter:' + staleFilter + '">' + pulseRing +
              '<div class="custom-marker" style="width:30px;height:30px;background:' + cat.color + '">' +
              '<i class="fa-solid ' + cat.icon + '" style="font-size:12px;color:white"></i></div>' + aiDot + '</div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -15]
      });

      var marker = L.marker([spot.lat, spot.lng], { icon: icon });
      marker.spotData = spot;
      marker.bindTooltip(spot.name + ' (' + spot.severity + ')', {
        direction: 'top', offset: [0, -20], className: 'spot-tooltip'
      });
      marker.bindPopup(createPopupContent(spot), { maxWidth: 300, className: '' });
      marker.on('popupopen', function() { trackRecentView(spot); });

      state.markers.push(marker);
    });

    filterAndShowMarkers();
  }

  function createPopupContent(spot) {
    var cat = getCategoryById(spot.category);
    var dist = getDistrictById(spot.district);
    var severityClass = 'badge-' + spot.severity;

    var violationTags = '';
    if (spot.violations) {
      spot.violations.forEach(function(v) {
        violationTags += '<span class="popup-tag">' + v + '</span>';
      });
    }

    var distanceText = '';
    if (state.userPosition) {
      var d = getDistance(state.userPosition.lat, state.userPosition.lng, spot.lat, spot.lng);
      distanceText = '<div class="popup-info-row"><i class="fa-solid fa-route"></i> ' + formatDistance(d) + ' from you</div>';
    }

    var googleMapsNavUrl = 'https://www.google.com/maps/dir/?api=1&destination=' + spot.lat + ',' + spot.lng;
    var googleMapsViewUrl = 'https://www.google.com/maps?q=' + spot.lat + ',' + spot.lng;

    var isFav = state.favorites.has(spot.id);
    return '<div class="popup-inner">' +
      '<div class="popup-header">' +
        '<div class="popup-icon" style="background:' + cat.color + '"><i class="fa-solid ' + cat.icon + '"></i></div>' +
        '<div style="flex:1">' +
          '<div class="popup-title">' + esc(spot.name) + '</div>' +
          '<div class="popup-category">' + cat.label + '</div>' +
        '</div>' +
        '<button onclick="window.challanApp.toggleFavorite(\'' + spot.id + '\')" style="background:none;border:none;cursor:pointer;font-size:18px;color:' + (isFav ? '#f9a825' : 'var(--text-muted)') + '" title="' + (isFav ? 'Remove from favorites' : 'Add to favorites') + '"><i class="fa-' + (isFav ? 'solid' : 'regular') + ' fa-star"></i></button>' +
      '</div>' +
      '<div class="popup-desc">' + esc(spot.description) + '</div>' +
      '<div class="popup-tags">' + violationTags + '</div>' +
      '<div class="popup-info-row"><i class="fa-solid fa-clock"></i> ' + spot.activeHours + '</div>' +
      '<div class="popup-info-row"><i class="fa-solid fa-map-pin"></i> ' + (dist ? dist.label : spot.district) + '</div>' +
      '<div class="popup-info-row"><i class="fa-solid fa-database"></i> ' + spot.source + '</div>' +
      (spot.areaContext ? '<div class="popup-info-row"><i class="fa-solid fa-map-location-dot" style="color:#00bcd4"></i> Near: ' + spot.areaContext + '</div>' : '') +
      '<div class="popup-info-row"><i class="fa-solid fa-location-dot" style="color:#4285f4"></i> <span style="font-size:10px;color:#8892a4;cursor:pointer" onclick="window.challanApp.copyCoords(' + spot.lat + ',' + spot.lng + ')">' + spot.lat.toFixed(6) + ', ' + spot.lng.toFixed(6) + ' <i class="fa-regular fa-copy"></i></span></div>' +
      '<div class="popup-info-row">' +
        '<span class="spot-card-badge ' + severityClass + '">' + spot.severity + ' risk</span>' +
        (isAiSpot(spot)
          ? '<span style="color:#4285f4;font-size:11px;background:rgba(66,133,244,0.12);padding:2px 8px;border-radius:10px"><i class="fa-solid fa-robot"></i> AI Found</span>'
          : '<span style="color:#4caf50;font-size:11px;background:rgba(76,175,80,0.12);padding:2px 8px;border-radius:10px"><i class="fa-solid fa-user"></i> Manual</span>') +
        ' ' +
        (spot.verified ? '<span style="color:#4caf50;font-size:11px"><i class="fa-solid fa-circle-check"></i> Verified</span>' : '<span style="color:#f9a825;font-size:11px"><i class="fa-solid fa-circle-question"></i> Unverified</span>') +
      '</div>' +
      (function() {
        var f = getSpotFreshness(spot);
        return '<div style="display:flex;align-items:center;gap:6px;margin:4px 0;font-size:11px">' +
          '<div style="flex:1;height:4px;background:var(--bg);border-radius:2px;overflow:hidden"><div style="height:100%;width:' + f.score + '%;background:' + f.color + ';border-radius:2px"></div></div>' +
          '<span style="color:' + f.color + ';font-weight:600;white-space:nowrap">' + f.label + '</span>' +
          (f.monthsOld > 0 ? '<span style="color:var(--text-muted);font-size:10px">(' + f.monthsOld + 'mo ago)</span>' : '') +
          (f.inactiveCount > 0 ? '<span style="color:#f44336;font-size:10px"><i class="fa-solid fa-flag"></i> ' + f.inactiveCount + '</span>' : '') +
        '</div>';
      })() +
      '<div style="display:flex;gap:4px;margin:2px 0">' +
        '<button onclick="window.challanApp.reportInactive(\'' + spot.id + '\')" style="flex:1;background:rgba(244,67,54,0.08);border:1px solid rgba(244,67,54,0.2);border-radius:6px;padding:3px 6px;color:#f44336;cursor:pointer;font-size:10px"><i class="fa-solid fa-flag"></i> Not Here Anymore</button>' +
        '<button onclick="window.challanApp.confirmActive(\'' + spot.id + '\')" style="flex:1;background:rgba(76,175,80,0.08);border:1px solid rgba(76,175,80,0.2);border-radius:6px;padding:3px 6px;color:#4caf50;cursor:pointer;font-size:10px"><i class="fa-solid fa-check"></i> Still Active</button>' +
      '</div>' +
      distanceText +
      '<div style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:12px">' +
        '<span style="color:var(--text-secondary)">Helpful?</span>' +
        '<button onclick="window.challanApp.upvoteSpot(\'' + spot.id + '\')" style="background:rgba(76,175,80,0.1);border:1px solid rgba(76,175,80,0.3);border-radius:12px;padding:2px 10px;color:#4caf50;cursor:pointer;font-size:12px"><i class="fa-solid fa-thumbs-up"></i> <span id="votes-' + spot.id + '">' + (JSON.parse(localStorage.getItem('spotVotes') || '{}')[spot.id] || 0) + '</span></button>' +
        '<button onclick="window.challanApp.downvoteSpot(\'' + spot.id + '\')" style="background:rgba(244,67,54,0.1);border:1px solid rgba(244,67,54,0.3);border-radius:12px;padding:2px 10px;color:#f44336;cursor:pointer;font-size:12px"><i class="fa-solid fa-thumbs-down"></i></button>' +
      '</div>' +
      '<div class="popup-actions">' +
        '<a class="popup-btn primary" href="' + googleMapsNavUrl + '" target="_blank" rel="noopener"><i class="fa-solid fa-diamond-turn-right"></i> Navigate</a>' +
        '<a class="popup-btn" href="' + googleMapsViewUrl + '" target="_blank" rel="noopener" style="color:#4285f4;border-color:#4285f4"><i class="fa-brands fa-google"></i> Maps</a>' +
        '<button class="popup-btn" onclick="window.challanApp.shareSpot(\'' + spot.id + '\')"><i class="fa-solid fa-share-nodes"></i> Share</button>' +
        '<button class="popup-btn" onclick="window.challanApp.shareWhatsApp(\'' + spot.id + '\')" style="background:rgba(37,211,102,0.15);color:#25d366;min-width:auto;padding:6px 10px"><i class="fa-brands fa-whatsapp"></i></button>' +
        '<button class="popup-btn" onclick="window.challanApp.shareTelegram(\'' + spot.id + '\')" style="background:rgba(0,136,204,0.15);color:#0088cc;min-width:auto;padding:6px 10px"><i class="fa-brands fa-telegram"></i></button>' +
      '</div>' +
      // Comments section
      '<div style="border-top:1px solid var(--border);margin-top:8px;padding-top:8px">' +
        '<div style="font-size:11px;font-weight:600;color:var(--text-muted);margin-bottom:4px"><i class="fa-solid fa-comments"></i> Comments</div>' +
        '<div id="comments-' + spot.id + '" style="max-height:80px;overflow-y:auto;font-size:11px">' + getCommentsHtml(spot.id) + '</div>' +
        '<div style="display:flex;gap:4px;margin-top:4px">' +
          '<input type="text" id="commentInput-' + spot.id + '" placeholder="Add a comment..." style="flex:1;background:var(--bg);border:1px solid var(--border);border-radius:6px;padding:4px 8px;color:var(--text);font-size:11px;outline:none" onkeypress="if(event.key===\'Enter\')window.challanApp.addComment(\'' + spot.id + '\')">' +
          '<button onclick="window.challanApp.addComment(\'' + spot.id + '\')" style="background:var(--accent);color:white;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:11px"><i class="fa-solid fa-paper-plane"></i></button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function getCommentsHtml(spotId) {
    var comments = JSON.parse(localStorage.getItem('spotComments') || '{}');
    var list = comments[spotId] || [];
    if (list.length === 0) return '<div style="color:var(--text-muted);font-style:italic">No comments yet</div>';
    var html = '';
    list.forEach(function(c) {
      html += '<div style="padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.03)">' +
        '<span style="color:var(--text)">' + c.text.replace(/</g, '&lt;') + '</span> ' +
        '<span style="color:var(--text-muted);font-size:9px">' + c.time + '</span></div>';
    });
    return html;
  }

  function filterAndShowMarkers() {
    state.markerCluster.clearLayers();
    state.filteredSpots = [];

    state.markers.forEach(function(marker) {
      var spot = marker.spotData;
      var categoryMatch = state.activeCategories.has(spot.category);
      var districtMatch = state.activeDistricts.has(spot.district);
      var verifiedMatch = !state.settings.verifiedOnly || spot.verified;
      var spotSource = isAiSpot(spot) ? 'ai' : 'manual';
      var sourceMatch = state.activeSources.has(spotSource);
      var severityMatch = state.activeSeverity === 'all' || spot.severity === state.activeSeverity;
      var favMatch = !state.showFavoritesOnly || state.favorites.has(spot.id);
      var staleMatch = !state.hideStaleSpots || getSpotFreshness(spot).score >= 15;

      if (categoryMatch && districtMatch && verifiedMatch && sourceMatch && severityMatch && favMatch && staleMatch) {
        state.markerCluster.addLayer(marker);
        state.filteredSpots.push(spot);
      }
    });

    updateSpotList();
  }

  // ---- SIDEBAR ----
  function initSidebar() {
    // ---- COLLAPSIBLE SECTIONS ----
    document.querySelectorAll('.sidebar-section h3').forEach(function(h3) {
      h3.addEventListener('click', function() {
        this.parentElement.classList.toggle('collapsed');
      });
    });

    // ---- DISTRICT DROPDOWN ----
    var ddBtn = document.getElementById('districtDropdownBtn');
    var ddPanel = document.getElementById('districtDropdownPanel');
    var ddList = document.getElementById('districtDropdownList');
    var ddSearch = document.getElementById('districtSearchInput');
    var ddLabel = document.getElementById('districtBtnLabel');
    var ddTags = document.getElementById('districtSelectedTags');

    var districtData = [];
    Object.keys(DISTRICTS).forEach(function(key) {
      var d = DISTRICTS[key];
      var count = CHALLAN_SPOTS.filter(function(s) { return s.district === d.id; }).length;
      districtData.push({ id: d.id, label: d.label, count: count });
    });
    districtData.sort(function(a, b) { return b.count - a.count; });

    function renderDistrictList(filter) {
      var html = '';
      districtData.forEach(function(d) {
        if (filter && !d.label.toLowerCase().includes(filter.toLowerCase())) return;
        var sel = state.activeDistricts.has(d.id) ? ' selected' : '';
        html += '<div class="district-dropdown-item' + sel + '" data-id="' + d.id + '">' +
          '<div class="dd-check"><i class="fa-solid fa-check"></i></div>' +
          '<span>' + d.label + '</span>' +
          '<span class="dd-count">' + d.count + '</span></div>';
      });
      ddList.innerHTML = html;
      ddList.querySelectorAll('.district-dropdown-item').forEach(function(item) {
        item.addEventListener('click', function() {
          var id = this.dataset.id;
          this.classList.toggle('selected');
          if (this.classList.contains('selected')) {
            state.activeDistricts.add(id);
          } else {
            state.activeDistricts.delete(id);
          }
          updateDistrictLabel();
          filterAndShowMarkers();
        });
      });
    }

    function updateDistrictLabel() {
      var total = Object.keys(DISTRICTS).length;
      var active = state.activeDistricts.size;
      if (active === total || active === 0) {
        ddLabel.innerHTML = '<i class="fa-solid fa-map-location-dot" style="margin-right:6px;opacity:0.5"></i>All ' + total + ' districts';
      } else if (active <= 3) {
        var names = [];
        state.activeDistricts.forEach(function(id) {
          var d = districtData.find(function(x) { return x.id === id; });
          if (d) names.push(d.label);
        });
        ddLabel.innerHTML = '<i class="fa-solid fa-map-location-dot" style="margin-right:6px;opacity:0.5"></i>' + names.join(', ');
      } else {
        ddLabel.innerHTML = '<i class="fa-solid fa-map-location-dot" style="margin-right:6px;opacity:0.5"></i>' + active + ' of ' + total + ' districts';
      }

      // Render selected tags (only when < all selected)
      if (active < total && active > 0 && active <= 8) {
        var tagsHtml = '';
        state.activeDistricts.forEach(function(id) {
          var d = districtData.find(function(x) { return x.id === id; });
          if (d) {
            tagsHtml += '<span class="district-selected-tag">' + d.label +
              ' <span class="tag-remove" onclick="window.challanApp.removeDistrict(\'' + id + '\')">&times;</span></span>';
          }
        });
        ddTags.innerHTML = tagsHtml;
      } else {
        ddTags.innerHTML = '';
      }
    }

    renderDistrictList('');
    updateDistrictLabel();

    ddBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      ddPanel.classList.toggle('open');
      if (ddPanel.classList.contains('open')) ddSearch.focus();
    });

    ddSearch.addEventListener('input', function() {
      renderDistrictList(this.value);
    });

    document.getElementById('distSelectAll').addEventListener('click', function() {
      Object.keys(DISTRICTS).forEach(function(k) { state.activeDistricts.add(DISTRICTS[k].id); });
      renderDistrictList(ddSearch.value);
      updateDistrictLabel();
      filterAndShowMarkers();
    });

    document.getElementById('distSelectNone').addEventListener('click', function() {
      state.activeDistricts.clear();
      renderDistrictList(ddSearch.value);
      updateDistrictLabel();
      filterAndShowMarkers();
    });

    document.addEventListener('click', function(e) {
      if (!e.target.closest('#districtDropdown')) ddPanel.classList.remove('open');
    });

    // District jump dropdown
    var jumpSelect = document.getElementById('districtJump');
    if (jumpSelect) {
      districtData.forEach(function(d) {
        var opt = document.createElement('option');
        opt.value = d.id;
        opt.textContent = d.label + ' (' + d.count + (d.count === 1 ? ' spot' : ' spots') + ')';
        jumpSelect.appendChild(opt);
      });
      jumpSelect.addEventListener('change', function() {
        var distId = this.value;
        if (!distId) return;
        var distSpots = CHALLAN_SPOTS.filter(function(s) { return s.district === distId; });
        if (distSpots.length > 0) {
          var bounds = L.latLngBounds(distSpots.map(function(s) { return [s.lat, s.lng]; }));
          state.map.flyToBounds(bounds, { padding: [60, 60], maxZoom: 14, duration: 0.5 });
        }
        this.value = '';
      });
    }

    var filtersHtml = '';
    Object.keys(CHALLAN_CATEGORIES).forEach(function(key) {
      var c = CHALLAN_CATEGORIES[key];
      var count = CHALLAN_SPOTS.filter(function(s) { return s.category === c.id; }).length;
      filtersHtml += '<div class="category-filter active" data-category="' + c.id + '">' +
        '<div class="category-icon" style="background:' + c.color + '"><i class="fa-solid ' + c.icon + '"></i></div>' +
        '<span class="category-label">' + c.label + '</span>' +
        '<span class="category-count">' + count + '</span>' +
      '</div>';
    });
    document.getElementById('categoryFilters').innerHTML = filtersHtml;

    document.querySelectorAll('.category-filter').forEach(function(filter) {
      filter.addEventListener('click', function() {
        var category = this.dataset.category;
        this.classList.toggle('active');
        if (this.classList.contains('active')) {
          state.activeCategories.add(category);
        } else {
          state.activeCategories.delete(category);
        }
        filterAndShowMarkers();
      });
    });

    // Severity filter
    document.querySelectorAll('.severity-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.severity-btn').forEach(function(b) { b.classList.remove('active'); b.style.fontWeight = '400'; });
        this.classList.add('active');
        this.style.fontWeight = '700';
        state.activeSeverity = this.dataset.sev;
        filterAndShowMarkers();
      });
    });

    // Source filter chips
    document.querySelectorAll('.source-chip').forEach(function(chip) {
      chip.addEventListener('click', function() {
        var source = this.dataset.source;
        if (source === 'favorites') {
          state.showFavoritesOnly = !state.showFavoritesOnly;
          this.classList.toggle('active');
          this.style.opacity = state.showFavoritesOnly ? '1' : '0.4';
          filterAndShowMarkers();
          return;
        }
        if (source === 'hideStale') {
          state.hideStaleSpots = !state.hideStaleSpots;
          this.classList.toggle('active');
          this.style.opacity = state.hideStaleSpots ? '1' : '0.4';
          filterAndShowMarkers();
          return;
        }
        this.classList.toggle('active');
        if (this.classList.contains('active')) {
          state.activeSources.add(source);
          this.style.opacity = '1';
        } else {
          state.activeSources.delete(source);
          this.style.opacity = '0.4';
        }
        filterAndShowMarkers();
      });
    });

    // Source counts + AI stats
    updateSourceStats();
  }

  function updateSourceStats() {
    var manualCount = 0;
    var aiCount = 0;
    CHALLAN_SPOTS.forEach(function(s) {
      if (isAiSpot(s)) aiCount++;
      else manualCount++;
    });
    var mc = document.getElementById('manualCount');
    var ac = document.getElementById('aiCount');
    var fc = document.getElementById('favCount');
    if (mc) mc.textContent = manualCount;
    if (ac) ac.textContent = aiCount;
    if (fc) fc.textContent = state.favorites.size;
    var staleCount = CHALLAN_SPOTS.filter(function(s) { return getSpotFreshness(s).score < 15; }).length;
    var sc = document.getElementById('staleCount');
    if (sc) sc.textContent = staleCount;

    // AI Stats section
    var statsSection = document.getElementById('aiStatsSection');
    if (aiCount > 0 && statsSection) {
      statsSection.style.display = 'block';
      var spotsEl = document.getElementById('aiSpotsCount');
      if (spotsEl) spotsEl.textContent = aiCount;

      // Find most recent AI spot
      var latestAi = null;
      CHALLAN_SPOTS.forEach(function(s) {
        if (isAiSpot(s) && s.lastUpdated) {
          if (!latestAi || s.lastUpdated > latestAi.lastUpdated) latestAi = s;
        }
      });
      var lastRunEl = document.getElementById('aiLastRun');
      if (lastRunEl && latestAi) lastRunEl.textContent = latestAi.lastUpdated;

      var statusEl = document.getElementById('aiLearningStatus');
      if (statusEl) {
        if (aiCount < 10) statusEl.textContent = 'Learning...';
        else if (aiCount < 50) statusEl.textContent = 'Getting smarter';
        else if (aiCount < 200) statusEl.textContent = 'Well trained';
        else statusEl.textContent = 'Expert level';
      }
    }

    // Top challan zones (districts with most high-severity spots)
    var dangerEl = document.getElementById('dangerousAreas');
    if (dangerEl) {
      var distCounts = {};
      CHALLAN_SPOTS.forEach(function(s) {
        if (!distCounts[s.district]) distCounts[s.district] = { total: 0, high: 0 };
        distCounts[s.district].total++;
        if (s.severity === 'high') distCounts[s.district].high++;
      });
      var ranked = Object.keys(distCounts).map(function(d) {
        var dist = getDistrictById(d);
        return { id: d, label: dist ? dist.label : d, total: distCounts[d].total, high: distCounts[d].high, score: distCounts[d].high * 2 + distCounts[d].total };
      });
      ranked.sort(function(a, b) { return b.score - a.score; });
      var dhtml = '';
      ranked.slice(0, 5).forEach(function(r, i) {
        var medal = i === 0 ? '<span style="color:#f44336">1.</span>' : (i === 1 ? '<span style="color:#ff9800">2.</span>' : '<span style="color:var(--text-muted)">' + (i + 1) + '.</span>');
        dhtml += '<div style="padding:3px 0;display:flex;align-items:center;gap:6px;border-bottom:1px solid var(--border)">' +
          medal + ' <span style="flex:1">' + r.label + '</span>' +
          '<span style="color:#f44336;font-size:10px" title="High risk">' + r.high + 'H</span>' +
          '<span style="color:var(--text-muted);font-size:10px">' + r.total + ' total</span></div>';
      });
      dangerEl.innerHTML = dhtml;
    }

    // Recently added spots
    var recentList = document.getElementById('recentSpotsList');
    if (recentList) {
      var sorted = CHALLAN_SPOTS.slice().sort(function(a, b) {
        return (b.lastUpdated || '').localeCompare(a.lastUpdated || '');
      });
      var html = '';
      sorted.slice(0, 5).forEach(function(s) {
        var cat = getCategoryById(s.category);
        html += '<div style="padding:4px 0;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:6px">' +
          '<div style="width:6px;height:6px;border-radius:50%;background:' + (cat ? cat.color : '#888') + '"></div>' +
          '<span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + s.name + '</span>' +
          (isAiSpot(s) ? '<span style="color:#4285f4;font-size:9px"><i class="fa-solid fa-robot"></i></span>' : '') +
          '<span style="font-size:10px;color:var(--text-muted);white-space:nowrap">' + (s.lastUpdated || '') + '</span></div>';
      });
      recentList.innerHTML = html;
    }

    // Quick stats
    var st = document.getElementById('statTotal');
    if (st) st.textContent = CHALLAN_SPOTS.length;
    var sd = document.getElementById('statDistricts');
    if (sd) {
      var distSet = new Set();
      CHALLAN_SPOTS.forEach(function(s) { distSet.add(s.district); });
      sd.textContent = distSet.size;
    }
    var sh = document.getElementById('statHigh');
    if (sh) sh.textContent = CHALLAN_SPOTS.filter(function(s) { return s.severity === 'high'; }).length;

    // Analytics chart - category bars
    var chartEl = document.getElementById('analyticsChart');
    if (chartEl) {
      var catCounts = {};
      var maxCount = 0;
      Object.keys(CHALLAN_CATEGORIES).forEach(function(k) {
        var c = CHALLAN_CATEGORIES[k];
        var count = CHALLAN_SPOTS.filter(function(s) { return s.category === c.id; }).length;
        catCounts[c.id] = { label: c.label, color: c.color, count: count };
        if (count > maxCount) maxCount = count;
      });
      var html = '';
      Object.keys(catCounts).forEach(function(id) {
        var c = catCounts[id];
        var pct = maxCount > 0 ? Math.round(c.count / maxCount * 100) : 0;
        html += '<div style="display:flex;align-items:center;gap:6px">' +
          '<span style="width:90px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text-muted)">' + c.label + '</span>' +
          '<div style="flex:1;height:14px;background:var(--bg);border-radius:4px;overflow:hidden">' +
            '<div style="height:100%;width:' + pct + '%;background:' + c.color + ';border-radius:4px;transition:width 0.5s"></div>' +
          '</div>' +
          '<span style="color:var(--text);font-weight:600;min-width:24px;text-align:right">' + c.count + '</span></div>';
      });
      chartEl.innerHTML = html;
    }

    // Severity distribution bar
    var sevBars = document.getElementById('severityBars');
    if (sevBars) {
      var high = CHALLAN_SPOTS.filter(function(s) { return s.severity === 'high'; }).length;
      var med = CHALLAN_SPOTS.filter(function(s) { return s.severity === 'medium'; }).length;
      var low = CHALLAN_SPOTS.filter(function(s) { return s.severity === 'low'; }).length;
      var total = high + med + low || 1;
      sevBars.innerHTML =
        '<div style="width:' + (high / total * 100) + '%;background:#f44336;display:flex;align-items:center;justify-content:center;color:white;font-size:10px;font-weight:700" title="High: ' + high + '">' + (high > 0 ? high : '') + '</div>' +
        '<div style="width:' + (med / total * 100) + '%;background:#ff9800;display:flex;align-items:center;justify-content:center;color:white;font-size:10px;font-weight:700" title="Medium: ' + med + '">' + (med > 0 ? med : '') + '</div>' +
        '<div style="width:' + (low / total * 100) + '%;background:#4caf50;display:flex;align-items:center;justify-content:center;color:white;font-size:10px;font-weight:700" title="Low: ' + low + '">' + (low > 0 ? low : '') + '</div>';
    }
  }

  function initRouteChecker() {
    var btn = document.getElementById('btnCheckRoute');
    if (!btn) return;
    btn.addEventListener('click', function() {
      var from = document.getElementById('routeFrom').value.trim();
      var to = document.getElementById('routeTo').value.trim();
      var results = document.getElementById('routeResults');
      if (!from || !to) { results.style.display = 'block'; results.innerHTML = '<span style="color:var(--accent)">Enter both locations</span>'; return; }
      results.style.display = 'block';
      results.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Checking route...';
      btn.disabled = true;
      Promise.all([geocodePlace(from), geocodePlace(to)]).then(function(coords) {
        btn.disabled = false;
        if (!coords[0] || !coords[1]) { results.innerHTML = '<span style="color:var(--accent)">Could not find location</span>'; return; }
        var spotsOnRoute = findSpotsAlongRoute(coords[0], coords[1], 5);
        if (state.routeLine) { state.map.removeLayer(state.routeLine); }
        state.routeLine = L.polyline([coords[0], coords[1]], { color: '#ff9800', weight: 3, dashArray: '10,8', opacity: 0.7 }).addTo(state.map);
        state.map.fitBounds(state.routeLine.getBounds(), { padding: [40, 40] });
        if (spotsOnRoute.length === 0) {
          results.innerHTML = '<div style="color:#4caf50"><i class="fa-solid fa-check-circle"></i> No challan spots found along this route!</div>';
        } else {
          var html = '<div style="color:var(--accent);font-weight:600;margin-bottom:4px"><i class="fa-solid fa-triangle-exclamation"></i> ' + spotsOnRoute.length + ' spots along route</div>';
          spotsOnRoute.slice(0, 10).forEach(function(s) {
            var cat = getCategoryById(s.category);
            html += '<div style="padding:4px 0;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:6px">' +
              '<div style="width:6px;height:6px;border-radius:50%;background:' + (cat ? cat.color : '#888') + '"></div>' +
              '<span>' + s.name + '</span>' +
              '<span style="margin-left:auto;font-size:10px;color:var(--text-muted)">' + s.severity + '</span></div>';
          });
          if (spotsOnRoute.length > 10) html += '<div style="color:var(--text-muted);font-size:11px;margin-top:4px">+ ' + (spotsOnRoute.length - 10) + ' more</div>';
          results.innerHTML = html;
        }
      }).catch(function() { btn.disabled = false; results.innerHTML = '<span style="color:var(--accent)">Search failed</span>'; });
    });
  }

  // ---- COORDINATE INPUT ----
  var coordBtn = document.getElementById('btnGoCoords');
  if (coordBtn) {
    coordBtn.addEventListener('click', function() {
      var input = document.getElementById('coordInput').value.trim();
      var coords = parseCoordinates(input);
      if (coords) {
        state.map.flyTo(coords, 16, { duration: 0.5 });
        L.popup().setLatLng(coords).setContent('<div style="padding:4px;color:#333;font-size:12px"><i class="fa-solid fa-crosshairs"></i> ' + coords[0].toFixed(6) + ', ' + coords[1].toFixed(6) + '</div>').openOn(state.map);
      }
    });
    document.getElementById('coordInput').addEventListener('keypress', function(e) {
      if (e.key === 'Enter') coordBtn.click();
    });
  }

  function parseCoordinates(input) {
    // Try lat,lng format
    var match = input.match(/(-?\d+\.?\d*)\s*[,\s]\s*(-?\d+\.?\d*)/);
    if (match) return [parseFloat(match[1]), parseFloat(match[2])];
    // Try Google Maps URL patterns
    var gm = input.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
    if (gm) return [parseFloat(gm[1]), parseFloat(gm[2])];
    var gm2 = input.match(/q=(-?\d+\.?\d*),(-?\d+\.?\d*)/);
    if (gm2) return [parseFloat(gm2[1]), parseFloat(gm2[2])];
    var gm3 = input.match(/place\/.*\/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
    if (gm3) return [parseFloat(gm3[1]), parseFloat(gm3[2])];
    return null;
  }

  // ---- DISTANCE CALCULATOR ----
  var distBtn = document.getElementById('btnCalcDist');
  if (distBtn) {
    distBtn.addEventListener('click', function() {
      var fromVal = document.getElementById('distFrom').value.trim();
      var toVal = document.getElementById('distTo').value.trim();
      var result = document.getElementById('distResult');
      if (!fromVal || !toVal) return;
      result.style.display = '';
      result.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Calculating...';

      var fromCoords = parseCoordinates(fromVal);
      var toCoords = parseCoordinates(toVal);

      var p1 = fromCoords ? Promise.resolve(fromCoords) : geocodePlace(fromVal);
      var p2 = toCoords ? Promise.resolve(toCoords) : geocodePlace(toVal);

      Promise.all([p1, p2]).then(function(pts) {
        var d = getDistance(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);
        result.innerHTML = '<i class="fa-solid fa-ruler"></i> Distance: ' + formatDistance(d);

        if (state._distLine) state.map.removeLayer(state._distLine);
        state._distLine = L.polyline([pts[0], pts[1]], {
          color: '#9c27b0', weight: 2, dashArray: '6,4', opacity: 0.7
        }).addTo(state.map);
        state.map.fitBounds(state._distLine.getBounds(), { padding: [40, 40] });
      }).catch(function() { result.innerHTML = '<span style="color:var(--accent)">Could not find locations</span>'; });
    });
  }

  function geocodePlace(query) {
    return fetch('https://nominatim.openstreetmap.org/search?format=json&q=' + encodeURIComponent(query) + '&countrycodes=in&limit=1')
      .then(function(r) { return r.json(); })
      .then(function(data) {
        if (data.length > 0) return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
        return null;
      });
  }

  function findSpotsAlongRoute(from, to, corridorKm) {
    return CHALLAN_SPOTS.filter(function(spot) {
      var d = pointToLineDistance(spot.lat, spot.lng, from[0], from[1], to[0], to[1]);
      return d <= corridorKm;
    });
  }

  function pointToLineDistance(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
    var nearX = x1 + t * dx;
    var nearY = y1 + t * dy;
    return getDistance(px, py, nearX, nearY) / 1000;
  }

  function updateSpotList() {
    var container = document.getElementById('spotList');
    var spots = state.filteredSpots.slice();

    if (state.userPosition) {
      spots.forEach(function(s) {
        s._distance = getDistance(state.userPosition.lat, state.userPosition.lng, s.lat, s.lng);
      });
      spots.sort(function(a, b) { return a._distance - b._distance; });
    }

    document.getElementById('spotCountInfo').querySelector('span').innerHTML = 'Showing <strong>' + spots.length + '</strong> of ' + CHALLAN_SPOTS.length + ' spots';

    var RENDER_LIMIT = 50;
    var visibleSpots = spots.slice(0, RENDER_LIMIT);
    var html = '';
    visibleSpots.forEach(function(spot) {
      var cat = getCategoryById(spot.category);
      var severityClass = 'badge-' + spot.severity;
      var distText = spot._distance ? formatDistance(spot._distance) : '';

      var isFav = state.favorites.has(spot.id);
      html += '<div class="spot-card" data-id="' + spot.id + '">' +
        '<div class="spot-card-header">' +
          '<div class="spot-card-icon" style="background:' + cat.color + '"><i class="fa-solid ' + cat.icon + '"></i></div>' +
          '<div style="flex:1">' +
            '<div class="spot-card-title">' + esc(spot.name) + (isFav ? ' <i class="fa-solid fa-star" style="color:#f9a825;font-size:10px"></i>' : '') + '</div>' +
            '<div class="spot-card-meta">' +
              '<span class="spot-card-badge ' + severityClass + '">' + spot.severity + '</span>' +
              (isAiSpot(spot) ? '<span style="color:#4285f4;font-size:9px"><i class="fa-solid fa-robot"></i></span>' : '') +
              '<span class="spot-card-district">' + spot.district + '</span>' +
              (distText ? '<span class="spot-card-distance"><i class="fa-solid fa-location-arrow"></i> ' + distText + '</span>' : '') +
              (spot.activeHours ? '<span style="color:var(--text-muted);font-size:9px"><i class="fa-solid fa-clock"></i> ' + spot.activeHours.split(' ')[0] + '</span>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    });

    // Load more button
    if (spots.length > RENDER_LIMIT) {
      html += '<button id="btnLoadMore" style="width:100%;padding:10px;background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--accent);font-size:12px;font-weight:600;cursor:pointer;margin-top:4px"><i class="fa-solid fa-angle-down"></i> Load ' + Math.min(spots.length - RENDER_LIMIT, RENDER_LIMIT) + ' more (' + (spots.length - RENDER_LIMIT) + ' remaining)</button>';
    }

    container.innerHTML = html;

    // Load more handler
    var loadMoreBtn = document.getElementById('btnLoadMore');
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', function() {
        var nextBatch = spots.slice(RENDER_LIMIT, RENDER_LIMIT + 50);
        RENDER_LIMIT += 50;
        var extraHtml = '';
        nextBatch.forEach(function(spot) {
          var cat = getCategoryById(spot.category);
          var severityClass = 'badge-' + spot.severity;
          var distText = spot._distance ? formatDistance(spot._distance) : '';
          var isFav = state.favorites.has(spot.id);
          extraHtml += '<div class="spot-card" data-id="' + spot.id + '"><div class="spot-card-header"><div class="spot-card-icon" style="background:' + cat.color + '"><i class="fa-solid ' + cat.icon + '"></i></div><div style="flex:1"><div class="spot-card-title">' + esc(spot.name) + (isFav ? ' <i class="fa-solid fa-star" style="color:#f9a825;font-size:10px"></i>' : '') + '</div><div class="spot-card-meta"><span class="spot-card-badge ' + severityClass + '">' + spot.severity + '</span>' + (isAiSpot(spot) ? '<span style="color:#4285f4;font-size:9px"><i class="fa-solid fa-robot"></i></span>' : '') + '<span class="spot-card-district">' + spot.district + '</span>' + (distText ? '<span class="spot-card-distance"><i class="fa-solid fa-location-arrow"></i> ' + distText + '</span>' : '') + '</div></div></div></div>';
        });
        this.insertAdjacentHTML('beforebegin', extraHtml);
        if (RENDER_LIMIT >= spots.length) this.remove();
        else this.innerHTML = '<i class="fa-solid fa-angle-down"></i> Load more (' + (spots.length - RENDER_LIMIT) + ' remaining)';
      });
    }

    container.querySelectorAll('.spot-card').forEach(function(card) {
      card.addEventListener('click', function() {
        var spotId = this.dataset.id;
        var spot = CHALLAN_SPOTS.find(function(s) { return s.id === spotId; });
        if (spot) {
          state.map.setView([spot.lat, spot.lng], 16, { animate: true });
          var marker = state.markers.find(function(m) { return m.spotData.id === spotId; });
          if (marker) {
            state.markerCluster.zoomToShowLayer(marker, function() {
              marker.openPopup();
            });
          }
          if (window.innerWidth < 769) {
            document.getElementById('sidebar').classList.remove('open');
          }
        }
      });
    });
  }

  // ---- VIEW TOGGLE ----
  var viewToggle = document.getElementById('btnToggleView');
  if (viewToggle) {
    viewToggle.addEventListener('click', function() {
      var list = document.getElementById('spotList');
      list.classList.toggle('compact-view');
      var icon = this.querySelector('i');
      if (list.classList.contains('compact-view')) {
        icon.className = 'fa-solid fa-th-large';
      } else {
        icon.className = 'fa-solid fa-table-list';
      }
    });
  }

  // ---- CONTROLS ----
  function initControls() {
    document.getElementById('btnZoomIn').addEventListener('click', function() { state.map.zoomIn(); });
    document.getElementById('btnZoomOut').addEventListener('click', function() { state.map.zoomOut(); });

    document.getElementById('btnGPS').addEventListener('click', function() {
      if (state.gpsActive) {
        stopGPS();
      } else {
        startGPS();
      }
    });

    document.getElementById('btnLayers').addEventListener('click', function() {
      var modes = ['street', 'satellite', 'dark'];
      var current = state.mapMode || 'street';
      var idx = (modes.indexOf(current) + 1) % modes.length;
      state.mapMode = modes[idx];
      state.map.removeLayer(state.tileLayer);
      state.map.removeLayer(state.satelliteTileLayer);
      state.map.removeLayer(state.darkTileLayer);
      if (state.mapMode === 'satellite') { state.map.addLayer(state.satelliteTileLayer); state.settings.satelliteView = true; }
      else if (state.mapMode === 'dark') { state.map.addLayer(state.darkTileLayer); state.settings.satelliteView = false; }
      else { state.map.addLayer(state.tileLayer); state.settings.satelliteView = false; }
    });

    // Fit all visible spots
    document.getElementById('btnFitAll').addEventListener('click', function() {
      if (state.filteredSpots.length === 0) return;
      var bounds = L.latLngBounds(state.filteredSpots.map(function(s) { return [s.lat, s.lng]; }));
      state.map.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
    });

    document.getElementById('btnFullscreen').addEventListener('click', function() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(function() {});
      } else {
        document.exitFullscreen();
      }
    });

    // Heatmap toggle
    document.getElementById('btnHeatmap').addEventListener('click', function() {
      if (state.heatLayer) {
        state.map.removeLayer(state.heatLayer);
        state.heatLayer = null;
        this.style.color = '';
        this.style.background = '';
        state.markerCluster.addTo(state.map);
      } else {
        var heatData = [];
        state.filteredSpots.forEach(function(s) {
          var intensity = s.severity === 'high' ? 1.0 : s.severity === 'medium' ? 0.6 : 0.3;
          heatData.push([s.lat, s.lng, intensity]);
        });
        state.heatLayer = L.heatLayer(heatData, {
          radius: 25,
          blur: 20,
          maxZoom: 15,
          max: 1.0,
          gradient: {0.2: '#2196f3', 0.4: '#4caf50', 0.6: '#ffeb3b', 0.8: '#ff9800', 1.0: '#f44336'}
        }).addTo(state.map);
        this.style.color = '#f44336';
        this.style.background = 'rgba(244,67,54,0.15)';
        state.map.removeLayer(state.markerCluster);
      }
    });

    // Theme toggle
    document.getElementById('btnTheme').addEventListener('click', function() {
      var html = document.documentElement;
      var isLight = html.getAttribute('data-theme') === 'light';
      html.setAttribute('data-theme', isLight ? 'dark' : 'light');
      localStorage.setItem('theme', isLight ? 'dark' : 'light');
      this.innerHTML = isLight ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
    });
    // Restore saved theme, auto-detect, or time-based auto
    var savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light' || (!savedTheme && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches)) {
      document.documentElement.setAttribute('data-theme', 'light');
      document.getElementById('btnTheme').innerHTML = '<i class="fa-solid fa-moon"></i>';
    }
    // Auto night mode: switch to dark + dark tiles between 7pm-6am if no manual theme set
    if (!savedTheme) {
      var hour = new Date().getHours();
      if (hour >= 19 || hour < 6) {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.getElementById('btnTheme').innerHTML = '<i class="fa-solid fa-sun"></i>';
        // Switch to dark tiles
        if (state.tileLayer && state.darkTileLayer) {
          state.map.removeLayer(state.tileLayer);
          state.map.removeLayer(state.satelliteTileLayer);
          state.darkTileLayer.addTo(state.map);
          state.mapMode = 'dark';
        }
      }
    }

    document.getElementById('btnSidebarToggle').addEventListener('click', function() {
      var sidebar = document.getElementById('sidebar');
      if (window.innerWidth < 769) {
        sidebar.classList.toggle('open');
      } else {
        sidebar.classList.toggle('collapsed');
        setTimeout(function() { state.map.invalidateSize(); }, 350);
      }
    });

    document.getElementById('alertDismiss').addEventListener('click', function() {
      hideAlert();
    });
  }

  // ---- SEARCH ----
  function initSearch() {
    var searchResults = document.getElementById('searchResults');
    var geocodeTimer;
    var currentAbort = null;

    function searchSpots(query) {
      var results = [];
      state.markers.forEach(function(marker) {
        var spot = marker.spotData;
        var match = spot.name.toLowerCase().includes(query) ||
                    spot.description.toLowerCase().includes(query) ||
                    spot.district.toLowerCase().includes(query) ||
                    (spot.violations && spot.violations.some(function(v) { return v.toLowerCase().includes(query); }));
        if (match) results.push(spot);
      });
      return results;
    }

    function nominatimSearch(q, opts) {
      var url = 'https://nominatim.openstreetmap.org/search?format=json&q=' +
        encodeURIComponent(q) + '&limit=5&countrycodes=in&addressdetails=1';
      return fetch(url, opts).then(function(r) { return r.json(); }).catch(function() { return []; });
    }

    function photonSearch(q, opts) {
      var url = 'https://photon.komoot.io/api/?q=' + encodeURIComponent(q) +
        '&limit=5&lang=en&lat=25.3&lon=83.0';
      return fetch(url, opts).then(function(r) { return r.json(); }).then(function(data) {
        if (!data || !data.features) return [];
        return data.features.map(function(f) {
          var p = f.properties || {};
          var c = f.geometry ? f.geometry.coordinates : [0,0];
          var parts = [p.name, p.street, p.city || p.county, p.state].filter(Boolean);
          return { lat: c[1], lon: c[0], display_name: parts.join(', '), type: p.osm_value || p.type || 'place', address: { state: p.state, country: p.country, city: p.city, county: p.county } };
        });
      }).catch(function() { return []; });
    }

    function geocodeSearch(query) {
      if (currentAbort) currentAbort.abort();
      var controller = new AbortController();
      currentAbort = controller;
      var opts = { signal: controller.signal, headers: { 'Accept-Language': 'en,hi' } };
      var optsPhoton = { signal: controller.signal };
      var stop = ['of','the','and','in','at','on','for','to','a','an'];
      var words = query.split(/\s+/).filter(function(w) { return stop.indexOf(w.toLowerCase()) === -1; });
      var shortQ = words.length > 2 ? words.slice(0, 2).join(' ') : query;

      var nomP = nominatimSearch(query + ' India', opts);
      var photP = photonSearch(query + ' India', optsPhoton);
      var photP2 = photonSearch(query, optsPhoton);
      var shortP = shortQ !== query ? photonSearch(shortQ, optsPhoton) : Promise.resolve([]);

      return Promise.all([nomP, photP, photP2, shortP]).then(function(all) {
        var seen = {};
        var merged = [];
        all.forEach(function(arr) {
          if (!arr) return;
          arr.forEach(function(r) {
            var key = (Math.round(r.lat*1000)) + ',' + (Math.round(parseFloat(r.lon)*1000));
            if (!seen[key]) { seen[key] = true; merged.push(r); }
          });
        });
        return merged.slice(0, 8);
      }).catch(function() { return []; });
    }

    function renderResults(spotResults, placeResults, query) {
      if (!query) { searchResults.classList.remove('open'); return; }

      var html = '';

      if (spotResults.length > 0) {
        html += '<div class="search-results-section">Challan Spots</div>';
        spotResults.slice(0, 5).forEach(function(spot) {
          var cat = getCategoryById(spot.category);
          html += '<div class="search-result-item" data-type="spot" data-id="' + spot.id + '">' +
            '<div class="search-result-icon" style="background:' + cat.color + '"><i class="fa-solid ' + cat.icon + '"></i></div>' +
            '<div class="search-result-info">' +
              '<div class="search-result-name">' + esc(spot.name) + '</div>' +
              '<div class="search-result-meta">' + cat.label + ' &middot; ' + spot.district + '</div>' +
            '</div></div>';
        });
      }

      if (placeResults && placeResults.length > 0) {
        html += '<div class="search-results-section">Places</div>';
        placeResults.forEach(function(place) {
          var icon = 'fa-location-dot';
          var color = '#3b82f6';
          if (place.type === 'university' || place.type === 'college' || place.type === 'school') { icon = 'fa-graduation-cap'; color = '#8b5cf6'; }
          else if (place.type === 'hospital' || place.type === 'clinic') { icon = 'fa-hospital'; color = '#ef4444'; }
          else if (place.type === 'bus_station' || place.type === 'station') { icon = 'fa-bus'; color = '#f59e0b'; }
          else if (place.type === 'place_of_worship' || place.type === 'temple') { icon = 'fa-place-of-worship'; color = '#ec4899'; }

          var shortName = place.display_name.split(',').slice(0, 3).join(', ');
          html += '<div class="search-result-item" data-type="place" data-lat="' + place.lat + '" data-lng="' + place.lon + '" data-name="' + place.display_name.replace(/"/g, '&quot;') + '">' +
            '<div class="search-result-icon" style="background:' + color + '"><i class="fa-solid ' + icon + '"></i></div>' +
            '<div class="search-result-info">' +
              '<div class="search-result-name">' + (place.name || shortName) + '</div>' +
              '<div class="search-result-meta">' + shortName + '</div>' +
            '</div></div>';
        });
      }

      if (!html) {
        html = '<div class="search-no-results"><i class="fa-solid fa-magnifying-glass" style="margin-right:6px"></i>No results for "' + query + '"</div>';
      }

      searchResults.innerHTML = html;
      searchResults.classList.add('open');

      searchResults.querySelectorAll('.search-result-item').forEach(function(item) {
        item.addEventListener('click', function() {
          // Save to search history
          var searchHistory = JSON.parse(localStorage.getItem('searchHistory') || '[]');
          var name = this.querySelector('.search-result-name');
          if (name) {
            searchHistory = searchHistory.filter(function(h) { return h !== name.textContent; });
            searchHistory.unshift(name.textContent);
            if (searchHistory.length > 10) searchHistory = searchHistory.slice(0, 10);
            localStorage.setItem('searchHistory', JSON.stringify(searchHistory));
          }

          var type = this.dataset.type;
          if (type === 'spot') {
            var spotId = this.dataset.id;
            var spot = CHALLAN_SPOTS.find(function(s) { return s.id === spotId; });
            if (spot) {
              state.map.setView([spot.lat, spot.lng], 16, { animate: true });
              var marker = state.markers.find(function(m) { return m.spotData.id === spotId; });
              if (marker) {
                state.markerCluster.zoomToShowLayer(marker, function() { marker.openPopup(); });
              }
            }
          } else {
            var lat = parseFloat(this.dataset.lat);
            var lng = parseFloat(this.dataset.lng);
            var name = this.dataset.name;
            state.map.setView([lat, lng], 16, { animate: true });

            if (state._searchMarker) state.map.removeLayer(state._searchMarker);
            var searchIcon = L.divIcon({
              className: '',
              html: '<div style="width:32px;height:32px;background:#3b82f6;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.4)"><i class="fa-solid fa-location-dot" style="color:white;font-size:14px"></i></div>',
              iconSize: [32, 32], iconAnchor: [16, 16]
            });
            state._searchMarker = L.marker([lat, lng], { icon: searchIcon }).addTo(state.map);
            state._searchMarker.bindPopup('<div style="padding:8px;color:#333;font-size:13px"><strong>' + (name.split(',')[0]) + '</strong><br><span style="font-size:11px;color:#666">' + name.split(',').slice(1,3).join(',') + '</span></div>').openPopup();
          }

          searchResults.classList.remove('open');
          if (window.innerWidth < 769) {
            document.getElementById('sidebar').classList.remove('open');
          }
        });
      });
    }

    function handleSearch(query) {
      query = query.trim();
      var lc = query.toLowerCase();

      if (!query) {
        searchResults.classList.remove('open');
        if (state._searchMarker) { state.map.removeLayer(state._searchMarker); state._searchMarker = null; }
        filterAndShowMarkers();
        return;
      }

      var spotResults = searchSpots(lc);
      filterAndShowMarkers();

      renderResults(spotResults, null, query);
      searchResults.innerHTML += '<div class="search-loading"><i class="fa-solid fa-spinner fa-spin"></i> Searching places...</div>';
      searchResults.classList.add('open');

      clearTimeout(geocodeTimer);
      geocodeTimer = setTimeout(function() {
        geocodeSearch(query).then(function(places) {
          renderResults(spotResults, places, query);
        });
      }, 400);
    }

    var debounceTimer;
    function debounceSearch(e) {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function() { handleSearch(e.target.value); }, 300);
    }

    document.getElementById('searchInput').addEventListener('input', debounceSearch);
    document.getElementById('searchInputMobile').addEventListener('input', debounceSearch);

    // Show search history on focus when empty
    function showSearchHistory(input) {
      input.addEventListener('focus', function() {
        if (this.value.trim()) return;
        var history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
        if (history.length === 0) return;
        var html = '<div class="search-results-section"><i class="fa-solid fa-clock-rotate-left"></i> Recent Searches</div>';
        history.forEach(function(h) {
          html += '<div class="search-result-item" onclick="document.getElementById(\'searchInput\').value=\'' + h.replace(/'/g, "\\'") + '\';document.getElementById(\'searchInput\').dispatchEvent(new Event(\'input\'))">' +
            '<div class="search-result-icon" style="background:#78909c"><i class="fa-solid fa-clock-rotate-left"></i></div>' +
            '<div class="search-result-info"><div class="search-result-name">' + h + '</div></div></div>';
        });
        searchResults.innerHTML = html;
        searchResults.classList.add('open');
      });
    }
    showSearchHistory(document.getElementById('searchInput'));
    showSearchHistory(document.getElementById('searchInputMobile'));

    document.addEventListener('click', function(e) {
      if (!e.target.closest('.search-container')) {
        searchResults.classList.remove('open');
      }
    });
  }

  // ---- GPS ----
  function initGPS() {
    if ('geolocation' in navigator) {
      startGPS();
    }
  }

  function startGPS() {
    if (!('geolocation' in navigator)) {
      updateGPSStatus('unavailable');
      return;
    }

    updateGPSStatus('searching');

    state.watchId = navigator.geolocation.watchPosition(
      function(pos) {
        state.gpsActive = true;
        state.userPosition = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        state.gpsAccuracy = pos.coords.accuracy;
        state.speed = pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0;
        state.heading = pos.coords.heading;
        if (state.tripStart && state.speed > (state.tripMaxSpeed || 0)) state.tripMaxSpeed = state.speed;

        // Breadcrumb trail during driving
        if (state.tripStart) {
          if (!state.breadcrumbTrail) {
            state.breadcrumbTrail = L.polyline([], {
              color: '#4285f4', weight: 3, opacity: 0.6,
              dashArray: '8,6', lineCap: 'round'
            }).addTo(state.map);
          }
          state.breadcrumbTrail.addLatLng([state.userPosition.lat, state.userPosition.lng]);
        }

        updateGPSStatus('active');
        updateUserMarker();
        updateSpeedDisplay();
        checkProximityAlerts();
        // Debounce spot list updates during GPS to avoid excessive DOM writes
        if (!state._spotListTimer) {
          state._spotListTimer = setTimeout(function() {
            updateSpotList();
            state._spotListTimer = null;
          }, 2000);
        }

        document.getElementById('btnGPS').classList.add('gps-active');

        if (state.settings.autoCenter) {
          state.map.setView([state.userPosition.lat, state.userPosition.lng]);
        }
      },
      function(err) {
        console.warn('GPS Error:', err.message);
        updateGPSStatus('error');
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  }

  function stopGPS() {
    if (state.watchId !== null) {
      navigator.geolocation.clearWatch(state.watchId);
      state.watchId = null;
    }
    state.gpsActive = false;
    updateGPSStatus('off');
    document.getElementById('btnGPS').classList.remove('gps-active');

    if (state.userMarker) {
      state.map.removeLayer(state.userMarker);
      state.userMarker = null;
    }
    if (state.userPulse) {
      state.map.removeLayer(state.userPulse);
      state.userPulse = null;
    }

    document.getElementById('speedDisplay').style.display = 'none';
    document.getElementById('nearestSpotInfo').style.display = 'none';
  }

  function updateUserMarker() {
    if (!state.userPosition) return;

    var pos = [state.userPosition.lat, state.userPosition.lng];

    if (!state.userMarker) {
      var userIcon = L.divIcon({
        className: '',
        html: '<div class="user-marker"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      });

      var pulseIcon = L.divIcon({
        className: '',
        html: '<div class="user-marker-pulse"></div>',
        iconSize: [60, 60],
        iconAnchor: [30, 30]
      });

      state.userPulse = L.marker(pos, { icon: pulseIcon, interactive: false, zIndexOffset: -1 }).addTo(state.map);
      state.userMarker = L.marker(pos, { icon: userIcon, zIndexOffset: 1000 }).addTo(state.map);
      state.userMarker.bindPopup(function() {
        var acc = state.gpsAccuracy ? Math.round(state.gpsAccuracy) + 'm accuracy' : '';
        var spd = state.speed > 0 ? ' | ' + state.speed + ' km/h' : '';
        return '<div style="padding:8px;color:#333;font-size:13px;font-weight:600">You are here</div>' +
          (acc ? '<div style="padding:0 8px 8px;color:#666;font-size:11px">' + acc + spd + '</div>' : '');
      });

      state.alertRadius = L.circle(pos, {
        radius: state.settings.alertDistance,
        color: 'rgba(233,69,96,0.3)',
        fillColor: 'rgba(233,69,96,0.08)',
        fillOpacity: 1,
        weight: 1,
        dashArray: '5,5',
        interactive: false
      }).addTo(state.map);

      state.map.setView(pos, 15, { animate: true });
    } else {
      state.userMarker.setLatLng(pos);
      state.userPulse.setLatLng(pos);
      if (state.alertRadius) {
        state.alertRadius.setLatLng(pos);
        state.alertRadius.setRadius(state.settings.alertDistance);
      }
    }
  }

  function updateGPSStatus(status) {
    var dot = document.getElementById('gpsStatusDot');
    var text = document.getElementById('gpsStatusText');

    dot.className = 'status-gps-dot';

    switch (status) {
      case 'active':
        dot.classList.add('active');
        text.textContent = 'GPS Active';
        break;
      case 'searching':
        dot.classList.add('searching');
        text.textContent = 'Locating...';
        break;
      case 'error':
        text.textContent = 'GPS Error';
        break;
      case 'unavailable':
        text.textContent = 'GPS N/A';
        break;
      default:
        text.textContent = 'GPS Off';
    }
  }

  function updateSpeedDisplay() {
    var el = document.getElementById('speedDisplay');
    if (state.speed > 0) {
      el.style.display = 'flex';
      document.getElementById('speedValue').textContent = state.speed;
    }
  }

  // ---- PROXIMITY ALERTS ----
  function checkProximityAlerts() {
    if (!state.userPosition) return;

    var nearest = null;
    var nearestDist = Infinity;
    var nearbyCount = 0;
    var nearbyHigh = 0;

    state.filteredSpots.forEach(function(spot) {
      var dist = getDistance(state.userPosition.lat, state.userPosition.lng, spot.lat, spot.lng);

      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = spot;
      }

      if (dist < 5000) {
        nearbyCount++;
        if (spot.severity === 'high') nearbyHigh++;
      }

      if (dist <= state.settings.alertDistance && !state.alertedSpots.has(spot.id)) {
        triggerAlert(spot, dist);
        state.alertedSpots.add(spot.id);
      }

      if (dist > state.settings.alertDistance * 2) {
        state.alertedSpots.delete(spot.id);
      }
    });

    // Geofence zone alert
    if (nearbyCount >= 5 && !state._lastZoneAlert) {
      state._lastZoneAlert = Date.now();
      showZoneAlert(nearbyCount, nearbyHigh);
    }
    if (nearbyCount < 3 && state._lastZoneAlert && Date.now() - state._lastZoneAlert > 60000) {
      state._lastZoneAlert = null;
    }

    var nearestInfo = document.getElementById('nearestSpotInfo');
    if (nearest && nearestDist < 50000) {
      nearestInfo.style.display = 'flex';
      document.getElementById('nearestSpotText').textContent = nearest.name + ' - ' + formatDistance(nearestDist);
    } else {
      nearestInfo.style.display = 'none';
    }
  }

  function updateTripHistoryUI() {
    var trips = JSON.parse(localStorage.getItem('tripHistory') || '[]');
    var container = document.getElementById('tripHistory');
    var clearBtn = document.getElementById('btnClearTrips');
    if (!container) return;
    if (trips.length === 0) {
      container.innerHTML = '<div style="color:var(--text-muted);font-style:italic">No trips recorded yet. Start Driving Alert Mode to track trips.</div>';
      if (clearBtn) clearBtn.style.display = 'none';
      return;
    }
    if (clearBtn) clearBtn.style.display = '';
    var html = '';
    trips.forEach(function(t) {
      html += '<div style="padding:5px 0;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:8px">' +
        '<div style="flex:1"><strong>' + t.date + '</strong> ' + t.time + '</div>' +
        '<span style="color:var(--text-muted)">' + t.duration + ' min</span>' +
        '<span style="color:var(--accent)" title="Alerts">' + t.alerts + ' <i class="fa-solid fa-triangle-exclamation" style="font-size:9px"></i></span>' +
        '<span style="color:#4285f4" title="Max Speed">' + t.maxSpeed + ' <i class="fa-solid fa-gauge-high" style="font-size:9px"></i></span>' +
      '</div>';
    });
    container.innerHTML = html;
  }

  // Clear trip history
  var clearTripsBtn = document.getElementById('btnClearTrips');
  if (clearTripsBtn) {
    clearTripsBtn.addEventListener('click', function() {
      localStorage.removeItem('tripHistory');
      updateTripHistoryUI();
    });
  }

  // Load trip history on start
  updateTripHistoryUI();

  function showZoneAlert(count, highCount) {
    var msg = 'High-density challan zone! ' + count + ' spots within 5km' + (highCount > 0 ? ' (' + highCount + ' high risk)' : '') + '. Stay alert!';
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Challan Alert Zone', { body: msg, icon: 'icons/icon-192.png', tag: 'zone-alert' });
    }
    var banner = document.getElementById('alertBanner');
    if (banner) {
      document.getElementById('alertTitle').textContent = 'High-Density Zone!';
      document.getElementById('alertDesc').textContent = count + ' spots within 5km' + (highCount > 0 ? ' (' + highCount + ' high risk)' : '');
      document.getElementById('alertDistance').textContent = 'Stay alert - multiple checkpoints ahead';
      banner.classList.add('visible');
      setTimeout(function() { banner.classList.remove('visible'); }, 8000);
    }
  }

  function triggerAlert(spot, distance) {
    var cat = getCategoryById(spot.category);
    state.currentAlert = spot;
    if (state.tripStart) state.tripAlerts = (state.tripAlerts || 0) + 1;

    document.getElementById('alertTitle').textContent = 'Challan Zone Ahead!';
    document.getElementById('alertDesc').textContent = cat.label + ' - ' + spot.name;
    document.getElementById('alertDistance').textContent = formatDistance(distance);

    document.getElementById('alertBanner').classList.add('show');

    if (state.settings.soundEnabled) {
      playAlertSound(spot.severity);
      speakAlert(cat.label + ' ahead. ' + spot.name + '. ' + formatDistance(distance) + ' away. ' + spot.severity + ' risk.');
    }
    if (state.settings.vibrationEnabled && navigator.vibrate) {
      var vibePattern = spot.severity === 'high' ? [300, 100, 300, 100, 300, 100, 300] :
                        spot.severity === 'medium' ? [200, 100, 200, 100, 200] : [200, 100, 200];
      navigator.vibrate(vibePattern);
    }

    sendNotification('Challan Zone Ahead!', cat.label + ' - ' + spot.name + ' (' + formatDistance(distance) + ')', 'alert-' + spot.id);

    setTimeout(hideAlert, 8000);
  }

  function hideAlert() {
    document.getElementById('alertBanner').classList.remove('show');
    state.currentAlert = null;
  }

  function playAlertSound(severity) {
    try {
      if (!state.audioContext) {
        state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      }
      var ctx = state.audioContext;
      var t = ctx.currentTime;

      if (severity === 'high') {
        // Urgent triple-beep siren
        for (var i = 0; i < 3; i++) {
          var o = ctx.createOscillator();
          var g = ctx.createGain();
          o.connect(g); g.connect(ctx.destination);
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(1200, t + i * 0.25);
          o.frequency.linearRampToValueAtTime(600, t + i * 0.25 + 0.15);
          g.gain.setValueAtTime(0.3, t + i * 0.25);
          g.gain.exponentialRampToValueAtTime(0.01, t + i * 0.25 + 0.2);
          o.start(t + i * 0.25); o.stop(t + i * 0.25 + 0.2);
        }
      } else if (severity === 'medium') {
        // Double-beep warning
        for (var j = 0; j < 2; j++) {
          var o2 = ctx.createOscillator();
          var g2 = ctx.createGain();
          o2.connect(g2); g2.connect(ctx.destination);
          o2.frequency.setValueAtTime(880, t + j * 0.3);
          o2.frequency.setValueAtTime(1100, t + j * 0.3 + 0.1);
          g2.gain.setValueAtTime(0.25, t + j * 0.3);
          g2.gain.exponentialRampToValueAtTime(0.01, t + j * 0.3 + 0.25);
          o2.start(t + j * 0.3); o2.stop(t + j * 0.3 + 0.25);
        }
      } else {
        // Gentle single beep
        var o3 = ctx.createOscillator();
        var g3 = ctx.createGain();
        o3.connect(g3); g3.connect(ctx.destination);
        o3.frequency.setValueAtTime(660, t);
        g3.gain.setValueAtTime(0.15, t);
        g3.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
        o3.start(t); o3.stop(t + 0.4);
      }
    } catch (e) {
      // Audio not available
    }
  }

  function speakAlert(text) {
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        var msg = new SpeechSynthesisUtterance(text);
        msg.rate = 1.1;
        msg.pitch = 1;
        msg.volume = 0.9;
        msg.lang = 'en-IN';
        window.speechSynthesis.speak(msg);
      }
    } catch (e) {}
  }

  // ---- SETTINGS ----
  function initSettings() {
    document.getElementById('btnSettings').addEventListener('click', function() {
      document.getElementById('settingsPanel').classList.toggle('open');
    });

    document.getElementById('settingsClose').addEventListener('click', function() {
      document.getElementById('settingsPanel').classList.remove('open');
    });

    var alertSlider = document.getElementById('alertDistance');
    alertSlider.addEventListener('input', function() {
      state.settings.alertDistance = parseInt(this.value);
      document.getElementById('alertDistanceValue').textContent = this.value + 'm';
    });

    setupToggle('toggleSound', function(on) { state.settings.soundEnabled = on; });
    setupToggle('toggleVibration', function(on) { state.settings.vibrationEnabled = on; });
    setupToggle('toggleAutoCenter', function(on) { state.settings.autoCenter = on; });
    setupToggle('toggleVerifiedOnly', function(on) {
      state.settings.verifiedOnly = on;
      filterAndShowMarkers();
    });
    setupToggle('toggleSatellite', function(on) {
      state.settings.satelliteView = on;
      toggleSatellite();
    });
  }

  function setupToggle(id, callback) {
    var el = document.getElementById(id);
    el.addEventListener('click', function() {
      this.classList.toggle('on');
      callback(this.classList.contains('on'));
    });
  }

  function toggleSatellite() {
    if (state.settings.satelliteView) {
      state.map.removeLayer(state.tileLayer);
      state.map.addLayer(state.satelliteTileLayer);
    } else {
      state.map.removeLayer(state.satelliteTileLayer);
      state.map.addLayer(state.tileLayer);
    }
  }

  // ---- GOOGLE MAPS COORDINATE PARSER ----
  function parseGoogleMapsInput(input) {
    input = input.trim();
    if (!input) return null;

    var lat, lng;

    var coordMatch = input.match(/^(-?\d+\.?\d*)\s*[,\s]\s*(-?\d+\.?\d*)$/);
    if (coordMatch) {
      lat = parseFloat(coordMatch[1]);
      lng = parseFloat(coordMatch[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) return { lat: lat, lng: lng };
    }

    var atMatch = input.match(/@(-?\d+\.?\d+),(-?\d+\.?\d+)/);
    if (atMatch) {
      lat = parseFloat(atMatch[1]);
      lng = parseFloat(atMatch[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) return { lat: lat, lng: lng };
    }

    var qMatch = input.match(/[?&]q=(-?\d+\.?\d+),(-?\d+\.?\d+)/);
    if (qMatch) {
      lat = parseFloat(qMatch[1]);
      lng = parseFloat(qMatch[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) return { lat: lat, lng: lng };
    }

    var destMatch = input.match(/destination=(-?\d+\.?\d+),(-?\d+\.?\d+)/);
    if (destMatch) {
      lat = parseFloat(destMatch[1]);
      lng = parseFloat(destMatch[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) return { lat: lat, lng: lng };
    }

    var bangMatch = input.match(/!3d(-?\d+\.?\d+)!4d(-?\d+\.?\d+)/);
    if (bangMatch) {
      lat = parseFloat(bangMatch[1]);
      lng = parseFloat(bangMatch[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) return { lat: lat, lng: lng };
    }

    var llMatch = input.match(/ll=(-?\d+\.?\d+),(-?\d+\.?\d+)/);
    if (llMatch) {
      lat = parseFloat(llMatch[1]);
      lng = parseFloat(llMatch[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) return { lat: lat, lng: lng };
    }

    return null;
  }

  // ---- REPORT ----
  function initReport() {
    document.getElementById('btnReport').addEventListener('click', function() {
      document.getElementById('reportPanel').classList.toggle('open');
      state.reportMode = !state.reportMode;
    });

    document.getElementById('reportCancel').addEventListener('click', function() {
      document.getElementById('reportPanel').classList.remove('open');
      state.reportMode = false;
      state.reportLatLng = null;
      clearGmapsStatus();
    });

    document.getElementById('reportGmapsParse').addEventListener('click', function() {
      var input = document.getElementById('reportGmapsInput').value;
      var result = parseGoogleMapsInput(input);
      var statusEl = document.getElementById('gmapsStatus');

      if (result) {
        state.reportLatLng = { lat: result.lat, lng: result.lng };
        state.map.setView([result.lat, result.lng], 17, { animate: true });

        if (state._reportPreviewMarker) state.map.removeLayer(state._reportPreviewMarker);
        var previewIcon = L.divIcon({
          className: '',
          html: '<div style="width:28px;height:28px;background:#e94560;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(233,69,96,0.5)"><i class="fa-solid fa-plus" style="color:white;font-size:12px"></i></div>',
          iconSize: [28, 28], iconAnchor: [14, 14]
        });
        state._reportPreviewMarker = L.marker([result.lat, result.lng], { icon: previewIcon }).addTo(state.map);
        state._reportPreviewMarker.bindPopup('<div style="padding:8px;color:#333;font-size:12px"><strong>New Spot Location</strong><br>' + result.lat.toFixed(6) + ', ' + result.lng.toFixed(6) + '</div>').openPopup();

        statusEl.textContent = '\u2713 Location set: ' + result.lat.toFixed(6) + ', ' + result.lng.toFixed(6);
        statusEl.className = 'gmaps-status success';
      } else {
        statusEl.textContent = '\u2717 Could not parse. Use: 25.3176, 83.0056 or paste a Google Maps link';
        statusEl.className = 'gmaps-status error';
      }
    });

    document.getElementById('reportGmapsInput').addEventListener('paste', function() {
      var self = this;
      setTimeout(function() {
        var result = parseGoogleMapsInput(self.value);
        if (result) document.getElementById('reportGmapsParse').click();
      }, 100);
    });

    document.getElementById('reportSubmit').addEventListener('click', function() {
      var name = document.getElementById('reportName').value.trim();
      var category = document.getElementById('reportCategory').value;
      var desc = document.getElementById('reportDesc').value.trim();

      if (!name) {
        alert('Please enter a spot name');
        return;
      }

      var lat, lng;
      if (state.reportLatLng) {
        lat = state.reportLatLng.lat;
        lng = state.reportLatLng.lng;
      } else if (state.userPosition) {
        lat = state.userPosition.lat;
        lng = state.userPosition.lng;
      } else {
        alert('Please enable GPS, paste a Google Maps link, or tap the map');
        return;
      }

      var newSpot = {
        id: 'usr-' + Date.now(),
        name: name,
        lat: lat,
        lng: lng,
        category: category,
        district: 'varanasi',
        severity: 'medium',
        description: desc || 'Community reported challan spot',
        violations: ['Reported by user'],
        activeHours: 'Unknown',
        source: 'User Report',
        verified: false,
        lastUpdated: new Date().toISOString().slice(0, 7)
      };

      CHALLAN_SPOTS.push(newSpot);

      var cat = getCategoryById(newSpot.category);
      var icon = L.divIcon({
        className: 'custom-marker-wrapper',
        html: '<div class="custom-marker" style="width:30px;height:30px;background:' + cat.color + '">' +
              '<i class="fa-solid ' + cat.icon + '" style="font-size:12px;color:white"></i></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -15]
      });

      var marker = L.marker([newSpot.lat, newSpot.lng], { icon: icon });
      marker.spotData = newSpot;
      marker.bindPopup(createPopupContent(newSpot));
      state.markers.push(marker);

      filterAndShowMarkers();

      document.getElementById('reportPanel').classList.remove('open');
      document.getElementById('reportName').value = '';
      document.getElementById('reportDesc').value = '';
      clearGmapsStatus();
      state.reportMode = false;
      state.reportLatLng = null;

      state.map.setView([newSpot.lat, newSpot.lng], 16);
      marker.openPopup();
    });
  }

  function clearGmapsStatus() {
    var el = document.getElementById('gmapsStatus');
    if (el) { el.className = 'gmaps-status'; el.textContent = ''; }
    var inp = document.getElementById('reportGmapsInput');
    if (inp) inp.value = '';
    if (state._reportPreviewMarker) {
      state.map.removeLayer(state._reportPreviewMarker);
      state._reportPreviewMarker = null;
    }
  }

  // ---- DRIVING ALERT MODE ----
  function initDriveMode() {
    var panel = document.getElementById('driveModePanel');
    var driveInterval = null;

    document.getElementById('btnDriveMode').addEventListener('click', function() {
      startDriveMode();
    });

    document.getElementById('driveModeStop').addEventListener('click', function() {
      stopDriveMode();
    });

    function startDriveMode() {
      if (!state.gpsActive) startGPS();

      requestNotificationPermission();

      panel.classList.add('active');
      state.settings.autoCenter = true;
      state.settings.soundEnabled = true;

      // Start trip tracking
      state.tripStart = Date.now();
      state.tripAlerts = 0;
      state.tripMaxSpeed = 0;

      try { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function(){}); } catch(e) {}

      try {
        if (navigator.wakeLock) {
          navigator.wakeLock.request('screen').then(function(lock) {
            state._wakeLock = lock;
          }).catch(function() {});
        }
      } catch(e) {}

      driveInterval = setInterval(updateDriveModeUI, 1000);
      updateDriveModeUI();
    }

    function stopDriveMode() {
      panel.classList.remove('active');
      if (driveInterval) { clearInterval(driveInterval); driveInterval = null; }
      state.settings.autoCenter = false;

      // Save trip
      if (state.tripStart) {
        var duration = Math.round((Date.now() - state.tripStart) / 60000);
        if (duration >= 1) {
          var trips = JSON.parse(localStorage.getItem('tripHistory') || '[]');
          trips.unshift({
            date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            duration: duration,
            alerts: state.tripAlerts || 0,
            maxSpeed: Math.round(state.tripMaxSpeed || 0)
          });
          if (trips.length > 20) trips = trips.slice(0, 20);
          localStorage.setItem('tripHistory', JSON.stringify(trips));
          updateTripHistoryUI();
        }
        state.tripStart = null;
      }

      // Clear breadcrumb trail
      if (state.breadcrumbTrail) {
        state.map.removeLayer(state.breadcrumbTrail);
        state.breadcrumbTrail = null;
      }

      if (state._wakeLock) {
        state._wakeLock.release().catch(function(){});
        state._wakeLock = null;
      }

      try { if (document.fullscreenElement) document.exitFullscreen(); } catch(e) {}
    }

    function updateDriveModeUI() {
      if (!state.userPosition) {
        document.getElementById('driveModeStatus').innerHTML = '<i class="fa-solid fa-satellite-dish"></i> WAITING FOR GPS';
        return;
      }

      var speedVal = state.speed || 0;
      var speedWarning = '';
      if (speedVal > 80) speedWarning = ' style="color:#f44336;font-weight:900"';
      else if (speedVal > 50) speedWarning = ' style="color:#ff9800;font-weight:700"';
      document.getElementById('driveModeStatus').innerHTML = '<i class="fa-solid fa-satellite-dish"></i> MONITORING';
      document.getElementById('driveModeSpeed').innerHTML = '<span' + speedWarning + '>' + speedVal + '</span>';

      var nearest = null;
      var nearestDist = Infinity;

      state.filteredSpots.forEach(function(spot) {
        var dist = getDistance(state.userPosition.lat, state.userPosition.lng, spot.lat, spot.lng);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearest = spot;
        }
      });

      var gmapsLink = document.getElementById('driveModeGmapsLink');
      gmapsLink.href = 'https://www.google.com/maps/dir/?api=1&destination=' + state.userPosition.lat + ',' + state.userPosition.lng + '&travelmode=driving';

      if (nearest) {
        var cat = getCategoryById(nearest.category);
        document.getElementById('driveModeSpotName').textContent = nearest.name;
        document.getElementById('driveModeSpotType').textContent = cat ? cat.label : nearest.category;

        var distEl = document.getElementById('driveModeDistance');
        if (nearestDist < 1000) {
          distEl.textContent = Math.round(nearestDist);
          document.getElementById('driveModeUnit').textContent = 'meters away';
        } else {
          distEl.textContent = (nearestDist / 1000).toFixed(1);
          document.getElementById('driveModeUnit').textContent = 'km away';
        }

        distEl.className = 'drive-mode-distance';
        if (nearestDist <= 300) distEl.classList.add('danger');
        else if (nearestDist <= 800) distEl.classList.add('warning');

        // ETA calculation
        var etaEl = document.getElementById('driveModeETA');
        if (etaEl && speedVal > 5) {
          var etaMinutes = (nearestDist / 1000) / speedVal * 60;
          if (etaMinutes < 1) etaEl.textContent = 'Reaching in <1 min!';
          else if (etaMinutes < 60) etaEl.textContent = 'ETA: ~' + Math.round(etaMinutes) + ' min';
          else etaEl.textContent = 'ETA: ~' + (etaMinutes / 60).toFixed(1) + ' hr';
        } else if (etaEl) {
          etaEl.textContent = '';
        }
      } else {
        document.getElementById('driveModeSpotName').textContent = 'No spots nearby';
        document.getElementById('driveModeSpotType').textContent = '--';
        document.getElementById('driveModeDistance').textContent = '--';
        var etaEl2 = document.getElementById('driveModeETA');
        if (etaEl2) etaEl2.textContent = '';
      }
    }
  }

  // ---- NOTIFICATIONS ----
  function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  function sendNotification(title, body, tag) {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        var n = new Notification(title, {
          body: body,
          icon: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="%23e94560"/><text x="32" y="44" font-size="32" fill="white" text-anchor="middle" font-family="sans-serif">!</text></svg>'),
          tag: tag || 'challan-alert',
          requireInteraction: true,
          vibrate: [200, 100, 200]
        });
        setTimeout(function() { n.close(); }, 10000);
      } catch(e) {}
    }
  }

  // ---- HELPERS ----
  function getCategoryById(id) {
    var result = null;
    Object.keys(CHALLAN_CATEGORIES).forEach(function(key) {
      if (CHALLAN_CATEGORIES[key].id === id) result = CHALLAN_CATEGORIES[key];
    });
    return result;
  }

  function getDistrictById(id) {
    var result = null;
    Object.keys(DISTRICTS).forEach(function(key) {
      if (DISTRICTS[key].id === id) result = DISTRICTS[key];
    });
    return result;
  }

  function getDistance(lat1, lon1, lat2, lon2) {
    var R = 6371000;
    var dLat = toRad(lat2 - lat1);
    var dLon = toRad(lon2 - lon1);
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  function toRad(deg) { return deg * (Math.PI / 180); }

  function formatDistance(meters) {
    if (meters < 1000) return Math.round(meters) + 'm';
    return (meters / 1000).toFixed(1) + ' km';
  }

  // ---- SPOT FRESHNESS & DECAY ----
  var _freshnessCache = { inactive: null, confirm: null, ts: 0 };
  function _loadFreshnessReports() {
    var now = Date.now();
    if (now - _freshnessCache.ts > 5000) {
      _freshnessCache.inactive = JSON.parse(localStorage.getItem('inactiveReports') || '{}');
      _freshnessCache.confirm = JSON.parse(localStorage.getItem('confirmReports') || '{}');
      _freshnessCache.ts = now;
    }
  }

  function getSpotFreshness(spot) {
    _loadFreshnessReports();
    var inactiveReports = _freshnessCache.inactive;
    var confirmReports = _freshnessCache.confirm;
    var inactiveCount = (inactiveReports[spot.id] || []).length;
    var confirmCount = (confirmReports[spot.id] || []).length;

    // Parse lastUpdated (format: '2025-05' or '2024-12')
    var now = new Date();
    var monthsOld = 6;
    if (spot.lastUpdated) {
      var parts = spot.lastUpdated.split('-');
      var updated = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1);
      monthsOld = (now.getFullYear() - updated.getFullYear()) * 12 + (now.getMonth() - updated.getMonth());
    }

    // Fixed cameras/ITMS decay slower than police checkpoints
    var isFixed = spot.category === 'speed_camera' || spot.category === 'red_light_camera' ||
                  spot.category === 'itms_camera' || spot.category === 'anpr_camera';
    var decayRate = isFixed ? 0.5 : 1.0; // Fixed cameras last longer

    // Base freshness score (0-100)
    var score = Math.max(0, 100 - (monthsOld * decayRate * 4));

    // Inactive reports reduce score
    score -= inactiveCount * 15;

    // Confirm reports boost score
    score += confirmCount * 10;

    score = Math.max(0, Math.min(100, score));

    var label, color;
    if (score >= 70) { label = 'Fresh'; color = '#4caf50'; }
    else if (score >= 40) { label = 'Aging'; color = '#ff9800'; }
    else if (score >= 15) { label = 'Stale'; color = '#f44336'; }
    else { label = 'Likely Inactive'; color = '#9e9e9e'; }

    return { score: score, label: label, color: color, monthsOld: monthsOld, inactiveCount: inactiveCount, confirmCount: confirmCount };
  }

  function reportSpotInactive(spotId) {
    var reports = JSON.parse(localStorage.getItem('inactiveReports') || '{}');
    if (!reports[spotId]) reports[spotId] = [];
    var already = reports[spotId].some(function(r) { return r.device === getDeviceId(); });
    if (already) { alert('You already reported this spot as inactive.'); return; }
    reports[spotId].push({ device: getDeviceId(), date: new Date().toISOString() });
    localStorage.setItem('inactiveReports', JSON.stringify(reports));
    _freshnessCache.ts = 0;
    alert('Thanks! Spot reported as inactive. After multiple reports, it will be dimmed.');
    filterAndShowMarkers();
  }

  function confirmSpotActive(spotId) {
    var reports = JSON.parse(localStorage.getItem('confirmReports') || '{}');
    if (!reports[spotId]) reports[spotId] = [];
    var already = reports[spotId].some(function(r) { return r.device === getDeviceId(); });
    if (already) { alert('You already confirmed this spot.'); return; }
    reports[spotId].push({ device: getDeviceId(), date: new Date().toISOString() });
    localStorage.setItem('confirmReports', JSON.stringify(reports));
    _freshnessCache.ts = 0;
    alert('Thanks! Your confirmation helps keep the data fresh.');
    filterAndShowMarkers();
  }

  function getDeviceId() {
    var id = localStorage.getItem('deviceId');
    if (!id) { id = 'dev-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9); localStorage.setItem('deviceId', id); }
    return id;
  }

  // ---- PUBLIC API ----
  window.challanApp = {
    shareSpot: function(spotId) {
      var spot = CHALLAN_SPOTS.find(function(s) { return s.id === spotId; });
      if (!spot) return;

      var text = 'Challan Alert: ' + spot.name + ' (' + getCategoryById(spot.category).label + ') - ' +
                 'https://www.google.com/maps?q=' + spot.lat + ',' + spot.lng;

      if (navigator.share) {
        navigator.share({ title: 'Challan Alert - ' + spot.name, text: text }).catch(function() {});
      } else {
        navigator.clipboard.writeText(text).then(function() {
          alert('Spot link copied to clipboard!');
        }).catch(function() {
          prompt('Copy this link:', text);
        });
      }
    },
    copyCoords: function(lat, lng) {
      var text = lat.toFixed(6) + ', ' + lng.toFixed(6);
      navigator.clipboard.writeText(text).then(function() {
        alert('Coordinates copied: ' + text);
      }).catch(function() {
        prompt('Copy coordinates:', text);
      });
    },
    shareWhatsApp: function(spotId) {
      var spot = CHALLAN_SPOTS.find(function(s) { return s.id === spotId; });
      if (!spot) return;
      var text = 'Challan Alert: ' + spot.name + ' (' + getCategoryById(spot.category).label + ')\n' +
                 'Location: https://www.google.com/maps?q=' + spot.lat + ',' + spot.lng + '\n' +
                 'Check all spots: https://priyanshu007z.github.io/challan-alert/';
      window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
    },
    shareTelegram: function(spotId) {
      var spot = CHALLAN_SPOTS.find(function(s) { return s.id === spotId; });
      if (!spot) return;
      var text = 'Challan Alert: ' + spot.name + ' (' + getCategoryById(spot.category).label + ')';
      var url = 'https://www.google.com/maps?q=' + spot.lat + ',' + spot.lng;
      window.open('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text), '_blank');
    },
    upvoteSpot: function(spotId) {
      var votes = JSON.parse(localStorage.getItem('spotVotes') || '{}');
      votes[spotId] = (votes[spotId] || 0) + 1;
      localStorage.setItem('spotVotes', JSON.stringify(votes));
      var el = document.getElementById('votes-' + spotId);
      if (el) el.textContent = votes[spotId];
    },
    downvoteSpot: function(spotId) {
      var votes = JSON.parse(localStorage.getItem('spotVotes') || '{}');
      votes[spotId] = (votes[spotId] || 0) - 1;
      localStorage.setItem('spotVotes', JSON.stringify(votes));
      var el = document.getElementById('votes-' + spotId);
      if (el) el.textContent = votes[spotId];
    },
    addComment: function(spotId) {
      var input = document.getElementById('commentInput-' + spotId);
      if (!input || !input.value.trim()) return;
      var comments = JSON.parse(localStorage.getItem('spotComments') || '{}');
      if (!comments[spotId]) comments[spotId] = [];
      var now = new Date();
      comments[spotId].push({
        text: input.value.trim(),
        time: now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' ' + now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
      });
      if (comments[spotId].length > 50) comments[spotId] = comments[spotId].slice(-50);
      localStorage.setItem('spotComments', JSON.stringify(comments));
      var container = document.getElementById('comments-' + spotId);
      if (container) container.innerHTML = getCommentsHtml(spotId);
      input.value = '';
    },
    loadComments: function(spotId) {
      var container = document.getElementById('comments-' + spotId);
      if (container) container.innerHTML = getCommentsHtml(spotId);
    },
    flyToSpot: function(spotId) {
      var spot = CHALLAN_SPOTS.find(function(s) { return s.id === spotId; });
      if (!spot) return;
      state.map.flyTo([spot.lat, spot.lng], 16, { duration: 0.5 });
      state.markers.forEach(function(m) {
        if (m.spotData && m.spotData.id === spotId) m.openPopup();
      });
    },
    toggleFavorite: function(spotId) {
      if (state.favorites.has(spotId)) {
        state.favorites.delete(spotId);
      } else {
        state.favorites.add(spotId);
      }
      localStorage.setItem('favoriteSpots', JSON.stringify(Array.from(state.favorites)));
      filterAndShowMarkers();
    },
    reportInactive: function(spotId) {
      reportSpotInactive(spotId);
    },
    confirmActive: function(spotId) {
      confirmSpotActive(spotId);
    },
    removeDistrict: function(distId) {
      state.activeDistricts.delete(distId);
      var ddSearch = document.getElementById('districtSearchInput');
      var ddList = document.getElementById('districtDropdownList');
      if (ddList) {
        ddList.querySelectorAll('.district-dropdown-item').forEach(function(item) {
          if (item.dataset.id === distId) item.classList.remove('selected');
        });
      }
      // Re-trigger label and filter update
      var total = Object.keys(DISTRICTS).length;
      var active = state.activeDistricts.size;
      var ddLabel = document.getElementById('districtBtnLabel');
      if (ddLabel) {
        if (active === total) ddLabel.innerHTML = '<i class="fa-solid fa-map-location-dot" style="margin-right:6px;opacity:0.5"></i>All ' + total + ' districts';
        else if (active === 0) ddLabel.innerHTML = '<i class="fa-solid fa-map-location-dot" style="margin-right:6px;opacity:0.5"></i>No districts selected';
        else ddLabel.innerHTML = '<i class="fa-solid fa-map-location-dot" style="margin-right:6px;opacity:0.5"></i>' + active + ' of ' + total + ' districts';
      }
      var ddTags = document.getElementById('districtSelectedTags');
      if (ddTags) {
        var tag = ddTags.querySelector('[onclick*="' + distId + '"]');
        if (tag && tag.parentElement) tag.parentElement.remove();
      }
      filterAndShowMarkers();
    }
  };

  // ---- KEYBOARD SHORTCUTS ----
  document.addEventListener('keydown', function(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    switch(e.key) {
      case '/': e.preventDefault(); var si = document.getElementById('searchInput'); if (si) si.focus(); break;
      case 'h': document.getElementById('btnHeatmap').click(); break;
      case 'd': document.getElementById('btnDriveMode').click(); break;
      case 't': document.getElementById('btnTheme').click(); break;
      case 's': document.getElementById('btnSidebarToggle').click(); break;
      case 'l': document.getElementById('btnGPS').click(); break;
      case 'Escape':
        document.getElementById('sidebar').classList.remove('open');
        hideAlert();
        var km = document.getElementById('shortcutsModal');
        if (km) km.remove();
        break;
      case '?':
        var existing = document.getElementById('shortcutsModal');
        if (existing) { existing.remove(); break; }
        var modal = document.createElement('div');
        modal.id = 'shortcutsModal';
        modal.style.cssText = 'position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.6)';
        modal.innerHTML = '<div style="background:var(--bg-card);border-radius:16px;padding:24px;max-width:340px;width:90%;box-shadow:var(--shadow)">' +
          '<h3 style="color:var(--text);margin:0 0 16px;font-size:16px"><i class="fa-solid fa-keyboard"></i> Keyboard Shortcuts</h3>' +
          '<div style="display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font-size:13px;color:var(--text-muted)">' +
          '<kbd style="background:var(--bg);padding:2px 8px;border-radius:4px;font-family:monospace;color:var(--text)">/</kbd><span>Focus search</span>' +
          '<kbd style="background:var(--bg);padding:2px 8px;border-radius:4px;font-family:monospace;color:var(--text)">H</kbd><span>Toggle heatmap</span>' +
          '<kbd style="background:var(--bg);padding:2px 8px;border-radius:4px;font-family:monospace;color:var(--text)">D</kbd><span>Driving mode</span>' +
          '<kbd style="background:var(--bg);padding:2px 8px;border-radius:4px;font-family:monospace;color:var(--text)">T</kbd><span>Theme toggle</span>' +
          '<kbd style="background:var(--bg);padding:2px 8px;border-radius:4px;font-family:monospace;color:var(--text)">S</kbd><span>Toggle sidebar</span>' +
          '<kbd style="background:var(--bg);padding:2px 8px;border-radius:4px;font-family:monospace;color:var(--text)">L</kbd><span>GPS location</span>' +
          '<kbd style="background:var(--bg);padding:2px 8px;border-radius:4px;font-family:monospace;color:var(--text)">?</kbd><span>This help</span>' +
          '<kbd style="background:var(--bg);padding:2px 8px;border-radius:4px;font-family:monospace;color:var(--text)">Esc</kbd><span>Close</span>' +
          '</div></div>';
        modal.addEventListener('click', function(e) { if (e.target === modal) modal.remove(); });
        document.body.appendChild(modal);
        break;
    }
  });

  // ---- NEARBY BADGE ----
  function updateNearbyBadge() {
    if (!state.userPosition) return;
    var count = 0;
    CHALLAN_SPOTS.forEach(function(s) {
      var d = getDistance(state.userPosition.lat, state.userPosition.lng, s.lat, s.lng);
      if (d <= 2000) count++;
    });
    var badge = document.getElementById('nearbyBadge');
    if (badge) {
      if (count > 0) { badge.style.display = 'block'; badge.textContent = count; }
      else badge.style.display = 'none';
    }
  }
  setInterval(updateNearbyBadge, 5000);

  // ---- NEARBY BUTTON ----
  var nearbyBtn = document.getElementById('btnNearby');
  if (nearbyBtn) {
    nearbyBtn.addEventListener('click', function() {
      if (!state.userPosition) {
        alert('Enable GPS to see nearby spots');
        return;
      }
      var nearSpots = [];
      CHALLAN_SPOTS.forEach(function(s) {
        var d = getDistance(state.userPosition.lat, state.userPosition.lng, s.lat, s.lng);
        if (d <= 5000) nearSpots.push({ spot: s, distance: d });
      });
      nearSpots.sort(function(a, b) { return a.distance - b.distance; });
      if (nearSpots.length === 0) { alert('No challan spots within 5km'); return; }
      var msg = 'Spots within 5km:\n\n';
      nearSpots.slice(0, 10).forEach(function(n, i) {
        msg += (i + 1) + '. ' + n.spot.name + ' (' + formatDistance(n.distance) + ')\n';
      });
      alert(msg);
    });
  }

  // ---- LANGUAGE TOGGLE ----
  var langBtn = document.getElementById('btnLang');
  if (langBtn) {
    if (currentLang === 'hi') langBtn.textContent = 'हिं';
    langBtn.addEventListener('click', function() {
      currentLang = currentLang === 'en' ? 'hi' : 'en';
      localStorage.setItem('lang', currentLang);
      this.textContent = currentLang === 'en' ? 'EN' : 'हिं';
      applyLanguage();
    });
  }
  function applyLanguage() {
    var t = LANG[currentLang];
    document.querySelectorAll('[data-i18n]').forEach(function(el) {
      var key = el.dataset.i18n;
      if (t[key]) el.textContent = t[key];
    });
    var search = document.getElementById('searchInput');
    if (search) search.placeholder = t.searchPlaceholder;
    var searchM = document.getElementById('searchInputMobile');
    if (searchM) searchM.placeholder = t.searchPlaceholder;
  }
  if (currentLang !== 'en') applyLanguage();

  // ---- EXPORT SPOTS ----
  document.getElementById('btnExport').addEventListener('click', function() {
    var csv = 'Name,Category,District,Severity,Lat,Lng,Source,Active Hours\n';
    state.filteredSpots.forEach(function(s) {
      var cat = getCategoryById(s.category);
      csv += '"' + s.name.replace(/"/g, '""') + '","' + (cat ? cat.label : '') + '","' + s.district + '","' + s.severity + '",' + s.lat + ',' + s.lng + ',"' + s.source + '","' + s.activeHours + '"\n';
    });
    var blob = new Blob([csv], { type: 'text/csv' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = 'challan-spots-' + new Date().toISOString().split('T')[0] + '.csv';
    a.click();
    URL.revokeObjectURL(url);
  });

  // ---- PWA INSTALL ----
  var deferredPrompt;
  window.addEventListener('beforeinstallprompt', function(e) {
    e.preventDefault();
    deferredPrompt = e;
    var btn = document.getElementById('btnInstall');
    if (btn) btn.style.display = '';
  });
  var installBtn = document.getElementById('btnInstall');
  if (installBtn) {
    installBtn.addEventListener('click', function() {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function() { deferredPrompt = null; installBtn.style.display = 'none'; });
      }
    });
  }

  // ---- SWIPE TO CLOSE SIDEBAR (MOBILE) ----
  (function() {
    var sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    var startX = 0;
    var startY = 0;
    sidebar.addEventListener('touchstart', function(e) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });
    sidebar.addEventListener('touchend', function(e) {
      var dx = e.changedTouches[0].clientX - startX;
      var dy = e.changedTouches[0].clientY - startY;
      if (dx < -80 && Math.abs(dy) < 60) {
        sidebar.classList.remove('open');
      }
    }, { passive: true });
  })();

  // ---- PERFORMANCE: LAZY LOAD SPOT LIST ----
  var spotListObserver;
  if ('IntersectionObserver' in window) {
    spotListObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
        }
      });
    }, { threshold: 0.1 });
  }

  // ---- SHARE APP ----
  var shareAppBtn = document.getElementById('btnShareApp');
  if (shareAppBtn) {
    shareAppBtn.addEventListener('click', function() {
      var url = 'https://priyanshu007z.github.io/challan-alert/';
      var text = 'Check out Challan Alert - Find traffic challan spots, hidden cameras & police checkpoints across UP! Free real-time alerts while driving.';
      if (navigator.share) {
        navigator.share({ title: 'Challan Alert', text: text, url: url }).catch(function() {});
      } else {
        navigator.clipboard.writeText(text + ' ' + url).then(function() {
          shareAppBtn.innerHTML = '<i class="fa-solid fa-check"></i> Link Copied!';
          setTimeout(function() { shareAppBtn.innerHTML = '<i class="fa-solid fa-share-from-square"></i> Share This App'; }, 2000);
        });
      }
    });
  }

  // Haptic feedback for buttons on mobile
  if (navigator.vibrate) {
    document.querySelectorAll('.map-ctrl-btn, .severity-btn, .source-chip, .chip, .popup-btn').forEach(function(btn) {
      btn.addEventListener('click', function() { navigator.vibrate(10); });
    });
  }

  // Map legend toggle
  var legendToggle = document.getElementById('legendToggle');
  if (legendToggle) {
    legendToggle.addEventListener('click', function() {
      var body = document.getElementById('legendBody');
      var arrow = document.getElementById('legendArrow');
      if (body.style.display === 'none') {
        body.style.display = '';
        arrow.style.transform = '';
      } else {
        body.style.display = 'none';
        arrow.style.transform = 'rotate(180deg)';
      }
    });
  }

  // Offline detection
  function updateOnlineStatus() {
    var banner = document.getElementById('offlineBanner');
    if (banner) {
      banner.style.display = navigator.onLine ? 'none' : '';
      if (!navigator.onLine) {
        document.querySelector('.header').style.marginTop = '28px';
      } else {
        document.querySelector('.header').style.marginTop = '';
      }
    }
  }
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();

  // Recently viewed tracker
  function trackRecentView(spot) {
    var viewed = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
    viewed = viewed.filter(function(v) { return v.id !== spot.id; });
    viewed.unshift({ id: spot.id, name: spot.name, time: Date.now() });
    if (viewed.length > 10) viewed = viewed.slice(0, 10);
    localStorage.setItem('recentlyViewed', JSON.stringify(viewed));
    updateRecentlyViewedUI();
  }

  function updateRecentlyViewedUI() {
    var container = document.getElementById('recentlyViewed');
    if (!container) return;
    var viewed = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
    if (viewed.length === 0) {
      container.innerHTML = '<div style="color:var(--text-muted);font-style:italic">Click on spots to track viewed history</div>';
      return;
    }
    var html = '';
    viewed.forEach(function(v) {
      var ago = Math.round((Date.now() - v.time) / 60000);
      var timeStr = ago < 1 ? 'Just now' : (ago < 60 ? ago + 'm ago' : Math.round(ago / 60) + 'h ago');
      html += '<div style="padding:3px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;cursor:pointer" onclick="window.challanApp.flyToSpot(\'' + v.id + '\')">' +
        '<span style="color:var(--text)">' + v.name + '</span>' +
        '<span style="color:var(--text-muted);font-size:10px">' + timeStr + '</span></div>';
    });
    container.innerHTML = html;
  }
  updateRecentlyViewedUI();

  // Back to top button
  var sidebar = document.getElementById('sidebar');
  var backBtn = document.getElementById('btnBackToTop');
  if (sidebar && backBtn) {
    sidebar.addEventListener('scroll', function() {
      backBtn.style.display = sidebar.scrollTop > 300 ? '' : 'none';
    });
  }

  // Visitor counter (local simulation)
  var visits = parseInt(localStorage.getItem('visitCount') || '0') + 1;
  localStorage.setItem('visitCount', JSON.stringify(visits));
  var vcEl = document.getElementById('visitorCount');
  if (vcEl) vcEl.textContent = visits + (visits === 1 ? ' visit' : ' visits');

  // ---- START ----
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(function() {});
}
