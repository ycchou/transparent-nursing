# tn-submit — 表單提交防護代理

前端 →（帶 Turnstile token）→ 本 Worker → ①驗 Turnstile ②限流 ③規則內容檢查 ④AI 審稿
→ 帶 shared secret 轉發 Apps Script（寫 Google Sheet）。獨立部署，不走 GitHub Pages。

④ 只決定「前端要不要把短評打馬賽克」，不擋投稿；設計與調參見 [../docs/moderation.md](../docs/moderation.md)。

- `src/index.js` — Worker（`/submit`）
- `schema.sql` — D1 限流表（`sub_rate`，只存雜湊）
- `../apps-script/submit.gs` — Apps Script 範本（寫 Sheet）

防護對應本專案「反垃圾」分層的 ①②③。其中：
- **honeypot + 填寫耗時（≥1 分鐘）** 在前端 `js/form-engine.js`。
- **單一裝置每日 5 筆、兩次間隔 ≥5 分鐘** 也在前端（localStorage，軟限，可被清 storage 繞過）。
- **限流（伺服器端硬限）** 在本 Worker，兩道任一超過就擋：
  - **每裝置**每日 `CAP_PER_DEVICE_PER_DAY`（預設 **5**）。裝置 ID 是瀏覽器隨機產生、存在 localStorage 的字串
    （與跨裝置解鎖共用），前端以 `tn-device` 欄位送來、不寫進試算表；沒帶時退回「IP＋OS|瀏覽器|主版本」。
    同一 Wi-Fi／電信共用 IP 底下的不同人各算各的。
  - **每 IP 總量**每日 `CAP_PER_IP_PER_DAY`（預設 **20**），擋反覆清瀏覽器資料刷新裝置 ID。
  - 只存加鹽雜湊（含日期），不存原始 IP／UA／裝置 ID。

## 你需要先準備

1. **Turnstile**（Cloudflare Dashboard → Turnstile → 新增網站，網域 `transparent-nursing.org.tw`、`www.transparent-nursing.org.tw`；本機測試加 `localhost`、`127.0.0.1`）
   - Site Key（公開，之後嵌前端）
   - Secret Key（機密，設為 Worker secret `TURNSTILE_SECRET`）
2. **Google Sheet**：建一個試算表，記下網址中的 SHEET_ID。
3. **一組隨機 shared secret**（自行產生，例如 `openssl rand -hex 24`）。

## 部署 Apps Script

1. 開一個新的 Apps Script 專案，把 `../apps-script/submit.gs` 貼進去。
2. 填 `SHEET_ID`、`SHARED_SECRET`（用上面第 3 步那組）。
3. 部署 → 新增部署作業 → 網頁應用程式；執行身分「我」、存取權「任何人」→ 取得 `/exec` 網址。

## 部署 Worker

> 沒有全域 `wrangler` 就把下列 `wrangler` 換成 `npx wrangler`。

```bash
wrangler login
wrangler d1 create tn-submit      # 把回傳的 database_id 填進 wrangler.toml
cd worker-submit
wrangler d1 execute tn-submit --remote --file=schema.sql

# 設定機密（不進版控）
echo -n '<Turnstile Secret Key>'  | wrangler secret put TURNSTILE_SECRET
echo -n '<Apps Script /exec 網址>' | wrangler secret put APPS_SCRIPT_URL
echo -n '<上面那組 shared secret>' | wrangler secret put APPS_SCRIPT_SECRET
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))" | wrangler secret put SALT
echo -n '<Google AI Studio API key>' | wrangler secret put GEMINI_API_KEY   # AI 審稿；不設就等於關閉

wrangler deploy                   # 取得 https://tn-submit.<子網域>.workers.dev
```

## 前端接線（拿到 Site Key 與 Worker 網址後，我來做）

1. 各 `participate-*.html` 載入 Turnstile script、放一個 widget、把 Site Key 填上。
2. `js/form-engine.js` 送出時附上 `cf-turnstile-response` token，`submitEndpoint` 指向 `https://tn-submit.<子網域>.workers.dev/submit`。
3. 跑 `python tools/stamp-assets.py` 破快取後 push。

## 可調參數

- 前端（`js/form-engine.js` 頂部）：`MAX_SUBMITS_PER_DAY`（每日上限，預設 5）、
  `MIN_SUBMIT_INTERVAL_MS`（最小間隔，預設 5 分鐘）、`MIN_FILL_MS`（填寫耗時門檻，預設 1 分鐘）。
- Worker（`src/index.js` 頂部）：`CAP_PER_DEVICE_PER_DAY`（每裝置每日上限，預設 5）、`CAP_PER_IP_PER_DAY`（每 IP 每日總量，預設 20）、
  `MAX_LINKS`（自由文字允許連結數，預設 0）、`ALLOWED_ORIGINS`。
- AI 審稿（`src/index.js` 的 ④ 區塊）：`GEMINI_MODEL`、`MOD_TIMEOUT_MS`（預設 6 秒，逾時放行）、
  `MOD_FIELDS`（要審的欄位）、`MOD_SYSTEM_PROMPT`（判定規則）。

## 驗證

```bash
# 缺 token 應回 403（captcha）
curl -X POST https://tn-submit.<子網域>.workers.dev/submit \
  -H 'Origin: https://transparent-nursing.org.tw' -d 'foo=bar'
```

## 機構追蹤推播（Web Push）

使用者在**已安裝的 App（PWA）**裡追蹤醫院，有新分享、新年度財報、護病比或人力監控新月份時推播通知。
一般瀏覽器裡按「追蹤」只會顯示加到主畫面教學（iOS 只有主畫面 App 收得到推播，全平台統一規則）。

- `src/push.js` — 訂閱（`/push/subscribe`、`/push/unsubscribe`）、事件 → 每人一則彙整、排隊發送（`/notify`、`/push/drain`）
- `src/webpush.js` — RFC 8291 加密＋VAPID 簽章，只用 WebCrypto，無第三方套件
- 前端：`js/follow.js`、`js/follows-page.js`（`follows.html`）、`sw.js` 的 push／notificationclick

**事件驅動，沒有輪詢：**
- 新分享：`/submit` 成功後在同一次執行裡排進佇列，再呼叫自己（`SELF`）的 `/push/drain` 送出
- 財報／護病比：`tools/update-data.py` 產生 `data/feed/outbox.json` → push 後部署成功，
  GitHub Actions 的 `notify` job 跑 `tools/send-notify.py` POST `/notify`（Worker 以批次 id 去重）
- 免費方案單次執行最多 50 個子請求，所以每次送 40 則，剩下的由 `SELF` 接力／Actions 反覆呼叫 `/push/drain`；
  每日 Cron 再補送一批當保險

### 啟用步驟

```bash
cd worker-submit
npx wrangler d1 execute tn-submit --remote --file=schema.sql      # 新增 push_* 資料表（IF NOT EXISTS，可重跑）
node gen-vapid.mjs                                                  # 產生金鑰，照輸出設定 ↓
echo -n '<公鑰>' | npx wrangler secret put VAPID_PUBLIC_KEY
echo -n '<私鑰>' | npx wrangler secret put VAPID_PRIVATE_KEY
echo -n 'mailto:<聯絡信箱>' | npx wrangler secret put VAPID_SUBJECT
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"   # 產生 NOTIFY_TOKEN ↓
echo -n '<上面那串>' | npx wrangler secret put NOTIFY_TOKEN
npx wrangler deploy
```

然後：
1. `js/env.js` 的 `LIVE.vapidPublicKey` 填公鑰 → `python tools/stamp-assets.py` → push。
2. GitHub repo → Settings → Secrets and variables → Actions：
   Secret `NOTIFY_TOKEN`（同上）、Variable `NOTIFY_URL` = `https://tn-submit.<子網域>.workers.dev/notify`。

`vapidPublicKey` 留空時，App 裡按「追蹤」會顯示「推播通知即將開放」；`NOTIFY_*` 沒設時 Actions 直接略過推播。
**換 VAPID 金鑰會讓所有既有訂閱失效**，產生一次就好。
