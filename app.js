import { LANGS, T as tr, lang, setLang } from './i18n.js';
import { World, WORLDS, cleanWorld } from './world.js';
import { CUSTOM, PARTS, MOST, PLANET0, cleanPlanet, cleanPlanets, colorOf, drawPlanet, isColor, missing, partId, partPrice } from './planet.js';
import { sunAt } from './sun.js';
import { EXTRA, SELL, sellable, SINCE, presence, POP0, THEMES, MINE, isHex, cleanTheme, themeColors, attendance, WIN, shiftDay, weekOf, isSettled, streakPrizes, BASE, build, cleanSystem, hm, LIMIT, minutes, summary, BONUS, DAILY, EVERY, HUES, PER_COIN, RESET, p2, nowAt, study, at, palette, blank, clone, same, merge, homeOf, wearOf, safeScreen } from './core.js';
import { BREEDS, breedsOf, cleanLook, eyeName, randomEye } from './breeds.js';
import { CARE, FURN, GOODS, KIND, STAGES, goodsFor, stageOf } from './pet.js';
import { UNIT, itemPx, petPx } from './pixel.js';
import { Scene, put, yFrom } from './scene.js';
import { ALARMS, BELLS, MAX, bell } from './bell.js';
import { findRegion, readWeather, Sky } from './weather.js';
import { C, me, start, why, need, signUp, signIn, signOut, loginId, saveProfile, saveState, sendScreen, askFriend, acceptFriend, dropRequest, unfriend, makeRoom, joinRoom, declineRoom, inviteTo, leaveRoom, renameRoom, openRoom, removeAccount, cleanId, findId, topOf, scoreOf, sendScore, sendBoard, boardOf, clearRank, sendPresence, presenceOf, joinedAt } from './cloud.js';
import qrcode from './vendor/qrcode.js';

const $ = id => document.getElementById(id);
const all = q => document.querySelectorAll(q);
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const btn = (text, f, cls = '') => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', () => run(f, b)); return b; };

// ── 알림과 확인 창 ──
let toastT;
const toast = (t, ...more) => { $('toast').replaceChildren(t, ...more); $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 4500); };
async function run(f, b) {
  if (b) b.disabled = true;
  try { const r = await f(); if (typeof r === 'string') toast(r); return true; } catch (e) { toast(why(e)); return false; } finally { if (b) b.disabled = false; }
}
function confirmBox(text, yes, body = []) {
  $('dlgText').textContent = text; $('dlgYes').textContent = yes; $('dlgYes').hidden = !yes; $('dlgNo').textContent = yes ? '취소' : '닫기';
  $('dlgBody').replaceChildren(...body); $('dlg').returnValue = ''; $('dlg').showModal();
  return new Promise(r => $('dlg').addEventListener('close', () => r($('dlg').returnValue === 'yes'), { once: true }));
}

// ── 저장: 이 기기에 바로, 로그인했으면 계정에도 ──
let who = null, synced = false, st = blank();
const KEY = () => 'study-clock' + (who ? ':' + who : '');
const read = k => { try { const v = JSON.parse(localStorage.getItem(k)); return v && v.days ? { ...blank(), ...v } : null; } catch { return null; } };
const local = () => { try { localStorage.setItem(KEY(), JSON.stringify(st)); } catch {} };
const push = () => { if (who && synced) saveState(clone(st)); };
let soonT;
function save() { clearTimeout(soonT); st.at = Date.now(); local(); push(); share(); showRoom(); }
const saveSoon = () => { st.at = Date.now(); local(); clearTimeout(soonT); soonT = setTimeout(save, 1500); };   // 쓰다듬기처럼 잦은 변화는 모아서
st = read(KEY()) || blank();

let day = '', v = null, last = -1;
const planOf = d => d.plan || BASE;
const chosen = () => { const s = st.systems[st.sys]; return s && !s.del ? cleanSystem({ ...s, id: st.sys }) : { ...BASE }; };
const today = () => st.days[day] || { log: [], ok: true };
function openDay() {
  let ch = false;
  for (const d of Object.keys(st.days)) if (d < day) { const s = study(st.days[d].log, 86400 + RESET, planOf(st.days[d])); st.bank[d] = Math.max(st.bank[d] || 0, s.sum); if (s.x) st.extra[d] = Math.max(st.extra[d] || 0, s.x); delete st.days[d]; ch = true; }
  if (!st.days[day]) {
    const plan = { ...chosen(), from: 0, base: 0, anchor: null };
    st.days[day] = { log: [], plan, ok: (!plan.def && !plan.start) || study([], nowAt().t, plan).sum < 60 }; ch = true;
    for (const k in st.todos) { const x = st.todos[k]; if ((x.del || x.done) && Date.now() - x.at > 30 * 86400000) delete st.todos[k]; }
  }
  if (ch) { local(); push(); share(); }
}
function onUser(uid) {
  who = uid; synced = false; st = read(KEY()) || blank();
  clearTimeout(soonT); clearTimeout(boardT); sentRank = {}; boarded = ''; rankRun = { daily: 0, weekly: 0 }; delete $('ranks').dataset.k; day = ''; last = -1; painted = ''; seen = null; loadWeather(); tick(); furnish();
}
function onState(remote, cached, pending) {
  if (pending || (cached && !remote)) return;
  if (remote) st = merge(st, { ...blank(), ...clone(remote) });
  else {   // 새 계정: 로그인 전에 이 기기에서 쌓은 기록을 옮겨 온다
    const guest = read('study-clock');
    if (guest) { st = merge(st, guest); try { localStorage.removeItem('study-clock'); } catch {} }
  }
  const fresh = !cached && !synced; if (!cached) synced = true;
  if (fresh && !$('rank').hidden) setTimeout(showRank);
  openDay(); local();
  if (synced && (!remote || !same(st, { ...blank(), ...remote }))) push();
  last = -1; loadWeather(); tick(); if (!drag) furnish(); share(); showRoom(); sendRanks().then(settleRanks);
}

// ── 시계 ──
const total = o => Object.values(o).reduce((a, b) => a + b, 0);
const spent = () => Object.keys(st.owned).reduce((s, k) => s + (GOODS[k]?.price || partPrice(k)), 0) + Object.keys(st.bought).reduce((s, k) => s + (GOODS[k]?.price || 0) * st.bought[k], 0);
const earned = () => total(st.bank) + (v ? v.sum : 0);
const coins = () => Math.max(0, Math.floor(earned() / PER_COIN) + (EXTRA - 1) * Math.floor((total(st.extra) + (v ? v.x : 0)) / 60) + attendance(st.attend, day).coins + total(st.prize) + total(st.sold) * SELL - spent());
function press(k) {
  tick();
  const { t } = nowAt(), log = today().log;
  if (k === 'skip' && (v.idle || (v.kind === 'end' && v.flex))) {   // 누를 때 시작하는 시간표를 시작하거나 한 번 더
    const d = today(); d.plan = { ...planOf(d), base: v.sum, from: t, anchor: t, saved: v.saved, extra: v.x }; log.length = 0;
  } else if (k === 'undo') { if (log.at(-1)?.k !== 'sell') log.pop(); }
  else if (k === 'play') log.push({ t, k: v.on ? 'pause' : 'resume' });
  else if (k === 'skip' && v.ex) log.push({ t, k: 'done' });
  else if (k === 'skip' && v.kind === 'end' && v.more) log.push({ t, k: 'extra' });
  else if (k === 'stop' && v.kind === 'class' && !v.ex) log.push({ t, k, i: v.i });
  else if (k === 'break' && v.saved >= 60 && (v.brk || (v.kind === 'class' && v.on && !v.ex))) log.push({ t, k });
  else if (k === 'skip' && v.brk) log.push({ t, k: 'back' });
  else if (k === 'skip' && v.kind === 'rest') log.push({ t, k, i: v.next });
  else if (k === 'fresh') log.push({ t, k });
  if (k === 'fresh' || k === 'yes') today().ok = true;
  scene.busy = 0; save(); last = -1; tick(); sendRanks();
}
for (const b of all('[data-press]')) b.addEventListener('click', () => press(b.dataset.press));

const PLAY = '<svg class="i" viewBox="0 0 24 24"><path class="f" d="M7 4.600v14.800a1.200 1.200 0 0 0 1.800 1L20.500 13a1.200 1.200 0 0 0 0-2L8.800 3.600A1.200 1.200 0 0 0 7 4.600Z"/></svg>';
const PAUSE = '<svg class="i" viewBox="0 0 24 24"><rect class="f" x="5.500" y="4" width="4.800" height="16" rx="1.600"/><rect class="f" x="13.700" y="4" width="4.800" height="16" rx="1.600"/></svg>';
const COIN = '<svg class="coin" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path d="M4 0h4v1h2v1h1v2h1v4h-1v2h-1v1H8v1H4v-1H2v-1H1V8H0V4h1V2h1V1h2Z" fill="#a86a10"/><path d="M4 1h4v1h2v2h1v4h-1v2H8v1H4v-1H2V8H1V4h1V2h2Z" fill="#f7c948"/><path d="M5 3h2v6H5Z" fill="#d99a1c"/><path d="M3 3h1v3H3Z" fill="#fff3b8"/></svg>';
const cells2 = n => [...String(n)].map(c => `<b>${c}</b>`).join('');
const digits = s => { const h = Math.floor(s / 3600); return (h ? `${cells2(h)}<small>시간</small>` : '') + `${cells2(p2(Math.floor(s / 60) % 60))}<small>분</small>${cells2(p2(s % 60))}<small>초</small>`; };

const scene = new Scene($('home'), true);
$('home').append($('total'));
const sky = new Sky(scene.q('.sky')), out = new Sky(scene.q('.sea'), true);
const setWx = w => { sky.set(w); out.set(w); };
// 지역을 정했으면 그곳, 아니면 이 기기의 시간대로 해의 높이를 구한다
let sun = { alt: 40, ha: 0 };
function sunlight() {
  sun = st.region ? sunAt(st.region.lat, st.region.lon) : sunAt(37, -new Date().getTimezoneOffset() / 4);
  sky.time(sun); out.time(sun); scene.sky(sun);
  setWx(st.region ? wx && { ...wx, day: sun.alt > -1 } : { code: 1, day: sun.alt > -1 });
}
// 한 칸의 크기: 화면에 맞추되 도트가 고르게 보이도록 0.5px 단위로
const cellOf = (u, min) => Math.max(min, Math.round(u / UNIT * 2) / 2);
let cell = 0;
function fit() {
  cell = Math.max(2, Math.round(Math.min(176, Math.max(94, Math.min(innerWidth * .15, innerHeight * .23))) / UNIT));
  $('clock').style.setProperty('--px', cell + 'px'); sky.size(cell); out.size(cell);
}
addEventListener('resize', () => { fit(); tileKey = ''; last = -1; tick(); });
// 창문을 누르면 물이 차오르는 바깥 화면, 다시 누르면 방
let outside = false; try { outside = localStorage.getItem('study-clock-view') === 'out'; } catch {}
function look(on) {
  outside = on; try { localStorage.setItem('study-clock-view', on ? 'out' : 'room'); } catch {}
  document.body.classList.toggle('outdoors', on); sky.show(!on); out.show(on); fit(); last = -1; tick();
}
scene.q('.window').addEventListener('click', () => { look(true); scene.q('.peek').focus({ preventScroll: true }); });
scene.q('.peek').addEventListener('click', () => { if (st.look.world) return goWorld(''); look(false); scene.q('.window').focus({ preventScroll: true }); });
scene.q('.sign').addEventListener('click', async () => {
  const i = el('input'); i.maxLength = 12; i.value = homeOf(st).name; i.setAttribute('aria-label', '공부방 이름');
  setTimeout(() => i.select());
  if (await confirmBox('공부방 이름을 지어 주세요.', '저장', [i])) { st.home.name = i.value.trim().slice(0, 12); save(); last = -1; tick(); }
});
const furnish = () => scene.furnish(homeOf(st));
const points = () => total(st.love) + Math.floor(spent() / CARE.gift);   // 함께 논 점수 + 가게에서 쓴 코인
const stage = () => stageOf(points());
const petView = () => st.pet && { ...cleanLook(st.pet), name: st.pet.name, stage: stage(), wear: wearOf(st), seed: String(st.pet.born) };

// 테마 색 입히기. 처음 색이면 style.css의 값을 그대로 쓴다
const sheet = document.head.appendChild(el('style')), ART = Object.fromEntries(['--paws', '--earc', '--eard'].map(k => [k, getComputedStyle(document.body).getPropertyValue(k)]));
let dressed = '';
function dress() {
  const pop = isHex(st.look.pop) ? st.look.pop : POP0; if (pop === dressed) return; dressed = pop;
  const v = dark => Object.entries(themeColors(pop, dark)).map(([k, x]) => `--${k}:${x}`).join(';');
  sheet.textContent = pop === POP0 ? '' : `body,.pop,#ask,#join{${v(false)}}body.dark,.dark .pop,.dark #ask,.dark #join{${v(true)}}body{${Object.entries(ART).map(([k, x]) => `${k}:${x.replaceAll('%23ff9fb0', '%23' + pop.slice(1))}`).join(';')}}`;
}
// 쉬는 시간에 수정을 두드리면 소리가 난다. 소리가 아직 허락되지 않았으면 손을 뗄 때(click) 낸다
{
  const c = scene.q('.world'), hit = e => scene.world.gemAt(e.offsetX, e.offsetY); let rung = false;
  const ring = h => { scene.world.strike(h.m); bell.ting(h.i); };
  c.addEventListener('pointerdown', e => { rung = false; const h = hit(e); if (h && bell.ready) { rung = true; ring(h); } });
  c.addEventListener('click', e => { const h = !rung && hit(e); rung = false; if (h) ring(h); });
  c.addEventListener('pointermove', e => { c.style.cursor = hit(e) || scene.world.onPlanet(e.offsetX, e.offsetY) >= 0 ? 'pointer' : ''; });
  // 내 행성: 누르면 공방이 열리고, 끌면 자리를 옮긴다. 가로 화면과 세로 화면의 자리는 따로 기억한다
  let hold = null, slid = false;
  c.addEventListener('pointerdown', e => { slid = false; const W = scene.world, i = W.onPlanet(e.offsetX, e.offsetY); if (i < 0 || e.button) return; const h = W.homes[i]; hold = { i, x: e.clientX, y: e.clientY, dx: e.offsetX - h[0] / W.W * c.clientWidth, dy: e.offsetY - h[1] / W.H * c.clientHeight }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!hold) return; if (!slid && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 7) return; slid = true; const W = scene.world, p = W.owns[hold.i]; if (!p) return; p[W.W > W.H ? 'w' : 'h'] = [Math.min(.96, Math.max(.04, (e.offsetX - hold.dx) / c.clientWidth)), Math.min(.92, Math.max(.06, (e.offsetY - hold.dy) / c.clientHeight))]; c.style.cursor = 'grabbing'; W.draw(0); });
  for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { const h = hold; hold = null; if (!h || !slid) return; c.style.cursor = ''; const P = cleanPlanets(st.planets), q = scene.world.owns[h.i], k = scene.world.W > scene.world.H ? 'w' : 'h'; if (P[h.i] && q?.[k]) { P[h.i][k] = q[k].map(n => Math.round(n * 1000) / 1000); st.planets = P; save(); furnish(); } });
  c.addEventListener('click', e => { if (slid) { slid = false; return; } const i = scene.world.onPlanet(e.offsetX, e.offsetY); if (i >= 0) { pAt = i; location.hash = 'planet'; } });
}
// ── 전투기 조종 ── 쉬는 시간의 미니 게임. 점수는 코인이 되지 않는다
{
  const W = scene.world, c = scene.q('.world'), keys = new Set(), DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyS: [0, 1], ArrowDown: [0, 1], KeyD: [1, 0], ArrowRight: [1, 0] };
  let grip = null, tipT, endT;
  const top = () => Math.max(0, ...Object.values(st.flight)), num = n => n.toLocaleString('ko-KR'), busy = () => $('clock').inert || !!document.querySelector('dialog[open]') || !$('tour').hidden || document.documentElement.classList.contains('hi'), flying = () => W.mode === 'cockpit' && !busy() && !W.fl?.held;
  W.hold = busy;
  const tip = (t, ms = 2600) => { $('fTip').textContent = t; clearTimeout(tipT); if (ms) tipT = setTimeout(() => { $('fTip').textContent = ''; }, ms); };
  const info = () => { const s = W.fl; $('fScore').textContent = num(s?.score || 0); $('fInfo').textContent = `Lv ${s?.lv || 1}${s?.combo > 1 ? ` · ${s.combo}연속` : ''} · 최고 ${num(Math.max(top(), s?.ranked || 0))}`; };
  const keep = s => { if (!s?.ranked) return false; const k = weekOf(day), best = top(), new_ = s.ranked > (st.flight[k] || 0); if (new_) { st.flight[k] = s.ranked; save(); sendRanks(); } return s.ranked > best; };
  const ending = (title, s, best, ms) => {
    $('fEnd').replaceChildren(el('p', '', title), el('strong', '', num(s.score) + '점'), el('p', '', `고리 ${s.hits}개 · 최고 ${s.best}연속 · 한 바퀴 통과 ${s.loops}번 · Lv ${s.lv}`), ...(s.ranked < s.score ? [el('p', '', `기록은 처음 10분 점수 ${num(s.ranked)}점`)] : []), ...(best ? [el('b', '', '새 최고 기록!')] : []));
    $('fEnd').hidden = false; clearTimeout(endT); endT = setTimeout(() => { $('fEnd').hidden = true; }, ms);
  };
  const resting = () => { $('fPlay').hidden = !(W.mode === 'fly' && W.off && v?.kind === 'rest'); };   // 게임을 그만둔 쉬는 시간에는 다시 할 수 있다
  W.onMode = (m, was) => {
    const on = m === 'cockpit'; $('clock').classList.toggle('cockpit', on); $('clock').classList.toggle('landing', m === 'land'); $('flight').hidden = $('fBtns').hidden = !on; $('fPause').hidden = true; keys.clear(); grip = null; c.style.cursor = ''; $('fEnd').hidden = true; resting();
    if (on) { info(); tip(matchMedia('(pointer:coarse)').matches ? '화면을 끌어서 조종해 고리를 통과하세요.' : 'WASD나 화살표 키로 조종해 고리를 통과하세요. R은 한 바퀴입니다.', 9000); }
    if (was === 'cockpit') { const s = W.fl, best = keep(s); if (s?.score && m === 'land') ending('착륙합니다', s, best, 7500); else if (s?.score && m === 'fly') ending('게임을 마쳤습니다', s, best, 6000); }
  };
  W.onPause = (on, why) => {
    keys.clear(); grip = null; $('fPause').hidden = !on; $('fBtns').hidden = on; if (!on) { info(); return; }
    $('fPauseT').textContent = why === 'away' ? '기다리고 있습니다' : '일시 정지'; $('fPauseP').textContent = why === 'away' ? '준비되면 계속하기를 눌러 주세요.' : `지금까지 ${num(W.fl?.score || 0)}점`; if (!busy()) $('fGo').focus({ preventScroll: true });
  };
  W.onCount = n => { if (!busy()) bell.ting(n ? 4 : 9); };
  const hold = on => W.pause(on), quit = () => { W.quit(); toast('쉬는 시간은 그대로 이어집니다.'); };
  $('fHold').addEventListener('click', () => hold(true)); $('fGo').addEventListener('click', () => hold(false)); $('fQuit').addEventListener('click', quit); $('fQuit2').addEventListener('click', quit); $('fPlay').addEventListener('click', () => W.play());
  document.addEventListener('visibilitychange', () => { if (document.hidden) W.pause(true, 'away'); });
  W.onRing = (n, s, spin) => { info(); if (!n) return tip('고리를 놓쳤습니다. 연속 기록이 끊겼습니다.'); bell.ting(Math.min(11, s.combo - 1)); if (spin) tip(`한 바퀴 돌며 통과! +${n}점`); };
  W.onLevel = lv => { info(); tip(`Lv ${lv}! ${{ 3: '고리가 움직이기 시작합니다.', 5: '옆바람이 붑니다.', 10: '가장 어려운 단계입니다.' }[lv] || '더 빨라지고 고리가 작아집니다.'}`, 3200); };
  const aim = () => { let x = 0, y = 0; for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; } W.steer(Math.sign(x), Math.sign(y)); }, roll = () => { if (!W.rollOver() && W.fl?.cool > 0) tip('잠시 뒤에 다시 돌 수 있습니다.', 1200); };
  // 한글 입력 상태에서도 되도록 글자가 아니라 키의 자리(code)로 읽는다
  addEventListener('keydown', e => { if (e.code === 'KeyP' && W.mode === 'cockpit' && !busy() && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.('input,textarea')) { e.preventDefault(); hold(!W.fl?.held); return; } if (!flying() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea')) return; if (e.code === 'KeyR') { e.preventDefault(); if (!e.repeat) roll(); } else if (DIR[e.code]) { e.preventDefault(); keys.add(e.code); aim(); } });
  addEventListener('keyup', e => { if (keys.delete(e.code) && flying()) aim(); });
  addEventListener('blur', () => { if (keys.size) { keys.clear(); aim(); } });
  $('fRoll').addEventListener('click', roll);
  c.addEventListener('pointerdown', e => { if (!flying()) return; grip = { x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!grip || !flying()) return; const r = Math.min(110, innerWidth * .2); W.steer((e.clientX - grip.x) / r, (e.clientY - grip.y) / r); });
  for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { if (grip) { grip = null; if (flying()) W.steer(0, 0); } });
  addEventListener('pagehide', () => { if (W.mode === 'cockpit') keep(W.fl); });
}
// 펫 방 ↔ 세계
function goWorld(id) { st.look = { ...st.look, world: cleanWorld(id) }; if (id && outside) look(false); if (flipped) flip(false); save(); painted = ''; scene.key = ''; furnish(); last = -1; tick(); themeKey = ''; themes(); }
let painted = '', playing = null, shopKey = '';
function paint() {
  const key = st.look.hue + st.look.mode + st.look.pop + st.look.world + (v.kind === 'class' ? v.i : 'r');
  if (key === painted) return;
  painted = key;
  const c = palette(st.look, v);
  for (const k in c) $('clock').style.setProperty(k === 'ink' ? '--tint' : '--' + k, c[k]);
  document.body.classList.toggle('dark', st.look.mode === 'dark'); dress(); themes();
  out.tint = c; if (out.dark !== (st.look.mode === 'dark')) { out.dark = st.look.mode === 'dark'; out.fill(); out.sunKey = ''; }
  for (const b of all('#hues button')) b.setAttribute('aria-pressed', b.dataset.h === st.look.hue);
  for (const b of all('#modes button')) b.setAttribute('aria-pressed', b.dataset.m === st.look.mode);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', WORLDS[st.look.world]?.bg || c.base);
}
let was = null;
function tick() {
  const n = nowAt();
  if (n.day !== day) { day = n.day; openDay(); last = -1; }
  if (n.t === last) return;
  last = n.t;
  v = at(today().log, n.t, planOf(today()));
  bell.use(st.bell); bell.arm(v.ends == null || nap ? null : v.ends - n.t - Date.now() % 1000 / 1000);
  if (was && was.day === day && was.v.ends != null && n.t >= was.v.ends && n.t - was.v.ends < 4) ring2(was.v);
  was = { day, v };
  $('total').innerHTML = digits(v.show);
  $('total').setAttribute('aria-label', (v.kind === 'end' ? '오늘 총 공부 시간 ' : v.ex ? '추가 공부 시간 ' : '이번 교시 공부 시간 ') + (v.show >= 3600 ? Math.floor(v.show / 3600) + '시간 ' : '') + Math.floor(v.show / 60) % 60 + '분');
  $('total').classList.toggle('long', v.show >= 36000);
  napTick(); $('name').textContent = v.name; $('time').textContent = v.time;
  document.body.classList.toggle('off', !v.on && v.kind !== 'end');
  document.body.classList.toggle('free', v.kind !== 'class');
  if (playing !== v.on) { playing = v.on; for (const b of all('.play')) { b.innerHTML = v.on ? PAUSE : PLAY; b.title = v.on ? '일시 정지' : '다시 시작'; b.setAttribute('aria-label', b.title); } }
  for (const b of all('.play')) b.hidden = !(v.kind === 'class' || (v.kind === 'rest' && !v.on));
  for (const b of all('.skip')) { b.hidden = !(v.kind === 'rest' || (v.kind === 'end' && (v.flex || v.more)) || v.ex); b.lastElementChild.textContent = v.ex ? '공부 마치기' : v.kind === 'end' ? v.more ? '계속 공부하기' : '한 번 더' : v.brk ? '이어서 공부' : '지금 시작'; }
  const useB = v.saved >= 60 && (v.brk || (v.kind === 'class' && v.on && !v.ex)), mB = Math.min(10, Math.floor(v.saved / 60)); for (const b of all('.brk')) { b.hidden = !useB; if (useB) { b.firstElementChild.textContent = v.brk ? `${mB}분 더 쉬기` : `쉬는 시간 ${mB}분 쓰기`; b.lastElementChild.textContent = `모은 시간 ${minutes(Math.floor(v.saved / 60))}`; } }
  document.querySelector('[data-press=stop]').hidden = v.kind !== 'class' || v.ex;
  document.querySelector('[data-press=undo]').disabled = !today().log.length || today().log.at(-1).k === 'sell';   // 판 시간은 되돌릴 수 없다
  $('ask').hidden = today().ok || !st.pet;
  $('join').hidden = !(C.enabled && C.ready && !C.uid);
  if (!today().ok) { const m = Math.floor(v.sum / 60); $('askt').textContent = `시간표대로 지나간 ${m >= 60 ? Math.floor(m / 60) + '시간 ' : ''}${m % 60}분도 공부한 시간으로 넣을까요?`; }
  const c = coins();
  for (const e of all('.coins')) e.textContent = c;
  $('purse').setAttribute('aria-label', c + '코인, 출석과 코인 보기');
  $('gauge').setAttribute('y', 11 - Math.round(10 * (earned() % PER_COIN) / PER_COIN));
  paint(); checkIn(); beat(); petBar(); tray(); shop(); showAdopt(); bells();
  scene.tick(v, n.t, petView()); $('fPlay').hidden = !(scene.world.mode === 'fly' && scene.world.off && v.kind === 'rest'); $('toNap').hidden = !st.pet; $('toPlanet').hidden = st.look.world !== 'space'; $('toPlanet').textContent = st.planets.length ? '행성 공방' : '행성 만들기'; planet();
  out.level = v.level; scene.q('.sign').textContent = homeOf(st).name; scene.q('.sign').hidden = !st.pet;
  sunlight(); wall(n);
  if (!$('room').hidden) tiles();
  if (!$('visit').hidden) visit();
  document.body.classList.toggle('dog', (st.pet?.kind || kind) === 'dog');
  if (st.intro === 'todo' && !document.documentElement.classList.contains('hi') && !nap && $('tour').hidden && st.pet?.breed && usable() && !VIEWS.includes(location.hash.slice(1)) && !document.querySelector('dialog[open]')) tour();
}

// ── 무음 모드 ── 종소리, 낮잠 알람, 수정과 게임 소리, 알림 소리를 모두 끈다. 이 기기에만 기억한다
const QUIET = 'study-clock-quiet'; try { bell.silent = localStorage.getItem(QUIET) === '1'; } catch {}
function silence(on, say = true) {
  bell.silent = on; if (on) { bell.hush(); hearing = playing2 = ''; } try { on ? localStorage.setItem(QUIET, '1') : localStorage.removeItem(QUIET); } catch {}
  napKey = bellKey = ''; last = -1; tick(); napPage(); if (say) toast(on ? '무음 모드를 켰습니다. 이 기기에서 모든 소리가 나지 않습니다.' : '무음 모드를 껐습니다. 이제 소리가 납니다.');
}
const hushed = () => bell.silent && (toast('무음 모드라 소리가 나지 않습니다.', btn('소리 켜기', () => silence(false))), true);
function quietView() {
  const on = bell.silent, l = on ? '소리 켜기' : '소리 끄기', q = $('quiet'); q.hidden = !st.pet; q.classList.toggle('on', on); if (q.title !== l && q.dataset.k !== l) { q.dataset.k = l; q.title = l; q.setAttribute('aria-label', l); }
  $('quietSet').textContent = on ? '무음 모드 끄기' : '무음 모드 켜기'; $('bellQuiet').hidden = $('napQuiet').hidden = !on;
}
for (const k of ['quiet', 'quietSet']) $(k).addEventListener('click', () => silence(!bell.silent));
for (const b of document.querySelectorAll('.loud')) b.addEventListener('click', () => silence(false));
addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.('input,textarea,select,[contenteditable]')) silence(!bell.silent); });
addEventListener('storage', e => { if (e.key === QUIET) silence(e.newValue === '1', false); });
// ── 종소리 ── 교시와 쉬는 시간이 끝날 때 울린다
function ring2(p) {
  const t = p.kind === 'class' ? `${p.name}가 끝났습니다. ${v.kind === 'end' ? '오늘 공부를 모두 마쳤습니다.' : v.name + '입니다.'}` : `${v.kind === 'class' ? v.name + (p.brk ? '를 이어서 합니다.' : '를 시작합니다.') : `${p.name}이 끝났습니다. ${v.name}입니다.`}`;
  toast(t, ...(st.bell.id === 'mine' && bell.file ? [btn('종 끄기', () => { bell.hush(); $('toast').hidden = true; })] : []));
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then(s => s.showNotification(tr('케똑스터디'), { body: tr(t), icon: 'icons/icon-192.png', tag: 'bell', silent: bell.silent })).catch(() => {});
}
// ── 낮잠 ── 자는 동안 공부 시간을 멈추고, 깨우면 이어 간다. 이 기기에만 기억한다
let nap = null, lock = null, napKey = '', hearing = ''; const NAP = 'study-clock-nap', NAPS = [10, 15, 20, 30, 45, 60, 90];
try { const x = JSON.parse(localStorage.getItem(NAP)); if (x && Number.isFinite(x.end) && Date.now() - x.end < 3600000) nap = { end: x.end, from: +x.from || x.end, paused: !!x.paused }; } catch {}
const keepNap = () => { try { nap ? localStorage.setItem(NAP, JSON.stringify(nap)) : localStorage.removeItem(NAP); } catch {} };
const awake = async () => { try { if (nap && !document.hidden && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch {} };   // 화면이 꺼지면 알람이 못 울릴 수 있다
const alarmOf = () => ({ id: ALARMS[st.alarm?.id] || st.alarm?.id === 'mineA' ? st.alarm.id : 'clock', vol: Number.isFinite(st.alarm?.vol) ? st.alarm.vol : .8, min: Number.isFinite(st.alarm?.min) ? st.alarm.min : 20 });
async function napFor(min) { min = Math.min(180, Math.max(1, Math.round(+min) || 20)); bell.hush(); hearing = ''; await bell.unlock(); nap = { end: Date.now() + min * 60000, from: nap?.from || Date.now(), paused: nap?.paused || false }; keepNap(); awake(); last = -1; tick(); }
function wake() { const was = nap; nap = null; keepNap(); bell.alarm(null); lock?.release().catch(() => {}); lock = null; $('sleep').hidden = true; last = -1; tick(); if (was?.paused && !v.on) press('play'); route(); }
function napTick() {
  if (!nap) return;
  if (v.kind === 'class' && v.on) { nap.paused = true; keepNap(); const t = nowAt().t, log = today().log; log.push({ t: Math.min(t, Math.max(t - Math.floor((Date.now() - nap.from) / 1000), v.list[v.i]?.a ?? v.exAt, log.at(-1)?.t || 0)), k: 'pause' });   // 화면이 멈춰 있었더라도 잠든 때부터, 또는 교시가 시작된 때부터 멈춘 것으로 센다
     save(); v = at(today().log, nowAt().t, planOf(today())); }
  const left = (nap.end - Date.now()) / 1000, A = alarmOf(), up = left <= 0, first = $('sleep').hidden; bell.alarm(left, A.id, A.vol); $('sleep').hidden = false; $('clock').inert = true;
  if (up && !nap.rang) { nap.rang = true; if (document.hidden && 'Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then(s => s.showNotification(tr('케똑스터디'), { body: tr('일어날 시간입니다!'), icon: 'icons/icon-192.png', tag: 'nap', silent: bell.silent })).catch(() => {}); }
  $('sleep').classList.toggle('morning', up); $('sleepT').textContent = up ? '일어날 시간입니다!' : '쿨쿨 자는 중입니다'; const s = Math.max(0, Math.ceil(left)), e = new Date(nap.end); $('sleepLeft').textContent = `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}`; $('sleepAt').textContent = bell.silent ? '무음 모드라 소리 없이 화면으로만 알려 드립니다' : bell.ready ? `${p2(e.getHours())}:${p2(e.getMinutes())}에 깨워 드립니다` : '알람이 울리도록 화면을 한 번 눌러 주세요';
  const pk = up + JSON.stringify(petView()); if ($('sleepPet').dataset.k !== pk) { $('sleepPet').dataset.k = pk; $('sleepPet').innerHTML = st.pet?.breed ? petPx({ ...petView(), pose: up ? 'happy' : 'sleep' }) : ''; } if (first) $('sleepUp').focus({ preventScroll: true });
}
function napPage() {
  const A = alarmOf(); if ($('nap').hidden) return; if (document.activeElement !== $('napMin')) $('napMin').value = A.min; $('napGo').textContent = `${A.min}분 자기`; if (document.activeElement !== $('napVol')) $('napVol').value = Math.round(A.vol * 100); $('napDrop').hidden = !bell.alarmFile;
  const key = JSON.stringify([A.id, A.min, bell.alarmFile, hearing]); if (key === napKey) return; napKey = key; const foc = document.activeElement?.dataset?.a;
  $('napMins').replaceChildren(...NAPS.map(m => { const b = btn(`${m}분`, () => { st.alarm = { ...A, min: m }; $('napMin').value = m; save(); napPage(); }); b.dataset.a = 'm' + m; b.setAttribute('aria-pressed', m === A.min); return b; }));
  $('alarms').replaceChildren(...[...Object.keys(ALARMS), ...(bell.alarmFile ? ['mineA'] : [])].map(id => { const on = A.id === id, name = id === 'mineA' ? bell.alarmFile : ALARMS[id][0], h = btn(hearing === id ? '멈추기' : '들어 보기', () => hearAlarm(id)), p = btn(on ? '사용 중' : '고르기', () => { st.alarm = { ...A, id }; save(); napPage(); }, on ? 'main' : ''); h.dataset.a = 'h' + id; p.dataset.a = 'p' + id; p.setAttribute('aria-pressed', on); for (const x of [h, p]) x.setAttribute('aria-label', name + ' ' + x.textContent); return el('li', on ? 'on' : '', el('b', id === 'mineA' ? 'raw' : '', name), h, p); }));
  if (foc) $('nap').querySelector(`[data-a="${foc}"]`)?.focus({ preventScroll: true });
}
async function hearAlarm(id) { if (hearing === id) { bell.hush(); hearing = ''; return napPage(); } if (hushed()) return; hearing = id; napPage(); if (!await bell.preview(id, alarmOf().vol, () => { if (hearing === id) { hearing = ''; napPage(); } })) { hearing = ''; napPage(); toast('소리를 낼 수 없습니다. 기기의 소리 설정을 확인해 주세요.'); } }
$('napMin').addEventListener('input', () => { const m = Math.round(+$('napMin').value); if (m >= 1 && m <= 180) { st.alarm = { ...alarmOf(), min: m }; saveSoon(); napPage(); } });
$('napGo').addEventListener('click', () => napFor($('napMin').value)); $('sleepUp').addEventListener('click', wake);
$('sleepMore').addEventListener('click', () => { const more = nap && nap.end > Date.now() ? (nap.end - Date.now()) / 60000 : 0; bell.alarm(null); nap = { end: Date.now() + (more + 5) * 60000, from: nap?.from || Date.now(), paused: nap?.paused || false }; keepNap(); awake(); last = -1; tick(); });
$('napVol').addEventListener('input', () => { st.alarm = { ...alarmOf(), vol: $('napVol').value / 100 }; saveSoon(); }); $('napVol').addEventListener('change', () => { hearing = ''; hearAlarm(alarmOf().id); });
$('napFile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; run(async () => { const kept = await bell.save(f, 'mineA'); st.alarm = { ...alarmOf(), id: 'mineA' }; save(); napKey = ''; napPage(); hearing = ''; hearAlarm('mineA'); return kept ? '올린 소리를 알람으로 정했습니다.' : '알람으로 정했습니다. 저장 공간을 쓸 수 없어 페이지를 닫으면 사라집니다.'; }); });
$('napDrop').addEventListener('click', () => run(async () => { bell.hush(); await bell.drop('mineA'); if (st.alarm?.id === 'mineA') st.alarm = { ...alarmOf(), id: 'clock' }; save(); napKey = ''; napPage(); return '올린 소리를 지웠습니다.'; }));
document.addEventListener('visibilitychange', awake);
const unlock = () => bell.unlock().then(ok => { if (ok) { last = -1; tick(); } });
for (const k of ['pointerdown', 'keydown']) document.addEventListener(k, () => { if (!bell.ready) unlock(); }, true);
const bellName = id => id === 'none' ? '소리 없음' : id === 'mine' ? bell.file || '내 파일' : BELLS[id]?.[0] || '';
let bellKey = '', playing2 = '';
function bells() {
  quietView(); $('bellNow').textContent = bell.silent ? '무음 모드' : bellName(st.bell.id);
  $('mute').hidden = bell.ready || bell.silent || st.bell.id === 'none' || !st.pet;
  if ($('sound').hidden) return;
  const key = JSON.stringify([st.bell, bell.file, playing2]); if (key === bellKey) return; bellKey = key;
  const ids = [...Object.keys(BELLS), ...(bell.file || st.bell.id === 'mine' ? ['mine'] : []), 'none'], foc = document.activeElement?.dataset?.hear || '';
  $('bells').innerHTML = ids.map(id => `<li${st.bell.id === id ? ' class="on"' : ''}><b></b>${id === 'none' || (id === 'mine' && !bell.file) ? '' : `<button type="button" data-hear="${id}">${playing2 === id ? '멈추기' : '들어 보기'}</button>`}<button type="button" data-ring="${id}" class="${st.bell.id === id ? 'main' : ''}" aria-pressed="${st.bell.id === id}">${st.bell.id === id ? '사용 중' : '고르기'}</button></li>`).join('');
  ids.forEach((id, i) => { const b = $('bells').children[i]; b.firstChild.textContent = bellName(id); for (const x of b.querySelectorAll('button')) x.setAttribute('aria-label', bellName(id) + ' ' + x.textContent); });
  if (foc) $('bells').querySelector(`[data-hear="${foc}"]`)?.focus();
  $('bellMiss').hidden = !(st.bell.id === 'mine' && !bell.file); $('bellDrop').hidden = !bell.file;
  if (document.activeElement !== $('vol')) $('vol').value = Math.round(st.bell.vol * 100);
}
const hear = async id => {
  if (playing2 === id) { bell.hush(); playing2 = ''; bells(); return; }
  if (hushed()) return;
  playing2 = id; bells(); if (!await bell.preview(id, st.bell.vol, () => { if (playing2 === id) { playing2 = ''; bells(); } })) { playing2 = ''; bells(); toast('소리를 낼 수 없습니다. 기기의 소리 설정을 확인해 주세요.'); }
};
$('bells').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.hear) return hear(b.dataset.hear);
  st.bell = { ...st.bell, id: b.dataset.ring }; save(); last = -1; tick();
});
$('vol').addEventListener('input', () => { st.bell = { ...st.bell, vol: $('vol').value / 100 }; saveSoon(); });
$('vol').addEventListener('change', () => { if (st.bell.id !== 'none') { playing2 = ''; hear(st.bell.id); } });
$('bellFile').addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  run(async () => { const kept = await bell.save(f); st.bell = { ...st.bell, id: 'mine' }; save(); bellKey = ''; last = -1; tick(); hear('mine'); return kept ? '올린 소리를 종소리로 정했습니다.' : '종소리로 정했습니다. 저장 공간을 쓸 수 없어 페이지를 닫으면 사라집니다.'; });
});
$('bellDrop').addEventListener('click', () => run(async () => { bell.hush(); await bell.drop(); if (st.bell.id === 'mine') st.bell = { ...st.bell, id: 'school' }; save(); bellKey = ''; last = -1; tick(); return '올린 소리를 지웠습니다.'; }));
bell.load().then(ok => { if (ok) { bell.off(); bellKey = ''; last = -1; tick(); } });

// ── 벽시계와 달력 ──
const WEEK = '일월화수목금토', cg = scene.q('.wallclock canvas').getContext('2d');
let wallKey = '', todoKey = '';
function wall(n) {
  const h = Math.floor(n.t / 3600) % 24, m = Math.floor(n.t / 60) % 60, now = new Date(), key = [h, m, now.getDate(), st.sys].join();
  if (key !== wallKey) {
    wallKey = key;
    const px = (c, x, y, a = 1, b = 1) => { cg.fillStyle = c; cg.fillRect(x, y, a, b); }, disc = (r, c) => { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y + r * .6)); px(c, 11 - w, 11 + y, w * 2 + 1); } };
    cg.clearRect(0, 0, 23, 23); disc(11, '#5a3417'); disc(10, '#c98d55'); disc(8, '#5a3417'); disc(7, '#fffaf0');
    for (const [x, y] of [[11, 5], [11, 17], [5, 11], [17, 11]]) px('#8a5b36', x, y);
    const hand = (a, len, c) => { for (let i = 0; i <= len * 2; i++) px(c, Math.round(11 + Math.sin(a) * i / 2), Math.round(11 - Math.cos(a) * i / 2)); };
    hand((h % 12 + m / 60) / 12 * 6.2832, 3.5, '#2b2a33'); hand(m / 60 * 6.2832, 6, '#d9534f'); px('#2b2a33', 11, 11);
    scene.q('.wallclock').setAttribute('aria-label', `벽시계 ${h}시 ${m}분, 지금 시간표는 ${chosen().name}. 눌러서 시간표 바꾸기`);
    scene.q('.cm').textContent = now.getMonth() + 1 + '월'; scene.q('.cd').textContent = now.getDate(); scene.q('.cw').textContent = WEEK[now.getDay()] + '요일';
    $('todoDate').textContent = `${now.getMonth() + 1}월 ${now.getDate()}일 할 일`;
  }
  todos();
}
scene.q('.wallclock').addEventListener('click', () => { location.hash = 'timer'; });

// 할 일: 끝내지 못한 것은 다음 날로 넘어가고, 끝낸 것은 그날까지만 보인다
const todoList = () => Object.entries(st.todos).filter(([, x]) => !x.del && (!x.done || x.done === day)).sort((a, b) => a[1].c - b[1].c);
let flipped = false; try { flipped = localStorage.getItem('study-clock-todo') === '1'; } catch {}
function todos() {
  const L = todoList(), left = L.filter(([, x]) => !x.done).length, key = JSON.stringify([L, flipped, day]); if (key === todoKey) return; todoKey = key;
  scene.q('.ct').textContent = L.length ? (left ? `할 일 ${left}` : '다 했어요') : '할 일';
  scene.q('.cal').setAttribute('aria-label', `달력, 오늘 할 일 ${left}개 남음. 눌러서 할 일 보기`);
  document.body.classList.toggle('flipped', flipped); $('todo').hidden = !flipped;
  const foc = document.activeElement?.closest?.('#todos li')?.dataset.id;
  $('todos').replaceChildren(...(L.length ? L.map(([id, x]) => {
    const c = el('input'), li = el('li', x.done ? 'done' : '', el('label', '', c, el('span', 'raw', x.t))); li.dataset.id = id; c.type = 'checkbox'; c.checked = !!x.done;
    c.addEventListener('change', () => { st.todos[id] = { ...x, done: c.checked ? day : '', at: Date.now() }; save(); todos(); });
    const b = el('button', 'x', '지우기'); b.type = 'button'; b.setAttribute('aria-label', x.t + ' 지우기'); b.addEventListener('click', () => { st.todos[id] = { ...x, del: 1, at: Date.now() }; save(); todos(); }); li.append(b); return li;
  }) : [el('li', 'none', '오늘 할 일을 적어 보세요.')]));
  if (foc) $('todos').querySelector(`[data-id="${foc}"] input`)?.focus();
}
const flip = on => { flipped = on; try { localStorage.setItem('study-clock-todo', on ? '1' : ''); } catch {} todos(); (on ? $('todoDate') : scene.q('.cal')).focus({ preventScroll: true }); };
scene.q('.cal').addEventListener('click', () => flip(true));
$('todo').addEventListener('click', e => { if (!e.target.closest('input,label,.x,form')) flip(false); });
$('todoForm').addEventListener('submit', e => {
  e.preventDefault(); const t = $('todoText').value.trim().slice(0, 60); if (!t) return;
  if (todoList().length >= 50) return toast('할 일은 50개까지 적을 수 있습니다.');
  const c = Date.now(); st.todos[c.toString(36) + Math.random().toString(36).slice(2, 6)] = { t, c, at: c, done: '' }; $('todoText').value = ''; save(); todos(); $('todos').lastElementChild.scrollIntoView({ block: 'nearest' });
});

// ── 시간표 만들기 ── 바꿔도 지금까지 공부한 시간은 base에 옮겨 그대로 남는다
function useSystem(id, again) {
  tick(); const d = today(), { t } = nowAt(); if (id === st.sys && !again) return;
  const base = v.sum; st.sys = id; d.plan = { ...chosen(), from: t, base, anchor: null, saved: v.saved, extra: v.x }; d.log = []; d.ok = true;
  scene.busy = 0; was = null; save(); last = -1; tick(); systems();
  toast(`"${chosen().name}" 시간표로 바꿨습니다.${v.idle ? ' 방에서 지금 시작을 누르면 1교시가 시작됩니다.' : ''}`);
}
const alive = () => Object.keys(st.systems).filter(k => !st.systems[k].del).sort((a, b) => st.systems[a].c - st.systems[b].c);
function systems() {
  if ($('timer').hidden) return;
  $('systems').replaceChildren(...['base', ...alive()].map(id => {
    const s = id === 'base' ? BASE : cleanSystem({ ...st.systems[id], id }), on = chosen().id === id || (id === 'base' && chosen().def);
    const li = el('li', on ? 'on' : '', el('p', '', el('b', '', s.name), el('small', '', summary(s) + (s.longs?.length ? `, ${s.longs.map(l => `${l.after}교시 뒤 ${l.name} ${minutes(l.min)}`).join(', ')}` : '')))), use = btn(on ? '사용 중' : '쓰기', () => useSystem(id), on ? 'main' : ''); if (on) use.setAttribute('aria-pressed', 'true');
    const box = el('div', 'row', use);
    if (id !== 'base') box.append(btn('고치기', () => edit(id)), btn('지우기', async () => { if (!await confirmBox(`"${s.name}" 시간표를 지울까요?`, '지우기')) return; st.systems[id] = { del: 1, at: Date.now(), c: st.systems[id].c }; if (st.sys === id) useSystem('base'); else { save(); systems(); } }));
    li.append(box); return li;
  }));
}
let editing = '', fixed = false, longs = [];
const formSystem = () => cleanSystem({ id: editing, name: $('sName').value.trim(), study: $('sStudy').value, rest: $('sRest').value, n: $('sN').value, start: fixed ? $('sStart').value : null, longs });
function preview() {
  const s = formSystem(), L = build(s, 0), end = L.at(-1), tot = L.reduce((a, p) => a + p.b - p.a, 0) / 60;
  $('sStartBox').hidden = !fixed; $('sFixed').setAttribute('aria-pressed', fixed); $('sFlex').setAttribute('aria-pressed', !fixed);
  $('sSum').textContent = end ? `공부 ${minutes(tot)}, 처음부터 끝까지 ${minutes((end.b - L[0].a) / 60)}${fixed ? `, ${hm(end.b)}에 끝` : ''}${L.length < s.n ? `. 하루가 바뀌는 새벽 4시까지만 되어 ${L.length}교시로 줄었습니다` : ''}` : '';
  const whole = end ? end.b - L[0].a : 1;
  $('sBar').innerHTML = L.map(p => `<i style="flex:${(p.b - p.a) / whole}"></i>${p.rests.length ? `<u style="flex:${(p.rests.at(-1).end - p.b) / whole}"></u>` : ''}`).join('');
  $('sList').replaceChildren(...L.map(p => el('li', '', el('b', '', p.i + 1 + '교시'), fixed ? `${hm(p.a)} ~ ${hm(p.b)}` : minutes((p.b - p.a) / 60), el('small', '', p.rests.map(x => `${x.name} ${minutes((x.end - p.b) / 60)}`).join('')))));
}
function longRows() {
  $('sLongs').replaceChildren(...longs.map((l, i) => {
    const f = (type, k, label, attrs) => { const x = el('input'); x.type = type; x.value = l[k]; x.setAttribute('aria-label', label); Object.assign(x, attrs); x.addEventListener('input', () => { l[k] = x.value; preview(); }); return x; };
    return el('div', 'long', f('number', 'after', '몇 교시 뒤', { min: 1, max: 24 }), '교시 뒤', f('text', 'name', '이름', { maxLength: 10 }), f('number', 'min', '몇 분', { min: 1, max: 240 }), '분', btn('빼기', () => { longs.splice(i, 1); longRows(); preview(); }));
  }));
  $('sLongAdd').hidden = longs.length >= 6;
}
function edit(id, s = id ? cleanSystem(st.systems[id]) : { name: '', study: 50, rest: 10, n: 6, start: null, longs: [] }) {
  editing = id; fixed = !!s.start; longs = s.longs.map(l => ({ ...l }));
  $('sysTitle').textContent = id ? '시간표 고치기' : '새 시간표 만들기'; $('sName').value = s.name; $('sStudy').value = s.study; $('sRest').value = s.rest; $('sN').value = s.n; $('sStart').value = s.start || '09:00';
  $('sysForm').hidden = false; longRows(); preview(); $('sysForm').scrollIntoView({ block: 'start' }); $('sName').focus({ preventScroll: true });
}
$('sysNew').addEventListener('click', () => { if (alive().length >= 20) return toast('시간표는 20개까지 만들 수 있습니다.'); edit(''); });
$('sFast').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const [a, r, n, name] = b.dataset.f.split(','); $('sStudy').value = a; $('sRest').value = r; $('sN').value = n; if (!$('sName').value.trim() || $('sFast').dataset.last === $('sName').value) { $('sName').value = name; $('sFast').dataset.last = name; } preview(); });
for (const id of ['sStudy', 'sRest', 'sN', 'sStart']) $(id).addEventListener('input', preview);
$('sFixed').addEventListener('click', () => { fixed = true; preview(); }); $('sFlex').addEventListener('click', () => { fixed = false; preview(); });
$('sLongAdd').addEventListener('click', () => { longs.push({ after: Math.max(1, Math.round($('sN').value / 2)), min: 60, name: longs.length ? '저녁시간' : '점심시간' }); longRows(); preview(); });
$('sCancel').addEventListener('click', () => { $('sysForm').hidden = true; $('sysNew').focus(); });
$('sysForm').addEventListener('submit', e => {
  e.preventDefault(); const s = formSystem(), c = Date.now(), id = editing || c.toString(36), now = e.submitter?.id !== 'sKeep';
  if (!$('sName').value.trim()) { $('sName').focus(); return toast('시간표 이름을 적어 주세요.'); }
  const { id: _, ...body } = s; st.systems[id] = { ...body, c: st.systems[id]?.c || c, at: c }; $('sysForm').hidden = true;
  if (now || st.sys === id) useSystem(id, true); else { save(); systems(); toast('시간표를 저장했습니다.'); }
});

// ── 출석 ──
const usable = () => C.ready && (C.uid || C.solo ? synced : !C.enabled);
let attendT;
function checkIn() {
  if (!usable() || !st.pet || st.attend[day]) return;
  st.attend[day] = 1; save(); clearTimeout(attendT); attendT = setTimeout(() => showAttend(true), 1800);
}
function showAttend(fresh) {
  if (document.querySelector('dialog[open]') || !$('tour').hidden || nap || document.documentElement.classList.contains('hi')) { if (fresh) attendT = setTimeout(() => showAttend(true), 3000); return; }
  const a = attendance(st.attend, day), n = a.streak, cyc = Math.floor(Math.max(0, n - 1) / EVERY), left = EVERY - n % EVERY, next = Math.floor(n / EVERY) + 1, bonus = a.gain - DAILY;
  $('attendT').textContent = n > 1 ? `${n}일 연속 출석` : '오늘 출석';
  $('attendGain').textContent = a.gain ? (fresh ? '' : '오늘 받은 코인 ') + `+${a.gain}코인` : '펫을 데려오면 출석이 시작됩니다';
  $('attendWhy').textContent = bonus > 0 ? `출석 ${DAILY}코인에 ${n}일 연속 보너스 ${bonus}코인을 더했습니다.` : '';
  $('stamps').innerHTML = Array.from({ length: EVERY }, (_, i) => { const d = cyc * EVERY + i + 1; return `<li class="${d <= n ? 'got' : ''}${d === n && fresh ? ' new' : ''}"><i></i><span>${d}일</span><small>+${DAILY + (d % EVERY ? 0 : d / EVERY * BONUS)}</small></li>`; }).join('');
  $('attendNext').textContent = `${left}일 더 이어서 출석하면 보너스 ${next * BONUS}코인을 받습니다. 하루를 빠뜨리면 1일째부터 다시 셉니다.`;
  $('sell').hidden = fresh || !st.pet; $('sellDone').textContent = ''; sellView(true);
  $('attend').showModal(); $('attend').scrollTop = 0;
}
// ── 모은 쉬는 시간 팔기 ──
function sellView(reset) {
  const sold = st.sold[day] || 0, have = Math.floor(v.saved / 60), max = sellable(v, sold), r = $('sellMin'); r.max = Math.max(1, max); if (reset || +r.value > max) r.value = Math.max(1, max);
  const m = Math.min(max, +r.value); $('sellHave').textContent = have ? `모은 시간 ${minutes(have)}` : '모은 쉬는 시간이 없습니다.';
  $('sellRow').hidden = !max; $('sellGo').textContent = `${m}분 팔고 ${m * SELL}코인 받기`; r.setAttribute('aria-valuetext', `${m}분`);
  $('sellWhy').textContent = !have ? '쉬는 시간에 "지금 시작"을 누르면 남은 시간이 모입니다.' : max < have ? '하루에 공부한 시간만큼만 팔 수 있습니다.' : '판 시간은 되돌릴 수 없습니다.';
}
$('sellMin').addEventListener('input', () => sellView());
$('sellGo').addEventListener('click', () => {
  const d0 = day, want = +$('sellMin').value; tick(); const m = Math.min(want, sellable(v, st.sold[day] || 0)); if (d0 !== day || m < 1) return sellView(true);
  today().log.push({ t: nowAt().t, k: 'sell', m }); st.sold[day] = (st.sold[day] || 0) + m; save(); last = -1; tick(); sellView(true); $('sellDone').textContent = `${m}분을 팔아 ${m * SELL}코인을 받았습니다.`;
});
$('purse').addEventListener('click', () => showAttend(false));

// ── 펫 데려오기 ──
const adoptable = () => !st.pet?.breed && usable();   // 품종이 생기기 전에 데려온 펫은 품종만 다시 고른다
let kind = 'dog', breed = 'frenchie', coat = 0, adoptKey = '';
function showAdopt() {
  const on = adoptable() && !VIEWS.includes(location.hash.slice(1));
  $('adopt').hidden = !on; if (on) $('clock').inert = true; else if (['shop', ...PAGES].every(k => $(k).hidden) && $('tour').hidden && !nap) $('clock').inert = false;
  if (!on) return;
  if (st.pet && kind !== st.pet.kind) { kind = st.pet.kind; breed = breedsOf(kind)[0]; coat = 0; }
  const key = [kind, breed, coat, st.pet?.name].join(); if (adoptKey === key) return; adoptKey = key;
  const old = st.pet;
  $('adopth').textContent = old ? `${old.name}의 품종을 골라 주세요` : '누구를 데려올까요?';
  $('adoptLead').textContent = old ? '이름, 성장, 산 물건은 그대로 이어집니다. 한 번 고르면 바꿀 수 없습니다.' : '한 마리만 데려올 수 있고, 나중에 바꿀 수 없습니다.';
  $('kinds').hidden = !!old; $('nameBox').hidden = !!old; $('petName').required = !old; $('adoptGo2').hidden = !old;
  for (const b of $('kinds').children) b.setAttribute('aria-pressed', b.dataset.k === kind);
  $('breeds').innerHTML = breedsOf(kind).map(b => `<button type="button" data-b="${b}" aria-pressed="${b === breed}">${petPx({ kind, breed: b, coat: b === breed ? coat : 0, eye: '', stage: 1, pose: 'happy', wear: [] })}<b>${BREEDS[b].name}</b></button>`).join('');
  $('coats').innerHTML = BREEDS[breed].coats.map((c, i) => `<button type="button" data-c="${i}" aria-pressed="${i === coat}"><i style="background:linear-gradient(120deg,${c.m} 50%,${c.calico || c.d} 50% 75%,${c.l} 75%)"></i>${c.name}</button>`).join('');
}
const refocus = q => $('adopt').querySelector(q)?.focus();
$('kinds').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.k !== kind) { kind = b.dataset.k; breed = breedsOf(kind)[0]; coat = 0; showAdopt(); } });
$('breeds').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { if (breed !== b.dataset.b) { breed = b.dataset.b; coat = 0; } showAdopt(); refocus(`[data-b="${breed}"]`); } });
$('coats').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { coat = +b.dataset.c; showAdopt(); refocus(`[data-c="${coat}"]`); } });
$('adoptForm').addEventListener('submit', e => {
  e.preventDefault(); if (!adoptable()) return;
  const old = st.pet, name = old ? old.name : $('petName').value.trim().slice(0, 8); if (!name) { $('petName').focus(); return; }
  const eye = randomEye(breed, coat);   // 눈 색은 그 털색에서 나올 수 있는 색 가운데 하나
  st.pet = { ...(old || { name, born: Date.now() }), kind, breed, coat, eye }; if (!old) st.intro = 'todo'; save(); last = -1; scene.key = ''; tick(); furnish();
  scene.act({ act: 'sit', x: 50, y: .48, then: () => scene.heart(4) }, 5000);
  if (old) toast(`${name}의 눈은 ${eyeName(eye)}입니다.`);
});

// ── 돌보기 ── 쉬는 시간마다 새로 센다
function care() {
  const k = v.kind === 'class' || v.idle ? '' : v.kind === 'end' ? 'end' : 'r' + v.next, d = today(), { t } = nowAt();
  // 쉬는 시간이 잦은 시간표에서도 점수가 지나치게 쌓이지 않도록 40분은 지나야 새로 센다
  if (k && d.care?.k !== k) { if (d.care && t - (d.care.t ?? -9e9) < 2400) d.care.k = k; else d.care = { k, t, pat: 0, toys: [], snack: 0 }; }
  return k ? d.care : v.idle ? (d.care ||= { k: 'idle', t, pat: 0, toys: [], snack: 0 }) : null;
}
const 이 = n => { const c = n.charCodeAt(n.length - 1) - 0xac00; return n + (c >= 0 && c < 11172 && c % 28 ? '이가' : '가'); };
function love(n) {
  const was = stage(); st.love[day] = (st.love[day] || 0) + n; grown(was);
  saveSoon(); last = -1;
}
function grown(was) {
  if (stage() > was) { scene.heart(8, '★'); toast(`${이(st.pet.name)} ${STAGES[stage()].name}로 자랐습니다!`.replace('청소년로', '청소년으로').replace('어른로', '어른으로')); return true; }
}
let patToast = '';
function pat() {
  if (!st.pet) return;
  const c = care();
  if (!c) { if (patToast !== 'c' + v.i) { patToast = 'c' + v.i; toast(`지금은 공부 시간입니다. 쉬는 시간에 ${st.pet.name}와 놀아 주세요.`.replace(/(.)와 놀아/, (_, x) => x + ((x.charCodeAt(0) - 0xac00) % 28 > 0 ? '이와' : '와') + ' 놀아')); } return; }
  scene.hold('happy', 1600); scene.heart();
  if (c.pat < CARE.pat) { c.pat++; love(1); if (c.pat === CARE.pat) toast(`${이(st.pet.name)} 쓰다듬어 준 손길에 아주 만족했습니다.`); }
}
let strokeX = null, strokeD = 0;
scene.el.addEventListener('pointermove', e => {
  if (strokeX) strokeD += Math.hypot(e.clientX - strokeX[0], e.clientY - strokeX[1]);
  strokeX = [e.clientX, e.clientY];
  if (strokeD > 55) { strokeD = 0; if (v.kind !== 'class') pat(); }
});
scene.el.addEventListener('pointerleave', () => { strokeX = null; });
scene.el.addEventListener('click', pat);
scene.el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pat(); } });
const left = id => (st.bought[id] || 0) - (st.used[id] || 0);
function give(id) {
  const c = care(), g = GOODS[id];
  if (!st.pet || left(id) < 1) return;
  if (!c) return toast('간식은 쉬는 시간에 줄 수 있습니다.');
  if (c.snack >= CARE.snacks) return toast(`이번 쉬는 시간에는 간식을 ${CARE.snacks}번 다 먹었습니다. 다음 쉬는 시간에 주세요.`);
  c.snack++; st.used[id] = (st.used[id] || 0) + 1;
  location.hash = 'clock';
  scene.act({ act: 'eat', x: 50, y: .48, then: () => { scene.prop(itemPx(id), 4200); scene.heart(4); } }, 4400);
  love(g.love); save(); tick();
}
function toy(id) {
  const c = care(), g = GOODS[id];
  if (!st.pet) return;
  if (!c) return toast('장난감은 쉬는 시간에 갖고 놀 수 있습니다.');
  const p = st.owned[id], h = homeOf(st).toys.find(t => t.id === id);
  scene.act({ act: 'play', x: h.x, y: h.y, toy: id, then: () => scene.heart(5) }, 7600);
  if (p && !c.toys.includes(id)) { c.toys.push(id); love(CARE.toy); } else toast(`${g.name}은 이번 쉬는 시간에 이미 갖고 놀았습니다. 교류 점수는 다음 쉬는 시간에 다시 쌓입니다.`.replace(/([가-힣])은 이번/, (_, x) => x + ((x.charCodeAt(0) - 0xac00) % 28 ? '은' : '는') + ' 이번'));
}
let trayKey = '';
function tray() {
  const c = care(), ids = c && st.pet ? goodsFor(st.pet.kind, 'snack').filter(id => left(id) > 0) : [], full = c?.snack >= CARE.snacks;
  const hint = !c || !st.pet || c.pat || c.toys.length || c.snack ? '' : homeOf(st).toys.length ? `${st.pet.name}를 쓰다듬거나 장난감을 눌러 놀아 주세요.` : `${st.pet.name}를 커서로 쓰다듬어 주세요.`;
  const key = JSON.stringify([ids.map(id => [id, left(id)]), full, hint]); if (key === trayKey) return; trayKey = key;
  $('hint').textContent = hint.replace(/(.)를 /, (_, x) => x + ((x.charCodeAt(0) - 0xac00) % 28 > 0 ? '이를' : '를') + ' '); $('hint').hidden = !hint;
  $('tray').innerHTML = ids.map(id => `<button type="button" data-id="${id}"${full ? ' disabled' : ''} aria-label="${GOODS[id].name} 주기, ${left(id)}개 남음" title="${GOODS[id].name} 주기">${itemPx(id)}<b>${left(id)}</b></button>`).join('');
}
$('tray').addEventListener('click', e => { const b = e.target.closest('button'); if (b) give(b.dataset.id); });
let barKey = '';
function petBar() {
  const p = st.pet; $('petBtn').hidden = !p; if (!p) return;
  const pts = points(), s = stage(), S = STAGES[s], N = STAGES[s + 1], key = JSON.stringify([p, pts, day, today().care]); if (key === barKey) return; barKey = key;
  const pc = N ? (pts - S.need) / (N.need - S.need) * 100 : 100, c = today().care;
  $('petBtnName').textContent = p.name; $('petBtnStage').textContent = S.name;
  for (const e of all('.bar i')) e.style.width = pc + '%';
  const L = cleanLook(p), Bd = BREEDS[L.breed];
  $('petStage').textContent = `${Bd.name} · ${S.name}`; $('petLook').textContent = `털색 ${Bd.coats[L.coat].name}, 눈 색 ${eyeName(L.eye)}`;
  $('petNext').textContent = N ? `교류 점수 ${pts}점. ${N.need - pts}점을 더 쌓으면 ${N.name}${N.name === '꼬마' ? '로' : '으로'} 자랍니다.` : `교류 점수 ${pts}점. 다 자랐습니다.`;
  $('petDays').textContent = `함께한 지 ${Math.floor((Date.now() - p.born) / 86400000) + 1}일째. 함께 놀며 ${total(st.love)}점, 가게에서 ${Math.floor(spent() / CARE.gift)}점`;
  if (document.activeElement !== $('petRename')) $('petRename').value = p.name;
}
$('renameForm').addEventListener('submit', e => { e.preventDefault(); const n = $('petRename').value.trim().slice(0, 8); if (n) { st.pet.name = n; save(); last = -1; pop(); tick(); toast('이름을 바꿨습니다.'); } });

// ── 물건 누르기와 옮기기 ──
const PAGES = ['me', 'room', 'sound', 'timer', 'rank', 'visit', 'theme', 'planet', 'nap'], VIEWS = ['food', 'bed', 'closet', ...PAGES];
let drag = null, moved = false;
const OPEN = { food: 'food', bed: 'bed', wardrobe: 'closet' };
const where = id => st.owned[id] || (st.home[id] ||= {});
const settle = (id, p) => { Object.assign(where(id), p); furnish(); save(); last = -1; };
$('home').addEventListener('pointerdown', e => {
  const t = e.target.closest('.thing'); if (!t) return;
  const b = $('home').getBoundingClientRect(); moved = false;
  drag = { t, b, x: e.clientX, y: e.clientY, ox: e.clientX - b.left - parseFloat(t.style.left) / 100 * b.width, oy: e.clientY - b.top - parseFloat(t.style.top) / 100 * b.height, p: null };
  t.setPointerCapture(e.pointerId);
});
$('home').addEventListener('pointermove', e => {
  if (!drag) return;
  if (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
  moved = true; drag.t.classList.add('held');
  drag.p = { x: Math.round(Math.min(96, Math.max(4, (e.clientX - drag.b.left - drag.ox) / drag.b.width * 100)) * 10) / 10, y: Math.round(yFrom(e.clientY - drag.b.top - drag.oy, drag.b.height) * 100) / 100 };
  put(drag.t, drag.p);
});
for (const k of ['pointerup', 'pointercancel']) $('home').addEventListener(k, () => { const d = drag; drag = null; if (!d) return; d.t.classList.remove('held'); if (d.p) settle(d.t.dataset.id, d.p); });
$('home').addEventListener('click', e => {
  const t = e.target.closest('.thing'); if (!t) return;
  if (moved) { moved = false; return; }
  const id = t.dataset.id, door = OPEN[id] || (GOODS[id]?.type === 'home' ? 'bed' : '');
  if (door) { if (st.pet) location.hash = door; else toast(C.enabled && !C.uid ? '계정을 만들고 펫을 데려오면 가게를 쓸 수 있습니다.' : '펫을 먼저 데려와 주세요.'); }
  else if (id === 'water') { const h = homeOf(st).water; if (care() && st.pet) scene.act({ act: 'eat', x: h.x, y: h.y, bowl: true }, 4000); }
  else toy(id);
});
$('home').addEventListener('keydown', e => {
  const t = e.target.closest('.thing'), d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -.06], ArrowDown: [0, .06] }[e.key]; if (!t || !d) return;
  e.preventDefault(); const h = homeOf(st), id = t.dataset.id, p = [...h.beds, ...h.toys].find(x => x.id === id) || h[id];
  settle(id, { x: Math.min(96, Math.max(4, p.x + d[0])), y: Math.min(1, Math.max(0, +(p.y + d[1]).toFixed(2))) });
  $('home').querySelector(`[data-id="${id}"]`)?.focus();
});

// ── 가게 ── 밥그릇은 간식, 방석은 집과 장난감, 옷장은 옷과 장신구
const SHOPS = {
  food: ['간식 가게', () => '기본 사료는 쉬는 시간마다 그릇에 채워져 알아서 먹습니다. 간식은 쉬는 시간에 세 번까지 줄 수 있습니다.', [['', 'snack']]],
  bed: ['집과 장난감 가게', () => `${KIND[st.pet.kind]} 전용입니다. 방석과 집, 장난감 모두 여러 개 놓을 수 있습니다. 방석과 집을 여러 개 놓으면 그때그때 마음에 드는 곳에서 잡니다.`, [['방석과 집', 'home'], ['장난감', 'toy']]],
  closet: ['옷장', () => `${KIND[st.pet.kind]} 전용 옷과 장신구입니다. 머리, 눈, 목, 몸에 하나씩 입힐 수 있습니다.`, [['', 'wear']]],
};
function shop() {
  const w = location.hash.slice(1), S = SHOPS[w]; if (!S || !st.pet) return;
  const c = coins(), k = st.pet.kind, key = JSON.stringify([w, c, st.owned, st.bought, st.used, st.pet, st.home.bed?.on, stage(), v.kind === 'class', today().care?.snack]); if (key === shopKey) return; shopKey = key;
  const focus = document.activeElement?.dataset?.buy;
  $('shoph').textContent = S[0]; $('shopLead').textContent = S[1]();
  const pic = id => { const g = GOODS[id]; return g.type === 'wear' ? petPx({ ...cleanLook(st.pet), stage: Math.max(1, stage()), pose: g.slot === 'body' ? 'walk' : 'sit', wear: [id] }) : itemPx(id); };
  const buy = (id, cls = 'main') => `<button type="button" class="${c >= GOODS[id].price ? cls : ''}" data-buy="${id}"${c < GOODS[id].price ? ' disabled' : ''} aria-label="${GOODS[id].name} ${GOODS[id].price}코인에 사기">${COIN}${GOODS[id].price}</button>`;
  const card = id => {
    const g = GOODS[id], o = st.owned[id], n = left(id);
    const b = g.type === 'snack' ? `<div class="row">${buy(id, n ? '' : 'main')}<button type="button" data-give="${id}"${n && v.kind !== 'class' ? '' : ' disabled'} class="${n && v.kind !== 'class' ? 'main' : ''}">주기</button></div>`
      : !o ? buy(id) : `<button type="button" data-use="${id}">${g.type === 'wear' ? (o.on ? '벗기' : '입히기') : g.type === 'home' ? (o.on ? '넣어 두기' : '놓기') : o.on ? '넣어 두기' : '꺼내기'}</button>`;
    return `<li><figure class="${g.type}">${pic(id)}${g.type === 'snack' && n ? `<b>${n}개</b>` : ''}</figure><h3>${g.name}</h3>${b}</li>`;
  };
  // 처음부터 있던 방석: 다른 집이 나와 있을 때만 넣어 둘 수 있다
  const base = () => { const B = homeOf(st).beds, on = B.some(b => b.id === 'bed'); return `<li><figure class="home">${itemPx('bed')}</figure><h3>${FURN.bed.name}</h3><button type="button" data-use="bed"${on && B.length === 1 ? ' disabled' : ''}>${!on ? '놓기' : B.length === 1 ? '놓여 있음' : '넣어 두기'}</button></li>`; };
  $('fitting').hidden = w !== 'closet'; if (w === 'closet') $('fitting').innerHTML = petPx({ ...petView(), pose: 'happy' });
  $('goods').innerHTML = S[2].map(([t, type]) => `${t ? `<h2>${t}</h2>` : ''}<ul>${type === 'home' ? base() : ''}${goodsFor(k, type).map(card).join('')}</ul>`).join('');
  if (focus) $('goods').querySelector(`[data-buy="${focus}"],[data-use="${focus}"]`)?.focus();
}
const SPOTS = [[62, .5], [22, .52], [72, .66], [32, .68]];
// 방석과 집을 놓는다. 이미 놓인 것과 겹치면 빈자리를 찾는다
const BEDS = [[85, .3], [62, .2], [68, .55], [90, .62], [30, .55], [11, .5], [49, .5]];
function place(id) {
  for (const b of homeOf(st).beds) Object.assign(where(b.id), { x: b.x, y: b.y, on: true });   // 지금 놓인 것은 그 자리에 굳힌다
  const B = homeOf(st).beds.filter(b => b.id !== id), o = where(id), far = (x, y) => B.every(b => Math.abs(b.x - x) > 15 || Math.abs(b.y - y) > .32);
  if (o.x == null || !far(o.x, o.y)) { const [x, y] = BEDS.find(p => far(...p)) || [50, .7]; Object.assign(o, { x, y }); }
  o.on = true;
}
$('goods').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.give) return give(b.dataset.give);
  const id = b.dataset.buy || b.dataset.use, g = GOODS[id] || { type: 'home' }, o = id === 'bed' ? where('bed') : st.owned[id];
  const alone = () => { for (const k in st.owned) if (k !== id && k[0] === id[0] && GOODS[k]?.type === g.type && GOODS[k].slot === g.slot) st.owned[k].on = false; };
  if (b.dataset.use) { if (!o) return; if (g.type === 'home') { if (homeOf(st).beds.some(x => x.id === id)) o.on = false; else place(id); } else { o.on = !o.on; if (o.on && g.type === 'wear') alone(); } }
  else {
    if (coins() < g.price) return;
    const was = stage();
    if (g.type === 'snack') st.bought[id] = (st.bought[id] || 0) + 1;
    else if (g.type === 'home') { st.owned[id] = { on: false }; place(id); }
    else { const n = Object.keys(st.owned).filter(k => GOODS[k]?.type === 'toy').length; st.owned[id] = { on: true, ...(g.type === 'toy' ? { x: SPOTS[n % 4][0], y: SPOTS[n % 4][1] } : {}) }; if (g.type === 'wear') alone(); }
    toast(g.type === 'snack' ? `${g.name}을 샀습니다. 쉬는 시간에 주세요.`.replace(/([가-힣])을 샀/, (_, x) => x + ((x.charCodeAt(0) - 0xac00) % 28 ? '을' : '를') + ' 샀') : g.type === 'wear' ? '바로 입혔습니다.' : '방에 놓았습니다. 끌어서 옮길 수 있습니다.');
    grown(was);
  }
  save(); furnish(); last = -1; tick();
});

// ── 색과 모드 ──
$('hues').innerHTML = Object.entries(HUES).map(([k, [name, h, c]]) => `<button type="button" data-h="${k}"><b style="background:oklch(.8 ${.1 * c} ${h})"></b>${name}</button>`).join('');
const pops = { lookBtn: 'look', wxBtn: 'wx', petBtn: 'petPop' };
const pop = (b, on) => { for (const k in pops) { const o = k === b && on; $(pops[k]).hidden = !o; $(k).setAttribute('aria-expanded', o); } };
for (const k in pops) $(k).addEventListener('click', () => pop(k, $(pops[k]).hidden));
$('look').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.m) { st.look.mode = b.dataset.m; save(); paint(); }
});
$('hues').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.look.hue = b.dataset.h; save(); paint(); } });

$('lang').replaceChildren(...Object.entries(LANGS).map(([id, name]) => { const o = el('option', 'raw', name); o.value = id; o.selected = id === lang; return o; }));
if (lang === 'en') $('lang').previousElementSibling.lastElementChild.remove();
$('lang').addEventListener('change', () => setLang($('lang').value));

// ── 테마 고르기와 만들기 ──
const popNow = () => isHex(st.look.pop) ? st.look.pop : POP0, myThemes = () => Object.keys(st.themes).filter(k => !st.themes[k].del).sort((a, b) => st.themes[a].c - st.themes[b].c);
function mini({ pop, hue }) {   // 그 테마를 입힌 작은 방
  const dark = st.look.mode === 'dark', u = themeColors(pop, dark), w = palette({ hue, mode: st.look.mode }, { kind: 'class', i: 0 }), m = el('span', 'mini'), put = (cls, css, t = '') => { const e = el('i', cls, t); e.style.cssText = css; m.append(e); return e; };
  put('w', `background:linear-gradient(${w.base} 45%,${w.fill} 0)`); put('f', `background:${w.floor}`); put('g', `background:${u.base};border-color:${u.ink}`); put('k k1', `background:${u.pop}`); put('k k2', `background:${u.fill}`);
  put('q', `background:${u.pop};color:${u.on}`, '공부'); if (st.pet?.breed) put('p', '').innerHTML = petPx({ ...petView(), stage: 1, pose: 'sit' }, true);
  return m;
}
let themeKey = '', making = '';
function themes() {
  if ($('theme').hidden) return;
  const key = JSON.stringify([st.look, st.themes, st.pet, st.planets]); if (key === themeKey) return; themeKey = key;
  const foc = document.activeElement?.dataset?.t, card = (x, id) => {
    const b = el('button', 'pick', mini(x), el('b', '', x.name)); b.type = 'button'; b.dataset.t = id; b.setAttribute('aria-pressed', x.pop === popNow() && x.hue === st.look.hue); b.addEventListener('click', () => wearTheme(x)); return b;
  };
  $('worlds').replaceChildren(...['', ...Object.keys(WORLDS)].map(id => {
    const pic = id ? el('span', 'mini', el('canvas')) : mini({ pop: popNow(), hue: st.look.hue }), b = el('button', 'pick', pic, el('b', '', id ? WORLDS[id].name : '펫 방')); if (id) b.append(el('small', '', WORLDS[id].say));
    b.type = 'button'; b.dataset.t = 'w' + id; b.setAttribute('aria-pressed', cleanWorld(st.look.world) === id); b.addEventListener('click', () => { goWorld(id); if (id) toast(`${WORLDS[id].name} 테마로 바꿨습니다.`); }); return el('li', '', b);
  }));
  for (const [i, id] of Object.keys(WORLDS).entries()) { const w = new World($('worlds').querySelectorAll('canvas')[i]); w.px = 1.5; w.still = true; w.t = 3; w.set(id, { kind: 'class', i: 2, level: .8, on: true }, { planets: cleanPlanets(st.planets) }); }
  $('themes').replaceChildren(...THEMES.map((x, i) => el('li', '', card(x, 'p' + i))));
  $('myThemes').replaceChildren(...myThemes().map(id => {
    const x = cleanTheme(st.themes[id]), named = (b, t) => { b.setAttribute('aria-label', `${x.name} ${t}`); return b; };
    return el('li', '', card(x, id), el('div', 'row', named(btn('고치기', () => makeTheme(id)), '고치기'), named(btn('지우기', async () => { if (!await confirmBox(`"${x.name}" 테마를 지울까요?`, '지우기')) return; st.themes[id] = { del: 1, c: st.themes[id].c, at: Date.now() }; save(); themes(); }), '지우기')));
  }));
  if (foc) $('theme').querySelector(`[data-t="${foc}"]`)?.focus({ preventScroll: true });
}
function wearTheme({ pop, hue }) { st.look = { ...st.look, pop, hue }; save(); paint(); themes(); }
const WALL = { sky: '#a9d6f5', green: '#a8dcb8', purple: '#cdbdf2', gray: '#c9ced6' };   // 색 고르는 칸에 보일 값
const see = () => $('themeSee').replaceChildren(mini({ pop: $('tPop').value, hue: $('tHue').value }));
function makeTheme(id) {
  making = id; const x = id ? cleanTheme(st.themes[id]) : { name: '', pop: popNow(), hue: st.look.hue };
  $('themeTitle').textContent = id ? '테마 고치기' : '새 테마 만들기'; $('tName').value = x.name; $('tPop').value = x.pop; $('tHue').value = WALL[x.hue] || x.hue;
  $('themeForm').hidden = false; see(); $('themeForm').scrollIntoView({ block: 'start' }); $('tName').focus({ preventScroll: true });
}
$('themeNew').addEventListener('click', () => { if (myThemes().length >= MINE) return toast(`테마는 ${MINE}개까지 만들 수 있습니다.`); makeTheme(''); });
for (const k of ['tPop', 'tHue']) $(k).addEventListener('input', see);
$('mix').addEventListener('click', () => {
  const hex = (h, s, l) => '#' + [0, 8, 4].map(n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join(''), h = Math.random() * 360;
  $('tPop').value = hex(h, .55 + Math.random() * .35, .68 + Math.random() * .12); $('tHue').value = hex((h + [0, 30, 150, 180, 210][Math.floor(Math.random() * 5)]) % 360, .6, .82); see();
});
$('tCancel').addEventListener('click', () => { $('themeForm').hidden = true; $('themeNew').focus(); });
$('themeForm').addEventListener('submit', e => {
  e.preventDefault(); const c = Date.now(), id = making || c.toString(36), x = cleanTheme({ name: $('tName').value.trim(), pop: $('tPop').value, hue: $('tHue').value });
  st.themes[id] = { ...x, c: st.themes[id]?.c || c, at: c }; $('themeForm').hidden = true; wearTheme(x); toast(`"${x.name}" 테마를 입혔습니다.`); $('theme').querySelector(`[data-t="${id}"]`)?.focus();
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('.pop,#lookBtn,#wxBtn,#petBtn')) pop(); });

// ── 날씨 ──
let wx = null, wxFor = '';
async function loadWeather(force) {
  const r = st.region, key = r ? r.lat + ',' + r.lon : '';
  if (key !== wxFor) { wx = null; wxFor = key; force = true; showWeather(); }
  if (!r || (!force && wx && Date.now() - wx.at < 14 * 60000)) return;
  try { const w = await readWeather(r); if (wxFor === key) { wx = w; showWeather(); } }
  catch { if (wxFor === key && !wx) $('wxNow').textContent = '날씨를 불러오지 못했습니다. 잠시 뒤 다시 시도합니다.'; }
}
function showWeather() {
  const r = st.region;
  $('temp').textContent = wx ? wx.temp + '°' : '';
  $('place').textContent = r ? r.name : '지역 설정';
  $('wxBtn').setAttribute('aria-label', r ? `${r.name}${wx ? ` ${wx.temp}도, ${wx.text}` : ''}, 지역 바꾸기` : '지역 설정');
  $('wxNow').textContent = r ? (wx ? `${r.name} ${wx.temp}°, ${wx.text}` : `${r.name} 날씨를 불러오는 중입니다.`) : '지역을 정하면 그곳의 기온이 나오고 창밖 날씨가 바뀝니다.';
  $('wxOff').hidden = !r;
  last = -1;
}
$('wxForm').addEventListener('submit', async e => {
  e.preventDefault();
  const q = $('region').value.trim(); if (!q) return;
  $('found').textContent = '찾는 중입니다.';
  try {
    let rs = await findRegion(q);
    if (!rs.length && /[시군구도]$/.test(q) && q.length > 2) rs = await findRegion(q.slice(0, -1));
    $('found').replaceChildren(...(rs.length ? rs.map(r => {
      const b = btn('', () => { st.region = { name: r.name, lat: r.lat, lon: r.lon }; save(); $('found').replaceChildren(); $('region').value = ''; pop(); loadWeather(true); });
      b.append(el('span', '', r.name), el('small', '', r.area)); return b;
    }) : ['찾지 못했습니다. 시나 군 이름으로 다시 찾아 주세요.']));
  } catch { $('found').textContent = '지역을 찾지 못했습니다. 인터넷 연결을 확인해 주세요.'; }
});
$('wxOff').addEventListener('click', () => { st.region = null; save(); loadWeather(); });

// ── 프로필과 친구 ──
const face = (e, p) => { e.style.backgroundImage = p?.photo ? `url("${p.photo}")` : ''; e.textContent = p?.photo ? '' : (p?.name || '?').slice(0, 1); return e; };
const faceOf = p => face(el('span', 'face'), p);
const ME = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/></svg>';
const idOf = u => { const i = C.people.get(u)?.id; return i ? '@' + i : ''; };
const guests = new Set();
const nameOf = u => C.people.get(u)?.name || '친구';
let signing = false, meKey = '', seen = null, size = 2, qrFor = '';
const picked = new Set();

function changed() {
  const p = me(), on = !!C.uid;
  $('signed-in').hidden = !p; $('signed-out').hidden = on; $('rankBtn').hidden = !C.enabled; if (!$('rank').hidden) rankNote();
  $('auth').hidden = !C.enabled; $('noCloud').hidden = C.enabled;
  if (p) face($('meFace'), p); else { $('meFace').style.backgroundImage = ''; $('meFace').innerHTML = ME; }
  const n = C.incoming.length + C.invites.length;
  $('badge').hidden = !n; $('badge').textContent = n;
  document.title = (n ? `(${n}) ` : '') + '케똑스터디';
  if (p) profile(p);
  ring();
  // 룸
  const r = C.rooms.find(x => x.id === C.room);
  $('toRoom').hidden = !r; if (r) $('toRoom').textContent = `${r.name} · ${r.members.length}명`;
  if (!r && !$('room').hidden && C.ready && on) location.hash = 'me';
  if (r && !$('room').hidden) tiles();
}
// 새 요청과 초대가 들어오면 한 번씩 알린다
function ring() {
  if (!C.uid) { seen = null; return; }
  const news = [...C.incoming.map(r => ['r' + r.id, r.from, '님이 친구 요청을 보냈습니다.']), ...C.invites.map(r => ['i' + r.id, r.owner, `님이 "${r.name}" 룸에 초대했습니다.`])];
  seen ??= new Set();
  for (const [id, u, t] of news) if (!seen.has(id) && C.people.has(u)) {
    seen.add(id); toast(nameOf(u) + t);
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then(s => s.showNotification(tr('케똑스터디'), { body: tr(nameOf(u) + t), icon: 'icons/icon-192.png', tag: id })).catch(() => {});
  }
}
// 친구에게 보일 내 상태를 보내고, 프로필을 보는 동안 친구들의 상태를 읽는다
let presKey = '', presAt = 0; const pres = new Map(), LOOK = { study: '공부 중', rest: '쉬는 시간', away: '자리 비움', none: '아직 출석 전' }, RANKED = Object.keys(LOOK);
function beat() {
  if (!C.enabled || !C.uid || !synced || !v || !C.friends.length || !st.attend[day]) return;
  const k = v.kind === 'class' ? v.on ? 'study' : 'pause' : v.kind === 'end' ? 'done' : 'rest', key = C.uid + day + k, now = Date.now(); if (key === presKey && now - presAt < 5 * 60000) return;
  presKey = key; presAt = now; Promise.resolve(sendPresence({ day, tz: new Date().getTimezoneOffset(), k, seen: now })).catch(() => {});
}
async function readPres() {
  if ($('me').hidden || !C.uid || document.hidden) return; const uid = C.uid;
  await Promise.all(C.friends.map(async u => { try { pres.set(u, await presenceOf(u)); } catch { pres.delete(u); } })); if (C.uid === uid) changed();
}
setInterval(readPres, 60000);
const stateOf = u => pres.has(u) ? presence(pres.get(u)) : '';
function profile(p) {
  $('notify').hidden = !('Notification' in window) || Notification.permission !== 'default';
  const key = JSON.stringify([C.uid, p, C.incoming, C.outgoing, C.friends, C.rooms, C.invites, [...C.people], C.friends.map(stateOf)]);
  if (key === meKey) return;
  meKey = key;
  face($('bigFace'), p); $('noPhoto').hidden = !p.photo;
  if (document.activeElement !== $('myName')) $('myName').value = p.name;
  $('code').textContent = p.id;
  if (qrFor !== p.id) { qrFor = p.id; const q = qrcode(0, 'M'); q.addData(location.origin + location.pathname + '?add=' + p.id); q.make(); $('qr').innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); }

  $('alerts').replaceChildren(
    ...C.incoming.map(r => el('div', '', faceOf(C.people.get(r.from)), el('p', '', nameOf(r.from) + '님이 친구 요청을 보냈습니다.', el('small', '', idOf(r.from))), btn('수락', async () => { await acceptFriend(r); return nameOf(r.from) + '님과 친구가 되었습니다.'; }, 'main'), btn('거절', () => dropRequest(r)))),
    ...C.invites.map(r => el('div', '', faceOf(C.people.get(r.owner)), el('p', '', `${nameOf(r.owner)}님이 "${r.name}" 룸에 초대했습니다. (${r.members.length}/${r.max}명)`, el('small', '', idOf(r.owner))), btn('수락', async () => { await joinRoom(r.id); enter(r.id, r); }, 'main'), btn('거절', () => declineRoom(r.id)))));
  $('friends').replaceChildren(
    ...C.friends.map(u => [u, stateOf(u)]).sort((a, b) => RANKED.indexOf(a[1]) - RANKED.indexOf(b[1])).map(([u, s]) => el('li', s && 'is-' + s, faceOf(C.people.get(u)), el('p', 'raw', nameOf(u), el('small', '', idOf(u))), ...(s ? [el('span', 'now', LOOK[s])] : []), btn('친구 끊기', async () => { if (await confirmBox(`${nameOf(u)}님과 친구를 끊을까요?`, '끊기')) await unfriend(u); }))),
    ...C.outgoing.map(r => el('li', '', faceOf(C.people.get(r.to)), el('p', '', el('span', 'raw', nameOf(r.to)), el('small', '', '수락을 기다리는 중')), btn('요청 취소', () => dropRequest(r)))),
    ...(C.friends.length + C.outgoing.length ? [] : [el('li', 'none', '아직 친구가 없습니다. QR 코드를 보여 주거나 아이디를 알려 주세요.')]));
  $('rooms').replaceChildren(
    ...C.rooms.map(r => el('li', '', el('p', '', el('span', 'raw', r.name), el('small', '', `${r.members.map(nameOf).join(', ')} (${r.members.length}/${r.max}명)`)), btn('들어가기', () => enter(r.id), 'main'), btn('나가기', () => quit(r)))),
    ...(C.rooms.length ? [] : [el('li', 'none', '참여 중인 룸이 없습니다.')]));
  $('roomForm').hidden = false;
  const crowd = [...new Set([...C.friends, ...guests])];
  for (const u of [...picked]) if (!crowd.includes(u)) picked.delete(u);
  $('picks').replaceChildren(...crowd.map(u => { const c = el('input'); c.type = 'checkbox'; c.checked = picked.has(u); c.addEventListener('change', () => c.checked ? picked.add(u) : picked.delete(u)); return el('label', '', c, faceOf(C.people.get(u)), el('span', 'raw', nameOf(u) + ' ' + idOf(u))); }));
}

const mode = up => { signing = up; $('upOnly').hidden = !up; $('modeUp').setAttribute('aria-pressed', up); $('modeIn').setAttribute('aria-pressed', !up); $('authGo').textContent = up ? '회원가입' : '로그인'; $('pw').autocomplete = up ? 'new-password' : 'current-password'; $('authErr').textContent = ''; };
$('joinGo').addEventListener('click', () => { mode(true); location.hash = 'me'; });
$('modeUp').addEventListener('click', () => mode(true)); $('modeIn').addEventListener('click', () => mode(false));
$('auth').addEventListener('submit', async e => {
  e.preventDefault(); $('authErr').textContent = ''; $('authGo').disabled = true;
  const id = $('uid').value.trim().toLowerCase(), pw = $('pw').value;
  try {
    if (!id || !pw) throw { say: '아이디와 비밀번호를 입력해 주세요.' };
    if (signing) { if (pw !== $('pw2').value) throw { say: '비밀번호가 서로 다릅니다.' }; await signUp(id, pw, $('nick').value); } else await signIn(id, pw);
    $('auth').reset(); if (signing) location.hash = 'clock'; mode(false);
  } catch (x) { $('authErr').textContent = why(x); }
  $('authGo').disabled = false;
});
$('nameForm').addEventListener('submit', e => { e.preventDefault(); const name = $('myName').value.trim(); if (name) run(async () => { await saveProfile({ name }); $('myName').blur(); return '디스플레이 네임을 바꿨습니다.'; }); });
// 사진은 192px 정사각형으로 줄여서 올린다
$('photo').addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  run(async () => {
    let img; try { img = await createImageBitmap(f); } catch { throw { say: '열 수 없는 사진입니다. JPG나 PNG 파일을 골라 주세요.' }; }
    const c = el('canvas'), s = Math.min(img.width, img.height); c.width = c.height = 192;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 192, 192);
    x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 192, 192);
    await saveProfile({ photo: c.toDataURL('image/jpeg', .82) });
    return '프로필 사진을 바꿨습니다.';
  });
});
$('noPhoto').addEventListener('click', () => run(() => saveProfile({ photo: '' })));
$('copy').addEventListener('click', () => run(async () => { try { await navigator.clipboard.writeText($('code').textContent); } catch { throw { say: '복사하지 못했습니다. 직접 적어 주세요.' }; } return '아이디를 복사했습니다.'; }));
$('addForm').addEventListener('submit', async e => { e.preventDefault(); if (await run(() => askFriend($('addCode').value))) $('addCode').value = ''; });
$('notify').addEventListener('click', async () => { await Notification.requestPermission(); $('notify').hidden = Notification.permission !== 'default'; });
$('signOut').addEventListener('click', () => run(signOut));
$('bye').addEventListener('click', async () => {
  const i = el('input'); i.type = 'password'; i.autocomplete = 'current-password'; i.setAttribute('aria-label', '비밀번호');
  if (await confirmBox('계정과 기록, 코인, 친구, 룸이 모두 지워지며 되돌릴 수 없습니다. 삭제하려면 비밀번호를 입력해 주세요.', '계정 삭제', [i])) {
    const k = KEY(); await run(async () => { await removeAccount(i.value, rankKeys()); try { localStorage.removeItem(k); } catch {} return '계정을 삭제했습니다.'; });
  }
});

// QR 찍기
let stream = null;
const camOff = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; if ($('cam').open) $('cam').close(); };
$('camOff').addEventListener('click', camOff); $('cam').addEventListener('close', camOff);
$('scan').addEventListener('click', () => run(async () => {
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch { throw { say: '카메라를 쓸 수 없습니다. 아이디를 입력해 주세요.' }; }
  const { default: jsQR } = await import('./vendor/jsqr.js'), vid = $('video'), c = el('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  $('cam').showModal(); vid.srcObject = stream; await vid.play();
  const look = () => {
    if (!stream) return;
    if (vid.videoWidth) {
      const k = Math.min(1, 640 / vid.videoWidth); c.width = vid.videoWidth * k; c.height = vid.videoHeight * k; x.drawImage(vid, 0, 0, c.width, c.height);
      const code = cleanId(jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data || '');
      if (code) { camOff(); run(() => askFriend(code)); return; }
    }
    setTimeout(look, 160);
  };
  look();
}));
// 휴대폰 카메라로 QR을 찍으면 ?add=아이디 로 열린다. 로그인한 뒤 물어보고 보낸다.
let add = cleanId(new URLSearchParams(location.search).get('add') || '');
if (add) { history.replaceState(null, '', location.pathname + '#me'); }
async function offerAdd() {
  if (!add || !me()) return;
  const code = add; add = '';
  if (await confirmBox(`아이디 ${code} 님에게 친구 요청을 보낼까요?`, '요청 보내기')) run(() => askFriend(code));
}

// ── 룸 ──
const addGuest = () => run(async () => { const u = await findId($('guest').value); guests.add(u); picked.add(u); $('guest').value = ''; meKey = ''; changed(); });
$('guestAdd').addEventListener('click', addGuest);
$('guest').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addGuest(); } });
const sizes = () => $('sizes').replaceChildren(...[2, 3, 4, 5, 6].map(n => { const b = btn(n + '명', () => { size = n; sizes(); }); b.setAttribute('aria-pressed', n === size); return b; }));
sizes();
$('roomForm').addEventListener('submit', e => { e.preventDefault(); run(async () => { const n = picked.size, id = await makeRoom($('roomName').value, size, [...picked]); picked.clear(); guests.clear(); meKey = ''; $('roomName').value = ''; enter(id); return n ? '초대를 보냈습니다.' : '룸을 만들었습니다. 초대를 눌러 아이디로 불러 주세요.'; }); });
let pendingRoom = null;
function enter(id) {
  pendingRoom = id; try { localStorage.setItem('study-clock-room', id); } catch {}
  if (!C.rooms.some(r => r.id === id)) return;   // 목록에 뜨면 이어서 들어간다
  pendingRoom = null; openRoom(id); tileKey = ''; const r = C.rooms.find(x => x.id === id); need(r.members, true).then(changed);
  shared = ''; share(); location.hash = 'room'; changed();
}
async function quit(r) {
  if (!await confirmBox(r.members.length === 1 ? `마지막 사람이 나가면 "${r.name}" 룸이 사라집니다. 나갈까요?` : `"${r.name}" 룸에서 나갈까요?`, '나가기')) return;
  await leaveRoom(r.id); try { localStorage.removeItem('study-clock-room'); } catch {}
}
$('leave').addEventListener('click', () => { const r = C.rooms.find(x => x.id === C.room); if (r) run(async () => { await quit(r); }); });
$('retitle').addEventListener('click', async () => {
  const r = C.rooms.find(x => x.id === C.room); if (!r) return;
  const i = el('input'); i.maxLength = 20; i.value = r.name; i.setAttribute('aria-label', '룸 이름'); setTimeout(() => i.select());
  if (await confirmBox('룸 이름을 지어 주세요.', '저장', [i]) && i.value.trim()) run(async () => { await renameRoom(r.id, i.value); return '룸 이름을 바꿨습니다.'; });
});
$('more').addEventListener('click', () => {
  const r = C.rooms.find(x => x.id === C.room); if (!r) return;
  const can = C.friends.filter(u => !r.members.includes(u) && !r.invited.includes(u)), full = r.members.length + r.invited.length >= r.max;
  const i = el('input'), send = async u => { await inviteTo(r.id, u); $('dlg').close(); return nameOf(u) + '님을 초대했습니다.'; };
  i.placeholder = '초대할 사람의 아이디'; i.setAttribute('aria-label', '초대할 사람의 아이디'); i.autocapitalize = 'none'; i.spellcheck = false; i.maxLength = 200;
  const go = btn('초대', async () => send(await findId(i.value)), 'main'); i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go.click(); } });
  confirmBox(full ? '자리가 모두 찼습니다.' : '아이디를 입력하거나 친구를 골라 주세요.', '', full ? [] : [el('div', 'row', i, go), ...can.map(u => btn(nameOf(u) + ' ' + idOf(u), () => send(u)))]);
});

// 내 화면을 룸에 알린다. 초마다 보내지 않고 버튼 기록이 바뀔 때만 보내며, 보는 쪽에서 시간을 계산한다.
let shared = '';
function share(beat) {
  if (!C.room || !C.uid) return;
  const s = { day, tz: new Date().getTimezoneOffset(), log: clone(today().log).slice(-300), hue: st.look.hue, mode: st.look.mode, pet: petView(), home: homeOf(st), plan: planOf(today()) }, key = JSON.stringify(s);
  if (key === shared && !beat) return;
  shared = key; sendScreen({ ...s, seen: Date.now() });
}
setInterval(() => share(true), 120000);

let tileKey = ''; const cells = new Map();
function tiles() {
  const r = C.rooms.find(x => x.id === C.room); if (!r) return;
  $('roomh').textContent = `${r.name} (${r.members.length}/${r.max})`; $('retitle').hidden = r.owner !== C.uid;
  const order = [C.uid, ...r.members.filter(u => u !== C.uid)], key = JSON.stringify([order, r.invited]);
  if (key !== tileKey) {
    tileKey = key; cells.clear();
    const box = order.map(u => {
      const t = el('div', 'tile'), box = el('div', 'scene'), sc = new Scene(box, false), d = el('p', 'digits'), what = el('p', 'what'), state = el('span', 'state'), f = el('span', 'face raw'), n = el('span', 'raw');
      box.append(d); t.append(box, el('div', 'who', f, n, state), what);
      cells.set(u, { t, sc, d, what, state, f, n }); return t;
    });
    const wait = r.invited.map(u => el('div', 'tile wait', faceOf(C.people.get(u)), el('p', '', nameOf(u) + '님을 기다리는 중')));
    $('tiles').replaceChildren(...box, ...wait); $('tiles').dataset.n = Math.max(2, box.length + wait.length);
    if (box.length + wait.length === 1) { $('tiles').append(el('div', 'tile wait', el('p', '', '초대를 눌러 친구를 불러 주세요.'))); }
  }
  for (const [u, c] of cells) {
    const mine = u === C.uid, raw = mine ? { day, tz: new Date().getTimezoneOffset(), log: today().log, hue: st.look.hue, mode: st.look.mode, pet: petView(), home: homeOf(st), plan: planOf(today()), seen: Date.now() } : C.screens.get(u);
    const p = C.people.get(u); 
    const pk = p?.name + '|' + (p?.photo || '').length + (p?.photo || '').slice(-24); if (c.p !== pk) { c.p = pk; face(c.f, p); }
    const s = safeScreen(raw || {}), n = nowAt(s.tz), x = at(s.day === n.day ? s.log : [], n.t, s.plan), who2 = (p?.name || '친구') + (mine ? ' (나)' : ''), away = !raw || s.day !== n.day || Date.now() - s.seen > 5 * 60000;
    c.n.textContent = who2 + (s.pet && s.home.name ? ' · ' + s.home.name : '');
    const px = cellOf(Math.min(c.t.clientWidth, c.t.clientHeight) * .25, 1) + 'px'; if (c.px !== px) { c.px = px; c.t.style.setProperty('--px', px); }
    const colors = palette(s.look, x), ck = Object.values(colors).join();
    if (c.c !== ck) { c.c = ck; for (const k in colors) c.t.style.setProperty('--' + k, colors[k]); c.t.style.setProperty('--ink', s.look.mode === 'dark' ? '#f3f1ee' : '#2b2a33'); }
    c.sc.furnish(s.home); c.sc.tick(x, n.t, s.pet, s.tz);
    c.d.innerHTML = raw ? digits(x.show) : ''; c.d.classList.toggle('long', x.show >= 36000);
    c.what.textContent = raw ? `${x.name} | ${x.time}` : '아직 화면을 열지 않았습니다';
    c.t.classList.toggle('off', !x.on && x.kind !== 'end' && !away); c.t.classList.toggle('away', away);
    c.state.textContent = away ? '자리 비움' : !x.on && x.kind !== 'end' ? '일시 정지' : '';
  }
}

// ── 랭킹 ── 참여한 사람만 공부 시간과 방을 올린다
const weekSum = w => { let s = 0; for (let i = 0; i < 7; i++) { const d = shiftDay(w, i); if (d >= SINCE) s += d === day ? (v && today().ok ? v.sum : 0) : st.bank[d] || 0; } return s; };
const ranking = () => C.enabled && C.uid && synced && st.rank;
const rankKeys = () => { const D = [...new Set([...Object.keys(st.bank), day])].filter(d => /^\d{4}-\d\d-\d\d$/.test(d)); return { daily: D, weekly: [...new Set(D.map(weekOf))], flight: Object.keys(st.flight).filter(k => /^\d{4}-\d\d-\d\d$/.test(k)) }; };
const dateOf = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
function recordOf() {   // 랭킹 프로필에 보일 내 공부 기록
  if (!st.open) return {};
  const at = joinedAt(), from = at ? dateOf(new Date(at - 4 * 3600000)) : '';   // 하루는 새벽 4시에 바뀐다
  const all = { ...st.bank, [day]: today().ok && v ? v.sum : 0 }, D = Object.keys(all).filter(d => /^\d{4}-\d\d-\d\d$/.test(d) && d >= from && all[d] >= 60).sort();
  return { rec: { since: at ? dateOf(new Date(at)) : Object.keys(st.attend).sort()[0] || day, sec: 60 * D.reduce((s, d) => s + Math.floor(all[d] / 60), 0), days: Object.fromEntries(D.slice(-90).map(d => [d, Math.floor(all[d] / 60)])) } };
}
let sentRank = {}, boarded = '', boardT, rankKind = 'daily', rankRun = { daily: 0, weekly: 0 }, settling = false, rankAsk = 0;
async function sendRanks() {
  if (!ranking() || !v) return;
  const uid = C.uid, y = shiftDay(day, -1), list = [['daily', day, today().ok ? v.sum : 0], ['daily', y, st.bank[y] || 0], ['weekly', weekOf(day), weekSum(weekOf(day))], ['weekly', weekOf(y), weekSum(weekOf(y))]];
  showRoom();
  await Promise.all(list.filter(([kind, key]) => key >= (kind === 'daily' ? SINCE : weekOf(SINCE))).map(async ([kind, key, sec]) => {
    const k = uid + kind + key; sec = Math.min(Math.floor(sec), 86400 * WIN[kind].span);
    if (sentRank[k] === sec || (!sec && !sentRank[k] && key !== weekOf(SINCE)) || isSettled(kind, key)) return;
    try { await sendScore(kind, key, sec); sentRank[k] = sec; } catch {}
  }));
  if (st.fly) for (const w of [weekOf(day), weekOf(shiftDay(day, -7))]) {   // 비행 점수: 한 주의 최고 점수
    const n = Math.min(500000, Math.floor(st.flight[w] || 0)), k = uid + 'flight' + w; if (!n || sentRank[k] >= n || isSettled('weekly', w)) continue;
    try { await sendScore('flight', w, n); sentRank[k] = n; } catch {}
  }
}
function showRoom() {   // 방이 바뀌면 조금 모았다가 올린다
  clearTimeout(boardT);
  boardT = setTimeout(async () => {
    if (!ranking() || !st.pet) return;
    const b = { hue: st.look.hue, mode: st.look.mode, pet: petView(), home: { ...homeOf(st), ...recordOf() } }, key = C.uid + JSON.stringify(b); if (key === boarded) return;
    try { await sendBoard(b); boarded = key; } catch {}
  }, 2500);
}
// 굳은 순위에서 내가 1위였는지 세어 상을 준다. 같은 시간이면 함께 1위다
async function settleRanks() {
  if (!ranking() || settling) return; settling = true;
  const uid = C.uid, K = 'study-clock-win:' + uid; let wins = {}; try { wins = JSON.parse(localStorage.getItem(K)) || {}; } catch {}
  const first = async (kind, key, sec) => {
    const k = kind[0] + key; if (k in wins) return wins[k]; if (!sec) return false;
    const [top] = await topOf(kind, key, 1), ok = !!top && (top.uid === uid || (sec >= top.sec && await scoreOf(kind, key) >= top.sec));
    return wins[k] = ok;
  };
  try {
    const got = [];
    for (const kind of ['daily', 'weekly']) {
      const now = kind === 'daily' ? day : weekOf(day), won = [];
      for (let i = WIN[kind].back; i > 0; i--) { const key = shiftDay(now, -i * WIN[kind].span); if (isSettled(kind, key) && key >= (kind === 'daily' ? SINCE : weekOf(SINCE))) won.push([key, await first(kind, key, kind === 'daily' ? st.bank[key] : weekSum(key))]); }
      if (C.uid !== uid || !st.rank) return;
      const { run, add } = streakPrizes(kind, won, st.prize); rankRun[kind] = run; Object.assign(st.prize, add);
      const c = total(add); if (c) got.push(`${kind === 'daily' ? '7일 연속 하루' : '4주 연속 주간'} 랭킹 1위 상으로 ${c}코인을 받았습니다!`);
    }
    try { localStorage.setItem(K, JSON.stringify(wins)); } catch {}
    if (got.length) { save(); last = -1; tick(); toast(got.join(' ')); }
  } catch {} finally { settling = false; }
  rankNote();
}
const spellTime = s => s >= 3600 ? `${Math.floor(s / 3600)}시간 ${Math.floor(s / 60) % 60}분` : s >= 60 ? `${Math.floor(s / 60)}분` : `${s}초`;
function rankNote() {
  const on = !!C.uid;
  $('rankIn').hidden = !on || !synced || st.rank; $('rankOff').hidden = !on || !st.rank; $('rankLogin').hidden = on; $('rankBox').hidden = !on;
  $('rankRun').hidden = !st.rank; $('rankRun').textContent = `확정된 1위 기록: 하루 랭킹 ${rankRun.daily}/${WIN.daily.need}일 연속, 주간 랭킹 ${rankRun.weekly}/${WIN.weekly.need}주 연속`;
  $('rankDay').setAttribute('aria-pressed', rankKind === 'daily'); $('rankWeek').setAttribute('aria-pressed', rankKind === 'weekly'); const f = rankKind === 'flight'; $('rankFly').setAttribute('aria-pressed', f); $('flyIn').hidden = !(f && st.rank && !st.fly); $('flyNote').hidden = !f; $('prizeBox').hidden = f; $('rankFrom').hidden = f; $('openBox').hidden = !on || !st.rank; $('openSay').textContent = st.open ? '랭킹에서 내 이름을 누른 사람에게 가입한 날, 총 공부 시간, 날짜별 공부 시간이 보입니다.' : '지금은 숨겨져 있습니다. 보이게 하면 랭킹에서 내 이름을 누른 사람에게 가입한 날, 총 공부 시간, 날짜별 공부 시간이 보입니다.'; $('openBtn').textContent = st.open ? '숨기기' : '보이게 하기';
}
async function showRank() {
  rankNote(); if (!C.uid || $('rank').hidden) return;
  const ask = ++rankAsk, kind = rankKind, spell = kind === 'flight' ? n => n.toLocaleString('ko-KR') + '점' : spellTime, key = kind === 'daily' ? day : weekOf(day), d = s => `${+s.slice(5, 7)}월 ${+s.slice(8)}일`;
  $('rankWhen').textContent = kind === 'daily' ? d(key) : `${d(key)} ~ ${d(shiftDay(key, 6))}`;
  const say = t => $('ranks').replaceChildren(el('li', 'none', t));
  if ($('ranks').dataset.k !== kind + key) { say('불러오는 중입니다.'); $('ranks').dataset.k = kind + key; }
  let rows; try { await sendRanks(); rows = await topOf(kind, key); await need(rows.map(r => r.uid)); } catch (e) { if (ask === rankAsk) say(kind === 'flight' && e?.code === 'permission-denied' ? '비행 랭킹을 준비하고 있습니다.' : why(e)); return; }
  if (ask !== rankAsk || !C.uid) return;
  if (!rows.length) return say('아직 기록이 없습니다.');
  const foc = document.activeElement?.closest?.('#ranks button')?.dataset.u;
  $('ranks').replaceChildren(...rows.map(r => {
    const n = rows.findIndex(x => x.sec === r.sec) + 1, p = C.people.get(r.uid), mine = r.uid === C.uid, b = el('button', mine ? 'mine' : '', el('b', 'no n' + n, String(n)), faceOf(p), el('span', 'nm raw', (p?.name || '이름 없음') + (mine ? ' (나)' : '')), el('span', 'hr', spell(r.sec)));
    b.type = 'button'; b.dataset.u = r.uid; b.setAttribute('aria-label', `${n}위 ${p?.name || '이름 없음'}, ${spell(r.sec)}. 눌러서 방 보기`); b.addEventListener('click', () => run(() => openVisit(r.uid), b));
    return el('li', '', b);
  }));
  if (st.rank && !rows.some(r => r.uid === C.uid)) { const s = kind === 'flight' ? st.flight[key] || 0 : kind === 'daily' ? (today().ok ? v.sum : 0) : weekSum(key); $('ranks').append(el('li', 'none', `내 기록 ${spell(Math.floor(s))}, 아직 10위 밖입니다.`)); }
  if (foc) $('ranks').querySelector(`[data-u="${foc}"]`)?.focus();
}
for (const [id, k] of [['rankDay', 'daily'], ['rankWeek', 'weekly'], ['rankFly', 'flight']]) $(id).addEventListener('click', () => { rankKind = k; showRank(); });
$('rankJoin').addEventListener('click', () => { st.rank = st.open = true; save(); rankNote(); showRank().then(settleRanks); toast('랭킹에 참여했습니다.'); });
$('openBtn').addEventListener('click', () => { st.open = !st.open; save(); rankNote(); toast(st.open ? '공부 기록을 보이게 했습니다.' : '공부 기록을 숨겼습니다.'); });
$('flyJoin').addEventListener('click', () => { st.fly = true; save(); showRank(); toast('비행 랭킹에 참여했습니다.'); });
$('rankQuit').addEventListener('click', () => run(async () => {
  if (!await confirmBox('랭킹에서 나갈까요? 올린 공부 시간과 비행 점수, 방이 랭킹에서 지워지고, 이어 온 1위 기록도 사라집니다. 받은 코인은 그대로입니다.', '나가기')) return;
  const fly = st.fly; st.rank = st.fly = false; save(); clearTimeout(boardT);
  try { await clearRank(rankKeys()); } catch (e) { st.rank = true; st.fly = fly; save(); throw e; }
  sentRank = {}; boarded = ''; rankRun = { daily: 0, weekly: 0 }; try { localStorage.removeItem('study-clock-win:' + C.uid); } catch {}
  showRank(); return '랭킹에서 나왔습니다.';
}));
// 랭킹에 있는 사람의 방 구경하기. 펫은 보는 사람의 시각에 맞춰 혼자 논다
let guest = null;
async function openVisit(uid) {
  const raw = uid === C.uid ? { hue: st.look.hue, mode: st.look.mode, pet: petView(), home: { ...homeOf(st), ...recordOf() } } : await boardOf(uid);
  if (!raw) throw { say: '아직 보여 줄 방이 없습니다.' };
  const s = safeScreen(raw), t = el('div', 'tile'), box = el('div', 'scene'), p = C.people.get(uid); t.append(box); $('visitBox').replaceChildren(t);
  guest = { s, t, uid, sc: new Scene(box, false) }; $('visith').textContent = `${p?.name || '이름 없음'} · ${s.home.name || '공부방'}`;
  $('visitPet').replaceChildren(...(s.pet ? [el('span', '', BREEDS[s.pet.breed].name), ' ', el('span', 'raw', s.pet.name), ' (', el('span', '', STAGES[s.pet.stage].name), ')'] : ['아직 펫이 없습니다']));
  const R = s.home.rec, big = (a, b) => el('p', '', el('small', '', a), el('b', '', b)), ymd = d => `${+d.slice(0, 4)}년 ${+d.slice(5, 7)}월 ${+d.slice(8)}일`, D = R ? Object.keys(R.days).reverse() : [], top = Math.max(1, ...Object.values(R?.days || {}));
  $('visitRec').replaceChildren(...(!R ? [el('p', 'fine', uid === C.uid ? '내 공부 기록은 숨겨져 있습니다. 랭킹 페이지 아래에서 보이게 할 수 있습니다.' : '공부 기록을 공개하지 않았습니다.')] : [el('div', 'sums', big('가입한 날', R.since ? ymd(R.since) : '알 수 없음'), big('총 공부 시간', spellTime(R.sec)), big('공부한 날', `${D.length}일${D.length >= 90 ? ' 이상' : ''}`)), el('h2', '', '날짜별 공부 시간'),
    D.length ? el('ol', 'log', ...D.map(d => { const bar = el('i'); bar.style.width = Math.max(2, R.days[d] / top * 100) + '%'; return el('li', '', el('span', '', `${+d.slice(5, 7)}월 ${+d.slice(8)}일 (${'일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]})`), el('span', 'bar', bar), el('b', '', spellTime(R.days[d] * 60))); })) : el('p', 'fine', '아직 기록이 없습니다.'), el('p', 'fine', `가입한 날부터 공부한 기록입니다.${D.length >= 90 ? ' 날짜별 기록은 최근 90일까지 보입니다.' : ''}`)]));
  location.hash = 'visit';
}
function visit() {
  if (!guest) return;
  const { s, t, sc } = guest, x = guest.uid === C.uid && v && !v.idle ? v : { kind: 'class', i: 0, on: true, level: .55 }, c = palette(s.look, x), px = cellOf(Math.min(t.clientWidth, t.clientHeight) * .25, 1);
  for (const k in c) t.style.setProperty('--' + k, c[k]); t.style.setProperty('--px', px + 'px'); t.style.setProperty('--ink', s.look.mode === 'dark' ? '#f3f1ee' : '#2b2a33');
  sc.furnish(s.home); sc.tick(x, nowAt().t, s.pet);
}
setInterval(() => { sendRanks(); }, 600000);
setInterval(() => { if (!$('rank').hidden && !document.hidden) showRank(); }, 120000);
setInterval(settleRanks, 3600000);

// ── 버튼 설명 ── 처음 펫을 데려오면 그 펫이 실제 버튼을 하나씩 비추며 알려 준다
const around = e => { const k = [...e.children].map(x => x.getBoundingClientRect()).filter(r => r.width && r.height); return { getBoundingClientRect: () => { const left = Math.min(...k.map(r => r.left)), top = Math.min(...k.map(r => r.top)), right = Math.max(...k.map(r => r.right)), bottom = Math.max(...k.map(r => r.bottom)); return { left, top, right, bottom, width: k.length ? right - left : 0, height: k.length ? bottom - top : 0 }; } }; };   // 안에 든 것만큼만
const T = q => scene.q(q), thingEl = id => $('home').querySelector(`[data-id="${id}"]`);
const TOUR = [
  ['', () => `안녕하세요, ${st.pet.name}${(st.pet.name.charCodeAt(st.pet.name.length - 1) - 0xac00) % 28 > 0 ? '이예요' : '예요'}!`, () => `제 눈은 ${eyeName(cleanLook(st.pet).eye)}이에요. 데려와 줘서 고마워요!\n우리 방에 있는 것들을 하나씩 알려 드릴게요.`],
  [() => [around($('total')), around($('now'))], '공부 시계', '가운데 숫자가 이번 교시에 공부한 시간이에요. 아래에는 몇 교시인지, 언제 끝나는지가 나와요.\n시간표에 맞춰 저절로 흘러가요.'],
  [() => [around(document.querySelector('footer .keys'))], '시계 버튼', '공부 시간에는 일시 정지와 정지가 있어요. 정지를 누르면 이번 교시 기록이 0이 돼요.\n쉬는 시간에는 "지금 시작"으로 바로 공부를 시작할 수 있고, 건너뛴 시간은 모아 뒀다가 공부 중에 10분씩 쓸 수 있어요.\n잘못 눌렀으면 맨 왼쪽의 되돌림을 누르세요.'],
  [() => [T('.hit')], '저랑 놀아 주세요', '쉬는 시간에 저를 쓰다듬으면 점수가 쌓이고, 점수가 차면 쑥쑥 자라요.\n공부 시간에는 혼자 놀고 있을게요!'],
  [() => [thingEl('food'), ...homeOf(st).beds.map(b => thingEl(b.id)), thingEl('wardrobe')], '누르면 가게가 열려요', '밥그릇은 간식, 방석은 집과 장난감, 옷장은 옷 가게예요.\n꾹 눌러 끌면 자리도 옮길 수 있어요.'],
  [() => [T('.wallclock')], '벽시계', '누르면 나만의 시간표를 만들 수 있어요. 공부 시간과 쉬는 시간, 교시 수를 마음대로 정해요.'],
  [() => [T('.cal')], '달력', '누르면 할 일 목록으로 뒤집혀요. 못 끝낸 일은 다음 날로 넘어가요.'],
  [() => [T('button.window')], '창문', '밖은 진짜 시간에 맞춰 밝아지고 어두워져요.\n누르면 물이 차오르는 시계 화면으로 바뀌어요.'],
  [() => [$('purse')], '코인', '공부 1분에 1코인, 출석하면 하루 50코인이에요. 누르면 출석 도장을 보고, 모은 쉬는 시간을 1분에 2코인으로 팔 수 있어요.'],
  [() => [$('meBtn'), $('rankBtn')], '친구와 랭킹', '왼쪽은 프로필이에요. 친구를 추가하고 룸을 만들어 함께 공부해요.\n오른쪽 트로피는 랭킹이에요. 참여하고 싶을 때만 참여하면 돼요.'],
  [() => [$('lookBtn'), $('wxBtn')], '설정과 날씨', '설정에서 테마 색, 다크 모드, 종소리, 언어를 바꿔요.\n오른쪽에서 지역을 정하면 창밖에 진짜 날씨가 나와요.'],
  ['', '이제 시작해요!', '이 설명은 설정의 "버튼 설명 다시 보기"에서 언제든지 다시 볼 수 있어요.\n오늘도 같이 힘내요!'],
];
let tourI = 0, tourT, steps = TOUR;
const txt = x => typeof x === 'function' ? x() : x;
function tour() {
  if (!st.pet?.breed) return;
  pop(); if (outside) look(false); if (flipped) flip(false); $('toast').hidden = true;
  steps = TOUR.filter(([f]) => !f || f().some(e => e && (r => r.width && r.height)(e.getBoundingClientRect())));   // 작은 화면에서 숨은 것은 건너뛴다
  tourI = 0; $('tour').hidden = false; document.body.classList.add('touring'); $('clock').inert = true; $('tourPet').innerHTML = petPx({ ...petView(), pose: 'happy' });
  clearInterval(tourT); tourT = setInterval(tourSpot, 200); tourStep();
}
function tourStep() {
  const [, t, x] = steps[tourI]; $('tourT').textContent = txt(t); $('tourX').textContent = txt(x);
  $('tourDots').replaceChildren(...steps.map((_, i) => el('i', i === tourI ? 'on' : '')));
  $('tourBack').hidden = !tourI; $('tourSkip').hidden = tourI === steps.length - 1; $('tourNext').textContent = tourI === steps.length - 1 ? '시작하기' : '다음';
  tourSpot(); $('tourT').focus({ preventScroll: true });
}
// 가리키는 것만 밝게 두고, 말풍선은 그것을 덜 가리는 곳에 놓는다
function tourSpot() {
  const W = innerWidth, H = innerHeight, R = (txt(steps[tourI][0]) || []).filter(Boolean).map(e => e.getBoundingClientRect()).filter(r => r.width && r.height).map(r => ({ a: Math.max(3, r.left - 7), b: Math.max(3, r.top - 7), c: Math.min(W - 3, r.right + 7), d: Math.min(H - 3, r.bottom + 7) }));
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const p = R[i], q = R[j]; if (p.a <= q.c && q.a <= p.c && p.b <= q.d && q.b <= p.d) { R[i] = { a: Math.min(p.a, q.a), b: Math.min(p.b, q.b), c: Math.max(p.c, q.c), d: Math.max(p.d, q.d) }; R.splice(j, 1); j = i; } }   // 겹치는 것은 하나로
  const holes = R.map(r => `M${r.a} ${r.b}H${r.c}V${r.d}H${r.a}Z`).join(''), [veil, ring] = $('tour').querySelectorAll('path');
  veil.setAttribute('d', `M0 0H${W}V${H}H0Z` + holes); ring.setAttribute('d', holes);
  const B = $('tourBox'), w = B.offsetWidth, h = B.offsetHeight, fitY = y => Math.min(H - h - 16, Math.max(30, y));
  let x = (W - w) / 2, y = (H - h) / 2;
  if (R.length) {
    const lo = Math.min(...R.map(r => r.a)), hi = Math.max(...R.map(r => r.c)), up = Math.min(...R.map(r => r.b)), dn = Math.max(...R.map(r => r.d)), mid = Math.min(W - w - 16, Math.max(16, (lo + hi - w) / 2));
    const hide = (X, Y) => R.reduce((s, r) => s + Math.max(0, Math.min(r.c, X + w + 10) - Math.max(r.a, X - 4)) * Math.max(0, Math.min(r.d, Y + h + 10) - Math.max(r.b, Y - 24)), 0);
    const spots = [[mid, fitY(dn + 34)], [mid, fitY(up - h - 18)], [16, fitY((up + dn - h) / 2)], [W - w - 16, fitY((up + dn - h) / 2)], [mid, 30], [mid, H - h - 16], [16, H - h - 16], [W - w - 16, H - h - 16]].map(([X, Y]) => [X, Y, hide(X, Y)]);
    [x, y] = spots.reduce((a, b) => b[2] < a[2] - 1 ? b : a);
  }
  B.style.left = Math.round(x) + 'px'; B.style.top = Math.round(y) + 'px';
}
function tourEnd() {
  clearInterval(tourT); $('tour').hidden = true; document.body.classList.remove('touring'); if (location.hash.slice(1) === '' || !VIEWS.includes(location.hash.slice(1))) $('clock').inert = false;
  if (st.intro !== 'done') { st.intro = 'done'; save(); } last = -1; tick();
}
$('tourNext').addEventListener('click', () => { if (++tourI >= steps.length) tourEnd(); else tourStep(); });
$('tourBack').addEventListener('click', () => { tourI--; tourStep(); });
$('tourSkip').addEventListener('click', tourEnd);
$('tourAgain').addEventListener('click', () => { if (st.pet?.breed) tour(); else toast('펫을 먼저 데려와 주세요.'); });

// ── 행성 공방 ── 고르는 것은 공짜이고, 만들 때 아직 없는 재료의 값만 낸다
let draft = null, pAt = 0, pKey = '', spinT = 0, pT = 0, slot = 'c';
const pName = { t: '종류', c: '색', s: '크기', r: '고리', d: '꾸미기' }, SLOTS = { c: '바탕색', k: '무늬색', m: '포인트 색' };
function seePlanet(dt = 0) {
  const c = $('pSee'), w = Math.round(c.clientWidth / 3), h = Math.round(c.clientHeight / 3); if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  pT += dt; const g = c.getContext('2d'); g.fillStyle = '#12123a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { g.fillStyle = i % 5 ? '#8d8fd0' : '#fff3d6'; if (Math.sin(pT + i * 2.3) > -.6) g.fillRect((i * i * 37 + i * 61) % w, (i * i * 13 + i * 47) % h, 1, 1); }
  drawPlanet(g, draft, w / 2, h / 2 + 2, h * .235 * PARTS.s[draft.s][2], pT);
}
const load = i => { const P = cleanPlanets(st.planets); pAt = Math.min(i, P.length, MOST - 1); draft = P[pAt] || { ...PLANET0, d: [] }; $('pName').value = draft.name; slot = 'c'; pKey = ''; planet(); seePlanet(); };
function openPlanet() { load(pAt); clearInterval(spinT); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) spinT = setInterval(() => seePlanet(.1), 100); }
function planet() {
  if ($('planet').hidden || !draft) return;
  const c = coins(), key = JSON.stringify([draft, c, slot, st.owned, st.planets, pAt]); if (key === pKey) return; pKey = key;
  const foc = document.activeElement?.dataset?.p, P = cleanPlanets(st.planets), need = missing(draft, st.owned, pAt), sum = need.reduce((s, k) => s + partPrice(k), 0), made = JSON.stringify(P[pAt]) === JSON.stringify(cleanPlanet({ ...draft, name: $('pName').value }));
  const tag = id => { const p = partPrice(id), b = el('small', 'pay'); if (!p || st.owned[id]) b.textContent = p ? '보유' : '기본'; else { b.innerHTML = COIN; b.append(String(p)); } return b; };
  const card = (s, x, on, next) => { const cv = el('canvas'); cv.width = 54; cv.height = 40; const look = { ...draft, d: s === 'd' ? [x] : [], [s]: s === 'd' ? [x] : x, ...(s === 'd' && { r: 'none' }) }; drawPlanet(cv.getContext('2d'), look, 27, s === 'd' && x === 'house' ? 23 : 20, s === 's' ? 13 * PARTS.s[x][2] : s === 't' ? 16 : 11.5, { moon: 4.7, sat: 9.4, paw: 24 }[x] || 2);
    const b = el('button', 'part', cv, el('b', '', PARTS[s][x][0]), tag(partId(s, x))); b.type = 'button'; b.dataset.p = s + x; b.setAttribute('aria-pressed', on); b.addEventListener('click', () => pick(next)); return b; };
  $('pList').replaceChildren(...[...P, ...(P.length < MOST ? [null] : [])].map((p, i) => {
    const cv = el('canvas'); cv.width = 40; cv.height = 30; if (p) drawPlanet(cv.getContext('2d'), { ...p, d: [] }, 20, 15, 10 * Math.min(1, PARTS.s[p.s][2]), 2); else { const g = cv.getContext('2d'); g.fillStyle = '#fff6d8'; g.fillRect(19, 9, 3, 13); g.fillRect(14, 14, 13, 3); }
    const b = el('button', '', cv, el('b', p?.name ? 'raw' : '', p ? p.name || PARTS.a[i + 1][0] : i ? '행성 더하기' : '첫 행성'), ...(p ? i ? [] : [el('small', '', '출발 행성')] : [tag(partId('a', i + 1))])); b.type = 'button'; b.dataset.p = 'a' + i; b.setAttribute('aria-pressed', pAt === i); b.addEventListener('click', () => load(i)); return b; }));
  $('pFirst').hidden = !(pAt && P[pAt]);
  const pick = o => { Object.assign(draft, o); pKey = ''; planet(); seePlanet(); };
  const box = (title, ...kids) => el('section', '', el('h2', '', title), ...kids), grid = (...k) => el('div', 'parts', ...k);
  const paint = x => { const q = colorOf(x), b = el('button', 'dye', el('i'), el('b', '', isColor(x) ? x : q[0]), tag(partId('c', x))); b.type = 'button'; b.dataset.p = 'c' + x; b.firstChild.style.background = q[3] ? `linear-gradient(135deg,${q[3].map((h, i) => `${h} ${i * 20}% ${i * 20 + 20}%`).join()})` : q[2]; b.setAttribute('aria-pressed', draft[slot] === x); b.addEventListener('click', () => pick({ [slot]: x })); return b; };
  const tabs = el('div', 'slots', ...Object.keys(SLOTS).map(s => {
    const open = !!draft[s], b = el('button', '', open ? SLOTS[s] : `${SLOTS[s]} 더하기`, ...(s === 'c' ? [] : [tag(partId('n', s))])); b.type = 'button'; b.dataset.p = 'n' + s; b.setAttribute('aria-pressed', slot === s); b.disabled = s === 'm' && !draft.k;
    b.addEventListener('click', () => { slot = s; pick(open ? {} : { [s]: s === 'k' ? 'leaf' : 'white' }); }); return b; }));
  const mineC = Object.keys(st.owned).filter(k => k.startsWith('p-c-#')).map(k => k.slice(4)).filter(isColor); if (isColor(draft[slot]) && !mineC.includes(draft[slot])) mineC.push(draft[slot]);
  const C = Object.keys(PARTS.c), own = el('input'); own.type = 'color'; own.value = colorOf(draft[slot])[2]; own.dataset.p = 'own'; own.addEventListener('change', () => pick({ [slot]: own.value.toLowerCase() })); own.addEventListener('input', () => { draft[slot] = own.value.toLowerCase(); seePlanet(); });
  const mineL = el('label', 'dye', own, el('b', '', '직접 고르기')); const pay = el('small', 'pay'); pay.innerHTML = COIN; pay.append(String(CUSTOM)); mineL.append(pay);
  // 색을 고르는 창이 열려 있는 동안에는 다시 그리지 않는다
  if (document.activeElement?.dataset?.p === 'own' && document.activeElement.value !== colorOf(draft[slot])[2]) return;
  $('pParts').replaceChildren(
    box(pName.t, grid(...Object.keys(PARTS.t).map(x => card('t', x, draft.t === x, { t: x })))),
    box(pName.c, el('p', 'fine', '처음에는 한 가지 색입니다. 색을 더하려면 색 칸 값과 색 값이 함께 듭니다.'), tabs, ...(slot === 'c' ? [] : [(() => { const b = btn(`${SLOTS[slot]} 빼기`, () => { const o = slot === 'k' ? { k: '', m: '' } : { m: '' }; slot = 'c'; pick(o); }, 'off'); return b; })()]),
      el('h3', '', '기본색'), el('div', 'dyes', ...C.filter(x => !PARTS.c[x][3]).map(paint)), el('h3', '', '직접 고른 색'), el('div', 'dyes', mineL, ...mineC.map(paint)), el('h3', '', '특별한 색'), el('div', 'dyes', ...C.filter(x => PARTS.c[x][3]).map(paint))),
    box(pName.s, grid(...Object.keys(PARTS.s).map(x => card('s', x, draft.s === x, { s: x })))),
    box(pName.r, grid(...Object.keys(PARTS.r).map(x => card('r', x, draft.r === x, { r: x })))),
    box(pName.d, el('p', 'fine', '여러 개를 함께 고를 수 있습니다.'), grid(...Object.keys(PARTS.d).map(x => card('d', x, draft.d.includes(x), { d: draft.d.includes(x) ? draft.d.filter(k => k !== x) : [...draft.d, x] })))));
  const label = id => { const [, s, x] = id.split('-'); return s === 'c' ? (isColor(x) ? '직접 고른 색 ' + x : colorOf(x)[0] + ' 색') : PARTS[s][x][0]; };
  $('pBill').replaceChildren(...need.map(id => el('li', '', el('span', '', label(id)), el('b', '', String(partPrice(id))))));
  $('pMake').disabled = sum > c || made; $('pMake').textContent = made ? '지금 내 행성입니다' : sum ? `${sum}코인으로 만들기` : P[pAt] ? '이대로 바꾸기' : '이대로 만들기'; $('pNeed').textContent = sum > c ? `${sum - c}코인이 모자랍니다. 공부 1분에 1코인이 쌓입니다.` : '';
  if (foc) $('planet').querySelector(`[data-p="${CSS.escape(foc)}"]`)?.focus({ preventScroll: true });
}
$('pName').addEventListener('input', () => { pKey = ''; planet(); });
$('pMix').addEventListener('click', () => { const any = (s, f = () => true) => { const k = Object.keys(PARTS[s]).filter(f); return k[Math.floor(Math.random() * k.length)]; }, two = Math.random() > .2; slot = 'c'; draft = cleanPlanet({ name: draft.name, t: any('t'), c: any('c'), k: two ? any('c') : '', m: two && Math.random() > .5 ? any('c') : '', s: any('s'), r: any('r'), d: Object.keys(PARTS.d).filter(() => Math.random() < .25) }); pKey = ''; planet(); seePlanet(); });
$('pMake').addEventListener('click', () => {
  const p = cleanPlanet({ ...draft, name: $('pName').value }), need = missing(p, st.owned, pAt); if (need.reduce((s, k) => s + partPrice(k), 0) > coins()) return;
  const was = stage(), P = cleanPlanets(st.planets), first = !P[pAt]; for (const k of need) st.owned[k] = { on: true }; P[pAt] = p; st.planets = P; draft = { ...p, d: [...p.d] }; save(); last = -1; pKey = ''; furnish(); tick(); planet();
  toast(first ? '행성을 만들었습니다! 우주에서 끌어서 옮길 수 있습니다. ' : '행성을 바꿨습니다. ', ...(st.look.world === 'space' ? [] : [btn('우주 테마로 보기', () => { goWorld('space'); location.hash = 'clock'; })])); if (need.length) grown(was);
});

$('pFirst').addEventListener('click', () => { const P = cleanPlanets(st.planets), [p] = P.splice(pAt, 1); if (!p) return; st.planets = [p, ...P]; save(); furnish(); load(0); toast('이제 이 행성에서 출발합니다.'); });

// ── 화면 이동과 시작 ──
function route() {
  const h = location.hash.slice(1), s = SHOPS[h] ? (st.pet ? 'shop' : '') : PAGES.includes(h) && !(h === 'room' && !C.room) && !(h === 'visit' && !guest) ? h : '';
  for (const k of ['shop', ...PAGES]) $(k).hidden = k !== s;
  $('clock').inert = !!s || !!nap; if (s !== 'nap' && hearing) { bell.hush(); hearing = ''; } if (s !== 'sound' && playing2) { bell.hush(); playing2 = ''; } bellKey = ''; pop(); shopKey = ''; last = -1; tick();
  if (s === 'room') { tileKey = ''; tiles(); }
  if (s === 'nap') { napKey = ''; napPage(); }
  if (s === 'me') readPres();
  if (s === 'rank') showRank(); if (s === 'visit') visit(); else { guest = null; $('visitBox').replaceChildren(); }
  if (s === 'theme') { themeKey = ''; themes(); } else $('themeForm').hidden = true;
  if (s === 'planet') openPlanet(); else clearInterval(spinT);
  if (s === 'timer') systems(); else $('sysForm').hidden = true;
  if (s) $(s).scrollTop = 0;
  if (s && !$('tour').hidden) tourEnd();
  const b = $(s || 'clock').querySelector('.buddy'); if (b) b.style.setProperty('--px', stage() > 1 ? '1.5px' : '2px'); if (b) b.innerHTML = st.pet?.breed ? petPx({ ...petView(), pose: s === 'rank' ? 'happy' : 'sit' }) : '';
}
for (const k of ['me', 'sound', 'timer', 'rank', 'theme', 'nap']) $(k).querySelector('nav').after(el('div', 'buddy'));
addEventListener('hashchange', route);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || nap || $('dlg').open || $('cam').open) return;
  if (!$('tour').hidden) return tourEnd();
  if (Object.values(pops).some(k => !$(k).hidden)) pop(); else if (location.hash) location.hash = location.hash === '#visit' ? 'rank' : 'clock';
});

furnish(); tick(); route(); changed(); look(outside); loadWeather();
setInterval(tick, 200);
setInterval(() => loadWeather(), 60000);
document.addEventListener('visibilitychange', () => { tick(); if (!document.hidden) { share(true); loadWeather(); } sendRanks(); });
start({
  changed() {
    changed(); offerAdd(); last = -1; tick();
    if (pendingRoom === null && !C.room && C.rooms.length && !changed.once) { changed.once = true; let r; try { r = localStorage.getItem('study-clock-room'); } catch {} if (C.rooms.some(x => x.id === r)) { openRoom(r); shared = ''; share(); changed(); if (location.hash === '#room') route(); } }
    if (pendingRoom && C.rooms.some(r => r.id === pendingRoom)) enter(pendingRoom);
  }, onUser, onState, onError: toast,
}).catch(() => toast('서버에 연결하지 못했습니다. 이 기기의 기록으로 계속합니다.'));
document.body.classList.toggle('solo', C.solo);
if (!C.solo && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
