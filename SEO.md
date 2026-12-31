# SEO 說明與維護

本站的 SEO 相關設定與「換網域」的一鍵操作說明。

## 現行網域

正式網域（2026-12 起，GitHub Pages 自訂網域；DNS 在 Cloudflare，`www` 與舊網址 `ycchou.github.io/transparent-nursing` 皆自動導向）：

```
transparent-nursing.org.tw
```

這個字串是全站絕對網址的**唯一 token**，出現在：

- 各頁 `<link rel="canonical">`、`og:url`、`og:image`、`twitter:image`
- 各頁 JSON-LD（`@id`、`url`、`publisher.url`）
- `sitemap.xml` 的 `<loc>`
- `robots.txt` 的 `Sitemap:`

> 社群分享卡（Facebook / LINE / X）的爬蟲**不會執行 JS**，因此這些絕對網址必須是靜態字串、不能用 JS 動態產生。這是刻意保留成單一 token、以便一鍵替換的原因。

## 換網域：一行指令

換到新網域時（例：自訂網域 `nursing.example.tw`，根目錄部署），在專案根目錄執行：

```bash
# 把 OLD 換成目前字串、NEW 換成新網域（含子路徑，如有）
OLD='transparent-nursing.org.tw'
NEW='nursing.example.tw'
grep -rl "$OLD" --include='*.html' --include='*.xml' --include='*.txt' . \
  | xargs sed -i "s#${OLD//./\\.}#${NEW}#g"
```

替換後請驗證：

```bash
# 1) 不應再殘留舊網域
grep -rn "$OLD" --include='*.html' --include='*.xml' --include='*.txt' .
# 2) JSON-LD 仍為合法 JSON、sitemap 仍為合法 XML
python tools/check-seo.py   # 若有；否則見本檔末的內嵌檢查
```

### 注意事項

- **子路徑**：GitHub Pages 專案頁是 `使用者.github.io/專案名/`（含子路徑）；自訂網域通常是根目錄（無子路徑）。因為 token 直接接在 `https://` 之後、後面才是 `/path`，所以 `NEW` 只要填「host（＋子路徑）」即可，各頁面路徑會自動接續正確。
- **聯絡 Email**：`service@transparent-nursing.org.tw`（Cloudflare Email Routing 轉寄，出現在 `js/config.js` 的 `SITE.contactEmail`、`about.html`、`terms.html`、`support.html`、Worker 的 `VAPID_SUBJECT`）。上面的換網域指令會一併換掉信箱網域；轉寄規則在 Cloudflare → Email → Email Routing。

## 已完成的 SEO 項目

- 每頁：`title` / `description` / `keywords` / `canonical` / `robots` / `lang`
- 社群卡：Open Graph（含 `og:image` 1200×630）＋ Twitter Card
- 結構化資料（JSON-LD, schema.org）：
  - `index.html`：Organization + WebSite
  - `nurse-ratio.html` / `personnel.html` / `financials.html`：Dataset
  - `hospital.html`：WebApplication
  - `records.html` / `stats.html`：既有
- 分享預覽圖：`assets/og-image.png`（1200×630，由 `og-image.svg` 轉出；FB／LINE／X 不吃 SVG，改圖後要重轉 PNG）
- 分享筆數：`index.html`／`platform.html` 描述裡的筆數由 `tools/update-share-count.py` 更新，只算真實投稿、直接讀 Google CSV（不經 Worker），隨本機 cron 每 5 天跑一次；不到 10 筆時不寫數字
- `sitemap.xml`：由 `tools/build-sitemap.py` 自動產生（build-all 的 final 步驟），列出 git 追蹤、非 noindex、canonical 指向自己的頁面，外加違規紀錄性平／職安分頁；`lastmod` 只在頁面內容（去掉 ?v= 雜湊）或背後資料檔真的變動時更新，狀態記在 `data/sitemap-lastmod.json`
- `robots.txt`：允許索引、擋 `/data/mock/` 與 `/tools/`、指向 sitemap
- 重複內容整併：舊頁 `violations.html` / `gender.html` / `osha.html` 的 `canonical`
  指向 `records.html?type=labor|gender|osha`，避免與整併後頁面互搶排名

## 換網域後別忘了

1. 到 **Google Search Console** 重新驗證新網域、提交 `sitemap.xml`。
2. GitHub Pages 自訂網域：本站以 GitHub Actions 部署，不用 `CNAME` 檔，改在 repo Settings → Pages 設定（或 `gh api -X PUT repos/<owner>/<repo>/pages -f cname=<網域>`），DNS 設好後勾 Enforce HTTPS。
   - 網域根目錄設 4 筆 A 記錄（185.199.108–111.153），`www` 設 CNAME 指向 `<使用者>.github.io`；Cloudflare 上一律設 **DNS only（灰色雲朵）**，否則 GitHub 發不了憑證。
3. 程式裡不在 HTML 的網址也要換：`js/install-guide.js`（加到主畫面教學圖）、`worker-submit/src/push.js`（推播連結）、`worker-donate/src/index.js`（捐款完成導回頁）、`apps-script/seed.gs`、`tools/fetch-*.py`（UA）。上面的指令加上 `--include='*.js' --include='*.py' --include='*.gs' --include='*.md'` 即可一併處理。
4. 三個 Worker（`worker/`、`worker-donate/`、`worker-submit/`）的 `ALLOWED_ORIGINS` 加入新網域並重新部署；Cloudflare Turnstile 的 Hostnames 加入新網域，否則表單驗證會顯示「無法連線至網站」。
5. 用 [Rich Results Test](https://search.google.com/test/rich-results) 抽驗幾頁 JSON-LD。
6. 用 FB [Sharing Debugger](https://developers.facebook.com/tools/debug/) 重新抓取 OG 卡片快取。

## 醫院獨立網頁（hospital-<代碼>.html）

- 部署時由 `tools/build-hospital-pages.py` 產生（`tools/build-site.py` 呼叫，只在 `_site/`，不進版控），每家評鑑醫院一頁（同代碼多院區只做一頁）。
- 以 `hospital.html` 為樣板：改標題、描述（含最新三班護病比與是否達法定標準、護理人員數）、canonical、分享預覽、JSON-LD（Hospital＋BreadcrumbList），頁首放重點摘要，`window.__HOSP_CODE` 讓 `js/hospital.js` 直接載入該院。
- `hospital.html?code=` 在前端會把 canonical 改指向獨立網頁；「分享此機構」也改給獨立網頁網址。
- `sitemap.xml` 一併列出這些網頁；該院資料或樣板有變才更新 lastmod。
- 2026-12-31 改版：獨立網頁拿掉「選擇醫院」篩選區，改為麵包屑＋醫院主卡（簡稱、全名、追蹤／分享）＋四格重點數字（三班護病比與法定標準比對、護理人員與一年前比、違規件數（勞檢、性平、職安合計）、平台分享筆數與平均推薦）；頁尾加匿名分享邀請與同縣市其他醫院連結。`hospital.html` 維持原樣。
- 2026-12-31：`hospital.html` 改為篩選目錄。部署版（`build-site.py` 把 `_site/js/hospital-url.js` 的 `HOSP_PAGES` 改成 true；全站連到醫院一律用 `hospitalHref()`）醫院清單是指向 `hospital-<代碼>.html` 的連結；`hospital.html?code=` 會轉到獨立網頁並保留 `tab` 等參數（舊連結、推播通知照常可用）。直接開 repo 開發時沒有獨立網頁，維持原地展開。
- 連到不存在的 `hospital-<代碼>.html`（非評鑑醫院、舊代碼）時，`404.html` 會轉回 `hospital.html?code=…&nopage=1` 就地顯示。推播通知網址也改為獨立網頁（worker-submit/src/push.js，需部署 Worker）。
