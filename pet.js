// 펫 그림, 상점 물건, 돌보기와 성장 규칙

import { BODYS, BREEDS, HEAD, bodyMarks, cleanLook, fur, tailOf } from './breeds.js';

export const KIND = { dog: '강아지', cat: '고양이' };

// ── 성장 ── 교류 점수가 차면 다음 단계로 자란다. size 전체 크기, body 몸 비율, head 머리 비율
export const STAGES = [
  { name: '아기', need: 0, size: .8, body: .62, head: 1.1 }, { name: '꼬마', need: 150, size: .93, body: .7, head: 1.1 },
  { name: '청소년', need: 500, size: 1.05, body: .77, head: 1.1 }, { name: '어른', need: 1200, size: 1.17, body: .84, head: 1.1 },
];
export const stageOf = pts => STAGES.reduce((s, x, i) => pts >= x.need ? i : s, 0);
// 한 번의 쉬는 시간에 얻을 수 있는 점수
export const CARE = { pat: 10, toy: 15, snacks: 3, gift: 10 };   // gift: 가게에서 이만큼 쓸 때마다 1점

// ── 펫 그림 ── 바닥은 y=170. 머리는 (0,0)을 중심으로 그려 자세마다 옮겨 붙인다. pixel.js가 격자에 찍어 도트 그림으로 만든다
const BODY = {
  stand: 'M44 106C44 84 62 79 88 80 112 80 134 84 136 106 138 130 124 142 104 142H70C52 142 44 128 44 106Z',
  sit: 'M100 82C124 82 139 116 139 144 139 164 124 170 100 170 76 170 61 164 61 144 61 116 76 82 100 82Z',
  sleep: 'M36 148C36 118 70 106 108 107 150 108 168 130 166 152 164 168 140 172 100 172 58 172 36 168 36 148Z',
};
export const DEFS = `<defs>${Object.entries(BODY).map(([k, d]) => `<clipPath id="cb-${k}"><path d="${d}"/></clipPath>`).join('')}<clipPath id="cr-stand"><rect x="58" y="70" width="62" height="80"/></clipPath><clipPath id="cr-sit"><rect x="50" y="90" width="100" height="58"/></clipPath><clipPath id="cr-sleep"><rect x="92" y="98" width="52" height="80"/></clipPath><clipPath id="cb-head"><ellipse rx="42" ry="37"/></clipPath></defs>`;
const line = (d, w, c, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const leg = (x, c, far, a, drop, up) => { const y = c.point ? 148 : 159; return `<g transform="rotate(${a} ${x + 8} ${130 + drop})"><rect x="${x}" y="${122 + drop}" width="17" height="${48 - drop}" rx="7" fill="${up || (far ? c.s : c.m)}"/><path d="M${x} ${y}H${x + 17}V163C${x + 17} 172 ${x} 172 ${x} 163Z" fill="${c.p}"/></g>`; };

export const VB = [-8, -42, 216, 216];
// 한 장면을 겹(뒤에서 앞으로)으로 나눠 돌려준다. t 꼬리 각도, a 다리 각도, back 뒷모습
export function petParts(o, { t = 0, a = 0, back = false } = {}) {
  const { stage = 0, wear = [], pose = 'sit' } = o, { breed: b, coat, eye } = cleanLook(o), c = BREEDS[b].coats[coat], h = HEAD[b], B = BODYS[b], S = STAGES[stage] || STAGES[0], dog = BREEDS[b].kind === 'dog';
  const base = pose === 'sleep' ? 'sleep' : ['walk', 'eat', 'play', 'stand'].includes(pose) ? 'stand' : 'sit';
  const W = wear.map(id => WEAR[id]).filter(Boolean), cloth = W.find(w => w.cloth), neck = W.find(w => w.neck);
  const dress = cloth ? `<g clip-path="url(#cb-${base})"><g clip-path="url(#cr-${base})">${cloth.cloth(base)}</g></g>` : '', over = cloth?.over?.(base) || '';
  const marks = `<g clip-path="url(#cb-${base})">${bodyMarks(b, c, base)}</g>`, hair = fur(b, c, base), legc = B.collar ? c.l : '', sock = c.point ? 146 : 160;
  const drop = base === 'stand' ? B.drop : 0, sk = base === 'sit' ? B.sit : 1, low = x => x && (drop ? `<g transform="translate(0 ${drop})">${x}</g>` : sk !== 1 ? `<g transform="translate(0 ${170 * (1 - sk)}) scale(1 ${sk})">${x}</g>` : x), Yd = y => 170 - (170 - y) * sk + drop;
  const fat = B.bulk ? 1.06 : B.slim ? .95 : 1, wide = (x, cx) => fat === 1 ? x : `<g transform="translate(${cx * (1 - fat)} 0) scale(${fat} 1)">${x}</g>`;
  let tail = tailOf(b, c, base), body, front = '', H, N, piv;
  const under = hair && !B.long ? hair : '', top = hair && B.long ? hair : '';
  if (base === 'stand') {
    piv = '50 104';
    body = [`${leg(68, c, 1, -a, drop, legc && c.s)}${leg(114, c, 1, a, drop, legc && c.s)}`, `${low(`${under}<path d="${BODY.stand}" fill="${c.m}"/><path d="M56 132C76 143 108 143 126 130 108 127 78 127 56 132Z" fill="${b === 'siam' ? c.s : c.l}"/>${marks}${top}${dress}`)}${leg(52, c, 0, a, drop, legc)}${leg(100, c, 0, -a, drop, legc)}`];
    H = pose === 'eat' ? [152, 122 + drop * .4] : [140, 70 + drop]; N = [136, 104 + drop, .82];
  } else if (base === 'sit') {
    piv = '132 160'; const f = legc || c.m;
    body = [low(`<ellipse cx="70" cy="163" rx="16" ry="8" fill="${legc || c.point ? c.p : c.s}"/><ellipse cx="130" cy="163" rx="16" ry="8" fill="${legc || c.point ? c.p : c.s}"/>${under}${wide(`<path d="${BODY.sit}" fill="${c.m}"/>`, 100)}${back ? '' : `<ellipse cx="100" cy="126" rx="21" ry="30" fill="${c.l}"/>`}${marks}${back ? '' : top}${dress}${back ? '' : `<rect x="79" y="136" width="18" height="34" rx="7" fill="${f}"/><rect x="103" y="136" width="18" height="34" rx="7" fill="${f}"/><path d="M79 ${sock}H97V170H79ZM103 ${sock}H121V170H103Z" fill="${c.p}"/>`}`)];
    H = [100, Yd(60)]; N = [100, Yd(99), 1];
  } else {
    piv = '100 170'; tail = '';
    body = [`${under}<path d="${BODY.sleep}" fill="${c.m}"/><path d="M50 164C80 174 130 174 156 160 130 160 84 158 50 164Z" fill="${c.s}"/>${marks}${top}${dress}`];
    front = B.tail === 'stub' || B.tail === 'curl' ? '' : line(dog ? 'M158 156C148 168 130 170 116 166' : 'M162 154C152 172 116 174 94 166', { bush: 20, slim: 10, plume: 18, flag: 17 }[B.tail] || 13, b === 'siam' ? c.d : c.s) + (B.tail === 'plume' ? line('M126 169 116 166', 17, c.l) : ''); H = [62, 138]; N = null;
  }
  const k = S.body, lift = 37 * S.head * (1 - k) * .62, hs = S.head * (base === 'sleep' ? .95 : 1);
  const at = [100 + (H[0] - 100) * k, 170 + (H[1] - 170) * k - lift * (base === 'sleep' ? .4 : 1)], small = x => x && `<g transform="translate(${100 - 100 * k} ${170 - 170 * k}) scale(${k})">${x}</g>`;
  return {
    layers: [small(tail && `<g transform="rotate(${t} ${piv})">${low(tail)}</g>`), ...body.map(small), small(front), small(over && low(over)), small(neck && N && !back ? `<g transform="translate(${N[0]} ${N[1]}) scale(${N[2]})">${neck.neck}</g>` : '')].filter(Boolean),
    head: `<g transform="translate(${at[0]} ${at[1]}) scale(${hs})">${h.draw(c, back)}${W.filter(w => !back || w.slot === 'head').map(w => w.head || '').join('')}</g>`,
    face: { x: at[0], y: at[1], s: hs, dog, dark: !!c.dark, point: !!c.point, deep: ['frenchie', 'collie'].includes(b) && !!c.dark, ex: h.ex, r: h.r, wide: !!h.wide, eye, glass: W.find(w => w.glass)?.glass },
  };
}

// ── 입을 것 ── slot이 같은 것은 하나만 입는다
const bow = (x, y, r, a, b) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0C-8-14-24-14-24-2-24 12-8 12 0 0Z" fill="${a}"/><path d="M0 0C8-14 24-14 24-2 24 12 8 12 0 0Z" fill="${a}"/><path d="M-20-3Q-10 0-3 0M20-3Q10 0 3 0" stroke="${b}" stroke-width="2.500" fill="none" stroke-linecap="round"/><circle r="5.500" fill="${b}"/></g>`;
const bands = (base, c, w, gap) => Array.from({ length: 12 }, (_, i) => base === 'sit' ? `<rect x="40" y="${84 + i * gap}" width="120" height="${w}" fill="${c}"/>` : `<rect x="${50 + i * gap}" y="70" width="${w}" height="110" fill="${c}"/>`).join('');
const fill = c => `<rect x="30" y="60" width="150" height="120" fill="${c}"/>`;
const WEAR = {
  'd-bandana': { slot: 'neck', neck: '<path d="M-31-9Q0 9 31-9L27 1Q0 17-27 1Z" fill="#c93640"/><path d="M-25 1Q0 14 25 1L0 33Z" fill="#e5484d"/><g fill="#fff"><circle cx="-9" cy="11" r="2.300"/><circle cx="9" cy="11" r="2.300"/><circle cy="21" r="2.300"/></g>' },
  'd-ribbon': { slot: 'head', head: bow(27, -32, 22, '#ff8fb1', '#e2628a') },
  'd-straw': { slot: 'head', head: '<ellipse cy="-27" rx="52" ry="10" fill="#e3b55a"/><path d="M-29-29C-29-60 29-60 29-29 14-22-14-22-29-29Z" fill="#f3cd78"/><path d="M-29-36C-14-28 14-28 29-36V-28C14-21-14-21-29-28Z" fill="#4f8fd0"/>' },
  'd-glasses': { slot: 'eyes', glass: '#7a2f2f' },
  'd-knit': { slot: 'body', cloth: b => fill('#4a7fc1') + bands(b, '#fff', 5, 14) },
  'd-rain': { slot: 'body', cloth: b => fill('#ffd23e') + (b === 'sit' ? '<path d="M100 88V150" stroke="#e0a912" stroke-width="3"/>' : '<path d="M112 70V180" stroke="#e0a912" stroke-width="4"/>'), over: b => b === 'sit' ? '<g fill="#fff" stroke="#e0a912" stroke-width="1.500"><circle cx="107" cy="118" r="3.500"/><circle cx="107" cy="131" r="3.500"/></g>' : '' },
  'c-bell': { slot: 'neck', neck: '<path d="M-29-7Q0 11 29-7" fill="none" stroke="#e5484d" stroke-width="8" stroke-linecap="round"/><circle cy="10" r="8.500" fill="#ffcf3f"/><path d="M-8 9H8" stroke="#c78e13" stroke-width="2"/><circle cy="13.500" r="2" fill="#8a5f07"/>' },
  'c-ribbon': { slot: 'head', head: bow(0, -36, 0, '#a98be8', '#7f5fcb') },
  'c-party': { slot: 'head', head: '<path d="M-20-31 0-80 20-31C8-25-8-25-20-31Z" fill="#5a6fd6"/><g fill="#ffe38a"><circle cx="-6" cy="-40" r="3"/><circle cx="7" cy="-46" r="3"/><circle cx="-1" cy="-56" r="2.500"/></g><circle cy="-80" r="7" fill="#ffd23e"/>' },
  'c-glasses': { slot: 'eyes', glass: '#d9a21b' },
  'c-sailor': { slot: 'neck', neck: '<path d="M-36-10Q0 8 36-10L32 12 8 7 0 14-8 7-32 12Z" fill="#fff"/><path d="M-32 6-9 2 0 9 9 2 32 6" fill="none" stroke="#33589c" stroke-width="3"/><path d="M0 12-13 30-2 26 0 31 2 26 13 30Z" fill="#e5484d"/>' },
  'c-bee': { slot: 'body', cloth: b => fill('#ffcf3f') + bands(b, '#4a3a2c', 8, 19), over: b => b === 'stand' ? '<g fill="#e9f5ff" stroke="#b9d4e8" stroke-width="1.500" opacity=".92"><ellipse cx="84" cy="66" rx="11" ry="20" transform="rotate(-24 84 66)"/><ellipse cx="100" cy="68" rx="10" ry="17" transform="rotate(14 100 68)"/></g>' : b === 'sit' ? '<g fill="#e9f5ff" stroke="#b9d4e8" stroke-width="1.500" opacity=".92"><ellipse cx="50" cy="112" rx="11" ry="21" transform="rotate(-58 50 112)"/><ellipse cx="150" cy="112" rx="11" ry="21" transform="rotate(58 150 112)"/></g>' : '' },
};

// ── 가구와 상점 물건 그림 ── vb: 그림 크기, w: 방에서의 너비, seat: 펫이 올라앉는 높이
const cushion = (a, b, c) => `<ellipse cx="80" cy="54" rx="78" ry="17" fill="${b}"/><path d="M4 42C4 22 40 14 80 14S156 22 156 42 122 64 80 64 4 60 4 42Z" fill="${a}"/><ellipse cx="80" cy="36" rx="56" ry="13" fill="${c}"/><path d="M80 32v8M76 36h8" stroke="${b}" stroke-width="2.500" stroke-linecap="round"/>`;
const cake = (a, b, top) => `<ellipse cx="32" cy="54" rx="27" ry="6" fill="#dfe5ee"/><path d="M10 30H54V48C54 56 10 56 10 48Z" fill="${a}"/><path d="M10 30C10 20 54 20 54 30V35C50 41 46 41 43 35 39 43 34 43 31 35 27 42 22 42 19 35 16 40 12 39 10 35Z" fill="${b}"/>${top}`;
// dx: 펫이 누울 때 가운데에서 옆으로 비키는 정도
const cush = (name, a, b, c) => ({ name, price: 60, w: 1.12, seat: .2, vb: '0 0 160 72', art: cushion(a, b, c) });
const CUSHIONS = { sky: ['하늘 방석', '#a9cdec', '#7fa9d0', '#d8eafa'], sun: ['노란 방석', '#f7d774', '#dcb344', '#fdf0c0'], leaf: ['연두 방석', '#b5d99a', '#8cb96e', '#e0f2d2'] };
export const FURN = {
  wardrobe: { name: '옷장', w: .98, vb: '0 0 120 176', art: '<rect x="10" y="164" width="12" height="12" rx="3" fill="#8a5b36"/><rect x="98" y="164" width="12" height="12" rx="3" fill="#8a5b36"/><rect x="4" y="10" width="112" height="158" rx="9" fill="#c98d55"/><rect y="4" width="120" height="13" rx="6" fill="#dba468"/><rect x="11" y="24" width="47" height="100" rx="5" fill="#e2b079"/><rect x="62" y="24" width="47" height="100" rx="5" fill="#e2b079"/><rect x="18" y="32" width="33" height="84" rx="4" fill="#d59f64"/><rect x="69" y="32" width="33" height="84" rx="4" fill="#d59f64"/><circle cx="53" cy="78" r="3" fill="#7a4d2b"/><circle cx="67" cy="78" r="3" fill="#7a4d2b"/><rect x="11" y="130" width="98" height="30" rx="5" fill="#e2b079"/><rect x="48" y="142" width="24" height="5" rx="2.500" fill="#7a4d2b"/>' },
  food: { name: '밥그릇', w: .44, vb: '0 0 90 52', art: '<g class="kibble"><ellipse cx="45" cy="16" rx="30" ry="11" fill="#9c6437"/><g fill="#b87c49"><circle cx="30" cy="12" r="5"/><circle cx="43" cy="8" r="5.500"/><circle cx="57" cy="11" r="5"/><circle cx="36" cy="17" r="5"/><circle cx="51" cy="17" r="5"/></g></g><path d="M9 17C9 27 81 27 81 17L88 44C89 53 1 53 2 44Z" fill="#ef6f6c"/><path d="M4 38C20 47 70 47 86 38L88 44C89 53 1 53 2 44Z" fill="#d9534f"/><path d="M38 34c-6-5-1-11 3-7l4 3 4-3c4-4 9 2 3 7l-7 6Z" fill="#fff"/>' },
  water: { name: '물그릇', w: .4, vb: '0 0 90 52', art: '<ellipse cx="45" cy="17" rx="36" ry="9" fill="#3f78b5"/><ellipse cx="45" cy="18" rx="32" ry="6.500" fill="#a9dcf7"/><path d="M28 17q8-3 15 0" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M9 17C9 29 81 29 81 17L88 44C89 53 1 53 2 44Z" fill="#5b9bd8"/><path d="M4 38C20 47 70 47 86 38L88 44C89 53 1 53 2 44Z" fill="#4584c2"/><path d="M45 30c5 6 6 8 6 10a6 6 0 0 1-12 0c0-2 1-4 6-10Z" fill="#fff"/>' },
  bed: { name: '방석', w: 1.12, seat: .2, vb: '0 0 160 72', art: cushion('#f3b8c4', '#dd8fa0', '#fbdbe1') },
};
const HOMES = {
  ...Object.fromEntries(['d', 'c'].flatMap(k => Object.entries(CUSHIONS).map(([id, x]) => [k + '-' + id, cush(...x)]))),
  'd-bed': { name: '포근한 침대', price: 150, w: 1.3, seat: .22, vb: '0 0 170 84', art: '<path d="M6 40C6 6 40 2 85 2S164 6 164 40V62C164 80 6 80 6 62Z" fill="#7d9cc9"/><ellipse cx="85" cy="44" rx="62" ry="20" fill="#f4ead8"/><path d="M6 46C22 72 148 72 164 46V64C164 84 6 84 6 64Z" fill="#93b0d9"/><path d="M85 66l-5-4c-4-4 1-8 5-4 4-4 9 0 5 4Z" fill="#fff"/>' },
  'd-tent': { name: '티피 텐트', price: 300, w: 1.25, seat: .06, vb: '0 0 170 190', art: '<path d="M78 12 66 0M92 12 104 0M85 14V0" stroke="#a8743f" stroke-width="6" stroke-linecap="round"/><path d="M85 8 164 184H6Z" fill="#f7efe0"/><path d="M85 8 6 184H40Z" fill="#e8dcc4"/><path d="M85 70 124 184H46Z" fill="#5d4c40"/><path d="M85 70 46 184H30C52 150 72 110 85 70ZM85 70 124 184H140C118 150 98 110 85 70Z" fill="#ef8f6b"/><path d="M48 92 66 78 85 90 104 78 122 92" stroke="#ef8f6b" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>' },
  'd-house': { name: '빨간 지붕 집', price: 450, w: 1.38, seat: .05, vb: '0 0 180 180', art: '<rect x="22" y="72" width="136" height="104" rx="4" fill="#e7bd84"/><path d="M22 98H158M22 124H158M22 150H158" stroke="#d3a467" stroke-width="3"/><path d="M52 176V128C52 84 128 84 128 128V176Z" fill="#54402f"/><path d="M90 6 176 76C180 82 172 90 164 86L90 30 16 86C8 90 0 82 4 76Z" fill="#d9534f"/><path d="M90 30 164 86 158 88V84L90 36 22 84V88L16 86Z" fill="#b93f3c"/><rect x="66" y="58" width="48" height="20" rx="5" fill="#fff6e6"/><path d="M76 68h28" stroke="#c98d55" stroke-width="4" stroke-linecap="round"/>' },
  'c-basket': { name: '바구니 침대', price: 150, w: 1.25, seat: .24, vb: '0 0 170 84', art: '<path d="M8 36C8 12 162 12 162 36L150 72C146 84 24 84 20 72Z" fill="#cf9a5c"/><ellipse cx="85" cy="34" rx="68" ry="16" fill="#fff1dc"/><path d="M12 48C40 62 130 62 158 48M16 62C44 74 126 74 154 62" stroke="#b27c40" stroke-width="4" fill="none"/><path d="M36 52 40 78M60 57 62 81M85 58V82M110 57 108 81M134 52 130 78" stroke="#b27c40" stroke-width="4"/>' },
  'c-cave': { name: '숨숨집', price: 300, w: 1.3, seat: .08, vb: '0 0 170 150', art: '<path d="M28 44 36 8C38 2 46 4 50 10L66 26ZM142 44 134 8C132 2 124 4 120 10L104 26Z" fill="#a9a3c9"/><path d="M85 16C140 16 164 60 164 102 164 136 140 148 85 148S6 136 6 102C6 60 30 16 85 16Z" fill="#bdb8da"/><path d="M85 60C116 60 130 84 130 108 130 134 112 142 85 142S40 134 40 108C40 84 54 60 85 60Z" fill="#4b4663"/><ellipse cx="85" cy="134" rx="44" ry="11" fill="#fbdbe1"/>' },
  'c-tower': { name: '캣타워', price: 450, w: 1.3, seat: .93, dx: .01, vb: '0 0 160 210', art: '<rect x="6" y="194" width="148" height="16" rx="7" fill="#b98c5e"/><rect x="104" y="24" width="20" height="172" fill="#e6cfa8"/><path d="M104 40h20M104 54h20M104 68h20M104 126h20M104 140h20M104 154h20M104 168h20" stroke="#cfb184" stroke-width="4"/><rect x="24" y="106" width="18" height="90" fill="#e6cfa8"/><path d="M26 124h13M26 138h13M26 152h13M26 166h13" stroke="#cfb184" stroke-width="4"/><rect x="2" y="90" width="142" height="18" rx="9" fill="#8fb3d9"/><rect x="82" y="8" width="76" height="20" rx="10" fill="#8fb3d9"/><path d="M148 28V52" stroke="#a77" stroke-width="2.500"/><circle cx="148" cy="57" r="7" fill="#ef6f6c"/>' },
};
const TOYS = {
  'd-ball': { name: '테니스공', price: 60, w: .31, vb: '0 0 60 60', art: '<circle cx="30" cy="30" r="28" fill="#cfe24a"/><path d="M8 14C24 22 24 40 8 47M52 14C36 22 36 40 52 47" stroke="#fff" stroke-width="4" fill="none"/>' },
  'd-rope': { name: '밧줄', price: 90, w: .52, vb: '0 0 130 46', art: '<path d="M22 24H108" stroke="#f3e7d2" stroke-width="16"/><path d="M34 16 44 32M50 16 60 32M66 16 76 32M82 16 92 32" stroke="#4f8fd0" stroke-width="6"/><circle cx="24" cy="24" r="14" fill="#ef6f6c"/><circle cx="106" cy="24" r="14" fill="#ef6f6c"/><path d="M12 24 2 14M12 26 0 26M12 28 3 38M118 24 128 14M118 26 130 26M118 28 127 38" stroke="#f3e7d2" stroke-width="5" stroke-linecap="round"/>' },
  'd-duck': { name: '삑삑이 오리', price: 140, w: .4, vb: '0 0 120 98', art: '<path d="M8 46C18 58 34 54 48 50 66 45 102 46 106 66 108 84 90 95 60 95 26 95 4 76 8 46Z" fill="#ffd23e"/><path d="M9 62C14 84 34 95 60 95 90 95 108 84 106 66 96 82 40 88 9 62Z" fill="#f2b721"/><circle cx="80" cy="32" r="25" fill="#ffd23e"/><path d="M99 27C110 22 118 27 118 32 114 41 104 42 98 38Z" fill="#ff8a2b"/><path d="M36 62C50 54 70 58 76 66 68 82 44 82 36 62Z" fill="#f7c02c"/><circle cx="88" cy="25" r="4" fill="#23303e"/>' },
  'd-disc': { name: '원반', price: 200, w: .46, vb: '0 0 110 44', art: '<ellipse cx="55" cy="26" rx="53" ry="17" fill="#d6633a"/><ellipse cx="55" cy="21" rx="53" ry="17" fill="#ff8a5c"/><ellipse cx="55" cy="19" rx="34" ry="10" fill="none" stroke="#ffc3a6" stroke-width="4"/>' },
  'c-yarn': { name: '털실 공', price: 60, w: .3, vb: '0 0 84 62', art: '<path d="M52 54C66 64 76 52 82 58" stroke="#e2628a" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="32" cy="31" r="29" fill="#ff8fb1"/><path d="M6 24C24 16 44 20 58 38M12 48C22 38 36 40 44 56M24 4C38 8 52 18 60 30" stroke="#d94f7e" stroke-width="6" fill="none"/>' },
  'c-box': { name: '종이 상자', price: 80, w: .74, vb: '0 0 140 96', art: '<path d="M14 26 0 6 42 12ZM126 26 140 6 98 12Z" fill="#d9ae76"/><rect x="12" y="22" width="116" height="72" rx="3" fill="#c9965a"/><path d="M14 22H126V34H14Z" fill="#8d6538"/><path d="M62 34h16v26H62Z" fill="#e6c896"/><path d="M24 78h16M32 70v16" stroke="#a87a43" stroke-width="3" stroke-linecap="round"/>' },
  'c-rod': { name: '낚싯대', price: 110, w: .6, vb: '0 0 130 110', art: '<path d="M8 104 96 10" stroke="#b9804a" stroke-width="6" stroke-linecap="round"/><path d="M96 10C120 20 116 50 108 68" stroke="#8a93a5" stroke-width="5" fill="none"/><path d="M108 66C96 78 98 96 106 106 118 98 120 80 108 66Z" fill="#6cc3c0"/><path d="M108 68C102 84 104 96 106 106" stroke="#3f9a97" stroke-width="2.500" fill="none"/><circle cx="108" cy="66" r="6" fill="#ffd23e"/>' },
  'c-mouse': { name: '쥐 인형', price: 140, w: .38, vb: '0 0 116 60', art: '<path d="M24 46C6 50 2 34 12 26" stroke="#e7a5ad" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M20 52C20 22 48 12 72 18 94 24 110 42 112 48 110 56 96 56 88 56H28C22 56 20 56 20 52Z" fill="#a7afbf"/><circle cx="70" cy="18" r="13" fill="#bcc3d0"/><circle cx="70" cy="18" r="7" fill="#f2b9c0"/><circle cx="93" cy="38" r="3.500" fill="#2b2530"/><circle cx="111" cy="48" r="4" fill="#ee8a91"/>' },
};
const SNACKS = {
  'd-bone': { name: '뼈다귀 껌', price: 15, love: 8, art: '<g transform="rotate(-28 32 32)"><rect x="14" y="25" width="36" height="14" fill="#f9dfae"/><g fill="#f9dfae"><circle cx="13" cy="24" r="9"/><circle cx="13" cy="40" r="9"/><circle cx="51" cy="24" r="9"/><circle cx="51" cy="40" r="9"/></g><path d="M20 36H44" stroke="#dfb878" stroke-width="3" stroke-linecap="round"/></g>' },
  'd-jerky': { name: '닭가슴살 육포', price: 25, love: 13, art: '<path d="M12 18C22 8 30 20 40 12S56 14 54 24 42 30 34 34 16 32 12 18Z" fill="#b5613a"/><path d="M8 40C18 30 28 42 38 34S56 36 54 46 42 54 32 54 10 54 8 40Z" fill="#c9744a"/><path d="M18 20 30 24M36 18 46 22M16 42 28 46M34 42 46 46" stroke="#8d4526" stroke-width="3" stroke-linecap="round"/>' },
  'd-potato': { name: '고구마 말랭이', price: 35, love: 18, art: '<path d="M8 44C4 26 24 8 46 10 60 12 60 26 50 38 38 52 14 60 8 44Z" fill="#a4476b"/><path d="M16 42C14 30 28 18 44 18 52 20 50 28 44 34 34 46 20 50 16 42Z" fill="#ffb84d"/><path d="M24 38 40 24M30 40 42 29" stroke="#ec9628" stroke-width="3" stroke-linecap="round"/>' },
  'd-cake': { name: '강아지 케이크', price: 90, love: 45, art: cake('#e9bd84', '#fff3e0', '<g transform="translate(32 17) scale(.36) rotate(-18)"><rect x="-18" y="-7" width="36" height="14" fill="#ff8f6b"/><g fill="#ff8f6b"><circle cx="-19" cy="-8" r="9"/><circle cx="-19" cy="8" r="9"/><circle cx="19" cy="-8" r="9"/><circle cx="19" cy="8" r="9"/></g></g>') },
  'c-stick': { name: '짜 먹는 참치', price: 15, love: 8, art: '<g transform="rotate(35 32 32)"><rect x="22" y="12" width="20" height="46" rx="3" fill="#ff8a6b"/><path d="M26 12H38L35 4H29Z" fill="#ffb49e"/><path d="M29 5C27-3 37-3 35 5Z" fill="#f6dcc4"/><rect x="22" y="26" width="20" height="16" fill="#fff"/><path d="M26 34q4-5 9 0l3-3v6l-3-3q-5 5-9 0Z" fill="#4f8fd0"/></g>' },
  'c-treat': { name: '북어 트릿', price: 25, love: 13, art: '<g fill="#f0c98a"><path d="M6 24C14 12 30 12 38 22L48 14V34L38 27C30 37 14 36 6 24Z"/><path d="M16 46C24 36 38 36 45 44L55 37V56L45 50C38 58 24 57 16 46Z"/></g><circle cx="15" cy="23" r="2.200" fill="#8a5f2c"/><circle cx="24" cy="45" r="2.200" fill="#8a5f2c"/>' },
  'c-tuna': { name: '참치 캔', price: 35, love: 18, art: '<path d="M6 26V44C6 58 58 58 58 44V26Z" fill="#7fa9d6"/><path d="M6 32C14 44 50 44 58 32V42C50 54 14 54 6 42Z" fill="#fff"/><ellipse cx="32" cy="25" rx="26" ry="10" fill="#c8d2df"/><ellipse cx="32" cy="24" rx="21" ry="7.500" fill="#f2a48f"/><path d="M20 23q6-4 11 0M31 27q6-4 11 0" stroke="#d97d66" stroke-width="2.500" fill="none" stroke-linecap="round"/>' },
  'c-cake': { name: '고양이 케이크', price: 90, love: 45, art: cake('#f2b3bf', '#fff', '<path d="M18 16C24 8 36 8 42 15L50 9V23L42 18C36 25 24 24 18 16Z" fill="#7fb6e6"/><circle cx="25" cy="15" r="1.800" fill="#23303e"/>') },
};
const W = (id, name, price) => [id, { name, price, type: 'wear', slot: WEAR[id].slot }];
export const GOODS = Object.fromEntries([
  ...Object.entries(SNACKS).map(([k, x]) => [k, { ...x, vb: '0 0 64 64', type: 'snack', w: .54 }]),
  ...Object.entries(HOMES).map(([k, x]) => [k, { ...x, type: 'home' }]),
  ...Object.entries(TOYS).map(([k, x]) => [k, { ...x, type: 'toy' }]),
  W('d-knit', '줄무늬 니트', 160), W('d-rain', '노란 우비', 200), W('d-bandana', '빨간 반다나', 50), W('d-ribbon', '분홍 리본', 60), W('d-straw', '밀짚모자', 80), W('d-glasses', '뿔테 안경', 90),
  W('c-bee', '꿀벌 옷', 200), W('c-sailor', '세일러 칼라', 160), W('c-bell', '방울 목걸이', 50), W('c-ribbon', '보라 리본', 60), W('c-party', '별 고깔', 80), W('c-glasses', '금테 안경', 90),
]);
export const goodsFor = (kind, type) => Object.keys(GOODS).filter(k => k[0] === kind[0] && GOODS[k].type === type);

// ── 혼자 있을 때의 행동 ── 시간에서 정해지므로 룸의 친구에게도 같은 모습으로 보인다
const rnd = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const SLOT = 24;
export function plan(v, t, pet, home) {
  const seed = pet.kind + pet.seed;
  // 놓아 둔 방석과 집 가운데 하나를 골라 잔다. 한 번 잠들면 그 낮잠이 끝날 때까지 같은 자리다
  const nap = k => { const b = home.beds[Math.floor(rnd(seed + 'bed' + k) * home.beds.length)]; return { act: 'sleep', x: b.x, y: b.y, bed: b.id, seat: true, key: ['bed', b.id, b.x, b.y].join(':') }; };
  if (v.kind === 'end') return v.since < 60 ? { act: 'happy', x: 50, y: .5, key: 'end' } : nap('end');
  if ((v.kind === 'class' && !v.on) || v.idle) return { act: 'sit', x: 58, y: .5, key: 'wait' };
  if (v.kind === 'rest' && v.since != null && v.since < 32) return { act: 'eat', x: home.food.x, y: home.food.y, bowl: true, key: 'eat' + v.next };
  const n = Math.floor(t / SLOT), r = rnd(seed + n), spot = { x: 14 + rnd(seed + 'x' + n) * 72, y: .38 + rnd(seed + 'y' + n) * .34 };
  if (v.kind === 'rest') return r < .55 ? { act: 'sit', x: 42 + rnd(seed + 'x' + n) * 22, y: .48, key: 'r' + n } : { ...solo(home, r, spot, seed), key: 'r' + n };
  if (rnd(seed + 'nap' + Math.floor(n / 4)) < .36) return nap(Math.floor(n / 4));
  if (r < .34) return { act: 'sit', ...spot, key: 's' + n };
  if (r < .82) return { ...solo(home, r, spot, seed), key: 'p' + n };
  return { act: 'walk', ...spot, x2: 14 + rnd(seed + 'z' + n) * 72, key: 'w' + n };
}
// 꺼내 둔 장난감마다 노는 모습이 다르다. 장난감이 없으면 어디선가 공이나 털실을 물어 온다. 가끔 꼬리를 물거나 나비를 쫓는다
function solo(home, r, spot, seed) {
  const mid = { x: Math.min(78, Math.max(24, spot.x)), y: spot.y }, k = Math.floor(r * 9973) % (home.toys.length + 3);
  if (k === 0) return { act: 'spin', ...mid };
  if (k === 1) return { act: 'fly', ...mid, y: .55 };
  const t = home.toys[k - 2] || home.toys[0];
  return t ? { act: 'play', x: t.x, y: t.y, toy: t.id } : { act: 'play', ...mid, toy: seed.startsWith('cat') ? 'c-yarn' : 'd-ball' };
}
export const HOME0 = { wardrobe: { x: 12, y: .03 }, food: { x: 31, y: .1 }, water: { x: 41, y: .13 }, bed: { x: 85, y: .3 } };
