// 科別自建表單通用引擎：渲染、驗證、序列化、草稿、機構名稱 autocomplete、
// 驗證碼、送出、致謝。各科別頁面呼叫 initDepartmentForm({ schema, draftKey }) 即可。
// 未來 Apps Script 串接時，把 submitEndpoint 傳入即可。

import { mountLayout } from './components.js?v=dbf1505dac';
import { renderIcons, icon } from './icons.js?v=dbf1505dac';
import { markContributed } from './contribution-gate.js?v=dbf1505dac';

import { showToast } from './toast.js?v=dbf1505dac';
import { submitEndpoint as envSubmitEndpoint } from './env.js?v=dbf1505dac';
import { notePwaIntent } from './pwa-prompt.js?v=dbf1505dac';
import { markSubmitted } from './fresh-data.js?v=dbf1505dac';
import { deviceId, saveUnlockCode, unlockLink, unlockNoticeHtml, wireInstallGuide } from './unlock.js?v=dbf1505dac';
import { attachInstitutionAutocomplete, syncInstitutionLevel } from './form-institution-picker.js?v=dbf1505dac';
import {
  generateCaptcha,
  attachCaptcha,
  isCaptchaValid,
  initTurnstile,
  turnstileActive,
  turnstileToken,
  resetTurnstile,
  TURNSTILE_REPLACES_LOCAL_CAPTCHA,
} from './form-captcha.js?v=dbf1505dac';

const DRAFT_DEBOUNCE_MS = 500;

// ===== 每頁單例狀態（由 initDepartmentForm 設定）=====
let SCHEMA = [];
let DRAFT_KEY = '';
let SUBMIT_ENDPOINT = '';  // 空字串 = 測試模式（只模擬送出）
let CATEGORY_SLUG = '';    // 類別 slug，決定寫入 Sheet 的哪個分頁
let DRAFT_DISABLED = false;  // 送出成功後設為 true，之後不再存草稿
let FORM_LOAD_TS = 0;      // 表單初始化時間戳（反垃圾：填寫過快判為機器）
const MIN_FILL_MS = 60000; // 少於 1 分鐘送出 → 視為可疑
const TEXTAREA_MAX_LENGTH = 1000;  // 自由文字欄位字數上限（可用 field.maxLength 覆寫）
// 反垃圾：單一裝置（localStorage）限制。可被清 storage／無痕繞過，屬軟限制。
const MAX_SUBMITS_PER_DAY = 5;                 // 每日提交上限
const MIN_SUBMIT_INTERVAL_MS = 5 * 60 * 1000;  // 兩次提交最小間隔（5 分鐘）
const SUBMITS_KEY = 'tn:submits';

// ===== 工具函式 =====

function safeAttr(str) {
  return String(str).replaceAll('"', '&quot;');
}

// optionId：把選項文字轉成可用於 DOM id 的字串
function optionId(name, value, idx) {
  return `opt-${name}-${idx}`;
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// ===== 渲染 =====

// 將 schema 的 options（string 或 {value,label,desc}）正規化為 {value,label,desc} 陣列
// desc：選項下方的小字說明（搭配 field.layout = 'list' 以直式卡片呈現）
function normalizeOptions(options) {
  return (options || []).map((o) => (typeof o === 'object' && o !== null)
    ? { value: String(o.value), label: o.label != null ? String(o.label) : String(o.value), desc: o.desc || '' }
    : { value: String(o), label: String(o), desc: '' });
}

function renderField(field) {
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

function renderForm() {
  const root = document.getElementById('dform-fields');
  if (!root) return;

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

  root.innerHTML = html;

  // radio/checkbox 點 label 時讓對應 input 被選中（瀏覽器原生），
  // 同時：(a) 更新 .checked class 讓「卡片化」樣式生效；(b) 切換「其他」自填文字框
  root.querySelectorAll('.dform-option input').forEach((input) => {
    const updateChecked = () => {
      const otherInput = root.querySelector(`.dform-other-input[data-other-for="${input.name}"]`);

      if (input.type === 'radio') {
        // 同 name 的整組更新樣式
        const group = root.querySelectorAll(`.dform-option input[name="${input.name}"]`);
        group.forEach((g) => g.closest('.dform-option').classList.toggle('checked', g.checked));
        // 切換「其他」輸入框
        if (otherInput) {
          const otherIsChecked = Array.from(group).some((g) => g.checked && g.value === '其他');
          otherInput.hidden = !otherIsChecked;
          if (otherIsChecked) {
            setTimeout(() => otherInput.focus(), 50);
          } else {
            otherInput.value = '';
          }
        }
      } else {
        // checkbox：個別 toggle
        // schema 的 exclusive: ['<值>']：勾了這類選項就取消其他選項，反之亦然（例如「不分科別」）
        const exclusive = SCHEMA.find((f) => f.name === input.name)?.exclusive || [];
        if (input.checked && exclusive.length) {
          const isExcl = exclusive.includes(input.value);
          root.querySelectorAll(`.dform-option input[name="${input.name}"]`).forEach((g) => {
            if (g !== input && g.checked && (isExcl || exclusive.includes(g.value))) {
              g.checked = false;
              g.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
        }
        input.closest('.dform-option').classList.toggle('checked', input.checked);
        if (input.value === '其他' && otherInput) {
          otherInput.hidden = !input.checked;
          if (input.checked) {
            setTimeout(() => otherInput.focus(), 50);
          } else {
            otherInput.value = '';
          }
        }
      }
    };
    input.addEventListener('change', updateChecked);
  });

  attachNumberHints(root);

  // 條件題（showIf）：控制題一變動就重算顯示與否
  root.addEventListener('change', updateConditionalFields);
  updateConditionalFields();

  // 任何欄位變動 → 清掉錯誤狀態
  root.addEventListener('input', (e) => {
    const fieldEl = e.target.closest('.dform-field');
    if (fieldEl) fieldEl.classList.remove('has-error');
  });
  root.addEventListener('change', (e) => {
    const fieldEl = e.target.closest('.dform-field');
    if (fieldEl) fieldEl.classList.remove('has-error');
  });
}

// ===== 數字欄位：範圍檢查、單位換算、單位疑似填錯的修正建議、合理性提醒 =====
// schema 數字欄位可設：
//   min / max     硬性範圍（超出不能送出）
//   unit          單位（顯示在框內，例「萬」「千」「年」）
//   yuanFactor    換算成元的倍數（年薪萬 10000、月薪千 1000），下方即時顯示「＝ 650,000 元」
//   unitGuesses   [{ test(v), fix(v), from }]：猜到單位填錯（例：年薪填成元）時，提示並提供一鍵修正
//   warn(v, data) 回傳提醒文字（不擋送出），例：年薪比月薪×12 還低

const fmtInt = (n) => Math.round(n).toLocaleString('en-US');

/** 數字欄位的硬性錯誤；沒錯回空字串 */
function numberError(field, raw) {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  const v = Number(s);
  if (!Number.isFinite(v)) return '請填數字';
  if ((field.step ?? 1) === 1 && !Number.isInteger(v)) return '請填整數';
  const lo = field.min ?? 0;
  if (v < lo || (field.max != null && v > field.max)) {
    return `請填 ${lo}～${field.max} ${field.unit || ''}`.trim();
  }
  return '';
}

function updateNumberHint(field) {
  const hint = document.getElementById(`hint-${field.name}`);
  const input = document.getElementById(`f-${field.name}`);
  if (!hint || !input) return;
  const s = input.value.trim();
  const v = Number(s);
  let html = '';
  let tone = '';
  if (s && Number.isFinite(v)) {
    const guess = (field.unitGuesses || []).find((g) => g.test(v));
    const fixed = guess && guess.fix(v);
    const err = numberError(field, s);
    if (guess && !numberError(field, fixed)) {
      tone = 'warn';
      html = `${guess.from ? `看起來是用「${guess.from}」填的，` : ''}你是不是要填 <strong>${fixed} ${field.unit}</strong>？
              <button type="button" class="dform-num-fix" data-for="${field.name}" data-value="${fixed}">改成 ${fixed}</button>`;
    } else if (err) {
      tone = 'error';
      html = err;
    } else {
      const parts = [];
      if (field.yuanFactor) parts.push(`＝ ${fmtInt(v * field.yuanFactor)} 元`);
      const w = field.warn ? field.warn(v, serializeForm()) : '';
      if (w) { tone = 'warn'; parts.push(w); }
      html = parts.join('<br>');
    }
  }
  hint.innerHTML = html;
  hint.dataset.tone = tone;
}

function numberFields() {
  return SCHEMA.filter((f) => !f.section && f.type === 'number');
}

function updateAllNumberHints() {
  numberFields().forEach(updateNumberHint);
}

function attachNumberHints(root) {
  // 任一數字欄變動都重算全部（提醒會互相參照，例如年薪對照月薪）
  root.addEventListener('input', (e) => {
    if (e.target.matches('.dform-num-wrap input')) updateAllNumberHints();
  });
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('.dform-num-fix');
    if (!btn) return;
    const input = document.getElementById(`f-${btn.dataset.for}`);
    if (!input) return;
    input.value = btn.dataset.value;
    input.dispatchEvent(new Event('input', { bubbles: true }));   // 觸發草稿自動儲存與提示更新
    input.closest('.dform-field')?.classList.remove('has-error');
    input.focus();
  });
}

// ===== 填寫進度（表單頂端固定列）=====
// 顯示「第 3／9 區・勞動強度」與「必填 12／25」＋進度條。表單動輒 35～56 題，手機上一路往下捲
// 看不到終點容易中途放棄；有進度可看，才知道還剩多少。
// 必填只算目前顯示的題目（條件題沒出現就不算）；目前所在分區＝標題已捲過畫面上方 35% 的最後一區。
function attachProgress() {
  const fieldsRoot = document.getElementById('dform-fields');
  if (!fieldsRoot || document.querySelector('.dform-progress')) return;
  const sections = [...fieldsRoot.querySelectorAll('.dform-section')];
  const bar = document.createElement('div');
  bar.className = 'dform-progress';
  bar.innerHTML = `
    <div class="dform-progress-row">
      <span class="dform-progress-sec"></span>
      <span class="dform-progress-count"></span>
    </div>
    <div class="dform-progress-track" role="progressbar" aria-label="必填完成度" aria-valuemin="0" aria-valuemax="100">
      <div class="dform-progress-fill"></div>
    </div>`;
  fieldsRoot.before(bar);
  const secEl = bar.querySelector('.dform-progress-sec');
  const countEl = bar.querySelector('.dform-progress-count');
  const trackEl = bar.querySelector('.dform-progress-track');
  const fillEl = bar.querySelector('.dform-progress-fill');

  let raf = 0;
  const update = () => {
    raf = 0;
    const data = serializeForm();
    const req = SCHEMA.filter((f) => !f.section && f.required && isShown(f));
    const done = req.filter((f) => {
      const v = data[f.name];
      return Array.isArray(v) ? v.length > 0 : String(v ?? '').trim() !== '';
    }).length;
    const pct = req.length ? Math.round((done / req.length) * 100) : 0;
    countEl.textContent = `必填 ${done}／${req.length}`;
    fillEl.style.width = `${pct}%`;
    trackEl.setAttribute('aria-valuenow', String(pct));
    bar.classList.toggle('is-complete', req.length > 0 && done === req.length);

    const line = window.innerHeight * 0.35;
    let idx = 0;
    sections.forEach((sec, i) => { if (sec.getBoundingClientRect().top < line) idx = i; });
    const title = sections[idx]?.querySelector('.dform-section-title')?.textContent.trim() || '';
    secEl.textContent = sections.length ? `第 ${idx + 1}／${sections.length} 區${title ? `・${title}` : ''}` : '';
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  fieldsRoot.addEventListener('input', schedule);
  fieldsRoot.addEventListener('change', schedule);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  update();
}

// ===== 條件題 =====
// schema 欄位可設 showIf: { field: '<控制題 name>', equals: '<值>' }：控制題（radio）選到該值才顯示；
// 也可用 in: ['<值>', …]：選到其中任一值就顯示。
// 隱藏時清空作答、不驗證必填，送出的值為空。

function isShown(item) {
  if (!item.showIf) return true;
  const sel = document.querySelector(`input[type="radio"][name="${item.showIf.field}"]:checked`);
  if (!sel) return false;
  return item.showIf.in ? item.showIf.in.includes(sel.value) : sel.value === item.showIf.equals;
}

function updateConditionalFields() {
  for (const item of SCHEMA) {
    if (item.section || !item.showIf) continue;
    const el = document.querySelector(`.dform-field[data-name="${item.name}"]`);
    if (!el) continue;
    const show = isShown(item);
    if (el.hidden === !show) continue;
    el.hidden = !show;
    if (!show) {
      el.classList.remove('has-error');
      el.querySelectorAll('input[type="radio"], input[type="checkbox"]').forEach((i) => {
        i.checked = false;
        i.closest('.dform-option')?.classList.remove('checked');
      });
      el.querySelectorAll('input[type="text"], input[type="number"], textarea, select').forEach((i) => {
        i.value = '';
        i.dispatchEvent(new Event('input'));   // 讓字數計數歸零
      });
    }
  }
}

// ===== 序列化 / 反序列化 =====

// 取「其他」的自填文字（若有），找不到或空字串就回傳 '其他'
function pickOtherText(name) {
  const other = document.querySelector(`.dform-other-input[data-other-for="${name}"]`);
  const txt = other && other.value.trim();
  return txt || '其他';
}

function serializeForm() {
  const data = {};
  for (const item of SCHEMA) {
    if (item.section) continue;
    const { name, type } = item;
    if (type === 'checkbox') {
      const inputs = document.querySelectorAll(`input[type="checkbox"][name="${name}"]:checked`);
      data[name] = Array.from(inputs).map((i) => i.value === '其他' ? pickOtherText(name) : i.value);
    } else if (type === 'radio') {
      const sel = document.querySelector(`input[type="radio"][name="${name}"]:checked`);
      const val = sel ? sel.value : '';
      data[name] = val === '其他' ? pickOtherText(name) : val;
    } else {
      const el = document.getElementById(`f-${name}`);
      data[name] = el ? el.value : '';
    }
  }
  return data;
}

// 選 radio/checkbox 「其他」並回填自填文字
function selectOtherWithText(name, type, txt) {
  const sel = document.querySelector(`input[type="${type}"][name="${name}"][value="其他"]`);
  const otherInput = document.querySelector(`.dform-other-input[data-other-for="${name}"]`);
  if (!sel || !otherInput) return false;
  sel.checked = true;
  sel.dispatchEvent(new Event('change'));
  otherInput.value = txt;
  return true;
}

function applyDataToForm(data) {
  if (!data || typeof data !== 'object') return;
  for (const item of SCHEMA) {
    if (item.section) continue;
    const { name, type } = item;
    const val = data[name];
    if (val == null) continue;
    if (type === 'checkbox' && Array.isArray(val)) {
      val.forEach((v) => {
        const input = document.querySelector(`input[type="checkbox"][name="${name}"][value="${safeAttr(v)}"]`);
        if (input) {
          input.checked = true;
          input.dispatchEvent(new Event('change'));
        } else {
          // 不在原 options 內 → 視為「其他」自填值
          selectOtherWithText(name, 'checkbox', v);
        }
      });
    } else if (type === 'radio') {
      const input = document.querySelector(`input[type="radio"][name="${name}"][value="${safeAttr(val)}"]`);
      if (input) {
        input.checked = true;
        input.dispatchEvent(new Event('change'));
      } else {
        selectOtherWithText(name, 'radio', val);
      }
    } else {
      const el = document.getElementById(`f-${name}`);
      if (el) el.value = val;
    }
  }
  // 回填時觸發的 change 不冒泡，這裡補算一次條件題
  updateConditionalFields();
}

// ===== 驗證 =====

// 欄位名 → 錯誤訊息（沒有就用預設的「此為必填欄位」）
const ERROR_MSGS = new Map();

function validate(data) {
  const errors = [];
  ERROR_MSGS.clear();
  for (const item of SCHEMA) {
    if (item.section || !isShown(item)) continue;
    const { name, type } = item;
    const val = data[name];
    // 數字欄：有填就檢查範圍與整數（選填的也要檢查）
    if (type === 'number') {
      const err = numberError(item, val);
      if (err) { errors.push(name); ERROR_MSGS.set(name, err); continue; }
    }
    if (!item.required) continue;
    const isEmpty = type === 'checkbox'
      ? (!Array.isArray(val) || val.length === 0)
      : (val == null || String(val).trim() === '');
    if (isEmpty) errors.push(name);
  }
  return errors;
}

function showErrors(errorNames) {
  // 清掉所有舊錯誤
  document.querySelectorAll('.dform-field.has-error').forEach((el) => el.classList.remove('has-error'));
  if (errorNames.length === 0) return;

  // 標紅所有有錯欄位；錯誤訊息依原因顯示（必填沒填 vs 數字超出範圍）
  errorNames.forEach((name) => {
    const fieldEl = document.querySelector(`.dform-field[data-name="${name}"]`);
    if (fieldEl) fieldEl.classList.add('has-error');
    const msgEl = document.getElementById(`err-${name}`);
    if (msgEl) msgEl.textContent = ERROR_MSGS.get(name) || '此為必填欄位';
  });

  // 平滑捲到第一個錯誤 + focus
  const firstName = errorNames[0];
  const firstFieldEl = document.querySelector(`.dform-field[data-name="${firstName}"]`);
  if (firstFieldEl) {
    firstFieldEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const focusable = firstFieldEl.querySelector('input, textarea, select');
    if (focusable) setTimeout(() => focusable.focus(), 300);
  }
}

// ===== 草稿 =====

function saveDraft() {
  if (DRAFT_DISABLED) return;   // 已送出：不再把表單內容存回草稿
  try {
    const data = serializeForm();
    // 如果整份完全空，就不要存草稿（避免覆蓋掉先前可能恢復的草稿）
    const hasAny = Object.values(data).some((v) =>
      (Array.isArray(v) ? v.length > 0 : String(v || '').trim() !== ''));
    if (!hasAny) {
      localStorage.removeItem(DRAFT_KEY);
      return;
    }
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ ts: Date.now(), data }));
  } catch {}
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || !obj.data || !obj.ts) return null;
    return obj;
  } catch { return null; }
}

function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch {}
}

function restoreDraftIfAny() {
  const draft = loadDraft();
  if (!draft) return;

  const bannerHost = document.getElementById('dform-draft-banner-host');
  if (!bannerHost) return;

  const ageMin = Math.round((Date.now() - draft.ts) / 60000);
  const ageText = ageMin < 1 ? '剛才' : ageMin < 60 ? `${ageMin} 分鐘前` :
    ageMin < 1440 ? `${Math.round(ageMin / 60)} 小時前` : `${Math.round(ageMin / 1440)} 天前`;

  bannerHost.innerHTML = `
    <div class="dform-draft-banner" role="status">
      <span>${icon('pencil-line', { size: 16, className: 'ico-inline' })}偵測到 <strong>${ageText}</strong> 的未送出草稿，要繼續嗎？</span>
      <span style="display:inline-flex;gap:8px;">
        <button type="button" id="draft-restore">繼續</button>
        <button type="button" id="draft-discard">捨棄</button>
      </span>
    </div>
  `;
  document.getElementById('draft-restore').addEventListener('click', () => {
    applyDataToForm(draft.data);
    bannerHost.innerHTML = '';
    showToast('草稿已恢復', 'info');
  });
  document.getElementById('draft-discard').addEventListener('click', () => {
    clearDraft();
    bannerHost.innerHTML = '';
  });
}

function attachDraftAutosave() {
  const root = document.getElementById('dform-fields');
  if (!root) return;
  const handler = debounce(saveDraft, DRAFT_DEBOUNCE_MS);
  root.addEventListener('input', handler);
  root.addEventListener('change', handler);
  // 離開頁面（點連結到其他表單、切走 App）時立刻存，不等 debounce
  window.addEventListener('pagehide', saveDraft);
}

// ===== 送出 =====

// Asia/Taipei（UTC+8）當天日期，與每日上限的「一天」一致
function taipeiToday() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}
// 取本裝置今日提交紀錄（跨日自動歸零）
function getSubmitRecord() {
  const today = taipeiToday();
  try {
    const r = JSON.parse(localStorage.getItem(SUBMITS_KEY) || 'null');
    if (r && r.day === today) return r;
  } catch (_) {}
  return { day: today, count: 0, lastTs: 0 };
}
function saveSubmitRecord(r) {
  try { localStorage.setItem(SUBMITS_KEY, JSON.stringify(r)); } catch (_) {}
}

async function onSubmit(e) {
  e.preventDefault();

  // 反垃圾①：honeypot 有值 → 幾乎必為機器。靜默丟棄（不給反饋，避免對方調參重試）
  const hp = document.getElementById('dform-hp');
  if (hp && hp.value.trim() !== '') {
    console.warn('[DFORM] honeypot triggered — submission dropped');
    return;
  }
  // 反垃圾②：填寫過快 → 提示再確認（真人第二次送出時多半已超過門檻）
  if (FORM_LOAD_TS && Date.now() - FORM_LOAD_TS < MIN_FILL_MS) {
    showToast('請再確認一下填寫內容後送出', 'warn');
    return;
  }
  // 反垃圾③：單一裝置每日上限與最小間隔
  const rec = getSubmitRecord();
  if (rec.count >= MAX_SUBMITS_PER_DAY) {
    showToast(`今天的填寫已達上限（每日 ${MAX_SUBMITS_PER_DAY} 筆），請明天再來`, 'warn');
    return;
  }
  if (rec.lastTs && Date.now() - rec.lastTs < MIN_SUBMIT_INTERVAL_MS) {
    const wait = Math.ceil((MIN_SUBMIT_INTERVAL_MS - (Date.now() - rec.lastTs)) / 60000);
    showToast(`兩次填寫需間隔 5 分鐘，請約 ${wait} 分鐘後再送出`, 'warn');
    return;
  }

  // 機構名稱對得到主檔時，機構類別一律以系統記載為準（用戶可能點錯類別）
  syncInstitutionLevel();
  const data = serializeForm();
  const errors = validate(data);
  if (errors.length) {
    showErrors(errors);
    showToast(ERROR_MSGS.size ? `還有 ${errors.length} 個欄位需要修正` : `還有 ${errors.length} 個必填欄位沒完成`, 'warn');
    return;
  }
  // 驗證碼檢查（不分大小寫）。Turnstile 掛上時由它接手，跳過站內驗證碼
  if (!(turnstileActive() && TURNSTILE_REPLACES_LOCAL_CAPTCHA) && !isCaptchaValid()) {
    const captchaField = document.getElementById('dform-captcha-field');
    if (captchaField) {
      captchaField.classList.add('has-error');
      captchaField.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => {
        const input = document.getElementById('captcha-input');
        if (input) input.focus();
      }, 300);
    }
    generateCaptcha();
    showToast('驗證碼錯誤，已重新產生', 'warn');
    return;
  }
  // 法律條款 — checkbox 必須全勾才能送出
  const consentCard = document.getElementById('dform-consent-card');
  const consents = consentCard ? consentCard.querySelectorAll('input[data-consent="1"]') : [];
  const allChecked = consents.length > 0 && Array.from(consents).every((cb) => cb.checked);
  if (!allChecked) {
    if (consentCard) {
      consentCard.classList.add('has-error');
      consentCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    showToast('請勾選全部 3 項法律聲明後再送出', 'warn');
    return;
  }

  // 人機驗證（Turnstile）— 沒掛 widget 時 turnstileActive() 為 false，整段跳過
  const tsToken = turnstileToken();
  if (turnstileActive() && !tsToken) {
    const tsField = document.getElementById('dform-turnstile-field');
    if (tsField) {
      tsField.classList.add('has-error');
      tsField.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    showToast('請完成人機驗證後再送出', 'warn');
    return;
  }
  document.getElementById('dform-turnstile-field')?.classList.remove('has-error');

  const btn = document.querySelector('.dform-submit-btn');
  const origHtml = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="dform-spinner" aria-hidden="true"></span><span>送出中…</span>`;

  let moderationVerdict = '';
  let blockedFields = [];
  let unlockCode = '';
  try {
    if (SUBMIT_ENDPOINT) {
      // 第二階段：真正打 Apps Script
      const body = new URLSearchParams();
      body.append('category', CATEGORY_SLUG);   // 決定寫入 Sheet 的哪個分頁
      if (tsToken) body.append('cf-turnstile-response', tsToken);   // Worker ① 會驗這個
      body.append('tn-device', deviceId());   // Worker ② 每裝置限流用（不寫進試算表）
      Object.entries(data).forEach(([k, v]) => {
        if (Array.isArray(v)) {
          v.forEach((item) => body.append(k, item));
        } else {
          body.append(k, v ?? '');
        }
      });
      const res = await fetch(SUBMIT_ENDPOINT, { method: 'POST', body });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(submitErrorMessage(payload?.error, res.status));
      // Worker 回傳 AI 審稿判定；被屏蔽時在感謝畫面告知投稿者（其餘欄位照常公開）
      moderationVerdict = payload?.moderation?.verdict || '';
      blockedFields = Array.isArray(payload?.moderation?.blockedFields) ? payload.moderation.blockedFields : [];
      unlockCode = typeof payload?.unlockCode === 'string' ? payload.unlockCode : '';
      if (unlockCode) saveUnlockCode(unlockCode);
    } else {
      // 第一階段：模擬送出
      console.log('[DFORM] would submit:', data);
      await new Promise((r) => setTimeout(r, 600));
    }
    // 反垃圾：成功送出才計入本裝置每日次數與時間戳
    const rec2 = getSubmitRecord();
    saveSubmitRecord({ day: taipeiToday(), count: rec2.count + 1, lastTs: Date.now() });
    markSubmitted(CATEGORY_SLUG);   // 分享平台接下來 15 分鐘不讀這一類的快取，投稿者才看得到自己那筆
    DRAFT_DISABLED = true;
    clearDraft();
    // 被屏蔽的欄位轉成題目名稱；舊版 Worker 沒回 blockedFields 時退回「短評」
    const blockedLabels = blockedFields
      .map((k) => SCHEMA.find((f) => f.name === k)?.label)
      .filter(Boolean);
    showThanks({ blocked: moderationVerdict === 'block', blockedLabels, unlockCode });
  } catch (err) {
    console.error(err);
    const msg = err instanceof TypeError ? '連線失敗，請檢查網路後再試一次' : err.message;
    showToast('送出失敗：' + msg, 'error');
    resetTurnstile();   // token 一次性，重送要換新的
    btn.disabled = false;
    btn.innerHTML = origHtml;
  }
}

// 感謝畫面的解鎖碼按鈕：複製碼；傳送連結（手機走系統分享選單，可選 LINE 傳給自己；不支援就複製連結）
function wireUnlockActions(modal, code) {
  const copy = async (text, okMsg) => {
    try { await navigator.clipboard.writeText(text); showToast(okMsg, 'info'); }
    catch { showToast('無法自動複製，請手動抄下解鎖碼：' + code, 'info'); }
  };
  modal.querySelector('#thanks-copy-code')?.addEventListener('click', () => copy(code, '已複製解鎖碼'));
  modal.querySelector('#thanks-share-link')?.addEventListener('click', async () => {
    const link = unlockLink(code);
    const text = `護理職場透明化・分享平台解鎖碼：${code}\n在其他裝置打開這個連結即可解鎖：${link}`;
    if (navigator.share) {
      try { await navigator.share({ title: '分享平台解鎖碼', text }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    copy(text, '已複製解鎖碼與連結，可貼到 LINE 傳給自己');
  });
}

function showThanks(opts = {}) {
  // Soft Give-to-Get：成功送出 = 解鎖分享平台完整資料
  markContributed();

  // 高意圖時刻：剛分享完 → 記下意圖，送出後自動跳首頁時由 initPWAPrompt 讀取顯示安裝提示
  notePwaIntent('form_submit');

  const form = document.getElementById('dform');
  const banner = document.getElementById('dform-draft-banner-host');
  if (banner) banner.innerHTML = '';
  if (form) form.hidden = true;

  // 建立彈出視窗
  const modal = document.createElement('div');
  modal.className = 'dform-thanks-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'dform-thanks-title');
  modal.innerHTML = `
    <div class="dform-thanks-backdrop"></div>
    <div class="dform-thanks-panel">
      <div class="dform-thanks-icon">${icon('check-circle', { size: 48 })}</div>
      <h2 id="dform-thanks-title">感謝你的分享！</h2>
      <p>
        ${SUBMIT_ENDPOINT ? '資料已送出，將在彙整後顯示於分享平台。' : '（測試模式）資料已記錄於 console，未實際送出。'}<br/>
        你的經驗會成為下一位護理師選擇職場時最真實的參考。
      </p>
      ${opts.blocked ? `
        <p class="dform-thanks-blocked">
          ${icon('lock', { size: 16, className: 'ico-inline' })}你填寫的${(opts.blockedLabels && opts.blockedLabels.length
            ? opts.blockedLabels : ['個人短評']).map((l) => `「${l}」`).join('、')}經自動檢查後判定可能違反平台使用規範，
          在分享平台上會先以模糊方式呈現；其餘欄位照常公開。
          若你認為判定有誤，可來信平台說明。
        </p>` : ''}
      ${opts.unlockCode ? `
        <div class="dform-unlock-box">
          <div class="dform-unlock-title">${icon('key-round', { size: 16, className: 'ico-inline' })}你的解鎖碼（請保存）</div>
          <div class="dform-unlock-code" id="thanks-unlock-code">${opts.unlockCode}</div>
          <p class="dform-unlock-hint">換手機、換瀏覽器或清除瀏覽資料後，輸入這組碼或打開解鎖連結，
            就能再次看到分享平台完整內容。永久有效，且無法反查你填了什麼。</p>
          ${unlockNoticeHtml()}
          <div class="dform-unlock-actions">
            <button type="button" class="btn btn-secondary" id="thanks-copy-code">${icon('copy', { size: 14 })}<span>複製解鎖碼</span></button>
            <button type="button" class="btn btn-secondary" id="thanks-share-link">${icon('share', { size: 14 })}<span>傳送解鎖連結</span></button>
          </div>
        </div>` : `
      <p class="dform-thanks-countdown" id="thanks-countdown-text">
        <span id="thanks-countdown-num">10</span> 秒後自動回首頁
      </p>`}
      <div class="dform-thanks-actions">
        <button type="button" class="btn btn-secondary" id="thanks-again">再填一份</button>
        <a class="btn btn-primary" href="index.html">立即回首頁</a>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('open'));
  document.body.classList.add('dform-thanks-open'); // 鎖背景捲動
  renderIcons(modal);

  // 有解鎖碼：不自動跳頁，留時間保存；複製／分享按鈕
  if (opts.unlockCode) { wireUnlockActions(modal, opts.unlockCode); wireInstallGuide(modal); }

  // 10 秒倒數 → 自動跳首頁（有解鎖碼時不倒數）
  let secondsLeft = 10;
  const countdownNum = modal.querySelector('#thanks-countdown-num');
  const countdownText = modal.querySelector('#thanks-countdown-text');
  const intervalId = opts.unlockCode ? null : setInterval(() => {
    secondsLeft -= 1;
    if (countdownNum) countdownNum.textContent = String(Math.max(0, secondsLeft));
    if (secondsLeft <= 0) {
      clearInterval(intervalId);
      window.location.href = 'index.html';
    }
  }, 1000);

  // 「再填一份」→ 取消倒數、移除 modal、重置表單
  const cancelRedirect = () => {
    clearInterval(intervalId);
  };
  modal.querySelector('#thanks-again').addEventListener('click', () => {
    cancelRedirect();
    document.body.classList.remove('dform-thanks-open');
    modal.classList.remove('open');
    setTimeout(() => modal.remove(), 200);
    if (form) {
      form.hidden = false;
      form.reset();
      form.querySelectorAll('.dform-option.checked').forEach((el) => el.classList.remove('checked'));
      form.querySelectorAll('.dform-field.has-error').forEach((el) => el.classList.remove('has-error'));
      const btn = document.querySelector('.dform-submit-btn');
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<span>送出表單</span> ${icon('arrow-right', { size: 14 })}`;
      }
    }
    // 重新產生驗證碼
    if (typeof generateCaptcha === 'function') generateCaptcha();
    // 捲回頂端
    document.querySelector('.dform-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // 「立即回首頁」是 <a>，點了瀏覽器自動跳轉；無需額外處理
  // 點 backdrop 也視為「留下來」取消倒數（避免直接消失）
  modal.querySelector('.dform-thanks-backdrop').addEventListener('click', () => {
    cancelRedirect();
    if (countdownText) countdownText.textContent = '已取消自動跳轉';
  });
}

// tn-submit Worker 的錯誤碼 → 給填表者看的說明
function submitErrorMessage(code, status) {
  switch (code) {
    case 'captcha':  return '人機驗證沒通過，請重新勾選驗證框後再送出';
    case 'rate':     return '今天這台裝置送出的份數已達上限，請明天再試';
    case 'spam':     return '內容含有連結或重複字元，請移除後再送出';
    case 'upstream': return '資料庫暫時無法寫入，請稍後再試一次';
    case 'forbidden':return '來源網域不被允許，請從官方網站填寫';
    default:         return `伺服器回應異常（HTTP ${status}）`;
  }
}

// ===== 對外初始化 =====

export function initDepartmentForm({ schema, draftKey, slug = '', submitEndpoint = null }) {
  SCHEMA = schema || [];
  DRAFT_KEY = draftKey || 'dform_draft';
  // 類別 slug：決定寫進 Google Sheet 的哪個分頁。預設由 draftKey 推導（dform_draft_icu → icu）
  CATEGORY_SLUG = slug || DRAFT_KEY.replace(/^dform_draft_?/, '') || 'other';
  // 未指定就依 js/env.js 的模式決定：mock 模式回空字串＝只模擬送出，不寫到任何地方
  SUBMIT_ENDPOINT = submitEndpoint == null ? envSubmitEndpoint() : (submitEndpoint || '');

  mountLayout();
  renderForm();
  restoreDraftIfAny();
  updateAllNumberHints();   // 草稿還原後，數字欄的換算與提醒也要顯示
  attachProgress();         // 草稿還原後才算，進度一開始就正確
  attachDraftAutosave();
  attachInstitutionAutocomplete();
  attachCaptcha();
  initTurnstile();   // live 模式且有 Site Key 才會真的掛上
  renderIcons();

  const formEl = document.getElementById('dform');
  if (formEl) {
    // 反垃圾 honeypot：對真人隱藏、不在 SCHEMA（不會被送出），機器常會誤填
    formEl.insertAdjacentHTML('afterbegin',
      '<div aria-hidden="true" tabindex="-1" style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;">' +
      '<label>如果你是人，請勿填寫此欄<input type="text" id="dform-hp" name="website" tabindex="-1" autocomplete="off" /></label></div>');
    formEl.addEventListener('submit', onSubmit);
  }
  FORM_LOAD_TS = Date.now();  // 反垃圾：記錄表單就緒時間，供送出時計算填寫耗時

  // 自由文字欄位：即時字數計數（接近上限時變色）
  document.querySelectorAll('.dform-textarea[maxlength]').forEach((ta) => {
    const counter = ta.parentElement?.querySelector('.dform-charcount');
    if (!counter) return;
    const max = Number(counter.dataset.max) || TEXTAREA_MAX_LENGTH;
    const update = () => {
      const n = ta.value.length;
      counter.textContent = `${n} / ${max}`;
      counter.classList.toggle('is-near', n >= max * 0.9);
    };
    ta.addEventListener('input', update);
    update();
  });

  // 法律條款 checkbox 任一切換 → 清掉錯誤狀態
  const consentCardEl = document.getElementById('dform-consent-card');
  if (consentCardEl) {
    consentCardEl.addEventListener('change', (e) => {
      if (e.target && e.target.matches('input[data-consent="1"]')) {
        consentCardEl.classList.remove('has-error');
      }
    });
  }
}
