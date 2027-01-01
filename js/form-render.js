// form-render.js — 表單欄位 HTML 的產生器（純字串，不碰 DOM）。
// 瀏覽器（form-engine.js 的 renderForm）與建置工具（tools/build-forms.py 透過 tools/lib/form-prerender.mjs，
// 把表單預先寫進 participate-<slug>.html）共用同一份，兩邊產生的 HTML 一字不差。
// 改這支：執行 python tools/build-all.py 重新產生表單頁；不然頁面裡預先寫好的表單與程式不符，
// 瀏覽器會偵測到（data-form-hash 不同）並重畫，功能不受影響，只是少了提早顯示的效果。

export const TEXTAREA_MAX_LENGTH = 1000;  // 自由文字欄位字數上限（可用 field.maxLength 覆寫）

export function safeAttr(str) {
  return String(str).replaceAll('"', '&quot;');
}

// optionId：把選項文字轉成可用於 DOM id 的字串
export function optionId(name, value, idx) {
  return `opt-${name}-${idx}`;
}

// 將 schema 的 options（string 或 {value,label,desc}）正規化為 {value,label,desc} 陣列
// desc：選項下方的小字說明（搭配 field.layout = 'list' 以直式卡片呈現）
export function normalizeOptions(options) {
  return (options || []).map((o) => (typeof o === 'object' && o !== null)
    ? { value: String(o.value), label: o.label != null ? String(o.label) : String(o.value), desc: o.desc || '' }
    : { value: String(o), label: String(o), desc: '' });
}

export function renderField(field) {
  const required = field.required ? '<span class="dform-required" aria-hidden="true">*</span>' : '';
  const help = field.help
    ? `<div class="dform-help">${field.help}</div>` : '';
  const errMsg = `<div class="dform-error-msg" id="err-${field.name}">此為必填欄位</div>`;

  let inputHtml = '';
  if (field.type === 'text' || field.type === 'email') {
    inputHtml = `<input class="dform-input" type="${field.type}" id="f-${field.name}" name="${field.name}"
                    ${field.required ? 'required' : ''} aria-describedby="err-${field.name}" />`;
  } else if (field.type === 'number') {
    // 單位直接顯示在框內（萬／千／年），下方即時提示：換算成元、單位疑似填錯時一鍵修正、範圍與合理性提醒
    inputHtml = `<div class="dform-num-wrap${field.unit ? ' has-unit' : ''}">
                   <input class="dform-input" type="number" id="f-${field.name}" name="${field.name}"
                    inputmode="numeric" min="${field.min ?? 0}"${field.max != null ? ` max="${field.max}"` : ''} step="${field.step ?? 1}"
                    ${field.required ? 'required' : ''} aria-describedby="err-${field.name} hint-${field.name}" />
                   ${field.unit ? `<span class="dform-num-unit" aria-hidden="true">${field.unit}</span>` : ''}
                 </div>
                 <div class="dform-num-hint" id="hint-${field.name}" aria-live="polite"></div>`;
  } else if (field.type === 'textarea') {
    // 字數上限：太長的短評會撐爆卡片版面，也會拉長 AI 審稿時間（逾時＝沒審到）
    const maxLen = field.maxLength ?? TEXTAREA_MAX_LENGTH;
    inputHtml = `<textarea class="dform-textarea" id="f-${field.name}" name="${field.name}"
                    rows="${field.rows ?? 3}" maxlength="${maxLen}" ${field.required ? 'required' : ''}
                    aria-describedby="err-${field.name}"></textarea>
                 <div class="dform-charcount" data-for="${field.name}" data-max="${maxLen}">0 / ${maxLen}</div>`;
  } else if (field.type === 'select') {
    const opts = normalizeOptions(field.options);
    inputHtml = `
      <select class="dform-input dform-select" id="f-${field.name}" name="${field.name}"
              ${field.required ? 'required' : ''} aria-describedby="err-${field.name}">
        <option value="">${field.placeholder || '請選擇'}</option>
        ${opts.map((o) => `<option value="${safeAttr(o.value)}">${o.label}</option>`).join('')}
      </select>`;
  } else if (field.type === 'radio' || field.type === 'checkbox') {
    const inputType = field.type;
    const opts = normalizeOptions(field.options);
    const hasOther = opts.some((o) => o.value === '其他');
    inputHtml = `
      <div class="dform-options${field.layout === 'list' ? ' dform-options--list' : ''}" role="${inputType === 'radio' ? 'radiogroup' : 'group'}" aria-labelledby="lab-${field.name}">
        ${opts.map((o, i) => {
          const id = optionId(field.name, o.value, i);
          return `
            <label class="dform-option" for="${id}">
              <input type="${inputType}" id="${id}" name="${field.name}" value="${safeAttr(o.value)}" />
              ${o.desc
                ? `<span class="dform-option-title">${o.label}</span><span class="dform-option-desc">${o.desc}</span>`
                : `<span>${o.label}</span>`}
            </label>`;
        }).join('')}
      </div>
      ${hasOther ? `
        <input type="text" class="dform-other-input" id="other-${field.name}"
               data-other-for="${field.name}" placeholder="請說明（選「其他」後在此自由填寫）" hidden />
      ` : ''}`;
  }

  const labelFor = (field.type === 'radio' || field.type === 'checkbox') ? '' : `for="f-${field.name}"`;

  return `
    <div class="dform-field" data-name="${field.name}" data-required="${field.required ? '1' : '0'}" data-type="${field.type}"${field.showIf ? ' hidden' : ''}>
      <label class="dform-label" id="lab-${field.name}" ${labelFor}>
        ${field.subLabel ?? field.label}${required}
      </label>
      ${help}
      ${inputHtml}
      ${errMsg}
    </div>`;
}

/** 整份表單（分區＋欄位）的 HTML */
export function buildFormHtml(SCHEMA) {
  let html = '';
  let currentSection = null;
  let sectionBuf = [];

  const flushSection = () => {
    if (!currentSection && sectionBuf.length === 0) return;
    const intro = currentSection?.intro
      ? `<div class="dform-section-intro">${currentSection.intro}</div>` : '';
    const title = currentSection
      ? `<h3 class="dform-section-title">${currentSection.section}</h3>${intro}`
      : '';
    html += `<section class="dform-section">${title}${sectionBuf.join('')}</section>`;
    sectionBuf = [];
  };

  // 相鄰且 group.key 相同的欄位合併成「同一題」並排顯示（例：績效獎金的最低／最高）。
  // 每個子欄位仍是獨立欄位（各自送出、驗證、草稿），子欄位標題用 subLabel；label 保留全名給錯誤提示用。
  for (let i = 0; i < SCHEMA.length; i++) {
    const item = SCHEMA[i];
    if (item.section) {
      flushSection();
      currentSection = item;
    } else if (item.group) {
      const parts = [item];
      while (SCHEMA[i + 1]?.group?.key === item.group.key) parts.push(SCHEMA[++i]);
      const g = item.group;
      sectionBuf.push(`
        <div class="dform-field dform-group" data-group="${g.key}">
          <span class="dform-label">${g.label}</span>
          ${g.help ? `<div class="dform-help">${g.help}</div>` : ''}
          <div class="dform-group-row">${parts.map(renderField).join('')}</div>
        </div>`);
    } else {
      sectionBuf.push(renderField(item));
    }
  }
  flushSection();

  return html;
}

/** 字串雜湊（djb2）：頁面預先寫好的表單與目前程式產生的是否相同 */
export function formHash(html) {
  let h = 5381;
  for (let i = 0; i < html.length; i++) h = ((h << 5) + h + html.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
