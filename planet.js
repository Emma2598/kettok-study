// 행성 공방: 코인으로 산 재료로 나만의 행성을 만든다. 그림은 구 표면을 도트로 칠해 돌린다
import { mix } from './sun.js';
// 종류(t), 색(c 바탕, k 무늬), 크기(s), 고리(r), 꾸미기(d 여러 개). price 0은 처음부터 가지고 있다
export const PARTS = {
  t: { rock: ['바위 행성', 0], ocean: ['바다 행성', 120], gas: ['가스 행성', 120], ice: ['얼음 행성', 150], lava: ['용암 행성', 180], candy: ['사탕 행성', 200] },
  // 색: 기본색은 싸고, 여러 색이 어우러진 특별한 색은 비싸다. 직접 고른 색은 #rrggbb 그대로 쓰며 한 색에 CUSTOM코인
  c: {
    sky: ['하늘', 0, '#6fb5ee'], leaf: ['새싹', 0, '#7ccb86'], clay: ['흙', 0, '#c98d63'], red: ['빨강', 30, '#e0606a'], orange: ['주황', 30, '#f09a52'], yellow: ['노랑', 30, '#f2cf5b'], blue: ['파랑', 30, '#4a6fd0'], violet: ['보라', 30, '#9a7be0'], pink: ['분홍', 30, '#f09abc'], white: ['하양', 30, '#e9effa'], gray: ['회색', 30, '#8b92a6'], coal: ['숯', 30, '#565970'],
    blossom: ['벚꽃', 200, '#ffa9c8', ['#a8527f', '#e07aa6', '#ffa9c8', '#ffd0dc', '#fff3ee']], sunset: ['노을', 220, '#ff8a6b', ['#6a2f86', '#c84f8d', '#ff8a6b', '#ffbe6b', '#ffeeb0']], sea: ['산호 바다', 220, '#35b9c6', ['#1d3f8f', '#2377bd', '#35b9c6', '#86e6c8', '#fbf3c0']], forest: ['요정 숲', 240, '#5cc98d', ['#1d4a63', '#2b8a78', '#5cc98d', '#b8e986', '#fdf7b8']], aurora: ['오로라', 280, '#4fd6c0', ['#3b2a86', '#6a55d8', '#4fd6c0', '#a4f5b4', '#f0ffe2']], galaxy: ['은하수', 300, '#8a5fe0', ['#1d1a5c', '#4a37a8', '#8a5fe0', '#e78be0', '#ffe3f4']], gold: ['황금', 350, '#ffb733', ['#8f4a1a', '#d98324', '#ffb733', '#ffe07a', '#fffbe0']], pearl: ['무지개 진주', 400, '#dcc9ff', ['#8f9be8', '#a8d4f7', '#dcc9ff', '#ffd3e6', '#fffbe8']],
  },
  a: { 1: ['첫 번째 행성', 0], 2: ['두 번째 행성', 300], 3: ['세 번째 행성', 500], 4: ['네 번째 행성', 800], 5: ['다섯 번째 행성', 1200] },   // 행성을 하나 더 만들 때 내는 자리 값
  n: { k: ['두 번째 색 칸', 100], m: ['세 번째 색 칸', 180] },
  s: { s: ['작은 별', 0, .62], m: ['보통', 80, .82], l: ['큰 별', 160, 1.04], xl: ['아주 큰 별', 300, 1.28] },
  r: { none: ['고리 없음', 0], thin: ['가는 고리', 100], wide: ['넓은 고리', 150], dust: ['별가루 고리', 180], twin: ['두 겹 고리', 220] },
  d: { star: ['반짝이', 100], moon: ['작은 달', 120], sat: ['인공위성', 150], tree: ['나무', 160], paw: ['발자국', 180], house: ['작은 집', 200], comet: ['혜성', 200] },
};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const CUSTOM = 80, isColor = x => typeof x === 'string' && /^#[0-9a-f]{6}$/.test(x);
const SLOT = ['c', 'k', 'm'], kind = s => SLOT.includes(s) ? 'c' : s, has = (s, x) => typeof x === 'string' && Object.hasOwn(PARTS[kind(s)], x);
export const colorOf = x => isColor(x) ? ['직접 고른 색', CUSTOM, x] : PARTS.c[x] || PARTS.c.sky;
export const partId = (s, x) => `p-${kind(s)}-${x}`;
export const partPrice = id => { const [p, s, x] = String(id).split('-'); return p !== 'p' || !Object.hasOwn(PARTS, s) ? 0 : s === 'c' && isColor(x) ? CUSTOM : has(s, x) ? PARTS[s][x][1] : 0; };
export const PLANET0 = { t: 'rock', c: 'sky', k: '', m: '', s: 's', r: 'none', d: [], name: '' };   // c 바탕색, k 무늬색, m 포인트 색
// 저장된 값이나 친구가 보낸 값을 형식에 맞게 다듬는다
export function cleanPlanet(p) {
  if (!p || typeof p !== 'object') return null;
  const o = {}; for (const s of ['t', 's', 'r', ...SLOT]) o[s] = has(s, p[s]) || (SLOT.includes(s) && isColor(p[s])) ? p[s] : PLANET0[s]; if (!o.k) o.m = '';
  for (const k of ['w', 'h']) if (Array.isArray(p[k]) && p[k].length === 2 && p[k].every(Number.isFinite)) o[k] = [clamp(p[k][0], .04, .96), clamp(p[k][1], .06, .92)];   // 끌어서 옮긴 자리: w 가로 화면, h 세로 화면
  return { ...o, d: Object.keys(PARTS.d).filter(x => Array.isArray(p.d) && p.d.includes(x)), name: typeof p.name === 'string' ? p.name.trim().slice(0, 10) : '' };
}
export const MOST = 5, cleanPlanets = a => (Array.isArray(a) ? a : []).slice(0, MOST).map(cleanPlanet).filter(Boolean);
// 이 행성에 들어가는 재료 가운데 아직 사지 않은 것. 색을 더하면 색 칸 값과 색 값이 함께 든다
export const missing = (p, owned, at = 0) => [...new Set([partId('a', at + 1), partId('t', p.t), ...SLOT.filter(s => p[s]).flatMap(s => [...(s === 'c' ? [] : [partId('n', s)]), partId('c', p[s])]), partId('s', p.s), partId('r', p.r), ...p.d.map(x => partId('d', x))])].filter(id => partPrice(id) && !owned[id]);
const second = p => p.k ? colorOf(p.k)[2] : mix(colorOf(p.c)[2], '#ffffff', .5);   // 색이 하나면 밝은 같은 색으로 무늬를 그린다

// ── 그림 ──
const TAU = 6.2832, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const rgb = c => c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number);
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1234567); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = q => q * q * (3 - 2 * q), a = s(x - i), b = s(y - j), c = s(z - k), m = (p, q, f) => p + (q - p) * f, L = (J, K) => m(hash(i, J, K), hash(i + 1, J, K), a); return m(m(L(j, k), L(j + 1, k), b), m(L(j, k + 1), L(j + 1, k + 1), b), c); };
const fbm = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1, y * 2.1, z * 2.1 + 7) * .29 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * .16;
const TW = 160, TH = 80, SKINS = new Map();
function skin(p) {   // 경도와 위도로 펼친 표면. 넷째 값이 1이면 스스로 빛난다
  const key = [p.t, p.c, p.k, p.m, p.d.includes('paw')].join(); let out = SKINS.get(key); if (out) return out;
  const A = colorOf(p.c)[2], B = second(p), W = '#ffffff', N = '#1c1838', C = (c, m, f) => rgb(f ? mix(c, m, f) : c), ramp = (x, c) => (colorOf(x)[3] || [mix(c ||= colorOf(x)[2], N, .34), mix(c, N, .15), c, mix(c, W, .28), mix(c, W, .6)]).map(rgb), a = ramp(p.c, A), b = p.k ? ramp(p.k, B) : ramp(B, B), e = p.m ? ramp(p.m, '') : null, M = f => e ? e[2] : f;   // e: 구름, 줄무늬, 큰 점에 칠할 포인트 색
  const holes = Array.from({ length: 17 }, (_, i) => { const y = hash(i, 3, 1) * 1.7 - .85, l = hash(i, 5, 2) * TAU, r = Math.sqrt(1 - y * y); return [Math.cos(l) * r, y, Math.sin(l) * r, .1 + hash(i, 9, 4) ** 2 * .2]; });
  out = new Uint8Array(TW * TH * 4);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const v = (j + .5) / TH * Math.PI, l = i / TW * TAU, s = Math.sin(v), x = Math.cos(l) * s, y = -Math.cos(v), z = Math.sin(l) * s, n = fbm(x * 2 + 9, y * 2 + 9, z * 2 + 9), m = fbm(x * 3 + 31, y * 3 + 17, z * 3 + 5); let c, hot = 0;
    if (p.t === 'ocean') { c = n > .56 ? b[n > .68 ? 1 : n > .6 ? 2 : 3] : n > .535 ? C('#f3e2b4') : a[n > .47 ? 3 : n > .38 ? 2 : 1]; if (Math.abs(y) > .87 + (m - .5) * .2) c = [246, 251, 255]; if (m > .625) c = e ? e[m > .67 ? 3 : 2] : [255, 255, 255]; }
    else if (p.t === 'gas') { const w = Math.sin(y * 10.5 + (n - .5) * 3.4), d = Math.hypot((((l - 4.4) % TAU + TAU) % TAU > Math.PI ? 9 : l - 4.4) * .8, (y - .32) * 2.3); c = w > .72 ? b[2] : w > .25 ? a[3] : w > -.3 ? a[2] : w > -.75 ? a[1] : b[1]; if (d < .5) c = d < .22 ? (e || b)[4] : d < .38 ? (e || b)[2] : a[4]; else if (e && w > .5 && w < .66) c = e[3]; }
    else if (p.t === 'ice') { const k = Math.abs(n - .5), q = Math.abs(m - .5); c = k < .014 ? a[1] : q < .012 ? b[2] : n > .58 ? e ? e[3] : [255, 255, 255] : n > .46 ? a[4] : a[3]; }
    else if (p.t === 'lava') { const k = Math.abs(n - .5), q = Math.abs(m - .5); c = a[n > .6 ? 2 : n > .42 ? 1 : 0].map((x, i) => x + ([23, 16, 36][i] - x) * .68); if (k < .045 || q < .018) { hot = 1; c = k < .018 || q < .007 ? e ? e[3] : C(B, '#fff6c8', .55) : b[2]; } }
    else if (p.t === 'candy') { const w = ((l * 5 / TAU + y * 1.15 + (n - .5) * .25) % 1 + 1) % 1; c = w < .42 ? a[2] : w < .5 ? a[4] : w < .92 ? e ? e[3] : [255, 250, 246] : a[4]; if (hash(Math.floor(l * 9), Math.floor(v * 9), 8) > .86 && (l * 9 % 1) < .42 && (v * 9 % 1) < .8) c = b[2]; }
    else { c = a[n > .6 ? 3 : n > .44 ? 2 : 1]; if (m > .58) c = b[m > .64 ? 2 : 1]; for (const [hx, hy, hz, r] of holes) { const d = Math.hypot(x - hx, y - hy, z - hz); if (d < r) c = d > r * .78 ? M(a[4]) : d > r * .5 ? a[1] : a[0]; } }
    if (p.d.includes('paw')) for (const L of [1.1, 4.3]) { const u = (l - L) * s, w = y + .02, D = (X, Y, rx, ry) => ((u - X) / rx) ** 2 + ((w - Y) / ry) ** 2 < 1; if (Math.abs(u) < 1 && (D(0, .15, .27, .21) || D(-.33, -.1, .1, .15) || D(-.12, -.27, .1, .15) || D(.12, -.27, .1, .15) || D(.33, -.1, .1, .15))) { c = C(p.t === 'lava' || a[2][0] + a[2][1] + a[2][2] < 330 ? '#ffd3e0' : '#3a2c56'); hot = 0; } }
    const o = (j * TW + i) * 4; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = hot;
  }
  if (SKINS.size > 40) SKINS.delete(SKINS.keys().next().value); SKINS.set(key, out); return out;
}
const BALLS = new Map(), TILT = -.34, CA = Math.cos(TILT), SA = Math.sin(TILT);
function ball(R) {   // 크기마다 구 위의 위치와 밝기를 한 번만 셈한다
  let b = BALLS.get(R); if (b) return b; const S = R * 2 + 1, L = []; 
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    if (x * x + y * y > R * R + R * .6) continue; const d = Math.min(.999, Math.hypot(x, y) / (R + .3)), z = Math.sqrt(1 - d * d), X = (x * CA + y * SA) / (R + .3), Y = (-x * SA + y * CA) / (R + .3), lit = (-x * .55 - y * .55) / R * .78 + z * .62 + (BAYER[(y + 64 & 3) * 4 + (x + 64 & 3)] / 16 - .5) * .16;
    L.push([((y + R) * S + x + R) * 4, Math.atan2(X, z) / TAU * TW, Math.floor(clamp(Math.acos(clamp(-Y, -1, 1)) / Math.PI) * (TH - .01)) * TW, lit > .86 ? 1 : lit > .42 ? 0 : lit > .12 ? -1 : lit > -.16 ? -2 : -3]);
  }
  const c = canvas(S, S), g = c.getContext('2d'); b = { c, g, L, img: g.createImageData(S, S) }; BALLS.set(R, b); return b;
}
const SHADE = { 1: [.2, 255, 255, 255], 0: [0, 0, 0, 0], '-1': [.2, 34, 24, 74], '-2': [.44, 30, 20, 70], '-3': [.64, 22, 15, 56] };
const SPRITE = { house: ['...rr....', '..rrrr.c.', '.rrrrrrc.', 'rrrrrrrrr', '.wwwwwww.', '.wyywddw.', '.wyywddw.', '.wwwwddw.'], tree: ['..g..', '.ggg.', 'ggGgg', '.ggg.', 'gGggg', 'ggggG', '..b..', '..b..'], sat: ['bbb.w.bbb', 'BbBwwwBbB', 'bbb.w.bbb'] }, TONE = { r: '#e2525f', c: '#8a5a4a', w: '#fff6e8', y: '#ffd66b', d: '#8a5a4a', g: '#4fa86a', G: '#8fdc8c', b: '#7a4f3a' }, SATC = { b: '#4b7fe0', B: '#9cc4ff', w: '#eef1f8' };
const sprite = (g, k, x, y, T = TONE, z = 1) => SPRITE[k].forEach((r, j) => [...r].forEach((c, i) => { if (T[c]) px(g, T[c], x + i * z, y + j * z, z, z); }));
function band(g, p, x, y, R, front) {   // 고리의 앞쪽이나 뒤쪽 절반
  const B = second(p), P = p.k && colorOf(p.k)[3], hi = P ? P[3] : mix(B, '#ffffff', .4), lo = mix(B, '#2a2050', .25), m = Math.ceil(R * 1.95), on = { thin: e => e > .9 && e < .97 ? hi : 0, wide: e => e > .68 && !(e > .83 && e < .87) ? e > .87 ? lo : hi : 0, twin: e => e > .9 ? lo : e > .66 && e < .78 ? hi : 0 }[p.r];
  for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const a = i * CA + j * SA, b = -i * SA + j * CA; if (front ? b <= 0 : b > 0) continue; const e = Math.hypot(a / (R * 1.92), b / (R * .5)); if (e > 1) continue; const c = p.r === 'dust' ? e > .68 && hash(i, j, 5) > .62 ? hash(i, j, 6) > .7 ? '#ffffff' : hash(i, j, 7) > .5 ? hi : B : 0 : on(e); if (c) px(g, c, x + i, y + j); }
}
const BANDS = new Map();
function ring(g, p, x, y, R, front) { if (p.r === 'none') return; const key = [p.r, p.k || p.c + '1', R, front].join(); let c = BANDS.get(key); const m = Math.ceil(R * 1.95) + 1; if (!c) { c = canvas(m * 2 + 1, m * 2 + 1); band(c.getContext('2d'), p, m, m, R, front); if (BANDS.size > 60) BANDS.clear(); BANDS.set(key, c); } g.drawImage(c, x - m, y - m); }
// x, y 가운데, R 반지름, t 초
export function drawPlanet(g, p, x, y, R, t = 0) {
  x = Math.round(x); y = Math.round(y); R = Math.max(3, Math.round(R)); const z = Math.max(1, Math.round(R / 30)), D = p.d, things = [];
  const orbit = (rx, ry, w, o, f) => { const a = t * w + o, q = Math.cos(a) * rx * R, s = Math.sin(a) * ry * R; things.push([Math.sin(a) > 0, () => f(x + q * .97 + s * .24, y - q * .24 + s, a)]); };
  if (D.includes('moon')) orbit(1.62, .62, .34, 1, (X, Y) => { const r = Math.max(2, Math.round(R * .17)); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * .6) px(g, i + j > r * .7 ? '#9a98c4' : i + j < -r * .5 ? '#ffffff' : '#d9d8f0', X + i, Y + j); });
  if (D.includes('sat')) orbit(1.38, -.72, .62, 3, (X, Y) => sprite(g, 'sat', X - 4 * z, Y - z, SATC, z));
  if (D.includes('comet')) orbit(1.95, .95, .5, 5, (X, Y, a) => { for (let i = 16; i >= 0; i--) { const q = a - i * .035, A = Math.cos(q) * 1.95 * R, B = Math.sin(q) * .95 * R; g.globalAlpha = 1 - i / 17; px(g, i > 9 ? '#8fc4ff' : i > 3 ? '#cfe8ff' : '#ffffff', x + A * .97 + B * .24, y - A * .24 + B, i < 3 ? z + 1 : z, i < 3 ? z + 1 : z); } g.globalAlpha = 1; });
  for (const [f, draw] of things) if (!f) draw(); ring(g, p, x, y, R, false);
  // 둘레에 선 나무와 집은 땅보다 먼저 그려 발이 묻히게 한다
  const stand = (k, a) => { const s = SPRITE[k]; sprite(g, k, x + Math.sin(a) * R - s[0].length * z / 2, y - Math.cos(a) * R - (s.length - 1.6) * z, TONE, z); };
  if (D.includes('tree')) for (const a of [-.62, .5, .78]) stand('tree', a); if (D.includes('house')) stand('house', -.1);
  const T = skin(p), { c, g: h, L, img } = ball(R), d = img.data, turn = ((t * 3.2) % TW + TW) % TW;
  for (const [o, lon, row, s] of L) { const i = (row + (Math.floor(lon + turn + TW) % TW)) * 4, [f, r, e, b] = T[i + 3] ? SHADE[0] : SHADE[s]; d[o] = T[i] + (r - T[i]) * f; d[o + 1] = T[i + 1] + (e - T[i + 1]) * f; d[o + 2] = T[i + 2] + (b - T[i + 2]) * f; d[o + 3] = 255; }
  h.putImageData(img, 0, 0); g.drawImage(c, x - R, y - R);
  ring(g, p, x, y, R, true); for (const [f, draw] of things) if (f) draw();
  if (D.includes('star')) for (let i = 0; i < 9; i++) { const a = i * 2.4, q = R * (1.25 + hash(i, 1, 1) * .7), k = Math.sin(t * 2 + i * 1.7); if (k < -.2) continue; const X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q * .85, n = k > .6 ? 2 * z : z; px(g, '#fff6d8', X - n, Y, n * 2 + 1, 1); px(g, '#fff6d8', X, Y - n, 1, n * 2 + 1); }
}
