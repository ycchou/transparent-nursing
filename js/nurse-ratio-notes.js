// 三班護病比的個別醫院註記：官方資料本身的特殊狀況（整修停床、占床率極低等），
// 不然頁面只會看到一片空白或一個看似達標的數字，讓人以為網站壞了或誤判。
//
//   note         顯示在該院護病比區塊上方的說明（HTML，可含 <strong>）
//   unreliable   { 月份: 原因 }：該月比例因占床率極低而不具代表性 →
//                KPI 標「僅供參考」、折線圖提示框加註，且不據以判定達標（合規分類視為「未報」）
// 鍵為機構代號（hosp.id／hosp.code）。資料來源：健保署「VPN 登錄之各月份三班護病比」公告附註。

export const NURSE_RATIO_NOTES = {
  // 台北長庚：113 年 9 月起清床整修，115 年 8、9 月公告附註「急性一般病床數及占床率為 0，係因該院整修」
  '1101010012': {
    note: '健保署公告附註：<strong>台北長庚整修中</strong>，自 113 年 10 月起急性一般病床為 0，因此沒有三班護病比可計算。'
      + '長庚體系可參考同一機構的<a href="nurse-ratio.html?id=1132070011" class="link">林口長庚</a>。',
    unreliable: { '11309': '當月占床率僅 1.7%（整修清床中），比例不具代表性' },
  },
};

export function nurseRatioNote(hosp) {
  return NURSE_RATIO_NOTES[hosp?.id] || NURSE_RATIO_NOTES[hosp?.code] || null;
}

/** 該月比例是否因特殊狀況不具代表性；是的話回傳原因字串 */
export function unreliableReason(hosp, month) {
  return nurseRatioNote(hosp)?.unreliable?.[month] || '';
}

/** 註記區塊 HTML（沒有註記回空字串） */
export function nurseRatioNoteHtml(hosp) {
  const n = nurseRatioNote(hosp);
  if (!n?.note) return '';
  return `<div class="nurse-note" role="note"><span data-icon="info" data-size="16" class="ico-inline"></span><div>${n.note}</div></div>`;
}
