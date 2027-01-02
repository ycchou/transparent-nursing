// picker-filters.js — 醫院挑選器共用的篩選區塊（護病比、機構總覽、人力監控、財務），面板本身見 filter-panel.js。

const UNKNOWN = '(未知)';
const LEVELS = ['醫學中心', '區域醫院', '地區醫院'];

/** 沒有縣市資料的醫院歸在「(未知)」 */
export const cityOf = (h) => h.city || UNKNOWN;

export const levelGroup = (levels = LEVELS) => ({ key: 'level', title: '層級', options: levels.map((value) => ({ value })) });

/** 地點區塊：依醫院數由多到少，「(未知)」殿後 */
export function cityGroup(hospitals) {
  const counts = {};
  hospitals.forEach((h) => { const c = cityOf(h); counts[c] = (counts[c] || 0) + 1; });
  const options = Object.entries(counts)
    .sort((a, b) => (a[0] === UNKNOWN) - (b[0] === UNKNOWN) || b[1] - a[1])
    .map(([value, count]) => ({ value, count }));
  return { key: 'city', title: '地點', unit: '個縣市', options };
}

/** 醫院層級 → 層級 badge 的 class 後綴 */
export function levelSlug(lv) {
  return { '醫學中心': 'mc', '區域醫院': 'rg', '地區醫院': 'dt' }[lv] || 'other';
}
