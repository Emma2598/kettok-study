// 종소리: 파일 없이 만들어 내는 소리와, 사용자가 이 기기에 올린 소리
const strike = (o, f, t, v, len, parts) => { for (const [k, a, d] of parts) { const s = o.createOscillator(), g = o.createGain(); s.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len * d); s.connect(g).connect(o.destination); s.start(t); s.stop(t + len * d + .02); } };
const METAL = [[1, 1, 1], [2, .5, .7], [2.76, .32, .5], [5.4, .16, .25]], WOOD = [[1, 1, 1], [3.9, .3, .3]];
const beep = (o, f, t, len, v, type = 'square', to) => { const s = o.createOscillator(), g = o.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.setValueAtTime(v, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len); s.connect(g).connect(o.destination); s.start(t); s.stop(t + len + .02); };
const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, G4 = 392, C6 = 1046.5;
export const BELLS = {
  school: ['학교 종', 7.6, o => [E5, C5, D5, G4, G4, D5, E5, C5].forEach((f, i) => strike(o, f, .02 + i * .62 + (i > 3 ? .45 : 0), .3, i % 4 === 3 ? 2.2 : 1.4, METAL))],
  tower: ['큰 종', 6, o => [0, 1.9].forEach(t => strike(o, 174.6, .02 + t, .42, 3.8, [...METAL, [.5, .5, 1]]))],
  hand: ['작은 종', 2.6, o => [0, .13, .27, .42, .9, 1.03, 1.17].forEach((t, i) => strike(o, i % 2 ? 2217 : 1975, .02 + t, .2, .9, METAL))],
  xylo: ['실로폰', 2.4, o => [C5, E5, G5, C6, G5, C6].forEach((f, i) => strike(o, f, .02 + i * .17, .42, .7, WOOD))],
  game: ['게임 효과음', 1.8, o => { [C5, E5, G5, C6].forEach((f, i) => beep(o, f, .02 + i * .1, .1, .2)); beep(o, G5, .44, .1, .2); beep(o, C6, .56, .5, .2); }],
  bird: ['새소리', 2.6, o => [0, .22, .44, 1.1, 1.32, 1.7].forEach((t, i) => beep(o, i % 3 === 2 ? 3400 : 2500, .02 + t, i % 3 === 2 ? .28 : .13, .42, 'sine', i % 3 === 2 ? 2300 : 3600))],
};
// 낮잠 알람: 종소리와 따로 고른다. 여기 있는 것에 더해 종소리도 모두 쓸 수 있다
const ALARM = {
  clock: ['알람 시계', 2, o => [0, .16, .32, .48, 1, 1.16, 1.32, 1.48].forEach(t => beep(o, 1960, .02 + t, .1, .3))],
  calm: ['잔잔한 멜로디', 6.4, o => [E5, G5, C6, G5, E5, G5, D5, C5].forEach((f, i) => strike(o, f, .02 + i * .62, .22, 2.2, [[1, 1, 1], [2, .2, .5], [3, .06, .3]]))],
  wave: ['점점 커지는 소리', 5.2, o => [0, 1, 2, 3, 4].forEach(i => [C5, E5, G5].forEach((f, j) => strike(o, f * (i > 2 ? 2 : 1), .02 + i + j * .14, .08 + i * .07, .8, WOOD)))],
};
export const ALARMS = { ...ALARM, ...BELLS };
export const MAX = 20;   // 올린 소리는 20초까지만 울린다

// 올린 파일은 이 기기의 브라우저 저장소에 둔다
const store = (mode, f) => new Promise((ok, no) => {
  const q = indexedDB.open('study-clock-bell', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onerror = () => no(q.error);
  q.onsuccess = () => { const t = q.result.transaction('f', mode), r = f(t.objectStore('f')); t.oncomplete = () => { ok(r.result); q.result.close(); }; t.onerror = t.onabort = () => { no(t.error); q.result.close(); }; };
});

// 수정을 두드리는 맑은 소리. 유리잔처럼 높은 울림이 먼저 사라지고, 동굴 메아리가 작게 따라온다
const GLASS = [[1, 1, 1.5], [2.76, .26, .7], [5.4, .1, .32], [8.9, .04, .14]], PENTA = [0, 2, 4, 7, 9];
export const noteOf = i => 523.25 * 2 ** (Math.floor(i / 5) + PENTA[i % 5] / 12);   // 어떻게 눌러도 어울리는 다섯 음
export function ting(o, to, i, t, v) {
  const f = noteOf(i);
  for (const [k, a, len] of GLASS) { if (f * k > 15000) continue; const s = o.createOscillator(), q = o.createGain(); s.frequency.value = f * k; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(v * a, t + .003); q.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(q).connect(to); s.start(t); s.stop(t + len + .02); }
}
export function cavern(o, to = o.destination) {
  const into = o.createGain(), d = o.createDelay(1), back = o.createGain(), soft = o.createBiquadFilter(), wet = o.createGain(), lim = o.createDynamicsCompressor();
  d.delayTime.value = .21; back.gain.value = .38; wet.gain.value = .32; soft.type = 'lowpass'; soft.frequency.value = 3200;
  into.connect(lim); into.connect(d); d.connect(soft); soft.connect(back).connect(d); soft.connect(wet).connect(lim); lim.connect(to); return into;
}
let cave = null;

// 모든 소리는 out을 지나 나간다. 무음 모드는 out을 닫는 것이라 미리 걸어 둔 종과 알람도 함께 조용해진다
let ctx = null, out = null, quiet = false, mine = null, mineA = null, nap = null, armed = null, ringing = null, trial = null, set = { id: 'school', vol: .6 };
const cache = new Map();
const decode = d => new OfflineAudioContext(1, 44100, 44100).decodeAudioData(d.slice(0));
async function sound(id) {
  if (id === 'mine') { if (mine?.buf) return mine.buf; id = 'school'; }
  if (id === 'mineA') { if (mineA?.buf) return mineA.buf; id = 'clock'; }
  if (!ALARMS[id]) return null;
  if (!cache.has(id)) { const [, len, play] = ALARMS[id], o = new OfflineAudioContext(1, Math.ceil(44100 * len), 44100); play(o); cache.set(id, o.startRendering()); }
  return cache.get(id);
}
const stop = n => { if (n) { try { n.s.stop(); } catch {} n.s.disconnect(); } };
function start(buf, at, vol, done) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), len = Math.min(MAX, buf.duration); s.buffer = buf;
  g.gain.setValueAtTime(vol * 1.4, at); if (buf.duration > MAX) { g.gain.setValueAtTime(vol * 1.4, at + MAX - 1.5); g.gain.linearRampToValueAtTime(0, at + MAX); }
  s.connect(g).connect(out); s.start(at, 0, len); s.onended = done || null; return { s, at, end: at + len };
}
export const bell = {
  get ready() { return ctx?.state === 'running'; },
  get silent() { return quiet; },
  set silent(on) { quiet = !!on; if (out) { out.gain.cancelScheduledValues(0); out.gain.value = quiet ? 0 : 1; } },
  get file() { return mine?.name || ''; },
  get alarmFile() { return mineA?.name || ''; },
  get debug() { return { armed: armed && armed.at - ctx.currentTime, id: set.id }; },
  // 브라우저는 화면을 한 번 누른 뒤에만 소리를 허락한다
  async unlock() { try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (!out) { out = ctx.createGain(); out.gain.value = quiet ? 0 : 1; out.connect(ctx.destination); } if (ctx.state !== 'running') await ctx.resume(); } catch {} return this.ready; },
  use(s) { if (s.id !== set.id || s.vol !== set.vol) { set = { ...s }; this.off(); } },
  off() { if (armed && (!ctx || armed.at > ctx.currentTime)) stop(armed); armed = null; },
  // 다음에 바뀌는 시각에 맞춰 소리를 미리 걸어 둔다. 탭이 뒤에 있어도 제시간에 울린다
  async arm(sec) {
    if (!this.ready) return;
    const now = ctx.currentTime;
    if (armed && armed.at <= now) { ringing = armed; armed = null; }
    if (sec == null || set.id === 'none' || set.vol <= 0) { this.off(); return; }
    const at = now + sec; if (armed && Math.abs(armed.at - at) < .4) return;
    if (this.busy) return; this.busy = true;
    try { const id = set.id, buf = await sound(id); if (buf && this.ready && id === set.id) { this.off(); const left = at - ctx.currentTime; if (left > .05) armed = start(buf, at, set.vol); } } finally { this.busy = false; }
  },
  // 낮잠 알람을 sec초 뒤에 걸어 둔다. 끌 때까지 2분 동안 되풀이한다
  async alarm(sec, id, vol) {
    if (sec == null) { stop(nap); nap = null; return; } if (!this.ready) return;
    const at = ctx.currentTime + Math.max(.05, sec), key = id + vol; if (nap && nap.key === key && (Math.abs(nap.at - at) < .6 || (sec <= 0 && nap.at <= ctx.currentTime))) return; if (sec < -120 || this.wait) return; this.wait = true;
    try { const buf = await sound(id); if (!buf) return; stop(nap); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.loop = true; g.gain.value = Math.max(.05, vol) * 1.5; s.connect(g).connect(out); s.start(at); s.stop(at + 120 + Math.min(0, sec)); nap = { s, at, key }; } finally { this.wait = false; }
  },
  // 종소리를 '소리 없음'으로 두었으면 수정도 조용하다
  async ting(i) { if (quiet || set.id === 'none' || set.vol <= 0 || !await this.unlock()) return false; cave ??= cavern(ctx, out); ting(ctx, cave, i, ctx.currentTime + .005, .1 + .32 * set.vol); return true; },
  get loud() { return !!ringing && ctx.currentTime < ringing.end; },
  hush() { stop(ringing); ringing = null; stop(trial); trial = null; },
  async preview(id, vol, done) { await this.unlock(); stop(trial); trial = null; const buf = await sound(id); if (buf && this.ready) trial = start(buf, ctx.currentTime + .03, Math.max(.05, vol), done); return !!trial; },
  async load() { try { for (const k of ['mine', 'mineA']) { const r = await store('readonly', s => s.get(k)); if (r) { const x = { name: r.name, buf: await decode(r.data) }; if (k === 'mine') mine = x; else mineA = x; } } } catch {} return !!mine; },
  async save(file, key = 'mine') {
    if (file.size > 10 * 1024 * 1024) throw { say: '10MB보다 작은 파일을 골라 주세요.' };
    const data = await file.arrayBuffer(); let buf;
    try { buf = await decode(data); } catch { throw { say: '열 수 없는 소리 파일입니다. mp3 파일을 골라 주세요.' }; }
    const name = file.name.replace(/\.[^.]+$/, '').slice(0, 40) || '내 소리'; if (key === 'mine') { mine = { name, buf }; this.off(); } else mineA = { name, buf };
    try { await store('readwrite', s => s.put({ name, data }, key)); return true; } catch { return false; }
  },
  async drop(key = 'mine') { if (key === 'mine') { mine = null; this.off(); } else mineA = null; try { await store('readwrite', s => s.delete(key)); } catch {} },
};
