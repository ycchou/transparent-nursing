# 護理職場透明化運動

> **讓真實的職場資訊，被下一個護理師看見。**

🌐 **網站**：https://transparent-nursing.org.tw/

> 📅 **專案歷程**：本專案自 **2025 年**開始規劃，**2026 年 6 月**起在 GitHub 公開推送原始碼。此後每一次修改（程式、表單題目、統計方式）都留在[公開的修改紀錄](https://github.com/ycchou/transparent-nursing/commits/main)裡，可以完整追溯。

---

## 這是什麼？

一個讓護理師**匿名分享自己職場真實樣貌**的平台 — 你的薪水、護病比、值班制度、加班費政策、工作氣氛，全部開放給其他護理師參考。

同時，我們把散落各處的**官方公開資料**（三班護病比、醫事人力、醫院財務、勞檢/性平/職安違規、醫院評鑑）整理成可查閱、可比較、可深入單一機構的資料庫。

一句話：**把護理職場的「事實」——不論來自同行分享或政府公開資料——攤在陽光下。**

## 為什麼要做這個？

求職時，你可能聽過：

- 「那間醫院薪水很高啦，但你不知道夜班費被切了一半」
- 「A 醫院 ICU 1:2 護病比，B 醫院寫得很漂亮其實是 1:4」
- 「進去之後才發現加班從來不報，反正主管會 hold 住」

**這些資訊明明對護理師至關重要，卻完全沒有公開比較的管道。** 醫院官方介紹只放福利、薪資範圍給的是上限、PTT 評論又無法量化。而政府其實公開了很多硬資料（護病比、人力、財務、違規），只是分散、難讀、沒有人把它們對到「同一家醫院」上。

於是這個平台把兩者接起來：**社群的真實體感 × 官方的硬數據**，讓你查一家醫院時能一次看全。

## 平台功能

網站分為兩大類：**社群分享**（護理師投稿）與**官方資料**（政府公開資料整理）。

### 📊 [分享平台](https://transparent-nursing.org.tw/platform.html)
護理師匿名投稿的職場資料，依 10 大護理工作場域分眾呈現：

> 病房 / 加護病房 / 急診 / 精神科 / 開刀房 / 檢查介入 / 門診 / 診所 / 洗腎室 / 其他（專科護理師、特護、居家、長照、學校、職護…）

> ℹ️ 正式開放投稿前，平台先以**示範資料**呈現版面與功能（每筆標記為 mock），真實投稿上線後會逐步取代。

可依**地點、機構等級、工時、推薦指數、加班費合規**多重篩選，看到每一筆的：護病比、薪資、年資、推薦指數、個人短評等。

未投稿的訪客先看到精簡版；投稿後即解鎖完整內容，並會拿到一組**解鎖碼**，可在其他裝置輸入（解鎖碼與投稿內容不關聯）。

### 🏥 [機構總覽](https://transparent-nursing.org.tw/hospital.html)（旗艦整合頁）
輸入一家醫院，**一頁看全**該機構的所有面向，以「機構代號」為錨串接五大資料源：

- **三班護病比**（VPN 登錄）
- **醫院財務**（健保署）
- **人力監控**（衛福部醫事人力監測）
- **分享平台**眾包職場資料
- **違規紀錄**（勞檢／性平／職安）

另附**病床設施**（衛福部登記之各類病床數）。涵蓋 481 家評鑑合格醫院。**多院區醫院**（如臺北市立聯合醫院、耕莘醫院）以**院區頁簽**分別呈現護病比與人力監控，切換院區不必一路下拉。

### 🩺 [三班護病比](https://transparent-nursing.org.tw/nurse-ratio.html)
健保特約醫院於 VPN 登錄的**白班／小夜／大夜**急性一般病床護病比，477 家、民國 112/07–115/09 逐月資料。依醫院層級套用達標標準，分級標示合規情形；多院區各院區分別呈現。

### 💰 [醫院財務](https://transparent-nursing.org.tw/financials.html)
健保署「醫院財務資訊公開」整理，259 家醫院的整體損益、醫務利益率、醫務收入等，可**全院排序比較**，點入單一醫院看**多年趨勢圖**。

### 👥 [人力監控](https://transparent-nursing.org.tw/personnel.html)
衛福部「醫院醫事人力持續性監測結果」整理，471 筆（含院區）、民國 108/07–115/10 逐月。呈現 **13 種醫事職類**（醫師、護產、藥事、放射、檢驗、呼吸治療、物理／職能／語言治療…）的實際人數與各類病床數變化：

- 單院時間序列 + 全國逐月儀錶板
- 護產等基數大的職類，Y 軸自動縮放讓月變化清楚可辨
- 未填報之月份線段中斷、**不補值**，忠實呈現
- 多院區以院區頁簽切換（比照護病比）

### ⚠️ [違規紀錄](https://transparent-nursing.org.tw/records.html)
整合三支政府公開的醫療機構違規資料，並比對到對應醫院：

- **勞檢**（勞動基準法）
- **性平**（性別平等工作法）
- **職安**（職業安全衛生法）

哪間醫院被罰過幾次、違反哪些條款、罰鍰多少，一目了然。

### 📈 [統計摘要](https://transparent-nursing.org.tw/stats.html)
社群分享資料的全景視覺化：投稿分布、機構類別 × 工作場域交叉、每週工時分布（55hr+ 紅色警示）、加班費合規、推薦指數、年薪分布（Q1／中位數／Q3）、地點分布。

**還整合三份官方報告**作為對照基準：
- 衛福部 112 年醫院護理服務量調查（薪資、夜班費、離職率等）
- 護理全聯會 111 年薪資調查（依縣市、層級、年資）
- 護理全聯會 114 年人力監測指標（職場流向、年資、淨增減）

### 🧮 薪資百分位試算
在分享平台輸入你的年薪 → 立刻告訴你**在同條件護理師中排第幾百分位**。可隱藏具體數字後**產生分享圖到社群**，跟同行討論你的薪水合不合理。

### 📝 [填寫表單](https://transparent-nursing.org.tw/participate.html)
10 個工作場域對應 10 份自建表單，**全部已上線**。共通題（機構基本資料、勞動強度、職場安全、薪資與年資、整體評價）各類相同、可跨類比較；各場域另有專屬題（例：開刀房人力配置與晚刀、診所兩頭班與加班費計算、檢查室 on call 與輻射防護）。完整題目與選項見 [docs/form-fields-overview.md](docs/form-fields-overview.md)。

### 🔔 機構追蹤
把網站加到主畫面（PWA）後，可追蹤關心的醫院：有**新分享、新財報、護病比更新**時收到推播。追蹤清單存在你的裝置上，推播訂閱不與任何投稿關聯。

### 💚 [支持我們](https://transparent-nursing.org.tw/support.html)
平台沒有廣告、沒有商業模式，營運費用靠小額捐款（綠界金流）。

## 匿名性與隱私 — 重要承諾

這個平台的設計理念是「**完全匿名、不可追溯、送出即公開**」：

| 我們不收集 | 說明 |
|---|---|
| **原始 IP 位址** | 防灌票的每日限流只存「加鹽雜湊」，無法還原，舊紀錄每天自動清除 |
| **Email／帳號** | 不需要註冊或登入 |
| **Cookie／登入狀態** | 不用 Cookie；「已投稿」狀態與草稿只存在你自己瀏覽器的 localStorage |
| **設備指紋** | 不用瀏覽器特徵反推誰是誰 |
| **精確到秒的時間** | 投稿時間只記到「分」，降低與其他資料比對的可能 |

投稿經 [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) 驗證是真人，再寫進 Google Sheet 公開。

**送出後資料立即公開**，沒有後台人工審核延遲。自由文字欄位（短評、特殊福利等）會在送出當下經 AI（Google Gemini）自動檢查，判定可能違規時只在平台上以模糊呈現＋標示理由（瀏覽者可展開），不擋下投稿、其餘欄位照常公開，詳見 [docs/moderation.md](docs/moderation.md)。但同時也代表：

⚠️ **送出後無法撤回任何單一筆資料** — 因為我們不知道哪一筆是你的。請在送出前審慎評估你填的內容。

## 正式資料 / 測試資料開關

全站只有 `js/env.js` 一個開關：`MODE = 'mock'` 讀 `data/mock/*.csv`、表單只模擬送出；
`MODE = 'live'` 讀 Google Sheet 發布的 CSV、表單真的送出。
臨時切換可在網址加 `?data=live` 或 `?data=mock`（該分頁有效，右下角會顯示標記）。
接線步驟見 [docs/sheet-setup.md](docs/sheet-setup.md)。

## 怎麼參與？

### 我想分享我的職場
直接到 [填寫表單](https://transparent-nursing.org.tw/participate.html)。約 4–6 分鐘填完，完全匿名，中途離開會自動保存草稿。

**建議**：

- 你的單位若全院只有 1-2 人填寫，被同事/主管推測出來的機會就高。可選擇模糊填寫機構名稱（例如「某醫學中心（北部）」）
- 短評欄位避免寫到具體事件、人名、特定時間點
- 薪資數字過於精準（例如 928,450 元）會比區間值更易被認出

### 我想幫忙改善這個平台
- 在 [GitHub Issues](https://github.com/ycchou/transparent-nursing/issues) 回報 bug、提建議或題目修改提案
- 直接送 Pull Request
- 把這個網站介紹給身邊的護理師

## 資料來源

| 資料類型 | 來源 | 涵蓋 |
|---|---|---|
| 護理師職場分享 | 本站社群投稿，完全匿名 | 10 大場域（目前以示範資料為主） |
| 三班護病比 | 健保署 VPN 登錄之各月份三班護病比 | 477 家・112/07–115/09 |
| 醫事人力監測 | [衛福部醫院醫事人力持續性監測結果](https://openinfo.mohw.gov.tw/) | 471 筆・108/07–115/10・13 職類 |
| 醫院財務 | [健保署醫院財務資訊公開](https://med.nhi.gov.tw/) | 259 家 |
| 病床設施 | 衛福部醫院評鑑資訊專區 | 457 家 |
| 醫院評鑑名單 | [衛福部 108-114 年醫院評鑑合格名單](https://www.mohw.gov.tw/) | 481 家 |
| 勞檢違規 | 勞動部 [公開資料](https://announcement.mol.gov.tw/) | 勞基法 |
| 性平／職安違規 | 勞動部公開資料 | 性平法・職安法 |
| 醫院薪資 / 夜班費 / 離職率 | [衛福部 112 年醫院護理服務量調查](https://www.nurse.org.tw/) | 對照基準 |
| 區域薪資調查（185 家醫院） | [護理全聯會 111 年薪資及人力調查](https://www.nurse.org.tw/) | 對照基準 |
| 人力監測指標（10 年趨勢） | [護理全聯會 114 年人力監測指標](https://www.nurse.org.tw/) | 對照基準 |

原始資料檔（VPN 護病比 ODS、醫事人力監測 PDF、評鑑名單 PDF）收錄於 `data/`，可完整重現建置。

## 主辦與協作

本專案由 **臺灣護理產業工會（臺護產）** 主導製作；
**[台灣呼吸治療產業工會（RT 工會）](https://trtu.org.tw/)** 延續其 **[勞動分享平台](https://trtu.org.tw/RT_platform/)** 的開創性實踐，提供技術經驗支援。

## 技術細節（給開發者）

前端是靜態網站（GitHub Pages），少量需要伺服器的功能交給 Cloudflare Workers：

- 純 HTML / CSS / vanilla JS（ES module，以 `?v=` 內容雜湊破快取），不需打包工具
- [Chart.js](https://www.chartjs.org/) 視覺化 / [PapaParse](https://www.papaparse.com/) CSV 解析 / [html2canvas](https://html2canvas.hertzen.com/) 分享圖生成 — 全部 CDN 載入
- 託管：GitHub Pages（PWA，可加入主畫面）
- 表單：自建（`js/form-<類別>.js` 定義題目，`js/form-sections.js` 為共通題正本，`js/form-engine.js` 為引擎）
- 投稿資料存於 Google Sheet（Apps Script 寫入、發布為 CSV 供前端讀取）
- `js/env.js` 切換正式／示範資料（見下方）

**架構**：

```
瀏覽器 ──投稿──▶ tn-submit（Turnstile 驗證、限流、欄位白名單、AI 審稿）──▶ Apps Script ──▶ Google Sheet
   ▲                                   └─▶ tn-gemini-proxy ─▶ Gemini API
   └──讀取── tn-sheets（Sheet CSV 快取，每 5 分鐘更新）◀── Google Sheet
```

| 目錄 | 服務 | 用途 |
|---|---|---|
| `worker-submit/` | tn-submit | 表單送出代理、AI 審稿、跨裝置解鎖碼、機構追蹤推播（[說明](worker-submit/README.md)） |
| `worker-gemini-proxy/` | tn-gemini-proxy | Gemini API 中繼，固定在美國節點（[說明](worker-gemini-proxy/README.md)） |
| `worker-sheets/` | tn-sheets | Google Sheet CSV 快取，讀取從 2–6 秒降到約 0.2 秒（[說明](worker-sheets/README.md)） |
| `worker/` | tn-visits | 首頁匿名訪客計數（[說明](worker/README.md)） |
| `worker-donate/` | tn-donate | 綠界捐款下單與回呼（[說明](worker-donate/README.md)） |
| `apps-script/` | Apps Script | 投稿寫入 Sheet、示範資料灌入（[說明](apps-script/README.md)） |

Worker 部署：在各目錄執行 `npx wrangler deploy`（機密用 `wrangler secret put`，不進版控）。

**改表單題目**時要同步：`js/form-<類別>.js`、`js/config.js`（明細表欄位）、`js/table.js`（欄名）、`worker-submit/src/index.js` 的 `ALLOWED_FIELDS`（漏加會被靜默丟掉）、`docs/form-fields-overview.md`。`node tools/check-form-fields.mjs` 會檢查前四項是否一致（CI 也會跑）；改完跑 `node tools/generate-mock-data.js` 重產示範資料。

**自動檢查**（push 到 main 時 GitHub Actions 會先跑，全部通過才部署；PR 也會跑）：

| 檢查 | 指令 | 內容 |
|---|---|---|
| 產物一致性 | `build-css.py --check`、`build-forms.py --check`、`stamp-assets.py --check`、`validate-data.py` | 產生的檔案與原始碼一致、版本號最新、資料結構正確 |
| 表單欄位一致 | `node tools/check-form-fields.mjs` | 每一題都在 Worker 白名單與 config.js、分享圖卡沒引用已刪欄位、預估填寫時間與題數相符 |
| 解析器測試 | `python -m unittest discover tests` | 固定的原始 PDF／ODS 解析結果須與 `tests/expected/` 相同；確認是應有的改變時跑 `python tests/test_parsers.py --update` |
| 冒煙測試 | `node tools/smoke-test.mjs _site` | 開部署內容的每一頁（手機＋桌機）：無 JS 錯誤、無 404、外框與主要內容都在（只在前端有改動時跑） |
| 互動流程測試 | `node tools/e2e-test.mjs _site` | 模擬操作：違規紀錄篩選／換頁／彈窗、機構總覽五個分頁、護病比篩選、表單空白送出／填完送出／草稿、底部導覽 |

**視覺回歸檢查**（重構、整理 CSS 時用來確認畫面沒變）：

```bash
node tools/visual-snapshot.mjs before     # 改之前截圖（.build-cache/visual/before/，約 3 分鐘）
node tools/visual-snapshot.mjs after      # 改之後
python tools/visual-diff.py before after  # 完全相同 exit 0；有差異列出頁面並輸出「前｜後｜差異」比對圖
```

截圖時會固定亂數、時間、測試資料，擋掉線上訪客 API，並關閉所有動畫，所以同一份程式截兩次會得到逐像素相同的圖。

**頁面結構**：多頁（每個資料源一頁）+ `hospital.html` 機構總覽整合頁。共用檢視邏輯抽成 `*-view.js`（如 `nurse-ratio-view.js`、`personnel-view.js`、`financials-view.js`）供各頁與機構總覽共用，單一來源。

**資料前處理**（`tools/`，離線執行，產出 `data/*.json`）：

每月更新官方資料：`python tools/update-data.py --commit --push`（流程與手動下載說明見 [DATA.md](DATA.md#每月更新官方資料)）。人力監控與病床設施另由本機 cron 每 5 天自動更新（`tools/auto-update.sh`；衛福部 openinfo 擋國外連線，所以不放 GitHub Actions）。

| 工具 | 作用 |
|---|---|
| `update-data.py` | 一鍵更新：抓新資料 → 歸檔手動下載的檔案 → 增量建置 → 更新 README 範圍 |
| `build-forms.py` | `templates/participate-form.html`＋`templates/forms.json` → 10 個表單頁 `participate-<slug>.html`；**改表單頁共用部分請改樣板** |
| `build-site.py` | 組出部署內容 `_site/`：白名單只含網站會用到的檔案（原始 PDF／ODS、工具、Worker 原始碼不部署）；GitHub Actions 部署時自動執行 |
| `build-css.py` | `css/src/*.css`（依區域拆分的樣式原始碼）→ 串接成網站載入的 `css/styles.css`；**改樣式請改 `css/src/`** |
| `visual-snapshot.mjs`＋`visual-diff.py` | 視覺回歸：全站 21 頁 × 手機／桌機截圖，比對改動前後畫面是否有變（見下方） |
| `build-all.py` | 依相依順序建置全部資料（增量，輸入沒變的步驟略過），最後破快取與驗證 |
| `generate-mock-data.js` | 依表單 schema 產生示範資料 `data/mock/*.csv` |
| `check-form-fields.mjs` | 表單欄位與 Worker 白名單、config.js、分享圖卡、填寫時間是否一致 |
| `fetch-hospital-beds.py` | 衛福部評鑑資訊專區 → 各院病床設施 |
| `fetch-personnel.py` | 衛福部人力監測 PDF 自動下載 |
| `fetch-nurse-ratio.py` | 政府開放資料平台的三班護病比 ODS 下載 |
| `build-nurse-ratio.py` | VPN 三班護病比 ODS → `nurse-ratio.json`、`hospitals-merged.json`（含多院區拆分） |
| `build-personnel.py` | 醫事人力監測 PDF → `personnel/{id}.json`、`personnel-index.json`、`personnel-aggregate.json`（僅拆護病比認定的真多院區） |
| `fetch-hospital-financials.py` | 健保署財報 → `hospital-financials.json` |
| `build-violations-map.py` | 違規機構名稱 → 機構代號對照表 |
| `extract-hospitals.py` | 評鑑合格名單 PDF → 醫院清單 |

多院區處理：同一機構代號涵蓋多院區時（北市聯醫、耕莘），以護病比 `nurse-ratio.json` 的院區身分為權威，護病比與人力監控皆分院區呈現、彼此一致。

**本地開發**：
```bash
python -m http.server 8000  # 或 npx serve .
```
開啟 http://localhost:8000

## 相關文件

| 文件 | 內容 |
|---|---|
| [DATA.md](DATA.md) | 每個資料檔的來源、產生工具、能不能手改、更新流程 |
| [docs/form-fields-overview.md](docs/form-fields-overview.md) | 10 類表單的全部題目、選項與修訂紀錄 |
| [docs/sheet-setup.md](docs/sheet-setup.md) | Google Sheet、Apps Script、Turnstile 接線步驟 |
| [docs/moderation.md](docs/moderation.md) | AI 審稿規則與呈現方式 |
| [SEO.md](SEO.md) | SEO 設定與換網域 |

## License

尚未正式採用授權條款（預計採 MIT）。在正式採用前，歡迎參考程式碼；如需重用或改作，請先透過 Issues 聯繫。

---

**這份運動的成果，取決於每一位願意分享的護理師。**
**你的真實經驗，會成為下一位求職者最有用的指引。**
