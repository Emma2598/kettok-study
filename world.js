// 펫 방 대신 화면 전체가 바뀌는 세계. 작은 화면에 도트로 그리고 CSS로 키운다
import { mix } from './sun.js';
import { PARTS, colorOf, drawPlanet } from './planet.js';
export const WORLDS = { cave: { name: '수정 동굴 탐험', say: '공부할수록 수정이 자라고, 쉬는 시간에는 모닥불이 켜집니다. 그때 수정을 누르면 맑은 소리가 납니다', bg: '#15102b' }, space: { name: '별빛 우주 여행', say: '한 교시에 한 번씩 새로운 행성까지 날아갑니다', bg: '#0b0e2c' }, jet: { name: '구름 위 전투기', say: '공부 시간에는 활주로에서 대형을 갖추고, 쉬는 시간에는 조종석에서 직접 날아 봅니다', bg: '#1d2c56' } };
export const cleanWorld = x => typeof x === 'string' && Object.hasOwn(WORLDS, x) ? x : '';

const seeded = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const step = (P, f, x, y) => P[Math.floor(clamp(f * (P.length - 1) + (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16, 0, P.length - 1))];   // 두 색 사이를 점으로 섞는다
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, w), height: Math.max(1, h) });
const box = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const disc = (g, c, x, y, r) => { g.fillStyle = c; x = Math.round(x); y = Math.round(y); r = Math.round(r); for (let i = -r; i <= r; i++) { const w = Math.round(Math.sqrt(r * r - i * i + r * .6)); g.fillRect(x - w, y + i, w * 2 + 1, 1); } };
const GLOW = new Map();   // 점으로 번지는 빛. 같은 것은 한 번만 만든다
function glow(g, c, x, y, r, a) {
  r = Math.round(r); const k = c + r; let m = GLOW.get(k);
  if (!m) { if (GLOW.size > 120) GLOW.clear(); m = canvas(r * 2 + 1, r * 2 + 1); const q = m.getContext('2d'); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const f = (1 - Math.hypot(i, j) / r) ** 1.7; if (f <= 0) continue; const s = Math.floor(f * 9 + (BAYER[(j + r & 3) * 4 + (i + r & 3)] + .5) / 16) / 9; if (s > 0) { q.globalAlpha = Math.min(1, s); box(q, c, i + r, j + r); } } GLOW.set(k, m); }
  g.globalAlpha = clamp(a); g.drawImage(m, Math.round(x) - r, Math.round(y) - r); g.globalAlpha = 1;
}
const RGB = new Map(), rgb = c => { let v = RGB.get(c); if (!v) { if (c[0] === '#') { const h = c.length === 4 ? [...c.slice(1)].map(x => x + x).join('') : c.slice(1); v = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); } else v = c.match(/[\d.]+/g).slice(0, 3).map(Number); RGB.set(c, v); } return v; };
function paint(g, w, h, f, x0 = 0, y0 = 0) {   // 넓은 바탕을 빠르게 칠한다
  const d = g.createImageData(w, h), a = d.data; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = rgb(f(x, y)); a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255; } g.putImageData(d, x0, y0);
}
// 계기에 쓰는 3×5 글자
const FONT = { 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', '-': '00700', '.': '00002', A: '75755', B: '65656', C: '74447', D: '65556', E: '74647', F: '74644', G: '74557', H: '55755', I: '72227', K: '55655', L: '44447', M: '57755', N: '65555', O: '75557', P: '75744', R: '75655', S: '74717', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', ' ': '00000', '/': '11244', '%': '51245' };
const text = (g, c, t, x, y) => { g.fillStyle = c; x = Math.round(x); y = Math.round(y); for (const k of String(t)) { [...(FONT[k] || '00000')].forEach((n, j) => { for (let i = 0; i < 3; i++) if (n >> 2 - i & 1) g.fillRect(x + i, y + j, 1, 1); }); x += 4; } };
function poly(g, c, p) {   // 번짐 없이 채운 다각형
  const Y = p.map(q => q[1]); g.fillStyle = c;
  for (let y = Math.floor(Math.min(...Y)); y <= Math.ceil(Math.max(...Y)); y++) {
    const X = []; p.forEach(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length], m = y + .5; if (ay <= m !== by <= m) X.push(ax + (m - ay) / (by - ay) * (bx - ax)); });
    X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) { const a = Math.round(X[i]), b = Math.round(X[i + 1]); g.fillRect(a, y, Math.max(1, b - a), 1); }
  }
}
// 수정: 밝은 면, 가운데, 어두운 면, 빛
const GEMS = [['#d8fff6', '#63e2d2', '#2a9aa6', '#3fd0c8'], ['#f0e4ff', '#b094ff', '#6a4fd0', '#8f74f0'], ['#ffe6f3', '#ff9bcb', '#c9528f', '#f07ab4'], ['#fff3cf', '#ffc86e', '#cf8436', '#f0aa4c']];
// 행성: 밝은 쪽부터 어두운 쪽, 고리 두 색
// 지나는 점들을 부드럽게 이은 길. [x, y, 여기까지의 거리]
function course([ax, ay, ar], stops, [zx, zy, zr], W, H) {
  const left = [...stops], P = []; let x = ax, y = ay; while (left.length) { left.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)); const s = left.shift(); P.push(s); x = s.x; y = s.y; }
  const mid = P.map((s, i) => { const a = P[i - 1] || { x: ax, y: ay }, b = P[i + 1] || { x: zx, y: zy }, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; let n = [-dy / d, dx / d]; const c = (s.x - (a.x + b.x) / 2) * n[0] + (s.y - (a.y + b.y) / 2) * n[1]; if (c < 0) n = [-n[0], -n[1]]; const k = s.r * 1.5 + 4; return [s.x + n[0] * k, s.y + n[1] * k]; });   // 행성의 바깥쪽을 돌아 지나간다
  if (!mid.length) { const dx = zx - ax, dy = zy - ay, d = Math.hypot(dx, dy) || 1, n = dx >= 0 ? [-dy / d, dx / d] : [dy / d, -dx / d]; mid.push([(ax + zx) / 2 + n[0] * d * .3, (ay + zy) / 2 + n[1] * d * .3]); }
  const edge = (cx, cy, r, [tx, ty]) => { const d = Math.hypot(tx - cx, ty - cy) || 1; return [cx + (tx - cx) / d * r, cy + (ty - cy) / d * r]; }, Q = [edge(ax, ay, ar * 1.12, mid[0]), ...mid, edge(zx, zy, zr * 1.35, mid.at(-1))].map(([x, y]) => [clamp(x, 10, W - 10), clamp(y, 8, H - 8)]), out = [];
  for (let i = 0; i < Q.length - 1; i++) { const a = Q[i - 1] || Q[i], b = Q[i], c = Q[i + 1], d = Q[i + 2] || c; for (let k = i ? 1 : 0; k <= 24; k++) { const u = k / 24, f = n => .5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u ** 3), X = clamp(f(0), 11, W - 11), Y = clamp(f(1), 9, H - 9), p = out.at(-1); out.push([X, Y, p ? p[2] + Math.hypot(X - p[0], Y - p[1]) : 0]); } }
  return out;
}
const SIGNS = {   // 케똑 별자리: [별의 자리], [잇는 순서]
  cat: [[[-2, -2.4], [-2.3, .2], [-1, 1.9], [1, 1.9], [2.3, .2], [2, -2.4], [.8, -1.1], [-.8, -1.1]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]]], bone: [[[-2.9, -1.1], [-2, 0], [-2.9, 1.1], [2, 0], [2.9, -1.1], [2.9, 1.1]], [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5]]], fish: [[[-3, -1.2], [-3, 1.2], [-1.6, 0], [.4, -1.4], [2.6, 0], [.4, 1.4]], [[0, 2], [1, 2], [0, 1], [2, 3], [3, 4], [4, 5], [5, 2]]], heart: [[[0, 2.2], [-2.3, -.3], [-1.4, -1.9], [0, -.9], [1.4, -1.9], [2.3, -.3]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]], paw: [[[-2.3, -.6], [-.9, -2.1], [.9, -2.1], [2.3, -.6], [0, .2], [-1.3, 1.9], [1.3, 1.9]], [[4, 5], [5, 6], [6, 4]]], crown: [[[-2.4, 1.3], [-2.7, -1.2], [-1.2, .1], [0, -1.8], [1.2, .1], [2.7, -1.2], [2.4, 1.3]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]]], pencil: [[[-2.8, 2], [-2, .5], [1.6, -2.4], [2.6, -1.3], [-1, 1.7]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 4]]],
};
const PLANETS = [['#ffe9c9', '#f7b48c', '#d97a7a', '#8a4468', '#3a2350', '#ffe3b8', '#c98a8f'], ['#e2fbf0', '#8fe0c8', '#4aa9ac', '#2c6488', '#1b2c55', '#fbe7ff', '#9c86cf'], ['#fff0fa', '#f3a9d3', '#b970c4', '#6a4699', '#2c2358', '#c9f0ff', '#6f9fd0'], ['#fff8d4', '#f4d06a', '#d8934a', '#8e5346', '#3b2746', '#ffe9e2', '#d08a94'], ['#e9f2ff', '#a3c4f7', '#6a86d8', '#45509f', '#212555', '#fff0c9', '#d3a566']];
const SHIP = ['....RRR..........', '....RRRR.........', '..LLLLLLLLLL.....', '.LWWWWWWWWWWLL...', 'DLWWWWWBBBWWWLR..', 'DLWWWWBTTTBWWWRR.', 'DLGWWWWBBBWWWLR..', '.LGGGGGGGGGGLL...', '..LLLLLLLLLL.....', '....RRRR.........', '....RRR..........'], SC = { R: '#ff8b7a', L: '#4a3a66', W: '#fff6e4', G: '#e0cfd2', B: '#4a3a66', T: '#7fe3df', D: '#8b7aa8' };

// 하늘: 위에서 아래로 여섯 띠, 해(달) 두 색, 구름의 밝은 면 / 가운데 / 그늘
const SKIES = [
  [['#2b2a5e', '#4a3f80', '#80549a', '#c0709c', '#ee9a94', '#ffcf9e'], ['#ffe9b8', '#ffc98a'], ['#ffe2cf', '#eba7ab', '#a8709f']],
  [['#23508f', '#2f69ab', '#4386c4', '#62a5d8', '#8cc5e6', '#bfe2ee'], ['#fffbe0', '#ffeaa0'], ['#ffffff', '#cfe4f2', '#8fb4d6']],
  [['#1f4a82', '#2b6399', '#3f82ae', '#62a3bd', '#96c5c6', '#d2e4c8'], ['#fff8d4', '#ffe08c'], ['#fffdf2', '#d6e5de', '#8fb3bd']],
  [['#2c3470', '#4c4388', '#875090', '#cb6480', '#f58d68', '#ffc26a'], ['#fff0b4', '#ffb158'], ['#ffdcb0', '#ee9a84', '#9a5c8a']],
  [['#151a46', '#1e255a', '#2d3472', '#434788', '#635c9e', '#8d78b2'], ['#fff6dc', '#dcd6f2'], ['#aaa9dc', '#6f6fb0', '#42437f']],
  [['#0b1030', '#10173f', '#172150', '#202e63', '#2d3f78', '#40558d'], ['#f6f4ff', '#c4cbf0'], ['#8591cc', '#525f9f', '#303b74']],
];
const TRIM = ['#ff7f8e', '#ffc45e', '#5fd6cb', '#b69aff'];   // 편대마다 다른 줄무늬

const LAND = 8.8;   // 착륙해서 멈추기까지 걸리는 초
const COUNT = 3.5, AWAY = 12;   // 시작하기 전에 세는 초, 이만큼 조종하지 않으면 멈춘다
const CALM = matchMedia('(prefers-reduced-motion:reduce)');

export class World {
  constructor(c) { this.c = c; this.g = c.getContext('2d'); this.t = 0; this.id = ''; document.addEventListener('visibilitychange', () => this.run()); }
  set(id, v, { planets = [], left = Infinity, day = '' } = {}) {   // left: 쉬는 시간이 끝나기까지 남은 초
    const was = this.id, mode = this.mode, rested = this.v?.kind === 'rest'; if (was !== id) { this.W = 0; this.bg = null; } if (was !== id || v.kind !== 'rest') this.off = CALM.matches; this.id = id; this.v = v; this.owns = planets;
    // 전투기: 공부 시간 park(활주로), 쉬는 시간 cockpit(바로 조종) → 끝나기 5초 전 land(착륙). 게임을 그만두었거나(off) 모두 끝나면 fly(대형 비행)
    const mine = this.mine && !this.still, down = mode === 'land' && this.t - this.m0 < LAND, up = mode === 'cockpit' || (mode === 'fly' && rested && !CALM.matches);
    if (id !== 'jet') this.mode = ''; else if (down && v.kind !== 'end' && (v.kind === 'class' || left <= 5 || this.t - this.m0 > 4)) ; else if (mine && up && (v.kind === 'class' || (v.kind === 'rest' && left <= 5))) { this.mode = 'land'; this.m0 = this.t; } else if (v.kind === 'class') this.mode = 'park'; else if (v.kind === 'end' || !mine || this.off) this.mode = 'fly'; else if (mode !== 'cockpit') { this.mode = 'cockpit'; this.fl = null; }
    if (mode !== this.mode) { if (mode && !(mode === 'land' && this.mode === 'park')) this.wipe = 1; this.onMode?.(this.mode, mode); this.run(); } if (!id) return this.run();
    const sky = id === 'space' ? day + (v.kind === 'class' ? v.i : v.kind === 'end' ? 'e' : 'r' + v.next) : id === 'jet' ? v.kind === 'class' ? v.i : v.kind === 'end' ? 9 : Math.max(0, v.next - 1) : 0, turn = sky !== this.sky; this.sky = sky;
    if (this.fit() || was !== id || turn) this.bake();
    if (!this.timer) this.run();
  }
  fit() {
    const a = this.c.clientWidth, b = this.c.clientHeight; if (!a || !b) return false;
    const px = this.px || Math.max(1.5, Math.round(Math.sqrt(a * b) / (this.id === 'jet' ? 148 : 107)) / 2), W = Math.round(a / px), H = Math.round(b / px); if (this.W === W && this.H === H) return false;
    this.c.width = this.W = W; this.c.height = this.H = H; return true;
  }
  // 쉬는 시간은 그대로 두고 게임만 그만하거나 다시 한다
  quit() { if (this.mode !== 'cockpit') return; this.off = true; this.mode = 'fly'; this.wipe = 1; this.onMode?.('fly', 'cockpit'); this.run(); }
  play() { if (this.id !== 'jet' || this.v?.kind !== 'rest' || this.mode === 'cockpit') return; this.off = false; const m = this.mode; this.mode = 'cockpit'; this.fl = null; this.wipe = 1; this.onMode?.('cockpit', m); this.run(); }
  // why: 'you' 직접 멈춤, 'away' 한동안 조종하지 않거나 다른 화면을 봄. 이어 할 때는 다시 3, 2, 1을 센다
  pause(on, why = 'you') { const s = this.fl; if (this.mode !== 'cockpit' || !s || !!s.held === on || (on && s.count > 0 && why === 'away')) return; if (on) s.held = why; else if (s.held === 'away' && !s.score) this.fl = null; else { s.held = ''; s.count = COUNT; s.last = s.now; s.tx = s.ty = 0; } this.onPause?.(on, why); }
  run() {
    clearInterval(this.timer); this.timer = 0; if (!this.id || document.hidden) return;
    this.draw(0); if (this.still || (CALM.matches && !['cockpit', 'land'].includes(this.mode))) return;
    let last = performance.now();
    this.timer = setInterval(() => { if (!this.c.isConnected) return clearInterval(this.timer); const n = performance.now(); if (this.mode === 'cockpit' && this.hold?.()) { last = n; this.pause(true, 'away'); return; } this.draw(Math.min(.3, (n - last) / 1000)); last = n; }, { cockpit: 33, fly: 50, land: 40 }[this.mode] || 130);
  }
  bake() { if (!this.W) return; this.bg = canvas(this.W, this.H); this.r = seeded({ cave: 11, space: 23, jet: 37 }[this.id]); this.planet = null; this.gemKey = null; this[this.id + 'Bake'](this.bg.getContext('2d')); this.draw(0); }
  draw(dt) { if (!this.bg || !this.c.clientWidth) return; this.t += dt; this.g.globalAlpha = 1; this.g.drawImage(this.bg, 0, 0); this[this.id](this.g, this.t, this.v, dt); this.g.globalAlpha = 1; }

  // ── 수정 동굴 ──
  caveBake(g) {
    const { W, H, r } = this, P = ['#120e2b', '#18153b', '#1c214d', '#20335f', '#264c70', '#2f6a80', '#4a8e92'], wave = (k, a) => { const q = Array.from({ length: 4 }, (_, i) => [(i + 1) * k * (.7 + r() * .6), r() * 6.3, a / (i + 1)]); return x => q.reduce((s, [f, p, m]) => s + Math.sin(x / W * 6.28 * f + p) * m, 0); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) box(g, step(P, clamp(1.02 - Math.hypot((x / W - .5) * 1.75, (y / H - .56) * 1.55)) ** 1.25, x, y), x, y);
    const spikes = (n, len) => Array.from({ length: n }, (_, i) => [(i + .15 + r() * .7) / n * W, (.014 + r() * .022) * (W + H) * .8, len * (.35 + r() * .65) * H]), rock = (top, low, side, c, edge, n, len) => {
      const a = wave(1.3, H * .022), b = wave(1.6, H * .018), A = spikes(n, len), B = spikes(Math.round(n * .7), len * .55), up = [], dn = [];
      for (let x = 0; x < W; x++) {
        const s = Math.abs(x / W - .5) * 2, k = s ** 3.2 * side * H, peak = (L, y) => Math.max(y, ...L.map(([cx, w, l]) => { const d = 1 - Math.abs(x - cx) / w; return d > 0 ? y + l * d ** 1.7 : 0; })), u = peak(A, top * H + a(x) + k), d = H - peak(B, (1 - low) * H + b(x) + k * .75);
        up[x] = Math.round(u); dn[x] = Math.round(d); box(g, c, x, 0, 1, up[x]); box(g, c, x, dn[x], 1, H - dn[x]);
      }
      for (let x = 0; x < W; x++) { box(g, edge, x, dn[x]); if (x % 3) box(g, edge, x, up[x] - 1); if ((x * 7) % 11 < 3) box(g, edge, x, dn[x] + 3 + (x * 5) % 9); }
      return { up, dn };
    };
    rock(.1, .78, .12, '#1b2049', '#2d3a6b', 11, .2);
    const pool = Math.round(H * .815); this.pool = pool; for (let y = pool; y < H; y++) for (let x = 0; x < W; x++) box(g, step(['#173557', '#1c4869', '#235f7c'], clamp(.9 - Math.abs(x / W - .5) * 1.6 - (y - pool) / H * 3), x, y), x, y);
    rock(.055, .9, .2, '#16143a', '#2a2759', 9, .15); const near = this.near = rock(.02, .97, .34, '#0f0c27', '#221d49', 8, .09);
    const fx = Math.round(W * (W > H ? .655 : .76)), fy = Math.round(H * (W > H ? .79 : .76));   // 모닥불을 피울 바위
    for (let x = fx - 34; x <= fx + 34; x++) { const d = Math.abs(x - fx) / 34, y = Math.round(fy + 1 + d ** 2.6 * H * .17 + (d > .5 ? Math.sin(x * .9) : 0)); box(g, '#0f0c27', x, y, 1, H - y); box(g, '#2c2658', x, y); }
    // 자랄 자리: 가장자리에서 안쪽으로, 바닥과 천장을 섞어서
    const spot = [[.09, 1], [.9, 1], [.2, 1], [.8, 1], [.05, -1], [.95, -1], [.3, 1], [.7, 1], [.15, -1], [.85, -1], [.02, 1], [.98, 1]], u = Math.sqrt(W * H) / 240;
    this.gems = spot.filter(([x]) => W > H || Math.abs(x - .5) > .25).map(([x, d], k) => { const X = Math.round(x * W), big = (1.35 - Math.abs(Math.abs(x - .5) - .38) * 2) * (d < 0 ? .72 : 1); return { x: X, y: d > 0 ? near.dn[clamp(X, 0, W - 1)] + 3 : near.up[clamp(X, 0, W - 1)] - 3, d, c: GEMS[k % 4], p: [-.62, .58, -.28, .3, .02].map((a, i) => ({ a: a + (r() - .5) * .16, l: [15, 17, 25, 22, 34][i] * u * big * (.85 + r() * .3), w: [2.4, 2.5, 3.1, 3, 3.9][i] * u * big, o: (i - 2) * 1.6 * u })) }; });
    this.motes = Array.from({ length: 16 }, () => [r() * W, H * (.2 + r() * .6), r() * 6.3, .4 + r()]);
  }
  cave(g, t, v) {
    const { W, H } = this, u = Math.sqrt(W * H) / 240, rest = v.kind !== 'class', none = rest && !v.next && v.kind === 'rest', L = (rest ? (none ? 0 : 1) : v.level) * this.gems.length, flick = Math.sin(t * 7) * .5 + Math.sin(t * 11.3) * .5;
    for (let i = 0; i < 9; i++) { const x = (W * .28 + i * W * .055 + Math.sin(t * .5 + i * 2) * 5), y = this.pool + 2 + (i * 5) % Math.max(4, H * .09); g.globalAlpha = .35 + .3 * Math.sin(t * 1.4 + i * 1.9); box(g, '#8fe0dc', x, y, 4 + i % 4 * 2, 1); } g.globalAlpha = 1;
    // 수정 그림은 자랄 때만 새로 그려 두고, 빛과 반짝임만 매번 얹는다
    const key = Math.round(L * 40); if (this.gemKey !== key) { this.gemKey = key; this.gemC = canvas(W, H); this.grow(this.gemC.getContext('2d'), key / 40, u); }
    this.gems.forEach((m, k) => { const lit = clamp(L - k), s = .2 + .8 * lit ** .7; if (lit) glow(g, m.c[3], m.x, m.y - m.d * 13 * u * s, 38 * u * Math.round(s * 8) / 8, lit * (.5 + .08 * Math.sin(t * 1.1 + k))); });
    g.drawImage(this.gemC, 0, 0);
    this.gems.forEach((m, k) => { if (L - k >= 1 && Math.sin(t * .9 + k * 2.1) > .93) { const q = m.p[4], x = m.x + Math.sin(q.a) * q.l, y = m.y - m.d * q.l * .8; box(g, '#fff', x - 2, y, 5, 1); box(g, '#fff', x, y - 2, 1, 5); } });
    for (const m of this.gems) {   // 두드린 수정은 번쩍이며 반짝이를 흩뿌린다
      const k = (t - m.hit) / .9; if (!(k >= 0 && k < 1)) continue; const y = m.y - m.d * 15 * u;
      glow(g, m.c[0], m.x, y, 30 * u, (1 - k) * .95);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, d = (9 + 25 * k ** .6) * u, s = k < .5 ? 2 : 1; g.globalAlpha = 1 - k; box(g, i % 2 ? '#ffffff' : m.c[1], m.x + Math.cos(a) * d, y + Math.sin(a) * d, s, s); } g.globalAlpha = 1;
    }
    // 랜턴
    const sw = Math.round(Math.sin(t * .8) * 1.4), lx = Math.round(W * (W > H ? .29 : .17)), ly = Math.round(H * (W > H ? .2 : .25)); glow(g, '#ffb45e', lx + sw, ly + 6, 56 * u, (v.on || rest ? .58 : .25) * (1 + flick * .1));
    for (let y = 0; y < ly; y++) box(g, '#4a3a5a', lx + sw * y / ly, y); const X = lx + sw; box(g, '#8a6a4e', X - 3, ly, 7, 2); box(g, '#5d4540', X - 4, ly + 2, 9, 1); box(g, '#ffd98a', X - 3, ly + 3, 7, 7); box(g, '#fff6d4', X - 1, ly + 5 - (flick > 0 ? 1 : 0), 3, 4); box(g, '#5d4540', X - 4, ly + 3, 1, 7); box(g, '#5d4540', X + 4, ly + 3, 1, 7); box(g, '#8a6a4e', X - 4, ly + 10, 9, 2);
    // 모닥불: 쉬는 시간에 켜진다
    const fx = Math.round(W * (W > H ? .655 : .76)), fy = Math.round(H * (W > H ? .79 : .76));
    if (rest) glow(g, '#ff9a4a', fx, fy - 5, 62 * u, .62 * (1 + flick * .12));
    for (const [x, w] of [[-8, 17], [-6, 13]]) box(g, x === -8 ? '#6e4638' : '#8f5f45', fx + x, fy - (x === -8 ? 2 : 4), w, 2); for (const x of [-10, -5, 4, 9]) box(g, '#4b4470', fx + x, fy, 4, 2);
    if (rest) {
      for (const [c, h, w] of [['#ff7a45', 15, 5], ['#ffb04d', 11, 3.6], ['#fff0b0', 6, 2]]) for (let y = 0; y < h; y++) { const k = 1 - y / h, a = Math.sin(t * 8 + y * .7) * (1 - k) * 2.4, ww = Math.max(0, Math.round(w * Math.sin(Math.min(1, k * 1.25) * 1.57) * (.85 + .15 * Math.sin(t * 9 + y)))); box(g, c, fx - ww + a, fy - 4 - y, ww * 2 + 1, 1); }
      for (let i = 0; i < 6; i++) { const q = (t * .45 + i / 6) % 1; g.globalAlpha = 1 - q; box(g, '#ffc46b', fx + Math.sin(i * 9 + t * 1.5) * 7 * (.4 + q), fy - 16 - q * 34); } g.globalAlpha = 1;
    }
    for (const [x, y, p, s] of this.motes) { g.globalAlpha = .25 + .45 * Math.abs(Math.sin(t * s * .7 + p)); box(g, '#bff6ea', x + Math.sin(t * .3 * s + p) * 9, y + Math.cos(t * .23 * s + p) * 6); }
  }

  // 화면의 (x, y)에 있는 수정. 왼쪽부터 몇 번째인지가 음이 된다
  onPlanet(x, y) { return this.id !== 'space' ? -1 : (this.homes || []).findIndex(h => Math.hypot(x / this.c.clientWidth * this.W - h[0], y / this.c.clientHeight * this.H - h[1]) < h[2]); }   // 누른 내 행성의 차례, 없으면 -1
  gemAt(x, y) {
    if (this.id !== 'cave' || !this.gems || this.v?.kind === 'class') return null; const { W, H } = this, k = W / this.c.clientWidth, X = x * k, Y = y * k, u = Math.sqrt(W * H) / 240; let best = null, near = 1;
    for (const m of this.gems) { const h = Math.max(...m.p.map(q => q.l)), d = Math.max(Math.abs(X - m.x) / Math.max(15 * u, 22 * k), Math.abs(Y - (m.y - m.d * h * .45)) / Math.max(h * .62, 22 * k)); if (d < near) { near = d; best = m; } }
    return best && { m: best, i: [...this.gems].sort((a, b) => a.x - b.x).indexOf(best) };
  }
  strike(m) { if (this.timer) { m.hit = this.t; this.draw(0); } }
  grow(g, L, u) {
    this.gems.forEach((m, k) => {
      const lit = clamp(L - k), s = .2 + .8 * lit ** .7, c = lit ? m.c : m.c.map(z => mix(z, '#241d4d', .55)), side = m.d;
      for (const q of m.p) {
        const l = q.l * s, w = Math.max(1, q.w * (.45 + .55 * s)), sx = Math.sin(q.a), cx = Math.cos(q.a) * -m.d, x = m.x + q.o, at = (a, b) => [x + sx * a - cx * b, m.y + cx * a + sx * b];
        poly(g, c[1], [at(0, -w), at(l * .74, -w), at(l, 0), at(l * .74, w), at(0, w)]); poly(g, c[2], [at(0, side * w * .25), at(l * .74, side * w * .25), at(l, 0), at(l * .74, side * w), at(0, side * w)]); poly(g, c[0], [at(l * .1, -side * w), at(l * .74, -side * w), at(l, 0), at(l * .7, -side * w * .4), at(l * .1, -side * w * .45)]);
      }
    });
  }

  // ── 별빛 우주 ──
  spaceBake(g) {
    this.r = seeded([...String(this.sky)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)); const { W, H, r } = this, N = 32, grid = Array.from({ length: N * N }, r), val = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, s = q => q * q * (3 - 2 * q), at = (a, b) => grid[(b & N - 1) * N + (a & N - 1)], m = (a, b, k) => a + (b - a) * k; return m(m(at(i, j), at(i + 1, j), s(f)), m(at(i, j + 1), at(i + 1, j + 1), s(f)), s(h)); };
    // 은하수의 기울기, 자리, 너비, 색을 교시마다 새로 정한다
    const P = ['#0a0d29', '#0f1136', ...[['#171647', '#241b58', '#3b2269', '#5d2f78', '#8a4186', '#bb6392', '#eba0a8'], ['#111c4d', '#15285f', '#1b3a78', '#25558f', '#3a7ba6', '#68a9c0', '#b6e0dc'], ['#171647', '#25195a', '#40236d', '#6b2f74', '#a14572', '#d5706f', '#f6b48a'], ['#12204a', '#173057', '#1f4766', '#2b6672', '#468c82', '#7dba97', '#cbe6b4'], ['#1a1750', '#2b1f6b', '#432c8c', '#6140ab', '#8660c4', '#b08cdb', '#e0c6f2']][Math.floor(r() * 5)]], tilt = (r() > .5 ? 1 : -1) * (.25 + r() * .75), mid = .38 + r() * .26, thin = 1.9 + r() * 1.1, S = Math.sqrt(W * H) / 4.2;
    paint(g, W, H, (x, y) => {
      const a = x / S, b = y / S, warp = val(a * 1.3 + 5, b * 1.3) * 1.6, n = val(a + warp, b + 3) * .5 + val(a * 2.1 + warp, b * 2.1 + 9) * .28 + val(a * 4.3, b * 4.3 + 2) * .15 + val(a * 8.6, b * 8.6) * .07;
      const d = Math.abs((y / H - mid) + (x / W - .5) * tilt), band = clamp(1 - d * thin); return step(P, .07 + clamp(n * 1.75 - .48) * band * .86, x, y);
    });
    const q = Math.sqrt(W * H) / 240; this.q = q;   // 멀리 있는 작은 달
    const wide = W > H, side = r() > .5, mx = Math.round(W * (wide ? side ? .17 + r() * .06 : .62 + r() * .05 : side ? .16 + r() * .06 : .8)), my = Math.round(H * (wide ? .24 + r() * .08 : side ? .27 + r() * .06 : .9)), R = Math.round((6 + r() * 4) * q); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R + R * .6) box(g, step(['#4a4680', '#8481b8', '#c9c8ea', '#f2f1ff'], clamp(.62 - (x * .6 + y * .7) / R * .55 - (Math.hypot(x + R * .3, y - R * .2) < R * .28 || Math.hypot(x - R * .35, y + R * .35) < R * .2 ? .28 : 0)), x + 64, y + 64), mx + x, my + y);
    // 별자리: 케똑 별자리 가운데서 몇 개를 뽑고, 하나는 아무렇게나 잇는다. 자리와 기울기도 그때그때 다르다
    const cells = (wide ? [[.3, .14], [.68, .84], [.47, .86], [.94, .5], [.07, .33], [.9, .9], [.4, .3]] : [[.3, .2], [.5, .36], [.5, .72], [.2, .84], [.82, .6], [.5, .62]]).map(p => [r(), p]).sort((a, b) => a[0] - b[0]).map(p => p[1]), shapes = Object.values(SIGNS).map(s => [r(), s]).sort((a, b) => a[0] - b[0]).map(s => s[1]), free = Array.from({ length: 5 + Math.floor(r() * 3) }, (_, i) => [i * .9 - 2.6 + r() * .5, (r() - .5) * 2.6]);
    this.signs = [[free, free.slice(1).map((_, i) => [i, i + 1])], ...shapes.slice(0, 2 + Math.floor(r() * 2))].map(([pts, L], i) => { const [cx, cy] = cells[i], a = (r() - .5) * 1.1, k = (5.4 + r() * 2.2) * q * (wide ? 1 : .9), flip = r() > .5 ? -1 : 1, at = pts.map(([x, y]) => [clamp(cx * W + (x * flip * Math.cos(a) - y * Math.sin(a)) * k, 3, W - 4), clamp(cy * H + (x * flip * Math.sin(a) + y * Math.cos(a)) * k, 3, H - 4), r() * 6.3]); g.globalAlpha = .42; for (const [m, n] of L) { const [x1, y1] = at[m], [x2, y2] = at[n], d = Math.hypot(x2 - x1, y2 - y1); for (let j = 3; j < d - 2; j += 2) box(g, '#a9b8ff', x1 + (x2 - x1) * j / d, y1 + (y2 - y1) * j / d); } g.globalAlpha = 1; return at; });
    this.stars = Array.from({ length: Math.round(W * H / 330) }, () => ({ x: r() * W, y: r() * H, z: r(), p: r() * 6.3, c: ['#ffffff', '#ffe7c4', '#cfe3ff', '#ffd3ea'][Math.floor(r() * 4)] }));
  }
  orb(i, R) {   // 고리 달린 행성 한 장
    const key = i + '|' + R; if (this.planet?.key === key) return this.planet.c; const S = Math.ceil(R * 2.1) * 2 + 1, c = canvas(S, S), g = c.getContext('2d'), m = (S - 1) / 2, P = PLANETS[i % PLANETS.length], T = P.slice(0, 5).reverse(), a = -.34 - i % 3 * .1, ca = Math.cos(a), sa = Math.sin(a);
    for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) {
      const d = Math.hypot(x, y), p = x * ca + y * sa, q = -x * sa + y * ca, e = Math.hypot(p / (R * 1.98), q / (R * .5)), ring = e <= 1 && e >= .68 && !(e > .83 && e < .87);
      if (ring && (q > 0 || d > R + .4)) { box(g, e > .87 ? P[6] : d > R && q < 0 ? mix(P[5], '#2a2050', .3) : P[5], x + m, y + m); continue; }
      if (d <= R + .25) { const z = Math.sqrt(Math.max(0, 1 - (d / R) ** 2)), light = (-x * .55 - y * .5) / R * .8 + z * .55, band = Math.sin(q / R * (7 + i % 3 * 2) + Math.sin(p / R * 2.5 + i) * .8) * .12, shade = q < 0 && q > -R * .2 && Math.abs(p) < R ? -.16 : 0; box(g, step(T, clamp(.34 + light * .62 + band + shade), x + m, y + m), x + m, y + m); }
    }
    this.planet = { key, c }; return c;
  }
  space(g, t, v) {
    const { W, H, q } = this, rest = v.kind !== 'class', none = v.kind === 'rest' && !v.next, L = none ? 0 : rest ? 1 : v.level, i = v.kind === 'end' ? (v.list?.length || 1) - 1 : none ? 0 : rest ? v.next - 1 : v.i, wide = W > H;
    for (const s of this.stars) { const x = ((s.x - t * (.15 + s.z * s.z * 1.5)) % W + W) % W, k = Math.sin(t * (.6 + s.z) + s.p); if (k < -.75) continue; g.globalAlpha = s.z > .6 ? 1 : .55; box(g, s.c, x, s.y); if (s.z > .95 && k > .2) { g.globalAlpha = .6; box(g, s.c, x - 1, s.y, 3, 1); box(g, s.c, x, s.y - 1, 1, 3); } } g.globalAlpha = 1;
    for (const S of this.signs) for (const [x, y, p] of S) { const k = .5 + .5 * Math.sin(t * 1.1 + p); g.globalAlpha = .7 + .3 * k; box(g, '#eef1ff', x - 1, y, 3, 1); box(g, '#eef1ff', x, y - 1, 1, 3); if (k > .9) { box(g, '#ffffff', x - 2, y, 5, 1); box(g, '#ffffff', x, y - 2, 1, 5); } } g.globalAlpha = 1;
    const f = (t % 17) / .9; if (f < 1) for (let k = 0; k < 9; k++) { g.globalAlpha = (1 - k / 9) * (1 - f * .5); box(g, '#fff6df', W * .62 - f * W * .3 + k * 2, H * .08 + f * H * .18 - k); } g.globalAlpha = 1;
    const R = Math.round((7 + 25 * L ** .85) * q), px = Math.round(W * (wide ? .81 : .68)), py = Math.round(H * (wide ? .29 : .27)), c = this.orb(i, R);
    glow(g, PLANETS[i % PLANETS.length][1], px, py, R * 2.3, .5);
    const planet = () => g.drawImage(c, px - (c.width - 1) / 2, py - (c.height - 1) / 2), own = this.owns[0], where = (p, z) => { const a = p[wide ? 'w' : 'h'] || z; return [a[0] * W, a[1] * H]; }, [hx, hy] = own ? where(own, wide ? [.13, .64] : [.22, .645]) : [0, 0], hr = own ? Math.round((wide ? 31 : 25) * q * PARTS.s[own.s][2]) : 0, A = own ? [hx, hy] : [W * .07, H * (wide ? .68 : .7)], B = [W * (wide ? .8 : .95), H * (wide ? .86 : .74)], Z = [px + R * .25, py + R * 1.35], curve = k => [0, 1].map(n => (1 - k) ** 2 * A[n] + 2 * k * (1 - k) * B[n] + k * k * Z[n]);
    // 항로: 내 행성이 있으면 거기서 떠나 가까운 행성부터 차례로 스쳐 지나 새 행성까지 저절로 이어진다
    const extra = this.owns.slice(1).map((p, j) => { const [x, y] = where(p, (wide ? [[.345, .2], [.625, .17], [.925, .68], [.3, .88]] : [[.34, .395], [.88, .44], [.12, .82], [.87, .775]])[j]); return { p, x, y, r: Math.round((wide ? 12 : 10) * q * PARTS.s[p.s][2]), j }; });
    if (own) { const key = [W, H, hr, R, A, ...extra.map(e => [e.x, e.y, e.r])].join(); if (this.routeKey !== key) { this.routeKey = key; this.route = course([hx, hy, hr], extra, [px, py, R], W, H); } }
    const at = k => { if (!own) return curve(k); const L = this.route, d = k * L.at(-1)[2], i = Math.max(1, L.findIndex(p => p[2] >= d)), a = L[i - 1], b = L[i], f = (d - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
    this.homes = own ? [[hx, hy, hr * 1.25]] : []; if (own) {
      for (const { p, x, y, r, j } of extra) { glow(g, colorOf(p.c)[2], x, y, r * 2, .35); drawPlanet(g, p, x, y, r, t + j * 9); this.homes.push([x, y, Math.max(r * 1.6, 9)]); }
      glow(g, colorOf(own.c)[2], hx, hy, hr * 1.9, .38); drawPlanet(g, own, hx, hy, hr, t); }
    const ship = (x, y, flip) => {
      x = Math.round(x - 8); y = Math.round(y - 5); SHIP.forEach((row, j) => [...row].forEach((k, n) => { if (SC[k]) box(g, SC[k], flip ? x + 16 - n : x + n, y + j); }));
      if (v.on || rest) for (let n = 0; n < 3; n++) { const l = Math.round(3 + 2 * Math.sin(t * 13 + n * 2)) + (n === 1 ? 3 : 0); box(g, n === 1 ? '#fff0b0' : '#ffb35c', flip ? x + 17 : x - l, y + 4 + n, l, 1); }
    };
    if (rest && !none) { const a = t * .5, x = px + Math.cos(a) * R * 1.75, y = py + Math.sin(a) * R * .75 + R * .25, back = Math.sin(a) < 0; if (back) ship(x, y, Math.sin(a) > 0); planet(); if (!back) ship(x, y, true); return; }
    planet(); const n = own ? Math.max(6, Math.round(this.route.at(-1)[2] / 8)) : Math.round(W / 9); for (let k = 0; k <= n; k++) { const p = at(k / n); if (k / n > L) g.globalAlpha = .38; box(g, k / n > L ? '#cdbcf0' : '#ffe2a8', p[0], p[1], 2, 2); } g.globalAlpha = 1;
    const p = at(L), z = at(Math.min(1, L + .02)), y = at(Math.max(0, L - .02)); ship(p[0], p[1] + Math.sin(t * 1.6) * 1.5 - 1, z[0] < y[0] - .5);
  }

  // ── 구름 위 전투기 ──
  jetBake(g) {
    const { W, H, r } = this, S = this.S = SKIES[this.sky > 5 ? 5 : this.sky], q = this.q = Math.sqrt(W * H) / 240, night = this.sky > 3, wide = W > H;
    paint(g, W, H, (x, y) => step(S[0], clamp(y / H * 1.22 + Math.sin(x / W * 3) * .02), x, y));
    if (night) for (let i = 0; i < W * H / 420; i++) { const y = r() * H * .6; g.globalAlpha = .35 + r() * .6; box(g, ['#fff', '#ffe7c4', '#cfe3ff'][i % 3], r() * W, y); } g.globalAlpha = 1;
    const sx = Math.round(W * (wide ? .8 : .74)), sy = Math.round(H * (wide ? .25 : .25)), R = Math.round((night ? 13 : 17) * q); glow(g, S[1][1], sx, sy, R * 3, .7); disc(g, S[1][1], sx, sy, R); disc(g, S[1][0], sx - R * .1, sy - R * .1, R * .82); if (night) for (const [x, y, k] of [[-.3, -.2, .2], [.25, .3, .26], [.3, -.35, .13]]) disc(g, S[1][1], sx + x * R, sy + y * R, R * k);
    const puff = k => {   // 구름 한 덩이: 아래는 평평하게, 위는 몽글몽글하게
      const n = 4 + Math.floor(r() * 3), w = Math.ceil(k * (n * .78 + 1.5)), h = Math.ceil(k * 1.75), c = canvas(w, h), a = c.getContext('2d'), B = Array.from({ length: n }, (_, i) => { const e = Math.sin((i + .6) / (n + .2) * 3.14); return [k * (.75 + i * .78), h - k * (.28 + e * .42), k * (.36 + e * .4) * (.88 + r() * .24)]; });
      for (const [d, t, z] of [[2, 0, 0], [1, -.1, -.1], [0, -.26, -.24]]) for (const [x, y, e] of B) disc(a, S[2][d], x + e * t, y + e * z, e * (d === 2 ? 1 : d ? .84 : .6)); return c;
    };
    // 먼 구름, 가까운 구름, 발아래 구름바다
    this.clouds = [[5, 9, .13, .42, 1.3, .55], [4, 15, .2, .6, 3.2, .9]].flatMap(([n, k, a, b, v, o]) => Array.from({ length: n }, (_, i) => ({ c: puff(k * q * (.75 + r() * .5)), x: (i + r() * .7) / n, y: H * (a + r() * (b - a)), v, o })));
    this.sea = [[.8, 15, 2.4, 1], [.875, 21, 5, 0]].map(([y, k, v, back], j) => { const w = W + Math.ceil(60 * q), c = canvas(w, Math.ceil(H * (1 - y) + k * q * 1.6)), a = c.getContext('2d'), top = k * q, tone = back ? [mix(S[2][0], S[2][1], .55), mix(S[2][1], S[2][2], .5), S[2][2]] : S[2], M = Math.ceil(w / (k * q * .8)), B = Array.from({ length: M }, (_, i) => [i / M * w, top + (r() - .5) * k * q * .5, k * q * (.55 + r() * .4)]); for (const [d, z] of [[2, 0], [1, .2], [0, .42]]) for (const [x, yy, e] of B) for (const o of [0, w, -w]) disc(a, tone[d], x + o - e * z * .5, yy + (d === 2 ? 0 : -e * z * .1), e * (1 - z)); for (let y2 = Math.round(top + k * q * .35); y2 < c.height; y2++) for (let x = 0; x < w; x++) { const f = clamp((y2 - top - k * q * .35) / (c.height - top) * 1.1); if (f > (BAYER[(y2 & 3) * 4 + (x & 3)] + .5) / 16 * .55) box(a, step([tone[1], tone[2], mix(tone[2], S[0][0], .45)], f, x, y2), x, y2); } return { c, y: y * H - top, v }; });
    this.field = canvas(W, H); this.fieldBake(this.field.getContext('2d')); this.jets = TRIM.map((c, i) => this.plane(c, (i ? .56 : .74) * q, i)); this.park = TRIM.map((c, i) => this.plane(c, [1.06, .76, .76, .64][i] * q, i, true)); if (this.mine) this.deckBake();
  }
  // 옆에서 본 쌍발 전투기. 기수에서 노즐까지가 100칸이다. 특정 기종이 아니라 요즘 전투기의 공통된 생김새를 따랐다
  plane(trim, k, no, gear) {
    const c = canvas(Math.ceil(108 * k) + 6, Math.ceil(45 * k) + 6), g = c.getContext('2d'), ox = Math.round(55 * k) + 3, oy = Math.round(26 * k) + 3, P = (col, ...L) => poly(g, col, L.map(([x, y]) => [ox + x * k, oy + y * k])), line = (col, x1, y1, x2, y2) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) * k)); for (let i = 0; i <= n; i++) box(g, col, ox + (x1 + (x2 - x1) * i / n) * k, oy + (y1 + (y2 - y1) * i / n) * k); };
    const T = '#727f94', M = '#97a4b6', L = '#c3ccd8', H = '#e6ebf2', D = '#566176', K = '#343d51', B = '#1a2030';
    P(K, [-12, -6.4], [-27.5, -22.5], [-34.5, -22.5], [-31, -5.6]); P(D, [-13.6, -6.4], [-28, -21.6], [-33.4, -21.6], [-30, -5.8]);   // 건너편 꼬리날개
    P(K, [6, -3], [-8, -9.5], [-15, -9.5], [-14, -3]);   // 건너편 주날개
    for (const [a, b, d] of [[-43, -50.5, 0], [-42, -48.5, -2.2]]) { P(B, [a, -4.2 + d], [b, -3 + d], [b, 2.4 + d], [a, 3.6 + d]); P('#6d6a70', [a - 1, -3.2 + d], [b + 1, -2.2 + d], [b + 1, -.6 + d], [a - 1, -.8 + d]); for (let x = a - 2; x > b; x -= 2) line('#2c3142', x, -3 + d, x, 2.4 + d); line('#a58f84', b, -2.4 + d, b, 1.8 + d); }   // 배기 노즐 꽃잎
    P(M, [50, 1.2], [44, -.9], [36, -3.1], [30, -4.4], [4, -7.6], [-12, -7.2], [-30, -5.8], [-44, -4.2], [-44, 3.4], [-31, 5.2], [-8, 6.8], [13, 6.6], [18, 4.6], [34, 4], [44, 2.9]);
    P(T, [44, -.9], [36, -3.1], [30, -4.4], [4, -7.6], [-12, -7.2], [-30, -5.8], [-44, -4.2], [-44, -1.4], [-20, -2.2], [16, -1.6], [34, -.4]);   // 어두운 윗면
    P(L, [44, 2.9], [34, 4], [18, 4.6], [13, 6.6], [-8, 6.8], [-31, 5.2], [-44, 3.4], [-44, 2.2], [-20, 4.2], [12, 3.8], [34, 2.2]); P(H, [30, -4.4], [4, -7.6], [-12, -7.2], [-30, -5.8], [-30, -5], [-12, -6.3], [4, -6.7], [29, -3.7]);
    P('#4b5466', [50, 1.2], [44, -.9], [37.5, -2.7], [37.5, 3.7], [44, 2.9]); P('#69748a', [49, .9], [44, -.6], [38, -2.4], [38, -1]); line(B, 50, 1.2, 53, 1.3);   // 레이돔과 피토관
    P(K, [19.5, -.6], [15, 7], [10, 7.2], [11, -.9]); P('#0c0f18', [18, .3], [14.4, 6.4], [11.6, 6.4], [12.6, .2]); P(H, [20.5, -1.4], [19.5, -.4], [3, -.9], [3, -1.8]); line(K, 10, 7, -30, 5.6);   // 공기흡입구와 앞전 연장
    P(B, [33, -3.8], [29, -7.2], [23, -10.6], [16, -11.2], [9, -9.8], [3, -7.2]); P('#8a6a3c', [31, -4.4], [28, -7], [22.6, -9.9], [16, -10.5], [9.4, -9.2], [5, -7.4]);   // 금빛 캐노피
    P('#2a2f42', [19, -5.6], [18.4, -8], [13, -8.4], [10, -7], [10, -6.4]); P('#e8ecf3', [20.4, -6.4], [20, -8.6], [17.6, -8.8], [17, -6.6]); P('#1b2030', [20.6, -7], [20.4, -8.2], [19, -8.2], [19, -7]); P('#4f5f3c', [20.5, -5.3], [20, -6.5], [16, -6.6], [15, -5.7]);   // 조종사
    line('#f6dca0', 27, -7.4, 22, -9.7); line('#f6dca0', 21, -9.9, 15, -10.2); line('#c79a55', 12, -9.6, 8, -8.6); line(K, 24.5, -4.8, 24.5, -9.4);
    for (const [x, a, b] of [[30, -3.8, 3.8], [6, -6.4, 3], [-4, -6.8, 6], [-16, -6.4, 6], [-29, -5.6, 5], [-38, -4.6, 4]]) line('#7c879a', x, a, x - .6, b); line('#828da0', 34, .6, 20, .4); line('#828da0', -18, 1.4, -42, .6); for (let x = -26; x < 2; x += 4) box(g, '#717c90', ox + x * k, oy - 4.4 * k);   // 패널 선과 리벳
    P(D, [-28, 1.4], [-41, 7.2], [-50, 7.2], [-46, 1.2]); P(M, [-28.6, 1], [-41, 6.2], [-48, 6.2], [-45, .8]); line(H, -28.6, 1, -41, 6.2);   // 수평꼬리날개
    P('#2b3244', [15, .4], [-11, 14.4], [-24, 14.4], [-27.5, .6]); P('#8f9bad', [13.4, .6], [-11.2, 13.2], [-22.6, 13.2], [-26, 1]); P('#b4bfcd', [13.4, .6], [-11.2, 13.2], [-14.6, 13.2], [3, 1]); line('#e6ebf2', 13.4, .6, -11.2, 13.2); line('#2b3244', 13, 0, -26, .2); P('#7a869a', [-18.5, 1.2], [-26, 1], [-22.6, 13.2], [-19, 13.2]); line('#6f7b90', -2, 7, -20, 6.8); line('#6f7b90', -8, 10.4, -21, 10.2);   // 주날개
    const missile = (x, y, l) => { P('#2a3040', [x - 1, y - 1.8], [x + 4, y - 1.8], [x + 3, y], [x, y]); P('#eef1f5', [x - l / 2, y], [x + l / 2, y], [x + l / 2, y + 1.5], [x - l / 2, y + 1.5]); P('#8d97a8', [x + l / 2, y], [x + l / 2 + 2.4, y + .8], [x + l / 2, y + 1.5]); P('#c6cdd8', [x - l / 2, y - 1.3], [x - l / 2 + 3, y], [x - l / 2 + 3, y + 1.5], [x - l / 2, y + 2.8]); P('#c6cdd8', [x + l / 4, y - .9], [x + l / 4 + 2, y], [x + l / 4 + 2, y + 1.5], [x + l / 4, y + 2.4]); box(g, '#e0b13e', ox + (x + l / 5) * k, oy + (y + .2) * k, 1, Math.max(1, Math.round(k))); };
    missile(-15.5, 13.6, 22); missile(-1, 10, 16);
    P(K, [-19, -6.6], [-36.4, -24], [-45, -24], [-45.4, -21.6], [-40.4, -4]); P(T, [-20.4, -6.2], [-36.8, -23], [-44.2, -23], [-39.4, -4.4]); P(M, [-20.4, -6.2], [-36.8, -23], [-39, -23], [-28.4, -5.8]); line(H, -20.4, -6.6, -36.8, -23); P(trim, [-34, -20.1], [-36.8, -23], [-44.2, -23], [-43.4, -20.1]); P('#eef1f5', [-33.2, -19.3], [-34, -20.1], [-43.4, -20.1], [-43.2, -19.3]); line('#5f6a7e', -41.2, -18.4, -36.4, -5.2);   // 수직꼬리날개와 비행대 띠
    if (k > .7) { const x = Math.round(ox - 34.5 * k), y = Math.round(oy - 15 * k); for (const [a, b, w, h] of k > 1 ? [[0, 3, 5, 3], [1, 2, 3, 1], [-1, 1, 1, 1], [1, 0, 1, 1], [3, 0, 1, 1], [5, 1, 1, 1]] : [[0, 2, 3, 2], [-1, 0, 1, 1], [1, -1, 1, 1], [3, 0, 1, 1]]) box(g, K, x + a, y + b, w, h); text(g, '#4b5569', '0' + (no + 1), ox + 31.5 * k, oy - 1.4 * k); disc(g, '#56617a', ox + 1 * k, oy - 2.8 * k, 2.2 * k); box(g, trim, ox + 1 * k - 1, oy - 2.8 * k - 1, 3, 3); }
    for (const [x, y, w] of [[26, -2.6, 5], [-27, -4, 5]]) box(g, '#c8f0b4', ox + x * k, oy + y * k, Math.max(2, Math.round(w * k)), 1); box(g, trim, ox - 42 * k, oy + 3.4 * k, Math.max(2, 3 * k), 1);
    if (gear) for (const [x, w, y] of [[27, 2.5, 4], [-9, 3.4, 6]]) { P('#8c97a8', [x - 1, y], [x + 1, y], [x + .8, 15], [x - .8, 15]); line('#5a6478', x + 3.6, y, x, 10); P(L, [x + 2, y], [x + 6.5, y], [x + 5.6, y + 4.4], [x + 2, y + 3.4]); line(K, x + 2, y + 3.4, x + 5.6, y + 4.4); disc(g, '#12151f', ox + x * k, oy + (18 - w) * k, w * k); disc(g, '#7f8a9d', ox + x * k, oy + (18 - w) * k, Math.max(0, w * .42 * k)); }
    const o = canvas(c.width, c.height), t = o.getContext('2d'); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) t.drawImage(c, x, y); t.globalCompositeOperation = 'source-in'; t.fillStyle = '#171c2b'; t.fillRect(0, 0, o.width, o.height); t.globalCompositeOperation = 'source-over'; t.drawImage(c, 0, 0); return { c: o, k, ox, oy };
  }
  fieldBake(g) {   // 쉬는 시간의 활주로
    const { W, H, S, r, q } = this, y = Math.round(H * .775), night = this.sky > 3, land = mix(S[2][2], '#2f5a58', night ? .25 : .6), hill = (h, a, c) => { const p = r() * 6; for (let x = 0; x < W; x++) { const t = Math.round(y - H * h * (.55 + .45 * Math.sin(x / W * a + p) * Math.cos(x / W * a * .47 + p * 2))); box(g, c, x, t, 1, y - t + 1); box(g, mix(c, S[2][0], .3), x, t); } };
    hill(.13, 7, mix(land, S[0][3], .55)); hill(.065, 11, mix(land, S[0][2], .25)); box(g, land, 0, y, W, H - y); for (let i = 0; i < W * 1.2; i++) box(g, mix(land, r() > .5 ? '#ffffff' : '#14204a', .13), r() * W, y + 1 + r() * (H - y), 2, 1);
    const a = Math.round(y + H * .035), b = Math.round(y + H * .125); for (let j = a; j < b; j++) box(g, step(['#5d678c', '#4c557a', '#3e4669'], (j - a) / (b - a), j & 3, j), 0, j, W, 1); box(g, '#dfe5f2', 0, a, W, 1); box(g, '#dfe5f2', 0, b, W, 1); this.road = [a, b];
    if (W > H) for (const [hx, hw] of [[.33, 42], [.55, 42], [.77, 42]]) { const cx = Math.round(W * hx), R = Math.round(hw * q * .5), hh = Math.round(13 * q); for (let i = -R; i <= R; i++) { const u = Math.round(hh * Math.sqrt(1 - (i / R) ** 2)); box(g, mix('#77839a', S[2][2], .35), cx + i, y - u, 1, u); box(g, mix('#a9b4c6', S[2][1], .3), cx + i, y - u, 1, 2); const v = Math.round(hh * .74 * Math.sqrt(Math.max(0, 1 - (i / (R * .76)) ** 2))); if (v) box(g, night ? '#3a3550' : '#2b3348', cx + i, y - v, 1, v); } if (night) glow(g, '#ffd58a', cx, y - 3, 13 * q, .8); }   // 격납고
    const x = Math.round(W * (W > H ? .13 : .16)), t = Math.round(30 * q), w = Math.round(4 * q); box(g, '#2b3762', x - w - 1, y - t, w * 2 + 3, t + 1); box(g, '#c9d3e6', x - w, y - t, w * 2 + 1, t); box(g, '#9dabc8', x + 1, y - t, w, t); box(g, '#2b3762', x - w - 4, y - t - 8, w * 2 + 9, 9); box(g, night ? '#ffe7a0' : '#9fe3ee', x - w - 3, y - t - 6, w * 2 + 7, 5); box(g, '#2b3762', x - w, y - t - 11, w * 2 + 1, 3); box(g, '#2b3762', x, y - t - 17, 1, 6); this.tower = [x, y - t - 18];
  }
  jet(g, t, v, dt) {
    const { W, H } = this, drift = k => { for (const c of this.clouds) { if (c.v !== k) continue; const w = W + c.c.width; g.globalAlpha = c.o; g.drawImage(c.c, Math.round(((c.x * w - t * c.v * (this.mode === 'park' ? .3 : 1.6)) % w + w) % w - c.c.width), Math.round(c.y)); } g.globalAlpha = 1; };
    if (this.mode === 'cockpit') this.cockpit(g, t, dt || 0);
    else if (this.mode === 'park') { drift(1.3); this.parked(g, t, v); }
    else if (this.mode === 'land') this.landing(g, t, v, t - this.m0, drift);
    else { drift(1.3); drift(3.2); this.sortie(g, t, this.still || CALM.matches ? 2.7 : (t * 1.15 + 2) % 15); }
    if (this.wipe > 0) { g.globalAlpha = clamp(this.wipe); box(g, this.S[2][0], 0, 0, W, H); g.globalAlpha = 1; this.wipe -= (dt || 0) * 1.6; }
  }
  // 쉬는 시간이 끝나기 5초 전: 동료들은 위로 지나가고 내 전투기는 천천히 내려앉아 공부할 때 서 있는 자리에서 멈춘다
  landing(g, t, v, u, drift) {
    const { W, H, q } = this, wide = W > H; drift(1.3);
    const pass = (u - .2) / 4.6; if (pass > 0 && pass < 1) for (const i of wide ? [3, 2, 1] : [2, 1]) { const J = this.jets[i], [dx, dy] = [0, [0, 17], [-44, -8], [-88, 12]][i], x = -W * .2 + pass * (W * 1.5 + 90 * q) + dx * q * (wide ? 1 : .7), y = H * .2 + dy * q * .8 - pass * H * .05; for (let d = 0; d < 60; d++) { g.globalAlpha = (1 - d / 60) * .6; box(g, d % 3 ? '#fff' : TRIM[i], x - 52 * J.k - d * 3, y + d * .1, 3, 1); } g.globalAlpha = 1; glow(g, '#ffa04a', x - 53 * J.k, y, Math.round(11 * J.k), .9); g.drawImage(J.c, Math.round(x - J.ox), Math.round(y - J.oy)); }
    this.parked(g, t, { ...v, level: v.kind === 'class' ? v.level : 0 }, true);
    const [a, b] = this.road, P = this.park[0], k = P.k, G = a + (b - a) * (wide ? 1.02 : 1), end = W * (wide ? .72 : .6), x0 = -60 * k, v0 = (end - x0) / 6.1, X = u < 3.6 ? x0 + v0 * u : u < 8.6 ? x0 + v0 * 3.6 + v0 * (u - 3.6) - v0 * (u - 3.6) ** 2 / 10 : end, up = u < 3.6 ? H * .34 * (1 - u / 3.6) ** 1.7 : 0, tilt = u < 3.9 ? -.1 : -.1 * clamp(1 - (u - 3.9) / .9), Y = G - 18 * k - up + (u > 8.6 ? 0 : Math.sin(t * 31) * (u > 3.6 ? .5 * (1 - (u - 3.6) / 5) : 0));
    g.globalAlpha = .4 * clamp(1 - up / (H * .4)); for (let d = -2; d <= 2; d++) box(g, '#0c1124', X - (44 - Math.abs(d) * 6) * k, G + d, (86 - Math.abs(d) * 12) * k, 1); g.globalAlpha = 1;
    for (let i = 0; i < 26; i++) { const s = u - 3.6 - (i % 13) * .035; if (s < 0 || s > 1.7) continue; const z = (2 + s * 7 * (.6 + i % 5 * .15)) * k; g.globalAlpha = (1 - s / 1.7) * .55; disc(g, i % 2 ? '#ffffff' : '#cfd6e4', x0 + v0 * 3.6 - 9 * k + (i % 13) * 2 * k - s * 9 * k, G - z * .6 - s * 4 * k, z * .7); } g.globalAlpha = 1;   // 바퀴가 닿을 때 이는 연기
    g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(X - 9 * k), Math.round(Y + 18 * k)); g.rotate(tilt); g.drawImage(P.c, Math.round(-P.ox + 9 * k), Math.round(-P.oy - 18 * k)); g.restore();
    if (u < 4.6) { glow(g, '#fff3c0', X + 30 * k, Y + 6 * k, 15 * k, .9); box(g, '#ffffff', X + 29 * k, Y + 5 * k, 3, 2); }   // 착륙등
  }
  // 공부 시간: 활주로에 선 대형. 활주로 불빛이 교시의 흐름을 보여 주고, 25%마다 동료가 들어와 선다
  parked(g, t, v, gone) {
    const { W, H, q } = this, wide = W > H, L = v.level, [a, b] = this.road, m = Math.round((a + b) / 2); g.drawImage(this.field, 0, 0); for (let x = 4; x < W; x += 22) box(g, '#f3f6ff', x, m, 10, 1);
    const [x0, y0] = this.tower; if (Math.sin(t * 2.4) > .2) glow(g, '#ff6a76', x0, y0, 9, .9); box(g, '#ff6a76', x0, y0 - 1, 2, 2);
    const n = Math.ceil(W / 13); for (let i = 0; i < n; i++) { const x = i * 13 + 5, on = i / n < L, tip = Math.floor(L * n) === i; if (on || tip) glow(g, '#ffd277', x, b + 3, 7, tip ? .55 + .4 * Math.sin(t * 4) : .6); box(g, on ? '#fff3c4' : '#a98a63', x, b + 2, 2, 2); }
    const spot = wide ? [[.72, 1.02], [.4, .16], [.2, .95], [.1, .1]] : [[.6, 1], [.3, .05], [.14, .62], [.9, -.3]];
    for (const i of wide ? [3, 1, 2, 0] : [1, 0]) {
      const join = i ? clamp((L - i * .25) / .05) : 1; if (!join || (gone && !i)) continue; const J = this.park[i], k = J.k, e = 1 - (1 - join) ** 3, X = spot[i][0] * W - (1 - e) * W * .9, G = a + (b - a) * spot[i][1], Y = G - 18 * k;
      g.globalAlpha = .4; for (let d = -2; d <= 2; d++) box(g, '#0c1124', X - (44 - Math.abs(d) * 6) * k, G + d, (86 - Math.abs(d) * 12) * k, 1); g.globalAlpha = 1;
      g.drawImage(J.c, Math.round(X - J.ox), Math.round(Y - J.oy));
      if (!i) { const lx = X + 27 * k; for (const m of [0, 4]) box(g, '#e2b23f', lx + m * k * .8, Y - 4 * k, 1, 22 * k); for (let y = -3; y < 17; y += 3) box(g, '#e2b23f', lx, Y + y * k, Math.max(2, 3.4 * k), 1); }   // 탑승 사다리
      if (Math.sin(t * 3 + i * 1.3) > .6) { glow(g, '#ff5d6c', X - 43 * k, Y - 24 * k, 6, 1); glow(g, '#7dffb0', X - 14 * k, Y + 10 * k, 5, 1); }
      const f = (t * .3 + i * .4) % 5; if (f < .7) for (let y = -6; y < 3; y++) { g.globalAlpha = .5; box(g, '#fff', X + (-40 + f / .7 * 84 - y) * k, Y + y * k, 3, 1); } g.globalAlpha = 1;   // 기체를 스치는 빛
    }
  }
  // 대형 비행: 왼쪽에서 들어와 한 바퀴 돌고 오른쪽으로 나간다. u는 0~13
  sortie(g, t, u) {
    const { W, H, q } = this, wide = W > H, sea = s => { const w = s.c.width, o = Math.round(t * s.v * 1.8) % w; g.drawImage(s.c, -o, Math.round(s.y)); g.drawImage(s.c, w - o, Math.round(s.y)); }, R = Math.min(H * .25, W * .24), cx = W * (wide ? .46 : .5), cy = H * (wide ? .69 : .66);
    const path = s => s < 4 ? [cx - W * .85 * (1 - s / 4), cy, 0] : s < 9 ? (a => [cx + Math.sin(a) * R, cy - (1 - Math.cos(a)) * R, -a])((s - 4) / 5 * 6.2832) : [cx + W * 1.05 * (s - 9) / 4, cy, 0], at = (i, s) => { const [x, y, a] = path(s), [dx, dy] = [[0, 0], [-44, 17], [-44, -17], [-88, 0]][i].map(z => z * q * (wide ? 1 : .62)); return [x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a), a]; };
    sea(this.sea[0]);
    for (let i = 3; i >= 0; i--) for (let d = 46; d >= 1; d--) { const s = u - d * .05; if (s < 0) continue; const [x, y, a] = at(i, s), k = this.jets[i].k; g.globalAlpha = (1 - d / 47) * .85; const z = 1 + d / 20; box(g, d % 3 ? '#ffffff' : TRIM[i], x - Math.cos(a) * 52 * k, y - Math.sin(a) * 52 * k, Math.round(z), Math.round(z)); } g.globalAlpha = 1;
    for (let i = 3; i >= 0; i--) { const [x, y, a] = at(i, u), k = this.jets[i].k, ca = Math.cos(a), sa = Math.sin(a), len = (11 + 3 * Math.sin(t * 23 + i * 2)) * k; glow(g, '#ffa04a', x - ca * 53 * k, y - sa * 53 * k, Math.round(14 * k), .9); for (const m of [-2.6, .2]) for (let d = 0; d < len; d++) { const p = d / len, w = Math.max(1, Math.round((1 - p) * 3 * k)), bx = x - ca * (50 * k + d) - sa * m * k, by = y - sa * (50 * k + d) + ca * m * k; box(g, Math.floor(d / (2.4 * k)) % 2 ? '#fff3cf' : p < .5 ? '#ffc35a' : '#ff7a45', bx - w / 2, by - w / 2, w, w); } const c = this.spin(i, a); g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); }
    sea(this.sea[1]);
  }
  spin(i, a) {   // 기울인 그림은 32방향만 만들어 두고 쓴다
    const J = this.jets[i], n = ((Math.round(a / 6.2832 * 32) % 32) + 32) % 32; J.r ??= []; if (J.r[n]) return J.r[n]; const S = Math.ceil(Math.hypot(J.c.width, J.c.height)) | 1, c = canvas(S, S), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.translate(S / 2, S / 2); g.rotate(n / 32 * 6.2832); g.drawImage(J.c, -J.ox, -J.oy); return J.r[n] = c;
  }

  // ── 조종석 미니 게임 ── 고리를 지나면 점수를 얻고, 이어서 지나면 더 크게 오른다
  deckBake() {
    const { W, H, S, r, q } = this, wide = W > H, D = this.D = Math.ceil(Math.hypot(W, H) * 1.5) | 1, night = this.sky > 3, c = this.back = canvas(D, D), g = c.getContext('2d'), h = D >> 1;
    const T = [S[0][5], S[2][0], mix(S[2][0], S[2][1], .5), S[2][1], mix(S[2][1], S[2][2], .6), S[2][2]]; paint(g, D, D, (x, y) => { if (y < h) return step(S[0], clamp(1.02 - (h - y) / (H * .95)), x, y); const d = (y - h) / (H * .9), n = Math.sin((x - h) / (5 + d * 46) + Math.sin(d * 40) * 2) * Math.sin(d * 52) * .13; return step(T, clamp(.12 + d * .95 + n), x, y); });
    if (night) for (let i = 0; i < D * D / 900; i++) { g.globalAlpha = .4 + r() * .6; box(g, '#fff', r() * D, r() * h * .92); } g.globalAlpha = 1;
    const sx = h + W * .2, sy = h - H * .24, R = Math.round((night ? 9 : 11) * q); glow(g, S[1][1], sx, sy, R * 3, .8); disc(g, S[1][1], sx, sy, R); disc(g, S[1][0], sx - 1, sy - 1, R * .8);
    for (let i = 0; i < D / 7; i++) { const x = r() * D, k = 2 + r() * 4 * q; disc(g, S[2][1], x, h + 1, k); disc(g, S[2][0], x - 1, h, k * .75); }   // 수평선의 구름
    const puff = k => { const c = canvas(k * 4.4, k * 2.2), a = c.getContext('2d'), B = [[.9, .62], [1.7, .85], [2.6, 1], [3.5, .66]]; for (const [d, z, o] of [[2, 1, 0], [1, .84, .12], [0, .6, .3]]) for (const [x, e] of B) disc(a, d === 2 ? mix(S[2][1], S[2][2], .35) : S[2][d], (x - o * .5) * k, k * 2.1 - e * k * .75 - o * k * .4, e * k * .74 * z); return c; }; this.puff = puff(Math.round(13 * clamp(q, .8, 1.3)));
    this.tail = TRIM.map((t, no) => { const k = .84 * q, c = canvas(Math.ceil(66 * k) + 4, Math.ceil(36 * k) + 4), g = c.getContext('2d'), ox = c.width / 2, oy = 22 * k, p = (col, ...L) => poly(g, col, L.map(([x, y]) => [ox + x * k, oy + y * k])); for (const m of [1, -1]) { p('#3b4458', [m * 5, -3], [m * 28, 2.6], [m * 28, 4.2], [m * 5, 3]); p('#9aa6b7', [m * 5, -2.4], [m * 27, 2.6], [m * 27, 3.2], [m * 5, 1.4]); p('#eef1f5', [m * 27.4, 1.4], [m * 30.6, 1.4], [m * 30.6, 4.6], [m * 27.4, 4.6]); p('#dfe4ec', [m * 15, 3.2], [m * 18, 3.2], [m * 18, 6.4], [m * 15, 6.4]); p('#5d687c', [m * 7, 1], [m * 19, 5.6], [m * 18, 6.8], [m * 7, 4]); p('#2c3346', [m * 5.4, -3], [m * 12.6, -19], [m * 15, -19], [m * 9.4, -1.6]); p('#8591a4', [m * 6.6, -3], [m * 12.9, -18], [m * 14, -18], [m * 8.4, -2.4]); p(t, [m * 11.6, -15], [m * 12.9, -18], [m * 14, -18], [m * 13.2, -15]); }
      p('#3b4458', [-10.5, -3.4], [-4, -6.4], [4, -6.4], [10.5, -3.4], [10.5, 3.4], [6, 6.4], [-6, 6.4], [-10.5, 3.4]); p('#a5b0c0', [-9.4, -3], [-3.6, -5.4], [3.6, -5.4], [9.4, -3], [9.4, 2.8], [-9.4, 2.8]); p('#8a6a3c', [-2.4, -5.2], [-1.4, -8.2], [1.4, -8.2], [2.4, -5.2]);
      for (const m of [-1, 1]) { const x = ox + m * 4.9 * k, y = oy + .9 * k; disc(g, '#14171f', x, y, 4.7 * k); disc(g, '#6b6468', x, y, 3.9 * k); disc(g, '#ff8a3c', x, y, 3 * k); disc(g, '#ffd479', x, y, 2 * k); disc(g, '#fffbe6', x, y, k); } return c; });
    // 조종석 틀: 캐노피 활대와 거울, 눈부심막이, HUD 유리, 다기능 화면
    const f = this.frame = canvas(W, H), a = f.getContext('2d'), G1 = '#0f1218', G2 = '#1d222c', G3 = '#333b49', G4 = '#56617a', top = this.dash = Math.round(H * (wide ? .725 : .755)), u = clamp(q, .7, 2), pl = (c, ...L) => { poly(a, c, L); poly(a, c, L.map(([x, y]) => [W - x, y])); };
    for (const [x, y, n] of [[.3, .05, 34], [.35, .05, 14]]) for (let i = 0; i < n * u; i++) { a.globalAlpha = .09; box(a, '#fff', W * x - i * .9, H * y + i * 1.5, 6, 2); } a.globalAlpha = 1;
    const rail = wide ? t => [W * (.5 - .5 * Math.sin(t * 1.5708) ** .8 * .93), H * (.022 + (1 - Math.cos(t * 1.5708)) * .8)] : t => [W * (.5 - .5 * Math.min(1, t * 1.5)), H * (.016 + Math.max(0, t - .55) ** 1.4 * 2.2)], rw = (wide ? 6 : 4) * u;
    for (let i = 0; i <= 260; i++) { const [x, y] = rail(i / 260); for (const X of [x, W - x]) { box(a, G1, X - rw / 2 - 1, y - rw / 2 - 1, rw + 2, rw + 2); } } for (let i = 0; i <= 260; i++) { const [x, y] = rail(i / 260); for (const X of [x, W - x]) { box(a, G2, X - rw / 2, y - rw / 2, rw, rw); box(a, G3, X - rw / 2, y - rw / 2, rw, Math.max(1, rw * .3)); } } for (let i = 14; i < 250; i += 16) { const [x, y] = rail(i / 260); for (const X of [x, W - x]) box(a, G4, X, y); }   // 활대의 나사
    for (const m of wide ? [-1, 0, 1] : [0]) { const x = W / 2 + m * W * .17, y = H * (m ? .062 : .03), w = Math.round(15 * u), h = Math.round(6 * u); box(a, G1, x - w, y, w * 2, h + 2); box(a, S[0][4], x - w + 2, y + 1, w * 2 - 4, h); box(a, S[2][0], x - w + 2, y + 1 + h * .6, w * 2 - 4, Math.ceil(h * .4)); box(a, '#9aa6b7', x + w * .25, y + 2, 2, h - 3); box(a, '#9aa6b7', x + w * .25 + 5, y + 2, 2, h - 3); }   // 뒤를 비추는 거울
    for (let x = 0; x < W; x++) { const d = Math.abs(x / W - .5) * 2, y = Math.round(top + d ** 2.4 * H * .045 - (d < .34 ? H * .018 * Math.min(1, (.34 - d) * 14) : 0)); for (let j = y; j < H; j++) box(a, step(['#2b313d', '#1f242e', '#161a22', '#0f1218'], (j - y) / (H - y) * 1.3, x, j), x, j); box(a, G4, x, y); box(a, G3, x, y + 1); box(a, '#090b10', x, y + Math.round(5 * u)); }
    const mfd = (cx, cy, w, h) => { const x = Math.round(cx - w / 2), y = Math.round(cy - h / 2); w = Math.round(w); h = Math.round(h); box(a, '#090b10', x - 6, y - 6, w + 12, h + 12); box(a, G3, x - 5, y - 5, w + 10, h + 10); box(a, G2, x - 4, y - 4, w + 8, h + 8); box(a, '#05070b', x, y, w, h); for (let i = 0; i < 5; i++) { const q1 = x + 2 + i * (w - 6) / 4, q2 = y + 2 + i * (h - 6) / 4; for (const [A, B, C, D2] of [[q1, y - 4, 3, 2], [q1, y + h + 2, 3, 2], [x - 4, q2, 2, 3], [x + w + 2, q2, 2, 3]]) box(a, '#8792a6', A, B, C, D2); } return [x, y, w, h]; };
    const mw = wide ? H * .205 : W * .225, mh = wide ? H * .165 : W * .2, my = top + (wide ? H * .15 : H * .078); this.mfd = [mfd(W * (wide ? .235 : .17), my, mw, mh), mfd(W * (wide ? .765 : .83), my, mw, mh)];
    if (wide) { const ux = Math.round(W / 2 - 24 * u), uy = Math.round(top + 2 * u); box(a, '#090b10', ux, uy, 48 * u, 17 * u); box(a, G2, ux + 1, uy + 1, 48 * u - 2, 17 * u - 2); box(a, '#0a2018', ux + 4, uy + 3, 40 * u, 7); text(a, '#7dffb0', 'KETTOK 01', ux + 7, uy + 4); for (let i = 0; i < 9; i++) box(a, '#6f7b90', ux + 5 + i * 4.3 * u, uy + 12 * u, 3 * u, 2 * u); }
    const lamp = ['#ff5d6c', '#ffc45e', '#7dffb0', '#7dffb0']; if (wide) for (let i = 0; i < 4; i++) for (const m of [0, 1]) { const x = W * (m ? .605 : .352) + i * 7 * u, y = top + H * .085; box(a, '#090b10', x - 1, y - 1, 5 * u, 4 * u); box(a, mix(lamp[i], '#1d222c', i < 2 ? .6 : .1), x, y, 3 * u, 2 * u); box(a, '#8792a6', x + u, y + 9 * u, 1, 3 * u); box(a, '#c9d1de', x + u - 1, y + 8 * u, 3, 2); }
    // HUD 유리와 받침
    const hw = Math.round((wide ? H * .25 : W * .3)), hy = Math.round(H * (wide ? .17 : .24)), hb = Math.round(top - H * .012); this.hud = [W / 2, H * (wide ? .42 : .43), hw, hy, hb]; a.globalAlpha = this.sky > 3 ? .07 : .2; box(a, this.sky > 3 ? '#a8ffd8' : '#eafff5', W / 2 - hw, hy, hw * 2, hb - hy); a.globalAlpha = .4; for (const X of [W / 2 - hw, W / 2 + hw]) box(a, '#cfeee2', X, hy + 3, 1, hb - hy - 3); box(a, '#cfeee2', W / 2 - hw + 3, hy, hw * 2 - 5, 1); a.globalAlpha = 1; pl(G2, [W / 2 - hw - 2 * u, hb + 4], [W / 2 - hw - 1, hb - 22 * u], [W / 2 - hw + 1, hb - 22 * u], [W / 2 - hw + 4 * u, hb + 4]);
    if (wide) { pl('#0c0f15', [0, H], [0, H * .8], [W * .055, H * .83], [W * .085, H]); }
  }
  // 시작하기 전: 레이더 바늘이 1초에 한 바퀴 돌며 3, 2, 1을 센다
  radar(g, cx, cy, R, s) {
    const go = s.count <= 0, n = Math.min(3, Math.ceil(s.count)), part = s.count > 3 ? 0 : 1 - (s.count - Math.floor(s.count)) % 1, turn = part * 6.2832, fade = go ? clamp(s.go / .5) : s.count > 3 ? clamp((COUNT - s.count) / .3) : 1; cx = Math.round(cx); cy = Math.round(cy);
    g.globalAlpha = .86 * fade; disc(g, '#04140e', cx, cy, R); g.globalAlpha = fade;
    if (!go && s.count <= 3) for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (d > R - 2 || d < 2) continue; const back = ((turn - Math.atan2(x, -y)) % 6.2832 + 6.2832) % 6.2832; if (back < 1.5) { const k = 1 - back / 1.5; if (k > .93 || k * .75 > BAYER[(y & 3) * 4 + (x & 3)] / 16) { box(g, k > .93 ? '#b6ffd9' : k > .5 ? '#2f9a68' : '#1b5f42', cx + x, cy + y); } } }
    const C = '#3fae7c'; for (const k of [1, .66, .33]) for (let i = 0, m = Math.round(R * k * 6.3); i < m; i++) { if (k < 1 && i % 3 === 2) continue; const b = i / m * 6.2832; box(g, k === 1 ? '#8dffc4' : C, cx + Math.cos(b) * R * k, cy + Math.sin(b) * R * k); }
    for (let d = -R; d <= R; d += 2) { box(g, C, cx + d, cy); box(g, C, cx, cy + d); } for (let i = 0; i < 36; i++) { const b = i / 36 * 6.2832, l = i % 3 ? 2 : 5; for (let j = 1; j <= l; j++) box(g, '#8dffc4', cx + Math.cos(b) * (R - j), cy + Math.sin(b) * (R - j)); }
    for (const [a, d, c] of [[.9, .74, '#ffd75e'], [2.5, .5, '#8dffc4'], [4.3, .82, '#8dffc4'], [5.4, .46, '#ff8fb8']]) { const back = ((turn - a) % 6.2832 + 6.2832) % 6.2832, on = s.count > 3 ? 0 : 1 - back / 6.2832; if (on > .25) { g.globalAlpha = on * fade; box(g, c, cx + Math.sin(a) * R * d - 1, cy - Math.cos(a) * R * d - 1, 3, 3); g.globalAlpha = fade; } }   // 바늘이 지나가면 켜졌다가 흐려지는 점
    const word = go ? 'GO' : String(n), z = Math.max(3, Math.round(R * (go ? .17 : .185) * (1 + (go ? 0 : .22 * Math.max(0, 1 - part * 5))))), x0 = cx - Math.round((word.length * 4 - 1) * z / 2), y0 = cy - Math.round(2.5 * z); for (const [c, e] of [['#04140e', Math.max(1, Math.round(z * .35))], [go ? '#ffe08a' : '#f2fff8', 0]]) [...word].forEach((ch, i) => [...FONT[ch]].forEach((v, j) => { for (let k = 0; k < 3; k++) if (v >> 2 - k & 1) box(g, c, x0 + (i * 4 + k) * z - e, y0 + j * z - e, z + e * 2, z + e * 2); })); g.globalAlpha = 1;
  }
  steer(x, y) { if (!this.fl) return; Object.assign(this.fl, { tx: clamp(x, -1, 1), ty: clamp(y, -1, 1) }); }
  rollOver() { const s = this.fl; if (this.mode !== 'cockpit' || !s || s.roll >= 0 || s.cool > 0 || s.held || s.count > 0) return false; s.last = s.now; s.roll = 0; s.dir = s.ax < 0 ? -1 : 1; return true; }
  cockpit(g, t, dt) {
    const { W, H, D, q } = this, wide = W > H, r = Math.random, f = Math.min(H, W * 1.25) * .95;
    const s = this.fl ??= { x: 0, y: 0, ax: 0, ay: 0, tx: 0, ty: 0, roll: -1, dir: 1, idle: true, count: COUNT, now: 0, last: 0, held: '', score: 0, ranked: 0, combo: 0, best: 0, hits: 0, loops: 0, time: 0, lv: 1, cool: 0, wind: 0, rings: [], lx: 0, ly: 0, fx: [], puffs: Array.from({ length: 34 }, (_, i) => ({ x: (r() - .5) * 520, y: i < 27 ? 50 : -26 - r() * 46, z: 20 + r() * 420, k: .7 + r() * .9 })) };
    dt = s.held ? 0 : Math.min(dt, .1); t = s.now += dt; if (s.tx || s.ty) s.last = t; else if (!s.held && s.count <= 0 && t - s.last > AWAY) this.pause(true, 'away');
    if (s.count > 0 && dt) { const n = Math.ceil(s.count); s.count -= dt; if (Math.ceil(s.count) !== n || s.beep == null) { s.beep = Math.ceil(s.count); if (s.beep < 4) this.onCount?.(s.beep); } if (s.count <= 0) { s.last = t; s.go = .7; s.beep = null; } } s.idle = s.count > 0; if (s.go > 0) s.go -= dt;
    if (!s.idle) s.time += dt; s.cool = Math.max(0, s.cool - dt);
    // 30초마다 한 단계씩, 10단계까지: 점점 빨라지고 고리가 작아진다. 3단계부터 고리가 움직이고 5단계부터 옆바람이 분다
    const lv = Math.min(10, 1 + Math.floor(s.time / 30)); if (lv !== s.lv) { s.lv = lv; this.onLevel?.(lv); } s.wind = lv > 4 ? Math.sin(t * .55) * (lv - 3) * 3.4 : 0;
    const speed = 92 + (lv - 1) * 9 + Math.min(24, s.combo * 2), aim = s.rings.find(o => o.z > 6 && !o.hit);
    s.ax += (s.tx - s.ax) * Math.min(1, dt * 5); s.ay += (s.ty - s.ay) * Math.min(1, dt * 5); s.x = clamp(s.x + (s.ax * 50 + s.wind) * dt, -80, 80); s.y = clamp(s.y + s.ay * 38 * dt, -38, 30); if (s.roll >= 0) { s.roll += dt / 1.15; if (s.roll >= 1) { s.roll = -1; s.cool = 2; } }
    const far = s.rings.at(-1)?.z ?? 120; if (far < 290) { s.lx = clamp(s.lx + (r() - .5) * (48 + lv * 3), -60, 60); s.ly = clamp(s.ly + (r() - .5) * (28 + lv * 2), -26, 18); s.rings.push({ x: s.lx, y: s.ly, bx: s.lx, z: far + speed * (1.1 - lv * .03), star: r() < .22, r: 10.5 - (lv - 1) * .4, sway: lv > 2 ? Math.min(13, (lv - 1) * 1.8) : 0, p: r() * 6.3 }); }
    for (const o of s.rings) { if (!s.idle) o.z -= speed * dt; if (o.sway) o.x = o.bx + Math.sin(t * 1.5 + o.p) * o.sway; if (!o.hit && !o.gone && o.z < 5) { if (Math.hypot(o.x - s.x, o.y - s.y) < o.r + 2) { o.hit = true; if (!s.idle) { s.combo++; s.best = Math.max(s.best, s.combo); s.hits++; const n = (8 + 2 * lv) * Math.min(5, 1 + Math.floor(s.combo / 3)) * (o.star ? 3 : 1), spin = s.roll >= 0 ? 30 + 10 * Math.min(5, s.combo) : 0; if (spin) s.loops++; s.score += n + spin; if (s.time <= 600) s.ranked = s.score; s.fx.push({ t: 0, star: o.star || spin }); this.onRing?.(n + spin, s, spin); } else s.fx.push({ t: 0 }); } else { o.gone = true; if (!s.idle && s.combo) { s.combo = 0; this.onRing?.(0, s); } } } } s.rings = s.rings.filter(o => o.z > 2);
    for (const p of s.puffs) { p.z -= speed * dt; if (p.z < 9) { p.z += 420; p.x = s.x + (r() - .5) * 520; } }
    const turn = s.roll < 0 ? 0 : s.dir * 6.2832 * (s.roll < .5 ? 2 * s.roll ** 2 : 1 - (2 - 2 * s.roll) ** 2 / 2), a = -s.ax * .48 - turn, cx = W / 2, cy = H * (wide ? .4 : .42) - s.ay * H * .09 - s.y / 38 * H * .05, shake = s.combo > 8 ? Math.sin(t * 40) * .5 : 0;
    g.imageSmoothingEnabled = false; g.save(); g.translate(Math.round(cx), Math.round(cy + shake)); g.rotate(a); g.drawImage(this.back, Math.round(-D / 2 - s.x * .22), Math.round(-D / 2));
    const all = [...s.puffs.map(p => [p.z, p]), ...s.rings.map(o => [o.z, o, 1])].sort((a, b) => b[0] - a[0]);
    for (const [z, o, ring] of all) {
      const k = f / z, x = (o.x - s.x) * k, y = (o.y - s.y) * k; if (Math.abs(x) > D / 2 + 90 || Math.abs(y) > D) continue;
      if (!ring) { const w = this.puff.width * k * o.k * .36, h = this.puff.height * k * o.k * .36; g.globalAlpha = clamp((430 - z) / 90) * clamp((z - 8) / 22) * .93; g.drawImage(this.puff, Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h)); g.globalAlpha = 1; continue; }
      if (o.hit) continue; const R = o.r * k, n = Math.max(14, Math.min(120, Math.round(R * 4))), w = Math.max(1, Math.round(k * .95)), next = o === aim, C = o.star ? ['#ff8fb8', '#ffd3e6'] : next ? ['#ffb938', '#fff1b0'] : ['#d99a3a', '#ffd98a']; g.globalAlpha = clamp((330 - z) / 60); if (next) glow(g, C[0], x, y, Math.min(70, R * 1.45), .4); g.globalAlpha = clamp((330 - z) / 60);
      for (let i = 0; i < n; i++) { const b = i / n * 6.2832 + t * .6; box(g, Math.floor(i / n * 16) % 2 ? C[0] : C[1], x + Math.cos(b) * R - w / 2, y + Math.sin(b) * R - w / 2, w + 1, w + 1); }
      const e = Math.max(1, Math.round(k * .8)); if (o.star) { box(g, '#fff', x - e * 2, y, e * 4 + 1, e); box(g, '#fff', x, y - e * 2, e, e * 4 + 1); } g.globalAlpha = 1;
    }
    g.restore();
    // 함께 나는 동료: 내가 혼자 돌면 세상과 함께 돌아 보인다
    g.save(); g.translate(Math.round(cx), Math.round(H * .42)); g.rotate(-turn); for (const [i, x, y, z] of [[2, -.3, .07, .85], [1, .3, .05, .85], [3, -.012, -.17, .5]]) { const c = this.tail[i], bob = Math.sin(t * 1.5 + i * 2) * 1.6, X = W * x * (wide ? 1 : 1.12) - s.ax * 9 * q, Y = H * y + bob - s.ay * 5 * q; g.save(); g.translate(Math.round(X), Math.round(Y)); g.rotate(Math.round(s.ax * 5) / 5 * .32); glow(g, '#ffb14f', 0, 2, Math.round(12 * z * q), .8); g.drawImage(c, -c.width * z / 2, -c.height * z * .62, c.width * z, c.height * z); g.restore(); } g.restore();
    for (const e of s.fx) { e.t += dt; const k = e.t / .55; if (k < 1) for (let i = 0; i < 18; i++) { const b = i / 18 * 6.28, d = (20 + k * 70) * q; g.globalAlpha = 1 - k; box(g, i % 2 ? '#fff' : e.star ? '#ff8fb8' : '#ffd25e', cx + Math.cos(b) * d, H * .42 + Math.sin(b) * d, 3, 3); } g.globalAlpha = 1; } s.fx = s.fx.filter(e => e.t < .55);
    // HUD: 피치 사다리, 비행 방향, 속도와 고도, 방위
    const G = this.sky > 3 ? '#8dffc4' : '#00603c', [hx, hyc, hw, ht, hb] = this.hud, ca = Math.cos(a), sa = Math.sin(a), my = Math.round(cy), kt = Math.round(speed * 4.3), alt = Math.round((18500 - s.y * 145) / 10) * 10, hdg = ((Math.round(90 + s.x * .7) % 360) + 360) % 360, inside = (x, y) => x > hx - hw + 20 && x < hx + hw - 20 && y > ht + 15 && y < hb - 10, dot = (x, y) => { if (inside(x, y)) g.fillRect(Math.round(x), Math.round(y), 1, 1); };
    g.fillStyle = G; const gap = H * .085; for (let n = -4; n <= 4; n++) { const L = n ? 15 * Math.min(1.5, q) : 46 * q; for (let d = n ? 6 * q : 9; d <= (n ? 6 * q + L : L); d++) { if (n < 0 && Math.floor(d / 3) % 2) continue; for (const m of [-1, 1]) { const X = m * d, Y = -n * gap; dot(cx + X * ca - Y * sa, cy + X * sa + Y * ca); } } if (n) for (const m of [-1, 1]) { const X = m * (6 * q + L), Y = -n * gap, x = cx + X * ca - Y * sa, y = cy + X * sa + Y * ca; if (inside(x - 6, y - 3) && inside(x + 8, y + 5)) text(g, G, Math.abs(n * 5), x + (m < 0 ? -9 : 3), y - 2); g.fillStyle = G; } }
    const vx = Math.round(hx + s.ax * 9 * q), vy = Math.round(hyc + s.ay * 7 * q); for (let i = 0; i < 16; i++) { const b = i / 16 * 6.283; g.fillRect(Math.round(vx + Math.cos(b) * 3.4), Math.round(vy + Math.sin(b) * 3.4), 1, 1); } g.fillRect(vx - 9, vy, 5, 1); g.fillRect(vx + 5, vy, 5, 1); g.fillRect(vx, vy - 7, 1, 3);
    const tape = (x, val, stepN, m) => { const y0 = Math.round(hyc), h = Math.round(H * .13); g.fillStyle = G; for (let i = -4; i <= 4; i++) { const b = Math.round(val / stepN) + i, y = y0 - (b * stepN - val) / stepN * h / 4; if (Math.abs(y - y0) < h) g.fillRect(x, Math.round(y), b % 2 ? 2 : 4, 1); } const t = String(val), w = t.length * 4 + 3, X = m < 0 ? x - 1 : x - w + 5; box(g, '#06150f', X, y0 - 5, w, 10); g.fillStyle = '#8dffc4'; g.fillRect(X, y0 - 5, w, 1); g.fillRect(X, y0 + 4, w, 1); g.fillRect(X, y0 - 5, 1, 10); g.fillRect(X + w - 1, y0 - 5, 1, 10); text(g, '#8dffc4', t, X + 2, y0 - 3); g.fillStyle = G; }; tape(Math.round(hx - hw + 4), kt, 25, -1); tape(Math.round(hx + hw - 8), alt, 250, 1);
    for (let i = -3; i <= 3; i++) { const b = Math.round(hdg / 5) + i, x = Math.round(hx + (b * 5 - hdg) * 2.1 * q); if (Math.abs(x - hx) > hw - 18) continue; box(g, G, x, ht + 9, 1, b % 2 ? 2 : 4); if (!(b % 2)) text(g, G, String(((b * 5 + 360) % 360) / 10 | 0).padStart(2, '0'), x - 3, ht + 3); } box(g, G, hx, ht + 14, 1, 3);
    text(g, G, 'LV ' + lv, hx - hw + 4, hb - 24); if (Math.abs(s.wind) > 2) text(g, G, s.wind > 0 ? 'WIND R' : 'WIND L', hx - 11, hb - 10);
    text(g, G, 'M ' + (kt / 560).toFixed(2), hx - hw + 4, hb - 17); text(g, G, 'G ' + (1 + Math.abs(s.ax) * 2.4 + Math.abs(s.ay) * 1.6 + (s.roll >= 0 ? 1.2 : 0)).toFixed(1), hx - hw + 4, hb - 10); text(g, G, 'R ' + Math.max(0, Math.round((aim?.z || 0) * 4)), hx + hw - 24, hb - 10);
    if (aim) { const k = f / Math.max(18, aim.z), dx = (aim.x - s.x) * k, dy = (aim.y - s.y) * k, x = dx * ca - dy * sa, y = dx * sa + dy * ca, l = Math.hypot(x, y), lim = Math.min(W, H) * .3; if (l > lim) { const u = x / l, w = y / l, R = Math.min(W, H) * .25, px = cx + u * R, py = my + w * R; poly(g, '#ffe08a', [[px + u * 8, py + w * 8], [px - w * 6, py + u * 6], [px + w * 6, py - u * 6]]); } else { const X = Math.round(cx + x), Y = Math.round(my + y); if (inside(X, Y)) for (const [m, n] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { box(g, G, X + m * 8 - (m > 0 ? 2 : 0), Y + n * 8, 3, 1); box(g, G, X + m * 8, Y + n * 8 - (n > 0 ? 2 : 0), 1, 3); } } }
    g.drawImage(this.frame, 0, 0);
    // 왼쪽 화면: 자세계, 오른쪽 화면: 고리가 찍히는 레이더
    const [[ax, ay, aw, ah], [bx, by, bw, bh]] = this.mfd; for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) { const X = x - aw / 2, Y = y - ah / 2, d = -X * sa + Y * ca + s.ay * ah * .16, e = X * ca + Y * sa; box(g, Math.abs(d) < .8 ? '#ffffff' : Math.abs(Math.abs(d) - ah * .22) < .5 && Math.abs(e) < aw * .14 ? '#e8eefb' : d < 0 ? '#3c8fd6' : '#9a6237', ax + x, ay + y); } box(g, '#ffd75e', ax + aw / 2 - aw * .24, ay + ah / 2, aw * .16, 2); box(g, '#ffd75e', ax + aw / 2 + aw * .08, ay + ah / 2, aw * .16, 2); box(g, '#ffd75e', ax + aw / 2, ay + ah / 2, 2, 2); text(g, '#eaf2ff', 'ADI', ax + 2, ay + 2);
    const ox = bx + bw / 2, oy = by + bh - 4, sweep = Math.sin(t * 1.7) * .95; for (const k of [.35, .66, .97]) for (let i = 0; i <= 26; i++) { const b = -1.05 + i / 26 * 2.1, x = ox + Math.sin(b) * bh * k * .9, y = oy - Math.cos(b) * bh * k * .9; if (x > bx && x < bx + bw && y > by) box(g, '#1e5c42', x, y); } for (let d = 3; d < bh * .88; d++) { const x = ox + Math.sin(sweep) * d, y = oy - Math.cos(sweep) * d; if (x > bx && x < bx + bw - 1) box(g, '#4fe39a', x, y); }
    for (const o of s.rings) { if (o.hit || o.z > 330) continue; const d = o.z / 330 * bh * .86, x = ox + clamp((o.x - s.x) / 70, -1, 1) * bw * .42, y = oy - d; box(g, o.star ? '#ff8fb8' : o === aim ? '#ffd75e' : '#8dffc4', x - 1, y - 1, 3, 3); } for (const m of [-1, 1]) box(g, '#8fd0ff', ox + m * 6, oy - 3, 2, 2); poly(g, '#ffffff', [[ox, oy - 3], [ox - 2.5, oy + 2], [ox + 2.5, oy + 2]]); text(g, '#8dffc4', 'RDR', bx + 2, by + 2); text(g, '#8dffc4', 'X' + s.combo, bx + bw - 4 * String(s.combo).length - 6, by + 2);
    if (s.count > 0 || s.go > 0) this.radar(g, hx, H * (wide ? .42 : .43), Math.round(Math.min(H * .215, W * .3)), s);
    // 오른손 조종간과 왼손 스로틀
    if (wide) { const u = q, jx = W * .945 + s.ax * 7 * u, jy = H * .955 + s.ay * 4 * u, P = (c, x0, y0, ...L) => poly(g, c, L.map(([x, y]) => [x0 + x * u, y0 + y * u])); P('#090b10', W * .945, H, [-11, 0], [-8, -6], [8, -6], [11, 0]); P('#1b2029', jx, jy, [-5, 12], [-4.5, -14], [-2, -19], [4, -19], [6, -14], [5, 12]); P('#39424f', jx, jy, [-3.4, 10], [-3, -13], [-1, -17], [1, -17], [0, 10]); disc(g, '#ff5d6c', jx + 3 * u, jy - 16 * u, 1.6 * u); P('#4c5a3a', jx, jy, [-7.5, 16], [-7.5, -7], [-4, -10], [6, -9], [8.5, -4], [8, 16]); for (let i = 0; i < 3; i++) P('#66774e', jx, jy, [-7.5, -6 + i * 5], [5.5, -7 + i * 5], [6, -3.6 + i * 5], [-7.5, -2.4 + i * 5]); P('#3a4630', jx, jy, [-7.5, 9], [8, 8], [9, 20], [-8, 20]);
      const th = clamp((speed - 92) / 105), tx = W * .05, ty = H * .965 - th * 10 * u; P('#05070b', W * .05, H, [-4, 0], [-4, -22], [4, -22], [4, 0]); P('#1b2029', tx, ty, [-8, 3], [-8, -5], [8, -5], [8, 3]); P('#39424f', tx, ty, [-7, -2], [-7, -4.4], [7, -4.4], [7, -2]); P('#4c5a3a', tx, ty, [-10, 14], [-9.5, -3], [-6, -7.5], [7, -7.5], [9.5, -3], [9, 14]); for (let i = 0; i < 4; i++) P('#66774e', tx, ty, [-8 + i * 4.2, 2], [-8 + i * 4.2, -7.4], [-4.8 + i * 4.2, -7.4], [-4.8 + i * 4.2, 2]); }
  }
}
