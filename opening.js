// 여는 장면: 발바닥 스톱워치가 케똑스터디 글자를 하나씩 밟으며 뿅뿅 튀다가 바닥에 내려 데굴데굴 굴러 나간다. 앱을 새로 열 때 한 번만 나온다
const root = document.documentElement, box = document.getElementById('opening');
if (root.classList.contains('hi')) {
  let ko = true; try { ko = (localStorage.getItem('study-clock-lang') || 'ko') === 'ko'; } catch {}
  if (!ko) box.querySelector('p').replaceChildren(...[...'KETTOK'].map(c => Object.assign(document.createElement('b'), { textContent: c })));   // 한국어가 아니면 영어 글자로
  const L = [...box.querySelectorAll('b')], ball = box.querySelector('img'), dot = box.querySelector('i'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let over = false;
  const end = () => { if (over) return; over = true; try { sessionStorage.setItem('study-clock-hi', '1'); } catch {} box.classList.add('bye'); setTimeout(() => root.classList.remove('hi'), 320); };
  box.addEventListener('pointerdown', end); addEventListener('keydown', end, { once: true }); setTimeout(end, 7000);
  const ready = Promise.race([Promise.all([document.fonts.load('40px Galmuri', '케똑스터디KETTOK').catch(() => {}), ball.decode?.().catch(() => {})]), new Promise(r => setTimeout(r, 700))]);
  ready.then(() => {
    box.classList.add('go'); if (calm) return void setTimeout(end, 900);
    const w = ball.offsetWidth, h = ball.offsetHeight, at = L.map(e => e.getBoundingClientRect()), tall = at[0].height * .8, foot = at[0].top + at[0].height * .92, head = foot - tall, N = L.length, W = innerWidth, sin = Math.sin, pi = Math.PI;
    const room = W - at[N - 1].right > w * 1.15, land = room ? at[N - 1].right + w * .55 : at[N - 1].left - w * .1, base = room ? foot : foot + h * 1.08, X = at.map(r => r.left + r.width / 2), TOUCH = .13, HOP = .43, t0 = performance.now(), hit = L.map(() => -9), marks = new Set();
    // 밑변 가운데를 (x, y)에 두고, 기울이고, 납작하거나 길쭉하게. s가 1보다 작으면 눌린 것이고 부피는 그대로다
    const put = (x, y, s = 1, tilt = 0) => { ball.style.transform = `translate(${x - w / 2}px,${y - h}px) rotate(${tilt}deg) scale(${1 / Math.sqrt(s) ** 1.25},${s})`; };
    const shade = (x, y, low) => { const k = Math.max(.25, 1 - y / (tall * 2.6)); dot.style.transform = `translate(${x - w / 2}px,${(low ? base : foot) - 3}px) scale(${k},1)`; dot.style.opacity = .22 * k; };
    const pop = (x, y) => { for (let i = 0; i < 6; i++) { const e = document.createElement('s'), a = -pi * (.08 + i / 5 * .84), d = w * (.55 + i % 2 * .25); e.textContent = i % 2 ? '♥' : '★'; e.style.color = ['#ff8fb0', '#ffc44d', '#7fb8f5'][i % 3]; box.append(e); e.animate([{ transform: `translate(${x}px,${y}px) scale(.2)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d * .8}px) scale(1)`, opacity: 1, offset: .55 }, { transform: `translate(${x + Math.cos(a) * d * 1.15}px,${y + Math.sin(a) * d * .7}px) scale(.5)`, opacity: 0 }], { duration: 520, easing: 'ease-out' }).onfinish = () => e.remove(); } };
    // 장면: 떨어지기 → (눌림 → 튀기)를 글자마다 → 바닥에서 작게 두 번 뿅뿅 → 굴러가기
    const S = [{ d: .46, x1: X[0] - W * .12, x2: X[0], y1: -h * .3, y2: head, up: 0 }];
    for (let i = 0; i < N; i++) { S.push({ d: TOUCH, on: i, x1: X[i] }); S.push(i < N - 1 ? { d: HOP, x1: X[i], x2: X[i + 1], y1: head, y2: head, up: tall * 1.15 } : { d: .5, x1: X[i], x2: land, y1: head, y2: base, up: tall * 1.05 }); }
    S.push({ d: .12, floor: .62, x1: land }, { d: .3, x1: land, x2: land, y1: base, y2: base, up: tall * .5 }, { d: .1, floor: .76, x1: land }, { d: .2, x1: land, x2: land, y1: base, y2: base, up: tall * .2 }, { d: .16, floor: .86, x1: land }, { d: .9, roll: 1 });
    const frame = n => {
      if (over) return; const T = (n - t0) / 1000; let t = T, i = 0; while (i < S.length - 1 && t > S[i].d) t -= S[i++].d; const s = S[i], k = Math.min(1, t / s.d);
      if (s.on != null) {   // 글자와 함께 꾹 눌렸다가 튀어 오른다
        const press = sin(pi * k); if (!marks.has(s.on)) { marks.add(s.on); pop(s.x1, head); } hit[s.on] = T + (s.d - t); L[s.on].style.transform = `scale(${1 + press * .2},${1 - press * .36})`; put(s.x1, foot - tall * (1 - press * .36), 1 - press * .34); shade(s.x1, tall);
      } else if (s.floor) { put(s.x1, base, 1 - sin(pi * k) * (1 - s.floor)); shade(s.x1, 0, 1); }
      else if (s.roll) { const g = Math.max(0, k - .18) / .82, back = k < .18 ? sin(k / .18 * pi) * w * .07 : 0, x = land - back + (W + w * 1.2 - land) * g ** 2; ball.style.transformOrigin = '50% 58%'; ball.style.transform = `translate(${x - w / 2}px,${base - h}px) rotate(${(x - land) / (w * .45) * 57.3}deg)`; shade(x, 0, 1); if (k >= 1) return void setTimeout(end, 120); }
      else {   // 공중: 빠를 때 길쭉하고 꼭대기에서 동그랗다. 가는 쪽으로 살짝 갸웃한다
        const y = s.up ? s.y1 + (s.y2 - s.y1) * k - s.up * 4 * k * (1 - k) : s.y1 + (s.y2 - s.y1) * k * k, v = s.up ? Math.abs(1 - 2 * k) : k, x = s.x1 + (s.x2 - s.x1) * k; put(x, y, 1 + .2 * v ** 1.5, (s.x2 === s.x1 ? 0 : 11) * sin(2 * pi * k)); const low = s.y2 === base; shade(x, (low ? base : foot) - y, low);
      }
      L.forEach((e, j) => { const u = T - hit[j]; if (s.on === j || u < 0 || u > 1.2) { if (u > 1.2 && u < 1.4) e.style.transform = ''; return; } const q = .22 * Math.exp(-4.6 * u) * sin(20 * u); e.style.transform = `scale(${1 - q * .6},${1 + q})`; });   // 밟힌 글자는 젤리처럼 출렁인다
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
