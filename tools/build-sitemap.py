#!/usr/bin/env python3
"""
產生 sitemap.xml：列出所有可被索引的頁面，附上「內容真的有變」的 lastmod。

- 頁面來源：git 追蹤中的根目錄 *.html
- 排除：<meta name="robots" content="noindex…">，以及 canonical 指向別頁的頁面（舊網址轉址頁）
- 額外加入：同一頁不同內容的網址（EXTRA_URLS，例如違規紀錄的性平／職安分頁）
- lastmod：把 ?v= 破快取雜湊去掉後算內容指紋，指紋變了才更新日期，
  記在 data/sitemap-lastmod.json（要提交）。這樣只改了 JS 雜湊的頁面不會被誤報為「有更新」。
  頁面背後的資料檔（DATA_DEPS）有變，也算該頁更新。

用法：python tools/build-sitemap.py
"""
import datetime
import glob
import hashlib
import json
import os
import re
import subprocess
import sys
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://transparent-nursing.org.tw/'
STATE = os.path.join(ROOT, 'data', 'sitemap-lastmod.json')
OUT = os.path.join(ROOT, 'sitemap.xml')

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

# 同一個 HTML、不同 ?type= 顯示不同內容，各自 canonical 到自己（見 records.html）
EXTRA_URLS = {
    'records.html?type=gender': 'records.html',
    'records.html?type=osha': 'records.html',
}

# 頁面內容主要來自資料檔：資料更新也算頁面更新
DATA_DEPS = {
    'nurse-ratio.html': ['data/nurse-ratio.json'],
    'personnel.html': ['data/personnel-aggregate.json', 'data/personnel-index.json'],
    'financials.html': ['data/hospital-financials-list.json'],
    'hospital.html': ['data/hospitals-merged.json', 'data/nurse-ratio.json', 'data/personnel-index.json', 'data/hospital-beds.json'],
    'stats.html': ['data/official-stats.json'],
}

V_HASH = re.compile(r'\?v=[0-9a-f]+')
NOINDEX = re.compile(r'<meta\s+name="robots"\s+content="[^"]*noindex', re.I)
CANON = re.compile(r'<link\s+rel="canonical"\s+href="([^"]+)"', re.I)


def tracked_pages():
    try:
        out = subprocess.run(['git', 'ls-files', '*.html'], cwd=ROOT, capture_output=True, text=True, check=True).stdout
        return sorted(p for p in out.split() if '/' not in p)
    except Exception:
        return sorted(os.path.basename(p) for p in glob.glob(os.path.join(ROOT, '*.html')))


def fingerprint(paths):
    h = hashlib.sha256()
    for p in paths:
        fp = os.path.join(ROOT, p)
        if not os.path.exists(fp):
            continue
        with open(fp, 'rb') as f:
            data = f.read()
        if p.endswith('.json'):
            # 資料檔的 generatedAt 時間戳不算內容變動
            data = re.sub(rb'"generatedAt"\s*:\s*"[^"]*"', b'', data)
        else:
            data = V_HASH.sub('', data.decode('utf-8', 'replace')).encode('utf-8')
        h.update(p.encode() + b'\0' + data)
    return h.hexdigest()[:16]


def hospital_urls():
    """每家醫院的獨立網頁（tools/build-hospital-pages.py 部署時產生）：[(網址, 指紋來源)]"""
    import importlib.util
    spec = importlib.util.spec_from_file_location('hp', os.path.join(ROOT, 'tools', 'build-hospital-pages.py'))
    hp = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(hp)
    out = []
    for code, d in hp.hospital_entries():
        blob = json.dumps([d['hosp'], d['nr'], d['beds']], ensure_ascii=False, sort_keys=True)
        out.append((hp.page_name(code), blob, d['personnel']))
    return out


def main():
    today = datetime.date.today().isoformat()
    try:
        with open(STATE, encoding='utf-8') as f:
            state = json.load(f)
    except (FileNotFoundError, ValueError):
        state = {}

    urls = []  # (path, source html)
    for page in tracked_pages():
        with open(os.path.join(ROOT, page), encoding='utf-8', errors='replace') as f:
            html = f.read()
        if NOINDEX.search(html):
            continue
        m = CANON.search(html)
        if m:
            target = m.group(1).replace(SITE, '')
            if target == '':
                target = 'index.html'
            if target != page:
                continue  # 舊網址／轉址頁：canonical 指向別頁，不列
        urls.append((page, page))
    for u, src in EXTRA_URLS.items():
        urls.append((u, src))

    new_state = {}
    for u, src in urls:
        fp = fingerprint([src] + DATA_DEPS.get(src, []))
        old = state.get(u)
        date = old[1] if old and old[0] == fp else today
        new_state[u] = [fp, date]

    # 醫院獨立網頁：該院資料（總表、護病比、病床、人力檔）或樣板 hospital.html 變了才更新日期
    tpl_fp = fingerprint(['hospital.html', 'tools/build-hospital-pages.py'])
    for u, blob, pfiles in hospital_urls():
        h = hashlib.sha256((tpl_fp + blob).encode('utf-8'))
        h.update(fingerprint([os.path.relpath(p, ROOT) for p in pfiles]).encode())
        fp = h.hexdigest()[:16]
        old = state.get(u)
        new_state[u] = [fp, old[1] if old and old[0] == fp else today]
        urls.append((u, None))

    def loc(u):
        return SITE if u == 'index.html' else SITE + u

    order = sorted(urls, key=lambda x: (x[0] != 'index.html', x[0]))
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<!-- 由 tools/build-sitemap.py 自動產生，請勿手改 -->',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u, _ in order:
        lines.append(f'  <url><loc>{escape(loc(u))}</loc><lastmod>{new_state[u][1]}</lastmod></url>')
    lines.append('</urlset>')
    xml = '\n'.join(lines) + '\n'

    changed = False
    old_xml = open(OUT, encoding='utf-8').read() if os.path.exists(OUT) else ''
    if xml != old_xml:
        with open(OUT, 'w', encoding='utf-8') as f:
            f.write(xml)
        changed = True
    if new_state != state:
        with open(STATE, 'w', encoding='utf-8') as f:
            json.dump(new_state, f, ensure_ascii=False, indent=1, sort_keys=True)
            f.write('\n')
    print(f'sitemap.xml：{len(urls)} 個網址' + ('（已更新）' if changed else '（無變動）'))


if __name__ == '__main__':
    main()
