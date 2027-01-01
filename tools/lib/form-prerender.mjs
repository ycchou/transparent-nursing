// 建置時預先產生各表單頁的欄位 HTML（tools/build-forms.py 呼叫），與瀏覽器 renderForm 用同一支 js/form-render.js。
// 另把 <span data-icon> 換成 SVG（瀏覽器端 renderIcons 做的事），讓圖示也一開始就在。
// 用法：node tools/lib/form-prerender.mjs → stdout 印 { slug: { html, hash } } 的 JSON
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadRawFormSchemas } from './form-schemas.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const { buildFormHtml, formHash } = await import(pathToFileURL(path.join(ROOT, 'js', 'form-render.js')).href);
const { icon } = await import(pathToFileURL(path.join(ROOT, 'js', 'icons.js')).href);

// 與 renderIcons 相同：data-icon／data-size／class → icon(name, { size, className })
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1];
const withIcons = (html) => html.replace(/<span\b[^>]*\sdata-icon="[^"]*"[^>]*><\/span>/g, (tag) =>
  icon(attr(tag, 'data-icon'), { size: +(attr(tag, 'data-size') || 20), className: attr(tag, 'class') || '' }));

const raw = await loadRawFormSchemas();
const out = {};
for (const [slug, schema] of Object.entries(raw)) {
  const html = buildFormHtml(schema);
  out[slug] = { html: withIcons(html), hash: formHash(html) };
}
process.stdout.write(JSON.stringify(out));
