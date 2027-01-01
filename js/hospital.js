// 單一機構整合檔案頁：輸入一家評鑑醫院 → 一次看護病比 / 分享平台眾包 / 違規紀錄
//
// 三源以「機構代號」為錨（只涵蓋 hospitals-merged.json 的 482 家評鑑醫院）：
//   - 護病比：data/nurse-ratio.json，以 code 對應（多院區則各分院各一張圖）
//   - 分享平台：眾包 CSV（data-loader.loadAll），以機構名稱/簡稱比對
//   - 違規紀錄：勞檢/性平/職安三支 Sheet，以 data/violations-hospital-map.json（名稱→代號）比對

import { HOSP_PAGES } from './hospital-url.js?v=4242565208';
import { renderIcons } from './icons.js?v=4242565208';
import { getShort, ensureLoaded as ensureShortLoaded } from './hospital-shortname.js?v=4242565208';

import { notePwaIntent } from './pwa-prompt.js?v=4242565208';

import { skeletonRows } from './skeleton.js?v=4242565208';
import { escapeHtml } from './moderation.js?v=4242565208';
import { mountCityFilter, bindChipGroup, levelSlug } from './picker-filters.js?v=4242565208';
import { state, loadBaseData, ensurePlatformRows, ensureViolRows } from './hospital-data.js?v=4242565208';

import { readCodeParam } from './hospital-merges.js?v=4242565208';
import { isFollowing, followHospital, unfollowHospital } from './follow.js?v=4242565208';
import { showToast } from './toast.js?v=4242565208';
import { icon } from './icons.js?v=4242565208';
import {
  renderNurseSection,
  renderFinancialsSection,
  renderPersonnelSection,
  renderPlatformSection,
  renderViolationsSection,
  matchPlatformRows,
  matchViolRows,
  copyOrShare,
} from './hospital-sections.js?v=4242565208';

// ---------- utils ----------
// 舊碼（改制換碼）會轉成新碼並改寫網址
// 正式站每家醫院有獨立網頁 hospital-<代碼>.html（部署時由 tools/build-hospital-pages.py 產生，
// 頁面會設定 window.__HOSP_CODE）。在獨立網頁上切換醫院 → 網址改成那家的獨立網頁；
// 在 hospital.html 上維持 ?code=（本機開發沒有獨立網頁）。
const STATIC_CODE = typeof window !== 'undefined' ? (window.__HOSP_CODE || null) : null;
// 部署內容（_site）裡有獨立網頁：hospital.html 只當篩選目錄，點醫院就前往獨立網頁。
// 直接開 repo 開發時沒有獨立網頁（HOSP_PAGES=false），維持原地展開。見 js/hospital-url.js。
const HAS_PAGES = HOSP_PAGES;
const pageHref = (code) => `hospital-${encodeURIComponent(code)}.html`;
const SITE_ORIGIN = 'https://transparent-nursing.org.tw/';
export const hospitalPageUrl = (code) => `${SITE_ORIGIN}hospital-${encodeURIComponent(code)}.html`;

function parseDeepLinkCode() {
  return readCodeParam('code') || STATIC_CODE;
}
function setDeepLinkUrl(code, replace = false) {
  let u;
  if (STATIC_CODE) {
    u = new URL(code == null ? 'hospital.html' : `hospital-${encodeURIComponent(code)}.html`, location.href);
  } else {
    u = new URL(location.href);
    if (code == null) u.searchParams.delete('code');
    else u.searchParams.set('code', String(code));
  }
  history[replace ? 'replaceState' : 'pushState']({ code }, '', u.toString());
}

// 選到某家醫院時，canonical／標題指向它的獨立網頁（hospital.html?code= 不會和獨立網頁重複收錄）
function syncCanonical(hosp) {
  const link = document.querySelector('link[rel="canonical"]');
  if (link) link.setAttribute('href', hospitalPageUrl(hosp.code));
  const short = hosp.shortName || getShort(hosp.name) || hosp.name;
  document.title = `${short} 護病比、護理人力與違規紀錄 — 護理職場透明化運動`;
}

// ---------- picker ----------
// 是否已套用任一篩選/搜尋（未套用時預設不列出全部機構）
function hasActiveFilter() {
  return state.searchQuery !== '' || state.levelFilter !== 'all' || state.cityFilter !== 'all';
}

function renderHospitalList() {
  const container = document.getElementById('hospital-list');
  if (!container) return;
  const countEl = document.getElementById('hospital-count');

  // 預設（未篩選）：不顯示整份名單，只給提示
  if (!hasActiveFilter()) {
    if (countEl) countEl.textContent = '—';
    container.innerHTML = `<div class="nurse-picker-hint" style="padding:20px;color:var(--muted);line-height:1.7;">
      請先選擇<strong>層級</strong>或<strong>地點</strong>，或輸入醫院名稱／簡稱／代號來搜尋。</div>`;
    return;
  }

  const q = state.searchQuery.toLowerCase();
  const filtered = state.merged.filter((h) => {
    if (state.levelFilter !== 'all' && h.level !== state.levelFilter) return false;
    if (state.cityFilter !== 'all' && (h.city || '(未知)') !== state.cityFilter) return false;
    if (q) {
      if (h.name.toLowerCase().includes(q)) return true;
      if (h.code.includes(q)) return true;
      if ((h.formerCodes || []).some((c) => c.includes(q))) return true;   // 舊代號也搜得到
      const short = h.shortName || getShort(h.name);
      return !!(short && short.toLowerCase().includes(q));
    }
    return true;
  });

  if (countEl) countEl.textContent = `${filtered.length.toLocaleString()} 家`;

  if (filtered.length === 0) {
    container.innerHTML = `<div class="nurse-picker-hint" style="padding:20px;color:var(--muted);">找不到符合條件的醫院。</div>`;
    return;
  }

  const grouped = { '醫學中心': [], '區域醫院': [], '地區醫院': [] };
  filtered.forEach((h) => { (grouped[h.level] || (grouped['其他'] = grouped['其他'] || [])).push(h); });

  const order = ['醫學中心', '區域醫院', '地區醫院', '其他'];
  container.innerHTML = order
    .filter((lv) => grouped[lv] && grouped[lv].length)
    .map((lv) => `
      <div class="nurse-level-group">
        <div class="nurse-level-title">
          <span class="nurse-level-badge nurse-level-${levelSlug(lv)}">${lv}</span>
          <span class="nurse-level-count">${grouped[lv].length} 家</span>
        </div>
        <div class="nurse-hospital-grid">
          ${grouped[lv].map((h) => {
            const short = h.shortName || getShort(h.name);
            const tip = [h.name, h.city, `代號 ${h.code}`].filter(Boolean).join(' · ');
            if (HAS_PAGES) {
              return `
              <a class="nurse-hospital-chip" href="${pageHref(h.code)}" title="${escapeHtml(tip)}">
                <span class="nurse-hospital-chip-name">${escapeHtml(short || h.name)}</span>
              </a>`;
            }
            return `
              <button type="button" class="nurse-hospital-chip ${h.code === state.currentCode ? 'active' : ''}" data-code="${h.code}" title="${escapeHtml(tip)}">
                <span class="nurse-hospital-chip-name">${escapeHtml(short || h.name)}</span>
              </button>`;
          }).join('')}
        </div>
      </div>`).join('');

  container.querySelectorAll('button.nurse-hospital-chip').forEach((btn) => {
    btn.addEventListener('click', () => selectHospital(btn.dataset.code, true));
  });
}

// ---------- detail ----------
// 瀏覽第 N 家醫院即視為高意圖時刻 → 觸發「加到主畫面」提示
const HOSPITAL_VIEW_INTENT_AT = 2;
function bumpHospitalViewIntent(code) {
  try {
    const KEY = '__nursing_hospital_views';
    const n = (parseInt(localStorage.getItem(KEY) || '0', 10) || 0) + 1;
    localStorage.setItem(KEY, String(n));
    if (n === HOSPITAL_VIEW_INTENT_AT) notePwaIntent('hospital_browse', { showNow: true });
  } catch { /* localStorage 不可用時忽略 */ }
}

// ---------- 子頁簽（避免整頁長捲，各整合區塊分頁切換）----------
function activateHospTab(key) {
  const bar = document.getElementById('hosp-tabs');
  if (!bar) return;
  bar.querySelectorAll('.tab').forEach((b) => {
    const on = b.dataset.tab === key;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  document.querySelectorAll('.hosp-tab-panel').forEach((p) => {
    const on = p.dataset.panel === key;
    p.hidden = !on;
    // 面板由隱藏轉顯示時重算圖表尺寸（Chart.js 於 display:none 建立會是 0 寬）
    if (on && typeof Chart !== 'undefined') {
      p.querySelectorAll('canvas').forEach((cv) => { const ch = Chart.getChart(cv); if (ch) ch.resize(); });
    }
  });
}

function setupHospitalTabs() {
  const bar = document.getElementById('hosp-tabs');
  if (!bar || bar.dataset.wired) return;
  bar.dataset.wired = '1';
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab');
    if (btn && btn.dataset.tab) activateHospTab(btn.dataset.tab);
  });
}

function selectHospital(code, updateUrl = false, { scroll = true } = {}) {
  const hosp = state.byCode.get(code);
  if (!hosp) return;
  if (state.currentCode !== code) bumpHospitalViewIntent(code);
  state.currentCode = code;
  if (updateUrl) setDeepLinkUrl(code);
  if (!STATIC_CODE) renderHospitalList();
  renderHeader(hosp);
  syncCanonical(hosp);
  if (STATIC_CODE) renderStaticExtras(hosp);
  const ph = document.getElementById('hospital-placeholder');
  if (ph) ph.hidden = true;
  document.getElementById('hospital-detail').hidden = false;
  renderNurseSection(code, hosp);
  renderFinancialsSection(code);
  renderPersonnelSection(code);
  renderPlatformSection(hosp);
  renderViolationsSection(code, hosp);
  activateHospTab('nr');   // 每次選院回到第一個頁簽
  renderIcons();
  if (scroll) {
    try { window.scrollTo({ top: document.getElementById('hospital-detail').offsetTop - 60, behavior: 'smooth' }); } catch {}
  }
}

// ---------- 醫院獨立網頁：重點數字（違規／分享） ----------
// 護病比、護理人員兩格由 tools/build-hospital-pages.py 部署時寫好；這裡補上要即時資料的部分。
function renderStaticExtras(hosp) {
  const goTab = (key) => {
    activateHospTab(key);
    const bar = document.getElementById('hosp-tabs');
    if (bar) window.scrollTo({ top: bar.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' });
  };
  document.querySelectorAll('[data-hp-goto]').forEach((el) => {
    el.onclick = (e) => { e.preventDefault(); goTab(el.dataset.hpGoto); };
  });

  const vi = document.getElementById('hp-kpi-vi');
  if (vi) {
    ensureViolRows().then((rows) => {
      const all = matchViolRows(hosp.code, rows);
      const byTag = {};
      all.forEach((r) => { byTag[r.feedTag] = (byTag[r.feedTag] || 0) + 1; });
      vi.querySelector('.hp-kpi-val').textContent = `${all.length} 件`;
      vi.querySelector('.hp-kpi-sub').textContent = all.length
        ? Object.entries(byTag).map(([t, n]) => `${t} ${n}`).join('・')
        : '勞檢・性平・職安查無紀錄';
      vi.classList.toggle('is-bad', all.length > 0);
    }).catch(() => { vi.querySelector('.hp-kpi-sub').textContent = '暫時無法載入'; });
  }

  const pf = document.getElementById('hp-kpi-pf');
  if (pf) {
    ensurePlatformRows().then((rows) => {
      const mine = matchPlatformRows(hosp, rows);
      const recs = mine.map((r) => Number(r.recommendIndex)).filter((v) => v >= 1 && v <= 5);
      pf.querySelector('.hp-kpi-val').textContent = `${mine.length} 筆`;
      pf.querySelector('.hp-kpi-sub').textContent = recs.length
        ? `平均推薦 ${(recs.reduce((a, b) => a + b, 0) / recs.length).toFixed(1)} / 5`
        : '還沒有人分享，歡迎第一個';
    }).catch(() => { pf.querySelector('.hp-kpi-sub').textContent = '暫時無法載入'; });
  }
}

function renderHeader(hosp) {
  // 獨立網頁的醫院主卡（名稱、標籤、地址）部署時已寫好，只需接上追蹤／分享按鈕
  if (STATIC_CODE) {
    renderFollowButton(hosp);
    const btn = document.getElementById('hosp-share-btn');
    if (btn) btn.onclick = () => copyOrShare(hospitalPageUrl(hosp.code), btn, '分享');
    return;
  }
  document.getElementById('hosp-name').textContent = hosp.name;
  const short = hosp.shortName || getShort(hosp.name);

  const cityEl = document.getElementById('hosp-city');
  cityEl.textContent = hosp.city || '未分類';
  cityEl.classList.toggle('unknown', !hosp.city);
  cityEl.hidden = false;

  const lvEl = document.getElementById('hosp-level');
  lvEl.textContent = hosp.level;
  lvEl.className = `nurse-level-badge nurse-level-${levelSlug(hosp.level)}`;

  const lines = [];
  if (short && short !== hosp.name) lines.push(`簡稱：${escapeHtml(short)}`);
  lines.push(`機構代號：${escapeHtml(hosp.code)}`);
  if (hosp.formerCodes && hosp.formerCodes.length) {
    lines.push(`改制前代號：${hosp.formerCodes.map(escapeHtml).join('、')}（資料已合併）`);
  }
  if (hosp.address) lines.push(`地址：${escapeHtml(hosp.address)}`);
  if (hosp.phone) lines.push(`電話：${escapeHtml(hosp.phone)}`);
  document.getElementById('hosp-code').innerHTML = lines.map((l) => `<div>${l}</div>`).join('');

  renderFollowButton(hosp);

  // 分享連結一律給獨立網頁
  const shareBtn = document.getElementById('hosp-share-btn');
  if (shareBtn) {
    shareBtn.onclick = () => {
      copyOrShare(hospitalPageUrl(hosp.code), shareBtn, '分享此機構');
    };
  }
}

// 追蹤（推播）：不在 App 模式時 followHospital 會改為顯示「加到主畫面」教學
function renderFollowButton(hosp) {
  const btn = document.getElementById('hosp-follow-btn');
  if (!btn) return;
  const paint = () => {
    const on = isFollowing(hosp.code);
    btn.classList.toggle('is-following', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.innerHTML = `${icon(on ? 'check' : 'bell', { size: 14 })} <span class="btn-label">${on ? '已追蹤' : '追蹤'}</span>`;
  };
  paint();
  btn.onclick = async () => {
    if (btn.disabled) return;
    const name = hosp.shortName || getShort(hosp.name) || hosp.name;
    btn.disabled = true;
    try {
      if (isFollowing(hosp.code)) {
        await unfollowHospital(hosp.code);
        showToast(`已取消追蹤${name}`, 'info');
      } else if (await followHospital(hosp.code, name)) {
        showToast(`已追蹤${name}：有新分享、財報、護病比、人力監控時會通知你（可到「我的追蹤」調整）`, 'info');
      }
    } finally {
      btn.disabled = false;
      if (state.currentCode === hosp.code) paint();
    }
  };
}

function setupSearch() {
  const search = document.getElementById('hospital-search');
  if (!search) return;
  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.searchQuery = (search.value || '').trim();
      renderHospitalList();
    }, 200);
  });
}

// 地點篩選：依機構數 desc 列出縣市（(未知) 殿後），mirror 護病比頁
// 地點篩選：依醫院數由多到少，(未知) 殿後（共用 js/picker-filters.js）
function renderCityFilter() {
  mountCityFilter(document.getElementById('city-filter'), state.merged, (city) => {
    state.cityFilter = city;
    renderHospitalList();
  });
}

function setupLevelFilter() {
  bindChipGroup('.nurse-level-filter', 'level', (lv) => { state.levelFilter = lv; renderHospitalList(); });
}

// ---------- init ----------
export async function initHospital() {
  const container = document.getElementById('hospital-list');
  if (container) container.innerHTML = skeletonRows(6);
  try {
    await Promise.all([loadBaseData(), ensureShortLoaded().catch(() => {})]);
    setupHospitalTabs();
    if (!STATIC_CODE) {
      setupSearch();
      setupLevelFilter();
      renderCityFilter();
      renderHospitalList();
      // 簡稱載完後重繪清單（顯示簡稱）
      window.addEventListener('hospitalShortNamesReady', () => renderHospitalList(), { once: true });
    }

    const code = parseDeepLinkCode();
    // 目錄頁帶 ?code=（舊連結、推播通知）→ 轉到該院獨立網頁，保留 tab 等其他參數
    // nopage=1：從 404.html 轉回來（該代碼沒有獨立網頁），就地展開，避免來回轉址
    if (HAS_PAGES && !STATIC_CODE && code && state.byCode.has(code) && !new URL(location.href).searchParams.has('nopage')) {
      const u = new URL(location.href);
      u.searchParams.delete('code');
      location.replace(pageHref(code) + u.search + u.hash);
      return;
    }
    if (code && state.byCode.has(code)) {
      // 獨立網頁：首屏是摘要，不自動捲到詳細資料
      selectHospital(code, false, { scroll: !STATIC_CODE || readCodeParam('code') != null });
      // 推播通知點進來會帶 &tab=（pf 分享平台／fi 財務／nr 護病比），直接打開對應頁簽
      const tab = new URL(location.href).searchParams.get('tab');
      if (tab && document.querySelector(`#hosp-tabs .tab[data-tab="${CSS.escape(tab)}"]`)) activateHospTab(tab);
    } else if (code) {
      setDeepLinkUrl(null, true);
    }
    window.addEventListener('popstate', () => {
      const c = parseDeepLinkCode();
      if (c && state.byCode.has(c)) selectHospital(c, false);
    });
    renderIcons();
  } catch (e) {
    console.error(e);
    if (container) {
      container.innerHTML = `<div class="card" style="text-align:center;color:var(--danger);padding:40px 24px;">資料載入失敗：${e.message}</div>`;
    }
  }
}

