// salary-guide.js — 「臺護產說明」懸浮視窗：看懂護理師薪水結構、月底薪＋津貼怎麼填
// 由表單欄位說明的 <a data-salary-guide> 開啟（form-engine.js 動態載入），不離開填寫頁。
// 內容與圖卡整理自臺灣護理產業工會〈護理師薪資解構懶人包〉（圖檔在 assets/salary-guide/）。

import { icon } from './icons.js';

const HTML = `
<div class="modal sg-modal" role="dialog" aria-modal="true" aria-labelledby="sg-title">
  <div class="modal-header">
    <div style="min-width:0;flex:1;">
      <span class="eyebrow">臺護產說明</span>
      <h3 id="sg-title" style="margin:4px 0 0;">看懂你的薪水</h3>
      <div style="color:var(--muted);font-size:0.9rem;margin-top:4px;">為什麼只問「白班底薪＋固定加給」？廣告月薪為什麼跟實領差那麼多？</div>
    </div>
    <button type="button" class="modal-close" data-sg-close aria-label="關閉">${icon('x', { size: 18 })}</button>
  </div>
  <div class="sg">
      <div class="sg-fill card">
        <h4 class="sg-fill-title">填表重點：「月底薪＋津貼」只算每月固定拿得到的錢</h4>
        <p>以<strong>純白班</strong>計算，<strong>不含衛福部津貼、不含績效獎金</strong>，單位是「千」。</p>
        <div class="sg-fill-grid">
          <div class="sg-in">
            <h4>✅ 要算進去</h4>
            <ul>
              <li>本薪（底薪）</li>
              <li>每月固定的加給：專業、職務、單位、執照、年資加給等</li>
              <li>其他名稱不同、但<strong>每個月都固定領到</strong>的金額</li>
            </ul>
          </div>
          <div class="sg-out">
            <h4>❌ 不要算進去</h4>
            <ul>
              <li>小夜、大夜、假日班的津貼（表單另有欄位問）</li>
              <li>加班費</li>
              <li>績效獎金、年終、簽約金、三節與生日禮金</li>
              <li>衛福部補助、由醫院轉發的津貼</li>
            </ul>
          </div>
        </div>
        <p class="sg-example">例：本薪 29,000 ＋ 加給 10,000 ＝ 39,000 元 → 填 <strong>39</strong></p>
        <p class="sg-why">為什麼這樣算？夜班多寡、績效好壞、補助有沒有發，每個人每個月都不一樣；
          只比「白班也一定拿得到的固定薪」，不同醫院、不同職級之間才比得出高低。
          夜班津貼、績效獎金、年薪在表單裡另外問。</p>
      </div>

      <h3 class="sg-h">一、同樣叫「薪水」，性質差很多</h3>
      <figure class="sg-fig">
        <img src="./assets/salary-guide/02-composition.webp" width="1200" height="1200" loading="lazy"
             alt="圖卡：薪資組成拆解，分成固定薪資、浮動薪資與非薪資之給予，並說明法律認定工資的兩個標準" />
      </figure>
      <div class="sg-types">
        <div class="sg-type sg-type--fixed">
          <h4>固定工資</h4>
          <p>本薪加上各種固定加給，每月必定領到、金額不變。這是你薪水裡最穩的一塊，也是計算加班費、資遣費、退休金的基礎。</p>
        </div>
        <div class="sg-type sg-type--float">
          <h4>浮動工資</h4>
          <p>夜班費、假日班費、績效獎金等。要符合條件才有，每月金額不同，有時完全沒有。</p>
        </div>
        <div class="sg-type sg-type--other">
          <h4>非工資給與</h4>
          <p>生日禮金、三節獎金、恩惠性質的分紅等。醫院可以說不發就不發。</p>
        </div>
      </div>
      <p>醫院把一筆錢叫什麼名字並不重要。依勞動基準法第 2 條，判斷是不是「工資」主要看兩件事：</p>
      <ol class="sg-law">
        <li><strong>勞務對價性</strong>：是不是因為你提供勞務而拿到的報酬？</li>
        <li><strong>經常性給與</strong>：是不是定期、約定、固定發放？</li>
      </ol>
      <p>兩者都符合，就算醫院叫它「獎金」，在法律上仍可能被認定為工資。</p>

      <h3 class="sg-h">二、一份月薪大概怎麼組成</h3>
      <figure class="sg-fig">
        <img src="./assets/salary-guide/03-structure.webp" width="1200" height="1200" loading="lazy"
             alt="圖卡：月薪結構拆來看，底薪約 35-45%、固定加給 15-20%、夜班與假日 10-15%、績效 5-10%、非工資約 5%" />
      </figure>
      <table class="sg-table">
        <thead><tr><th>項目</th><th>大約占比</th><th>性質</th></tr></thead>
        <tbody>
          <tr><td>底薪（本薪）</td><td>35–45%</td><td>固定工資</td></tr>
          <tr><td>專業／單位／執照／年資加給</td><td>15–20%</td><td>固定工資</td></tr>
          <tr><td>夜班、假日班</td><td>10–15%</td><td>有上班才有</td></tr>
          <tr><td>績效獎金</td><td>5–10%</td><td>看醫院狀況，可能為 0</td></tr>
          <tr><td>其他非工資給與</td><td>約 5%</td><td>可能為 0</td></tr>
        </tbody>
      </table>
      <p class="sg-note">各醫院結構不同，比例僅供參考。重點是：固定的部分越少，薪水越容易「被調整」。</p>

      <h3 class="sg-h">三、廣告寫 6.5 萬，實領卻只有 4.4 萬？</h3>
      <figure class="sg-fig">
        <img src="./assets/salary-guide/04-gap.webp" width="1200" height="1200" loading="lazy"
             alt="圖卡：招聘廣告的平均月薪 65,000 元，包含均攤的簽約金、年終與最高績效；每月實際只有本薪、加給與夜班費，實領 44,000 元" />
      </figure>
      <p>招募廣告的「平均月薪」常把一次性或不確定的錢也攤進每個月，再用最好的情況來算：</p>
      <div class="sg-gap">
        <div>
          <div class="sg-gap-title">廣告上的平均月薪</div>
          <ul>
            <li>本薪 29k ＋ 加給 10k</li>
            <li>夜班以<strong>最多</strong>的班數計：10k</li>
            <li>績效以<strong>最高</strong>等級計：5k</li>
            <li>年終<strong>均攤</strong>：5k</li>
            <li>簽約金<strong>均攤</strong>：6k</li>
          </ul>
          <div class="sg-gap-sum sg-gap-sum--ad">≈ 65,000 元</div>
        </div>
        <div>
          <div class="sg-gap-title">每月實際入帳</div>
          <ul>
            <li>本薪 29k ＋ 加給 10k</li>
            <li>夜班照實際班數：5k</li>
            <li>績效、年終、簽約金：這個月沒有</li>
          </ul>
          <div class="sg-gap-sum">≈ 44,000 元</div>
        </div>
      </div>
      <p>新聞與政府公布的「平均薪資」也有類似問題：把主管、資深人員與高額獎金一起平均，數字自然比基層護理師的實際感受高。</p>

      <h3 class="sg-h">四、常見的灌水手法</h3>
      <figure class="sg-fig">
        <img src="./assets/salary-guide/05-tricks.webp" width="1200" height="1200" loading="lazy"
             alt="圖卡：醫院常用手法，包括壓低底薪、堆高獎金津貼、平均月薪低、高年終月份、用夜班上整年、用績效算到頂、公職與主管算進來、拿 PR90 當基層平均" />
      </figure>
      <ul class="sg-tricks">
        <li><strong>底薪壓低、獎金拉高</strong>：說是「多做多賺」，但獎金公式可以隨時改，醫院一說沒錢就縮水。</li>
        <li><strong>年終寫很多個月</strong>：基數用的是偏低的底薪，月份多不代表錢多。</li>
        <li><strong>夜班當全年都上</strong>：假設你每個月都上滿夜班，實際上不一定排得到、也不一定撐得住。</li>
        <li><strong>績效算到頂</strong>：用最高等級來試算，多數人拿不到。</li>
        <li><strong>把主管與資深人員一起平均</strong>：拿 PR90 的薪水當成「基層平均」。</li>
        <li><strong>簽約金綁約</strong>：攤進月薪看起來很漂亮，提早離職卻可能被要求返還。</li>
      </ul>

      <h3 class="sg-h">五、看薪資條或招募廣告時，先問這幾個問題</h3>
      <ol class="sg-check">
        <li>白班、沒有績效的情況下，<strong>每月固定拿到多少</strong>？</li>
        <li>固定的部分（本薪＋加給）占總額幾成？</li>
        <li>夜班費是以幾個夜班計算的？</li>
        <li>績效與年終的計算方式有沒有寫在契約或工作規則裡？</li>
        <li>簽約金有沒有綁約年限？提早離職要不要返還？</li>
      </ol>
      <p>這也是表單把「月底薪＋津貼」「夜班津貼」「績效獎金」「年薪」拆開來問的原因：拆開了，才看得出每家醫院的薪水結構。</p>
      <div class="sg-cta"><button type="button" class="btn btn-primary" data-sg-close>知道了，回去填寫</button></div>
      <hr class="divider" />
      <div class="sg-credit">
        <img src="assets/orgs/tnpiu.webp" alt="" width="40" height="40" />
        <p>本頁內容與圖卡整理自
          <strong class="text-ink">臺灣護理產業工會（臺護產）</strong>〈護理師薪資解構懶人包〉，
          <a href="https://www.facebook.com/share/p/1EXhqxE7CB/" target="_blank" rel="noopener">看原始貼文</a>。
          遇到薪資或勞資爭議，可<a href="https://www.facebook.com/tnu.org?locale=zh_TW" target="_blank" rel="noopener">聯絡臺護產</a>諮詢。</p>
      </div>
  </div>
</div>`;

let lastFocus = null;

function close(backdrop) {
  backdrop.classList.remove('open');
  document.body.style.overflow = '';
  lastFocus?.focus?.();
}

export function openSalaryGuide() {
  let backdrop = document.getElementById('salary-guide-modal');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'salary-guide-modal';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = HTML;
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-sg-close]')) close(backdrop);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdrop.classList.contains('open')) close(backdrop);
    });
  }
  lastFocus = document.activeElement;
  backdrop.classList.add('open');
  document.body.style.overflow = 'hidden';
  backdrop.querySelector('.modal').scrollTop = 0;
  backdrop.querySelector('.modal-close').focus();
}
