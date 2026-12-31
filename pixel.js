// 도트 그림: 벡터 그림을 작은 격자에 찍고 외곽선을 두른다. 얼굴처럼 작은 것은 한 칸씩 직접 찍는다
import { EYES } from './breeds.js';
import { mix } from './sun.js';
import { DEFS, FURN, GOODS, STAGES, VB, petParts } from './pet.js';

export const UNIT = 44;   // 방의 기준 길이 1 = 44칸
const K = 6, done = new Map(), wait = new Map();
const load = (inner, vb, w, h) => new Promise((ok, no) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = no;
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * K}" height="${h * K}" viewBox="${vb.join(' ')}" preserveAspectRatio="none">${DEFS}${inner}</svg>`);
});
const board = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let big = null;
// 한 칸 안에서 가장 넓은 색을 고르고, 가장자리 바깥 칸에 그 색을 어둡게 한 외곽선을 넣는다
async function stamp(g, inner, vb, w, h, rim = true) {
  const img = await load(inner, vb, w, h);
  big ??= board(1, 1); big.width = w * K; big.height = h * K;
  const b = big.getContext('2d', { willReadFrequently: true }); b.drawImage(img, 0, 0, w * K, h * K);
  const d = b.getImageData(0, 0, w * K, h * K).data, out = g.getImageData(0, 0, w, h), o = out.data, on = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = new Map(); let best = 0, top = 0, full = 0;
    for (let v = 0; v < K; v++) for (let u = 0; u < K; u++) {
      const p = ((y * K + v) * w * K + x * K + u) * 4; if (d[p + 3] < 200) continue;
      full++; const c = (d[p] >> 2 << 16 | d[p + 1] >> 2 << 8 | d[p + 2] >> 2) + 1, m = (n.get(c) || 0) + 1; n.set(c, m); if (m > top) { top = m; best = c; }
    }
    if (full >= K * K * .45) on[y * w + x] = best;
  }
  const put = (i, r, gg, bb) => { o[i * 4] = r; o[i * 4 + 1] = gg; o[i * 4 + 2] = bb; o[i * 4 + 3] = 255; }, rgb = c => { c--; return [(c >> 16 & 63) * 4.05, (c >> 8 & 63) * 4.05, (c & 63) * 4.05]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (on[i]) { put(i, ...rgb(on[i])); continue; }
    if (!rim) continue;
    const near = (x && on[i - 1]) || (x < w - 1 && on[i + 1]) || (y && on[i - w]) || (y < h - 1 && on[i + w]);
    if (near) { const [r, gg, bb] = rgb(near); put(i, r * .36 + 14, gg * .3 + 8, bb * .32 + 16); }
  }
  g.putImageData(out, 0, 0);
}
// 얼굴. cx는 칸과 칸 사이의 가운데 선
function face(g, f, cell, vb, eyes, dx, dy) {
  const cx = Math.round((f.x - vb[0]) / cell) + dx, big = cell < 4.4, w = cell < 3.8 ? 5 : big ? 4 : 3, h = w + 1, ink = '#2a2028';
  const cy = Math.round((f.y - vb[1]) / cell) + dy + 1, px = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(cx + x, cy + y, a, b); }, d = Math.max(big ? 3 : 2, Math.round((f.ex + 1.5) * f.s / cell - w / 2)), top = w > 4 ? -3 : big ? -2 : -1, lid = f.dark ? '#f6ead8' : ink;
  const [e1, e2 = e1] = String(f.eye).split('-').map(k => EYES[k]?.[1] || '#4a342c');
  for (const s of [-1, 1]) {
    const x = s < 0 ? -d - w : d, iris = s < 0 ? e1 : e2, soft = mix(iris, '#ffffff', .45);
    if (eyes === 'shut') { px(x, top + h - 2, w, 1, lid); px(s < 0 ? x : x + w - 1, top + h - 3, 1, 1, lid); }
    else if (eyes === 'happy') { px(x + 1, top + 1, w - 2, 1, lid); px(x, top + 2, 1, 1, lid); px(x + w - 1, top + 2, 1, 1, lid); }
    else {
      // 크고 동그란 눈: 위는 까맣고 아래로 갈수록 눈 색이 비친다. 반짝임은 왼쪽 위와 오른쪽 아래
      const rim = f.deep ? '#a39389' : '';
      if (big) {
        if (rim) { px(x, top - 1, w, h + 2, rim); px(x - 1, top, w + 2, h, rim); }
        px(x + 1, top, w - 2, h, ink); px(x, top + 1, w, h - 2, ink); px(x, top + h - 2, 1, 1, iris); px(x + w - 1, top + h - 2, 1, 1, iris); px(x + 1, top + h - 1, w - 2, 1, iris);
        if (f.dark || f.point || iris[1] > '8' || iris[3] > '8') { px(x, top + h - 3, 1, 1, iris); px(x + w - 1, top + h - 3, 1, 1, iris); px(x + 1, top + h - 2, w - 2, 1, mix(iris, ink, .45)); }
        px(x + 1, top + 1, w - 3, 2, '#fff'); if (w > 4) px(x + 3, top + 3, 1, 1, mix(iris, '#ffffff', .7));
      } else {
        if (rim) px(x - 1, top, w + 2, h, rim);
        px(x, top, w, h, ink); px(x, top + h - 1, w, 1, iris); if (h > 3) { px(x + 1, top + 2, 1, 1, ink); px(x, top + 2, 1, 1, iris); px(x + 2, top + 2, 1, 1, iris); px(x + 1, top + 3, 1, 1, soft); }
        px(x, top, 1, 1, '#fff'); if (h > 3) px(x, top + 1, 1, 1, '#fff');
      }
    }
    const blush = f.dark ? (f.dog ? '#d9828c' : '#cf8790') : '#ffa3a8', b = big ? 3 : 2; px(s < 0 ? x - (big ? 2 : 1) : x + w - (big ? 1 : 1), top + h, b, big ? 2 : 1, blush);
    if (f.glass) { const l = x - 1, t = top - 1, W = w + 2, H = h + 2; px(l, t, W, 1, f.glass); px(l, t + H - 1, W, 1, f.glass); px(l, t, 1, H, f.glass); px(l + W - 1, t, 1, H, f.glass); }
  }
  if (f.glass) px(-d + 1, top + 1, 2 * d - 2, 1, f.glass);
  const n = top + h - (big ? 0 : 0), mouth = (f.dark || f.point) && !f.dog ? '#f0e2d4' : ink;
  if (f.dog) { px(big ? -2 : -1, n - 1, big ? 4 : 2, 1, ink); if (big) { px(-1, n, 2, 1, ink); px(-1, n - 1, 1, 1, '#7d6f78'); } } else px(-1, n, 2, 1, f.dark || f.point ? '#f0a0ab' : '#f0708a');
  const m = n + (f.dog && big ? 2 : 1);
  if (eyes === 'happy') { px(-2, m, 4, 1, mouth); px(-1, m + 1, 2, big ? 2 : 1, '#f5667e'); }
  else { px(-2, m, 1, 1, mouth); px(1, m, 1, 1, mouth); px(-1, m + 1, 2, 1, mouth); }
  if (!f.dog) { const r = Math.round(f.r * f.s / cell); for (const y of [n, n + 2]) { px(-r - 1, y, 3, 1, '#6d5a54'); px(r - 2, y, 3, 1, '#6d5a54'); } }
}
// 자세마다 몇 장을 어떤 차례로 보여 줄지. y 몸 전체, h 머리의 세로 움직임(칸), x 머리의 가로 움직임
const MOVES = {
  sit: { ms: 3600, eyes: 'open', f: [{ t: -4 }, { t: 12 }, { t: -4, eyes: 'shut' }], order: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2] },
  walk: { ms: 560, eyes: 'open', f: [{ a: 20, t: -6 }, { a: 0, y: -1 }, { a: -20, t: 8 }], order: [0, 1, 2, 1] },
  eat: { ms: 520, eyes: 'open', f: [{ t: -4 }, { t: 8, h: 2 }], order: [0, 1] },
  happy: { ms: 520, eyes: 'happy', f: [{ t: -14, x: -1 }, { t: 14, x: 1 }], order: [0, 1] },
  sleep: { ms: 2600, eyes: 'shut', f: [{}, { h: 1 }], order: [0, 1] },
};
// 펫 한 장. 얼굴의 자리(칸)도 함께 돌려준다
async function petFrame(o, f, eyes) {
  const w = petW(o.stage), cell = VB[2] / w, h = Math.round(VB[3] / cell), t = board(w, h), g = t.getContext('2d', { willReadFrequently: true }), p = petParts(o, f), dy = f.h || 0, dx = f.x || 0;
  if (!f.only) for (const l of p.layers) await stamp(g, l, VB, w, h);
  const hd = board(w, h), hg = hd.getContext('2d', { willReadFrequently: true }); await stamp(hg, p.head, VB, w, h);
  g.drawImage(hd, dx, dy); if (!f.back) face(g, p.face, cell, VB, f.eyes || eyes, dx, dy);
  return { c: t, w, h, mx: (p.face.x - VB[0]) / cell + dx, my: (p.face.y + 24 * p.face.s - VB[1]) / cell + dy };
}
async function drawPet(o) {
  if (PLAY[o.pose]) return drawPlay(o);
  const M = MOVES[o.pose], w = petW(o.stage), h = Math.round(VB[3] / (VB[2] / w)), frames = [];
  for (const f of M.f) { const c = board(w, h + UP), p = await petFrame(o, f, M.eyes); c.getContext('2d').drawImage(p.c, 0, UP + (f.y || 0)); frames.push(c); }
  return strip(M.order.map(i => frames[i]), w, h + UP);
}
const strip = (fs, w, h) => { const s = board(w * fs.length, h), g = s.getContext('2d'); fs.forEach((c, n) => g.drawImage(c, n * w, 0)); return s; };

// ── 혼자 노는 동작 ── m 앞뒤로 움직인 칸, y 뛰어오른 칸, h 고개, a 다리, t 꼬리
// T [처음 자리에서 앞으로, 위로, 회전] 장난감 자리, bite 입에 문 장난감의 각도, sq 납작하게
const UP = 7, PAD = 40, TOP = 24;
const PLAY = {
  // 테니스공: 튀는 공을 쫓아가 코로 몰고 돌아온다
  'play-d-ball': { ms: 1500, f: [{ h: 2, T: [0, 0, 0] }, { a: 10, T: [4, -7, 90] }, { m: 2, a: 16, T: [8, -11, 180] }, { m: 5, y: -4, a: 22, T: [12, -7, 270] }, { m: 9, y: -6, a: 22, T: [14, 0, 0] }, { m: 12, y: -2, a: 10, T: [13, -4, 90] }, { m: 12, h: 2, T: [12, 0, 180] }, { m: 8, h: 2, a: -16, T: [8, 0, 90] }, { m: 4, h: 2, a: 16, T: [4, 0, 0] }] },
  // 밧줄: 물고 좌우로 흔든다
  'play-d-rope': { ms: 560, f: [{ x: -2, t: -16, bite: -20 }, { y: -1, t: 14, bite: 0 }, { x: 2, t: -16, bite: 20 }, { y: -1, t: 14, bite: 0 }], e: 'happy' },
  // 삑삑이 오리: 뛰어올라 꾹 누르면 납작해지며 소리가 난다
  'play-d-duck': { ms: 1300, f: [{ h: 1, T: [0, 0, 0] }, { m: 2, y: -6, a: 18, T: [0, 0, 0] }, { m: 5, y: -10, a: 24, T: [0, 0, 0] }, { m: 8, y: -4, a: 18, T: [0, 0, 0] }, { m: 9, h: 3, T: [0, 0, 0], sq: .5, squeak: 1 }, { m: 9, h: 2, T: [0, 0, 0], sq: .75, squeak: 2 }, { m: 6, a: -14, T: [0, 0, 0] }, { m: 2, a: 14, T: [0, 0, 0] }], e: 'happy' },
  // 원반: 뒤에서 날아오는 원반을 뛰어올라 물고 내려온다
  'play-d-disc': { ms: 1800, f: [{ T: [-44, -26, -8] }, { x: -1, T: [-32, -31, -6] }, { h: -1, T: [-19, -34, 0] }, { m: 2, y: -5, a: 18, T: [-7, -34, 4] }, { m: 5, y: -13, a: 24, bite: 0 }, { m: 8, y: -8, a: 22, bite: 0 }, { m: 9, h: 2, bite: 0 }, { m: 6, a: -16, bite: 0 }, { m: 3, a: 16, bite: 0 }, { h: 3, T: [-4, 0, 0] }] },
  // 털실 공: 앞발로 굴리고 덮친다. 실이 풀려 나온다
  'play-c-yarn': { ms: 1900, f: [{ h: 2, x: -1, t: -10, T: [0, 0, 0] }, { h: 2, x: 1, t: 14, T: [0, 0, 0] }, { h: 1, a: 24, T: [4, 0, 90] }, { h: 1, a: 10, T: [9, 0, 180] }, { a: 0, T: [13, 0, 270] }, { m: 4, y: -7, a: 22, T: [15, 0, 0] }, { m: 10, y: -4, a: 22, T: [15, 0, 0] }, { m: 13, h: 3, T: [13, 0, 270] }, { m: 8, h: 2, a: -14, T: [8, 0, 180] }, { m: 3, h: 2, a: 14, T: [3, 0, 90] }], thread: '#e2628a' },
  // 종이 상자: 속에 숨었다가 쏙 나온다
  'play-c-box': { ms: 3000, box: true, f: [{ up: 0 }, { up: 0 }, { up: .3 }, { up: .3 }, { up: .62 }, { up: .62, eyes: 'shut' }, { up: .62 }, { up: 1, eyes: 'happy' }, { up: .92, eyes: 'happy' }, { up: 1, eyes: 'happy' }, { up: .5 }, { up: 0 }] },
  // 낚싯대: 흔들리는 물고기에게 뛰어올라 앞발질한다
  'play-c-rod': { ms: 1300, turn: true, f: [{ h: -1, t: -10, T: [3, 0, -9] }, { x: 1, y: -5, a: 20, t: 12, T: [3, 0, -3] }, { m: 3, y: -11, a: 26, T: [3, 0, 5] }, { m: 4, y: -6, a: 20, T: [3, 0, 10] }, { m: 3, h: 1, t: 12, T: [3, 0, 6] }, { m: 1, t: -10, T: [3, 0, 0] }] },
  // 쥐 인형: 엉덩이를 씰룩이다가 덮친다
  'play-c-mouse': { ms: 2100, f: [{ h: 3, x: 0, m: -1, t: -14, T: [0, 0, 0] }, { h: 3, m: 1, t: 16, T: [0, 0, 0] }, { h: 3, m: -1, t: -14, T: [2, 0, 0] }, { h: 3, m: 1, t: 16, T: [2, 0, 0] }, { h: 2, a: 14, T: [8, -1, -8] }, { m: 6, y: -8, a: 26, T: [13, 0, 0] }, { m: 12, y: -5, a: 26, T: [15, -1, 8] }, { m: 14, h: 4, T: [14, 0, 0], e: 'happy' }, { m: 9, h: 3, a: -14, T: [9, 0, 0] }, { m: 4, h: 3, a: 14, T: [4, 0, 0] }] },
  // 꼬리를 물려고 빙글빙글
  spin: { ms: 760, spin: true, f: [{ m: 4, a: 18, t: 20, h: 3 }, { front: true, h: 2, y: -1 }, { m: -4, a: -18, t: 20, h: 3, flip: true }, { front: true, back: true, y: -1 }] },
  // 나비 쫓기
  fly: { ms: 2600, f: [{ fly: [26, -24], x: 1 }, { fly: [20, -30] }, { fly: [12, -33], h: -1 }, { fly: [4, -30], h: -2 }, { m: 1, y: -7, a: 18, fly: [2, -36], h: -2 }, { m: 2, y: -11, a: 22, fly: [8, -41], h: -2 }, { m: 2, y: -4, a: 12, fly: [16, -36] }, { fly: [24, -30], x: 1 }, { fly: [30, -26], x: 1, eyes: 'shut' }, { fly: [31, -22], x: 1 }] },
};
const toyW = id => Math.round(UNIT * GOODS[id].w);
// 펫 가운데에서 장난감이 처음 놓이는 자리까지의 칸 수
export const reach = (stage, id) => id === 'c-box' ? 0 : Math.round(petW(stage) * .34) + Math.round(toyW(id) / 2);
async function toyFrame(id, r, sq, flip) {
  const g = GOODS[id], [vb, w, h] = cut(g, toyW(id)), S = Math.max(w, h) + 4, k = vb[2] / w, W = [vb[0] + vb[2] / 2 - S * k / 2, vb[1] + vb[3] - S * k, S * k, S * k], cx = vb[0] + vb[2] / 2, by = vb[1] + vb[3] - k, cy = r % 90 === 0 && r ? by - (vb[3] / 2 - k) : by;
  const c = board(S, S); await stamp(c.getContext('2d', { willReadFrequently: true }), `<g transform="translate(${cx} ${by}) scale(${flip ? -1 : 1} ${sq || 1}) translate(${-cx} ${-by}) rotate(${r || 0} ${cx} ${cy})">${g.art}</g>`, W, S, S); return c;   // 아래 가운데가 바닥
}
async function drawPlay(o) {
  const M = PLAY[o.pose], id = o.pose.startsWith('play-') ? o.pose.slice(5) : '', w = petW(o.stage), h = Math.round(VB[3] / (VB[2] / w)), W = w + PAD * 2, H = h + TOP, floor = H - Math.round(4 / (VB[2] / w)), mid = PAD + w / 2, B = id ? reach(o.stage, id) : 0, out = [], memo = new Map();
  const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
  for (const [n, f] of M.f.entries()) {
    const c = board(W, H), g = c.getContext('2d'), pose = f.front ? 'sit' : 'stand', e = f.eyes || f.e || M.e || 'open';
    const p = await once(['p', f.t, f.a, f.h, f.x, f.back, f.front, f.up == null, e].join(), () => petFrame({ ...o, pose }, { t: f.t || 0, a: f.a || 0, h: f.h || 0, x: f.x || 0, back: f.back, only: M.box }, e));
    const toy = (r, sq) => once(['t', r, sq].join(), () => toyFrame(id, r, sq, M.turn));
    if (M.box) {   // 머리만 상자 뒤에
      const b = await toy(0), top = floor - Math.round(toyW(id) * .62), chin = p.my + 3, head = Math.round(p.my - 1 + 30 * STAGES[o.stage].head / (VB[2] / w));
      g.save(); g.beginPath(); g.rect(0, 0, W, floor - 1); g.clip(); g.drawImage(p.c, Math.round(mid - p.mx), Math.round(top - chin + 4 + (1 - f.up) * head * .8)); g.restore();
      g.drawImage(b, Math.round(mid - b.width / 2), floor - b.height + 1); out.push(c); continue;
    }
    const m = f.m || 0, y = f.y || 0, x0 = PAD + m;
    if (M.thread && f.T[0]) { g.fillStyle = M.thread; const a = Math.round(mid + B - 5), z = Math.round(mid + B + f.T[0]); for (let x = a; x < z; x++) g.fillRect(x, floor - 1 - (Math.floor(x / 3) % 2), 1, 1); }
    if (M.turn) { const b = await toy(f.T[2]); g.drawImage(b, Math.round(mid + B + f.T[0] - b.width / 2), floor - b.height + 1); }
    if (M.spin) { g.fillStyle = o.kind === 'dog' ? '#b99a72' : '#a99fb5'; for (let i = 0; i < 5; i++) { const q = (n / 4 + i / 5) * 6.283; g.fillRect(Math.round(mid + Math.cos(q) * w * .48), Math.round(floor - 1 + Math.sin(q) * 2), 2, 1); } }
    if (f.flip) { g.save(); g.translate(x0 + w, 0); g.scale(-1, 1); g.drawImage(p.c, 0, TOP + y); g.restore(); } else g.drawImage(p.c, x0, TOP + y);
    if (f.T && !M.turn) { const b = await toy(f.T[2], f.sq); g.drawImage(b, Math.round(mid + B + f.T[0] - b.width / 2), floor - b.height + 1 + f.T[1] - (f.T[1] < -20 ? Math.round((w - 38) * .75) : 0)); }   // 높이 나는 것은 몸집에 맞춰 더 높이
    if (f.bite != null) { const b = await toy(f.bite), mx = Math.round(x0 + p.mx), my = Math.round(TOP + y + p.my); g.drawImage(b, Math.round(mx - b.width / 2), my - b.height + Math.round(toyW(id) * .17) + 3); }
    if (f.squeak) { g.fillStyle = '#ef8a3c'; const q = Math.round(mid + B + toyW(id) / 2) + f.squeak * 2; for (const [a, d, l] of [[0, -12, 3], [2, -7, 4], [0, -2, 3]]) g.fillRect(q + a, floor + d, l, 1); }
    if (f.fly) {
      const [a, d] = [Math.round(mid + f.fly[0]), floor + f.fly[1] - Math.round((w - 38) * .95)], open = n % 2 === 0;
      g.fillStyle = '#5a2f6b'; g.fillRect(a, d, 1, 4); g.fillStyle = '#ff8fc0'; if (open) { g.fillRect(a - 3, d - 1, 3, 3); g.fillRect(a + 1, d - 1, 3, 3); g.fillStyle = '#ffd23e'; g.fillRect(a - 2, d + 2, 2, 2); g.fillRect(a + 1, d + 2, 2, 2); } else { g.fillRect(a - 1, d - 2, 1, 4); g.fillRect(a + 1, d - 2, 1, 4); }
    }
    out.push(c);
  }
  return strip(out, W, H);
}
export const petW = stage => Math.round(UNIT * 1.16 * STAGES[stage].size);
async function drawItem(art, vb, w, h) { const c = board(w, h); await stamp(c.getContext('2d', { willReadFrequently: true }), art, vb, w, h); return c; }

const url = (key, make) => {
  if (done.has(key)) return done.get(key);
  if (!wait.has(key)) wait.set(key, make().then(c => {
    const u = `url(${c.toDataURL()})`; done.set(key, u); wait.delete(key);
    for (const e of document.querySelectorAll(`[data-px="${key}"]`)) { e.style.backgroundImage = u; e.removeAttribute('data-px'); }
  }).catch(() => { wait.delete(key); }));
  return '';
};
const span = (key, w, h, n, ms, make, cls, pad = 0) => { const u = url(key, make); return `<span class="px ${cls}"${u ? '' : ` data-px="${key}"`} style="--gw:${w};--gh:${h};--n:${n};--ms:${ms}ms;--pad:${pad};${u ? `background-image:${u}` : ''}"></span>`; };
export const POSES = Object.keys(PLAY);
const petKey = o => ['pet', o.breed, o.coat, o.eye, o.stage, o.pose, ...o.wear || []].join('_');
export function petPx(o, still) {
  const P = PLAY[o.pose], M = P || MOVES[o.pose], w = petW(o.stage || 0), h = Math.round(VB[3] / (VB[2] / w));
  return P ? span(petKey(o), w + PAD * 2, h + TOP, P.f.length, P.ms, () => drawPet(o), 'move', PAD) : span(petKey(o), w, h + UP, M.order.length, M.ms, () => drawPet(o), still ? 'still' : 'move');
}
export const warm = o => { for (const pose in MOVES) url(petKey({ ...o, pose }), () => drawPet({ ...o, pose })); };
const cut = (g, w) => { const v = g.vb.split(' ').map(Number), k = v[2] / (w - 2); return [[v[0] - k, v[1] - k, v[2] + 2 * k, v[3] + 2 * k], w, Math.round((v[3] + 2 * k) / k)]; };
// 가구와 물건. 밥그릇은 빈 그릇과 찬 그릇을 겹쳐 둔다
export function itemPx(id) {
  const g = FURN[id] || GOODS[id], [vb, w, h] = cut(g, Math.round(UNIT * (g.w || .62)));
  const one = (k, art, cls) => span(k, w, h, 1, 0, () => drawItem(art, vb, w, h), cls);
  if (id === 'food') return one('food', g.art.replace(/<g class="kibble">.*?<\/g><\/g>/, '<ellipse cx="45" cy="17" rx="34" ry="8" fill="#a83f3c"/>'), '') + one('foodfull', g.art, 'kibble');
  return one(id, g.art, '');
}
