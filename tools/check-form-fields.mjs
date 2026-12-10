// 表單欄位一致性檢查（CI 的 check 步驟會跑；不一致就不准部署）
//
// 新增或刪除表單題目時，要同步的地方有好幾處，漏一處就會出事：
//   ① worker-submit/src/index.js 的 ALLOWED_FIELDS：漏加 → 那一題的答案在 Worker 被「靜默丟掉」，不會報錯
//   ② js/config.js 的 COMMON_FIELDS／各類別 specificFields：漏加 → 分享平台明細表、篩選看不到這一欄
//   ③ js/share-card.js 的 SHARE_FIELDS：引用已刪的欄位 → 新投稿的分享圖卡那一格是空的
//   ④ 預估填寫時間（config.js formMinutes、templates/forms.json）：題數變了沒跟著改 → 時間不準
// 這支以表單 schema（js/form-<slug>.js）為準逐一比對。
//
// 用法：node tools/check-form-fields.mjs   （全部一致 exit 0；否則列出問題、exit 1）
import fs from 'node:fs';
import path from 'node:path';
import { loadFormSchemas } from './lib/form-schemas.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// config.js 會碰到瀏覽器 API（theme.js 讀 CSS 變數）→ 給最小替身
function stubBrowser() {
  globalThis.document ??= { documentElement: {} };
  globalThis.getComputedStyle ??= () => ({ getPropertyValue: () => '' });
  globalThis.location ??= new URL('http://localhost/');
  const mem = { getItem: () => null, setItem() {}, removeItem() {} };
  globalThis.localStorage ??= mem;
  globalThis.sessionStorage ??= mem;
}

const schemas = await loadFormSchemas();
stubBrowser();
const quiet = console.error;
console.error = () => {};   // theme.js 找不到 CSS 變數會 console.error，這裡用不到顏色
const { COMMON_FIELDS, CATEGORIES } = await import(path.join(ROOT, 'js', 'config.js'));
console.error = quiet;

const problems = [];

// ① Worker 白名單
const workerSrc = read('worker-submit/src/index.js');
const allowBlock = workerSrc.match(/const ALLOWED_FIELDS = new Set\(\[([\s\S]*?)\]\);/);
if (!allowBlock) problems.push('worker-submit/src/index.js：找不到 ALLOWED_FIELDS');
const allowed = new Set([...(allowBlock?.[1] || '').matchAll(/'([^']+)'/g)].map((m) => m[1]));

// ② config.js 欄位定義
const commonKeys = new Set(COMMON_FIELDS.map((f) => f.key));
const specificKeys = Object.fromEntries(CATEGORIES.map((c) => [c.slug, new Set((c.specificFields || []).map((f) => f.key))]));

for (const [slug, fields] of Object.entries(schemas)) {
  for (const f of fields) {
    if (!allowed.has(f.name)) {
      problems.push(`[${slug}] ${f.name}：不在 worker-submit 的 ALLOWED_FIELDS（投稿時這一題會被丟掉）`);
    }
    if (!commonKeys.has(f.name) && !specificKeys[slug]?.has(f.name)) {
      problems.push(`[${slug}] ${f.name}：js/config.js 的 COMMON_FIELDS 與 ${slug} 的 specificFields 都沒有定義`);
    }
  }
}

// ③ 分享圖卡：「新|舊」的第一個欄位必須是表單現有欄位（舊的只用來顯示改版前的投稿）
const shareSrc = read('js/share-card.js');
const shareBlock = shareSrc.match(/const SHARE_FIELDS = \{([\s\S]*?)\n\};/);
if (!shareBlock) problems.push('js/share-card.js：找不到 SHARE_FIELDS');
for (const m of (shareBlock?.[1] || '').matchAll(/^\s*(\w+):\s*\[([^\]]*)\]/gm)) {
  const slug = m[1];
  const formNames = new Set((schemas[slug] || []).map((f) => f.name));
  for (const spec of [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1])) {
    const primary = spec.split('|')[0];
    if (!formNames.has(primary)) {
      problems.push(`[${slug}] 分享圖卡欄位 ${primary}：${slug} 表單沒有這一題（已刪或打錯字）`);
    }
  }
}

// ④ 預估填寫時間：每題約 7 秒（條件題不算），四捨五入到分鐘。
//    config.js 的 formMinutes（表單選擇頁）與 templates/forms.json 的「約 N 分鐘」（表單頁導言）都要跟著題數走
const SECONDS_PER_QUESTION = 7;
const formsJson = JSON.parse(read('templates/forms.json'));
for (const [slug, fields] of Object.entries(schemas)) {
  const expected = Math.round((fields.filter((f) => !f.showIf).length * SECONDS_PER_QUESTION) / 60);
  const cat = CATEGORIES.find((c) => c.slug === slug);
  if (cat?.formMinutes !== expected) {
    problems.push(`[${slug}] js/config.js 的 formMinutes 是 ${cat?.formMinutes}，依題數應為 ${expected}`);
  }
  const lede = formsJson.forms.find((f) => f.slug === slug)?.ledeHtml || '';
  if (!lede.includes(`約 ${expected} 分鐘`)) {
    problems.push(`[${slug}] templates/forms.json 導言的預估時間應為「約 ${expected} 分鐘」（改完跑 tools/build-forms.py）`);
  }
}

if (problems.length) {
  console.error(`✘ 表單欄位不一致（${problems.length} 項）：`);
  problems.forEach((p) => console.error('  · ' + p));
  process.exit(1);
}
const total = Object.values(schemas).reduce((n, f) => n + f.length, 0);
console.log(`✔ 表單欄位一致：${Object.keys(schemas).length} 類表單、${total} 個欄位都在 Worker 白名單與 config.js 內，分享圖卡沒有引用已刪欄位，預估填寫時間與題數相符`);
