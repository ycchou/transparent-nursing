#!/usr/bin/env python3
"""更新 index.html / platform.html 搜尋與分享描述裡的「分享筆數」。

只算真實投稿（dataSource 不是 mock 的列），直接向 Google 讀已發布的 CSV（不經 Worker、不耗 Cloudflare 額度）。
由 tools/update-data.py 呼叫（本機 cron 每 5 天一次）；也可手動：python3 tools/update-share-count.py

筆數取整加「+」（例：137 → 130+、1,284 → 1,200+）；不到 10 筆時改用不寫數字的句子，避免顯示「2 筆」。
任一類讀取失敗就整個不改（寧可沿用舊數字，也不要寫進偏低的數字）。
"""
import csv
import io
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = 'Mozilla/5.0 (compatible; transparent-nursing-share-count/1.0; +https://transparent-nursing.org.tw/)'

# (檔案, meta 屬性, 有筆數的文案, 筆數太少時的文案)；{n} 會換成「130+」這類字串
TARGETS = [
    ('index.html', 'name="twitter:description"',
     '讓真實的護理職場資訊，被下一個護理師看見。完全匿名、不可追溯、{n} 筆匿名分享。',
     '讓真實的護理職場資訊，被下一個護理師看見。完全匿名、不可追溯。'),
    ('platform.html', 'name="description"',
     '瀏覽 {n} 筆來自全台醫療機構的護理職場真實資料。10 大工作場域分眾收集，支援地點、機構類別、工時、推薦指數多重篩選；深度比較單位、班別、加班費合規等資訊。',
     '瀏覽來自全台醫療機構的護理職場真實資料。10 大工作場域分眾收集，支援地點、機構類別、工時、推薦指數多重篩選；深度比較單位、班別、加班費合規等資訊。'),
    ('platform.html', 'property="og:description"',
     '{n} 筆全台 10 大護理工作場域資料，支援多維度篩選與深度比較。',
     '全台 10 大護理工作場域的真實資料，支援多維度篩選與深度比較。'),
    ('platform.html', 'name="twitter:description"',
     '{n} 筆真實護理職場資料，分眾比較。',
     '真實護理職場資料，10 大工作場域分眾比較。'),
]


def sheet_urls():
    src = (ROOT / 'js' / 'env.js').read_text(encoding='utf-8')
    return re.findall(r"\w+: '(https://docs\.google\.com/spreadsheets/[^']+output=csv)'", src)


def count_real(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    text = urllib.request.urlopen(req, timeout=60).read().decode('utf-8')
    rows = list(csv.DictReader(io.StringIO(text)))
    return sum(1 for r in rows if (r.get('dataSource') or '').strip().lower() != 'mock'
               and any((v or '').strip() for v in r.values()))


def label(n):
    if n < 10:
        return None
    step = 10 if n < 200 else 50 if n < 1000 else 100
    return f'{n // step * step:,}+'


def main():
    urls = sheet_urls()
    if len(urls) != 10:
        print(f'分享筆數：env.js 只找到 {len(urls)} 個 CSV 網址，略過')
        return 1
    try:
        total = sum(count_real(u) for u in urls)
    except Exception as e:  # noqa: BLE001
        print(f'分享筆數：讀取 Google CSV 失敗（{e}），沿用舊描述')
        return 1
    n = label(total)
    print(f'分享筆數：真實投稿 {total} 筆 → 描述寫「{n or "（不寫數字）"}」')

    changed = []
    for fname, attr, with_n, without_n in TARGETS:
        path = ROOT / fname
        html = path.read_text(encoding='utf-8')
        text = with_n.format(n=n) if n else without_n
        pat = re.compile(r'(<meta ' + re.escape(attr) + r' content=")[^"]*(")')
        if not pat.search(html):
            print(f'  ⚠ {fname} 找不到 <meta {attr}>')
            continue
        new = pat.sub(lambda m: m.group(1) + text + m.group(2), html, count=1)
        if new != html:
            path.write_text(new, encoding='utf-8')
            changed.append(fname)
    print('  已更新：' + ('、'.join(sorted(set(changed))) if changed else '無變動'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
