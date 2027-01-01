/**
 * 護理職場透明化 — 把測試資料（data/mock/*.csv）灌進 Google Sheet。
 *
 * 用途：正式 Sheet 剛建好是空的，直接切 live 會看到空白平台。這支從線上抓
 *       10 個 mock CSV 寫進各自的 sub_<類別> 分頁，讓整條線可以先跑起來。
 *
 * 使用：跟 submit.gs 放在同一個 Apps Script 專案，在編輯器選 seedAll 按執行。
 *       第一次會要求授權（存取試算表 + 外部網址）。
 *
 * ⚠ 這些是**假資料，但用的是真實醫院名稱**。灌進正式 Sheet 後，
 *   瀏覽者無法分辨哪些是真投稿。所以：
 *     · 每一列都會寫 dataSource = 'mock'（真投稿是 'form'），隨時可辨識、可清除
 *     · 正式對外開放前請執行 clearSeeded() 把它們全部刪掉
 *     · 更保險的做法是開兩份試算表：測試用的灌 mock、正式的保持乾淨
 */
// 試算表由 submit.gs 的 book_() 決定（指令碼屬性 SHEET_ID，或本專案所屬的試算表）
const SEED_BASE_URL = 'https://transparent-nursing.org.tw/data/mock/';
const SEED_CATEGORIES = ['ward', 'icu', 'er', 'or', 'outpatient', 'clinic', 'dialysis', 'psych', 'special', 'other'];
const SEED_MARK_COLUMN = 'dataSource';           // 'mock' = 本支灌的，'form' = 真投稿

/** 一次灌完 10 個類別 */
function seedAll() {
  const report = SEED_CATEGORIES.map(function (slug) { return seedCategory(slug); });
  Logger.log(report.join('\n'));
  return report.join('\n');
}

/** 灌單一類別；分頁已有測試資料時先清掉再灌，不會重複堆疊 */
function seedCategory(slug) {
  const ss = book_();
  const name = 'sub_' + slug;

  let csv;
  try {
    csv = UrlFetchApp.fetch(SEED_BASE_URL + slug + '.csv', { muteHttpExceptions: true });
  } catch (err) {
    return name + '：抓取失敗 ' + err;
  }
  if (csv.getResponseCode() !== 200) {
    return name + '：抓取失敗 HTTP ' + csv.getResponseCode();
  }

  const rows = Utilities.parseCsv(csv.getContentText());
  if (!rows || rows.length < 2) return name + '：CSV 是空的';

  const csvHeader = rows[0];
  const body = rows.slice(1);

  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  removeSeededRows_(sh);   // 先清掉舊的 mock 列，真投稿保留

  // 表頭：沿用既有的（真投稿可能已經建好），缺的欄位補在最右邊
  let header;
  if (sh.getLastRow() === 0) {
    header = csvHeader.concat([SEED_MARK_COLUMN]);
    sh.getRange(1, 1, 1, header.length).setValues([header]);
  } else {
    header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    const missing = csvHeader.concat([SEED_MARK_COLUMN]).filter(function (k) {
      return header.indexOf(k) === -1;
    });
    if (missing.length) {
      sh.getRange(1, header.length + 1, 1, missing.length).setValues([missing]);
      header = header.concat(missing);
    }
  }

  // 依表頭順序重排每一列（CSV 欄位順序與分頁不一定一致）
  const idx = {};
  csvHeader.forEach(function (h, i) { idx[h] = i; });
  const out = body.map(function (r) {
    return header.map(function (h) {
      if (h === SEED_MARK_COLUMN) return 'mock';
      return idx[h] !== undefined ? r[idx[h]] : '';
    });
  });

  if (out.length) {
    sh.getRange(sh.getLastRow() + 1, 1, out.length, header.length).setValues(out);
  }
  return name + '：灌入 ' + out.length + ' 列';
}

/** 刪掉所有 dataSource = 'mock' 的列（真投稿不動）。正式開放前務必執行一次。 */
function clearSeeded() {
  const ss = book_();
  const report = SEED_CATEGORIES.map(function (slug) {
    const sh = ss.getSheetByName('sub_' + slug);
    if (!sh) return 'sub_' + slug + '：分頁不存在';
    const n = removeSeededRows_(sh);
    return 'sub_' + slug + '：刪除 ' + n + ' 列';
  });
  Logger.log(report.join('\n'));
  return report.join('\n');
}

/**
 * 刪掉 mock 列。回傳刪除列數。
 * 連續的 mock 列用一次 deleteRows 整段刪（mock 多半是一大段），
 * 比逐列 deleteRow 快上百倍；由下往上刪，索引才不會錯位。
 */
function removeSeededRows_(sh) {
  if (sh.getLastRow() < 2) return 0;
  const header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const col = header.indexOf(SEED_MARK_COLUMN);
  if (col === -1) return 0;

  const values = sh.getRange(2, col + 1, sh.getLastRow() - 1, 1).getValues();
  let n = 0;
  let i = values.length - 1;
  while (i >= 0) {
    if (String(values[i][0]) !== 'mock') { i--; continue; }
    const end = i;                                   // 這段 mock 的最後一列（0 起算）
    while (i >= 0 && String(values[i][0]) === 'mock') i--;
    const count = end - i;                           // i 停在這段之前一列
    // 不能刪光所有非凍結列：整張只剩 mock 時保留表頭下一列、清空內容
    if (i === -1 && count === sh.getMaxRows() - 1) {
      if (count > 1) sh.deleteRows(3, count - 1);
      sh.getRange(2, 1, 1, sh.getLastColumn()).clearContent();
    } else {
      sh.deleteRows(i + 3, count);                   // 資料第 0 列＝試算表第 2 列
    }
    n += count;
  }
  return n;
}

/**
 * 重新產生測試資料「連表頭一起重建」：表單改版後用這支，不要用 seedAll。
 *
 * seedAll 會沿用分頁既有的表頭、只補缺的欄位，表單刪掉或改名的舊欄位會一直留著。
 * 這支改成：刪掉所有 mock 列 → 表頭以新的 mock CSV 為準重建 → 灌入新的 mock 列。
 * 10 個 sub_<類別> 分頁之外，也會重建 audit 分頁（只含 review／block 的審稿紀錄，mock 來自 data/mock/audit.csv）。
 *   · 真投稿（dataSource ≠ 'mock'）整列保留，依欄名搬到新表頭底下
 *   · 舊表頭裡「新 CSV 沒有、但真投稿有填值」的欄位保留在最右邊，不會丟資料
 *   · 分頁本身不刪（gid 不變），「發布到網路」的 CSV 網址照常有效
 */
function reseedAll() {
  const report = SEED_CATEGORIES.map(function (slug) { return reseedCategory(slug); });
  report.push(reseedCategory('audit', 'audit'));   // 審稿稽核分頁（data/mock/audit.csv）
  Logger.log(report.join('\n'));
  return report.join('\n');
}

/** 只重建加護病房、急診兩個分頁（2027-01 加「on call 樣態」）；其他分頁不動，真投稿保留。 */
function reseedIcuEr() {
  const report = ['icu', 'er'].map(function (slug) { return reseedCategory(slug); });
  Logger.log(report.join('\n'));
  return report.join('\n');
}

/**
 * 只重建表頭、不灌 mock：清空資料後要讓表頭對齊目前的表單時用這支。
 * 表頭以線上 data/mock/*.csv 的表頭為準（與目前表單欄位一致，含審稿欄位）；
 * 分頁裡的 mock 列一併刪掉，真投稿整列保留並依欄名搬到新表頭底下。
 */
function rebuildHeaders() {
  const report = SEED_CATEGORIES.map(function (slug) { return reseedCategory(slug, null, false); });
  report.push(reseedCategory('audit', 'audit', false));
  Logger.log(report.join('\n'));
  return report.join('\n');
}

/** withMock＝false 時只重建表頭、保留真投稿，不灌 mock 列（rebuildHeaders 用） */
function reseedCategory(slug, sheetName, withMock) {
  if (withMock === undefined) withMock = true;
  const ss = book_();
  const name = sheetName || 'sub_' + slug;

  let csv;
  try {
    csv = UrlFetchApp.fetch(SEED_BASE_URL + slug + '.csv', { muteHttpExceptions: true });
  } catch (err) {
    return name + '：抓取失敗 ' + err;
  }
  if (csv.getResponseCode() !== 200) return name + '：抓取失敗 HTTP ' + csv.getResponseCode();
  const rows = Utilities.parseCsv(csv.getContentText());
  if (!rows || rows.length < 2) return name + '：CSV 是空的';
  const csvHeader = rows[0];
  const body = rows.slice(1);

  const sh = ss.getSheetByName(name) || ss.insertSheet(name);

  // 讀出現有的真投稿（以欄名為鍵，之後依新表頭重排）
  let oldHeader = [];
  let kept = [];
  if (sh.getLastRow() > 0 && sh.getLastColumn() > 0) {
    const data = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
    oldHeader = data[0].map(String);
    const markCol = oldHeader.indexOf(SEED_MARK_COLUMN);
    kept = data.slice(1)
      .filter(function (r) { return r.join('') !== '' && (markCol === -1 || String(r[markCol]) !== 'mock'); })
      .map(function (r) {
        const o = {};
        oldHeader.forEach(function (h, i) { if (h) o[h] = r[i]; });
        return o;
      });
  }

  const extra = oldHeader.filter(function (h) {
    return h && h !== SEED_MARK_COLUMN && csvHeader.indexOf(h) === -1 &&
      kept.some(function (o) { return o[h] !== '' && o[h] !== null && o[h] !== undefined; });
  });
  const header = csvHeader.concat(extra).concat([SEED_MARK_COLUMN]);

  const keptRows = kept.map(function (o) {
    // 讀回來的字串已去掉防注入的單引號，寫回前要重新加上；日期等非字串照原樣寫回
    return header.map(function (h) {
      const v = o[h] !== undefined ? o[h] : '';
      return typeof v === 'string' ? safeCell_(v) : v;
    });
  });
  const idx = {};
  csvHeader.forEach(function (h, i) { idx[h] = i; });
  const mockRows = !withMock ? [] : body.map(function (r) {
    return header.map(function (h) {
      if (h === SEED_MARK_COLUMN) return 'mock';
      return idx[h] !== undefined ? safeCell_(r[idx[h]]) : '';
    });
  });

  // 一次寫完：先清空（保留分頁與 gid），再寫表頭＋真投稿＋mock
  sh.clearContents();
  const values = [header].concat(keptRows).concat(mockRows);
  sh.getRange(1, 1, values.length, header.length).setValues(values);
  // 舊表頭比新的寬時，右邊殘留的空欄刪掉，避免 CSV 多出空白欄
  if (sh.getMaxColumns() > header.length) {
    sh.deleteColumns(header.length + 1, sh.getMaxColumns() - header.length);
  }
  return name + '：表頭 ' + header.length + ' 欄（保留舊欄 ' + extra.length + '）；真投稿 ' +
    keptRows.length + ' 列、mock ' + mockRows.length + ' 列';
}
