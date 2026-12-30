// Builds one static page per district (city/<id>/index.html), an index page
// (city/index.html) and sitemap.xml from js/data.js, so search engines can find
// the spots without running the map. Run from the repo root:
//   node tools/build-city-pages.js
// Only verified spots are listed. A district needs MIN_SPOTS of them to get a page.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const BASE = 'https://priyanshu007z.github.io/challan-alert/';
const MIN_SPOTS = 3;

const src = fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(src + ';this.S=CHALLAN_SPOTS;this.D=DISTRICTS;this.C=CHALLAN_CATEGORIES;', ctx);

// Districts listed before the "--- DELHI ---" section are in Uttar Pradesh.
const distBlock = src.slice(src.indexOf('const DISTRICTS'), src.indexOf('const CHALLAN_SPOTS'));
const upBlock = distBlock.split(/\/\/\s*---\s*DELHI/)[0];
const UP = new Set([...upBlock.matchAll(/id:\s*'([a-z_]+)'/g)].map(m => m[1]));

const HINDI = {
  varanasi: 'वाराणसी', sonbhadra: 'सोनभद्र', mirzapur: 'मिर्ज़ापुर', jaunpur: 'जौनपुर',
  ghazipur: 'ग़ाज़ीपुर', chandauli: 'चंदौली', lucknow: 'लखनऊ', bhadohi: 'भदोही',
  noida: 'नोएडा', agra: 'आगरा', ghaziabad: 'ग़ाज़ियाबाद', kanpur: 'कानपुर',
  prayagraj: 'प्रयागराज', gorakhpur: 'गोरखपुर', meerut: 'मेरठ', ayodhya: 'अयोध्या',
  bareilly: 'बरेली', aligarh: 'अलीगढ़', moradabad: 'मुरादाबाद', mathura: 'मथुरा',
  jhansi: 'झाँसी', azamgarh: 'आज़मगढ़', ballia: 'बलिया'
};
// Search-friendly names where the official district label differs from common use.
const DISPLAY = { noida: 'Noida', kanpur: 'Kanpur' };

const cats = {};
Object.values(ctx.C).forEach(c => { cats[c.id] = c.label; });
const districts = {};
Object.values(ctx.D).forEach(d => { districts[d.id] = d; });

const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const byDistrict = {};
ctx.S.filter(s => s.verified && UP.has(s.district) && isFinite(s.lat) && isFinite(s.lng))
  .forEach(s => { (byDistrict[s.district] = byDistrict[s.district] || []).push(s); });

const pages = Object.entries(byDistrict)
  .filter(([, spots]) => spots.length >= MIN_SPOTS)
  .map(([id, spots]) => {
    const d = districts[id] || { label: id };
    const name = DISPLAY[id] || d.label;
    return { id, name, label: d.label, hi: HINDI[id] || '', spots };
  })
  .sort((a, b) => b.spots.length - a.spots.length);

const today = new Date().toISOString().slice(0, 10);
const year = today.slice(0, 4);

const css = `
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:#0f0f23;color:#eaeaea;font:16px/1.6 Inter,system-ui,-apple-system,"Segoe UI","Nirmala UI",sans-serif}
main{max-width:52rem;margin:0 auto;padding:1.5rem 1rem 4rem}
a{color:#ff6b84}
nav{font-size:.9rem;color:#8892a4;margin-bottom:1rem}
h1{font-size:clamp(1.6rem,5vw,2.3rem);line-height:1.2;margin:.3rem 0 .6rem}
h2{font-size:1.25rem;margin:2rem 0 .6rem}
.hi{color:#f9a825}
.lead{color:#c9cfdb}
.cta{display:inline-block;margin:.4rem .5rem .4rem 0;padding:.7rem 1.1rem;border-radius:10px;font-weight:600;text-decoration:none}
.cta.map{background:#e94560;color:#fff}.cta.wa{background:#25d366;color:#fff}
.spot{background:#1a1a2e;border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:1rem;margin:.8rem 0}
.spot h3{margin:0 0 .3rem;font-size:1.05rem}
.meta{font-size:.85rem;color:#8892a4}
.tag{display:inline-block;background:rgba(233,69,96,.15);color:#ff8fa3;border-radius:6px;padding:0 .45rem;margin:0 .3rem .3rem 0;font-size:.8rem}
.spot p{margin:.4rem 0}
ul.cities{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(14rem,1fr));gap:.6rem}
ul.cities a{display:block;background:#1a1a2e;border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:.7rem .9rem;text-decoration:none;color:#eaeaea}
ul.cities small{color:#8892a4}
footer{margin-top:3rem;font-size:.85rem;color:#8892a4}
`;

function shell({ title, description, canonical, body, jsonld }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta name="theme-color" content="#e94560">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Challan Alert">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${BASE}og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${BASE}og-image.png">
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
<style>${css}</style>
</head>
<body>
<main>
${body}
<footer>
<p>Locations come from Smart City and ITMS reports, news and drivers' reports. Cameras move and new ones are added, so follow the limits and signals everywhere, not only at these spots. Spotted a mistake? Report it in the <a href="${BASE}">Challan Alert map</a>.</p>
<p><a href="${BASE}">Challan Alert</a> · <a href="${BASE}city/">All cities</a> · <a href="${BASE}privacy-policy.html">Privacy policy</a> · Updated ${today}</p>
</footer>
</main>
<!-- Cloudflare Web Analytics --><script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "da8832565190471b84c652adddaf1d0a"}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
`;
}

const waLink = text => 'https://wa.me/?text=' + encodeURIComponent(text);

function cityPage(p) {
  const url = `${BASE}city/${p.id}/`;
  const counts = {};
  p.spots.forEach(s => { const c = cats[s.category] || 'Other'; counts[c] = (counts[c] || 0) + 1; });
  const summary = Object.entries(counts).sort((a, b) => b[1] - a[1])
    .map(([c, n]) => `${n} ${c.toLowerCase()}${n > 1 ? 's' : ''}`).join(', ');
  const hiName = p.hi ? ` (${p.hi})` : '';
  const title = `Traffic challan camera locations in ${p.name}${hiName} ${year} | Challan Alert`;
  const description = `${p.spots.length} known traffic challan spots in ${p.name}, Uttar Pradesh: ${summary}. Free map with GPS alerts while driving.`;
  const spots = p.spots.slice().sort((a, b) => (a.severity === 'high' ? 0 : 1) - (b.severity === 'high' ? 0 : 1) || a.name.localeCompare(b.name));
  const items = spots.map(s => {
    const mapUrl = `${BASE}?lat=${s.lat}&lng=${s.lng}&z=17`;
    const v = (s.violations || []).map(x => `<span class="tag">${esc(x)}</span>`).join('');
    const bits = [cats[s.category] || s.category, s.activeHours && s.activeHours !== 'Unknown' ? `Active: ${s.activeHours}` : '', s.source ? `Source: ${s.source}` : '', s.lastUpdated ? `Updated ${s.lastUpdated}` : '']
      .filter(Boolean).map(esc).join(' · ');
    return `<article class="spot" id="${esc(s.id)}">
<h3>${esc(s.name)}</h3>
<div class="meta">${bits}</div>
${s.description ? `<p>${esc(s.description)}</p>` : ''}
<div>${v}</div>
<a href="${esc(mapUrl)}">Show on map</a>
</article>`;
  }).join('\n');
  const waText = p.hi
    ? `${p.hi} के चालान कैमरे और चेकपॉइंट की लिस्ट: ${url}`
    : `Traffic challan camera list for ${p.name}: ${url}`;
  const body = `<nav><a href="${BASE}">Challan Alert</a> › <a href="${BASE}city/">Cities</a> › ${esc(p.name)}</nav>
<h1>Traffic challan camera locations in ${esc(p.name)}${p.hi ? ` <span class="hi">${esc(p.hi)}</span>` : ''}</h1>
<p class="lead">${p.spots.length} known challan spots in ${esc(p.name)}, Uttar Pradesh: ${esc(summary)}. Open the free map to see them on your route and get a GPS alert as you approach one.</p>
${p.hi ? `<p class="lead hi">${esc(p.hi)} में ${p.spots.length} चालान स्पॉट: स्पीड कैमरा, रेड लाइट कैमरा, ITMS कैमरा और पुलिस चेकपॉइंट।</p>` : ''}
<a class="cta map" href="${BASE}?lat=${districts[p.id] && districts[p.id].center ? districts[p.id].center.join('&lng=') : ''}&z=13">Open the ${esc(p.name)} map</a>
<a class="cta wa" href="${esc(waLink(waText))}" target="_blank" rel="noopener">Share on WhatsApp</a>
<h2>All ${p.spots.length} spots</h2>
${items}`;
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Challan Alert', item: BASE },
        { '@type': 'ListItem', position: 2, name: 'Cities', item: BASE + 'city/' },
        { '@type': 'ListItem', position: 3, name: p.name, item: url }] },
      { '@type': 'ItemList', name: `Traffic challan spots in ${p.name}`, numberOfItems: spots.length,
        itemListElement: spots.map((s, i) => ({ '@type': 'ListItem', position: i + 1,
          item: { '@type': 'Place', name: s.name, geo: { '@type': 'GeoCoordinates', latitude: s.lat, longitude: s.lng } } })) }
    ]
  };
  return shell({ title, description, canonical: url, body, jsonld });
}

function indexPage() {
  const url = BASE + 'city/';
  const total = pages.reduce((n, p) => n + p.spots.length, 0);
  const list = pages.map(p => `<li><a href="${p.id}/">${esc(p.name)}${p.hi ? ` <span class="hi">${esc(p.hi)}</span>` : ''}<br><small>${p.spots.length} spots</small></a></li>`).join('\n');
  const body = `<nav><a href="${BASE}">Challan Alert</a> › Cities</nav>
<h1>Traffic challan camera locations in Uttar Pradesh, city by city</h1>
<p class="lead">${total} verified challan spots across ${pages.length} cities: speed cameras, red light cameras, ITMS and ANPR cameras and police checkpoints. Pick your city, or open the <a href="${BASE}">live map</a> for GPS alerts while driving.</p>
<p class="lead hi">उत्तर प्रदेश के शहरों में चालान कैमरे और चेकपॉइंट की लिस्ट।</p>
<ul class="cities">
${list}
</ul>`;
  const jsonld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Traffic challan camera locations in Uttar Pradesh', url,
    hasPart: pages.map(p => ({ '@type': 'WebPage', name: `Traffic challan camera locations in ${p.name}`, url: `${BASE}city/${p.id}/` })) };
  return shell({ title: `Traffic challan camera locations in UP, city-wise ${year} | Challan Alert`,
    description: `City-wise list of ${total} traffic challan spots in Uttar Pradesh: Varanasi, Lucknow, Noida, Kanpur, Prayagraj and more. Free map with GPS alerts.`,
    canonical: url, body, jsonld });
}

const cityDir = path.join(ROOT, 'city');
fs.rmSync(cityDir, { recursive: true, force: true });
fs.mkdirSync(cityDir, { recursive: true });
fs.writeFileSync(path.join(cityDir, 'index.html'), indexPage());
pages.forEach(p => {
  fs.mkdirSync(path.join(cityDir, p.id), { recursive: true });
  fs.writeFileSync(path.join(cityDir, p.id, 'index.html'), cityPage(p));
});

const urls = [
  [BASE, 'daily', '1.0'],
  [BASE + 'city/', 'weekly', '0.8'],
  ...pages.map(p => [`${BASE}city/${p.id}/`, 'weekly', '0.7']),
  [BASE + 'privacy-policy.html', 'yearly', '0.3']
];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(([loc, f, pr]) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${f}</changefreq>\n    <priority>${pr}</priority>\n  </url>`).join('\n') +
  '\n</urlset>\n');

console.log(`Built ${pages.length} city pages (${pages.map(p => p.id + ':' + p.spots.length).join(', ')})`);
