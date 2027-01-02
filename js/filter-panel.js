// filter-panel.js — 全站共用的篩選面板（分享平台、統計、違規紀錄、機構總覽、護病比、人力、財務）。
//
// 規則全站一致：同一區塊可複選（任一符合）、不同區塊同時成立、沒選＝不限；
// 每個區塊可收合、標題旁顯示「已選 N」、最下面「清除全部條件」，外層標題顯示「已套用 N 項」。
//
//   const filters = createFilters(['level', 'city']);            // { q: '', level: Set, city: Set }
//   mountFilterPanel(el, { state: filters, groups: [...], onChange: render });
//   rows.filter((r) => matches(filters.level, r.level));
//
// groups：[{ key, title, options: [{ value, label?, count?, tip?, title?, dot? }], unit? }]
//   unit（例：'個縣市'）：選項很多的區塊，手機上先顯示前 8 個，其餘按「更多 N 個縣市」展開。
// 關鍵字二選一：keyword（面板內的搜尋框 placeholder）或 searchInput（頁面上既有的搜尋框元素）。
// onChange 回傳符合筆數時，手機底部的按鈕會顯示「查看結果（N 筆）」；countUnit 預設「筆」。
import { escapeHtml } from './moderation.js?v=df2addc845';
import { icon } from './icons.js?v=df2addc845';

const PREVIEW = 8;
const MOBILE_OPEN_MAX = 3;       // 手機上：區塊不多的頁面直接展開，少點一次
const sectionOpen = new Map();   // key → boolean：使用者手動開合的狀態，重繪後不變
const boundInputs = new WeakMap();   // 頁面既有搜尋框 → 目前的處理函式（重繪時不重複綁定）
const isMobile = () => typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches;

export function createFilters(keys) {
  return { q: '', ...Object.fromEntries(keys.map((k) => [k, new Set()])) };
}

/** 已套用幾個條件（關鍵字算一個） */
export function activeCount(state) {
  return Object.values(state).reduce((n, v) => n + (v instanceof Set ? v.size : (v ? 1 : 0)), 0);
}

/** 沒選＝不限；有選＝任一符合 */
export function matches(set, value) {
  return !set || !set.size || set.has(value);
}

function clearFilters(state) {
  Object.keys(state).forEach((k) => { if (state[k] instanceof Set) state[k].clear(); else state[k] = ''; });
}

function groupHtml(g, state, openOnMobile) {
  const selected = state[g.key];
  const isExtra = (o, i) => !!g.unit && i >= PREVIEW && !selected.has(o.value);
  // 選項可能來自投稿或政府資料的任意字串 → 一律跳脫
  const chips = g.options.map((o, i) => {
    const on = selected.has(o.value);
    const attrs = `${o.tip ? ` data-tip="${escapeHtml(o.tip)}"` : ''}${o.title ? ` title="${escapeHtml(o.title)}"` : ''}`;
    return `<button type="button" class="filter-chip${on ? ' active' : ''}${isExtra(o, i) ? ' fs-extra' : ''}" aria-pressed="${on}" data-key="${g.key}" data-value="${escapeHtml(String(o.value))}" data-i="${i}"${attrs}>${
      o.dot ? `<span class="nurse-compliance-dot nurse-compliance-${o.dot}"></span> ` : ''}${escapeHtml(String(o.label ?? o.value))}${
      o.count != null ? ` <span class="chip-count">${o.count}</span>` : ''}</button>`;
  }).join('');
  const hidden = g.options.filter(isExtra).length;
  const more = `更多 ${hidden} ${g.unit}`;
  const open = sectionOpen.has(g.key) ? sectionOpen.get(g.key) : (!isMobile() || openOnMobile || selected.size > 0);
  return `
    <details class="filter-section fs-collapsible" data-fs="${g.key}"${open ? ' open' : ''}>
      <summary>
        <h4>${g.title}</h4>
        <span class="fs-sel"${selected.size ? '' : ' hidden'}>已選 ${selected.size}</span>
        <span class="fs-chev" aria-hidden="true">${icon('chevron-down', { size: 16 })}</span>
      </summary>
      <div class="filter-options">${chips}</div>${hidden ? `<button type="button" class="fs-more" data-fs-more="${more}">${more}</button>` : ''}
    </details>`;
}

export function mountFilterPanel(container, { state, groups, onChange, keyword, searchInput, countUnit = '筆' }) {
  if (!container) return;
  container.innerHTML = `
    <div class="filter-panel">
      ${keyword ? `<div class="filter-section">
        <h4>關鍵字</h4>
        <input id="filter-q" type="search" class="filter-search" aria-label="關鍵字" placeholder="${escapeHtml(keyword)}" value="${escapeHtml(state.q || '')}" />
      </div>` : ''}
      ${groups.map((g) => groupHtml(g, state, groups.length <= MOBILE_OPEN_MAX)).join('')}
      <div class="filter-actions">
        <button id="filter-reset" type="button" class="btn btn-ghost filter-reset">清除全部條件</button>
        <button id="filter-done" type="button" class="btn btn-primary filter-done">查看結果</button>
      </div>
    </div>`;

  const panel = container.closest('.stat-filter-panel');
  const badge = panel?.querySelector('.stat-filter-badge');
  const updateBadge = () => {
    if (!badge) return;
    const n = activeCount(state);
    badge.hidden = n === 0;
    badge.textContent = `已套用 ${n} 項`;
  };
  const done = container.querySelector('#filter-done');
  const changed = () => {
    updateBadge();
    const n = onChange();
    done.textContent = typeof n === 'number' ? `查看結果（${n.toLocaleString()} ${countUnit}）` : '查看結果';
  };
  // 手機：收起面板並回到面板位置，結果就在正下方
  done.addEventListener('click', () => {
    if (!panel) return;
    panel.open = false;
    panel.scrollIntoView({ block: 'start' });
  });
  updateBadge();

  container.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const g = groups.find((x) => x.key === chip.dataset.key);
      const set = state[g.key];
      const { value } = g.options[Number(chip.dataset.i)];
      if (!set.delete(value)) set.add(value);
      chip.classList.toggle('active', set.has(value));
      chip.setAttribute('aria-pressed', String(set.has(value)));
      const sel = chip.closest('.fs-collapsible').querySelector('.fs-sel');
      sel.textContent = `已選 ${set.size}`;
      sel.hidden = !set.size;
      changed();
    });
  });
  container.querySelectorAll('.fs-collapsible > summary').forEach((s) => {
    // 只記使用者自己點的開合（toggle 事件在初次插入時也會觸發）
    s.addEventListener('click', () => sectionOpen.set(s.parentElement.dataset.fs, !s.parentElement.open));
  });
  container.querySelectorAll('[data-fs-more]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const all = btn.closest('.fs-collapsible').classList.toggle('fs-show-all');
      btn.textContent = all ? '收起' : btn.dataset.fsMore;
    });
  });

  const input = searchInput || container.querySelector('#filter-q');
  let timer;
  if (input) {
    const onInput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { state.q = input.value.trim(); changed(); }, 200);
    };
    if (boundInputs.has(input)) input.removeEventListener('input', boundInputs.get(input));
    boundInputs.set(input, onInput);
    input.addEventListener('input', onInput);
  }

  container.querySelector('#filter-reset').addEventListener('click', () => {
    clearTimeout(timer);
    clearFilters(state);
    sectionOpen.clear();
    if (searchInput) searchInput.value = '';
    mountFilterPanel(container, { state, groups, onChange, keyword, searchInput, countUnit });
    onChange();
  });
}
