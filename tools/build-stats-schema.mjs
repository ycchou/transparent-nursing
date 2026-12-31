// 由 10 份表單的 schema 產生統計摘要頁「各場域專屬題目」用的題目清單 → js/stats-schema.js
// 只收各類別自己的單選／複選題（10 類都有的共通題另有跨類別比較圖），依表單分區分組。
// 由 tools/build-all.py 在 build-forms 之後執行，表單改題目後統計頁自動跟上。
// 用法：node tools/build-stats-schema.mjs
import fs from 'node:fs';
import path from 'node:path';
import { loadRawFormSchemas, FORM_SLUGS } from './lib/form-schemas.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'js', 'stats-schema.js');

const raw = await loadRawFormSchemas();
const optValue = (o) => (typeof o === 'string' ? o : o.value);

// 10 類表單都有的題目 → 共通題，不列進專屬區
const seen = {};
for (const slug of FORM_SLUGS) for (const f of raw[slug]) if (f.name) (seen[f.name] ||= new Set()).add(slug);
const common = new Set(Object.keys(seen).filter((k) => seen[k].size === FORM_SLUGS.length));

const out = {};
for (const slug of FORM_SLUGS) {
  const groups = [];
  let cur = null;
  for (const f of raw[slug]) {
    if (f.section) { cur = { section: f.section, fields: [] }; groups.push(cur); continue; }
    if (!f.name || common.has(f.name)) continue;
    if (f.type !== 'radio' && f.type !== 'checkbox') continue;
    const options = (f.options || []).map(optValue).filter((o) => o !== '');
    if (!options.length) continue;
    if (!cur) { cur = { section: '基本資料', fields: [] }; groups.push(cur); }
    cur.fields.push({
      key: f.name,
      label: f.label,
      multi: f.type === 'checkbox',
      options,
      ...(f.showIf ? { conditional: true } : {}),
    });
  }
  out[slug] = groups.filter((g) => g.fields.length);
}

const body = `// 自動產生：tools/build-stats-schema.mjs（來源：js/form-<類別>.js）。請勿手動修改。
// 統計摘要頁「各場域專屬題目」用：各類別自己的單選／複選題，依表單分區分組。
export const STATS_SCHEMA = ${JSON.stringify(out, null, 1)};
`;
const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
if (prev !== body) fs.writeFileSync(OUT, body);
const n = Object.values(out).reduce((a, gs) => a + gs.reduce((b, g) => b + g.fields.length, 0), 0);
console.log(`stats-schema：10 類共 ${n} 題專屬題目${prev === body ? '（無變動）' : ' → js/stats-schema.js'}`);
