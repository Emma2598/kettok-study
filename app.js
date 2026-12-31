import { sunAt } from './sun.js';
import { attendance, BASE, build, cleanSystem, hm, LIMIT, minutes, summary, BONUS, DAILY, EVERY, HUES, PER_COIN, RESET, p2, nowAt, study, at, palette, blank, clone, same, merge, homeOf, wearOf, safeScreen } from './core.js';
import { BREEDS, breedsOf, cleanLook, eyeName, randomEye } from './breeds.js';
import { CARE, GOODS, KIND, STAGES, goodsFor, stageOf } from './pet.js';
import { UNIT, itemPx, petPx } from './pixel.js';
import { Scene, put, yFrom } from './scene.js';
import { BELLS, MAX, bell } from './bell.js';
import { findRegion, readWeather, Sky } from './weather.js';
import { C, me, start, why, need, signUp, signIn, signOut, loginId, saveProfile, saveState, sendScreen, askFriend, acceptFriend, dropRequest, unfriend, makeRoom, joinRoom, declineRoom, inviteTo, leaveRoom, renameRoom, openRoom, removeAccount, cleanId, findId } from './cloud.js';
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
function save() { clearTimeout(soonT); st.at = Date.now(); local(); push(); share(); }
const saveSoon = () => { st.at = Date.now(); local(); clearTimeout(soonT); soonT = setTimeout(save, 1500); };   // 쓰다듬기처럼 잦은 변화는 모아서
st = read(KEY()) || blank();

let day = '', v = null, last = -1;
const planOf = d => d.plan || BASE;
const chosen = () => { const s = st.systems[st.sys]; return s && !s.del ? cleanSystem({ ...s, id: st.sys }) : { ...BASE }; };
const today = () => st.days[day] || { log: [], ok: true };
function openDay() {
  let ch = false;
  for (const d of Object.keys(st.days)) if (d < day) { st.bank[d] = Math.max(st.bank[d] || 0, study(st.days[d].log, 86400 + RESET, planOf(st.days[d])).sum); delete st.days[d]; ch = true; }
  if (!st.days[day]) {
    const plan = { ...chosen(), from: 0, base: 0, anchor: null };
    st.days[day] = { log: [], plan, ok: (!plan.def && !plan.start) || study([], nowAt().t, plan).sum < 60 }; ch = true;
    for (const k in st.todos) { const x = st.todos[k]; if ((x.del || x.done) && Date.now() - x.at > 30 * 86400000) delete st.todos[k]; }
  }
  if (ch) { local(); push(); share(); }
}
function onUser(uid) {
  who = uid; synced = false; st = read(KEY()) || blank();
  clearTimeout(soonT); day = ''; last = -1; painted = ''; seen = null; loadWeather(); tick(); furnish();
}
function onState(remote, cached, pending) {
  if (pending || (cached && !remote)) return;
  if (remote) st = merge(st, { ...blank(), ...clone(remote) });
  else {   // 새 계정: 로그인 전에 이 기기에서 쌓은 기록을 옮겨 온다
    const guest = read('study-clock');
    if (guest) { st = merge(st, guest); try { localStorage.removeItem('study-clock'); } catch {} }
  }
  if (!cached) synced = true;
  openDay(); local();
  if (synced && (!remote || !same(st, { ...blank(), ...remote }))) push();
  last = -1; loadWeather(); tick(); if (!drag) furnish(); share();
}

// ── 시계 ──
const total = o => Object.values(o).reduce((a, b) => a + b, 0);
const spent = () => Object.keys(st.owned).reduce((s, k) => s + (GOODS[k]?.price || 0), 0) + Object.keys(st.bought).reduce((s, k) => s + (GOODS[k]?.price || 0) * st.bought[k], 0);
const earned = () => total(st.bank) + (v ? v.sum : 0);
const coins = () => Math.max(0, Math.floor(earned() / PER_COIN) + attendance(st.attend, day).coins - spent());
function press(k) {
  tick();
  const { t } = nowAt(), log = today().log;
  if (k === 'skip' && (v.idle || (v.kind === 'end' && v.flex))) {   // 누를 때 시작하는 시간표를 시작하거나 한 번 더
    const d = today(); d.plan = { ...planOf(d), base: v.sum, from: t, anchor: t }; log.length = 0;
  } else if (k === 'undo') log.pop();
  else if (k === 'play') log.push({ t, k: v.on ? 'pause' : 'resume' });
  else if (k === 'stop' && v.kind === 'class') log.push({ t, k, i: v.i });
  else if (k === 'skip' && v.kind === 'rest') log.push({ t, k, i: v.next });
  else if (k === 'fresh') log.push({ t, k });
  if (k === 'fresh' || k === 'yes') today().ok = true;
  scene.busy = 0; save(); last = -1; tick();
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
addEventListener('resize', () => { fit(); tileKey = ''; });
// 창문을 누르면 물이 차오르는 바깥 화면, 다시 누르면 방
let outside = false; try { outside = localStorage.getItem('study-clock-view') === 'out'; } catch {}
function look(on) {
  outside = on; try { localStorage.setItem('study-clock-view', on ? 'out' : 'room'); } catch {}
  document.body.classList.toggle('outdoors', on); sky.show(!on); out.show(on); fit(); last = -1; tick();
}
scene.q('.window').addEventListener('click', () => { look(true); scene.q('.peek').focus({ preventScroll: true }); });
scene.q('.peek').addEventListener('click', () => { look(false); scene.q('.window').focus({ preventScroll: true }); });
scene.q('.sign').addEventListener('click', async () => {
  const i = el('input'); i.maxLength = 12; i.value = homeOf(st).name; i.setAttribute('aria-label', '공부방 이름');
  setTimeout(() => i.select());
  if (await confirmBox('공부방 이름을 지어 주세요.', '저장', [i])) { st.home.name = i.value.trim().slice(0, 12); save(); last = -1; tick(); }
});
const furnish = () => scene.furnish(homeOf(st));
const points = () => total(st.love) + Math.floor(spent() / CARE.gift);   // 함께 논 점수 + 가게에서 쓴 코인
const stage = () => stageOf(points());
const petView = () => st.pet && { ...cleanLook(st.pet), name: st.pet.name, stage: stage(), wear: wearOf(st), seed: String(st.pet.born) };

let painted = '', playing = null, shopKey = '';
function paint() {
  const key = st.look.hue + st.look.mode + (v.kind === 'class' ? v.i : 'r');
  if (key === painted) return;
  painted = key;
  const c = palette(st.look, v);
  for (const k in c) $('clock').style.setProperty(k === 'ink' ? '--tint' : '--' + k, c[k]);
  document.body.classList.toggle('dark', st.look.mode === 'dark');
  out.tint = c; if (out.dark !== (st.look.mode === 'dark')) { out.dark = st.look.mode === 'dark'; out.fill(); out.sunKey = ''; }
  for (const b of all('#hues button')) b.setAttribute('aria-pressed', b.dataset.h === st.look.hue);
  for (const b of all('#modes button')) b.setAttribute('aria-pressed', b.dataset.m === st.look.mode);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', c.base);
}
let was = null;
function tick() {
  const n = nowAt();
  if (n.day !== day) { day = n.day; openDay(); last = -1; }
  if (n.t === last) return;
  last = n.t;
  v = at(today().log, n.t, planOf(today()));
  bell.use(st.bell); bell.arm(v.ends == null ? null : v.ends - n.t - Date.now() % 1000 / 1000);
  if (was && was.day === day && was.v.ends != null && n.t >= was.v.ends && n.t - was.v.ends < 4) ring2(was.v);
  was = { day, v };
  $('total').innerHTML = digits(v.show);
  $('total').setAttribute('aria-label', (v.kind === 'end' ? '오늘 총 공부 시간 ' : '이번 교시 공부 시간 ') + (v.show >= 3600 ? Math.floor(v.show / 3600) + '시간 ' : '') + Math.floor(v.show / 60) % 60 + '분');
  $('total').classList.toggle('long', v.show >= 36000);
  $('name').textContent = v.name; $('time').textContent = v.time;
  document.body.classList.toggle('off', !v.on && v.kind !== 'end');
  document.body.classList.toggle('free', v.kind !== 'class');
  if (playing !== v.on) { playing = v.on; for (const b of all('.play')) { b.innerHTML = v.on ? PAUSE : PLAY; b.title = v.on ? '일시 정지' : '다시 시작'; b.setAttribute('aria-label', b.title); } }
  for (const b of all('.play')) b.hidden = !(v.kind === 'class' || (v.kind === 'rest' && !v.on));
  for (const b of all('.skip')) { b.hidden = !(v.kind === 'rest' || (v.kind === 'end' && v.flex)); b.lastElementChild.textContent = v.kind === 'end' ? '한 번 더' : '지금 시작'; }
  document.querySelector('[data-press=stop]').hidden = v.kind !== 'class';
  document.querySelector('[data-press=undo]').disabled = !today().log.length;
  $('ask').hidden = today().ok || !st.pet;
  $('join').hidden = !(C.enabled && C.ready && !C.uid);
  if (!today().ok) { const m = Math.floor(v.sum / 60); $('askt').textContent = `시간표대로 지나간 ${m >= 60 ? Math.floor(m / 60) + '시간 ' : ''}${m % 60}분도 공부한 시간으로 넣을까요?`; }
  const c = coins();
  for (const e of all('.coins')) e.textContent = c;
  $('purse').setAttribute('aria-label', c + '코인, 출석과 코인 보기');
  $('gauge').setAttribute('y', 11 - Math.round(10 * (earned() % PER_COIN) / PER_COIN));
  paint(); checkIn(); petBar(); tray(); shop(); showAdopt(); bells();
  scene.tick(v, n.t, petView());
  out.level = v.level; scene.q('.sign').textContent = homeOf(st).name; scene.q('.sign').hidden = !st.pet;
  sunlight(); wall(n);
  if (!$('room').hidden) tiles();
}

// ── 종소리 ── 교시와 쉬는 시간이 끝날 때 울린다
function ring2(p) {
  const t = p.kind === 'class' ? `${p.name}가 끝났습니다. ${v.kind === 'end' ? '오늘 공부를 모두 마쳤습니다.' : v.name + '입니다.'}` : `${v.kind === 'class' ? v.name + '를 시작합니다.' : `${p.name}이 끝났습니다. ${v.name}입니다.`}`;
  toast(t, ...(st.bell.id === 'mine' && bell.file ? [btn('종 끄기', () => { bell.hush(); $('toast').hidden = true; })] : []));
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then(s => s.showNotification('케똑스터디', { body: t, icon: 'icons/icon-192.png', tag: 'bell' })).catch(() => {});
}
const unlock = () => bell.unlock().then(ok => { if (ok) { last = -1; tick(); } });
for (const k of ['pointerdown', 'keydown']) document.addEventListener(k, () => { if (!bell.ready) unlock(); }, true);
const bellName = id => id === 'none' ? '소리 없음' : id === 'mine' ? bell.file || '내 파일' : BELLS[id]?.[0] || '';
let bellKey = '', playing2 = '';
function bells() {
  $('bellNow').textContent = bellName(st.bell.id);
  $('mute').hidden = bell.ready || st.bell.id === 'none' || !st.pet;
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
    const c = el('input'), li = el('li', x.done ? 'done' : '', el('label', '', c, el('span', '', x.t))); li.dataset.id = id; c.type = 'checkbox'; c.checked = !!x.done;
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
  const base = v.sum; st.sys = id; d.plan = { ...chosen(), from: t, base, anchor: null }; d.log = []; d.ok = true;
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
  if (document.querySelector('dialog[open]')) { if (fresh) attendT = setTimeout(() => showAttend(true), 3000); return; }
  const a = attendance(st.attend, day), n = a.streak, cyc = Math.floor(Math.max(0, n - 1) / EVERY), left = EVERY - n % EVERY, next = Math.floor(n / EVERY) + 1, bonus = a.gain - DAILY;
  $('attendT').textContent = n > 1 ? `${n}일 연속 출석` : '오늘 출석';
  $('attendGain').textContent = a.gain ? (fresh ? '' : '오늘 받은 코인 ') + `+${a.gain}코인` : '펫을 데려오면 출석이 시작됩니다';
  $('attendWhy').textContent = bonus > 0 ? `출석 ${DAILY}코인에 ${n}일 연속 보너스 ${bonus}코인을 더했습니다.` : '';
  $('stamps').innerHTML = Array.from({ length: EVERY }, (_, i) => { const d = cyc * EVERY + i + 1; return `<li class="${d <= n ? 'got' : ''}${d === n && fresh ? ' new' : ''}"><i></i><span>${d}일</span><small>+${DAILY + (d % EVERY ? 0 : d / EVERY * BONUS)}</small></li>`; }).join('');
  $('attendNext').textContent = `${left}일 더 이어서 출석하면 보너스 ${next * BONUS}코인을 받습니다. 하루를 빠뜨리면 1일째부터 다시 셉니다.`;
  $('attend').showModal();
}
$('purse').addEventListener('click', () => showAttend(false));

// ── 펫 데려오기 ──
const adoptable = () => !st.pet?.breed && usable();   // 품종이 생기기 전에 데려온 펫은 품종만 다시 고른다
let kind = 'dog', breed = 'frenchie', coat = 0, adoptKey = '';
function showAdopt() {
  const on = adoptable() && !VIEWS.includes(location.hash.slice(1));
  $('adopt').hidden = !on; if (on) $('clock').inert = true; else if (['shop', 'me', 'room', 'sound', 'timer'].every(k => $(k).hidden)) $('clock').inert = false;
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
  st.pet = { ...(old || { name, born: Date.now() }), kind, breed, coat, eye }; save(); last = -1; scene.key = ''; tick(); furnish();
  scene.act({ act: 'sit', x: 50, y: .48, then: () => scene.heart(4) }, 5000);
  toast(old ? `${name}의 눈은 ${eyeName(eye)}입니다.` : `${name}의 눈은 ${eyeName(eye)}입니다. 우리 집에 온 걸 환영해! 밥그릇, 방석, 옷장을 누르면 가게가 열리고, 끌면 자리를 옮길 수 있습니다.`);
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
const VIEWS = ['food', 'bed', 'closet', 'me', 'room', 'sound', 'timer'];
let drag = null, moved = false;
const OPEN = { food: 'food', bed: 'bed', wardrobe: 'closet' };
const where = id => st.owned[id] || (st.home[id] ||= {});
const settle = (id, p) => { Object.assign(where(id), p); furnish(); scene.key = scene.key === 'bed' && id === 'bed' ? '' : scene.key; save(); last = -1; };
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
  const id = t.dataset.id;
  if (OPEN[id]) { if (st.pet) location.hash = OPEN[id]; else toast(C.enabled && !C.uid ? '계정을 만들고 펫을 데려오면 가게를 쓸 수 있습니다.' : '펫을 먼저 데려와 주세요.'); }
  else if (id === 'water') { const h = homeOf(st).water; if (care() && st.pet) scene.act({ act: 'eat', x: h.x, y: h.y, bowl: true }, 4000); }
  else toy(id);
});
$('home').addEventListener('keydown', e => {
  const t = e.target.closest('.thing'), d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -.06], ArrowDown: [0, .06] }[e.key]; if (!t || !d) return;
  e.preventDefault(); const h = homeOf(st), id = t.dataset.id, p = h[id] || h.toys.find(x => x.id === id);
  settle(id, { x: Math.min(96, Math.max(4, p.x + d[0])), y: Math.min(1, Math.max(0, +(p.y + d[1]).toFixed(2))) });
  $('home').querySelector(`[data-id="${id}"]`)?.focus();
});

// ── 가게 ── 밥그릇은 간식, 방석은 집과 장난감, 옷장은 옷과 장신구
const SHOPS = {
  food: ['간식 가게', () => '기본 사료는 쉬는 시간마다 그릇에 채워져 알아서 먹습니다. 간식은 쉬는 시간에 세 번까지 줄 수 있습니다.', [['', 'snack']]],
  bed: ['집과 장난감 가게', () => `${KIND[st.pet.kind]} 전용입니다. 집은 하나만 놓을 수 있고, 장난감은 여러 개 꺼내 둘 수 있습니다.`, [['집', 'home'], ['장난감', 'toy']]],
  closet: ['옷장', () => `${KIND[st.pet.kind]} 전용 옷과 장신구입니다. 머리, 눈, 목, 몸에 하나씩 입힐 수 있습니다.`, [['', 'wear']]],
};
function shop() {
  const w = location.hash.slice(1), S = SHOPS[w]; if (!S || !st.pet) return;
  const c = coins(), k = st.pet.kind, key = JSON.stringify([w, c, st.owned, st.bought, st.used, st.pet, stage(), v.kind === 'class', today().care?.snack]); if (key === shopKey) return; shopKey = key;
  const focus = document.activeElement?.dataset?.buy;
  $('shoph').textContent = S[0]; $('shopLead').textContent = S[1]();
  const pic = id => { const g = GOODS[id]; return g.type === 'wear' ? petPx({ ...cleanLook(st.pet), stage: Math.max(1, stage()), pose: g.slot === 'body' ? 'walk' : 'sit', wear: [id] }) : itemPx(id); };
  const buy = (id, cls = 'main') => `<button type="button" class="${c >= GOODS[id].price ? cls : ''}" data-buy="${id}"${c < GOODS[id].price ? ' disabled' : ''} aria-label="${GOODS[id].name} ${GOODS[id].price}코인에 사기">${COIN}${GOODS[id].price}</button>`;
  const card = id => {
    const g = GOODS[id], o = st.owned[id], n = left(id);
    const b = g.type === 'snack' ? `<div class="row">${buy(id, n ? '' : 'main')}<button type="button" data-give="${id}"${n && v.kind !== 'class' ? '' : ' disabled'} class="${n && v.kind !== 'class' ? 'main' : ''}">주기</button></div>`
      : !o ? buy(id) : `<button type="button" data-use="${id}">${g.type === 'wear' ? (o.on ? '벗기' : '입히기') : g.type === 'home' ? (o.on ? '방석으로 바꾸기' : '놓기') : o.on ? '넣어 두기' : '꺼내기'}</button>`;
    return `<li><figure class="${g.type}">${pic(id)}${g.type === 'snack' && n ? `<b>${n}개</b>` : ''}</figure><h3>${g.name}</h3>${b}</li>`;
  };
  $('fitting').hidden = w !== 'closet'; if (w === 'closet') $('fitting').innerHTML = petPx({ ...petView(), pose: 'happy' });
  $('goods').innerHTML = S[2].map(([t, type]) => `${t ? `<h2>${t}</h2>` : ''}<ul>${goodsFor(k, type).map(card).join('')}</ul>`).join('');
  if (focus) $('goods').querySelector(`[data-buy="${focus}"],[data-use="${focus}"]`)?.focus();
}
const SPOTS = [[62, .5], [22, .52], [72, .66], [32, .68]];
$('goods').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.give) return give(b.dataset.give);
  const id = b.dataset.buy || b.dataset.use, g = GOODS[id], o = st.owned[id];
  const alone = () => { for (const k in st.owned) if (k !== id && k[0] === id[0] && GOODS[k]?.type === g.type && (g.type === 'home' || GOODS[k].slot === g.slot)) st.owned[k].on = false; };
  if (b.dataset.use) { if (!o) return; o.on = !o.on; if (o.on && g.type !== 'toy') alone(); }
  else {
    if (coins() < g.price) return;
    const was = stage();
    if (g.type === 'snack') st.bought[id] = (st.bought[id] || 0) + 1;
    else { const n = Object.keys(st.owned).filter(k => GOODS[k]?.type === 'toy').length; st.owned[id] = { on: true, ...(g.type === 'toy' ? { x: SPOTS[n % 4][0], y: SPOTS[n % 4][1] } : {}) }; if (g.type !== 'toy') alone(); }
    toast(g.type === 'snack' ? `${g.name}을 샀습니다. 쉬는 시간에 주세요.`.replace(/([가-힣])을 샀/, (_, x) => x + ((x.charCodeAt(0) - 0xac00) % 28 ? '을' : '를') + ' 샀') : g.type === 'wear' ? '바로 입혔습니다.' : '방에 놓았습니다. 끌어서 옮길 수 있습니다.');
    grown(was);
  }
  save(); furnish(); if (scene.key === 'bed') scene.key = ''; last = -1; tick();
});

// ── 색과 모드 ──
$('hues').innerHTML = Object.entries(HUES).map(([k, [name, h, c]]) => `<button type="button" data-h="${k}"><b style="background:oklch(.8 ${.1 * c} ${h})"></b>${name}</button>`).join('');
const pops = { lookBtn: 'look', wxBtn: 'wx', petBtn: 'petPop' };
const pop = (b, on) => { for (const k in pops) { const o = k === b && on; $(pops[k]).hidden = !o; $(k).setAttribute('aria-expanded', o); } };
for (const k in pops) $(k).addEventListener('click', () => pop(k, $(pops[k]).hidden));
$('look').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.h) st.look.hue = b.dataset.h; else st.look.mode = b.dataset.m;
  save(); paint();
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
  $('signed-in').hidden = !p; $('signed-out').hidden = on;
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
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then(s => s.showNotification('케똑스터디', { body: nameOf(u) + t, icon: 'icons/icon-192.png', tag: id })).catch(() => {});
  }
}
function profile(p) {
  $('notify').hidden = !('Notification' in window) || Notification.permission !== 'default';
  const key = JSON.stringify([C.uid, p, C.incoming, C.outgoing, C.friends, C.rooms, C.invites, [...C.people]]);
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
    ...C.friends.map(u => el('li', '', faceOf(C.people.get(u)), el('p', '', nameOf(u), el('small', '', idOf(u))), btn('친구 끊기', async () => { if (await confirmBox(`${nameOf(u)}님과 친구를 끊을까요?`, '끊기')) await unfriend(u); }))),
    ...C.outgoing.map(r => el('li', '', faceOf(C.people.get(r.to)), el('p', '', nameOf(r.to), el('small', '', '수락을 기다리는 중')), btn('요청 취소', () => dropRequest(r)))),
    ...(C.friends.length + C.outgoing.length ? [] : [el('li', 'none', '아직 친구가 없습니다. QR 코드를 보여 주거나 아이디를 알려 주세요.')]));
  $('rooms').replaceChildren(
    ...C.rooms.map(r => el('li', '', el('p', '', r.name, el('small', '', `${r.members.map(nameOf).join(', ')} (${r.members.length}/${r.max}명)`)), btn('들어가기', () => enter(r.id), 'main'), btn('나가기', () => quit(r)))),
    ...(C.rooms.length ? [] : [el('li', 'none', '참여 중인 룸이 없습니다.')]));
  $('roomForm').hidden = false;
  const crowd = [...new Set([...C.friends, ...guests])];
  for (const u of [...picked]) if (!crowd.includes(u)) picked.delete(u);
  $('picks').replaceChildren(...crowd.map(u => { const c = el('input'); c.type = 'checkbox'; c.checked = picked.has(u); c.addEventListener('change', () => c.checked ? picked.add(u) : picked.delete(u)); return el('label', '', c, faceOf(C.people.get(u)), nameOf(u) + ' ' + idOf(u)); }));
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
    const k = KEY(); await run(async () => { await removeAccount(i.value); try { localStorage.removeItem(k); } catch {} return '계정을 삭제했습니다.'; });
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
      const t = el('div', 'tile'), box = el('div', 'scene'), sc = new Scene(box, false), d = el('p', 'digits'), what = el('p', 'what'), state = el('span', 'state'), f = el('span', 'face'), n = el('span');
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

// ── 화면 이동과 시작 ──
function route() {
  const h = location.hash.slice(1), s = SHOPS[h] ? (st.pet ? 'shop' : '') : ['me', 'room', 'sound', 'timer'].includes(h) && !(h === 'room' && !C.room) ? h : '';
  for (const k of ['shop', 'me', 'room', 'sound', 'timer']) $(k).hidden = k !== s;
  $('clock').inert = !!s; if (s !== 'sound' && playing2) { bell.hush(); playing2 = ''; } bellKey = ''; pop(); shopKey = ''; last = -1; tick();
  if (s === 'room') { tileKey = ''; tiles(); }
  if (s === 'timer') systems(); else $('sysForm').hidden = true;
  if (s) $(s).scrollTop = 0;
}
addEventListener('hashchange', route);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || $('dlg').open || $('cam').open) return;
  if (Object.values(pops).some(k => !$(k).hidden)) pop(); else if (location.hash) location.hash = 'clock';
});

furnish(); tick(); route(); changed(); look(outside); loadWeather();
setInterval(tick, 200);
setInterval(() => loadWeather(), 60000);
document.addEventListener('visibilitychange', () => { tick(); if (!document.hidden) { share(true); loadWeather(); } });
start({
  changed() {
    changed(); offerAdd(); last = -1; tick();
    if (pendingRoom === null && !C.room && C.rooms.length && !changed.once) { changed.once = true; let r; try { r = localStorage.getItem('study-clock-room'); } catch {} if (C.rooms.some(x => x.id === r)) { openRoom(r); shared = ''; share(); changed(); if (location.hash === '#room') route(); } }
    if (pendingRoom && C.rooms.some(r => r.id === pendingRoom)) enter(pendingRoom);
  }, onUser, onState, onError: toast,
}).catch(() => toast('서버에 연결하지 못했습니다. 이 기기의 기록으로 계속합니다.'));
document.body.classList.toggle('solo', C.solo);
if (!C.solo && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
