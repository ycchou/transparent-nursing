// form-prefetch.js — 「填寫表單」選擇頁（participate.html）閒置時，預先下載 10 類表單頁會用到的檔案，
// 點進任一類表單時幾乎不用再等下載。
//
// 抓什麼：各表單頁的 HTML，以及頁面裡帶 ?v= 的 js／css（modulepreload 清單＋表單腳本），
//         再加上機構名稱自動建議用的 data/hospitals-master.json。共用檔只抓一次。
// 存在哪：瀏覽器 HTTP 快取；有 Service Worker（sw.js）時，帶 ?v= 的檔案另存進 SW 快取（快取優先，之後幾乎不連網）。
// 何時抓：頁面跑完、瀏覽器閒置時才開始，一次一頁、依序抓，不跟目前頁面搶頻寬。
// 不抓：開了省流量模式、或 2G 等慢速網路。同一個分頁只做一次。

const DONE_KEY = 'tn:forms_prefetched';
const PICKER_JS = /js\/form-institution-picker\.js\?v=[0-9a-f]+/;
const MASTER_JSON = /data\/hospitals-master\.json\?v=[0-9a-f]+/;
const ASSET = /(?:href|src)="(?:\.\/)?((?:js|css)\/[^"?]+\.(?:js|css)\?v=[0-9a-f]+)"/g;

function slowConnection() {
  const c = navigator.connection;
  return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')));
}

export function prefetchFormPages(pageUrls) {
  if (!pageUrls?.length || slowConnection()) return;
  try { if (sessionStorage.getItem(DONE_KEY)) return; } catch {}

  const idle = window.requestIdleCallback
    ? (fn) => window.requestIdleCallback(fn, { timeout: 5000 })
    : (fn) => setTimeout(fn, 2000);

  idle(async () => {
    const seen = new Set();
    const get = (url, asText = false) => {
      if (seen.has(url)) return Promise.resolve('');
      seen.add(url);
      return fetch(url, { credentials: 'same-origin' })
        .then((r) => (r.ok && asText ? r.text() : ''))
        .catch(() => '');
    };

    let pickerUrl = '';
    for (const page of pageUrls) {
      const html = await get(page, true);
      const assets = [...html.matchAll(ASSET)].map((m) => m[1]);
      pickerUrl ||= assets.find((u) => PICKER_JS.test(u)) || '';
      await Promise.all(assets.map((u) => get(u)));
    }
    // 機構名稱清單：網址（含版號）寫在 form-institution-picker.js 裡，從已下載的檔案找出來
    if (pickerUrl) {
      const src = await fetch(pickerUrl).then((r) => (r.ok ? r.text() : '')).catch(() => '');
      const master = src.match(MASTER_JSON)?.[0];
      if (master) await get(master);
    }
    try { sessionStorage.setItem(DONE_KEY, '1'); } catch {}
  });
}
