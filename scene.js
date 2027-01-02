// 방 한 칸: 벽, 바닥, 가구, 펫. 내 방과 룸에 있는 친구의 방을 같은 코드로 그린다
import { FURN, GOODS, plan } from './pet.js';
const bedOf = id => id === 'bed' ? FURN.bed : GOODS[id];
import { dark, dusk, skyBands, sunAt } from './sun.js';
import { World, cleanWorld } from './world.js';
import { UNIT, itemPx, petPx, petW, reach, warm } from './pixel.js';

const top = y => 67 + y * 27, z = y => 10 + Math.round(y * 100);
const thing = (id, f, p, mine, label) => `<${mine ? 'button type="button"' : 'div'} class="thing t-${id}" data-id="${id}"${mine ? ` aria-label="${label}"` : ''} style="--w:${f.w};left:${p.x}%;top:${top(p.y)}%;z-index:${z(p.y)}">${itemPx(id)}</${mine ? 'button' : 'div'}>`;
const OPENS = { wardrobe: '옷장, 누르면 옷과 장신구 가게', food: '밥그릇, 누르면 간식 가게', bed: '펫의 자리, 누르면 집과 장난감 가게', water: '물그릇' };

export class Scene {
  constructor(root, mine) {
    this.root = root; this.mine = mine; this.busy = 0; this.key = ''; this.pose = ''; this.at = null;
    root.innerHTML = `<div class="wall"><div class="paint"></div>${mine ? '' : '<div class="window"><i></i></div>'}</div><div class="floor"></div>${mine ? '<button type="button" class="window" aria-label="창밖 보기"><canvas class="sky"></canvas><i></i></button><button type="button" class="sign raw" title="공부방 이름 바꾸기"></button><button type="button" class="wallclock" title="시간표 바꾸기"><canvas width="23" height="23"></canvas></button><button type="button" class="cal" title="할 일 보기"><span class="cm"></span><b class="cd"></b><span class="cw"></span><em class="ct"></em></button>' : ''}<div class="glow"><i></i></div><div class="things"></div><div class="pet"${mine ? ' role="button" tabindex="0"' : ''} hidden><div class="turn"></div><div class="hit"></div></div>${mine ? '<canvas class="sea" aria-hidden="true"></canvas><button type="button" class="peek" aria-label="방으로 돌아가기" title="방으로"><span class="in"></span><i></i></button>' : ''}`;
    root.insertAdjacentHTML('beforeend', '<canvas class="world" aria-hidden="true"></canvas>');
    this.q = c => root.querySelector(c); this.world = new World(this.q('.world')); this.world.mine = mine;
    this.el = this.q('.pet'); this.turn = this.q('.turn');
  }
  // 가구 다시 놓기
  furnish(home) {
    this.home = home;
    const key = JSON.stringify(home); if (key === this.fkey) return; this.fkey = key;
    const m = this.mine;
    this.q('.things').innerHTML = ['wardrobe', 'food', 'water'].map(k => thing(k, FURN[k], home[k], m, OPENS[k])).join('')
      + home.beds.map(b => thing(b.id, bedOf(b.id), b, m, b.id === 'bed' ? OPENS.bed : bedOf(b.id).name + ', 누르면 집과 장난감 가게')).join('') + home.toys.map(t => thing(t.id, GOODS[t.id], t, m, GOODS[t.id].name + ', 쉬는 시간에 누르면 놀아 주기')).join('');
    this.away();
  }
  // pet: {kind, coat, name, stage, wear, seed}
  // 해 높이에 맞춰 방에 드는 빛을 바꾼다. 친구 방은 창밖 하늘도 여기서 칠한다
  sky(sun) {
    const k = Math.round(sun.alt * 4) + (sun.ha > 0 ? 'p' : 'a'); if (k === this.sunKey) return; this.sunKey = k;
    const u = dusk(sun.alt), n = dark(sun.alt), g = this.q('.glow').style; g.setProperty('--dusk', u.toFixed(2)); g.setProperty('--dark', n.toFixed(2)); g.setProperty('--warm', sun.ha > 0 ? '255,138,66' : '255,176,140');
    if (!this.mine) { const b = skyBands(sun); this.q('.window').style.setProperty('--sky', `linear-gradient(${b[0]} 25%,${b[1]} 0 50%,${b[2]} 0 75%,${b[3]} 0)`); }
  }
  tick(v, t, pet, tz) {
    this.q('.paint').style.transform = `translateY(${(92 - v.level * 88).toFixed(2)}%)`;
    this.root.classList.toggle('fed', v.kind !== 'class');
    if (!this.mine) this.sky(sunAt(37, -(tz ?? new Date().getTimezoneOffset()) / 4));
    const w = cleanWorld(this.home?.world); this.root.classList.toggle('worlded', !!w); this.root.parentElement?.classList.toggle('inworld', !!w); if (this.root.parentElement) this.root.parentElement.dataset.world = w; this.world.set(w, v, { planets: w === 'space' ? this.home.planets || [] : [], left: v.ends == null ? Infinity : v.ends - t, day: new Date().toDateString() });
    this.el.hidden = !pet; if (!pet) return;
    const look = JSON.stringify([pet.kind, pet.coat, pet.stage, pet.wear]);
    if (look !== this.look) { this.look = look; this.pet = pet; this.el.style.setProperty('--w', (petW(pet.stage) / UNIT).toFixed(3)); if (this.pose) this.draw(this.pose, this.toy); if (this.mine) { warm(pet); this.q('.in').innerHTML = petPx({ ...pet, pose: 'sit' }); } }
    if (w || Date.now() < this.busy) return;
    this.go(plan(v, t, pet, this.home));
  }
  draw(pose, toy = '') {
    this.pose = pose; this.toy = toy; this.away(); this.turn.innerHTML = petPx({ ...this.pet, pose }); this.el.dataset.pose = pose;
  }
  away() { for (const e of this.root.querySelectorAll('.thing')) e.classList.toggle('gone', e.dataset.id === this.toy); }   // 갖고 노는 장난감은 펫 그림에 함께 그려진다
  spot(p) {
    // 밥 먹을 때는 그릇 왼쪽에, 장난감은 앞발 앞에 오도록 비켜 선다. 자리에서는 올라앉는다
    const w = +this.el.style.getPropertyValue('--w') || 1, bed = p.seat ? bedOf(p.bed) : null;
    let dx = p.bowl ? -.42 * w : p.toy ? -reach(this.pet.stage, p.toy) / UNIT : bed ? bed.dx ?? .07 : 0;   // 자는 그림은 머리가 왼쪽에 있어 조금 오른쪽에 눕힌다
    if (dx < 0 && !bed && p.x / 100 * this.root.clientWidth + (dx - .45 * w) * this.u() < 0) dx = -dx;   // 왼쪽이 좁으면 오른쪽에 선다
    return { x: p.x, y: Math.min(1, p.y + (p.seat ? .012 : 0)), dx, up: bed ? bed.seat : 0 };
  }
  go(p, now) {
    if (p.key === this.key && !now) return;
    const first = !this.at, s = this.spot(p); this.key = p.key;
    clearTimeout(this.timer);
    const from = this.at || s, u = this.u(), W = this.root.clientWidth || 1, dist = Math.hypot((s.x - from.x) / 100 * W + (s.dx - from.dx) * u, (s.y - from.y) * W * .3);
    this.at = s;
    const face = p.bowl || p.toy ? 1 : 0;
    const arrive = () => {
      if (face) this.face(s.dx > 0 ? -1 : 1); else if (p.seat) this.face(1);
      this.place(s, 0); this.draw(p.act === 'walk' ? 'sit' : p.toy ? 'play-' + p.toy : p.act, p.toy);
      if (p.x2 != null) this.timer = setTimeout(() => { if (this.key === p.key) { const q = { ...p, act: 'sit', x: p.x2, x2: null }; this.key = ''; this.go(q); } }, 7000);
      p.done?.();
    };
    if (first || dist < u * .12) { arrive(); return; }
    this.face((s.x - from.x) * W / 100 + (s.dx - from.dx) * u >= 0 ? 1 : -1);
    const ms = Math.max(500, dist / (u * (now ? 1.6 : p.bowl ? 1.1 : .62)) * 1000);
    from.up && this.place({ ...from, up: 0 }, 0);
    this.draw('walk'); this.el.offsetWidth; this.place({ ...s, up: 0 }, ms);
    this.timer = setTimeout(arrive, ms);
  }
  // 쓰다듬기, 간식, 장난감: 하던 일을 멈추고 ms 동안 그 행동을 한다
  act(p, ms) { this.busy = Date.now() + ms + 6000; this.go({ ...p, key: 'act' + Math.random(), done: () => { this.busy = Date.now() + ms; p.then?.(); } }, true); }
  hold(pose, ms) { this.busy = Date.now() + ms; if (this.pose !== pose) { clearTimeout(this.timer); this.stop(); this.draw(pose); } this.key = 'hold'; }
  stop() {   // 걷던 자리에서 멈춘다
    const r = this.el.getBoundingClientRect(), b = this.root.getBoundingClientRect(); if (!b.width) return;
    const x = (r.left + r.width / 2 - b.left) / b.width * 100, y = Math.min(1, Math.max(0, ((r.bottom - b.top) / b.height * 100 - 67) / 27));
    if (this.pose === 'walk') { this.at = { x, y, dx: 0, up: 0 }; this.place(this.at, 0); }
  }
  face(d) { this.turn.style.transform = d < 0 ? 'scaleX(-1)' : ''; }
  u() { return parseFloat(getComputedStyle(this.el).getPropertyValue('width')) / (+this.el.style.getPropertyValue('--w') || 1) || 100; }
  place(s, ms) {
    const e = this.el.style;
    const n = `${ms}ms steps(${Math.max(2, Math.round(ms / 70))})`; e.transition = ms ? `left ${n}, top ${n}, transform ${n}` : 'none';   // 도트가 한 칸씩 걷는 느낌
    e.left = s.x + '%'; e.top = top(s.y) + '%'; e.setProperty('--dx', s.dx); e.setProperty('--up', s.up); e.zIndex = z(s.y) + 1;
  }
  heart(n = 1, what = '♥') {
    for (let i = 0; i < n; i++) { const h = document.createElement('span'); h.className = 'heart' + (what === '★' ? ' star' : ''); h.textContent = what; h.style.left = 30 + Math.random() * 40 + '%'; h.style.animationDelay = i * .12 + 's'; this.el.append(h); setTimeout(() => h.remove(), 1700 + i * 120); }
  }
  // 간식이나 장난감을 앞에 보여 준다
  prop(html, ms) { const p = document.createElement('div'); p.className = 'prop'; p.innerHTML = html; this.turn.append(p); setTimeout(() => p.remove(), ms); }
}
export const yFrom = (py, h) => Math.min(1, Math.max(0, (py / h * 100 - 67) / 27));
export const put = (el, p) => { el.style.left = p.x + '%'; el.style.top = top(p.y) + '%'; el.style.zIndex = z(p.y); };
