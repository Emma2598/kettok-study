// 시간표, 공부 시간 계산, 색, 저장 상태. 화면과 무관한 계산만 모아 둔 파일입니다.
import { cleanWorld } from './world.js';
import { cleanPlanets } from './planet.js';
import { cleanLook } from './breeds.js';
import { GOODS, HOME0, KIND, STAGES } from './pet.js';

// ── 기본 시간표: 여기만 고치면 됩니다. 자정 이후는 24시를 더해 적습니다(00:40 → 24:40). ──
// 시작, 끝, 끝난 뒤 이어지는 쉬는 시간. 쉬는 시간이 둘로 나뉘면 [이름, 끝나는 시각]을 차례로 적습니다.
export const PERIODS = [
  ['09:00', '10:30', '쉬는 시간'],
  ['10:50', '12:20', '점심시간'],
  ['13:30', '15:00', '쉬는 시간'],
  ['15:20', '16:50', [['저녁시간', '17:50'], ['쉬는 시간', '18:10']]],
  ['18:10', '19:40', '쉬는 시간'],
  ['20:00', '21:30', '쉬는 시간'],
  ['21:40', '23:10', '쉬는 시간'],
  ['23:20', '24:40', ''],
];
export const RESET = 4 * 3600;   // 새벽 4시에 다음 날로 넘어간다
export const PER_COIN = 60;      // 공부 60초 = 1코인

// 색: 이름, 색상각, 채도 배율, 교시마다 색상각이 움직이는 폭
export const HUES = { sky: ['하늘색', 235, 1, .8], green: ['초록색', 155, 1, .7], purple: ['보라색', 304, 1, .35], gray: ['회색', 255, .15, 1] };
// 벽지 색은 위의 이름이거나 직접 고른 #rrggbb 다. 밝기는 글자가 잘 보이도록 정해진 값을 쓰고 색상과 진하기만 따른다
export const isHex = x => typeof x === 'string' && /^#[0-9a-f]{6}$/.test(x);
export const cleanHue = x => isHex(x) || Object.hasOwn(HUES, x) ? x : 'sky';
const light = x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }, rgb = x => [1, 3, 5].map(i => light(parseInt(x.slice(i, i + 2), 16)));
export function toLch(hex) {
  const [R, G, B] = rgb(hex), l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B);
  const a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, b = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360];
}
const hueOf = x => { if (!isHex(x)) return HUES[cleanHue(x)]; const [, c, h] = toLch(x); return ['', h, Math.min(1.9, c / .06), .3]; };

// ── 테마 ── pop 버튼 색, hue 벽지 색. 나머지 색은 버튼 색에서 만든다
export const POP0 = '#ff9fb0';
export const THEMES = [
  ['딸기우유', POP0, 'sky'], ['벚꽃', '#f4a6cb', '#f9c9dc'], ['복숭아', '#ffab8a', '#ffd0b0'], ['레몬 버터', '#f5cf5c', '#f8e39a'], ['말차 라떼', '#a9cf86', 'green'],
  ['민트초코', '#86d6c0', '#aee6d6'], ['소다', '#8cc5f2', 'sky'], ['라벤더', '#bda6f0', 'purple'], ['초코 쿠키', '#cf9c70', '#e8cfb2'], ['구름', '#b6bfcd', 'gray'],
].map(([name, pop, hue]) => ({ name, pop, hue }));
export const cleanTheme = x => ({ name: String(x?.name || '내 테마').slice(0, 12), pop: isHex(x?.pop) ? x.pop : POP0, hue: cleanHue(x?.hue) });
export const MINE = 20;   // 만들 수 있는 테마 수
// 버튼 위의 글자는 더 잘 보이는 쪽(짙은 색 / 흰색)으로 고른다
export function themeColors(pop, dark) {
  const [L, c, h] = toLch(pop), k = Math.min(1, c / .1), o = (l, x) => `oklch(${l} ${(x * k).toFixed(4)} ${h.toFixed(1)})`, [R, G, B] = rgb(pop), Y = .2126 * R + .7152 * G + .0722 * B;
  const ui = dark ? { base: o(.25, .022), back: o(.325, .032), fill: o(.42, .045), ink: o(.96, .014), panel: o(.34 - .05, .027) } : { base: o(.982, .013), back: o(.95, .032), fill: o(.905, .058), ink: o(.34, .035), panel: o(.995, .004) };
  return { ...ui, pop, pop2: `oklch(${dark ? Math.max(.72, L).toFixed(3) : Math.min(.6, L).toFixed(3)} ${Math.min(.16, c * 1.25).toFixed(4)} ${h.toFixed(1)})`, on: (Y + .05) / .062 >= 4.6 ? '#241a20' : 1.05 / (Y + .05) >= 4.5 ? '#ffffff' : '#000000' };
}
// 교시마다 색상각과 밝기를 조금씩 바꾼다
const SHIFT = [[0, 0], [-16, 0], [-28, 0], [8, -.008], [20, -.012], [28, -.016], [10, -.024], [4, -.036]];


export const p2 = n => String(n).padStart(2, '0');
const sec = t => { const [h, m] = t.split(':'); return h * 3600 + m * 60; };
const clock = x => p2(Math.floor(x / 3600) % 24) + ':' + p2(Math.floor(x / 60) % 60);
const BASE_LIST = PERIODS.map(([a, b, rest], i) => {
  const next = PERIODS[i + 1];
  const rests = Array.isArray(rest) ? rest.map(([name, end]) => ({ name, end: sec(end) })) : next ? [{ name: rest, end: sec(next[0]) }] : [];
  return { i, a: sec(a), b: sec(b), rests };
});

// ── 나만의 시간표 ── study 공부(분), rest 쉬는 시간(분), n 교시 수, start 시작 시각(없으면 누를 때부터), longs 긴 쉬는 시간 [{ after, min, name }]
export const BASE = { id: 'base', name: '기본 시간표', def: true };
export const LIMIT = { study: [1, 240], rest: [1, 120], n: [1, 24], long: [1, 240] };
const DAY_END = 86400 + RESET, int = (x, [a, b], z) => Number.isFinite(+x) ? Math.min(b, Math.max(a, Math.round(+x))) : z;
export function cleanSystem(p) {
  if (!p || p.def || typeof p !== 'object') return { ...BASE };
  return {
    id: String(p.id || '').slice(0, 24), name: String(p.name || '내 시간표').slice(0, 16), study: int(p.study, LIMIT.study, 50), rest: int(p.rest, LIMIT.rest, 10), n: int(p.n, LIMIT.n, 4),
    start: /^([01]\d|2[0-3]):[0-5]\d$/.test(p.start) ? p.start : null,
    longs: (Array.isArray(p.longs) ? p.longs : []).filter(Boolean).slice(0, 6).map(l => ({ after: int(l.after, LIMIT.n, 1), min: int(l.min, LIMIT.long, 60), name: String(l.name || '긴 쉬는 시간').slice(0, 10) })),
  };
}
// 시간표를 교시 목록으로. 정해진 시각에 시작하는 것은 하루가 끝나는 새벽 4시까지만 만든다
export function build(p, anchor = p.anchor) {
  if (p.def) return BASE_LIST;
  let a = p.start ? sec(p.start) : anchor; if (a == null) return [];
  if (p.start && a < RESET) a += 86400;
  const out = [];
  for (let i = 0; i < p.n; i++) {
    const b = p.start ? Math.min(DAY_END, a + p.study * 60) : a + p.study * 60; if (p.start && a >= DAY_END) break;
    const l = p.longs.find(x => x.after === i + 1), end = b + (l ? l.min : p.rest) * 60, last = i === p.n - 1 || (p.start && end >= DAY_END);
    out.push({ i, a, b, rests: last ? [] : [{ name: l ? l.name : '쉬는 시간', end }] });
    if (last) break; a = end;
  }
  return out;
}
export const hm = clock;
export const minutes = m => (m >= 60 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' : '') : '') + (m % 60 || m < 60 ? m % 60 + '분' : '');
export const summary = p => p.def ? '공부 1시간 30분, 쉬는 시간 10~20분, 8교시, 09:00 시작' : `공부 ${minutes(p.study)}, 쉬는 시간 ${minutes(p.rest)}, ${p.n}교시, ${p.start ? p.start + ' 시작' : '누를 때 시작'}`;

// 그 사람의 시간대로 본 지금. t: 하루의 초(새벽 4시 전은 전날의 24시 이후), day: 날짜
export function nowAt(tz = new Date().getTimezoneOffset()) {
  const d = new Date(Date.now() - tz * 60000);
  const t = d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds(), late = t < RESET;
  if (late) d.setUTCDate(d.getUTCDate() - 1);
  return { t: late ? t + 86400 : t, day: d.toISOString().slice(0, 10) };
}

// 버튼 기록 [{ t, k, i }]만 저장하고 매번 다시 계산한다. 되돌림은 마지막 기록을 지운다.
// break 모아 둔 쉬는 시간 10분 쓰기 · back 그 쉬는 시간을 끝내고 이어서 공부
// extra 기본 시간표의 8교시가 끝난 뒤 교시 없이 계속 공부 · done 그 공부를 마침
// sell 모아 둔 쉬는 시간 m분을 코인으로 바꿈(되돌릴 수 없다)
// 건너뛴 쉬는 시간은 saved에 초로 모이고, 쓰다 만 만큼은 돌아온다
// pause 일시 정지 · resume 다시 시작 · stop 그 교시(i)를 0으로 · skip 쉬는 시간을 건너뛰고 i교시 시작 · fresh 지금부터 세기
// plan: 오늘 쓰는 시간표. from 이 시간표로 바꾼 시각, base 그 전까지 공부한 초, anchor 누를 때 시작하는 시간표의 시작 시각
// 누를 때 시작하는 시간표는 멈춘 만큼 뒤로 밀리고, 쉬는 시간을 건너뛴 만큼 앞당겨진다. 정해진 시각의 시간표는 밀리지 않는다
export const BREAK = 600, EXTRA = 3;   // 모은 쉬는 시간을 한 번에 쓰는 초, 추가 공부 1분의 코인
export function study(log, t, plan = BASE) {
  const L = build(plan).map(p => ({ ...p, rests: p.rests.map(r => ({ ...r })) })), done = L.map(() => 0), flex = !plan.def && !plan.start;
  let on = true, from = plan.from || 0, hold = null, saved = plan.saved || 0, brk = null, ex = false, x = 0, exAt = 0;   // x: 8교시 뒤에 더 공부한 초
  const add = to => { if (on) L.forEach((p, i) => { done[i] += Math.max(0, Math.min(to, p.b) - Math.max(from, p.a)); }); if (on && ex) x += Math.max(0, to - from); from = Math.max(from, to); };
  const move = (i, d) => { for (const p of L.slice(i)) { p.a += d; p.b += d; for (const r of p.rests) r.end += d; } };
  const grow = (i, d) => { L[i].b += d; for (const r of L[i].rests) r.end += d; move(i + 1, d); };
  const close = x => { const d = x - brk.t; add(x); saved -= d; if (flex) grow(brk.i, d); brk = null; on = true; };   // 모은 쉬는 시간이 끝나면 저절로 공부로 돌아간다
  for (const e of log) {
    if (brk && e.t >= brk.end) close(brk.end);
    add(e.t);
    if (e.k === 'extra') { if (plan.def && !ex && e.t >= L.at(-1).b) { ex = on = true; exAt = e.t; } continue; }
    if (e.k === 'done') { ex = false; continue; }
    if (e.k === 'sell') { saved = Math.max(brk ? brk.end - brk.t : 0, saved - e.m * 60); continue; }
    if (e.k === 'break') {
      const i = brk ? brk.i : L.findIndex(p => e.t >= p.a && e.t < p.b), rest = saved - (brk ? brk.end - brk.t : 0); if (i < 0 || rest <= 0 || !(on || brk)) continue;
      brk ??= { i, t: e.t, end: e.t }; brk.end += Math.min(BREAK, rest); if (!flex) brk.end = Math.min(brk.end, L[i].b); on = false; continue;
    }
    if (brk) close(e.t); if (e.k === 'back') continue;
    if (e.k === 'skip') {
      const p = L[e.i], q = L[e.i - 1];
      if (p && e.t < p.a) { if (q) saved += p.a - e.t; if (q) for (const r of q.rests) r.end = Math.min(r.end, e.t); if (flex) move(e.i, e.t - p.a); else p.a = e.t; }
      on = true; hold = null; continue;
    }
    if (e.k === 'fresh') { done.fill(0); x = 0; }
    else if (e.k === 'stop') { if (done[e.i] == null) done.fill(0); else done[e.i] = 0; }
    if (e.k === 'pause' || e.k === 'stop') { const i = L.findIndex(p => e.t >= p.a && e.t < p.b); if (flex && i >= 0) hold = { i, t: e.t, stop: e.k === 'stop' || (hold?.stop && hold.i === i) }; on = false; }
    else { if (hold) { if (hold.stop) { grow(hold.i, e.t - L[hold.i].a); L[hold.i].a = e.t; } else grow(hold.i, e.t - hold.t); hold = null; } on = true; }
  }
  if (brk && t >= brk.end) close(brk.end);
  add(t);
  if (brk && flex) grow(brk.i, brk.end - brk.t);
  if (hold) grow(hold.i, t - hold.t + 1);
  return { list: L, done, on: on || !!brk, brk, saved: Math.max(0, saved - (brk ? brk.end - brk.t : 0)), flex, held: !!hold, ex, exAt, more: !!plan.def && !ex, now: x, x: x + (plan.extra || 0), sum: done.reduce((a, b) => a + b, 0) + x + (plan.base || 0) };
}

// 지금 화면에 보일 값
export function at(log, t, plan = BASE) {
  const s = study(log, t, plan), L = s.list;
  if (!L.length) return { ...s, kind: 'rest', idle: true, next: 0, show: 0, name: '시작 전', time: '지금 시작을 누르세요', level: 0, ends: null };
  if (s.brk) { const { i, t: a, end } = s.brk, left = end - t; return { ...s, kind: 'rest', next: i, show: s.done[i], name: '모은 쉬는 시간', time: '남은 ' + p2(Math.floor(left / 60)) + ':' + p2(left % 60), level: left / (end - a), since: t - a, ends: end }; }
  if (s.ex) return { ...s, kind: 'class', i: L.length, show: s.now, name: '추가 공부', time: `1분에 ${EXTRA}코인`, level: s.now % 3600 / 3600, ends: null };
  const cur = L.find(p => t >= p.a && t < p.b);
  if (cur) return { ...s, kind: 'class', i: cur.i, show: s.done[cur.i], name: cur.i + 1 + '교시', time: clock(cur.a) + ' ~ ' + clock(cur.b), level: (t - cur.a) / (cur.b - cur.a), ends: s.held ? null : cur.b };
  const next = L.find(p => t < p.a);
  if (!next) return { ...s, kind: 'end', show: s.sum, name: '총 공부 시간', time: '수고하셨습니다', level: 1, since: t - L.at(-1).b, ends: null };
  if (!next.i) {
    const left = next.a - t;
    return { ...s, kind: 'rest', next: 0, show: 0, name: '1교시 시작 전', time: '남은 ' + Math.floor(left / 3600) + ':' + p2(Math.floor(left / 60) % 60) + ':' + p2(left % 60), level: 0, ends: next.a };
  }
  const prev = L[next.i - 1], k = prev.rests.findIndex(r => t < r.end), r = prev.rests[k], from = k ? prev.rests[k - 1].end : prev.b, left = r.end - t;
  return { ...s, kind: 'rest', next: next.i, show: s.done[prev.i], name: r.name, time: '남은 ' + p2(Math.floor(left / 60)) + ':' + p2(left % 60), level: left / (r.end - from), since: t - prev.b, ends: r.end };
}
// 친구가 보낸 시간표도 형식에 맞게
export const cleanPlan = p => { const s = cleanSystem(p || BASE), sec0 = x => Number.isFinite(x) ? Math.min(DAY_END, Math.max(0, x)) : 0; return { ...s, from: sec0(p?.from), base: sec0(p?.base), extra: sec0(p?.extra), anchor: Number.isFinite(p?.anchor) ? sec0(p.anchor) : null, saved: sec0(p?.saved) }; };

// ── 랭킹 ── 한 주는 월요일에 시작한다. 어느 나라에서든 그날이 끝나고 늦은 기록까지 들어온 뒤(날짜 + 40시간) 순위가 굳는다
export const WIN = { daily: { need: 7, coin: 500, span: 1, back: 16 }, weekly: { need: 4, coin: 3000, span: 7, back: 9 } }, HOUR = 3600000;
export const SINCE = '2027-01-02';   // 랭킹은 배포한 이날부터 센다
export const shiftDay = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 24 * HOUR).toISOString().slice(0, 10);
export const weekOf = d => shiftDay(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));
export const isSettled = (kind, key, now = Date.now()) => now >= Date.parse(key + 'T00:00:00Z') + ((WIN[kind].span - 1) * 24 + 40) * HOUR;
// 1위를 이어 간 횟수를 세어 상을 정한다. won: 오래된 것부터 [날짜, 1위였는지]. 상을 받으면 0부터 다시 센다
export function streakPrizes(kind, won, prize) {
  const p = kind[0], last = Object.keys(prize).filter(k => k[0] === p).sort().at(-1)?.slice(1) || '', add = {}; let run = 0;
  for (const [d, ok] of won) { if (d <= last) continue; run = ok ? run + 1 : 0; if (run === WIN[kind].need) { add[p + d] = WIN[kind].coin; run = 0; } }
  return { run, add };
}

// ── 모은 쉬는 시간 팔기 ── 1분에 2코인. 쉬는 시간만 긴 시간표로 코인을 늘리지 못하도록 그날 공부한 분까지만 판다
export const SELL = 2;
export const sellable = (v, sold = 0) => Math.max(0, Math.min(Math.floor(v.saved / 60), Math.floor(v.sum / 60) - sold));

// ── 출석 ── 하루 50코인, 연속 5n일째마다 100n코인을 더 준다. 끊기면 1일째부터 다시 센다
export const DAILY = 50, EVERY = 5, BONUS = 100;
const dayNo = d => Math.round(Date.parse(d + 'T00:00:00Z') / 86400000);
export function attendance(map, today) {
  let run = 0, last = null, coins = 0, streak = 0, gain = 0;
  for (const d of Object.keys(map || {}).filter(d => /^\d{4}-\d\d-\d\d$/.test(d) && d <= today).sort()) {
    const n = dayNo(d); run = last === n - 1 ? run + 1 : 1; last = n;
    gain = DAILY + (run % EVERY ? 0 : run / EVERY * BONUS); coins += gain;
  }
  if (last !== null && last >= dayNo(today) - 1) streak = run;
  return { coins, streak, gain: last === dayNo(today) ? gain : 0, days: Object.keys(map || {}).length };
}

// 색 테마는 벽지(방)와 창밖 화면의 색을 정한다. base 바탕, fill 차오르는 색, back 뒤 물결, ink 창밖 글자, floor 바닥
export function palette(look, v) {
  const [, H, C, S] = hueOf(look.hue), dark = look.mode === 'dark', rest = v.kind !== 'class';
  const [dh, dl] = rest ? [0, 0] : SHIFT[v.i % SHIFT.length], h = H + dh * S;
  const ok = (l, c) => `oklch(${l} ${(c * C).toFixed(4)} ${h})`, L = x => (x + dl).toFixed(3);
  return dark
    ? { base: ok(rest ? .23 : L(.255), .032), back: ok(rest ? .27 : L(.31), .042), fill: ok(rest ? .3 : L(.355), .055), ink: ok(.95, .018), panel: ok(.27, .03), floor: '#4a3b35', floor2: '#403330' }
    : { base: ok(rest ? .982 : L(.965), rest ? .008 : .02), back: ok(rest ? .955 : L(.93), rest ? .016 : .036), fill: ok(rest ? .935 : L(.893), rest ? .024 : .054), ink: ok(.33, .065), panel: '#fff', floor: '#ecd2ae', floor2: '#e2c398' };
}

// ── 저장 상태 ── at 마지막 수정 시각, days 오늘 버튼 기록과 돌봄, bank 지난날 공부한 초
// pet 펫, love 날짜별 교류 점수, owned 산 물건, bought/used 산 간식과 먹인 간식 수, home 가구 자리
// extra 지난날 8교시 뒤에 더 공부한 초(bank에도 들어 있다), sold 날짜별로 판 쉬는 시간(분), attend 출석한 날짜, bell 종소리, alarm 낮잠 알람 소리와 마지막으로 잔 길이(분)
// look.world 펫 방 대신 쓰는 세계(world.js), 비어 있으면 펫 방
// themes 만든 테마, look.pop 지금 버튼 색(없으면 처음 색)
// intro 버튼 설명: todo 볼 차례, done 봄
// rank 랭킹 참여 여부, prize 랭킹으로 받은 코인(d+날짜, w+월요일)
// flight 월요일별 비행 최고 점수, fly 비행 랭킹 참여 여부, open 랭킹 프로필에 가입일과 날짜별 공부 시간을 보일지, planets 행성 공방에서 만든 행성들, 첫째가 출발 행성(재료는 owned에 p-로 시작하는 이름으로 남는다)
// systems 만든 시간표, sys 고른 시간표, todos 할 일
export const blank = () => ({ at: 0, rank: false, prize: {}, extra: {}, sold: {}, flight: {}, fly: false, open: false, planets: [], intro: '', themes: {}, systems: {}, sys: 'base', todos: {}, attend: {}, bell: { id: 'school', vol: .6 }, alarm: { id: 'clock', vol: .8, min: 20 }, days: {}, bank: {}, pet: null, love: {}, owned: {}, bought: {}, used: {}, home: {}, look: { hue: 'sky', mode: 'light', pop: '', world: '' }, region: null });
export const clone = o => JSON.parse(JSON.stringify(o));
const sorted = o => Array.isArray(o) ? o.map(sorted) : o && typeof o === 'object' ? Object.keys(o).sort().map(k => [k, sorted(o[k])]) : o;
export const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
// 두 기기의 기록을 합친다. 산 물건, 공부 시간, 교류 점수는 어느 쪽에 있어도 남고, 펫은 먼저 데려온 쪽을 지킨다.
export function merge(a, b) {
  const [n, o] = a.at >= b.at ? [a, b] : [b, a], m = { ...blank(), ...o, ...n };
  m.days = { ...o.days, ...n.days };
  m.owned = { ...o.owned, ...n.owned };
  m.attend = { ...o.attend, ...n.attend };
  m.prize = { ...o.prize, ...n.prize };
  for (const k of ['systems', 'todos', 'themes']) { m[k] = { ...o[k], ...n[k] }; for (const d in o[k]) if (n[k]?.[d] && (o[k][d].at || 0) > (n[k][d].at || 0)) m[k][d] = o[k][d]; }
  for (const k of ['bank', 'love', 'bought', 'used', 'flight', 'sold', 'extra']) { m[k] = { ...o[k], ...n[k] }; for (const d in o[k]) m[k][d] = Math.max(o[k][d], m[k][d]); }
  m.pet = a.pet && b.pet ? (a.pet.born === b.pet.born ? (n.pet.breed || !o.pet.breed ? n : o) : a.pet.born < b.pet.born ? a : b).pet : a.pet || b.pet;
  return clone(m);
}

const num = (x, a, b, z = a) => Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : z;
const spot = (p, z) => ({ x: num(p?.x, 4, 96, z.x), y: num(p?.y, 0, 1, z.y) });
// 방에 놓인 것. 저장된 값이 이상하거나 없으면 처음 자리로
export function homeOf(st) {
  const on = Object.keys(st.owned || {}).filter(k => GOODS[k] && st.owned[k].on && (!st.pet || k[0] === st.pet.kind[0]));
  const h = Object.fromEntries(Object.keys(HOME0).map(k => [k, spot(st.home?.[k], HOME0[k])]));
  const p = st.pet?.name || '', c = (p.charCodeAt(p.length - 1) - 0xac00) % 28, name = String(st.home?.name || '').slice(0, 12) || (p ? p + (c > 0 ? '이네' : '네') + ' 공부방' : '');
  // 방석과 집은 여러 개 놓을 수 있다. 자리를 따로 정하지 않은 집은 예전처럼 방석 자리에 둔다
  const beds = on.filter(k => GOODS[k].type === 'home').sort().map(id => ({ id, ...spot(st.owned[id], h.bed) }));
  if (!beds.length || st.home?.bed?.on) beds.push({ id: 'bed', ...h.bed });
  // bed와 bedId는 아직 예전 화면을 쓰는 친구를 위해 함께 보낸다
  // 세계 테마도 방 정보에 담아 보내므로 보안 규칙을 바꾸지 않아도 된다
  const planets = cleanPlanets(st.planets);
  return { ...h, ...(planets.length && { planets }), world: cleanWorld(st.look?.world), bed: { x: beds[0].x, y: beds[0].y }, name, bedId: beds[0].id, beds, toys: on.filter(k => GOODS[k].type === 'toy').map(id => ({ id, ...spot(st.owned[id], { x: 60, y: .5 }) })) };
}
export const wearOf = st => Object.keys(st.owned).filter(k => GOODS[k]?.type === 'wear' && st.owned[k].on && k[0] === st.pet?.kind[0]);

// 랭킹 프로필에 보이는 공부 기록: since 가입한 날, sec 총 공부 시간, days 날짜별 공부한 분(최근 90일)
const DATE = /^20\d\d-[01]\d-[0-3]\d$/;
export const cleanRecord = r => !r || typeof r !== 'object' ? null : { since: typeof r.since === 'string' && DATE.test(r.since) ? r.since : '', sec: num(r.sec, 0, 1e9, 0), days: Object.fromEntries(Object.entries(r.days && typeof r.days === 'object' ? r.days : {}).filter(([d, m]) => DATE.test(d) && Number.isFinite(m) && m > 0).sort().slice(-90).map(([d, m]) => [d, Math.min(1440, Math.floor(m))])) };
// 친구의 지금 상태. 마지막 소식이 7분 넘게 없거나 일시 정지했으면 자리를 비운 것으로 본다
export function presence(r, now = Date.now()) {
  if (!r || typeof r !== 'object' || r.day !== nowAt(num(r.tz, -840, 720, 0)).day) return 'none';
  return !(now - r.seen < 7 * 60000) || r.k === 'pause' ? 'away' : r.k === 'study' ? 'study' : 'rest';
}

// 친구가 보낸 화면은 믿을 수 없는 값이므로 형식에 맞는 것만 남긴다
export function safeScreen(r) {
  const p = r.pet, kind = p && typeof p.kind === 'string' && Object.hasOwn(KIND, p.kind) ? p.kind : null, ids = (a, type) => (Array.isArray(a) ? a : []).filter(k => typeof k === 'string' && GOODS[k]?.type === type && k[0] === kind?.[0]);
  const h = r.home || {}, bed = spot(h.bed, HOME0.bed), bedId = ids([h.bedId], 'home')[0] || 'bed';
  const beds = (Array.isArray(h.beds) ? h.beds : []).filter(b => b && (b.id === 'bed' || ids([b.id], 'home').length)).slice(0, 10).map(b => ({ id: b.id, ...spot(b, HOME0.bed) }));
  return {
    day: typeof r.day === 'string' ? r.day : '', tz: num(r.tz, -840, 720, 0), seen: num(r.seen, 0, 9e15),
    log: (Array.isArray(r.log) ? r.log : []).filter(e => e && Number.isFinite(e.t) && ['pause', 'resume', 'stop', 'skip', 'fresh', 'break', 'back', 'sell', 'extra', 'done'].includes(e.k) && (e.k !== 'sell' || (Number.isInteger(e.m) && e.m > 0 && e.m <= 1440)) && (!['stop', 'skip'].includes(e.k) || (Number.isInteger(e.i) && e.i >= 0 && e.i < 24))).slice(0, 300),
    plan: cleanPlan(r.plan),
    look: { hue: cleanHue(r.hue), mode: r.mode === 'dark' ? 'dark' : 'light' },
    pet: kind ? { ...cleanLook(p), name: String(p.name || '').slice(0, 8), stage: STAGES[p.stage] ? p.stage : 0, wear: ids(p.wear, 'wear').slice(0, 4), seed: String(p.seed || '').slice(0, 20) } : null,
    home: { ...Object.fromEntries(Object.keys(HOME0).map(k => [k, spot(h[k], HOME0[k])])), planets: cleanPlanets(h.planets), rec: cleanRecord(h.rec), world: cleanWorld(h.world), name: String(h.name || '').slice(0, 14), bedId, beds: beds.length ? beds : [{ id: bedId, ...bed }], toys: (Array.isArray(h.toys) ? h.toys : []).filter(t => t && ids([t.id], 'toy').length).slice(0, 8).map(t => ({ id: t.id, ...spot(t, { x: 60, y: .5 }) })) },
  };
}
