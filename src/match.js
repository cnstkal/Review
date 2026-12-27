// 맞춤 추천: 설문 답과 저장한 템의 장단점 글을 맞춰 봄 (AI·서버 없이 기기 안에서 계산)
// 장점 칸에 있는 말이면 그 항목이 '좋은' 것, 단점 칸에 있으면 '나쁜' 것으로 봄
// 예) 장점 "건조하지 않음" → 보습 좋음 / 단점 "촉촉하지 않음" → 보습 나쁨

// [id, 좋은 점 이름, 피하고 싶은 점 이름, 찾을 단어]
const VALUE = ['value', '가성비·용량', '비싸거나 양이 적음', /가성비|저렴|비싸|비쌈|비쌌|(^|\s)(싸|싼)|가격|용량|헤프|양이|(^|\s)양\s/];

const BEAUTY_TRAITS = [
  ['moist', '촉촉함·보습', '건조함·당김', /촉촉|보습|수분|건조|당김|당겨/],
  ['oil', '보송함·유분 잡기', '번들거림', /보송|번들|유분|기름|피지|지성/],
  ['mild', '순함·저자극', '자극·트러블', /자극|순함|순해|순한|따가|따갑|트러블|민감|뒤집|여드름|좁쌀|눈시림|눈\s?시/],
  ['light', '산뜻함·안 끈적임', '끈적임·답답함', /끈적|산뜻|가벼|가볍|무거|답답|흡수/],
  ['last', '지속력', '금방 지워지거나 번짐', /지속|오래\s?(감|가)|무너|지워|유지|번짐|번지|묻어/],
  ['color', '발색·색감', '색이 아쉬움', /발색|색감|색상|컬러|착색|톤|색이/],
  ['apply', '발림성·밀착', '뭉침·들뜸', /밀착|발림|발리|뭉침|뭉쳐|뭉치|들뜸|들떠|각질|끼임/],
  ['cover', '커버력', '커버 안 됨', /커버|잡티|모공|가려|가림/],
  ['calm', '진정', '붉어짐', /진정|붉|홍조/],
  ['cast', '백탁 없음', '백탁', /백탁|허옇|하얗게/],
  ['scent', '향', '향이 별로', /향(?!상)|냄새/],
  VALUE,
];

const FOOD_TRAITS = [
  ['taste', '맛', '맛이 별로', /맛있|맛남|맛없|맛이|존맛|풍미|고소|감칠/],
  ['sweet', '단맛', '단맛이 안 맞음', /달달|달콤|달아|달고|단맛|안\s?단|덜\s?단|너무\s?단|당도/],
  ['spicy', '맵기', '맵기가 안 맞음', /맵|매운|매움|매콤|얼얼/],
  ['salty', '간(짠맛)', '짜거나 싱거움', /짠|짜고|짜서|(^|\s)짜|짭|간이|싱거|나트륨/],
  ['texture', '식감', '식감이 별로', /식감|바삭|쫄깃|쫀득|부드|눅눅|딱딱|질김|질겨|촉촉/],
  ['greasy', '담백·깔끔함', '느끼함·물림', /느끼|담백|깔끔|물림|물려|기름/],
  ['smell', '향', '냄새·잡내', /향(?!상)|냄새|잡내|비린|비려/],
  ['easy', '간편함', '번거로움', /간편|편해|편함|편리|조리|번거|귀찮/],
  VALUE,
];

const OTHER_TRAITS = [
  ['comfort', '착용감·핏', '불편함·핏', /착용|편안|불편|핏|사이즈|까끌/],
  ['durable', '튼튼함', '약하거나 잘 망가짐', /내구|튼튼|고장|망가|찢|보풀|늘어|약함|약해/],
  ['design', '디자인', '디자인이 별로', /디자인|예쁘|예쁨|예뻐|이쁘|이쁨|이뻐|귀여|귀엽|색감|색상|촌스/],
  ['power', '성능·효과', '성능이 아쉬움', /성능|효과|세정|흡입|충전|배터리|잘\s?(됨|돼|닦|지워)/],
  ['easy', '편리함·휴대', '무겁거나 번거로움', /간편|편리|편해|편함|휴대|가벼|가볍|무거|번거|귀찮|세척/],
  ['noise', '조용함', '소음', /소음|시끄|조용/],
  ['scent', '향', '냄새가 별로', /향(?!상)|냄새/],
  VALUE,
];

const traitsFor = (cat) => (cat === '화장품' ? BEAUTY_TRAITS : cat === '식품' ? FOOD_TRAITS : OTHER_TRAITS);

const hitLines = (item, side, id) => {
  const t = traitsFor(item.category).find((x) => x[0] === id);
  return t ? (item[side] || []).filter((s) => t[3].test(s)) : [];
};

// 설문에 보여 줄 선택지: 지금 고를 수 있는 템의 장단점에 실제로 나온 것만 (side: 'pros' | 'cons')
export function traitOptions(items, side) {
  const found = new Map();
  for (const it of items) {
    for (const [id, good, bad, re] of traitsFor(it.category)) {
      if (!(it[side] || []).some((s) => re.test(s))) continue;
      const o = found.get(id) || { id, label: side === 'pros' ? good : bad, count: 0 };
      o.count++;
      found.set(id, o);
    }
  }
  return [...found.values()].sort((a, b) => b.count - a.count);
}

const lowest = (it) => {
  const p = (it.shops || []).map((s) => s.price).filter((n) => typeof n === 'number');
  return p.length ? Math.min(...p) : null;
};

// 카테고리·세부·구매 여부로 먼저 거름 (비추템은 추천하지 않음)
export function candidates(items, { category = 'all', sub = 'all', withBought = false } = {}) {
  return items.filter((it) => it.verdict !== 'not'
    && (category === 'all' || it.category === category)
    && (sub === 'all' || it.sub === sub)
    && (withBought || !it.bought));
}

// 점수: 중요하게 고른 것이 장점에 있으면 +3, 단점에 있으면 -3. 절대 싫은 단점이 있으면 아예 뺌
export function recommend(items, answers) {
  const { want = [], avoid = [], budget = 0 } = answers;
  let excluded = 0, overBudget = 0;
  const out = [];
  for (const item of candidates(items, answers)) {
    if (avoid.some((id) => hitLines(item, 'cons', id).length)) { excluded++; continue; }
    const price = lowest(item);
    if (budget && price !== null && price > budget) { overBudget++; continue; }
    const good = new Set(), bad = new Set();
    let score = item.verdict === 'rec' ? 2 : 0;
    let matched = 0;
    for (const id of want) {
      const p = hitLines(item, 'pros', id), c = hitLines(item, 'cons', id);
      if (p.length) { score += 3; matched++; p.forEach((s) => good.add(s)); }
      if (c.length) { score -= 3; c.forEach((s) => bad.add(s)); }
    }
    if (item.myRating) score += (item.myRating - 3) * 1.5;
    score += Math.min(item.pros?.length || 0, 5) * 0.2 - Math.min(item.cons?.length || 0, 5) * 0.15;
    // 고른 것과 상관없는 단점도 알고 고를 수 있게 보여 줌
    const cons = [...new Set([...bad, ...(item.cons || [])])].slice(0, Math.max(2, bad.size));
    const pros = good.size ? [...good] : (item.pros || []).slice(0, 2);
    out.push({ item, price, score, matched, total: want.length, pros, cons });
  }
  // 고른 것에 하나라도 맞는 템이 있으면 그것만 보여 줌
  const hits = out.filter((r) => r.matched > 0);
  const results = (hits.length ? hits : out).sort((a, b) => b.score - a.score || b.matched - a.matched).slice(0, 5);
  return { results, excluded, overBudget, noMatch: want.length > 0 && !hits.length };
}
