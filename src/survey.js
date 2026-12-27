// 맞춤 추천 설문 화면
import { candidates, traitOptions, recommend } from './match.js';

const BUDGETS = [[10000, '1만원 이하'], [20000, '2만원 이하'], [30000, '3만원 이하'], [50000, '5만원 이하'], [0, '상관없어']];

export function setupSurvey({ getItems, esc, thumb, icon, openDetail }) {
  const dlg = document.querySelector('#survey');
  const body = dlg.querySelector('.sheet-body');
  let step = 0;
  let a;
  const reset = () => { step = 0; a = { category: null, sub: 'all', want: [], avoid: [], budget: 0, withBought: false }; };

  const chip = (key, value, label, on, count) =>
    `<button type="button" class="opt${on ? ' on' : ''}" data-k="${key}" data-val="${esc(value)}" aria-pressed="${on}">${esc(label)}${count ? `<small>${count}</small>` : ''}</button>`;

  // 순서: 종류 → 중요한 것 → 싫은 것 → 예산 (고를 게 없는 질문은 건너뜀)
  function steps() {
    const pool = candidates(getItems(), a);
    return ['category',
      ...(traitOptions(pool, 'pros').length ? ['want'] : []),
      ...(traitOptions(pool, 'cons').length ? ['avoid'] : []),
      'budget', 'result'];
  }

  function question(name) {
    const items = getItems();
    if (name === 'category') {
      const usable = items.filter((i) => i.verdict !== 'not' && i.category);
      const cats = [...new Set(usable.map((i) => i.category))];
      const subs = a.category && a.category !== 'all'
        ? [...new Set(usable.filter((i) => i.category === a.category && i.sub).map((i) => i.sub))] : [];
      return `<h3 class="q">어떤 걸 찾고 있어?</h3>
        <div class="opts">${cats.map((c) => chip('category', c, c, a.category === c)).join('')}${chip('category', 'all', '아무거나', a.category === 'all')}</div>
        ${subs.length > 1 ? `<h4 class="q-sub">그중에서</h4>
          <div class="opts">${chip('sub', 'all', '전부', a.sub === 'all')}${subs.map((s) => chip('sub', s, s, a.sub === s)).join('')}</div>` : ''}`;
    }
    const pool = candidates(items, a);
    if (name === 'want') return `<h3 class="q">뭐가 제일 중요해?</h3><p class="muted">여러 개 골라도 돼요</p>
      <div class="opts">${traitOptions(pool, 'pros').map((o) => chip('want', o.id, o.label, a.want.includes(o.id))).join('')}</div>`;
    if (name === 'avoid') return `<h3 class="q">이것만은 싫은 게 있어?</h3><p class="muted">고른 단점이 있는 템은 빼요. 없으면 그냥 넘어가세요</p>
      <div class="opts">${traitOptions(pool, 'cons').map((o) => chip('avoid', o.id, o.label, a.avoid.includes(o.id), o.count)).join('')}</div>`;
    return `<h3 class="q">예산은?</h3>
      <div class="opts">${BUDGETS.map(([v, l]) => chip('budget', v, l, a.budget === v)).join('')}</div>
      <h4 class="q-sub">이미 산 템도 볼까?</h4>
      <div class="opts">${chip('withBought', '', '안 산 것만', !a.withBought)}${chip('withBought', '1', '산 것도 포함', a.withBought)}</div>`;
  }

  function resultHtml() {
    const { results, excluded, overBudget, noMatch } = recommend(getItems(), a);
    const out = [excluded && `싫은 단점 때문에 ${excluded}개`, overBudget && `예산 초과 ${overBudget}개`].filter(Boolean).join(', ');
    const note = out ? `<p class="muted">${out}를 뺐어요</p>` : '';
    if (!results.length) return `<h3 class="q">딱 맞는 템이 없어요</h3><p class="muted">조건을 조금 풀어 보세요.</p>${note}`;
    return `<h3 class="q">이런 템이 잘 맞아요</h3>
      ${noMatch ? '<p class="muted">고른 장점이 적힌 템은 없어서, 다른 조건에 맞는 것을 보여 드려요.</p>' : ''}${note}
      <ol class="picks">${results.map((r, i) => `
        <li><button type="button" class="pick" data-id="${esc(r.item.id)}">
          <span class="pick-head">
            <span class="thumb">${r.item.photos?.[0] ? `<img src="${esc(thumb(r.item.photos[0], 300))}" alt="" />` : icon('box')}</span>
            <span class="body">
              <span class="meta"><b class="rank">${i + 1}위</b>${r.price !== null ? `${r.price.toLocaleString('ko-KR')}원` : '가격 미정'}${r.total ? ` · ${r.total}개 중 ${r.matched}개 일치` : ''}</span>
              <strong class="name">${esc(r.item.name)}</strong>
            </span>
          </span>
          ${r.pros.map((s) => `<span class="why good">${icon('check', 'ic sm')}<span>${esc(s)}</span></span>`).join('')}
          ${r.cons.map((s) => `<span class="why bad">${icon('minus', 'ic sm')}<span>${esc(s)}</span></span>`).join('')}
        </button></li>`).join('')}</ol>`;
  }

  function draw() {
    const list = steps();
    step = Math.min(step, list.length - 1);
    const name = list[step];
    const done = name === 'result';
    body.innerHTML = (done ? resultHtml() : `<p class="step">${step + 1} / ${list.length - 1}</p>${question(name)}`)
      + `<div class="survey-nav">
          ${step ? '<button type="button" class="btn" data-prev>이전</button>' : ''}
          ${done ? '<button type="button" class="btn primary" data-again>처음부터</button>'
            : `<button type="button" class="btn primary" data-next${a.category ? '' : ' disabled'}>${list[step + 1] === 'result' ? '추천 보기' : '다음'}</button>`}
        </div>`;
  }

  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if ('close' in b.dataset) { dlg.close(); return; }
    if ('id' in b.dataset) { openDetail(b.dataset.id); return; }
    const { k, val } = b.dataset;
    if (k === 'category') { a.category = val; a.sub = 'all'; a.want = []; a.avoid = []; }
    else if (k === 'sub') { a.sub = val; a.want = []; a.avoid = []; }
    else if (k === 'want' || k === 'avoid') a[k] = a[k].includes(val) ? a[k].filter((x) => x !== val) : [...a[k], val];
    else if (k === 'budget') a.budget = Number(val);
    else if (k === 'withBought') a.withBought = val === '1';
    else if ('next' in b.dataset) step++;
    else if ('prev' in b.dataset) step--;
    else if ('again' in b.dataset) reset();
    const top = k ? body.scrollTop : 0;
    draw();
    body.scrollTop = top;
  });
  // 상세에서 '구매함' 등을 바꾸고 돌아오면 결과를 새로 계산
  document.querySelector('#detail').addEventListener('close', () => { if (dlg.open) draw(); });

  return function open() {
    reset();
    draw();
    dlg.showModal();
    body.scrollTop = 0;
  };
}
