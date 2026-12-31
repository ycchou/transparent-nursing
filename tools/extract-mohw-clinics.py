#!/usr/bin/env python3
"""從衛福部「醫事機構查詢」存下來的結果頁（HTML）抽出診所名稱、縣市、鄉鎮區 → data/manual/clinics-mohw.json

衛福部清單含沒有健保特約的自費診所（醫美等），用來補健保署開放資料沒有的那些；由 tools/build-clinics.py 合併。
原始 HTML 約 30 MB、不進版控；要更新時到 https://ma.mohw.gov.tw/Accessibility/BASSearch 查全部診所、
存成 HTML 放到專案根目錄，再執行：
  python3 tools/extract-mohw-clinics.py 衛生福利部-醫事機構查詢結果.html
"""
import html
import json
import os
import re
import sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'manual', 'clinics-mohw.json')


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    src = open(sys.argv[1], encoding='utf-8').read()
    i = src.find('<tbody')
    if i < 0:
        print('找不到結果表格（<tbody>），確認存的是查詢結果頁')
        return 1
    body = src[i:src.index('</tbody>', i)]
    rows = []
    for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', body, re.S):
        cells = [html.unescape(c).strip() for c in re.findall(r'<td[^>]*>\s*([^<]*?)\s*<', tr)]
        if len(cells) < 4:
            continue
        _, name, city, district = cells[:4]
        if name:
            rows.append([name, city.replace('臺', '台'), district])
    rows = sorted({tuple(r) for r in rows})
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as fp:
        json.dump({
            'source': '衛福部醫事機構查詢 https://ma.mohw.gov.tw/Accessibility/BASSearch（全部診所）',
            'extractedAt': date.today().isoformat(),
            'fields': ['name', 'city', 'district'],
            'rows': rows,
        }, fp, ensure_ascii=False, separators=(',', ':'))
    print(f'衛福部診所清單：{len(rows)} 筆 → {os.path.relpath(OUT, ROOT)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
