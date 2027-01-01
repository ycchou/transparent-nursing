#!/usr/bin/env python3
"""
替每家評鑑醫院產生獨立網頁 hospital-<代碼>.html（給搜尋引擎收錄與分享用）。

- 以（已破快取的）hospital.html 為樣板：<head> 改標題／描述／canonical／分享預覽／結構化資料；
  版面拿掉「選擇醫院」篩選區，換成醫院主卡、四格重點數字（護病比、護理人員部署時寫好；違規、分享由 JS 補），
  頁尾加分享邀請與同縣市醫院。設定 window.__HOSP_CODE，頁簽等互動功能照舊由 js/hospital.js 載入。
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
    by_code, all_by_code = {}, {}
    for h in load('data/hospitals-merged.json')['hospitals']:
        all_by_code.setdefault(h['code'], []).append(h)
        prev = by_code.get(h['code'])
        if not prev or len(h['name']) < len(prev['name']):
            by_code[h['code']] = h
    nr = {}
    for h in load('data/nurse-ratio.json')['hospitals']:
        nr.setdefault(h['code'], []).append(h)
    beds = {h['code']: h for h in load('data/hospital-beds.json')['hospitals']}
    # 共用代號的多院區（北市聯醫、耕莘…）：標頭用各院區名稱的共同前綴＝母院名（與 js/hospital-data.js 一致），
    # 不用任一分院的名稱、地址；各院區地址・電話另列，順序依衛福部登記（第一個是主院區）
    for code, lst in all_by_code.items():
        if len(lst) < 2:
            continue
        base = re.sub(r'[·・\-\s]+$', '', os.path.commonprefix([x['name'] for x in lst])).strip()
        if len(base) < 4:
            continue
        zones = [re.sub(r'院區$', '', z.get('name') or '') for z in (beds.get(code) or {}).get('zones', [])]
        def rank(x, base=base, zones=zones):
            b = re.sub(r'院區.*$', '', x['name'][len(base):])
            i = next((k for k, z in enumerate(zones) if z and (z.startswith(b) or b.startswith(z))), len(zones))
            return i
        lst = sorted(lst, key=rank)
        by_code[code] = {**by_code[code], 'name': base, 'address': '', 'phone': '',
                         'branches': [{'name': x['name'][len(base):] or x['name'], 'address': x.get('address') or '',
                                       'phone': x.get('phone') or ''} for x in lst]}
    merged = list(by_code.values())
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
    """各院區「護產」實際執業人數加總：(最新人數, 最新月份, 12 個月前人數或 None)。"""
    total, prev, month, has_prev = 0, 0, None, True
    for p in pfiles:
        try:
            with open(p, encoding='utf-8') as f:
                d = json.load(f)
            i = d['categories'].index('護產')
            total += int(d['actual'][-1][i])
            month = max(month or '', d['months'][-1])
            if len(d['actual']) > 12:
                prev += int(d['actual'][-13][i])
            else:
                has_prev = False
        except Exception:
            continue
    if not total:
        return None
    return total, month, (prev if has_prev and prev else None)


def over_months(entries, std, n=12):
    """主院區最近 n 個有資料的月份裡，超過法定標準的月份：([(月份, [(班別, 值, 標準)])], 檢查月數)。"""
    if not entries or not std:
        return [], 0
    main = sorted(entries, key=lambda e: (e.get('branch') or '') != '')[0]
    hist = main.get('history') or {}
    ms = [m for m in sorted(hist, reverse=True)
          if hist[m] and all(hist[m].get(k) is not None for k in ('day', 'eve', 'night'))][:n]
    out = []
    for m in ms:
        bad = [(lab, hist[m][k], sv) for lab, k, sv in (('白班', 'day', std[0]), ('小夜', 'eve', std[1]), ('大夜', 'night', std[2]))
               if hist[m][k] > sv]
        if bad:
            out.append((m, bad))
    return out, len(ms)


def fmt_ratio(x):
    return f'{x:.1f}'.rstrip('0').rstrip('.')


LEVEL_SLUG = {'醫學中心': 'mc', '區域醫院': 'rg', '地區醫院': 'dt'}


def similar_hospitals(code, data, index):
    """同縣市、同層級的其他醫院（最多 6 家；有護病比資料的優先）；不足時補同縣市其他層級。"""
    h = data['hosp']
    city, level = h.get('city'), h.get('level')
    if not city:
        return []
    def key(x):
        return (not x[1]['nr'], x[1]['hosp'].get('shortName') or x[1]['hosp']['name'])
    same = sorted([x for x in index if x[0] != code and x[1]['hosp'].get('city') == city and x[1]['hosp'].get('level') == level], key=key)
    other = sorted([x for x in index if x[0] != code and x[1]['hosp'].get('city') == city and x[1]['hosp'].get('level') != level], key=key)
    return (same + other)[:6]


def tile(label, val, sub, goto, extra_cls='', tid=''):
    idattr = f' id="{tid}"' if tid else ''
    return (f'<a class="hp-kpi{extra_cls}"{idattr} href="#hosp-tabs" data-hp-goto="{goto}">'
            f'<span class="hp-kpi-label">{label}</span><span class="hp-kpi-val">{val}</span>'
            f'<span class="hp-kpi-sub">{sub}</span></a>')


def build_page(tpl, code, data, index):
    e = html.escape
    h = data['hosp']
    name = h['name']
    short = h.get('shortName') or name
    level = h.get('level') or ''
    city = h.get('city') or ''
    std, start = STANDARDS.get(level, (None, None))
    where = '・'.join(x for x in (level, city) if x)
    url = SITE + page_name(code)
    desc_parts = []

    # ── 護病比格 ──
    lr = latest_ratio(data['nr'])
    if lr:
        m, v = lr
        trip = f"白班 1:{fmt_ratio(v['day'])}、小夜 1:{fmt_ratio(v['eve'])}、大夜 1:{fmt_ratio(v['night'])}"
        cells, over = [], []
        for i, (label, full, key) in enumerate((('白', '白班', 'day'), ('小夜', '小夜', 'eve'), ('大夜', '大夜', 'night'))):
            sv = std[i] if std else None
            bad = sv is not None and v[key] > sv
            if bad:
                over.append(full)
            state = ' is-bad' if bad else (' is-ok' if sv else '')
            cells.append(f'<span class="hp-shift{state}"><small>{label}</small>1:{fmt_ratio(v[key])}</span>')
        verdict = ('三班都在法定標準內' if not over else f"{'、'.join(over)}超過法定標準") if std else ''
        nr_tile = tile('三班護病比' + (' <span class="hp-over-badge">超標</span>' if over else ''),
                       f'<span class="hp-shifts">{"".join(cells)}</span>',
                       roc_month(m) + (f'・{verdict}' if verdict else ''), 'nr', ' is-bad' if over else '')
        desc_parts.append(f'{roc_month(m)}三班護病比 {trip}' + (f'（{verdict}）' if verdict else ''))
    else:
        nr_tile = tile('三班護病比', '—', '無健保 VPN 登錄資料', 'nr')

    # ── 護理人員格 ──
    nc = nurse_count(data['personnel'])
    if nc:
        total, month, prev = nc
        trend = ''
        if prev:
            d = total - prev
            arrow, cls = ('↑', 'up') if d > 0 else (('↓', 'down') if d < 0 else ('→', ''))
            trend = f'<span class="hp-trend {cls}">{arrow} {abs(d):,}</span>'
        pm_tile = tile('護理人員', f'{total:,}<small> 人</small>{trend}',
                       roc_month(month) + ('・與一年前比' if prev else ''), 'pm')
        desc_parts.append(f'護理人員 {total:,} 人')
    else:
        pm_tile = tile('護理人員', '—', '無醫事人力監測資料', 'pm')

    # ── 超標警示：近 12 個月有任何一個月超過法定標準才顯示 ──
    alert = ''
    bad_months, checked = over_months(data['nr'], std)
    if bad_months:
        lm, lb = bad_months[0]
        detail = '、'.join(f'{lab} 1:{fmt_ratio(val)}（標準 1:{sv}）' for lab, val, sv in lb)
        alert = (f'<a class="hp-alert" href="#hosp-tabs" data-hp-goto="nr"><span class="hp-alert-ico" data-icon="alert-triangle" data-size="18"></span>'
                 f'<span><strong>最近 {checked} 個月的登錄資料中，有 {len(bad_months)} 個月三班護病比超過法定標準</strong>'
                 f'<br><small>最近一次：{roc_month(lm)} {detail}</small></span></a>')
        desc_parts.append(f'最近 {checked} 個月資料中有 {len(bad_months)} 個月超過法定標準')

    vi_tile = tile('違規紀錄', '…', '勞檢・性平・職安，載入中', 'vi', tid='hp-kpi-vi')
    pf_tile = tile('平台分享', '…', '載入中', 'pf', tid='hp-kpi-pf')

    # ── 主卡 ──
    info = [f'機構代號 {e(code)}']
    if h.get('address'):
        info.append(e(h['address']))
    if h.get('phone'):
        info.append(f'電話 {e(h["phone"])}')
    for b in h.get('branches') or []:
        info.append(f'<strong>{e(b["name"])}</strong>：' + '・'.join(e(x) for x in (b['address'], b['phone'] and f'電話 {b["phone"]}') if x))
    badges = ''
    if level:
        badges += f'<span class="nurse-level-badge nurse-level-{LEVEL_SLUG.get(level, "dt")}">{e(level)}</span>'
    if city:
        badges += f'<span class="nurse-city-badge">{e(city)}</span>'
    fullname = f'<div class="hp-fullname">{e(name)}</div>' if short != name else ''
    hero = f'''<!-- 醫院主卡（獨立網頁） -->
        <div class="hp-hero">
          <div class="hp-hero-main">
            <div class="hp-badges">{badges}</div>
            <h1 class="hp-name">{e(short)}</h1>
            {fullname}
            <details class="hp-info"><summary>{'各院區地址・電話' if h.get('branches') else '地址・電話・機構代號'}</summary><div>{'<br>'.join(info)}</div></details>
          </div>
          <div class="hosp-head-actions hp-actions">
            <button id="hosp-follow-btn" class="btn btn-secondary hosp-follow-btn" type="button" aria-pressed="false">
              <span data-icon="bell" data-size="14" style="vertical-align:middle;"></span> <span class="btn-label">追蹤</span>
            </button>
            <button id="hosp-share-btn" class="btn btn-secondary" type="button">
              <span data-icon="share" data-size="14" style="vertical-align:middle;"></span> <span class="btn-label">分享</span>
            </button>
          </div>
        </div>
        <div class="hp-kpis">{nr_tile}{pm_tile}{vi_tile}{pf_tile}</div>
        {alert}

        '''

    # ── 頁尾：分享邀請＋同區醫院 ──
    sims = similar_hospitals(code, data, index)
    sim_html = ''
    if sims:
        items = ''.join(
            f'<a class="hp-sim" href="{page_name(c)}"><span class="hp-sim-name">{e(d["hosp"].get("shortName") or d["hosp"]["name"])}</span>'
            f'<span class="hp-sim-meta">{e(d["hosp"].get("level") or "")}</span></a>' for c, d in sims)
        sim_html = (f'<div class="hp-similar"><h2 class="hp-h2">{e(city)}的其他醫院</h2><div class="hp-sim-grid">{items}</div>'
                    f'<a class="link hp-more" href="hospital.html">查看全部醫院 →</a></div>')
    footer = f'''
      <div class="hp-cta">
        <div><h2 class="hp-h2">在{e(short)}工作過？</h2>
          <p>匿名分享你的薪資、護病比與工作氣氛，讓下一位護理師選擇前看得到真實情況。</p></div>
        <a class="btn btn-primary" href="participate.html">匿名分享我的經驗</a>
      </div>
      {sim_html}
'''

    desc = f'{name}（{where}）' + ('：' + '；'.join(desc_parts) if desc_parts else '') + \
           '。另可查看護理人力、病床、財報、勞檢／性平／職安違規紀錄與護理師匿名分享。'
    title = f'{short} 護病比、護理人力與違規紀錄 — 護理職場透明化運動'

    s = tpl

    def must(pattern, repl):
        nonlocal s
        s, n = re.subn(pattern, repl if callable(repl) else (lambda m: repl), s, count=1, flags=re.S)
        assert n == 1, f'hospital.html 樣板找不到：{pattern[:50]}'

    must(r'<title>[^<]*</title>', f'<title>{e(title)}</title>')
    must(r'(<meta name="description" content=")[^"]*(")', lambda m: m.group(1) + e(desc) + m.group(2))
    must(r'(<link rel="canonical" href=")[^"]*(")', lambda m: m.group(1) + url + m.group(2))
    must(r'(<meta property="og:url" content=")[^"]*(")', lambda m: m.group(1) + url + m.group(2))
    must(r'(<meta property="og:title" content=")[^"]*(")', lambda m: m.group(1) + e(title) + m.group(2))
    must(r'(<meta name="twitter:title" content=")[^"]*(")', lambda m: m.group(1) + e(title) + m.group(2))
    must(r'(<meta property="og:description" content=")[^"]*(")', lambda m: m.group(1) + e(desc) + m.group(2))
    must(r'(<meta name="twitter:description" content=")[^"]*(")', lambda m: m.group(1) + e(desc) + m.group(2))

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
    must(r'<script type="application/ld\+json">.*?</script>', ld_html)

    # 版面：頁首換成麵包屑；拿掉選擇醫院區與提示卡；詳細資料直接顯示；標頭換成主卡＋重點數字
    must(r'<section class="page-head">.*?</section>',
         f'''<section class="hp-top"><div class="container">
      <nav class="hp-crumb" aria-label="導覽"><a href="hospital.html" class="hp-back">← 查其他醫院</a>
        <span class="hp-crumb-path"><a href="hospital.html">機構總覽</a> › {e(short)}</span></nav>
    </div></section>''')
    must(r'<!-- 醫院選擇區 -->\s*<section.*?</section>\s*', '')
    must(r'<div id="hospital-placeholder".*?</div>\s*</div>\s*', '')
    must(r'<div id="hospital-detail" hidden>', '<div id="hospital-detail" class="hp">')
    must(r'<!-- 機構標頭 -->.*?(?=<!-- 子頁簽)', hero)
    must(r'(\s*</div>\s*</div>\s*</section>\s*<div id="app-footer">)', lambda m: footer + m.group(1))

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
    index = hospital_entries()
    for code, data in index:
        with open(os.path.join(dest, page_name(code)), 'w', encoding='utf-8') as f:
            f.write(build_page(tpl, code, data, index))
        n += 1
    print(f'✔ 醫院獨立網頁 {n} 頁 → {os.path.relpath(dest, ROOT)}/hospital-<代碼>.html')


if __name__ == '__main__':
    main()
