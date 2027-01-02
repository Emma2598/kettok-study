// 펫 방 대신 화면 전체가 바뀌는 세계. 작은 화면에 도트로 그리고 CSS로 키운다
import { mix } from './sun.js';
export const WORLDS = { cave: { name: '수정 동굴 탐험', say: '공부할수록 수정이 자라고, 쉬는 시간에는 모닥불이 켜집니다', bg: '#15102b' }, space: { name: '별빛 우주 여행', say: '한 교시에 한 번씩 새로운 행성까지 날아갑니다', bg: '#0b0e2c' } };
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
const PLANETS = [['#ffe9c9', '#f7b48c', '#d97a7a', '#8a4468', '#3a2350', '#ffe3b8', '#c98a8f'], ['#e2fbf0', '#8fe0c8', '#4aa9ac', '#2c6488', '#1b2c55', '#fbe7ff', '#9c86cf'], ['#fff0fa', '#f3a9d3', '#b970c4', '#6a4699', '#2c2358', '#c9f0ff', '#6f9fd0'], ['#fff8d4', '#f4d06a', '#d8934a', '#8e5346', '#3b2746', '#ffe9e2', '#d08a94'], ['#e9f2ff', '#a3c4f7', '#6a86d8', '#45509f', '#212555', '#fff0c9', '#d3a566']];
const SHIP = ['....RRR..........', '....RRRR.........', '..LLLLLLLLLL.....', '.LWWWWWWWWWWLL...', 'DLWWWWWBBBWWWLR..', 'DLWWWWBTTTBWWWRR.', 'DLGWWWWBBBWWWLR..', '.LGGGGGGGGGGLL...', '..LLLLLLLLLL.....', '....RRRR.........', '....RRR..........'], SC = { R: '#ff8b7a', L: '#4a3a66', W: '#fff6e4', G: '#e0cfd2', B: '#4a3a66', T: '#7fe3df', D: '#8b7aa8' };

export class World {
  constructor(c) { this.c = c; this.g = c.getContext('2d'); this.t = 0; this.id = ''; document.addEventListener('visibilitychange', () => this.run()); }
  set(id, v) {
    const was = this.id; this.id = id; this.v = v; if (!id) return this.run();
    if (this.fit() || was !== id) this.bake();
    if (!this.timer) this.run();
  }
  fit() {
    const a = this.c.clientWidth, b = this.c.clientHeight; if (!a || !b) return false;
    const px = this.px || Math.max(1.5, Math.round(Math.sqrt(a * b) / 107) / 2), W = Math.round(a / px), H = Math.round(b / px); if (this.W === W && this.H === H) return false;
    this.c.width = this.W = W; this.c.height = this.H = H; return true;
  }
  run() {
    clearInterval(this.timer); this.timer = 0; if (!this.id || document.hidden) return;
    this.draw(0); if (this.still || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    let last = performance.now();
    this.timer = setInterval(() => { if (!this.c.isConnected) return clearInterval(this.timer); const n = performance.now(); this.draw(Math.min(.3, (n - last) / 1000)); last = n; }, 130);
  }
  bake() { if (!this.W) return; this.bg = canvas(this.W, this.H); this.r = seeded(this.id === 'cave' ? 11 : 23); this.planet = null; this.gemKey = null; this[this.id + 'Bake'](this.bg.getContext('2d')); this.draw(0); }
  draw(dt) { if (!this.bg || !this.c.clientWidth) return; this.t += dt; this.g.globalAlpha = 1; this.g.drawImage(this.bg, 0, 0); this[this.id](this.g, this.t, this.v); this.g.globalAlpha = 1; }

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
    const { W, H, r } = this, N = 32, grid = Array.from({ length: N * N }, r), val = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, s = q => q * q * (3 - 2 * q), at = (a, b) => grid[(b & N - 1) * N + (a & N - 1)], m = (a, b, k) => a + (b - a) * k; return m(m(at(i, j), at(i + 1, j), s(f)), m(at(i, j + 1), at(i + 1, j + 1), s(f)), s(h)); };
    const P = ['#0a0d29', '#0f1136', '#171647', '#241b58', '#3b2269', '#5d2f78', '#8a4186', '#bb6392', '#eba0a8'], S = Math.sqrt(W * H) / 4.2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = x / S, b = y / S, warp = val(a * 1.3 + 5, b * 1.3) * 1.6, n = val(a + warp, b + 3) * .5 + val(a * 2.1 + warp, b * 2.1 + 9) * .28 + val(a * 4.3, b * 4.3 + 2) * .15 + val(a * 8.6, b * 8.6) * .07;
      const d = Math.abs((y / H - .47) + (x / W - .5) * .62), band = clamp(1 - d * 2.3); box(g, step(P, .07 + clamp(n * 1.75 - .48) * band * .86, x, y), x, y);
    }
    const q = Math.sqrt(W * H) / 240; this.q = q;   // 멀리 있는 작은 달
    const mx = Math.round(W * (W > H ? .17 : .18)), my = Math.round(H * (W > H ? .3 : .3)), R = Math.round(9 * q); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R + R * .6) box(g, step(['#4a4680', '#8481b8', '#c9c8ea', '#f2f1ff'], clamp(.62 - (x * .6 + y * .7) / R * .55 - (Math.hypot(x + R * .3, y - R * .2) < R * .28 || Math.hypot(x - R * .35, y + R * .35) < R * .2 ? .28 : 0)), x + 64, y + 64), mx + x, my + y);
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
    const f = (t % 17) / .9; if (f < 1) for (let k = 0; k < 9; k++) { g.globalAlpha = (1 - k / 9) * (1 - f * .5); box(g, '#fff6df', W * .62 - f * W * .3 + k * 2, H * .08 + f * H * .18 - k); } g.globalAlpha = 1;
    const R = Math.round((7 + 25 * L ** .85) * q), px = Math.round(W * (wide ? .81 : .68)), py = Math.round(H * (wide ? .29 : .27)), c = this.orb(i, R);
    glow(g, PLANETS[i % PLANETS.length][1], px, py, R * 2.3, .5);
    const planet = () => g.drawImage(c, px - (c.width - 1) / 2, py - (c.height - 1) / 2), A = [W * .07, H * (wide ? .68 : .7)], B = [W * (wide ? .8 : .95), H * (wide ? .86 : .74)], Z = [px + R * .25, py + R * 1.35], at = k => [0, 1].map(n => (1 - k) ** 2 * A[n] + 2 * k * (1 - k) * B[n] + k * k * Z[n]);
    const ship = (x, y, flip) => {
      x = Math.round(x - 8); y = Math.round(y - 5); SHIP.forEach((row, j) => [...row].forEach((k, n) => { if (SC[k]) box(g, SC[k], flip ? x + 16 - n : x + n, y + j); }));
      if (v.on || rest) for (let n = 0; n < 3; n++) { const l = Math.round(3 + 2 * Math.sin(t * 13 + n * 2)) + (n === 1 ? 3 : 0); box(g, n === 1 ? '#fff0b0' : '#ffb35c', flip ? x + 17 : x - l, y + 4 + n, l, 1); }
    };
    if (rest && !none) { const a = t * .5, x = px + Math.cos(a) * R * 1.75, y = py + Math.sin(a) * R * .75 + R * .25, back = Math.sin(a) < 0; if (back) ship(x, y, Math.sin(a) > 0); planet(); if (!back) ship(x, y, true); return; }
    planet(); const n = Math.round(W / 9); for (let k = 0; k <= n; k++) { const p = at(k / n); if (k / n > L) g.globalAlpha = .38; box(g, k / n > L ? '#cdbcf0' : '#ffe2a8', p[0], p[1], 2, 2); } g.globalAlpha = 1;
    const p = at(L); ship(p[0], p[1] + Math.sin(t * 1.6) * 1.5 - 1, false);
  }
}
