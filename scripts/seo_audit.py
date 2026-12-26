from pathlib import Path
from html.parser import HTMLParser
import json
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit, unquote

BASE = 'https://aleksnvkvc-cell.github.io/duotim/'
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta = {}
        self.canonical = []
        self.h1 = 0
        self.title = ''
        self.in_head = False
        self.in_title = False
        self.in_json = False
        self.data = ''
        self.links = []
        self.images = []
        self.ids = []
        self.lang = ''
        self.viewport = ''
        self.structured = []
        self.styles = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a: self.ids.append(a['id'])
        if tag == 'html': self.lang = a.get('lang', '')
        if tag == 'link' and a.get('rel') == 'stylesheet': self.styles.append(a.get('href', ''))
        if tag == 'meta':
            self.meta[a.get('name', a.get('property', ''))] = a.get('content', '')
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonical.append(a.get('href'))
        if tag == 'h1': self.h1 += 1
        if tag == 'head': self.in_head = True
        if tag == 'title' and self.in_head: self.in_title = True
        if tag == 'script' and a.get('type') == 'application/ld+json':
            self.in_json = True
            self.data = ''
        if tag == 'a' and a.get('href'): self.links.append(a['href'])
        if tag == 'img': self.images.append(a)
    def handle_data(self, data):
        if self.in_title: self.title += data
        if self.in_json: self.data += data
    def handle_endtag(self, tag):
        if tag == 'head': self.in_head = False
        if tag == 'title' and self.in_head: self.in_title = False
        if tag == 'script' and self.in_json:
            self.structured.append(json.loads(self.data))
            self.in_json = False

SITEMAP_NS = {'sm': 'http://www.sitemaps.org/schemas/sitemap/0.9', 'image': 'http://www.google.com/schemas/sitemap-image/1.1'}
sitemap = ET.parse('sitemap.xml')
urls = {loc.text for loc in sitemap.findall('sm:url/sm:loc', SITEMAP_NS)}
titles, descriptions, expected = set(), set(), set()
errors = []
parsed = {}
for f in Path('.').glob('*.html'):
    p = Page()
    p.feed(f.read_text(encoding='utf-8'))
    parsed[f.name] = p
for f in sorted(Path('.').glob('*.html')):
    p = parsed[f.name]
    if 'noindex' in p.meta.get('robots',''): continue
    url = BASE + ('' if f.name == 'index.html' else f.name)
    expected.add(url)
    def check(ok, msg):
        if not ok: errors.append(f'{f}: {msg}')
    check(p.canonical == [url], 'canonical mismatch')
    check(p.h1 == 1, 'expected one H1')
    check(p.lang == 'sr-Latn', 'expected Serbian Latin document language')
    check('width=device-width' in p.meta.get('viewport',''), 'mobile viewport missing')
    check('user-scalable=no' not in p.meta.get('viewport',''), 'zoom disabled')
    check(len(p.ids) == len(set(p.ids)), 'duplicate fragment IDs')
    check(any('responsive-refinements.css' in url for url in p.styles), 'responsive layer missing')
    check(bool(p.title.strip()) and p.title not in titles, 'missing or duplicate title')
    d = p.meta.get('description','')
    check(bool(d) and d not in descriptions, 'missing or duplicate description')
    check(p.meta.get('og:title') == p.title, 'Open Graph title mismatch')
    check(p.meta.get('twitter:title') == p.title, 'Twitter title mismatch')
    check(p.meta.get('og:url') == url, 'Open Graph URL mismatch')
    check(p.meta.get('og:description') == d, 'Open Graph description mismatch')
    check(p.meta.get('twitter:description') == d, 'Twitter description mismatch')
    for doc in p.structured:
        for node in doc.get('@graph', []):
            if node.get('@id','').endswith('#webpage'):
                check(node.get('url') == url and node.get('description') == d, 'WebPage schema mismatch')
    titles.add(p.title)
    descriptions.add(d)
    for a in p.images:
        check('alt' in a, 'image missing alt attribute')
        src = a.get('src', '')
        if src.startswith('assets/'):
            check(Path(unquote(urlsplit(src).path)).is_file(), 'missing image: '+src)
            check(bool(a.get('width')) and bool(a.get('height')), 'missing image dimensions: '+src)
        for attr in ['data-gallery-src', 'data-carousel-src']:
            deferred = a.get(attr)
            if deferred:
                check(Path(unquote(urlsplit(deferred).path)).is_file(), 'missing deferred image: '+deferred)
                check(bool(a.get('alt')) and bool(a.get('width')) and bool(a.get('height')), 'deferred image lacks alt/dimensions: '+deferred)
                check('lazy' == a.get('loading'), 'deferred image should be lazy loaded: '+deferred)
                image_urls = {loc.text for loc in sitemap.findall('sm:url/image:image/image:loc', SITEMAP_NS)}
                check(BASE + deferred in image_urls, 'deferred image absent from sitemap: '+deferred)
        for candidate in (a.get('srcset','') + ',' + a.get('data-carousel-srcset','')).split(','):
            candidate = candidate.strip()
            if candidate:
                asset = candidate.split()[0]
                if asset.startswith('assets/'):
                    check(Path(unquote(urlsplit(asset).path)).is_file(), 'missing srcset asset: '+asset)
    gallery_sources = {a.get('data-gallery-src') for a in p.images if a.get('data-gallery-src')}
    native_sources = {a.get('src') for a in p.images if a.get('src')}
    check(gallery_sources <= native_sources, 'gallery missing no-JS image fallback')
    for href in p.links:
        u = urlsplit(href)
        if not u.scheme and not u.netloc and u.path and not u.path.startswith('/'):
            check(Path(unquote(u.path)).exists(), 'broken local link: '+href)
        if not u.scheme and not u.netloc and u.fragment:
            target = unquote(u.path) or f.name
            if target in ('.', './'): target = 'index.html'
            if target in parsed:
                check(unquote(u.fragment) in parsed[target].ids, 'broken fragment: '+href)
for image in sitemap.findall('sm:url/image:image/image:loc', SITEMAP_NS):
    if not image.text or not image.text.startswith(BASE) or not Path(unquote(image.text.removeprefix(BASE))).is_file():
        errors.append('Invalid image sitemap asset: '+str(image.text))
if urls != expected: errors.append('Sitemap does not match indexable pages')

# Local relevance must be visible and consistent; never fabricate branch addresses.
local_path = Path('okolna-sela.html').read_text(encoding='utf-8')
for fragment, place in [('zabari', 'Žabari'), ('pozarevac', 'Požarevac'), ('veliko-gradiste', 'Veliko Gradište')]:
    if fragment not in parsed['okolna-sela.html'].ids or place not in local_path:
        errors.append('Missing local service section: '+place)
for page_name in ['index.html', 'kontakt.html']:
    entities = [doc for doc in parsed[page_name].structured if doc.get('@type') == 'HomeAndConstructionBusiness']
    if len(entities) != 1:
        errors.append(page_name+': missing or duplicate business entity')
        continue
    entity = entities[0]
    areas = {a.get('name') for a in entity.get('areaServed', [])}
    if not {'Opština Žabari', 'Požarevac', 'Veliko Gradište'} <= areas:
        errors.append(page_name+': missing priority service areas')
    if entity.get('address', {}).get('addressLocality') != 'Vlaški Do':
        errors.append(page_name+': unexpected business location')
if parsed['index.html'].structured[0] != parsed['kontakt.html'].structured[0]:
    errors.append('Business entity differs between homepage and contact page')

if errors: raise SystemExit('\n'.join(errors))
print(f'SEO checks passed for {len(expected)} pages')
