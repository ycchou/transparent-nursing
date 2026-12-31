#!/usr/bin/env python3
"""診所清單（表單「機構名稱」選診所時的自動建議）→ data/clinics.json

主要來源：健保署開放資料「特約診所」（特約類別 4＝基層院所），有機構代碼，可自動更新。
  只收：合約未到期（終止合約或歇業日期 ≥ 今天）、排除醫院／中醫醫院／精神科醫院／病理中心。
補充來源：data/manual/clinics-mohw.json（衛福部醫事機構查詢，含沒有健保特約的自費診所；
  tools/extract-mohw-clinics.py 產生）。健保署沒有的（名稱＋縣市對不到）才補進來，沒有代碼。

健保署下載失敗時保留既有的 data/clinics.json 不動（exit 1，由呼叫端記警告）。
由 tools/update-data.py（本機 cron 每 5 天）與 tools/build-all.py --fetch 執行。
"""
import csv
import io
import json
import os
import re
import subprocess
import sys
import time
from datetime import date, datetime

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'clinics.json')
MOHW = os.path.join(ROOT, 'data', 'manual', 'clinics-mohw.json')
NHI_URL = 'https://info.nhi.gov.tw/api/iode0000s01/Dataset?rId=A21030000I-D21004-009'
SKIP_KINDS = {'醫院', '中醫醫院', '精神科醫院', '病理中心'}
CITY_RE = re.compile(r'^(..[市縣])')
DIST_RE = re.compile(r'^(.{1,4}?[區鄉鎮市])')


def fetch_nhi():
    """健保署伺服器偶爾中途斷線：http1.1＋壓縮，最多試 4 次。"""
    for attempt in range(1, 5):
        r = subprocess.run(['curl', '-sS', '-m', '300', '--http1.1', '--compressed', NHI_URL],
                           capture_output=True)
        text = r.stdout.decode('utf-8-sig', errors='replace')
        if r.returncode == 0 and text.startswith('醫事機構代碼') and text.count('\n') > 10000:
            return text
        print(f'  健保署下載失敗（第 {attempt} 次）：{r.stderr.decode(errors="replace").strip()[:120]}')
        time.sleep(5 * attempt)
    return None


def kind_of(t):
    return '牙醫' if t.startswith('牙醫') else '中醫' if t.startswith('中醫') else '西醫'


# 升格前的舊縣名（少數地址還沒改）
OLD_CITY = {'桃園縣': '桃園市', '台北縣': '新北市', '台中縣': '台中市', '台南縣': '台南市', '高雄縣': '高雄市'}


def split_address(addr):
    a = (addr or '').strip().replace('臺', '台')
    m = CITY_RE.match(a)
    if not m:
        return '', ''
    rest = a[len(m.group(1)):]
    d = DIST_RE.match(rest)
    return OLD_CITY.get(m.group(1), m.group(1)), d.group(1) if d else ''


def main():
    print('診所清單：下載健保署特約診所…')
    text = fetch_nhi()
    if text is None:
        print('⚠ 健保署下載失敗，保留既有 data/clinics.json')
        return 1
    today = date.today().strftime('%Y%m%d')
    rows, seen = [], set()
    total = 0
    for r in csv.DictReader(io.StringIO(text)):
        total += 1
        if r.get('特約類別') != '4' or r.get('醫事機構種類') in SKIP_KINDS:
            continue
        end = (r.get('終止合約或歇業日期') or '').strip()
        if end and end < today:
            continue
        name = (r.get('醫事機構名稱') or '').strip()
        city, district = split_address(r.get('地址'))
        if not name:
            continue
        rows.append([name, city, district, r['醫事機構代碼'].strip(), kind_of(r.get('醫事機構種類') or '')])
        seen.add((name, city))
    nhi_n = len(rows)

    extra = 0
    if os.path.exists(MOHW):
        mohw = json.load(open(MOHW, encoding='utf-8'))
        for name, city, district in mohw['rows']:
            if '診所' not in name or '護理之家' in name or (name, city) in seen:
                continue
            k = '牙醫' if '牙' in name else '中醫' if ('中醫' in name or '國醫' in name) else '西醫'
            rows.append([name, city, district, '', k])
            seen.add((name, city))
            extra += 1

    rows.sort(key=lambda x: (x[1], x[0]))
    data = {
        'generatedAt': datetime.now().astimezone().isoformat(timespec='seconds'),
        'note': '表單機構名稱建議（診所）。健保署特約診所（基層院所，合約未到期）＋衛福部醫事機構查詢補充的自費診所（無代碼）。'
                '由 tools/build-clinics.py 產生。',
        'fields': ['name', 'city', 'district', 'code', 'kind'],
        'count': len(rows),
        'rows': rows,
    }
    new = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    old = open(OUT, encoding='utf-8').read() if os.path.exists(OUT) else ''
    # 只有 generatedAt 不同就不改檔，免得每次都產生 commit
    strip = lambda s: re.sub(r'"generatedAt":"[^"]*"', '', s)
    if strip(old) != strip(new):
        with open(OUT, 'w', encoding='utf-8') as fp:
            fp.write(new)
        print(f'✔ 診所清單：健保署 {nhi_n}（原始 {total}）＋衛福部補充 {extra} ＝ {len(rows)} 筆 → data/clinics.json')
    else:
        print(f'診所清單無變動（{len(rows)} 筆）')
    return 0


if __name__ == '__main__':
    sys.exit(main())
