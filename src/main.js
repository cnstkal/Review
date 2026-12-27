import 'pretendard/dist/web/static/pretendard.css';
import './style.css';
import { db, CLOUDINARY_CLOUD, CLOUDINARY_PRESET } from './firebase.js';
import { CHINA_APP, APP_TITLE, OTHER_APP, DEFAULT_CATEGORIES, QUICK_SHOPS, CNY_RATE } from './app.js';
import {
  collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot,
  query, orderBy, serverTimestamp, setDoc,
} from 'firebase/firestore';
import { setupSurvey } from './survey.js';

const ICONS = {
  "check": "<path d=\"M20 6 9 17l-5-5\"/>",
  "minus": "<path d=\"M5 12h14\"/>",
  "plus": "<path d=\"M12 5v14M5 12h14\"/>",
  "up": "<path d=\"M7 10v12\"/><path d=\"M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z\"/>",
  "down": "<path d=\"M17 14V2\"/><path d=\"M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z\"/>",
  "plane": "<path d=\"M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z\"/>",
  "camera": "<path d=\"M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z\"/><circle cx=\"12\" cy=\"13\" r=\"3\"/>",
  "pin": "<path d=\"M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/>",
  "box": "<path d=\"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z\"/><path d=\"m3.3 7 8.7 5 8.7-5\"/><path d=\"M12 22V12\"/>",
  "sliders": "<path d=\"M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6\"/>",
  "x": "<path d=\"M18 6 6 18M6 6l12 12\"/>",
  "ext": "<path d=\"M15 3h6v6\"/><path d=\"M10 14 21 3\"/><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/>"
};
const icon = (name, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

// 리뷰 점수 아이콘: 앱 아이콘과 같은 쇼핑백
const BAG = '<svg class="bag" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M6.300 8.500h11.400a1.800 1.800 0 0 1 1.780 1.550l1.350 9.400A2.200 2.200 0 0 1 18.650 22H5.350a2.200 2.200 0 0 1-2.180-2.550l1.350-9.400A1.800 1.800 0 0 1 6.300 8.500z" fill="currentColor"/></svg>';

const REST = '식당';
const BEAUTY = '화장품';

// 화장품 세부 카테고리: 이름에 들어간 단어로 자동 분류 (위에 있는 것부터 먼저 검사)
const SUBCATS = [
  // 헷갈리기 쉬운 것 먼저
  ['헤어', /헤어\s?마스카라/],
  ['베이스', /컨실/],
  ['토너·패드', /에센스\s?패드|토너\s?패드/],
  ['도구', /브러시|브러쉬|퍼프|뷰러|스펀지|기름종이|속눈썹|brush|puff/i],
  ['선케어', /선크림|선스틱|선쿠션|선세럼|선젤|선밀크|선로션|선블록|선케어|썬|자외선|spf|sun/i],
  ['클렌징', /클렌징|클렌저|폼클|리무버|필링|스크럽|cleans/i],
  ['립', /립|틴트|글로스|글레이즈|포션|루즈|무스\s?벨벳|머드\s?팟|lip|tint/i],
  ['아이섀도우', /섀도|쉐도|새도|팔레트|글리터|아이즈|아이\s?디자이너|크레용|shadow|palette|glitter/i],
  ['아이라이너·애교살', /라이너|펜슬|애교|liner|pencil/i],
  ['마스카라', /마스카라|mascara/i],
  ['브로우', /브로우|눈썹|brow/i],
  ['블러셔', /블러셔|블러쉬|러쉬|치크|blush/i],
  ['하이라이터·쉐딩', /하이라이터|쉐딩|셰딩|컨투어|highlight/i],
  ['베이스', /쿠션|파운데이션|파데|코렉터|픽서|프라이머|베이스|톤업|비비|팩트|파우더|cushion|foundation|primer/i],
  ['헤어', /샴푸|린스|트리트먼트|헤어|두피|shampoo|hair/i],
  ['바디', /바디|핸드|풋크림|데오|body|hand/i],
  ['향수', /향수|퍼퓸|오드|코롱|perfume|parfum/i],
  ['네일', /네일|매니큐어|nail/i],
  ['마스크팩', /마스크|팩(?!토리)|mask/i],
  ['토너·패드', /토너|패드|미스트|소프트너|bha|aha|pha|toner|pad|mist/i],
  ['세럼·앰플', /세럼|앰플|에센스|부스터|레티놀|오일|비타민|나이아신|서스펜션|serum|ampoule|essence|oil/i],
  ['크림·로션', /크림|로션|에멀전|에멀젼|젤|밤|cream|lotion/i],
];
// 칩·선택 목록에 보이는 순서 (스킨케어 → 메이크업 → 그 밖)
const SUB_NAMES = ['클렌징', '토너·패드', '세럼·앰플', '크림·로션', '선케어', '마스크팩', '베이스', '블러셔', '하이라이터·쉐딩',
  '아이섀도우', '아이라이너·애교살', '마스카라', '브로우', '립', '헤어', '바디', '향수', '네일', '도구', '기타'];
// 스킨케어는 이름 끝쪽에 있는 단어가 종류임 (예: "미스트 세럼" → 세럼, "에센스 패드" → 패드)
const SKIN = ['토너·패드', '세럼·앰플', '크림·로션', '마스크팩'];
const lastHit = (re, t) => { let at = -1; for (const m of t.matchAll(new RegExp(re.source, re.flags.replace('g', '') + 'g'))) at = m.index + m[0].length; return at; };
// 식품 세부 카테고리 (위에 있을수록 먼저 맞춤)
const FOOD = '식품';
const FOOD_SUBCATS = [
  ['아이스크림', /아이스크림|빙수|雪糕|冰淇淋/i],
  ['커피', /커피|라떼|아메리카노|咖啡|coffee/i],
  ['견과·말린과일', /견과|아몬드|해바라기씨|호두|땅콩|말랭이|말린|건과|산사|大枣|坚果|芒果干|瓜子/],
  ['라면·면', /라면|누들|우육면|탕면|쏸라펀|뤄쓰펀|몐피|미펀|당면|면$|펀$|粉|面/],
  ['간식·안주', /곤약|다시마|친쭈이|웨이룽|오리목|오리\s?혀|닭발|펑자오|더우간|두부간|쑤마오두|피단|송화단|육포(?!도)|소시지|卫龙|辣条|鸭/],
  ['과자', /과자|칩|크래커|쿠키|비스킷|웨하스|웨이퍼|센베이|쉐빙(?!청)|포키|스틱|스낵|파이|샌드|감자튀김|타오수|오레오|薯片|饼干|仙贝|雪饼/],
  ['빵·디저트', /케이크|스위스\s?롤|롤케|푸딩|타르트|페이스트리|월병|위에빙|사치마|샤오베이|티라미수|빵|蛋糕|布丁|月饼/],
  ['사탕·젤리·초콜릿', /사탕|캔디|젤리|초콜릿|초코|누가|마시멜로|奶糖|果冻|糖/],
  ['밀크티·차', /밀크티|버블티|차$|차\s|茶|자스민|우롱|홍차|녹차|양즈간루|다육포도|마키아토|헤이티|나이쉐|패왕차희|차백도|차바이다오|구밍|미쉐빙청|차옌|이디엔디엔/],
  ['음료·유제품', /우유|요거트|요구르트|유산균|두유|음료|탄산|콜라|사이다|주스|서차오수|생수|乳|奶|豆奶|养乐多|饮/],
  ['소스·양념', /소스|양념|훠궈|조미료|라오간마|老干妈|火锅|酱/],
  ['술', /술|맥주|바이주|와인|고량주|酒/],
];
const FOOD_NAMES = [...FOOD_SUBCATS.map(([n]) => n), '기타'];
// 카테고리마다 세부 카테고리 규칙
const SUB_RULES = { [BEAUTY]: { rules: SUBCATS, names: SUB_NAMES }, [FOOD]: { rules: FOOD_SUBCATS, names: FOOD_NAMES } };
const subNames = (cat) => SUB_RULES[cat]?.names || null;
const guessSub = (name, cat = BEAUTY) => {
  const R = SUB_RULES[cat];
  if (!R) return '';
  if (cat !== BEAUTY) {
    let t = String(name || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').trim();
    const hit = R.rules.find(([, re]) => re.test(t)) || R.rules.find(([, re]) => re.test(String(name || '')));
    return hit ? hit[0] : '기타';
  }
  // 괄호 안(색상·구성)은 빼고 보되, 그래도 모르면 괄호 안까지 봄
  let t = String(name || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  let first = SUBCATS.find(([, re]) => re.test(t));
  if (!first) { t = String(name || ''); first = SUBCATS.find(([, re]) => re.test(t)); }
  if (!first) return '기타';
  if (!SKIN.includes(first[0])) return first[0];
  let best = first[0], pos = -1;
  for (const [n, re] of SUBCATS) if (SKIN.includes(n)) { const p = lastHit(re, t); if (p > pos) { pos = p; best = n; } }
  return best;
};
const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
// 중복 확인용 제품 키: 괄호 안 내용, 용량·개수, '기획/리필/세트' 같은 말, 기호를 빼고 비교
// 예) "캔메이크 블러셔 (그라데이션 치크 / 크림 치크)" = "캔메이크 블러셔" = "캔메이크 블러셔 6g 기획"
const productKey = (s) => {
  const k = String(s || '').toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]|\{[^}]*\}|（[^）]*）|【[^】]*】|<[^>]*>/g, ' ')
    .replace(/\d+(\.\d+)?\s*(ml|㎖|mg|㎎|g|kg|l|ℓ|oz|mm|cm|ppm|매입|매|개입|개|입|ea|pcs|p|종|호|정|알|포|팩|병|박스|box|캡슐|회분|set)(?![a-z])/g, ' ')
    .replace(/\d+\s*\+\s*\d+/g, ' ')
    .replace(/#\s*[0-9a-z]+/g, ' ') // 색상 번호 (#25)
    .replace(/기획세트|기획|세트|리필|단품|본품|증정|한정판|한정|대용량|정품|리뉴얼|신제품|\bnew\b|\bmini\b/g, ' ')
    .replace(/[^0-9a-z가-힣ㄱ-ㅎ%]/g, '');
  return k || norm(s);
};
// 제품 종류 단어(블러쉬·틴트·펜슬·크림…)까지만 본 '핵심 이름'. 뒤에 붙은 색상·옵션 이름은 무시
// 예) "어뮤즈 듀 세럼 리퀴드 블러쉬 S01 마멀레이드" → "어뮤즈듀세럼리퀴드블러쉬"
// 단, 뒤에 %가 있으면(레티놀 0.5% / 1%) 다른 제품이라 자르지 않음
const coreKey = (s) => {
  const full = productKey(s);
  // 향수·향 제품은 향이 다르면 호불호가 갈리는 다른 제품이라, 끝 이름까지 전부 같아야 같은 것으로 봄
  if (/향|퍼퓸|퍼퓸|향수|코롱|오드|바디미스트|헤어미스트|디퓨저|캔들|perfume|parfum|cologne|\bedp\b|\bedt\b/i.test(String(s || ''))) return full;
  const toks = String(s || '').replace(/\([^)]*\)|\[[^\]]*\]|【[^】]*】/g, ' ').split(/\s+/).filter(Boolean);
  let last = -1;
  toks.forEach((t, i) => { if (SUBCATS.some(([, re]) => re.test(t))) last = i; });
  if (last < 2) return full; // 브랜드 + 이름 + 종류 정도는 있어야 함 (너무 짧으면 다른 제품까지 묶임)
  if (toks.slice(last + 1).join(' ').includes('%')) return full;
  const core = productKey(toks.slice(0, last + 1).join(' '));
  return core.length >= 6 ? core : full;
};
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
  verdict: CHINA_APP ? 'rec' : 'all', // 중국 앱은 처음에 추천템만
  category: 'all',
  sub: 'all',
  own: 'all', // all | bought | notyet
  search: '',
  sort: 'new',
  editingId: null,
  formVerdict: 'rec',
  formPhotos: [], // [{url}] 또는 [{uploading:true, id}]
  china: CHINA_APP, // 중국 앱은 따로 배포 (같은 데이터, china: true 인 템만)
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
// 장단점에서 거의 같은 내용이 반복되면 하나만 남김 (더 자세한 쪽을 남김). 같은 칸 안에서는 띄어쓰기·기호를 무시하고 글자가 거의 같거나,
// 핵심 단어(조사를 뗀 앞 두 글자)가 80% 이상 겹치면 같은 말로 봄. 장점↔단점 사이는 똑같은 문장일 때만 중복으로 봄.
const simKey = (s) => String(s ?? '').toLowerCase().replace(/[\s.,!?~·…'"“”‘’()\[\]{}\-_/\\:;]+/g, '');
const SIM_STOP = new Set(['있음', '있어', '좋음', '좋아', '같음', '있는', '매우', '너무', '조금', '약간', '하는', '되는']);
const stems = (s) => [...new Set(String(s ?? '').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length >= 2).map((w) => w.slice(0, 2)).filter((w) => !SIM_STOP.has(w)))];
const bigrams = (k) => { const m = new Map(); for (let i = 0; i < k.length - 1; i++) { const g = k.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
function nearSame(x, y) {
  const a = simKey(x), b = simKey(y);
  if (!a || !b) return false;
  if (a === b) return true;
  const [sh, lo] = a.length <= b.length ? [a, b] : [b, a];
  if (sh.length >= 4 && lo.includes(sh) && sh.length / lo.length >= 0.7) return true;
  if (sh.length >= 5) {
    const A = bigrams(a), B = bigrams(b);
    let inter = 0;
    for (const [g, n] of A) inter += Math.min(n, B.get(g) || 0);
    if ((2 * inter) / (Math.max(a.length - 1, 0) + Math.max(b.length - 1, 0)) >= 0.8) return true;
  }
  const A = stems(x), B = stems(y);
  if (!A.length || !B.length) return false;
  return A.filter((w) => B.includes(w)).length / Math.min(A.length, B.length) >= 0.8;
}
function dedupeLists(pros, cons) {
  let dropped = 0;
  const one = (arr) => {
    const out = [];
    for (const t of arr) {
      if (!simKey(t)) continue;
      const i = out.findIndex((o) => nearSame(o, t));
      if (i < 0) out.push(t);
      else { dropped++; if (simKey(t).length > simKey(out[i]).length) out[i] = t; }
    }
    return out;
  };
  const p = one(pros);
  const pk = new Set(p.map(simKey));
  const c = one(cons).filter((t) => { if (pk.has(simKey(t))) { dropped++; return false; } return true; });
  return { pros: p, cons: c, dropped };
}
const asArray = (v) => (Array.isArray(v) ? v : typeof v === 'string' && v ? v.split('\n') : []);

// 가격 글에서 금액 하나만 읽음: "약 16,800원 (정가 20,000원)" → 16800, "1만 5천원" → 15000, "1만6800원" → 16800
const MAX_PRICE = 999_999_999_999;
/* ---------- 위안 → 원 (중국 앱) ---------- */
// 환율은 src/app.js의 CNY_RATE로 고정 (바꾸려면 그 숫자만 고치면 돼요)
const fx = { rate: CNY_RATE?.rate || 200, date: CNY_RATE?.date || '' };
const toKrw = (cny) => Math.round(cny * fx.rate);
const isYuan = (t) => /위안|元|¥|￥|rmb|cny|块/i.test(String(t || ''));
const fmtCny = (n) => '¥' + (Math.round(n * 100) / 100).toLocaleString('ko-KR');
function parseCny(str) {
  const m = String(str ?? '').match(/\d[\d,]*(?:\.\d+)?/);
  if (!m) return null;
  const v = Math.round(parseFloat(m[0].replace(/,/g, '')) * 100) / 100;
  return Number.isFinite(v) && v > 0 && v < 1e9 ? v : null;
}
function showRate() {
  const el = $('#rateNote');
  if (!el) return;
  el.hidden = !CHINA_APP;
  el.textContent = `1위안 = ${fx.rate.toFixed(1)}원으로 계산해요${fx.date ? ` (${fx.date} 환율 고정)` : ''}`;
}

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
      cny: typeof s.cny === 'number' && s.cny > 0 ? s.cny : null, // 위안으로 적은 가격
      url: String(s.url ?? '').trim(),
    }))
    .map((s) => (s.cny != null ? { ...s, price: toKrw(s.cny) } : s));
  return {
    ...raw,
    id,
    name: String(raw.name ?? '').trim() || '(이름 없음)',
    verdict: VERDICT[raw.verdict] ? raw.verdict : 'rec',
    category: String(raw.category ?? ''),
    // 예전에 저장한 화장품도 이름으로 세부 카테고리를 자동으로 붙여서 보여줌
    subAuto: !subNames(String(raw.category ?? ''))?.includes(raw.sub),
    sub: subNames(String(raw.category ?? '')) ? (subNames(String(raw.category ?? '')).includes(raw.sub) ? raw.sub : guessSub(raw.name, String(raw.category ?? ''))) : '',
    pros: listLines(asArray(raw.pros).map(String).join('\n')),
    cons: listLines(asArray(raw.cons).map(String).join('\n')),
    shops,
    photos: asArray(raw.photos).map(String).filter((u) => safeUrl(u)),
    hours: asArray(raw.hours).map(String).filter(Boolean),
    menus: asArray(raw.menus).map(String).filter(Boolean),
    china: !!raw.china,
    region: String(raw.region ?? '').trim(), // 중국 앱: 지역(도시) — 비어 있으면 없는 것
    bought: !!raw.bought,
    myRating: Math.max(0, Math.min(5, Math.round(Number(raw.myRating) || 0))), // 내가 산 뒤 준 점수 (0 = 없음)
    myReview: String(raw.myReview ?? '').slice(0, 300),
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
  // 이 앱에 있는 템이 쓰는 카테고리만 (다른 앱 템의 카테고리는 안 섞음)
  const used = state.items.filter((i) => !!i.china === CHINA_APP).map((i) => i.category).filter(Boolean);
  // 식당은 뺌 (저장된 목록에 남아 있어도, 쓰는 템이 없으면 안 보임)
  return [...new Set([...base.filter((c) => CHINA_APP || c !== REST), ...used])];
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

// 내 리뷰(점수 + 한 줄 멘트) 저장. 글은 항상 입력칸의 현재 내용을 같이 저장.
function saveReview(it, patch, announce = false) {
  const ta = $('#detail').querySelector('#myReview');
  const data = { myRating: it.myRating, myReview: ta ? ta.value.trim().slice(0, 300) : it.myReview, ...patch };
  const prev = { myRating: it.myRating, myReview: it.myReview };
  Object.assign(it, data);
  renderDetail(it);
  render();
  updateDoc(doc(db, 'items', it.id), { ...data, updatedAt: serverTimestamp() })
    .then(() => { if (announce) toast('리뷰를 저장했어요.'); })
    .catch((err) => { Object.assign(it, prev); renderDetail(it); render(); firestoreError(err); });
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

function filtered() {
  const q = state.search.trim().toLowerCase();
  let list = state.items.filter((it) => {
    if (!!it.china !== state.china) return false;
    if (state.verdict !== 'all' && it.verdict !== state.verdict) return false;
    if (state.category !== 'all' && it.category !== state.category) return false;
    if (state.own === 'bought' && !it.bought) return false;
    if (state.own === 'notyet' && it.bought) return false;
    if (subNames(state.category) && state.sub !== 'all' && it.sub !== state.sub) return false;
    if (!q) return true;
    const hay = [it.name, it.nameEn, it.nameZh, it.address, it.region, it.category, it.sub, it.memo, it.myReview, it.sourceBy, ...(it.pros || []), ...(it.cons || []), ...(it.menus || []),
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
    [...cats].sort((a, b) => countIn(b) - countIn(a)).map((c) => `<button data-c="${esc(c)}" class="${state.category === c ? 'on' : ''}">${esc(c)}<small>${countIn(c)}</small></button>`).join('') +
    `<button data-c="__manage" class="manage" aria-label="카테고리 관리">${icon('sliders')}</button>`;

  // 화장품을 고르면 세부 카테고리 칩을 한 줄 더 보여줌 (있는 것만)
  const subBox = $('#subChips');
  if (subNames(state.category)) {
    const inCat = scoped.filter((i) => i.category === state.category && (state.verdict === 'all' || i.verdict === state.verdict));
    const subs = subNames(state.category).filter((n) => inCat.some((i) => i.sub === n));
    if (state.sub !== 'all' && !subs.includes(state.sub)) state.sub = 'all';
    const subCount = (n) => inCat.filter((i) => i.sub === n).length;
    subs.sort((a, b) => subCount(b) - subCount(a));
    subBox.innerHTML = `<button data-s="all" class="${state.sub === 'all' ? 'on' : ''}">전체</button>` +
      subs.map((n) => `<button data-s="${esc(n)}" class="${state.sub === n ? 'on' : ''}">${esc(n)}<small>${inCat.filter((i) => i.sub === n).length}</small></button>`).join('');
    subBox.hidden = subs.length === 0;
  } else {
    state.sub = 'all';
    subBox.hidden = true;
  }

  const list = filtered();
  $('#empty').hidden = scoped.length > 0;
  $('#count').textContent = scoped.length ? `${list.length}개` : '';
  $('#sub').textContent = `저장한 템 ${scoped.length}개`;
  $('#grid').innerHTML = list.length || !scoped.length ? list.map(card).join('')
    : '<p class="nores">조건에 맞는 템이 없어요.</p>';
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
  const cny = (it.shops || []).find((x) => typeof x.price === 'number')?.cny;
  const vi = vInfo(it);
  const point = it.verdict === 'not' ? it.cons?.[0] : it.pros?.[0];
  return `
    <button class="card ${vi.cls}${it.bought ? ' bought' : ''}" data-id="${esc(it.id)}">
      <span class="thumb">${photo ? `<img src="${esc(thumb(photo, 300))}" alt="" loading="lazy" />` : icon('box')}</span>
      <span class="body">
        <span class="meta"><b class="v">${vi.label}</b><span class="cat-txt">${esc(it.category || '')}${it.sub ? ` · ${esc(it.sub)}` : ''}</span>${it.region ? `<em class="region-tag">${icon('pin', 'ic sm')}${esc(it.region)}</em>` : ''}${it.china && !CHINA_APP ? '<em class="cn-tag">중국구매</em>' : ''}${it.bought ? '<em class="bought-tag">구매함</em>' : ''}${it.bought && it.myRating ? `<em class="rate-tag" aria-label="점수 ${it.myRating}점">${BAG.repeat(it.myRating)}</em>` : ''}</span>
        <strong class="name">${esc(it.name)}</strong>
        ${point ? `<span class="point">${icon(it.verdict === 'not' ? 'minus' : 'check', 'ic sm')}<span>${esc(point)}</span></span>` : ''}
      </span>
      <span class="pr">${price !== null
        ? `<b>${price.toLocaleString('ko-KR')}<small>원</small></b>${cny != null ? `<i>${fmtCny(cny)}</i>` : ''}${shopN > 1 ? `<i>${shopN}곳</i>` : ''}`
        : '<i>가격 미정</i>'}</span>
    </button>`;
}

/* ---------- 상세 화면 ---------- */

// 저장한 리뷰는 카드로 보여 주고, 카드를 눌렀거나 아직 없을 때만 입력칸
function reviewHtml(it, draft) {
  const saved = it.myRating || it.myReview;
  if (saved && state.reviewEdit !== it.id) return `
      <section class="blk my-review">
        <div class="rv-card" role="button" tabindex="0" aria-label="내 리뷰 수정" data-edit-review>
          <h4>내 리뷰</h4>
          ${it.myRating ? `<div class="rv-stars" aria-label="점수 ${it.myRating}점">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= it.myRating ? 'on' : ''}">${BAG}</span>`).join('')}</div>` : ''}
          ${it.myReview ? `<p class="rv-text">${esc(it.myReview)}</p>` : ''}
        </div>
      </section>`;
  return `
      <section class="blk my-review">
        <h4>내 리뷰</h4>
        <div class="stars" role="radiogroup" aria-label="점수">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star${n <= it.myRating ? ' on' : ''}" data-star="${n}" aria-label="${n}점">${BAG}</button>`).join('')}</div>
        <textarea id="myReview" rows="3" maxlength="300" placeholder="써 보니 어땠나요? 한 줄 메모">${esc(draft ?? it.myReview)}</textarea>
        <button type="button" class="btn primary review-save" data-save-review>리뷰 저장</button>
      </section>`;
}

function renderDetail(it) {
  const dlg = $('#detail');
  const draft = dlg.dataset.id === it.id ? dlg.querySelector('#myReview')?.value : undefined; // 쓰던 리뷰 글은 다시 그려도 유지
  dlg.dataset.id = it.id;
  const vi = vInfo(it);
  const showLow = state.lowOpen === it.id;
  const all = it.shops || [];
  const shops = showLow ? all.slice().sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity)) : all;
  const low = minPrice(it);
  const head = showLow ? low : firstPrice(it);
  const headCny = all.find((x) => x.price === head && x.cny != null)?.cny;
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
      ${it.photos?.length ? `<div class="gallery">${it.photos.map((p) => `<span class="gph"><img src="${esc(thumb(p, 900))}" alt="" draggable="false" /></span>`).join('')}</div>` : ''}
      <p class="d-meta"><b class="v">${icon(vi.icon, 'ic sm')}${vi.label}템</b>${esc(it.category || '')}${it.sub ? ` · ${esc(it.sub)}` : ''}${it.region ? `<em class="region-tag">${icon('pin', 'ic sm')}${esc(it.region)}</em>` : ''}${it.china && !CHINA_APP ? '<em class="cn-tag">중국구매</em>' : ''}${it.bought ? '<em class="bought-tag">구매함</em>' : ''}</p>
      <h3 class="d-name">${esc(it.name)}</h3>
      ${head !== null ? `<p class="d-price"><b>${head.toLocaleString('ko-KR')}</b>원${headCny != null ? `<span class="cny">${fmtCny(headCny)}</span>` : ''}${showLow && priced.length > 1 ? '<i>최저가</i>' : ''}</p>` : ''}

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
          <b>${s.cny != null ? `<small class="cny">${fmtCny(s.cny)}</small>` : ''}${s.price !== null ? s.price.toLocaleString('ko-KR') + '원' : '-'}</b></li>`;
      }).join('')}</ul></section>` : ''}

      ${it.sourceBy || src ? `<section class="blk"><h4>출처</h4><p>${esc(it.sourceBy || '')}${src ? ` <a href="${esc(src)}" target="_blank" rel="noopener">원본 보기${icon('ext', 'ic sm')}</a>` : ''}</p></section>` : ''}
      ${it.memo ? `<section class="blk"><h4>메모</h4><p class="memo">${esc(it.memo)}</p></section>` : ''}

      ${it.bought ? reviewHtml(it, draft) : ''}
      <button type="button" class="bought-btn ${it.bought ? 'on' : ''}" data-bought aria-pressed="${it.bought}">${icon('check', 'ic sm')}${it.bought ? '구매함' : '구매했으면 눌러주세요'}</button>
      <button type="button" class="del" data-delete>이 템 삭제</button>
    </div>`;
}

function openDetail(id) {
  const it = state.items.find((i) => i.id === id);
  if (!it) return;
  state.reviewEdit = null;
  state.lowOpen = null; // 최저가는 열 때마다 접힌 상태로 시작
  renderDetail(it);
  $('#detail').showModal();
  $('#detail').scrollTop = 0;
}

$('#detail').addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-edit-review]')) { e.preventDefault(); e.target.click(); }
});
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
  else if (e.target.closest('[data-star]') && it) {
    const n = Number(e.target.closest('[data-star]').dataset.star);
    state.reviewEdit = it.id; // 점수를 눌러도 입력칸은 유지
    saveReview(it, { myRating: it.myRating === n ? 0 : n }); // 같은 점수를 다시 누르면 점수 취소
  }
  else if (e.target.closest('[data-save-review]') && it) { state.reviewEdit = null; saveReview(it, {}, true); }
  else if (e.target.closest('[data-edit-review]') && it) { state.reviewEdit = it.id; renderDetail(it); }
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
  if (!norm(name)) return null;
  const key = productKey(name);
  const core = coreKey(name);
  // 같은 앱(추천템 노트 / 중국)에 있는 템끼리만 비교
  const same = (i) => productKey(i.name) === key || coreKey(i.name) === core;
  return state.items.find((i) => i.id !== state.editingId && !!i.china === CHINA_APP && same(i)) || null;
}
function checkDup() {
  const d = state.editingId ? null : findDup(form.itemName.value);
  state.dupId = d?.id ?? null;
  $('#dupBox').hidden = !d;
  if (d) $('#dupText').textContent = `같은 제품으로 보이는 ${VERDICT[d.verdict]?.label || ''}템 "${d.name}"이(가) 이미 있어요.`;
}
form.itemName.addEventListener('input', checkDup);
// 지금 등록 화면에 입력·붙여넣은 내용을 읽어 둠
function collectForm() {
  return {
    pros: listLines(form.pros.value),
    cons: listLines(form.cons.value),
    memo: form.memo.value.trim(),
    region: form.region.value.trim(),
    sourceBy: form.sourceBy.value.trim(),
    sourceUrl: form.sourceUrl.value.trim(),
    photos: state.formPhotos.filter((p) => p.url).map((p) => p.url),
    shops: [...document.querySelectorAll('#shops .shop-row')].map((r) => {
      const name = r.querySelector('.s-name').value.trim();
      const url = r.querySelector('.s-url').value.trim();
      const raw = r.querySelector('.s-price').value;
      if (!CHINA_APP) return { name, price: parsePrice(raw), url };
      // 중국 앱: 위안이면 원래 위안 값(cny)과 원화로 바꾼 값(price)을 같이 저장 (정렬·최저가는 원화 기준)
      const cny = rowYuan(r) ? parseCny(raw) : null;
      return { name, price: cny != null ? toKrw(cny) : parsePrice(raw), cny, url };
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

  const mg = dedupeLists([...cur.pros, ...pending.pros], [...cur.cons, ...pending.cons]);
  form.pros.value = mg.pros.join('\n');
  form.cons.value = mg.cons.join('\n');
  autoVerdict();
  form.memo.value = uniq([cur.memo, pending.memo]).join('\n');
  form.sourceBy.value = cur.sourceBy || pending.sourceBy;
  form.region.value = cur.region || pending.region;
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
  if (CHINA_APP) {
    // 중국 앱: 애매 없음. 단점만 있으면 비추, 장점이 있으면 추천
    const p = listLines(form.pros.value).length > 0;
    const c = listLines(form.cons.value).length > 0;
    if (p) setFormVerdict('rec'); else if (c) setFormVerdict('not');
    return;
  }
  const p = listLines(form.pros.value).length > 0;
  const c = listLines(form.cons.value).length > 0;
  const v = p && c ? 'mid' : p ? 'rec' : c ? 'not' : null;
  if (v) setFormVerdict(v);
}

// 카테고리에 따라 입력칸 보이기/숨기기
// 중국 앱: 지역 칸 (자세한 주소 말고 도시 정도). 자주 가는 곳 + 이미 쓴 지역을 추천 목록으로
const REGIONS = ['상하이', '충칭', '베이징', '청두', '광저우', '선전', '항저우', '시안', '칭다오', '홍콩', '마카오', '난징', '쑤저우', '샤먼', '하얼빈', '다롄', '장자제', '구이린', '쿤밍', '톈진'];
function fillRegionList() {
  $('#regionField').hidden = !CHINA_APP;
  if (!CHINA_APP) return;
  const used = state.items.filter((i) => i.china && i.region).map((i) => i.region);
  $('#regionList').innerHTML = [...new Set([...used, ...REGIONS])].map((r) => `<option value="${esc(r)}"></option>`).join('');
}

function syncCategoryUI() {
  const c = $('#catSelect').value;
  $('#restFields').hidden = c !== REST;
  $('#quickShops').hidden = c !== BEAUTY || !QUICK_SHOPS.length;
  const names = subNames(c);
  $('#subField').hidden = !names;
  if (names && $('#subSelect').dataset.cat !== c) {
    $('#subSelect').innerHTML = names.map((n) => `<option>${esc(n)}</option>`).join('');
    $('#subSelect').dataset.cat = c;
    state.subManual = false;
  }
  autoSub();
}

// 세부 카테고리: 직접 고르기 전까지는 이름을 보고 자동으로 맞춰 줌
function autoSub() {
  if (state.subManual) return;
  const c = $('#catSelect').value;
  if (subNames(c)) $('#subSelect').value = guessSub(form.itemName.value, c);
}
$('#subSelect').addEventListener('change', () => { state.subManual = true; });
form.itemName.addEventListener('input', autoSub);

// 화장품일 때 올리브영·다이소를 누르면 파는 곳에 바로 추가
$('#quickShops').insertAdjacentHTML('beforeend', QUICK_SHOPS.map((n) => `<button type="button" class="chip" data-shop="${esc(n)}">${esc(n)}</button>`).join(''));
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
  const KEYS = { 이름: 'name', 제품명: 'name', 상품명: 'name', 제품: 'name', 판매처: 'shop', 구매처: 'shop', 파는곳: 'shop', 가격: 'price', 카테고리: 'category', 지역: 'region', 도시: 'region', 세부카테고리: 'sub', 세부: 'sub', 장점: 'pros', 단점: 'cons' };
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
  // 중국 앱에서는 "35위안·¥35·35元"이나 단위 없는 숫자를 위안으로, "원"이 붙으면 원으로 봄
  const yuanPrice = CHINA_APP && d.price && (isYuan(d.price) || !/원/.test(d.price));
  const shopData = yuanPrice ? { name: d.shop || '', cny: parseCny(d.price), price: null } : { name: d.shop || '', price: parsePrice(d.price) };
  if (!CHINA_APP || !yuanPrice) shopData.cny = null;
  const first = document.querySelector('#shops .shop-row');
  const row = shopRow(shopData);
  if (first && !first.querySelector('.s-name').value.trim() && !first.querySelector('.s-price').value.trim()) first.replaceWith(row);
  else $('#shops').append(row);
  if (d.pros) form.pros.value = d.pros.join('\n');
  if (d.cons) form.cons.value = d.cons.join('\n');
  if (CHINA_APP && d.region) form.region.value = String(d.region).trim();
  if (d.sub && subNames($('#catSelect').value)?.includes(d.sub.trim())) { $('#subSelect').value = d.sub.trim(); state.subManual = true; } else autoSub();
  autoVerdict();
  checkDup();
  toast('채웠어요. 내용을 확인하고 저장하세요.');
}
$('#pasteNew').addEventListener('click', pasteNew);

function shopRow(s = {}) {
  const row = document.createElement('div');
  row.className = CHINA_APP ? 'shop-row cn' : 'shop-row';
  // 중국 앱은 기본이 위안. 원으로 적어 둔 가격만 원으로 보여 줌
  const yuan = CHINA_APP && (s.cny != null || s.price == null);
  row.innerHTML = `
    <input class="s-name" placeholder="파는 곳 (예: 올리브영)" value="${esc(s.name || '')}" />
    <input class="s-price" inputmode="${yuan ? 'decimal' : 'numeric'}" placeholder="가격" value="${yuan ? (s.cny ?? '') : typeof s.price === 'number' ? s.price.toLocaleString('ko-KR') : ''}" />
    ${CHINA_APP ? `<select class="s-cur" aria-label="화폐"><option value="cny" ${yuan ? 'selected' : ''}>위안</option><option value="krw" ${yuan ? '' : 'selected'}>원</option></select>` : ''}
    <input class="s-url" type="url" placeholder="구매 링크 (선택)" value="${esc(s.url || '')}" />
    <button type="button" class="x" aria-label="삭제">${icon('x', 'ic sm')}</button>
    ${CHINA_APP ? '<small class="s-krw"></small>' : ''}`;
  updateKrwHint(row);
  return row;
}

$('#shops').addEventListener('click', (e) => {
  if (e.target.closest('.x')) e.target.closest('.shop-row').remove();
});
const rowYuan = (row) => row.querySelector('.s-cur')?.value === 'cny';
// 위안으로 적으면 바로 아래에 "약 6,830원" 표시
function updateKrwHint(row) {
  const hint = row.querySelector('.s-krw');
  if (!hint) return;
  const cny = rowYuan(row) ? parseCny(row.querySelector('.s-price').value) : null;
  hint.textContent = cny ? `약 ${toKrw(cny).toLocaleString('ko-KR')}원` : '';
}
$('#shops').addEventListener('input', (e) => {
  if (!e.target.classList.contains('s-price')) return;
  const row = e.target.closest('.shop-row');
  if (rowYuan(row)) {
    // 위안: 숫자와 소수점(한 개, 소수 둘째 자리까지)
    let v = e.target.value.replace(/[^\d.]/g, '');
    const [i, ...rest] = v.split('.');
    v = rest.length ? `${i.slice(0, 9)}.${rest.join('').slice(0, 2)}` : i.slice(0, 9);
    e.target.value = v;
  } else {
    // 원: 숫자만 남기고 천 단위 쉼표
    const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 12);
    e.target.value = digits ? Number(digits).toLocaleString('ko-KR') : '';
  }
  updateKrwHint(row);
});
$('#shops').addEventListener('change', (e) => {
  if (!e.target.classList.contains('s-cur')) return;
  const row = e.target.closest('.shop-row');
  const inp = row.querySelector('.s-price');
  inp.inputMode = rowYuan(row) ? 'decimal' : 'numeric';
  inp.dispatchEvent(new Event('input', { bubbles: true }));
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

async function addPhotoFiles(files) {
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
}

$('#photoInput').addEventListener('change', (e) => {
  const files = [...e.target.files];
  e.target.value = '';
  addPhotoFiles(files);
});

// 캡처/복사한 이미지를 Ctrl+V(⌘V)로 바로 첨부 (파일 저장 불필요)
document.addEventListener('paste', (e) => {
  if (!$('#formDlg').open) return;
  const items = [...(e.clipboardData?.items || [])];
  const files = items.filter((it) => it.kind === 'file' && it.type.startsWith('image/')).map((it) => it.getAsFile()).filter(Boolean);
  if (!files.length) return;
  e.preventDefault();
  addPhotoFiles(files);
});

function openForm(it = null) {
  state.editingId = it?.id ?? null;
  form.reset();
  $('#formTitle').textContent = it ? '템 수정' : '템 등록';
  const startV = it ? it.verdict : (VERDICT[state.verdict] ? state.verdict : 'rec');
  setFormVerdict(CHINA_APP && startV === 'mid' ? 'rec' : startV);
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
  form.region.value = it?.region ?? '';
  fillRegionList();
  form.nameEn.value = it?.nameEn ?? '';
  form.nameZh.value = it?.nameZh ?? '';
  form.address.value = it?.address ?? '';
  form.hours.value = (it?.hours || []).join('\n');
  form.priceRange.value = it?.priceRange ?? '';
  form.menus.value = (it?.menus || []).join('\n');
  state.formPhotos = (it?.photos || []).map((url) => ({ url }));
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
    if (state.editingId) { toast('같은 제품으로 보이는 템이 이미 있어요. 이름을 바꿔 주세요.'); return; }
    checkDup(); toast('같은 제품이 이미 있어요. 불러와서 이어서 하세요.'); return;
  }
  if (state.formPhotos.some((p) => p.uploading)) { toast('사진 업로드가 끝날 때까지 기다려 주세요.'); return; }

  const shops = collectForm().shops;
  const dd = dedupeLists(listLines(form.pros.value), listLines(form.cons.value));
  if (dd.dropped) toast(`장단점에서 비슷하게 반복된 ${dd.dropped}개는 빼고 등록했어요.`);

  const data = {
    name,
    verdict: state.formVerdict,
    category: form.category.value || '기타',
    sub: subNames(form.category.value) ? $('#subSelect').value : '',
    pros: dd.pros,
    cons: dd.cons,
    shops,
    photos: state.formPhotos.filter((p) => p.url).map((p) => p.url),
    sourceBy: form.sourceBy.value.trim(),
    sourceUrl: form.sourceUrl.value.trim(),
    memo: form.memo.value.trim(),
    region: CHINA_APP ? form.region.value.trim().slice(0, 30) : '',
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

// 같은 코드로 두 앱을 만듦: 추천템 노트 / 중국 앱 (src/app.js 설정만 다름)
function applyApp() {
  document.body.classList.toggle('cn', CHINA_APP);
  $('#title').textContent = APP_TITLE;
  document.title = APP_TITLE;
  const link = $('#cnBtn');
  if (OTHER_APP && link) { link.href = OTHER_APP.url; link.textContent = OTHER_APP.label; } else link?.remove();
  if (CHINA_APP) {
    document.querySelector('meta[name=theme-color]').content = '#c8102e';
    document.querySelectorAll('#verdictTabs button').forEach((x) => x.classList.toggle('on', x.dataset.v === state.verdict));
    $('#emptyTitle').textContent = '아직 모은 위시템이 없어요';
    $('#emptySub').textContent = '중국에서 사고 싶은 템을 모아 보세요.';
  }
}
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
// 새로고침해도 보던 곳(탭·분류·검색·정렬·스크롤) 그대로 유지
const VIEW_KEY = 'view_' + (CHINA_APP ? 'cn' : 'rv');
const VIEW_FIELDS = ['zone', 'verdict', 'category', 'sub', 'own', 'search', 'sort'];
let viewScroll = 0;
try {
  const v = JSON.parse(store.get(VIEW_KEY) || '{}');
  VIEW_FIELDS.forEach((k) => { if (typeof v[k] === 'string' && k in state) state[k] = v[k]; });
  viewScroll = Number(v.y) || 0;
  $('#search').value = state.search;
  $('#own').value = state.own;
  $('#sort').value = state.sort;
  document.querySelectorAll('#verdictTabs button').forEach((x) => x.classList.toggle('on', x.dataset.v === state.verdict));
  if ('zone' in state) {
    document.querySelectorAll('#zoneTabs button').forEach((x) => x.classList.toggle('on', x.dataset.z === state.zone));
    $('#verdictTabs').hidden = state.zone === 'place';
  }
} catch { /* 복원 못 해도 동작 */ }
const saveView = () => {
  const o = { y: Math.round(window.scrollY) };
  VIEW_FIELDS.forEach((k) => { if (k in state) o[k] = state[k]; });
  store.set(VIEW_KEY, JSON.stringify(o));
};
let viewTimer = 0;
const saveViewSoon = () => { clearTimeout(viewTimer); viewTimer = setTimeout(saveView, 150); };
['click', 'input', 'change'].forEach((t) => document.addEventListener(t, saveViewSoon, true));
window.addEventListener('scroll', saveViewSoon, { passive: true });
window.addEventListener('pagehide', saveView);
{
  const baseRender = render;
  let scrolled = !viewScroll;
  render = function () {
    baseRender();
    if (!scrolled && state.items.length) { scrolled = true; requestAnimationFrame(() => window.scrollTo(0, viewScroll)); }
  };
}

$('#grid').addEventListener('click', (e) => {
  const c = e.target.closest('.card');
  if (c) openDetail(c.dataset.id);
});

const openSurvey = setupSurvey({
  getItems: () => state.items.filter((i) => !!i.china === state.china),
  esc, thumb, icon, openDetail,
});
$('#surveyBtn').addEventListener('click', () => {
  if (!state.items.some((i) => !!i.china === state.china)) { toast('먼저 템을 등록해 주세요.'); return; }
  openSurvey();
});

applyApp();
render();
showRate();
