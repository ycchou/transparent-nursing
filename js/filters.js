// 篩選器：縣市、機構類別、推薦指數、工時、加班費 + 機構名稱搜尋
import { COMMON_FIELDS } from './config.js?v=df2addc845';
import { getShort as getHospitalShort } from './hospital-shortname.js?v=df2addc845';
import { isFieldBlocked } from './moderation.js?v=df2addc845';
import { createFilters, mountFilterPanel } from './filter-panel.js?v=df2addc845';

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

const FILTER_KEYS = ['location', 'institutionType', 'weeklyHours', 'overtimePolicy', 'recommendIndex', ...LABOR_FILTER_KEYS];

/** @param {string[]} [extraKeys] 頁面自己多加的區塊（統計頁的單位類型），由該頁自行套用 */
export function createFilterState(extraKeys = []) {
  return createFilters([...extraKeys, ...FILTER_KEYS]);
}

/**
 * 渲染分享資料的篩選面板（分享平台、統計頁共用）
 * @param {Object[]} rows  用來統計各縣市筆數
 * @param {Object[]} [leading]  放在最前面的額外區塊
 */
export function renderFilters(container, state, onChange, rows = [], leading = []) {
  const plain = (key, title, values) => ({ key, title, options: values.map((value) => ({ value })) });
  mountFilterPanel(container, {
    state,
    onChange,
    keyword: '搜尋機構、單位、短評、序號 (#42)...',
    groups: [
      ...leading,
      locationGroup(rows),
      plain('institutionType', '機構類別', INSTITUTION_TYPES),
      plain('weeklyHours', '每週工時', HOURS_OPTIONS),
      plain('overtimePolicy', '加班費合規', OVERTIME_OPTIONS),
      { key: 'recommendIndex', title: '推薦指數', options: [5, 4, 3, 2, 1].map((value) => ({ value, label: RECOMMEND_LABELS[value] })) },
      ...LABOR_FILTER_KEYS.map((k) => plain(k, LABOR_FILTER_TITLES[k], fieldOptions(k))),
    ],
  });
}

// 地點：依填寫數量由多到少並顯示筆數；資料尚未載入時列出全部縣市、照地理序、不帶數字。
function locationGroup(rows) {
  const counts = {};
  rows.forEach((r) => { if (r.location) counts[r.location] = (counts[r.location] || 0) + 1; });
  const keys = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  return {
    key: 'location', title: '地點', unit: '個縣市',
    options: (keys.length ? keys : LOCATIONS).map((value) => ({ value, count: counts[value] })),
  };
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
