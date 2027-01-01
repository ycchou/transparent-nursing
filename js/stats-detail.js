// 統計摘要頁（stats.html）的細項：擴充 KPI、各類別薪資表、年資分布、各場域專屬題目。
// 專屬題目清單由 tools/build-stats-schema.mjs 從表單產生（js/stats-schema.js），表單改題目後自動跟上。
import { CATEGORIES, isPlausible } from './config.js?v=6cc8969d9b';
import { STATS_SCHEMA } from './stats-schema.js?v=6cc8969d9b';
import { percentile } from './stats-kpi.js?v=6cc8969d9b';

export const MIN_N = 5;   // 少於這個筆數不顯示比例（避免一兩筆就下結論，也降低被反推的風險）

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const nums = (rows, key) => rows.map((r) => r[key])
  .filter((v) => typeof v === 'number' && Number.isFinite(v) && v > 0 && isPlausible(key, v))
  .sort((a, b) => a - b);

// ===== KPI =====
export function computeExtraKpis(rows) {
  const sal = nums(rows, 'annualSalary');
  const mon = nums(rows, 'monthlyBase');
  const hrs = rows.filter((r) => r.weeklyHours);
  const longHrs = hrs.filter((r) => r.weeklyHours === '55-60' || r.weeklyHours === '60+').length;
  const vio = rows.filter((r) => r.violenceFreq);
  const vioAny = vio.filter((r) => r.violenceFreq !== '完全沒有').length;
  const meal = rows.filter((r) => r.mealBreak);
  const mealNo = meal.filter((r) => r.mealBreak !== '通常可以').length;
  const insts = new Set(rows.map((r) => (r.institutionName || '').trim()).filter(Boolean));
  return {
    institutions: insts.size,
    salaryMedian: sal.length >= MIN_N ? percentile(sal, 50) : null,
    monthlyMedian: mon.length >= MIN_N ? percentile(mon, 50) : null,
    longHoursPct: hrs.length >= MIN_N ? pct(longHrs, hrs.length) : null,
    violencePct: vio.length >= MIN_N ? pct(vioAny, vio.length) : null,
    noMealPct: meal.length >= MIN_N ? pct(mealNo, meal.length) : null,
  };
}

// ===== 水平比例條（HTML，比 canvas 輕，題目多也不卡）=====
function barsHTML(items, total, { multi = false, tone = 'primary' } = {}) {
  const max = Math.max(1, ...items.map((it) => it.n));
  return `<ul class="sd-bars sd-tone-${tone}">${items.map((it) => {
    const p = pct(it.n, total);
    return `<li class="sd-bar${it.n === max && it.n > 0 ? ' is-top' : ''}">
      <span class="sd-bar-label">${esc(it.label)}</span>
      <span class="sd-bar-track"><span class="sd-bar-fill" style="width:${total ? (it.n / total) * 100 : 0}%"></span></span>
      <span class="sd-bar-val">${p}%<small>${it.n}</small></span>
    </li>`;
  }).join('')}</ul>${multi ? '<div class="sd-note">可複選，比例為勾選人數 ÷ 作答人數</div>' : ''}`;
}

/** 一題的分布：只算有作答的列；不在選項內的答案（自填「其他」）歸到「其他（自填）」 */
export function fieldDistribution(rows, field) {
  const answered = rows.filter((r) => r[field.key] !== '' && r[field.key] != null);
  const counts = new Map(field.options.map((o) => [o, 0]));
  let other = 0;
  for (const r of answered) {
    const v = String(r[field.key]);
    if (field.multi) {
      const parts = v.split('、').map((s) => s.trim()).filter(Boolean);
      let hit = false;
      for (const o of field.options) if (parts.includes(o)) { counts.set(o, counts.get(o) + 1); hit = true; }
      if (!hit) other += 1;
    } else if (counts.has(v)) counts.set(v, counts.get(v) + 1);
    else other += 1;
  }
  const items = field.options.map((o) => ({ label: /^[1-5]$/.test(o) ? `${o} 分` : o, n: counts.get(o) }));
  if (other) items.push({ label: '其他（自填）', n: other });
  return { total: answered.length, items };
}

function fieldCardHTML(rows, field) {
  const { total, items } = fieldDistribution(rows, field);
  const rating = field.options.every((o) => /^[1-5]$/.test(o));
  let extra = '';
  if (rating && total >= MIN_N) {
    const vals = rows.map((r) => Number(r[field.key])).filter((v) => v >= 1 && v <= 5);
    extra = `<span class="sd-avg">平均 ${(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)}</span>`;
  }
  return `<div class="sd-card">
    <div class="sd-card-head">
      <h4>${esc(field.label)}</h4>
      <span class="sd-n">${extra}${total} 人作答${field.conditional ? '<em>（條件題）</em>' : ''}</span>
    </div>
    ${total >= MIN_N ? barsHTML(items, total, { multi: field.multi }) : `<div class="sd-empty">樣本不足（少於 ${MIN_N} 筆）</div>`}
  </div>`;
}

/** 各場域專屬題目：依表單分區分組，每題一張卡 */
export function renderSpecificSection(container, rows, slug) {
  const groups = STATS_SCHEMA[slug] || [];
  const catRows = rows.filter((r) => r._category === slug);
  const cat = CATEGORIES.find((c) => c.slug === slug);
  if (!groups.length) { container.innerHTML = '<div class="sd-empty">這一類沒有專屬題目</div>'; return; }
  container.innerHTML = `
    <div class="sd-spec-meta">${esc(cat?.name || slug)}：共 <strong>${catRows.length.toLocaleString()}</strong> 筆分享、
      ${groups.reduce((a, g) => a + g.fields.length, 0)} 題專屬題目</div>
    ${groups.map((g) => `
      <div class="sd-group">
        <h3 class="sd-group-title">${esc(g.section)}</h3>
        <div class="sd-grid">${g.fields.map((f) => fieldCardHTML(catRows, f)).join('')}</div>
      </div>`).join('')}`;
}

// ===== 各類別薪資表 =====
export function renderSalaryTable(container, rows) {
  const fmt = (v, d = 0) => (v == null ? '—' : v.toFixed(d));
  const all = nums(rows, 'annualSalary');
  const lo = all.length ? percentile(all, 5) : 40;
  const hi = all.length ? percentile(all, 95) : 120;
  const pos = (v) => Math.max(0, Math.min(100, ((v - lo) / (hi - lo || 1)) * 100));
  const line = (name, rs, cls = '') => {
    const s = nums(rs, 'annualSalary');
    const m = nums(rs, 'monthlyBase');
    const ok = s.length >= MIN_N;
    const p25 = ok ? percentile(s, 25) : null, p50 = ok ? percentile(s, 50) : null, p75 = ok ? percentile(s, 75) : null;
    return `<tr class="${cls}">
      <th scope="row">${esc(name)}</th>
      <td class="text-right">${s.length}</td>
      <td class="sd-range-cell">${ok ? `<span class="sd-range"><span class="sd-range-box" style="left:${pos(p25)}%;width:${Math.max(1, pos(p75) - pos(p25))}%"></span><span class="sd-range-mid" style="left:${pos(p50)}%"></span></span>` : '<span class="sd-muted">樣本不足</span>'}</td>
      <td class="text-right sd-col-q">${fmt(p25, 1)}</td>
      <td class="text-right"><strong>${fmt(p50, 1)}</strong></td>
      <td class="text-right sd-col-q">${fmt(p75, 1)}</td>
      <td class="text-right">${m.length >= MIN_N ? fmt(percentile(m, 50), 1) : '—'}</td>
    </tr>`;
  };
  const cats = CATEGORIES.map((c) => ({ c, rs: rows.filter((r) => r._category === c.slug) }))
    .sort((a, b) => (percentile(nums(b.rs, 'annualSalary'), 50) || 0) - (percentile(nums(a.rs, 'annualSalary'), 50) || 0));
  container.innerHTML = `
    <div class="sd-table-wrap"><table class="sd-table">
      <thead><tr>
        <th>工作場域</th><th class="text-right">筆數</th><th>年薪 P25～P75</th>
        <th class="text-right sd-col-q">P25</th><th class="text-right">中位數</th><th class="text-right sd-col-q">P75</th>
        <th class="text-right">月薪<span class="sd-col-q">＋津貼中位數</span></th>
      </tr></thead>
      <tbody>
        ${line('全部', rows, 'sd-row-all')}
        ${cats.map(({ c, rs }) => line(c.name, rs)).join('')}
      </tbody>
    </table></div>
    <div class="sd-note">年薪單位萬元、月薪單位千元；依年薪中位數排序。條狀圖的框是中間 50% 的人（P25～P75），直線是中位數。少於 ${MIN_N} 筆不計，明顯填錯單位的數字已排除。</div>`;
}

// ===== 年資分布 =====
const YEAR_BUCKETS = [
  { label: '未滿 1 年', test: (v) => v < 1 },
  { label: '1～3 年', test: (v) => v >= 1 && v < 3 },
  { label: '3～5 年', test: (v) => v >= 3 && v < 5 },
  { label: '5～10 年', test: (v) => v >= 5 && v < 10 },
  { label: '10～20 年', test: (v) => v >= 10 && v < 20 },
  { label: '20 年以上', test: (v) => v >= 20 },
];
export function renderYearsDistribution(container, rows) {
  const block = (key, title) => {
    const vals = rows.map((r) => r[key]).filter((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && isPlausible(key, v));
    if (vals.length < MIN_N) return `<div class="sd-sub"><h4>${title}</h4><div class="sd-empty">樣本不足</div></div>`;
    const sorted = [...vals].sort((a, b) => a - b);
    const items = YEAR_BUCKETS.map((b) => ({ label: b.label, n: vals.filter(b.test).length }));
    return `<div class="sd-sub"><h4>${title}<span class="sd-n">中位數 ${percentile(sorted, 50).toFixed(1)} 年 · ${vals.length} 人</span></h4>${barsHTML(items, vals.length)}</div>`;
  };
  container.innerHTML = block('yearsTotal', '累計護理年資') + block('yearsCurrent', '現職年資');
}
