// 篩選器：縣市、機構類別、推薦指數、工時、加班費 + 機構名稱搜尋
import { COMMON_FIELDS } from './config.js?v=198a943313';
import { getShort as getHospitalShort } from './hospital-shortname.js?v=198a943313';
import { escapeHtml, isFieldBlocked } from './moderation.js?v=198a943313';
import { icon } from './icons.js?v=198a943313';

const INSTITUTION_TYPES = ['醫學中心', '區域醫院', '地區醫院', '診所', '護理之家', '長照機構', '居護所', '其他'];
const RECOMMEND_LABELS = { 5: '非常推薦', 4: '推薦', 3: '保留', 2: '不推薦', 1: '非常不推薦' };
const OVERTIME_OPTIONS = ['一律給', '合理範圍給', '主管判斷', '一律不給'];
const HOURS_OPTIONS    = ['35-40', '40-45', '45-50', '50-55', '55-60', '60+'];

// 勞動強度／職場安全的共通題（10 類表單都有），選項直接取自 config.js，表單改選項時自動跟上。
// 改版前的舊投稿沒有這些題目 → 選了這類條件就只會留下新版投稿。
export const LABOR_FILTER_KEYS = ['lateLeave', 'mealBreak', 'rosterChange', 'violenceFreq'];
const LABOR_FILTER_TITLES = { lateLeave: '延遲下班', mealBreak: '可以吃飯嗎', rosterChange: '批班／刪人／換休', violenceFreq: '每月暴力事件' };
const fieldOptions = (key) => COMMON_FIELDS.find((f) => f.key === key)?.options || [];

// 台灣全部縣市，照地理位置排序（北 → 南 → 東 → 離島）
const LOCATIONS = [
  '台北市', '新北市', '基隆市', '桃園市', '新竹市', '新竹縣',
  '苗栗縣', '台中市', '彰化縣', '南投縣', '雲林縣',
  '嘉義市', '嘉義縣', '台南市', '高雄市', '屏東縣',
  '宜蘭縣', '花蓮縣', '台東縣',
  '澎湖縣', '金門縣', '連江縣',
];

const defaultState = () => ({
  q: '',
  location: new Set(),
  institutionType: new Set(),
  weeklyHours: new Set(),
  overtimePolicy: new Set(),
  recommendIndex: new Set(),
  ...Object.fromEntries(LABOR_FILTER_KEYS.map((k) => [k, new Set()])),
});

export function createFilterState() {
  return defaultState();
}

/**
 * 渲染篩選面板
 * @param {HTMLElement} container
 * @param {Object} state
 * @param {Function} onChange
 */
// ── 可折疊的篩選區塊 ──
// 手機上條件一多，面板會很長：每個區塊做成 <details>，手機預設收起（有選條件的自動展開），
// 標題旁顯示「已選 N」；電腦預設全開。使用者手動開合的狀態記住，重繪（切類別、資料載入）後不變。
const sectionOpen = new Map();   // key → boolean
const isMobile = () => typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches;
const LOCATION_PREVIEW = 8;      // 手機上「地點」先顯示前幾名，其餘按「更多」展開

function section(key, title, optionsHtml, selected, extra = '') {
  const open = sectionOpen.has(key) ? sectionOpen.get(key) : (!isMobile() || selected > 0);
  return `
    <details class="filter-section fs-collapsible" data-fs="${key}"${open ? ' open' : ''}>
      <summary>
        <h4>${title}</h4>
        <span class="fs-sel"${selected ? '' : ' hidden'}>已選 ${selected}</span>
        <span class="fs-chev" aria-hidden="true">${icon('chevron-down', { size: 16 })}</span>
      </summary>
      <div class="filter-options">${optionsHtml}</div>${extra}
    </details>`;
}

export function renderFilters(container, state, onChange, rows = []) {
  container.innerHTML = `
    <div class="filter-panel">
      <div class="filter-section">
        <h4>關鍵字</h4>
        <input id="filter-q" type="search" placeholder="搜尋機構、單位、短評、序號 (#42)..."
          style="width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:8px;font-size:0.92rem;font-family:inherit;color:var(--ink);"
          value="${escapeHtml(state.q || '')}" />
      </div>

      ${locationGroup(state, rows)}
      ${chipGroup('institutionType', '機構類別', INSTITUTION_TYPES, state)}
      ${chipGroup('weeklyHours', '每週工時', HOURS_OPTIONS, state)}
      ${chipGroup('overtimePolicy', '加班費合規', OVERTIME_OPTIONS, state)}
      ${chipGroup('recommendIndex', '推薦指數', [5, 4, 3, 2, 1], state, (v) => RECOMMEND_LABELS[v])}
      ${LABOR_FILTER_KEYS.map((k) => chipGroup(k, LABOR_FILTER_TITLES[k], fieldOptions(k), state)).join('')}

      <button id="filter-reset" class="btn btn-ghost" style="width:100%;margin-top:8px;">清除全部條件</button>
    </div>
  `;

  // chips
  container.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.key;
      const val = chip.dataset.value;
      const set = state[key];
      // 推薦指數需數字
      const v = key === 'recommendIndex' ? Number(val) : val;
      if (set.has(v)) set.delete(v); else set.add(v);
      chip.classList.toggle('active');
      const sel = chip.closest('.fs-collapsible')?.querySelector('.fs-sel');
      if (sel) { sel.textContent = `已選 ${set.size}`; sel.hidden = !set.size; }
      onChange();
    });
  });
  container.querySelectorAll('.fs-collapsible').forEach((d) => {
    d.addEventListener('toggle', () => sectionOpen.set(d.dataset.fs, d.open));
  });
  container.querySelectorAll('[data-fs-more]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = btn.closest('.fs-collapsible');
      const all = sec.classList.toggle('fs-show-all');
      btn.textContent = all ? '收起' : btn.dataset.fsMore;
    });
  });

  // search
  const input = container.querySelector('#filter-q');
  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.q = input.value.trim();
      onChange();
    }, 200);
  });

  // reset
  container.querySelector('#filter-reset').addEventListener('click', () => {
    Object.assign(state, defaultState());
    sectionOpen.clear();
    renderFilters(container, state, onChange, rows);
    onChange();
  });
}

// 地點篩選：依填寫數量由多到少排列縣市，並在每個選項顯示筆數（mirror 機構總覽頁）。
// rows 為空（資料尚未載入）時，退回顯示全部縣市、照地理序、不帶數字。
function locationGroup(state, rows) {
  const counts = {};
  (rows || []).forEach((r) => {
    if (r.location) counts[r.location] = (counts[r.location] || 0) + 1;
  });
  const keys = Object.keys(counts);
  const ordered = keys.length
    ? keys.sort((a, b) => counts[b] - counts[a])
    : LOCATIONS;
  const chips = ordered.map((c, i) => {
    const isOn = state.location.has(c);
    const n = counts[c] || 0;
    const badge = n ? ` <span style="opacity:.55;font-size:0.82em;">${n}</span>` : '';
    // c 來自投稿的 location 欄位（使用者可填任意字串）→ 必須跳脫
    const safe = escapeHtml(c);
    // 前幾名以外的縣市：手機上先收起（已選的照樣顯示）
    const extra = i >= LOCATION_PREVIEW && !isOn ? ' fs-extra' : '';
    return `<span class="filter-chip ${isOn ? 'active' : ''}${extra}" data-key="location" data-value="${safe}">${safe}${badge}</span>`;
  }).join('');
  const hidden = ordered.filter((c, i) => i >= LOCATION_PREVIEW && !state.location.has(c)).length;
  const more = hidden ? `<button type="button" class="fs-more" data-fs-more="更多 ${hidden} 個縣市">更多 ${hidden} 個縣市</button>` : '';
  return section('location', '地點', chips, state.location.size, more);
}

function chipGroup(key, title, values, state, labelFn) {
  const chips = values.map((v) => {
    const isOn = state[key].has(key === 'recommendIndex' ? Number(v) : v);
    return `<span class="filter-chip ${isOn ? 'active' : ''}" data-key="${key}" data-value="${v}">${labelFn ? labelFn(v) : v}</span>`;
  }).join('');
  return section(key, title, chips, state[key].size);
}

/** 套用篩選 */
export function applyFilters(rows, state) {
  const q = (state.q || '').toLowerCase();
  return rows.filter((r) => {
    if (state.location && state.location.size && !state.location.has(r.location)) return false;
    if (state.institutionType.size && !state.institutionType.has(r.institutionType)) return false;
    if (state.weeklyHours.size && !state.weeklyHours.has(r.weeklyHours)) return false;
    if (state.overtimePolicy.size && !state.overtimePolicy.has(r.overtimePolicy)) return false;
    if (state.recommendIndex.size && !state.recommendIndex.has(Number(r.recommendIndex))) return false;
    for (const k of LABOR_FILTER_KEYS) {
      if (state[k]?.size && !state[k].has(r[k])) return false;
    }
    if (q) {
      // 序號比對：支援 "#42" / "42" / "#0042"，需完整等於該筆 _seq
      const seqQuery = q.replace(/^#/, '').trim();
      if (seqQuery && /^\d+$/.test(seqQuery) && Number(seqQuery) === r._seq) {
        return true;
      }
      const short = getHospitalShort(r.institutionName) || '';
      // 被 AI 審稿屏蔽的短評不納入比對，避免用關鍵字搜尋反推被遮住的內容
      const searchableComment = isFieldBlocked(r, 'comment') ? '' : (r.comment || '');
      const hay = `${r.institutionName || ''} ${short} ${r.unitName || ''} ${searchableComment} ${r.location || ''} #${r._seq || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
