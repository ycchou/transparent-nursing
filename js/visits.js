// visits.js — 首頁匿名訪客計數（今日 / 累計）。
// 後端：Cloudflare Worker + D1（見 worker/）。UV 去重：同一裝置當天只計一次，靠 localStorage。
//
import { isForcedFresh } from './fresh-data.js?v=6215165d91';

// 部署 Worker 後，把下面網址換成你的 *.workers.dev（或自訂路由）：
const VISITS_API = 'https://tn-visits.ycchou-1005.workers.dev';

const DAY_KEY = 'tn_visit_day';
// 今日／累積人次快取：同一天內再開首頁直接用快取，不打 Worker；重新整理（F5、下拉）才重抓
const STATS_KEY = 'tn_visit_stats';

// Asia/Taipei（UTC+8）當天日期字串，與後端一致
function taipeiToday() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

// 回傳近 N 天每日訪客 [{ day, count }, ...]；錯誤或無資料回 null
export async function getVisitHistory(n = 30) {
  try {
    const res = await fetch(VISITS_API + '/stats?history=' + encodeURIComponent(n));
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data.history) ? data.history : null;
  } catch (_) {
    return null;
  }
}

// 回傳 { today, total }；任何錯誤都回 null（呼叫端保持顯示「—」，不影響首頁其他內容）
export async function getVisitStats() {
  const today = taipeiToday();

  let firstVisitToday = true;
  try { firstVisitToday = localStorage.getItem(DAY_KEY) !== today; } catch (_) {}

  if (!firstVisitToday && !isForcedFresh()) {
    try {
      const c = JSON.parse(localStorage.getItem(STATS_KEY) || 'null');
      if (c && c.day === today && c.data) return c.data;
    } catch (_) {}
  }

  try {
    const res = firstVisitToday
      ? await fetch(VISITS_API + '/hit', { method: 'POST' })
      : await fetch(VISITS_API + '/stats');
    if (!res.ok) return null;
    const data = await res.json();
    try {
      if (firstVisitToday) localStorage.setItem(DAY_KEY, today);
      localStorage.setItem(STATS_KEY, JSON.stringify({ day: today, data }));
    } catch (_) {}
    return data;
  } catch (_) {
    return null;
  }
}
