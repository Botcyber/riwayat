#!/usr/bin/env python3
"""Build the روايات site: download public-domain texts, write _site/."""
import json, os, re, gzip, sys, time, zipfile, urllib.request, urllib.parse, concurrent.futures
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, '_site')
UA = {'User-Agent': 'KhizantiLibraryBuilder/1.1 (https://github.com/Botcyber/riwayat; library curation) python-urllib'}
UA_CHROME = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36'}

def get(url, timeout=60, tries=6):
    """Fetch with backoff; Wikimedia rate-limits (429) need a long pause."""
    last = None
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read()
        except urllib.error.HTTPError as e:
            last = e
            time.sleep(20 * (i + 1) if e.code in (429, 503) else 2 + 3 * i)
        except Exception as e:
            last = e
            time.sleep(2 + 3 * i)
    raise last

def clean_gutenberg(t):
    t = t.replace('\r\n', '\n')
    m = re.search(r'\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK.*?\*\*\*', t, re.I)
    if m: t = t[m.end():]
    m = re.search(r'\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK', t, re.I)
    if m: t = t[:m.start()]
    return t.strip()

def fetch_en(b):
    bid = b['src']
    for url in ('https://www.gutenberg.org/cache/epub/%s/pg%s.txt' % (bid, bid),
                'https://www.gutenberg.org/files/%s/%s-0.txt' % (bid, bid),
                'https://www.gutenberg.org/files/%s/%s.txt' % (bid, bid)):
        try:
            raw = get(url)
            try: t = raw.decode('utf-8')
            except UnicodeDecodeError: t = raw.decode('latin-1')
            t = clean_gutenberg(t)
            if len(t) > 2000: return t
        except Exception:
            continue
    raise RuntimeError('gutenberg fetch failed for %s' % bid)

class _Text(HTMLParser):
    def __init__(s):
        super().__init__(); s.out = []; s.skip = 0
    def handle_starttag(s, tag, attrs):
        if tag in ('script', 'style', 'sup', 'table'): s.skip += 1
        if tag in ('p', 'div', 'br', 'h1', 'h2', 'h3', 'h4', 'li', 'tr'): s.out.append('\n')
    def handle_endtag(s, tag):
        if tag in ('script', 'style', 'sup', 'table') and s.skip: s.skip -= 1
        if tag in ('p', 'div', 'h1', 'h2', 'h3', 'h4', 'li'): s.out.append('\n')
    def handle_data(s, d):
        if not s.skip: s.out.append(d)

def ws_api(params):
    params = dict(params)
    params.setdefault('maxlag', '5')
    url = 'https://ar.wikisource.org/w/api.php?' + urllib.parse.urlencode(params)
    return json.loads(get(url, timeout=90))

def ar_to_text(html):
    p = _Text(); p.feed(html)
    t = ''.join(p.out)
    t = re.sub(r'[ \t\u00a0]+', ' ', t)
    return re.sub(r'\n\s*\n+', '\n\n', t).strip()

def fetch_ar(b):
    """Arabic book from ar.wikisource: the page itself, then its subpages
    (Wikisource splits long works as '<book>/<part>')."""
    page = b['src']
    parts = []
    total = 0
    def add(t):
        nonlocal total
        if t:
            parts.append(t); total += len(t)
    r = ws_api({'action': 'parse', 'page': page, 'prop': 'text|links', 'format': 'json',
                'formatversion': 2, 'redirects': 1})
    if 'parse' not in r: raise RuntimeError('wikisource page missing: %s' % page)
    add(ar_to_text(r['parse']['text']))
    links = [l.get('title', '') for l in r['parse'].get('links', []) if l.get('ns') == 0]
    if total < 40000:
        ap = []
        try:
            rr = ws_api({'action': 'query', 'list': 'allpages', 'apprefix': page,
                         'apnamespace': '0', 'aplimit': '500', 'format': 'json', 'formatversion': 2})
            ap = [x['title'] for x in rr['query']['allpages']]
        except Exception:
            pass
        subs = [x for x in dict.fromkeys(links + ap) if x != page and x.startswith(page)][:70]
        for sub in subs:
            if total > 3000000: break
            try:
                rr2 = ws_api({'action': 'parse', 'page': sub, 'prop': 'text', 'format': 'json',
                              'formatversion': 2, 'redirects': 1})
                if 'parse' in rr2: add(ar_to_text(rr2['parse']['text']))
            except Exception:
                pass
    return re.sub(r'\n{3,}', '\n\n', '\n\n'.join(parts)).strip()

FONTS = [
    ('Amiri:wght@400;700', 'amiri'),
    ('Cairo:wght@400;700', 'cairo'),
]

def fetch_fonts(dest):
    os.makedirs(dest, exist_ok=True)
    for family, out in FONTS:
        try:
            css = urllib.request.urlopen(urllib.request.Request('https://fonts.googleapis.com/css2?family=%s&display=swap' % family, headers=UA_CHROME), timeout=40).read().decode()
        except Exception:
            continue
        for body in re.findall(r'@font-face\s*{(.*?)}', css, re.S):
            m = re.search(r'url\((https://[^)]+\.woff2)\)', body)
            w = re.search(r'font-weight:\s*(\d+)', body)
            ur = re.search(r'unicode-range:([^;]+)', body)
            if not m or not ur: continue
            sub = 'arabic' if '0600' in ur.group(1) else ('latin' if 'U+0000' in ur.group(1) else None)
            if not sub: continue
            weight = 'regular' if (w and w.group(1) == '400') else 'bold'
            try:
                data = urllib.request.urlopen(urllib.request.Request(m.group(1), headers=UA_CHROME), timeout=40).read()
                open(os.path.join(dest, '%s-%s-%s.woff2' % (out, weight, sub)), 'wb').write(data)
            except Exception:
                pass

_arch = None

def archived(b):
    """Pre-fetched Arabic text committed to the repo as books_ar_part*.zip, so the
    build does not depend on Wikisource rate limits."""
    global _arch
    if _arch is None:
        _arch = {}
        for i in range(1, 10):
            p = os.path.join(ROOT, 'books_ar_part%d.zip' % i)
            if not os.path.exists(p):
                continue
            try:
                with zipfile.ZipFile(p) as z:
                    for name in z.namelist():
                        _arch[name] = z.read(name)
            except Exception as e:
                print('archive part %d failed: %s' % (i, e), file=sys.stderr)
    name = b['id'] + '.txt.gz'
    if name not in _arch:
        return None
    try:
        return gzip.decompress(_arch[name]).decode('utf-8')
    except Exception:
        return None

def main():
    books = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))['books']
    for d in ('books', 'assets'):
        os.makedirs(os.path.join(OUT, d), exist_ok=True)
    for f in ('index.html', 'styles.css', 'app.js', 'account.js', 'manifest.webmanifest', 'riwayat.apk', 'khizanti.apk'):
        p = os.path.join(ROOT, f)
        if os.path.exists(p):
            open(os.path.join(OUT, f), 'wb').write(open(p, 'rb').read())
    fetch_fonts(os.path.join(OUT, 'assets'))

    out_books = []
    def work(b):
        try:
            text = archived(b) if b['l'] == 'ar' else None
            if not text:
                text = fetch_en(b) if b['l'] == 'en' else fetch_ar(b)
        except Exception as e:
            print('SKIP', b['id'], e, file=sys.stderr); return None
        gz = os.path.join(OUT, 'books', b['id'] + '.txt.gz')
        with gzip.open(gz, 'wb', compresslevel=9) as fh:
            fh.write(text.encode('utf-8'))
        words = len(text.split())
        return {'id': b['id'], 't': b['t'], 'a': b['a'], 'l': b['l'], 'y': b.get('y', ''),
                'c': b.get('c', []), 'f': 'books/%s.txt.gz' % b['id'], 'w': words,
                'r': b.get('r', 900), 'd': b.get('d', ''),
                'cv': b.get('cv') or (('https://www.gutenberg.org/cache/epub/%s/pg%s.cover.medium.jpg'
                                       % (b['src'], b['src'])) if b['l'] == 'en' else '')}

    english = [b for b in books if b['l'] == 'en']
    arabic = [b for b in books if b['l'] != 'en']
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        for r in ex.map(work, english):
            if r: out_books.append(r)
    # Wikisource throttles shared CI addresses hard, so the Arabic pass is bounded:
    # whatever does not finish inside the budget is skipped rather than stalling the deploy.
    budget = float(os.environ.get('AR_BUDGET_SECONDS', '900'))
    deadline = time.time() + budget
    for b in arabic:
        if time.time() > deadline:
            print('SKIP %s budget exhausted' % b['id'], file=sys.stderr)
            continue
        r = work(b)
        if r: out_books.append(r)
        time.sleep(0.3)
    out_books.sort(key=lambda x: (x['r'], x['t']))
    json.dump({'count': len(out_books), 'books': out_books},
              open(os.path.join(OUT, 'books.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print('built %d books into %s' % (len(out_books), OUT))

if __name__ == '__main__':
    main()
