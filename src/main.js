import 'pretendard/dist/web/static/pretendard.css';
import './style.css';
import { db, CLOUDINARY_CLOUD, CLOUDINARY_PRESET } from './firebase.js';
import {
  collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot,
  query, orderBy, serverTimestamp, setDoc,
} from 'firebase/firestore';

const ICONS = {
  "check": "<path d=\"M20 6 9 17l-5-5\"/>",
  "minus": "<path d=\"M5 12h14\"/>",
  "plus": "<path d=\"M12 5v14M5 12h14\"/>",
  "up": "<path d=\"M7 10v12\"/><path d=\"M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z\"/>",
  "down": "<path d=\"M17 14V2\"/><path d=\"M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z\"/>",
  "plane": "<path d=\"M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z\"/>",
  "camera": "<path d=\"M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z\"/><circle cx=\"12\" cy=\"13\" r=\"3\"/>",
  "box": "<path d=\"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z\"/><path d=\"m3.3 7 8.7 5 8.7-5\"/><path d=\"M12 22V12\"/>",
  "sliders": "<path d=\"M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6\"/>",
  "x": "<path d=\"M18 6 6 18M6 6l12 12\"/>",
  "ext": "<path d=\"M15 3h6v6\"/><path d=\"M10 14 21 3\"/><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/>"
};
const icon = (name, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const DEFAULT_CATEGORIES = ['화장품', '식당', '패션', '생활용품', '전자기기', '기타'];
const REST = '식당';
const BEAUTY = '화장품';

// 화장품 세부 카테고리: 이름에 들어간 단어로 자동 분류 (위에 있는 것부터 먼저 검사)
const SUBCATS = [
  ['도구', /브러시|브러쉬|퍼프|기름종이|뷰러|스펀지|brush|puff/i],
  ['선케어', /선크림|선스틱|선쿠션|선세럼|선젤|선밀크|선로션|선블록|선케어|썬|자외선|spf|sun/i],
  ['클렌징', /클렌징|클렌저|폼클|리무버|필링|스크럽|cleans/i],
  ['립', /립|틴트|글로스|루즈|lip|tint/i],
  ['아이섀도우', /섀도|쉐도|새도|팔레트|shadow|palette/i],
  ['아이라이너', /라이너|펜슬|애교살|liner|pencil/i],
  ['마스카라', /마스카라|mascara/i],
  ['브로우', /브로우|눈썹|brow/i],
  ['블러셔', /블러셔|블러쉬|러쉬|치크|blush/i],
  ['하이라이터·쉐딩', /하이라이터|쉐딩|셰딩|컨투어|highlight/i],
  ['베이스', /쿠션|파운데이션|코렉터|픽서|파데|프라이머|컨실러|베이스|톤업|비비|팩트|파우더|cushion|foundation|primer|concealer/i],
  ['헤어', /샴푸|린스|트리트먼트|헤어|두피|shampoo|hair/i],
  ['바디', /바디|핸드|풋크림|데오|body|hand/i],
  ['향수', /향수|퍼퓸|오드|코롱|perfume|parfum/i],
  ['네일', /네일|매니큐어|nail/i],
  ['마스크팩', /마스크|팩(?!토리)|mask/i],
  ['세럼·앰플', /세럼|앰플|에센스|부스터|레티놀|오일|비타민|나이아신|서스펜션|serum|ampoule|essence|oil/i],
  ['토너·패드', /토너|패드|미스트|소프트너|각질|bha|aha|pha|toner|pad|mist/i],
  ['크림·로션', /크림|로션|에멀전|에멀젼|젤|밤|cream|lotion/i],
];
const SUB_NAMES = [...SUBCATS.map(([n]) => n), '기타'];
const guessSub = (name) => (SUBCATS.find(([, re]) => re.test(String(name || ''))) || ['기타'])[0];
const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
// 추천·애매·비추 표시 정보
const VERDICT = {
  rec: { cls: 'rec', icon: 'up', label: '추천' },
  mid: { cls: 'mid', icon: 'minus', label: '애매' },
  not: { cls: 'not', icon: 'down', label: '비추' },
};
const vInfo = (it) => VERDICT[it.verdict] || VERDICT.rec;
const mapUrl = (addr) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`;
const itemsCol = collection(db, 'items');
const catDoc = doc(db, 'meta', 'categories');

const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 동작 */ } },
};

const state = {
  items: [],
  savedCategories: null, // Firestore에 저장된 목록 (없으면 기본값 사용)
  verdict: 'all',
  category: 'all',
  sub: 'all',
  own: 'all', // all | bought | notyet
  search: '',
  sort: 'new',
  editingId: null,
  formVerdict: 'rec',
  formPhotos: [], // [{url}] 또는 [{uploading:true, id}]
  china: location.hash === '#china', // 중국 위시리스트는 따로 된 페이지 (#china)
};

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = (n) => (typeof n === 'number' && !Number.isNaN(n) ? n.toLocaleString('ko-KR') + '원' : '');
const lines = (t) => String(t || '').split('\n').map((s) => s.trim()).filter(Boolean);
const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');

// 장단점의 글머리 기호(•, ●, ▪ 등)는 무조건 지움. 줄 중간의 •는 항목을 나누는 표시로 봄
const BULLET_CHARS = '•‧∙◦▪▫●○■□⁃';
const BULLET_G = new RegExp(`[${BULLET_CHARS}]`, 'g');
const HAS_BULLET = new RegExp(`[${BULLET_CHARS}]`);
const cleanItem = (s) => String(s ?? '')
  .replace(BULLET_G, ' ')
  .replace(/^\s*(?:[-*·–—]\s*|\d+[.)]\s+)/, '')
  .replace(/\s{2,}/g, ' ')
  .trim();
const listLines = (t) => String(t ?? '').split(new RegExp(`\\n|[${BULLET_CHARS}]`)).map(cleanItem).filter(Boolean);
const asArray = (v) => (Array.isArray(v) ? v : typeof v === 'string' && v ? v.split('\n') : []);

// 가격 글에서 금액 하나만 읽음: "약 16,800원 (정가 20,000원)" → 16800, "1만 5천원" → 15000, "1만6800원" → 16800
const MAX_PRICE = 999_999_999_999;
function parsePrice(str) {
  const s = String(str ?? '');
  const man = s.match(/(\d+(?:\.\d+)?)\s*만(?:\s*(\d[\d,]*)(?!\s*천))?/);
  const cheon = s.match(/(\d+)\s*천/);
  let v;
  if (man || cheon) {
    v = (man ? parseFloat(man[1]) * 10000 : 0) + (cheon ? Number(cheon[1]) * 1000 : 0);
    if (man?.[2] && !cheon) v += Number(man[2].replace(/,/g, ''));
    v = Math.round(v);
  } else {
    const n = s.match(/\d[\d,]*/);
    if (!n) return null;
    v = Number(n[0].replace(/,/g, ''));
  }
  return Number.isFinite(v) && v > 0 && v <= MAX_PRICE ? v : null;
}

// Firestore 문서가 예상과 다른 모양이어도(옛 데이터, 직접 고친 데이터) 화면이 깨지지 않게 정리
function normalizeItem(id, raw = {}) {
  const shops = (Array.isArray(raw.shops) ? raw.shops : [])
    .filter((s) => s && typeof s === 'object')
    .map((s) => ({
      name: String(s.name ?? '').trim(),
      price: typeof s.price === 'number' && Number.isFinite(s.price) ? s.price : parsePrice(s.price),
      url: String(s.url ?? '').trim(),
    }));
  return {
    ...raw,
    id,
    name: String(raw.name ?? '').trim() || '(이름 없음)',
    verdict: VERDICT[raw.verdict] ? raw.verdict : 'rec',
    category: String(raw.category ?? ''),
    // 예전에 저장한 화장품도 이름으로 세부 카테고리를 자동으로 붙여서 보여줌
    subAuto: !SUB_NAMES.includes(raw.sub),
    sub: String(raw.category ?? '') === BEAUTY ? (SUB_NAMES.includes(raw.sub) ? raw.sub : guessSub(raw.name)) : '',
    pros: listLines(asArray(raw.pros).map(String).join('\n')),
    cons: listLines(asArray(raw.cons).map(String).join('\n')),
    shops,
    photos: asArray(raw.photos).map(String).filter((u) => safeUrl(u)),
    hours: asArray(raw.hours).map(String).filter(Boolean),
    menus: asArray(raw.menus).map(String).filter(Boolean),
    china: !!raw.china,
    bought: !!raw.bought,
  };
}

function thumb(url, size = 500) {
  url = String(url || '');
  // Cloudinary 이미지면 자동 포맷/화질 + 정사각형 썸네일로 변환
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    return url.replace('/upload/', `/upload/f_auto,q_auto,c_fill,w_${size},h_${size}/`);
  }
  return url;
}

function categories() {
  const base = state.savedCategories ?? DEFAULT_CATEGORIES;
  const used = state.items.map((i) => i.category).filter(Boolean);
  return [...new Set([...base, ...used])];
}

// 처음 적은 파는 곳의 가격 (최저가는 눌러야만 보여 줌)
function firstPrice(item) {
  const s = (item.shops || []).find((x) => typeof x.price === 'number');
  return s ? s.price : null;
}

function minPrice(item) {
  const prices = (item.shops || []).map((s) => s.price).filter((p) => typeof p === 'number');
  return prices.length ? Math.min(...prices) : null;
}

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  // 열린 창(dialog)이 있으면 그 안에 띄워야 위에 보임
  const openDlg = [...document.querySelectorAll('dialog[open]')].pop();
  (openDlg || document.body).append(el);
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3000);
}

function firestoreError(err) {
  console.error(err);
  if (err?.code === 'permission-denied') {
    toast('Firestore 권한이 없어요. 보안 규칙을 확인해 주세요 (README 참고).');
  } else if (err?.code === 'unavailable') {
    toast('인터넷 연결을 확인해 주세요.');
  } else {
    toast('오류가 났어요: ' + (err?.message || err));
  }
}

/* ---------- 실시간 데이터 ---------- */

onSnapshot(query(itemsCol, orderBy('createdAt', 'desc')), (snap) => {
  state.items = snap.docs.map((d) => normalizeItem(d.id, d.data({ serverTimestamps: 'estimate' })));
  render();
  // 상세 화면이 열려 있으면 최신 내용으로 갱신
  const open = $('#detail');
  if (open.open && open.dataset.id) {
    const it = state.items.find((i) => i.id === open.dataset.id);
    if (it) renderDetail(it); else open.close();
  }
}, firestoreError);

onSnapshot(catDoc, (snap) => {
  state.savedCategories = snap.exists() ? (snap.data().list || []) : null;
  render();
}, firestoreError);

function saveCategories(list) {
  return setDoc(catDoc, { list }).catch(firestoreError);
}

/* ---------- 목록 화면 ---------- */

const wishHay = (it) => [it.name, it.nameZh, it.nameEn, it.category, it.sub, it.memo, ...(it.shops || []).map((s) => s.name)].join(' ').toLowerCase();

function filtered() {
  const q = state.search.trim().toLowerCase();
  let list = state.items.filter((it) => {
    if (!!it.china !== state.china) return false;
    if (state.china) return !q || wishHay(it).includes(q); // 위시리스트는 검색만
    if (state.verdict !== 'all' && it.verdict !== state.verdict) return false;
    if (state.category !== 'all' && it.category !== state.category) return false;
    if (state.own === 'bought' && !it.bought) return false;
    if (state.own === 'notyet' && it.bought) return false;
    if (state.category === BEAUTY && state.sub !== 'all' && it.sub !== state.sub) return false;
    if (!q) return true;
    const hay = [it.name, it.nameEn, it.nameZh, it.address, it.category, it.sub, it.memo, it.sourceBy, ...(it.pros || []), ...(it.cons || []), ...(it.menus || []),
      ...(it.shops || []).map((s) => s.name)].join(' ').toLowerCase();
    return hay.includes(q);
  });
  const byPrice = (dir) => (a, b) => {
    const pa = minPrice(a), pb = minPrice(b);
    if (pa === null && pb === null) return 0;
    if (pa === null) return 1; // 가격 없는 건 맨 뒤로
    if (pb === null) return -1;
    return dir * (pa - pb);
  };
  if (state.sort === 'priceAsc') list = [...list].sort(byPrice(1));
  if (state.sort === 'priceDesc') list = [...list].sort(byPrice(-1));
  if (state.sort === 'name') list = [...list].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ko'));
  return list;
}

function render() {
  // 카테고리 칩
  const cats = categories();
  if (state.category !== 'all' && !cats.includes(state.category)) state.category = 'all';
  const scoped = state.items.filter((i) => !!i.china === state.china);
  const countIn = (c) => scoped.filter((i) => i.category === c && (state.verdict === 'all' || i.verdict === state.verdict)).length;
  $('#catChips').innerHTML =
    `<button data-c="all" class="${state.category === 'all' ? 'on' : ''}">전체</button>` +
    cats.map((c) => `<button data-c="${esc(c)}" class="${state.category === c ? 'on' : ''}">${esc(c)}<small>${countIn(c)}</small></button>`).join('') +
    `<button data-c="__manage" class="manage" aria-label="카테고리 관리">${icon('sliders')}</button>`;

  // 화장품을 고르면 세부 카테고리 칩을 한 줄 더 보여줌 (있는 것만)
  const subBox = $('#subChips');
  if (state.category === BEAUTY) {
    const inCat = scoped.filter((i) => i.category === BEAUTY && (state.verdict === 'all' || i.verdict === state.verdict));
    const subs = SUB_NAMES.filter((n) => inCat.some((i) => i.sub === n));
    if (state.sub !== 'all' && !subs.includes(state.sub)) state.sub = 'all';
    subBox.innerHTML = `<button data-s="all" class="${state.sub === 'all' ? 'on' : ''}">전체</button>` +
      subs.map((n) => `<button data-s="${esc(n)}" class="${state.sub === n ? 'on' : ''}">${esc(n)}<small>${inCat.filter((i) => i.sub === n).length}</small></button>`).join('');
    subBox.hidden = subs.length === 0;
  } else {
    state.sub = 'all';
    subBox.hidden = true;
  }

  const list = filtered();
  $('#empty').hidden = scoped.length > 0;
  $('#emptyTitle').textContent = state.china ? '중국에서 살 템을 담아 보세요' : '아직 저장한 템이 없어요';
  $('#emptySub').textContent = state.china ? '여행 가서 꼭 사 올 템을 모아 두는 리스트예요.' : '릴스에서 본 추천템이나 비추템을 등록해 보세요.';
  if (state.china) { renderWish(scoped, list); return; }
  $('#count').textContent = scoped.length ? `${list.length}개` : '';
  $('#sub').textContent = `저장한 템 ${scoped.length}개`;
  $('#grid').innerHTML = list.length || !scoped.length ? list.map(card).join('')
    : '<p class="nores">조건에 맞는 템이 없어요.</p>';
}

/* ---------- 중국 쇼핑 위시리스트 ---------- */

function renderWish(all, list) {
  const done = all.filter((i) => i.bought).length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;
  $('#sub').textContent = all.length ? `${all.length}개 중 ${done}개 샀어요` : '여행 쇼핑 리스트';
  $('#count').textContent = '';
  if (!all.length) { $('#grid').innerHTML = ''; return; }
  const todo = list.filter((i) => !i.bought);
  const got = list.filter((i) => i.bought);
  const total = todo.reduce((sum, i) => sum + (firstPrice(i) || 0), 0);
  const row = (it) => {
    const price = firstPrice(it);
    const where = (it.shops || []).map((x) => x.name).filter(Boolean)[0];
    const meta = [it.nameZh, it.sub || it.category, where].filter(Boolean).map(esc).join(' · ');
    const photo = it.photos?.[0];
    return `<li class="wish-row ${it.bought ? 'done' : ''}">
      <button type="button" class="tick" data-tick="${esc(it.id)}" aria-pressed="${it.bought}" aria-label="${it.bought ? '안 산 걸로 되돌리기' : '샀어요'}">${icon('check')}</button>
      ${photo
        ? `<button type="button" class="wish-ph" data-open="${esc(it.id)}"><img src="${esc(thumb(photo, 160))}" alt="" loading="lazy" /></button>`
        : `<button type="button" class="wish-ph empty ${state.wishUp === it.id ? 'busy' : ''}" data-addphoto="${esc(it.id)}" aria-label="사진 넣기">${icon('camera')}</button>`}
      <button type="button" class="wish-main" data-open="${esc(it.id)}">
        <span><strong>${esc(it.name)}</strong>${meta ? `<small>${meta}</small>` : ''}</span>
      </button>
      ${price !== null ? `<b class="wish-pr">${price.toLocaleString('ko-KR')}<small>원</small></b>` : ''}
    </li>`;
  };
  $('#grid').innerHTML = `
    <section class="trip">
      <p class="trip-label">${icon('plane', 'ic sm')}CHINA SHOPPING LIST</p>
      <p class="trip-num"><b>${done}</b> / ${all.length}</p>
      <div class="trip-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
      <p class="trip-foot">${todo.length ? `남은 ${todo.length}개${total ? ` · 예상 ${total.toLocaleString('ko-KR')}원` : ''}` : '다 샀어요!'}</p>
    </section>
    ${list.length ? '' : '<p class="nores">검색 결과가 없어요.</p>'}
    ${todo.length ? `<h3 class="wish-h">살 것 <small>${todo.length}</small></h3><ul class="wish">${todo.map(row).join('')}</ul>` : ''}
    ${got.length ? `<h3 class="wish-h">산 것 <small>${got.length}</small></h3><ul class="wish">${got.map(row).join('')}</ul>` : ''}`;
}

// 구매함 켜고 끄기 (화면은 먼저 바뀌고, 저장에 실패하면 되돌림)
function toggleBought(it) {
  const next = !it.bought;
  const redraw = () => { render(); if ($('#detail').open && $('#detail').dataset.id === it.id) renderDetail(it); };
  it.bought = next; redraw();
  updateDoc(doc(db, 'items', it.id), { bought: next, updatedAt: serverTimestamp() })
    .catch((err) => { it.bought = !next; redraw(); firestoreError(err); });
}

function card(it) {
  const photo = it.photos?.[0];
  const price = firstPrice(it);
  const shopN = (it.shops || []).length;
  const vi = vInfo(it);
  const point = it.verdict === 'not' ? it.cons?.[0] : it.pros?.[0];
  return `
    <button class="card ${vi.cls}${it.bought ? ' bought' : ''}" data-id="${esc(it.id)}">
      <span class="thumb">${photo ? `<img src="${esc(thumb(photo, 300))}" alt="" loading="lazy" />` : icon('box')}</span>
      <span class="body">
        <span class="meta"><b class="v">${vi.label}</b>${esc(it.category || '')}${it.sub ? ` · ${esc(it.sub)}` : ''}${it.china ? '<em class="cn-tag">중국구매</em>' : ''}${it.bought ? '<em class="bought-tag">구매함</em>' : ''}</span>
        <strong class="name">${esc(it.name)}</strong>
        ${point ? `<span class="point">${icon(it.verdict === 'not' ? 'minus' : 'check', 'ic sm')}<span>${esc(point)}</span></span>` : ''}
      </span>
      <span class="pr">${price !== null
        ? `<b>${price.toLocaleString('ko-KR')}<small>원</small></b>${shopN > 1 ? `<i>${shopN}곳</i>` : ''}`
        : '<i>가격 미정</i>'}</span>
    </button>`;
}

/* ---------- 상세 화면 ---------- */

function renderDetail(it) {
  const dlg = $('#detail');
  dlg.dataset.id = it.id;
  const vi = vInfo(it);
  const showLow = state.lowOpen === it.id;
  const all = it.shops || [];
  const shops = showLow ? all.slice().sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity)) : all;
  const low = minPrice(it);
  const head = showLow ? low : firstPrice(it);
  const priced = all.filter((x) => typeof x.price === 'number');
  const lowShop = priced.find((x) => x.price === low);
  const gap = priced.length > 1 ? Math.max(...priced.map((x) => x.price)) - low : 0;
  const src = safeUrl(it.sourceUrl);
  const list = (arr, ic) => arr?.length
    ? `<ul>${arr.map((p) => `<li>${icon(ic, 'ic sm')}<span>${esc(p)}</span></li>`).join('')}</ul>`
    : '<p class="muted">적은 내용이 없어요</p>';
  dlg.innerHTML = `
    <div class="sheet-head">
      <button type="button" class="link" data-close>닫기</button>
      <h2></h2>
      <button type="button" class="link strong" data-edit>수정</button>
    </div>
    <div class="sheet-body detail ${vi.cls}">
      ${it.photos?.length ? `<div class="gallery">${it.photos.map((p) => `<a href="${esc(p)}" target="_blank" rel="noopener"><img src="${esc(thumb(p, 900))}" alt="" /></a>`).join('')}</div>` : ''}
      <p class="d-meta"><b class="v">${icon(vi.icon, 'ic sm')}${vi.label}템</b>${esc(it.category || '')}${it.sub ? ` · ${esc(it.sub)}` : ''}${it.china ? '<em class="cn-tag">중국구매</em>' : ''}${it.bought ? '<em class="bought-tag">구매함</em>' : ''}</p>
      <h3 class="d-name">${esc(it.name)}</h3>
      ${head !== null ? `<p class="d-price"><b>${head.toLocaleString('ko-KR')}</b>원${showLow && priced.length > 1 ? '<i>최저가</i>' : ''}</p>` : ''}

      <div class="pc">
        <section class="pros"><h4>장점</h4>${list(it.pros, 'check')}</section>
        <section class="cons"><h4>단점</h4>${list(it.cons, 'minus')}</section>
      </div>

      ${it.category === REST && (it.nameEn || it.nameZh || it.address || it.hours?.length || it.priceRange || it.menus?.length) ? `
      <section class="blk rest-blk"><h4>식당 정보</h4>
        ${it.nameEn || it.nameZh ? `<p class="rn">${esc([it.nameEn, it.nameZh].filter(Boolean).join(' · '))}</p>` : ''}
        <dl class="facts">
          ${it.priceRange ? `<div><dt>가격대</dt><dd>${esc(it.priceRange)}</dd></div>` : ''}
          ${it.address ? `<div><dt>위치</dt><dd><a href="${esc(mapUrl(it.address))}" target="_blank" rel="noopener">${esc(it.address)}${icon('ext', 'ic sm')}</a></dd></div>` : ''}
          ${it.hours?.length ? `<div><dt>영업시간</dt><dd>${it.hours.map((h) => esc(h)).join('<br>')}</dd></div>` : ''}
        </dl>
        ${it.menus?.length ? `<h5 class="sub">대표메뉴</h5><ul class="menus">${it.menus.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      </section>` : ''}
      ${shops.length ? `<section class="blk"><h4>파는 곳</h4>
        ${priced.length > 1 ? (showLow
          ? `<p class="low-box">${icon('check', 'ic sm')}<span><b>${esc(lowShop.name || '파는 곳')}</b>이(가) 제일 싸요${gap ? ` · 최대 ${gap.toLocaleString('ko-KR')}원 차이` : ''}</span><button type="button" class="link" data-low>접기</button></p>`
          : '<button type="button" class="low-btn" data-low>최저가 보기</button>') : ''}
        <ul class="ledger">${shops.map((s) => {
        const u = safeUrl(s.url);
        const nm = esc(s.name || '파는 곳');
        const isLow = showLow && s.price !== null && s.price === low && priced.length > 1;
        return `<li class="${isLow ? 'lowest' : ''}">
          ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${nm}${icon('ext', 'ic sm')}</a>` : `<span class="shop-nm">${nm}</span>`}
          <span class="dots" aria-hidden="true"></span>
          <b>${s.price !== null ? s.price.toLocaleString('ko-KR') + '원' : '-'}</b></li>`;
      }).join('')}</ul></section>` : ''}

      ${it.sourceBy || src ? `<section class="blk"><h4>출처</h4><p>${esc(it.sourceBy || '')}${src ? ` <a href="${esc(src)}" target="_blank" rel="noopener">원본 보기${icon('ext', 'ic sm')}</a>` : ''}</p></section>` : ''}
      ${it.memo ? `<section class="blk"><h4>메모</h4><p class="memo">${esc(it.memo)}</p></section>` : ''}

      <button type="button" class="bought-btn ${it.bought ? 'on' : ''}" data-bought aria-pressed="${it.bought}">${icon('check', 'ic sm')}${it.bought ? '구매함' : '구매했으면 눌러주세요'}</button>
      <button type="button" class="del" data-delete>이 템 삭제</button>
    </div>`;
}

function openDetail(id) {
  const it = state.items.find((i) => i.id === id);
  if (!it) return;
  state.lowOpen = null; // 최저가는 열 때마다 접힌 상태로 시작
  renderDetail(it);
  $('#detail').showModal();
  $('#detail').scrollTop = 0;
}

$('#detail').addEventListener('click', async (e) => {
  const dlg = $('#detail');
  const it = state.items.find((i) => i.id === dlg.dataset.id);
  if (e.target.closest('[data-close]') || e.target === dlg) dlg.close();
  else if (e.target.closest('[data-edit]') && it) { dlg.close(); openForm(it); }
  else if (e.target.closest('[data-low]') && it) {
    state.lowOpen = state.lowOpen === it.id ? null : it.id;
    renderDetail(it);
  }
  else if (e.target.closest('[data-bought]') && it) toggleBought(it);
  else if (e.target.closest('[data-delete]') && it) {
    if (!confirm(`'${it.name}'을(를) 삭제할까요?`)) return;
    try {
      await deleteDoc(doc(db, 'items', it.id));
      dlg.close();
      toast('삭제했어요.');
    } catch (err) { firestoreError(err); }
  }
});

/* ---------- 등록/수정 폼 ---------- */

const form = $('#itemForm');
$('#catSelect').addEventListener('change', () => syncCategoryUI());

// 같은 이름의 템이 이미 있으면 새로 만들지 않고 기존 템을 불러와 이어서 수정
function findDup(name) {
  const key = norm(name);
  if (!key) return null;
  return state.items.find((i) => i.id !== state.editingId && norm(i.name) === key) || null;
}
function checkDup() {
  const d = state.editingId ? null : findDup(form.itemName.value);
  state.dupId = d?.id ?? null;
  $('#dupBox').hidden = !d;
  if (d) $('#dupText').textContent = `같은 이름의 ${VERDICT[d.verdict]?.label || ''}템 "${d.name}"이(가) 이미 있어요.`;
}
form.itemName.addEventListener('input', checkDup);
// 지금 등록 화면에 입력·붙여넣은 내용을 읽어 둠
function collectForm() {
  return {
    pros: listLines(form.pros.value),
    cons: listLines(form.cons.value),
    memo: form.memo.value.trim(),
    sourceBy: form.sourceBy.value.trim(),
    sourceUrl: form.sourceUrl.value.trim(),
    photos: state.formPhotos.filter((p) => p.url).map((p) => p.url),
    shops: [...document.querySelectorAll('#shops .shop-row')].map((r) => {
      return { name: r.querySelector('.s-name').value.trim(), price: parsePrice(r.querySelector('.s-price').value), url: r.querySelector('.s-url').value.trim() };
    }).filter((s) => s.name || s.price !== null || s.url),
  };
}

// 같은 이름의 기존 템을 불러오면서, 그전에 입력·붙여넣은 내용을 기존 템에 이어서 합침
$('#dupLoad').addEventListener('click', () => {
  const d = state.items.find((i) => i.id === state.dupId);
  if (!d) return;
  const pending = collectForm();
  openForm(d);
  const cur = collectForm();
  const uniq = (arr) => [...new Set(arr.filter(Boolean))];

  form.pros.value = uniq([...cur.pros, ...pending.pros]).join('\n');
  form.cons.value = uniq([...cur.cons, ...pending.cons]).join('\n');
  autoVerdict();
  form.memo.value = uniq([cur.memo, pending.memo]).join('\n');
  form.sourceBy.value = cur.sourceBy || pending.sourceBy;
  form.sourceUrl.value = cur.sourceUrl || pending.sourceUrl;

  // 판매처: 같은 이름은 기존 것 유지, 새 곳만 추가
  const names = new Set(cur.shops.map((s) => norm(s.name)));
  const merged = [...cur.shops, ...pending.shops.filter((s) => !names.has(norm(s.name)))];
  $('#shops').innerHTML = '';
  (merged.length ? merged : [{}]).forEach((s) => $('#shops').append(shopRow(s)));

  // 사진: 중복 없이 추가
  const have = new Set(state.formPhotos.map((p) => p.url));
  state.formPhotos = [...state.formPhotos, ...pending.photos.filter((u) => !have.has(u)).map((url) => ({ url }))];
  renderFormPhotos();

  toast('기존 템을 불러와 방금 붙여넣은 내용을 합쳤어요.');
});

function fillCategorySelect(selected) {
  const cats = categories();
  if (selected && !cats.includes(selected)) cats.push(selected);
  $('#catSelect').innerHTML = cats.map((c) => `<option ${c === selected ? 'selected' : ''}>${esc(c)}</option>`).join('');
  syncCategoryUI();
}

function setFormVerdict(v) {
  state.formVerdict = v;
  document.querySelectorAll('#verdictSeg button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
}

// 장점만 → 추천, 단점만 → 비추, 둘 다 → 애매 (둘 다 비면 그대로)
function autoVerdict() {
  const p = listLines(form.pros.value).length > 0;
  const c = listLines(form.cons.value).length > 0;
  const v = p && c ? 'mid' : p ? 'rec' : c ? 'not' : null;
  if (v) setFormVerdict(v);
}

// 카테고리에 따라 입력칸 보이기/숨기기
function syncCategoryUI() {
  const c = $('#catSelect').value;
  $('#restFields').hidden = c !== REST;
  $('#quickShops').hidden = c !== BEAUTY;
  $('#subField').hidden = c !== BEAUTY;
  autoSub();
}

// 세부 카테고리: 직접 고르기 전까지는 이름을 보고 자동으로 맞춰 줌
function autoSub() {
  if (state.subManual) return;
  $('#subSelect').value = guessSub(form.itemName.value);
}
$('#subSelect').addEventListener('change', () => { state.subManual = true; });
form.itemName.addEventListener('input', autoSub);

// 화장품일 때 올리브영·다이소를 누르면 파는 곳에 바로 추가
$('#quickShops').addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (!b) return;
  const name = b.dataset.shop;
  const names = [...document.querySelectorAll('#shops .s-name')].map((i) => i.value.trim());
  if (names.includes(name)) { toast("이미 추가되어 있는 곳이에요."); return; }
  const empty = [...document.querySelectorAll('#shops .s-name')].find((i) => !i.value.trim());
  if (empty) { empty.value = name; empty.closest('.shop-row').querySelector('.s-price').focus(); }
  else { const row = shopRow({ name }); $('#shops').append(row); row.querySelector('.s-price').focus(); }
});

// 원클릭 붙여넣기: 클립보드의 "이름: / 판매처: / 가격: / 카테고리:" 양식을 읽어 등록 화면을 채움
function parseClip(text) {
  const KEYS = { 이름: 'name', 제품명: 'name', 상품명: 'name', 제품: 'name', 판매처: 'shop', 구매처: 'shop', 파는곳: 'shop', 가격: 'price', 카테고리: 'category', 세부카테고리: 'sub', 세부: 'sub', 장점: 'pros', 단점: 'cons' };
  const LIST = { pros: true, cons: true };
  // 한 줄에 여러 개면 쉼표·슬래시 등으로 나눔. 줄머리 기호(-, •, ·)는 제거
  const items = (v) => listLines(String(v).split(/,(?!\d{3}(?!\d))|[，、;]|\s\/\s/).join('\n'));
  // "판매처: 올리브영 가격: 16,800원 카테고리: 화장품"처럼 한 줄에 여러 항목이 있어도 나눔
  const keyRe = new RegExp(`(?:^|\\s)(${Object.keys(KEYS).sort((a, b) => b.length - a.length).join('|')})\\s*[:：]`, 'g');
  const out = {};
  let cur = null;
  for (const raw of String(text).split(new RegExp(`\\r?\\n|[${BULLET_CHARS}]`))) {
    // 마크다운 기호(**, #, `), 줄머리 기호(-, •, 1.), "[복사]" 같은 글자는 지우고 읽음
    const line = raw
      .replace(/\[복사\]|\[Copy\]/gi, '')
      .replace(/[*_`#>]/g, '')
      .replace(/^\s*(?:[-•·]|\d+[.)])\s+/, '')
      .replace(/[\u200b\u00a0\ufeff]/g, ' ')
      .trim();
    if (!line) continue;

    const hits = [];
    keyRe.lastIndex = 0;
    let mm;
    while ((mm = keyRe.exec(line))) {
      hits.push({ key: mm[1], tokenStart: mm.index + (mm[0].length - mm[0].trimStart().length), valueStart: mm.index + mm[0].length });
    }

    if (hits.length === 0) {
      // 모르는 항목(예: "용량: 70매")은 장점/단점에 넣지 않음
      if (/^[^:：]{1,10}\s*[:：]/.test(line)) { cur = null; continue; }
      // 장점/단점 아래에 이어 쓴 줄도 항목으로 추가
      if (cur && LIST[cur]) out[cur] = (out[cur] || []).concat(items(line));
      continue;
    }

    // 첫 항목 앞의 글은 앞 항목의 이어진 내용
    const before = line.slice(0, hits[0].tokenStart).trim();
    if (before && cur && LIST[cur]) out[cur] = (out[cur] || []).concat(items(before));

    hits.forEach((h, i) => {
      const stop = i + 1 < hits.length ? hits[i + 1].tokenStart : line.length;
      const v = line.slice(h.valueStart, stop).trim();
      const key = KEYS[h.key];
      cur = key;
      if (LIST[key]) { out[key] = out[key] || []; if (v) out[key].push(...items(v)); }
      else if (v) out[key] = v;
    });
  }
  return out;
}

async function pasteNew() {
  let text = '';
  try {
    text = await navigator.clipboard.readText();
  } catch {
    text = prompt('복사한 양식을 붙여넣으세요') || '';
  }
  if (!text.trim()) { toast('클립보드가 비어 있어요. 양식을 먼저 복사하세요.'); return; }
  const d = parseClip(text);
  if (!d.name) { toast('이름 줄을 찾지 못했어요. 양식을 확인하세요.'); return; }

  // 등록 화면 안에서 기본 정보만 채움 (장단점·메모 등 이미 쓴 내용은 그대로 둠)
  form.itemName.value = d.name;
  if (d.category) fillCategorySelect(d.category);
  const price = parsePrice(d.price);
  const first = document.querySelector('#shops .shop-row');
  if (first && !first.querySelector('.s-name').value.trim() && !first.querySelector('.s-price').value.trim()) {
    first.querySelector('.s-name').value = d.shop || '';
    first.querySelector('.s-price').value = price !== null ? price.toLocaleString('ko-KR') : '';
  } else {
    $('#shops').append(shopRow({ name: d.shop || '', price }));
  }
  if (d.pros) form.pros.value = d.pros.join('\n');
  if (d.cons) form.cons.value = d.cons.join('\n');
  if (d.sub && SUB_NAMES.includes(d.sub.trim())) { $('#subSelect').value = d.sub.trim(); state.subManual = true; } else autoSub();
  autoVerdict();
  checkDup();
  toast('채웠어요. 내용을 확인하고 저장하세요.');
}
$('#pasteNew').addEventListener('click', pasteNew);

function shopRow(s = {}) {
  const row = document.createElement('div');
  row.className = 'shop-row';
  row.innerHTML = `
    <input class="s-name" placeholder="파는 곳 (예: 올리브영)" value="${esc(s.name || '')}" />
    <input class="s-price" inputmode="numeric" placeholder="가격" value="${typeof s.price === 'number' ? s.price.toLocaleString('ko-KR') : ''}" />
    <input class="s-url" type="url" placeholder="구매 링크 (선택)" value="${esc(s.url || '')}" />
    <button type="button" class="x" aria-label="삭제">${icon('x', 'ic sm')}</button>`;
  return row;
}

$('#shops').addEventListener('click', (e) => {
  if (e.target.closest('.x')) e.target.closest('.shop-row').remove();
});
$('#shops').addEventListener('input', (e) => {
  // 가격 입력 시 숫자만 남기고 천 단위 쉼표
  if (!e.target.classList.contains('s-price')) return;
  const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 12);
  e.target.value = digits ? Number(digits).toLocaleString('ko-KR') : '';
});
$('#addShop').addEventListener('click', () => {
  const row = shopRow();
  $('#shops').append(row);
  row.querySelector('.s-name').focus();
});

function renderFormPhotos() {
  $('#formPhotos').innerHTML = state.formPhotos.map((p, i) => p.uploading
    ? `<div class="ph-item loading"><span class="spin"></span></div>`
    : `<div class="ph-item"><img src="${esc(thumb(p.url, 200))}" alt="" />
        <button type="button" class="x" data-i="${i}" aria-label="사진 삭제">${icon('x', 'ic sm')}</button>
        ${i === 0 ? '<span class="main-tag">대표</span>' : `<button type="button" class="mk-main" data-i="${i}">대표로</button>`}
       </div>`).join('');
}

$('#formPhotos').addEventListener('click', (e) => {
  const x = e.target.closest('.x');
  const mk = e.target.closest('.mk-main');
  if (x) state.formPhotos.splice(Number(x.dataset.i), 1);
  if (mk) { const [p] = state.formPhotos.splice(Number(mk.dataset.i), 1); state.formPhotos.unshift(p); }
  renderFormPhotos();
});

// 큰 사진은 업로드 전에 줄여서 빠르게 올림 (실패하면 원본 업로드)
async function shrink(file, max = 1600) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 2_000_000) return file;
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
    return blob || file;
  } catch {
    return file;
  }
}

async function uploadImage(file) {
  const fd = new FormData();
  fd.append('file', await shrink(file));
  fd.append('upload_preset', CLOUDINARY_PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, { method: 'POST', body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `업로드 실패 (${res.status})`);
  return data.secure_url;
}

// 위시리스트에서 사진 빈칸을 누르면 바로 사진을 골라 넣음
$('#wishPhoto').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  const it = state.items.find((i) => i.id === state.wishTarget);
  if (!file || !it) return;
  state.wishUp = it.id; render();
  try {
    const url = await uploadImage(file);
    await updateDoc(doc(db, 'items', it.id), { photos: [...(it.photos || []), url], updatedAt: serverTimestamp() });
    toast('사진을 넣었어요.');
  } catch (err) {
    toast('사진을 못 올렸어요. 다시 해 주세요.');
    console.warn(err);
  } finally {
    state.wishUp = null; render();
  }
});

$('#photoInput').addEventListener('change', async (e) => {
  const files = [...e.target.files];
  e.target.value = '';
  await Promise.all(files.map(async (f) => {
    const slot = { uploading: true };
    state.formPhotos.push(slot);
    renderFormPhotos();
    try {
      slot.url = await uploadImage(f);
      slot.uploading = false;
    } catch (err) {
      console.error(err);
      toast('사진 업로드 실패: ' + err.message);
      const idx = state.formPhotos.indexOf(slot);
      if (idx >= 0) state.formPhotos.splice(idx, 1);
    }
    renderFormPhotos();
  }));
});

function openForm(it = null) {
  state.editingId = it?.id ?? null;
  form.reset();
  $('#formTitle').textContent = it ? '템 수정' : '템 등록';
  setFormVerdict(it ? it.verdict : (VERDICT[state.verdict] ? state.verdict : 'rec'));
  state.dupId = null;
  $('#dupBox').hidden = true;
  fillCategorySelect(it?.category ?? (state.category !== 'all' ? state.category : categories()[0]));
  form.itemName.value = it?.name ?? '';
  state.subManual = !!it?.sub && !it.subAuto;
  if (state.subManual) $('#subSelect').value = it.sub; else autoSub();
  form.pros.value = (it?.pros || []).join('\n');
  form.cons.value = (it?.cons || []).join('\n');
  form.sourceBy.value = it?.sourceBy ?? '';
  form.sourceUrl.value = it?.sourceUrl ?? '';
  form.memo.value = it?.memo ?? '';
  form.nameEn.value = it?.nameEn ?? '';
  form.nameZh.value = it?.nameZh ?? '';
  form.address.value = it?.address ?? '';
  form.hours.value = (it?.hours || []).join('\n');
  form.priceRange.value = it?.priceRange ?? '';
  form.menus.value = (it?.menus || []).join('\n');
  state.formPhotos = (it?.photos || []).map((url) => ({ url }));
  $('#cnNote').hidden = it ? !it.china : !state.china;
  renderFormPhotos();
  $('#shops').innerHTML = '';
  (it?.shops?.length ? it.shops : [{}]).forEach((s) => $('#shops').append(shopRow(s)));
  $('#formDlg').showModal();
  $('#formDlg .sheet-body').scrollTop = 0;
}

['pros', 'cons'].forEach((n) => {
  const el = form[n];
  el.addEventListener('input', () => {
    autoVerdict();
    if (!HAS_BULLET.test(el.value)) return;
    const pos = el.selectionStart ?? el.value.length;
    const removed = (el.value.slice(0, pos).match(BULLET_G) || []).length;
    el.value = el.value.replace(BULLET_G, '');
    el.setSelectionRange(pos - removed, pos - removed);
  });
  el.addEventListener('blur', () => { el.value = listLines(el.value).join('\n'); });
});

$('#verdictSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) setFormVerdict(b.dataset.v);
});

let saving = false;
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (saving) return;
  const name = form.itemName.value.trim();
  if (!name) { toast('이름을 입력해 주세요.'); form.itemName.focus(); return; }
  if (name.length > 200) { toast('이름은 200자까지 쓸 수 있어요.'); form.itemName.focus(); return; }
  if (findDup(name)) {
    if (state.editingId) { toast('다른 템과 이름이 같아요. 이름을 바꿔 주세요.'); return; }
    checkDup(); toast('같은 이름의 템이 있어요. 불러와서 이어서 하세요.'); return;
  }
  if (state.formPhotos.some((p) => p.uploading)) { toast('사진 업로드가 끝날 때까지 기다려 주세요.'); return; }

  const shops = collectForm().shops;

  const data = {
    name,
    verdict: state.formVerdict,
    category: form.category.value || '기타',
    sub: form.category.value === BEAUTY ? $('#subSelect').value : '',
    pros: listLines(form.pros.value),
    cons: listLines(form.cons.value),
    shops,
    photos: state.formPhotos.filter((p) => p.url).map((p) => p.url),
    sourceBy: form.sourceBy.value.trim(),
    sourceUrl: form.sourceUrl.value.trim(),
    memo: form.memo.value.trim(),
    nameEn: form.category.value === REST ? form.nameEn.value.trim() : '',
    nameZh: form.category.value === REST ? form.nameZh.value.trim() : '',
    address: form.category.value === REST ? form.address.value.trim() : '',
    hours: form.category.value === REST ? lines(form.hours.value) : [],
    priceRange: form.category.value === REST ? form.priceRange.value.trim() : '',
    menus: form.category.value === REST ? lines(form.menus.value) : [],
    bought: state.editingId ? !!state.items.find((i) => i.id === state.editingId)?.bought : false,
    china: state.editingId ? !!state.items.find((i) => i.id === state.editingId)?.china : state.china,
    updatedAt: serverTimestamp(),
  };

  const btn = $('#saveBtn');
  saving = true;
  btn.disabled = true;
  const editing = !!state.editingId;
  const write = editing
    ? updateDoc(doc(db, 'items', state.editingId), data)
    : addDoc(itemsCol, { ...data, createdAt: serverTimestamp() });
  try {
    // 인터넷이 느리거나 끊겨도 버튼이 멈추지 않게 8초까지만 기다림 (기기에는 바로 저장되고, 연결되면 서버로 올라감)
    const result = await Promise.race([
      write.then(() => 'ok'),
      new Promise((r) => setTimeout(() => r('slow'), 8000)),
    ]);
    $('#formDlg').close();
    if (result === 'ok') toast(editing ? '수정했어요.' : '등록했어요.');
    else { toast('인터넷이 느려요. 연결되면 자동으로 저장돼요.'); write.catch(firestoreError); }
  } catch (err) {
    firestoreError(err);
  } finally {
    saving = false;
    btn.disabled = false;
  }
});

$('#formDlg').addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) {
    const dirty = form.itemName.value.trim() && !state.editingId;
    if (dirty && !confirm('작성 중인 내용이 사라져요. 닫을까요?')) return;
    $('#formDlg').close();
  }
});
$('#formDlg').addEventListener('cancel', (e) => {
  const dirty = form.itemName.value.trim() && !state.editingId;
  if (dirty && !confirm('작성 중인 내용이 사라져요. 닫을까요?')) e.preventDefault();
});
$('#newCatBtn').addEventListener('click', () => openCatManager());

/* ---------- 카테고리 관리 ---------- */

function renderCatList() {
  $('#catList').innerHTML = categories().map((c) => {
    const n = state.items.filter((i) => i.category === c).length;
    return `<li><span>${esc(c)} <small>${n}개</small></span>
      <button type="button" class="x" data-c="${esc(c)}" ${n ? 'disabled title="이 카테고리에 템이 있어서 지울 수 없어요"' : ''}>삭제</button></li>`;
  }).join('');
}

function openCatManager() {
  renderCatList();
  $('#catDlg').showModal();
  $('#catInput').focus();
}

$('#catForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#catInput').value.trim();
  if (!name) return;
  const cats = categories();
  if (cats.includes(name)) { toast('이미 있는 카테고리예요.'); return; }
  $('#catInput').value = '';
  state.savedCategories = [...cats, name];
  renderCatList();
  await saveCategories(state.savedCategories);
  if ($('#formDlg').open) fillCategorySelect(name);
});

$('#catList').addEventListener('click', async (e) => {
  const b = e.target.closest('.x');
  if (!b || b.disabled) return;
  state.savedCategories = categories().filter((c) => c !== b.dataset.c);
  renderCatList();
  await saveCategories(state.savedCategories);
  if ($('#formDlg').open) fillCategorySelect($('#catSelect').value);
});

$('#catDlg').addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) $('#catDlg').close();
});
$('#catDlg').addEventListener('close', () => {
  if ($('#formDlg').open) fillCategorySelect($('#catSelect').value);
  render();
});

/* ---------- 상단 컨트롤 ---------- */

function applyChina() {
  document.body.classList.toggle('cn', state.china);
  const b = $('#cnBtn');
  b.setAttribute('aria-pressed', String(state.china));
  b.classList.toggle('on', state.china);
  b.textContent = state.china ? '내 노트' : '중국';
  $('#title').textContent = state.china ? '중국 쇼핑 위시' : '추천템 노트';
  $('#search').placeholder = state.china ? '이름, 중국어 이름, 파는 곳 검색' : '이름, 파는 곳, 장단점 검색';
  $('#addBtn').lastChild.textContent = state.china ? '담기' : '등록';
  document.title = state.china ? '중국 쇼핑 위시 · 추천템 노트' : '추천템 노트';
  window.scrollTo(0, 0);
  render();
}
// 중국은 따로 된 페이지: 주소 끝이 #china. 뒤로 가기로도 돌아옴
$('#cnBtn').addEventListener('click', () => {
  if (!state.china) { history.pushState({ cn: true }, '', '#china'); state.china = true; applyChina(); return; }
  if (history.state?.cn) { history.back(); return; } // popstate에서 돌아감
  history.replaceState(null, '', location.pathname + location.search);
  state.china = false; applyChina();
});
const syncRoute = () => { const c = location.hash === '#china'; if (c !== state.china) { state.china = c; applyChina(); } };
window.addEventListener('hashchange', syncRoute);
window.addEventListener('popstate', syncRoute);
$('#addBtn').addEventListener('click', () => openForm());
$('#emptyAdd').addEventListener('click', () => openForm());

$('#verdictTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  state.verdict = b.dataset.v;
  document.querySelectorAll('#verdictTabs button').forEach((x) => x.classList.toggle('on', x === b));
  render();
});

$('#subChips').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  state.sub = b.dataset.s;
  render();
});

$('#catChips').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.c === '__manage') { openCatManager(); return; }
  state.category = b.dataset.c;
  render();
});

$('#search').addEventListener('input', (e) => { state.search = e.target.value; render(); });
$('#own').addEventListener('change', (e) => { state.own = e.target.value; render(); });
$('#sort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
$('#grid').addEventListener('click', (e) => {
  const addPh = e.target.closest('[data-addphoto]');
  if (addPh) { if (!state.wishUp) { state.wishTarget = addPh.dataset.addphoto; $('#wishPhoto').click(); } return; }
  const tick = e.target.closest('[data-tick]');
  if (tick) { const it = state.items.find((i) => i.id === tick.dataset.tick); if (it) toggleBought(it); return; }
  const c = e.target.closest('.card, [data-open]');
  if (c) openDetail(c.dataset.id || c.dataset.open);
});

applyChina();
