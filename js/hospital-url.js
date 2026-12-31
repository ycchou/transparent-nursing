// hospital-url.js — 連到某家醫院的網址，全站共用。
//
// 部署內容（_site）有每家醫院的獨立網頁 hospital-<代碼>.html（tools/build-hospital-pages.py 產生），
// tools/build-site.py 會把下面的 HOSP_PAGES 改成 true。直接開 repo 開發時沒有獨立網頁，
// 改連 hospital.html?code=（在機構總覽原地展開）。
// 獨立網頁只做給評鑑醫院；萬一連到沒有獨立網頁的代碼，404.html 會轉回 hospital.html?code=。

export const HOSP_PAGES = false;

/** @param {string} code 機構代碼 @param {string} [query] 額外參數（例 'tab=pf'，不含 ?） */
export function hospitalHref(code, query = '') {
  const c = encodeURIComponent(code);
  if (HOSP_PAGES) return `hospital-${c}.html${query ? '?' + query : ''}`;
  return `hospital.html?code=${c}${query ? '&' + query : ''}`;
}
