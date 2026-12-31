// form-captcha.js — 表單的人機驗證：Cloudflare Turnstile（live 模式且有 Site Key 才掛上）。
import { turnstileSiteKey } from './env.js?v=4411f373f0';

// ===== Cloudflare Turnstile =====
//
// 只有 live 模式且 js/env.js 填了 Site Key 才會掛上。Worker 端（tn-submit）的 ①
// 一定會驗 token，所以 live 模式沒掛 widget 的話送出必被擋。

const TURNSTILE_API = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__tnTurnstileReady';
let TURNSTILE_WIDGET_ID = null;

export function turnstileActive() { return TURNSTILE_WIDGET_ID !== null; }

export function initTurnstile() {
  const siteKey = turnstileSiteKey();
  if (!siteKey) return;                                   // mock 模式或沒填 key
  const bar = document.querySelector('.dform-submit-bar');
  if (!bar || document.getElementById('dform-turnstile')) return;

  const host = document.createElement('div');
  host.className = 'dform-field dform-turnstile-field';
  host.id = 'dform-turnstile-field';
  // widget 本身已經說明得夠清楚，不再加標題與說明文字
  host.innerHTML = `
    <div id="dform-turnstile"></div>
    <div class="dform-error-msg" id="err-turnstile">請完成人機驗證後再送出</div>`;
  bar.parentNode.insertBefore(host, bar);

  // explicit render：等 API 載入後由這個 callback 掛 widget
  window.__tnTurnstileReady = () => {
    try {
      TURNSTILE_WIDGET_ID = window.turnstile.render('#dform-turnstile', {
        sitekey: siteKey,
        theme: 'light',
        language: 'zh-tw',
        'refresh-expired': 'auto',     // token 5 分鐘過期；長表單填到一半會自動換新的
        'error-callback': () => console.warn('[turnstile] widget 錯誤'),
      });
    } catch (e) {
      console.warn('[turnstile] render 失敗：', e.message);
    }
  };

  const el = document.createElement('script');
  el.src = TURNSTILE_API;
  el.async = true;
  el.defer = true;
  // 載不到（擋廣告外掛、網路問題）：送出時 Worker 會因沒有 token 擋下並提示
  el.onerror = () => console.warn('[turnstile] API 載入失敗');
  document.head.appendChild(el);
}

export function turnstileToken() {
  if (!turnstileActive() || !window.turnstile) return '';
  try { return window.turnstile.getResponse(TURNSTILE_WIDGET_ID) || ''; } catch { return ''; }
}

// token 是一次性的：送出失敗要換一個新的，否則重送必定被 Worker 判為無效
export function resetTurnstile() {
  if (!turnstileActive() || !window.turnstile) return;
  try { window.turnstile.reset(TURNSTILE_WIDGET_ID); } catch {}
}
