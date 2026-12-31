#!/usr/bin/env python3
"""
替每家評鑑醫院產生獨立網頁 hospital-<代碼>.html（給搜尋引擎收錄與分享用）。

- 以（已破快取的）hospital.html 為樣板，只改 <head> 的標題／描述／canonical／分享預覽／結構化資料，
  頁首換成該院名稱與重點摘要，並設定 window.__HOSP_CODE，其餘互動功能照舊由 js/hospital.js 載入。
- 只在部署時產生（tools/build-site.py 呼叫，輸出到 _site/），不進版控，避免 repo 多出幾百個檔案。
- 網址清單同時供 tools/build-sitemap.py 使用（hospital_entries()）。

用法：python tools/build-hospital-pages.py [輸出資料夾，預設 _site]
"""
import glob
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://transparent-nursing.org.tw/'

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

# 三班護病比法定標準與上路日（與 js/nurse-ratio-view.js STANDARDS 一致）
STANDARDS = {
    '醫學中心': ((6, 9, 11), '2027 年 5 月 1 日'),
    '區域醫院': ((7, 11, 13), '2028 年 1 月 1 日'),
    '地區醫院': ((10, 13, 15), '2028 年 5 月 1 日'),
}


def load(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return json.load(f)


def page_name(code):
    return f'hospital-{code}.html'


def roc_month(m):
    return f'{int(m[:3])} 年 {int(m[3:])} 月'


def hospital_entries():
    """回傳 [(code, 資料 dict)]；資料含 sitemap 指紋需要的原始片段。"""
    # 同一代碼多院區（例：臺北市立聯合醫院）只做一頁，取名稱最短者——與 js/hospital-data.js 的 byCode 一致
    by_code = {}
    for h in load('data/hospitals-merged.json')['hospitals']:
        prev = by_code.get(h['code'])
        if not prev or len(h['name']) < len(prev['name']):
            by_code[h['code']] = h
    merged = list(by_code.values())
    nr = {}
    for h in load('data/nurse-ratio.json')['hospitals']:
        nr.setdefault(h['code'], []).append(h)
    beds = {h['code']: h for h in load('data/hospital-beds.json')['hospitals']}
    out = []
    for h in merged:
        code = h['code']
        pfiles = sorted(glob.glob(os.path.join(ROOT, 'data', 'personnel', f'{code}.json')) +
                        glob.glob(os.path.join(ROOT, 'data', 'personnel', f'{code}-*.json')))
        out.append((code, {'hosp': h, 'nr': nr.get(code, []), 'beds': beds.get(code), 'personnel': pfiles}))
    return out


def latest_ratio(entries):
    """主院區（branch 空白優先）最近一個有資料的月份。"""
    if not entries:
        return None
    main = sorted(entries, key=lambda e: (e.get('branch') or '') != '')[0]
    hist = main.get('history') or {}
    for m in sorted(hist, reverse=True):
        v = hist[m]
        if v and all(v.get(k) is not None for k in ('day', 'eve', 'night')):
            return m, v
    return None


def nurse_count(pfiles):
    """各院區最近一個月「護產」實際執業人數加總。"""
    total, month = 0, None
    for p in pfiles:
        try:
            with open(p, encoding='utf-8') as f:
                d = json.load(f)
            i = d['categories'].index('護產')
            total += int(d['actual'][-1][i])
            month = max(month or '', d['months'][-1])
        except Exception:
            continue
    return (total, month) if total else None


def fmt_ratio(x):
    return f'{x:.1f}'.rstrip('0').rstrip('.')


def build_page(tpl, code, data):
    h = data['hosp']
    name = h['name']
    short = h.get('shortName') or name
    level = h.get('level') or ''
    city = h.get('city') or ''
    std, start = STANDARDS.get(level, (None, None))

    facts = []        # 頁面上的重點摘要（HTML）
    desc_parts = []   # meta description（純文字）

    lr = latest_ratio(data['nr'])
    if lr:
        m, v = lr
        trip = f"白班 1:{fmt_ratio(v['day'])}、小夜 1:{fmt_ratio(v['eve'])}、大夜 1:{fmt_ratio(v['night'])}"
        over = []
        if std:
            for label, key, s in (('白班', 'day', std[0]), ('小夜', 'eve', std[1]), ('大夜', 'night', std[2])):
                if v[key] > s:
                    over.append(label)
        verdict = ''
        if std:
            verdict = '三班都在法定標準內' if not over else f"{'、'.join(over)}超過法定標準"
        facts.append(f'<li><strong>三班護病比（{roc_month(m)}）</strong>：{html.escape(trip)}'
                     + (f'；{verdict}' if verdict else '') + '</li>')
        desc_parts.append(f'{roc_month(m)}三班護病比 {trip}' + (f'（{verdict}）' if verdict else ''))
    if std:
        facts.append(f'<li><strong>法定標準（{html.escape(level)}）</strong>：白班 1:{std[0]}、小夜 1:{std[1]}、大夜 1:{std[2]}，{start}上路</li>')
    nc = nurse_count(data['personnel'])
    if nc:
        facts.append(f'<li><strong>護理人員</strong>：{nc[0]:,} 人（{roc_month(nc[1])}，衛福部醫事人力監測）</li>')
        desc_parts.append(f'護理人員 {nc[0]:,} 人')
    b = data['beds']
    if b and b.get('zones'):
        tb = sum(z.get('total') or 0 for z in b['zones'])
        if tb:
            facts.append(f'<li><strong>登記病床</strong>：{tb:,} 床</li>')
    if h.get('address'):
        facts.append(f'<li><strong>地址</strong>：{html.escape(h["address"])}</li>')

    where = '・'.join(x for x in (level, city) if x)
    desc = f'{name}（{where}）' + ('：' + '；'.join(desc_parts) if desc_parts else '') + \
           '。另可查看護理人力、病床、財報、勞檢／性平／職安違規紀錄與護理師匿名分享。'
    title = f'{short} 護病比、護理人力與違規紀錄 — 護理職場透明化運動'
    url = SITE + page_name(code)

    e = html.escape
    s = tpl
    s = re.sub(r'<title>[^<]*</title>', f'<title>{e(title)}</title>', s, count=1)
    s = re.sub(r'(<meta name="description" content=")[^"]*(")', lambda m: m.group(1) + e(desc) + m.group(2), s, count=1)
    s = re.sub(r'(<link rel="canonical" href=")[^"]*(")', lambda m: m.group(1) + url + m.group(2), s, count=1)
    s = re.sub(r'(<meta property="og:url" content=")[^"]*(")', lambda m: m.group(1) + url + m.group(2), s, count=1)
    for prop in ('og:title', 'twitter:title'):
        attr = 'property' if prop.startswith('og') else 'name'
        s = re.sub(rf'(<meta {attr}="{prop}" content=")[^"]*(")', lambda m: m.group(1) + e(title) + m.group(2), s, count=1)
    for prop in ('og:description', 'twitter:description'):
        attr = 'property' if prop.startswith('og') else 'name'
        s = re.sub(rf'(<meta {attr}="{prop}" content=")[^"]*(")', lambda m: m.group(1) + e(desc) + m.group(2), s, count=1)

    ld = {
        '@context': 'https://schema.org',
        '@graph': [
            {'@type': 'Hospital', '@id': url + '#hospital', 'name': name, 'url': url,
             **({'address': {'@type': 'PostalAddress', 'streetAddress': h['address'], 'addressRegion': city, 'addressCountry': 'TW'}} if h.get('address') else {}),
             **({'telephone': h['phone']} if h.get('phone') else {})},
            {'@type': 'BreadcrumbList', 'itemListElement': [
                {'@type': 'ListItem', 'position': 1, 'name': '首頁', 'item': SITE},
                {'@type': 'ListItem', 'position': 2, 'name': '機構總覽', 'item': SITE + 'hospital.html'},
                {'@type': 'ListItem', 'position': 3, 'name': name, 'item': url},
            ]},
        ],
    }
    ld_html = '<script type="application/ld+json">\n' + json.dumps(ld, ensure_ascii=False, indent=1).replace('</', '<\\/') + '\n  </script>'
    s, n = re.subn(r'<script type="application/ld\+json">.*?</script>', lambda m: ld_html, s, count=1, flags=re.S)
    assert n == 1, 'hospital.html 找不到 JSON-LD 區塊'

    head = f'''<section class="page-head">
    <div class="container">
      <span class="eyebrow">Hospital Profile</span>
      <h1 class="page-title">{e(name)}</h1>
      <p class="page-lede">{e(where)}{'' if not where else '。'}整合三班護病比、護理人力、財報、違規紀錄與護理師匿名分享。</p>
      {'<ul class="hosp-static-facts">' + ''.join(facts) + '</ul>' if facts else ''}
      <p class="page-source">資料來源：衛福部、健保署、勞動部公開資料與本平台匿名分享。<a href="hospital.html" class="link">查看其他醫院 →</a></p>
    </div>
  </section>'''
    s, n = re.subn(r'<section class="page-head">.*?</section>', lambda m: head, s, count=1, flags=re.S)
    assert n == 1, 'hospital.html 找不到 page-head 區塊'

    boot = f'<script>window.__HOSP_CODE = {json.dumps(code)};</script>\n  <script type="module">'
    assert s.count('<script type="module">') == 1, 'hospital.html 的 module script 不是唯一一個'
    s = s.replace('<script type="module">', boot, 1)
    return s


def main():
    dest = os.path.join(ROOT, sys.argv[1] if len(sys.argv) > 1 else '_site')
    tpl_path = os.path.join(dest, 'hospital.html')
    with open(tpl_path, encoding='utf-8') as f:
        tpl = f.read()
    n = 0
    for code, data in hospital_entries():
        with open(os.path.join(dest, page_name(code)), 'w', encoding='utf-8') as f:
            f.write(build_page(tpl, code, data))
        n += 1
    print(f'✔ 醫院獨立網頁 {n} 頁 → {os.path.relpath(dest, ROOT)}/hospital-<代碼>.html')


if __name__ == '__main__':
    main()
