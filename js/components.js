// 共用 header / footer 注入 + 工具函式
import { SITE, CATEGORIES } from './config.js?v=564061d590';
import { icon, renderIcons } from './icons.js?v=564061d590';
import { initPWAPrompt, showInstallGuide, isAppInstalled } from './pwa-prompt.js?v=564061d590';
import { initScrollHints } from './scroll-hint.js?v=564061d590';
import { initPullToRefresh } from './pull-to-refresh.js?v=564061d590';
import { mountModeBadge } from './env.js?v=564061d590';

// 主辦/協作工會 — 共用資料（footer / hero strip / about 都引用）
export const ORGS = {
  lead: [
    { id: 'tnpiu', name: '臺灣護理產業工會',    short: '臺護產',  logo: 'assets/orgs/tnpiu.webp', href: 'https://www.facebook.com/tnu.org?locale=zh_TW' },
  ],
  tech: [
    { id: 'trtu',  name: '台灣呼吸治療產業工會', short: 'RT 工會', logo: 'assets/orgs/trtu.webp',  href: 'https://trtu.org.tw/' },
  ],
};

function orgChipHTML(org) {
  const inner = `<img src="${org.logo}" alt="${org.name} logo" width="32" height="32" decoding="async"/><span>${org.short}</span>`;
  return org.href
    ? `<a class="org-chip" href="${org.href}" target="_blank" rel="noopener" title="${org.name}">${inner}</a>`
    : `<span class="org-chip" title="${org.name}">${inner}</span>`;
}

export function orgStripHTML(opts = {}) {
  const cls = opts.className || 'org-strip';
  return `
    <div class="${cls}">
      <div class="org-strip-section">
        <span class="org-strip-role">主導製作</span>
        ${ORGS.lead.map(orgChipHTML).join('')}
      </div>
      <div class="org-strip-section">
        <span class="org-strip-role">技術支援</span>
        ${ORGS.tech.map(orgChipHTML).join('')}
      </div>
    </div>
  `;
}

// 外框資料與 header／導覽列本體由 js/shell.js（同步 script）先行渲染，這裡只取用、綁互動。
const SHELL = window.TNShell;
const { gateAllowed, HEART_PULSE_SVG, currentPage } = SHELL;

// 底部面板（資料查詢／更多）：預設隱藏，不影響第一格畫面，module 載入後再補上
function bottomSheetHTML(page) {
  const panels = Object.keys(SHELL.BOTTOM_NAV.sheets).map((key) => {
    const sh = SHELL.sheetOf(key);
    const items = sh.items.map((it) => {
      const active = it.match && it.match.includes(page);
      const ext = it.external ? ' target="_blank" rel="noopener"' : '';
      return `<li><a href="${it.href}" class="bn-sheet-item${active ? ' active' : ''}"${ext}${active ? ' aria-current="page"' : ''}>
                <span class="bn-sheet-icon">${icon(it.icon, { size: 20 })}</span>
                <span class="bn-sheet-text"><strong>${it.label}</strong>${it.desc ? `<small>${it.desc}</small>` : ''}</span>
                <span class="bn-sheet-chev" aria-hidden="true">${icon(it.external ? 'arrow-up-right' : 'chevron-right', { size: 18 })}</span>
              </a></li>`;
    }).join('');
    return `<div class="bn-sheet-panel" data-panel="${key}" hidden>
              <div class="bn-sheet-title" id="bn-sheet-title-${key}">${sh.title}</div>
              <ul>${items}</ul>
            </div>`;
  }).join('');
  return `
    <div class="bn-sheet" id="bn-sheet" role="dialog" aria-modal="true" hidden>
      <div class="bn-sheet-backdrop" data-close></div>
      <div class="bn-sheet-body">
        <div class="bn-sheet-grab" aria-hidden="true"><span class="bn-sheet-handle"></span></div>
        ${panels}
      </div>
    </div>`;
}

// ---- 底部導覽列的「泡泡」：選中格底下的半透明膠囊，換格時從舊格滑到新格（像 Instagram／iOS tab bar）----
// 各格是不同頁面，點下去就換頁，所以分兩段：
//   1) 點擊當下在舊頁開始滑，並把「從哪格滑到哪格、何時開始」記在 sessionStorage
//   2) 新頁一載入就從「依經過時間推算出的中途位置」接著滑完，看起來是同一顆泡泡連續移動
const BUBBLE_KEY = 'tn:bn-bubble';
const BUBBLE_MS = 420;
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function mountBubble(nav, initial) {
  const el = document.createElement('span');
  el.className = 'bn-bubble';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<span class="bn-bubble-glass"></span>';
  nav.prepend(el);
  nav.classList.add('has-bubble');
  const items = [...nav.querySelectorAll('.bn-item')];
  let current = null;

  // 某格 icon 相對導覽列的位置（泡泡蓋在 icon 那塊 pill 上）
  const rectOf = (item) => {
    const icon = item.querySelector('.bn-icon');
    const n = nav.getBoundingClientRect(), r = icon.getBoundingClientRect();
    return { x: r.left - n.left, y: r.top - n.top, w: r.width, h: r.height };
  };
  const place = (r, animate) => {
    el.style.transition = animate ? '' : 'none';
    el.style.width = `${r.w}px`;
    el.style.height = `${r.h}px`;
    el.style.transform = `translate3d(${r.x}px, ${r.y}px, 0)`;
    if (!animate) void el.offsetWidth;   // 先套用位置，下一次變動才會有動畫
  };
  const stretch = () => {
    if (reduceMotion()) return;
    el.classList.remove('is-moving');
    void el.offsetWidth;
    el.classList.add('is-moving');
  };

  function moveTo(item, { instant = false, handoff = false } = {}) {
    if (!item) { el.classList.remove('show'); current = null; return; }
    const from = current;
    current = item;
    el.classList.add('show');
    const animate = !instant && !!from && from !== item && !reduceMotion();
    place(rectOf(item), animate);
    if (animate) stretch();
    if (handoff && from) {
      try {
        sessionStorage.setItem(BUBBLE_KEY, JSON.stringify({ from: items.indexOf(from), to: items.indexOf(item), at: Date.now() }));
      } catch {}
    }
  }

  // 初始位置：若是剛從導覽列換頁過來，從上一頁滑到一半的地方接著滑
  let handed = null;
  try { handed = JSON.parse(sessionStorage.getItem(BUBBLE_KEY) || 'null'); sessionStorage.removeItem(BUBBLE_KEY); } catch {}
  if (initial) {
    const elapsed = handed ? Date.now() - handed.at : Infinity;
    const fromItem = handed && items[handed.from];
    if (fromItem && items[handed.to] === initial && elapsed < 1500 && !reduceMotion()) {
      const a = rectOf(fromItem), b = rectOf(initial);
      const t = Math.min(0.85, elapsed / BUBBLE_MS);   // 舊頁已滑到的比例（至少留一段給新頁滑）
      el.classList.add('show');
      place({ x: a.x + (b.x - a.x) * t, y: b.y, w: b.w, h: b.h }, false);
      current = initial;
      requestAnimationFrame(() => { place(b, true); stretch(); });
    } else {
      moveTo(initial, { instant: true });
    }
  }

  // 版面變動（轉向、字型載入、視窗大小）時重新對齊，不做動畫
  const realign = () => { if (current) place(rectOf(current), false); };
  window.addEventListener('resize', realign);
  if (document.fonts?.ready) document.fonts.ready.then(realign);
  return { moveTo };
}

function mountBottomNav() {
  const page = currentPage();
  if (!SHELL.bottomNavEnabled(page) || document.getElementById('bn-sheet')) return;
  // 導覽列本體正常由 shell.js 先畫好；萬一沒有（例如頁面漏載 shell.js）才在這裡補
  if (!document.querySelector('.bottom-nav')) {
    document.body.insertAdjacentHTML('beforeend', SHELL.bottomBarHTML(page));
    document.body.classList.add('has-bottom-nav');
  }
  document.body.insertAdjacentHTML('beforeend', bottomSheetHTML(page));

  const nav = document.querySelector('.bottom-nav');
  const sheet = document.getElementById('bn-sheet');
  const body = sheet.querySelector('.bn-sheet-body');
  const triggers = document.querySelectorAll('.bottom-nav [data-sheet]');
  let openKey = null;
  let leaving = false;   // 已點了要換頁的連結：之後關面板不要把泡泡滑回去
  let lastTrigger = null;
  let openedByKeyboard = false;   // 只有鍵盤操作才搬移焦點；觸控時搬焦點會在 iOS 留下選取框
  // 記下這一頁「應該」亮的格子，之後任何暫時狀態都能還原回來
  const homeActive = [...nav.querySelectorAll('.bn-item.active')];
  const bubble = mountBubble(nav, homeActive[0]);

  const close = ({ instant = false } = {}) => {
    if (!openKey) return;
    sheet.classList.remove('open');
    body.style.transform = '';
    triggers.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    document.body.classList.remove('bn-sheet-open');
    // 面板關掉：泡泡滑回這一頁的格子（剛點了面板裡的連結、正要換頁時例外）
    if (!leaving) bubble.moveTo(nav.querySelector('.bn-item.active'));
    openKey = null;
    if (instant) sheet.hidden = true;
    else setTimeout(() => { if (!openKey) sheet.hidden = true; }, 260);
    if (openedByKeyboard) lastTrigger?.focus({ preventScroll: true });
  };
  const open = (key, trigger, byKeyboard) => {
    if (openKey === key) { close(); return; }
    openedByKeyboard = byKeyboard;
    sheet.hidden = false;
    sheet.querySelectorAll('.bn-sheet-panel').forEach((p) => { p.hidden = p.dataset.panel !== key; });
    sheet.setAttribute('aria-labelledby', `bn-sheet-title-${key}`);
    triggers.forEach((b) => b.setAttribute('aria-expanded', String(b === trigger)));
    document.body.classList.add('bn-sheet-open');
    bubble.moveTo(trigger);
    openKey = key;
    lastTrigger = trigger;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      sheet.classList.add('open');
      if (byKeyboard) sheet.querySelector(`.bn-sheet-panel[data-panel="${key}"] a`)?.focus({ preventScroll: true });
    }));
  };

  // click 的 detail 為 0 代表是鍵盤（Enter／Space）觸發
  triggers.forEach((b) => b.addEventListener('click', (e) => open(b.dataset.sheet, b, e.detail === 0)));

  // ---- 像 App 一樣的選取回饋 ----
  // 1) 按壓狀態自己管：iOS 的 :active／:hover 在觸控後常會卡住不放，改用 class 並在放開時確實移除
  const pressables = '.bn-item, .bn-sheet-item';
  const clearPressed = () => document.querySelectorAll('.is-pressed').forEach((el) => el.classList.remove('is-pressed'));
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest(pressables);
    if (el) el.classList.add('is-pressed');
  }, { passive: true });
  ['pointerup', 'pointercancel', 'dragstart'].forEach((t) => document.addEventListener(t, clearPressed, { passive: true }));
  window.addEventListener('scroll', clearPressed, { passive: true });

  // 2) 點下去立刻換亮（不等新頁面載完），舊格子不再殘留高亮
  const selectTab = (tab, { navigating = false } = {}) => {
    nav.querySelectorAll('.bn-item.active').forEach((el) => { el.classList.remove('active'); el.removeAttribute('aria-current'); });
    tab?.classList.add('active');
    if (navigating) { leaving = true; bubble.moveTo(tab, { handoff: true }); }
  };
  const isPlainClick = (e) => !(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
  nav.addEventListener('click', (e) => {
    const a = e.target.closest('a.bn-item');
    if (!a || !isPlainClick(e)) return;
    // 點目前這一頁的格子：跟 App 一樣捲回頂端，而不是重新載入
    if (a.getAttribute('href') === page) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    selectTab(a, { navigating: true });
  });
  sheet.addEventListener('click', (e) => {
    const a = e.target.closest('a.bn-sheet-item');
    if (!a || !isPlainClick(e) || a.target === '_blank') return;
    if (a.getAttribute('href') === page) { e.preventDefault(); close(); return; }
    sheet.querySelectorAll('.bn-sheet-item.active').forEach((el) => el.classList.remove('active'));
    a.classList.add('active');
    selectTab(nav.querySelector(`[data-sheet="${openKey}"]`), { navigating: true });
  });

  // 3) 按「上一頁」時 iOS 會從快取（bfcache）原封不動還原頁面：面板開著、按壓中、
  //    剛點過的格子亮著……全部還原成這一頁的初始狀態
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    clearPressed();
    close({ instant: true });
    selectTab(null);
    homeActive.forEach((el) => el.classList.add('active'));
    leaving = false;
    bubble.moveTo(homeActive[0], { instant: true });
    sheet.querySelectorAll('.bn-sheet-item').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === page));
    nav.classList.remove('is-hidden');
    document.body.classList.remove('bn-hidden');
    document.activeElement?.blur?.();
  });
  sheet.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  // 視窗放大到桌機寬度時收起面板（底部導覽列只在手機顯示）
  window.matchMedia('(min-width: 769px)').addEventListener('change', (e) => { if (e.matches) close(); });

  // 往下拖曳關閉（跟原生 sheet 一樣）：從把手區或列表已捲到頂時往下拉
  let startY = null, dy = 0, startT = 0;
  body.addEventListener('touchstart', (e) => {
    const fromGrab = e.target.closest('.bn-sheet-grab, .bn-sheet-title');
    if (!fromGrab && body.scrollTop > 0) return;
    startY = e.touches[0].clientY; dy = 0; startT = Date.now();
    body.classList.add('dragging');
  }, { passive: true });
  body.addEventListener('touchmove', (e) => {
    if (startY == null) return;
    dy = Math.max(0, e.touches[0].clientY - startY);
    if (dy > 0) body.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  const endDrag = () => {
    if (startY == null) return;
    body.classList.remove('dragging');
    const fast = dy > 40 && (Date.now() - startT) < 250;
    if (dy > body.offsetHeight * 0.3 || fast) close();
    else body.style.transform = '';
    startY = null;
  };
  body.addEventListener('touchend', endDrag);
  body.addEventListener('touchcancel', endDrag);

  wireNavPrefetch(document.querySelector('.bottom-nav'));
  wireNavPrefetch(sheet);
  autoHideOnScroll(document.querySelector('.bottom-nav'), () => !!openKey);
}

// 往下捲收起、往上捲出現（最大化可視面積）。
// 貼近頁首、捲到頁尾、面板開著、鍵盤焦點在導覽列上時一律顯示。
function autoHideOnScroll(nav, isSheetOpen) {
  if (!nav) return;
  const THRESHOLD = 8;      // 手指微小抖動不觸發
  const TOP_ZONE = 80;      // 頁首附近永遠顯示
  let lastY = Math.max(0, window.scrollY);
  let acc = 0;              // 同方向累積捲動量
  let hidden = false;
  let ticking = false;

  const setHidden = (h) => {
    if (h === hidden) return;
    hidden = h;
    nav.classList.toggle('is-hidden', h);
    document.body.classList.toggle('bn-hidden', h);
  };

  // 玻璃底下是深色頁尾時切成深色玻璃（跟 iOS 一樣隨背景調整），淺色字才讀得到
  const footer = document.querySelector('.site-footer');
  const updateTone = () => {
    if (!footer) return;
    const navTop = nav.getBoundingClientRect().top;
    nav.classList.toggle('on-dark', footer.getBoundingClientRect().top < navTop + nav.offsetHeight / 2);
  };

  const update = () => {
    ticking = false;
    updateTone();
    const y = Math.max(0, window.scrollY);   // iOS 回彈時 scrollY 會是負的
    const dy = y - lastY;
    lastY = y;
    const nearBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 40;
    if (y < TOP_ZONE || nearBottom || isSheetOpen()) { acc = 0; setHidden(false); return; }
    // 換方向就重新累積
    if ((dy > 0 && acc < 0) || (dy < 0 && acc > 0)) acc = 0;
    acc += dy;
    if (acc > THRESHOLD) setHidden(true);
    else if (acc < -THRESHOLD) setHidden(false);
  };

  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  nav.addEventListener('focusin', () => setHidden(false));
  updateTone();
}

function footerHTML() {
  return `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="site-logo" style="color:white;margin-bottom:16px">
              <span class="site-logo-mark">${HEART_PULSE_SVG}</span>
              <span>${SITE.name}</span>
            </div>
            <p style="color:rgba(255,255,255,0.65);font-size:0.92rem;line-height:1.75;">
              ${SITE.tagline}<br/>讓護理職場的真實情境，被看見、被討論、被改變。
            </p>
          </div>
          ${(() => {
            const explore = [
              { href: 'platform.html', label: '分享平台' },
              { href: 'stats.html', label: '統計摘要' },
              { href: 'nurse-ratio.html', label: '護病比' },
              { href: 'hospital.html', label: '機構總覽' },
              { href: 'personnel.html', label: '人力監控' },
              { href: 'records.html?type=labor', label: '勞檢紀錄' },
              { href: 'records.html?type=gender', label: '性平紀錄' },
              { href: 'records.html?type=osha', label: '職安紀錄' },
              { href: 'participate.html', label: '填寫表單' },
            ].filter((l) => gateAllowed(l.href));
            const cats = gateAllowed('platform.html')
              ? CATEGORIES.map((c) => `<li><a href="platform.html#${c.slug}">${c.name}</a></li>`).join('')
              : '';
            return `
          <div>
            <h4>探索</h4>
            <ul>${explore.map((l) => `<li><a href="${l.href}">${l.label}</a></li>`).join('')}</ul>
          </div>
          ${cats ? `<div>\n            <h4>類別</h4>\n            <ul>${cats}</ul>\n          </div>` : ''}`;
          })()}
          <div>
            <h4>聯絡</h4>
            <ul>
              <li><a href="mailto:${SITE.contactEmail}">${SITE.contactEmail}</a></li>
              <li><a href="about.html">運動緣起</a></li>
              <li><a href="${SITE.repoUrl}" target="_blank" rel="noopener">原始碼（GitHub）</a></li>
              <li><a href="support.html">支持我們</a></li>
              <li><a href="participate.html">填寫表單</a></li>
              <li><a href="terms.html">服務條款</a></li>
              ${isAppInstalled() ? '' : `<li><a href="#" onclick="event.preventDefault();window.__nursingShowInstallGuide&&window.__nursingShowInstallGuide();">加到主畫面 (App 化)</a></li>`}
            </ul>
          </div>
        </div>
        <div class="org-strip-divider"></div>
        ${orgStripHTML()}
        <div class="footer-bottom">
          <span>© ${new Date().getFullYear()} 護理職場透明化運動</span>
          <span>致敬 <a href="https://trtu.org.tw/RT_platform/" target="_blank" rel="noopener">呼吸治療師勞動分享平台</a></span>
        </div>
      </div>
    </footer>
  `;
}

// hover/觸控/focus 預取：滑到站內 .html 連結就以 <link rel=prefetch> 先暖目標 HTML。
// 只在使用者顯露意圖時觸發、每個網址至多一次；跨頁切換時瀏覽器直接命中快取。
const _prefetchedDocs = new Set();
function prefetchDoc(href) {
  if (!href) return;
  const clean = href.split('#')[0];
  // 僅站內 .html（含 records.html?type=… 這種帶 query 的）；略過外連 / mailto / 錨點
  if (!clean || /^(https?:)?\/\//.test(clean) || clean.startsWith('mailto:')) return;
  if (!/\.html(\?|$)/.test(clean) || _prefetchedDocs.has(clean)) return;
  _prefetchedDocs.add(clean);
  const l = document.createElement('link');
  l.rel = 'prefetch';
  l.href = clean;
  document.head.appendChild(l);
}
function wireNavPrefetch(root) {
  if (!root) return;
  root.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    if (!href || /^(https?:)?\/\//.test(href) || href.startsWith('mailto:') || !/\.html(\?|$)/.test(href.split('#')[0])) return;
    const fire = () => prefetchDoc(href);
    a.addEventListener('mouseenter', fire, { once: true });
    a.addEventListener('touchstart', fire, { once: true, passive: true });
    a.addEventListener('focus', fire, { once: true });
  });
}

// Service Worker（sw.js）：靜態資源存在手機上，回訪秒開、離線可看已看過的頁面。
// 等頁面載完才註冊，不跟首屏資源搶頻寬；不支援或失敗都不影響網站。
// 點推播通知時，Service Worker 請已開著的頁面換到通知對應的頁（見 sw.js notificationclick）
function listenForNotificationNavigate() {
  if (!('serviceWorker' in navigator)) return;
  const PENDING = new URL('__tn_go/pending', location.href).href;
  const navCache = async () => ('caches' in window ? caches.open('tnnav') : null);
  // 已經在通知指定的那一頁（?fresh=1 載入時就會被 fresh-data.js 拿掉，不列入比較）
  const isHere = (u) => u.origin === location.origin && u.pathname === location.pathname
    && u.searchParams.get('tab') === new URLSearchParams(location.search).get('tab');
  // 訊息與「待跳轉」可能同時送到同一個網址，只跳一次
  let last = { href: '', at: 0 };
  const go = (raw) => {
    const u = new URL(raw, location.href);
    // 網址只可能來自本站的 Service Worker（推播通知點擊），外站網址也照跳；只接受 http(s)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return;
    if (last.href === u.href && Date.now() - last.at < 5000) return;
    last = { href: u.href, at: Date.now() };
    location.href = u.href;
  };

  navigator.serviceWorker.addEventListener('message', async (e) => {
    if (!e.data || e.data.type !== 'tn:navigate' || !e.data.url) return;
    try { await (await navCache())?.delete(PENDING); } catch {}
    try { go(e.data.url); } catch {}
  });

  // 讀 sw.js 存的「待跳轉」（60 秒內有效，用完即刪）
  const takePending = async () => {
    try {
      const c = await navCache();
      const res = await c?.match(PENDING);
      if (!res) return;
      const { url, at } = JSON.parse(await res.text());
      await c.delete(PENDING);
      if (Date.now() - at < 60000 && !isHere(new URL(url))) go(url);
    } catch {}
  };

  // App 沒開時點了外站網址的通知：sw.js 先開 index.html?tn_go=<一次性代號>，網址存在 Cache Storage
  const code = new URLSearchParams(location.search).get('tn_go');
  if (code && /^[a-z0-9]{8,40}$/.test(code)) {
    (async () => {
      try {
        const c = await navCache();
        const key = new URL(`__tn_go/${code}`, location.href).href;
        const res = await c?.match(key);
        await c?.delete(key);
        await c?.delete(PENDING);
        history.replaceState(null, '', location.pathname);
        if (res) go(await res.text());
      } catch {}
    })();
  } else {
    takePending();
  }
  // App 從背景回到前景時頁面不會重新載入；通知點擊的紀錄也可能稍晚才寫入，所以隔一下再看幾次
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') [0, 500, 1500, 3000].forEach((ms) => setTimeout(takePending, ms));
  });
  // 用 addEventListener 掛的 message 監聽，要呼叫 startMessages() 才會開始收（排隊中的訊息也會送進來）
  try { navigator.serviceWorker.startMessages(); } catch {}
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const register = () => navigator.serviceWorker.register('sw.js').catch((e) => console.warn('[sw] 註冊失敗：', e.message));
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

export function mountLayout() {
  initScrollHints();  // 橫向可捲動列的「左右滑動」提示（自帶 observer，處理動態頁簽）
  mountModeBadge();   // 只有用 ?data= 臨時切換資料來源時才會出現的小標記
  initPullToRefresh(); // PWA（standalone）才有的下拉重新整理，並略過資料快取抓最新
  registerServiceWorker();
  listenForNotificationNavigate();
  // 有追蹤醫院（或有待補刪的訂閱）才載入 follow.js，檢查推播訂閱是否還有效（端點沒變就不連伺服器）；
  // 沒追蹤的人不多載任何東西
  try {
    if ((localStorage.getItem('tn:follows') || '{}').length > 2 || localStorage.getItem('tn:push_cleanup')) {
      import('./follow.js?v=564061d590').then((m) => m.healthCheck()).catch(() => {});
    }
  } catch {}
  // 解鎖連結（#unlock=碼）：才動態載入 unlock.js／toast.js，平常開頁不多載。
  // 開頁時檢查一次；已在頁面上時貼上連結只會改 hash、不會重新載入，所以也聽 hashchange。
  const tryUnlockHash = () => {
    if (!location.hash.startsWith('#unlock=')) return;
    Promise.all([import('./unlock.js?v=564061d590'), import('./toast.js?v=564061d590')])
      .then(([u, t]) => u.handleUnlockHash({ toast: t.showToast }))
      .catch((e) => console.warn('[unlock] 載入失敗：', e.message));
  };
  tryUnlockHash();
  window.addEventListener('hashchange', tryUnlockHash);
  // header
  const headerSlot = document.getElementById('app-header');
  if (headerSlot && !headerSlot.firstElementChild) headerSlot.innerHTML = SHELL.headerHTML();  // 正常已由 shell.js 畫好
  // footer
  const footerSlot = document.getElementById('app-footer');
  if (footerSlot) footerSlot.innerHTML = footerHTML();
  // toggle
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => nav.classList.toggle('open'));
  }
  // 「資料查詢」下拉：點 trigger 切換（觸控/鍵盤友善；桌機另有 CSS hover）
  const group = document.querySelector('.nav-group');
  if (group) {
    const trigger = group.querySelector('.nav-group-trigger');
    trigger?.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = group.classList.toggle('open');
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', (e) => {
      if (!group.contains(e.target)) {
        group.classList.remove('open');
        trigger?.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { group.classList.remove('open'); trigger?.setAttribute('aria-expanded', 'false'); }
    });
  }
  // 手機底部導覽列（表單填寫頁除外）
  mountBottomNav();
  // render any remaining icons
  renderIcons();
  // PWA「加到主畫面」自動引導（10 秒後行動裝置彈出 banner）
  initPWAPrompt();

  // 背景預載 platform 資料 + 樞紐大檔：切到分享平台/機構總覽/護病比/人力監控時即時顯示
  // 動態 import 避免循環依賴與初始 parse 成本
  import('./data-loader.js?v=564061d590')
    .then(({ preloadAll, preloadStaticData }) => {
      preloadAll && preloadAll();
      preloadStaticData && preloadStaticData();
    })
    .catch(() => { /* 預載失敗不影響任何 UI */ });

  // 導覽列 hover / 觸控 / focus 時預取目標頁 HTML：跨頁切換近乎即開
  wireNavPrefetch(document.getElementById('app-header'));
  wireNavPrefetch(document.getElementById('app-footer'));

  // 背景預載勞檢/性平/職安紀錄資料：同樣讓使用者切過去時即時顯示
  import('./violations.js?v=564061d590')
    .then(({ preloadViolations }) => preloadViolations && preloadViolations())
    .catch(() => { /* 預載失敗不影響任何 UI */ });
  import('./gender.js?v=564061d590')
    .then(({ preloadGender }) => preloadGender && preloadGender())
    .catch(() => { /* 預載失敗不影響任何 UI */ });
  import('./osha.js?v=564061d590')
    .then(({ preloadOsha }) => preloadOsha && preloadOsha())
    .catch(() => { /* 預載失敗不影響任何 UI */ });
}

/** Format helpers */
export const fmt = {
  date: (s) => {
    if (!s) return '—';
    const d = new Date(s);
    if (isNaN(d)) return s;
    return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`;
  },
  // 顯示到分鐘；若原始字串沒帶時間（純日期）則退回 date 格式
  datetime: (s) => {
    if (!s) return '—';
    const d = new Date(s);
    if (isNaN(d)) return s;
    const hasTime = typeof s === 'string' && /\d{1,2}:\d{2}/.test(s);
    const Y = d.getFullYear();
    const M = String(d.getMonth() + 1).padStart(2, '0');
    const D = String(d.getDate()).padStart(2, '0');
    if (!hasTime && !(s instanceof Date)) return `${Y}/${M}/${D}`;
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${Y}/${M}/${D} ${h}:${m}`;
  },
  // 相對時間，e.g. "2 分鐘前"
  relative: (s) => {
    if (!s) return '—';
    const d = s instanceof Date ? s : new Date(s);
    if (isNaN(d)) return s;
    const diff = Date.now() - d.getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return '剛剛';
    if (min < 60) return `${min} 分鐘前`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} 小時前`;
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day} 天前`;
    return fmt.datetime(s);
  },
  number: (n) => (n === null || n === undefined || n === '') ? '—' : Number(n).toLocaleString(),
  empty: (v) => (v === null || v === undefined || v === '' || v === '—') ? '—' : v,
};

/** Recommend index to pill (1-5) */
export function recommendPill(value) {
  const v = Number(value);
  if (!v) return '<span class="text-muted">—</span>';
  const labels = { 5: '非常推薦', 4: '推薦', 3: '保留', 2: '不推薦', 1: '非常不推薦' };
  return `<span class="pill pill-rec-${v}">${labels[v] || v}</span>`;
}

/** Category to tag */
export function categoryTag(slug) {
  const cat = CATEGORIES.find((c) => c.slug === slug);
  if (!cat) return '';
  return `<span class="tag tag-${slug}">${cat.name}</span>`;
}
