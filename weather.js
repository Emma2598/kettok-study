import { lang } from './i18n.js';
import { dark as gloom, dusk, mix, skyBands } from './sun.js';
// 날씨: Open-Meteo(열쇠 없이 쓰는 공개 API). 비상업적 이용만 무료입니다.
const NAMES = { 0: '맑음', 1: '대체로 맑음', 2: '구름 조금', 3: '흐림', 45: '안개', 48: '안개', 51: '약한 이슬비', 53: '이슬비', 55: '강한 이슬비', 56: '어는 이슬비', 57: '어는 이슬비', 61: '약한 비', 63: '비', 65: '강한 비', 66: '어는 비', 67: '어는 비', 71: '약한 눈', 73: '눈', 75: '함박눈', 77: '싸락눈', 80: '약한 소나기', 81: '소나기', 82: '강한 소나기', 85: '약한 눈 소나기', 86: '강한 눈 소나기', 95: '뇌우', 96: '우박을 동반한 뇌우', 97: '강한 뇌우', 99: '우박을 동반한 뇌우' };
const get = async url => {
  const r = await fetch(url);
  if (!r.ok) throw new Error('weather ' + r.status);
  return r.json();
};
export async function findRegion(name) {
  const j = await get(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=${lang}&name=` + encodeURIComponent(name));
  return (j.results || []).map(r => ({ name: r.name, area: [r.admin1, r.country].filter(x => x && x !== r.name).join(', '), lat: r.latitude, lon: r.longitude }));
}
export async function readWeather({ lat, lon }) {
  const j = await get(`https://api.open-meteo.com/v1/forecast?latitude=${+lat}&longitude=${+lon}&current=temperature_2m,weather_code,is_day&timezone=auto`);
  const c = j.current, code = c.weather_code;
  return { temp: Math.round(c.temperature_2m), code, text: NAMES[code] || '', day: !!c.is_day, at: Date.now() };
}
// 날씨 코드 → 화면 효과와 세기(0~1)
export function effect(code) {
  const heavy = [55, 65, 67, 75, 82, 86, 97, 99].includes(code) ? 1 : [51, 56, 61, 66, 71, 77, 80, 85].includes(code) ? .35 : .65;
  if (code >= 95) return { fall: 'rain', power: 1, clouds: 5, bolt: true };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { fall: 'snow', power: heavy, clouds: 4 };
  if (code >= 51) return { fall: 'rain', power: heavy, clouds: 4 };
  if (code >= 45) return { fog: true, clouds: 2 };
  if (code === 3) return { clouds: 6 };
  return { sun: true, clouds: code === 2 ? 3 : code === 1 ? 1 : 0 };
}

// 도트로 그리는 하늘. 작은 화면에 한 칸씩 찍고 CSS로 키운다.
// open이 거짓이면 창밖 풍경(하늘과 언덕), 참이면 물이 차오르는 바깥 화면(배경은 비우고 물을 그린다)
const disc = (g, x, y, r) => { for (let i = -r; i <= r; i++) { const w = Math.round(Math.sqrt(r * r - i * i + r * .6)); g.fillRect(x - w, y + i, w * 2 + 1, 1); } };
const rnd = (a, b) => a + Math.random() * (b - a);
export class Sky {
  constructor(canvas, open) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.open = open; this.w = null; this.px = 4; this.level = 0; this.on = !open; this.t = 0;
    this.tint = { base: '#e6f4fe', fill: '#c4e2f8', back: '#d6ebfb' }; this.dark = false; this.flash = 0; this.sun = { alt: 40, ha: 0 };
    this.still = matchMedia('(prefers-reduced-motion:reduce)');
    document.addEventListener('visibilitychange', () => this.run());
  }
  size(px) {
    this.px = px; const w = Math.round(this.c.clientWidth / px), h = Math.round(this.c.clientHeight / px); if (!w || !h) return;
    if (this.c.width !== w || this.c.height !== h) { this.c.width = this.W = w; this.c.height = this.H = h; this.fill(); }
    this.draw(0);
  }
  set(w) {
    const key = w && w.code + '|' + w.day; if (key === this.key) return;
    this.key = key; this.w = w ? { ...effect(w.code), day: w.day } : null; this.fill(); this.run();
  }
  // 해가 움직이면 하늘빛과 구름빛을 바꾼다
  time(sun) { const k = Math.round(sun.alt * 2) + (sun.ha > 0 ? 'p' : 'a') + this.dark; this.sun = sun; if (k !== this.sunKey) { this.sunKey = k; this.dress(); } }
  show(on) { this.on = on; this.run(); }
  fill() {
    const { W, H, w } = this; if (!W) return;
    this.rings = [];
    this.drops = !w?.fall ? [] : Array.from({ length: Math.round(W * (w.fall === 'rain' ? .5 : .42) * (.3 + w.power) * (this.open ? .8 : 1)) }, () => ({ x: rnd(0, W), y: rnd(-H, H), z: rnd(.6, 1), s: rnd(0, 6.3) }));
    const r = this.open ? 7 : Math.max(3, Math.round(H * .13));
    this.clouds = Array.from({ length: w?.clouds || 0 }, (_, i) => ({ k: r * rnd(.8, 1.2), x: (i + rnd(.1, .8)) / w.clouds * W, y: Math.round(this.open ? H * rnd(.05, .24) : H * rnd(.02, .3)), v: rnd(1, 2.4) }));
    this.dress();
    this.stars = Array.from({ length: this.open ? 46 : 22 }, () => [Math.floor(rnd(0, W)), Math.floor(rnd(0, H * (this.open ? .5 : .7))), rnd(0, 6)]);
  }
  dress() {
    const { w, sun } = this, n = gloom(sun.alt), u = dusk(sun.alt), grey = w && (w.fall || w.clouds > 4);
    let col = grey ? ['#aebccd', '#c9d4e0'] : ['#dbeaf6', '#ffffff'];
    col = [mix(col[0], sun.ha > 0 ? '#d9688a' : '#dc9ab4', u * (grey ? .35 : .75)), mix(col[1], sun.ha > 0 ? '#ffc08a' : '#ffd9c4', u * (grey ? .3 : .85))];
    const night = grey ? ['#4c566e', '#5f6a84'] : ['#5b678c', '#717da3'], k = this.open && !this.dark ? n * .3 : this.open ? Math.max(.75, n) : n; col = col.map((c, i) => mix(c, night[i], k));
    for (const o of this.clouds || []) {
      const { k } = o, c = o.c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.ceil(k * 5); c.height = Math.ceil(k * 2.4); const y = Math.round(k * 1.4);
      for (const [d, cc] of [[1, col[0]], [0, col[1]]]) { g.fillStyle = cc; for (const [x, dy, q] of [[1, .2, .6], [2, -.3, .95], [3.1, 0, .75], [3.9, .3, .5]]) disc(g, Math.round(x * k), y + Math.round(dy * k) + d, Math.round(q * k)); }
      g.clearRect(0, y + Math.round(k * .8), c.width, c.height); g.fillStyle = col[0]; g.fillRect(Math.round(k * .5), y + Math.round(k * .8) - 1, Math.round(k * 3.8), 1);
    }
  }
  run() {
    clearInterval(this.timer); this.timer = 0;
    if (!this.on || document.hidden || !this.W) return;
    this.draw(0); if (this.still.matches) return;
    let last = performance.now();
    this.timer = setInterval(() => { const n = performance.now(); this.draw(Math.min(.2, (n - last) / 1000)); last = n; }, this.w?.fall ? 60 : 140);   // 8비트답게 뚝뚝 끊어 움직인다
  }
  draw(dt) {
    const { g, W, H, w, open, tint } = this; if (!W) return;
    this.t += dt; const t = this.t, box = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
    g.clearRect(0, 0, W, H);
    const surf = open ? Math.round(H * (.68 - this.level * .46)) : H - 2, day = w?.day, grey = w && (w.fall || w.fog || w.clouds > 4);
    const { alt, ha } = this.sun, n = gloom(alt), u = dusk(alt), bands = skyBands(this.sun).map(c => grey ? mix(c, mix('#b4c2d1', '#3a455e', n), .62) : c);
    if (!open) {   // 띠로 나눈 하늘
      const q = Math.ceil(H / 4);
      bands.forEach((c, i) => { box(c, 0, i * q, W, q); if (i) { g.fillStyle = bands[i - 1]; for (let x = 0; x < W; x += 2) g.fillRect(x, i * q, 1, 1); } });
    } else {   // 바깥 화면은 고른 색 위에 노을과 밤빛을 얇게 얹는다
      const q = Math.ceil((surf + 6) / 6), a = this.dark ? .3 + .35 * u : Math.max(u * .62, n * .26) * (grey ? .5 : 1);
      if (a > .02) for (let i = 0; i < 6; i++) { g.globalAlpha = a * (.35 + .13 * i); box(bands[Math.min(3, Math.floor(i * 4 / 6))], 0, i * q, W, q); }
      g.globalAlpha = 1;
    }
    const line = open ? surf : Math.round(H * .82), rise = Math.min(1, Math.max(-.2, alt / (open ? 26 : 50)));
    if (w?.sun) {
      const r = open ? 9 : Math.max(4, Math.round(H * .13));
      if (alt > -4) {   // 해: 낮게 뜰수록 크고 붉다
        const x = Math.round(W * (.57 + ha / 110 * (open ? .34 : .36))), y = Math.round(line - rise * (line - H * (open ? .15 : .2))) + (alt < 0 ? Math.round(-alt * r * .45) : 0), R = r + Math.round(u * r * .25), c = [mix('#ffd84f', ha > 0 ? '#ff7a3c' : '#ff9a62', u), mix('#ffec9a', '#ffc27a', u), mix('#ffb92e', '#ff8a4c', u)];
        g.fillStyle = c[2]; const k = R + 3 + Math.floor(t * 1.5) % 2;
        if (u > .25) { g.globalAlpha = .28 * u; disc(g, x, y, R + Math.round(r * .9)); g.globalAlpha = 1; }
        if (u < .6) {
          for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) g.fillRect(x + a * k - (a ? 0 : 1) - (a < 0 ? 2 : 0), y + b * k - (b ? 0 : 1) - (b < 0 ? 2 : 0), 3, 3);
          for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(x + Math.round(a * k * .72) - (a < 0 ? 1 : 0), y + Math.round(b * k * .72) - (b < 0 ? 1 : 0), 2, 2);
        }
        g.fillStyle = c[0]; disc(g, x, y, R); g.fillStyle = c[1]; g.fillRect(x - Math.round(R * .5), y - Math.round(R * .5), 2, 2); this.glint = { x, u, c: c[2] };
      } else this.glint = null;
      if (alt < -1) {
        const shine = Math.min(1, (-alt - 1) / 7), m = ((ha + 360) % 360) - 180, x = Math.round(W * (.56 + m / 180 * .5)), y = Math.round(H * (open ? .16 : .24) + Math.abs(m) / 90 * H * .12);
        for (const [sx, sy, p] of this.stars) if (Math.sin(t * 1.3 + p) > -.7 && p / 6 < shine) box(open && !this.dark ? '#8fa0cc' : '#ffffff', sx, sy, 1, 1);
        if (alt < -5) { g.fillStyle = open && !this.dark ? '#e6be55' : '#f7e8a8'; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (i * i + j * j <= r * r + 1 && (i - r * .55) ** 2 + (j + r * .3) ** 2 > r * r * .8) g.fillRect(x + i, y + j, 1, 1); }
      }
    } else this.glint = null;
    if (this.clouds) for (const c of this.clouds) { c.x += c.v * dt * (open ? 2 : 1); if (c.x > W) c.x = -c.c.width; g.drawImage(c.c, Math.round(c.x), c.y); }
    if (!open) {
      let col = w?.fall === 'snow' ? ['#dfe8f2', '#f7fbff'] : grey ? ['#6f957a', '#86ab8d'] : ['#5fb06a', '#7fca80'];
      const nt = w?.fall === 'snow' ? ['#7f8cab', '#a3aec8'] : ['#1f3a3f', '#2a4a4c']; col = col.map((c, i) => mix(mix(c, ha > 0 ? '#a8583f' : '#b98a78', u * .5), nt[i], Math.min(1, n * 1.1 + (alt < 0 ? .25 : 0))));
      for (let x = 0; x < W; x++) { const y = Math.round(H * (.8 + .07 * Math.sin(x / W * 7 + 1))); box(col[0], x, y, 1, H); const y2 = Math.round(H * (.9 + .05 * Math.sin(x / W * 9 + 4))); box(col[1], x, y2, 1, H); }
    }
    if (w?.fog) for (let y = Math.round(H * .15); y < surf; y += 6) { const o = Math.round(Math.sin(t * .4 + y) * 8 + 8); g.fillStyle = this.dark || day === false ? 'rgba(200,210,226,.22)' : 'rgba(255,255,255,.62)'; for (let x = -o; x < W; x += 34) g.fillRect(x, y + (x % 3), 24, 2); }
    if (w?.bolt && dt) { if (Math.random() < dt / 11) this.flash = 1; this.flash = Math.max(0, this.flash - dt * 1.6); if (this.flash) box(`rgba(255,250,225,${this.flash * .28})`, 0, 0, W, H); }
    if (open) {   // 물: 뒤 물결, 앞 물결, 반짝임
      const wave = (x, s, k) => Math.round(Math.sin(x * .075 + t * s) * 1.6 + Math.sin(x * .031 - t * s * .7) * 1.4) * k;
      for (let x = 0; x < W; x += 2) { const y = surf - 4 - wave(x + 40, -.5, 1); box(tint.back, x, y, 2, H - y); }
      for (let x = 0; x < W; x += 2) { const y = surf + wave(x, .8, 1); box(tint.fill, x, y, 2, H - y); if (y < H) box(this.dark ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.7)', x, y, 2, 1); }
      if (this.glint?.u > .2) { const { x, u, c } = this.glint; g.fillStyle = c; for (let i = 0; i < 12; i++) { const y = surf + 3 + i * 3; g.globalAlpha = u * (.6 - i * .045); const w = 5 + ((i * 7 + Math.floor(t * 3)) % 9); if (y < H) g.fillRect(x - w + ((i * 5 + Math.floor(t * 2)) % 5), y, w * 2, 1); } g.globalAlpha = 1; }   // 물에 비친 노을
      g.fillStyle = this.dark ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.4)';
      for (let i = 0; i < 26; i++) { const y = surf + 7 + (i * 37) % Math.max(12, H - surf), x = (i * 71 + Math.floor(t * 2 + i) * (i % 2 ? 1 : -1)) % W; if (y < H) g.fillRect((x + W) % W, y, 5 + i % 4, 1); }
    }
    if (w?.fall === 'rain') {
      const c = open && !this.dark ? '#5f93c4' : '#dcebfb', v = open ? 210 : H * 2.2 + 26;
      for (const d of this.drops) {
        d.y += d.z * v * dt; d.x -= d.z * v * .1 * dt;
        if (d.y > surf) { if (dt && this.rings.length < 40) this.rings.push({ x: Math.round(d.x), y: surf + (open ? 2 : -1), a: 0 }); d.y = -rnd(0, H * .4); d.x = rnd(0, W * 1.1); }
        else box(c, d.x, d.y, 1, open ? 4 : 3);
      }
      g.fillStyle = c; for (const r of this.rings) { r.a += dt * 4; const k = Math.floor(r.a * 2) + 1; g.fillRect(r.x - k, r.y - 1, 1, 1); g.fillRect(r.x + k, r.y - 1, 1, 1); } this.rings = this.rings.filter(r => r.a < 1);
    }
    if (w?.fall === 'snow') {
      for (const d of this.drops) { d.y += d.z * (open ? 15 : H * .16 + 4) * dt; d.s += dt; if (d.y > surf) { d.y = -rnd(1, 12); d.x = rnd(0, W); } const n = d.z > .85 && (open || H > 30) ? 2 : 1, x = d.x + Math.sin(d.s) * 3; if (open && !this.dark) box('#a9c3dc', x, d.y + 1, n, n); box('#ffffff', x, d.y, n, n); }
      if (!open) for (let x = 0; x < W; x++) { const h = 2 + Math.round(1 + Math.sin(x * .2) + Math.sin(x * .07)); box('#ffffff', x, H - h, 1, h); }
    }
  }
}
