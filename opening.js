// 여는 장면: 발바닥 스톱워치가 케똑스터디 글자를 차례로 밟고 튀어 올라 굴러 나간다. 앱을 새로 열 때 한 번만 나온다
const root = document.documentElement, box = document.getElementById('opening');
if (root.classList.contains('hi')) {
  const L = [...box.querySelectorAll('b')], ball = box.querySelector('img'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let over = false;
  const end = () => { if (over) return; over = true; try { sessionStorage.setItem('study-clock-hi', '1'); } catch {} box.classList.add('bye'); setTimeout(() => root.classList.remove('hi'), 320); };
  box.addEventListener('pointerdown', end); addEventListener('keydown', end, { once: true }); setTimeout(end, 5000);
  const ready = Promise.race([Promise.all([document.fonts.load('40px Galmuri', '케똑스터디').catch(() => {}), ball.decode?.().catch(() => {})]), new Promise(r => setTimeout(r, 700))]);
  ready.then(() => {
    box.classList.add('go'); if (calm) return void setTimeout(end, 900);
    const w = ball.offsetWidth, h = ball.offsetHeight, at = L.map(e => e.getBoundingClientRect()), tall = at[0].height, cap = at[0].top + tall * .12, floor = at[0].bottom - tall * .1, last = at.at(-1), hop = Math.max(70, tall * 1.25), r = w * .5;
    // 밟는 점: 케, 똑, 스, 터의 머리, 그다음 글자 오른쪽 바닥
    const P = [[at[0].left + at[0].width / 2 - innerWidth * .22, -h], ...[0, 1, 2, 3].map(i => [at[i].left + at[i].width / 2, cap]), [Math.min(last.right + r * 1.4, innerWidth - r * .4), floor]], D = [.5, .4, .44, .44, .5], roll = .85, t0 = performance.now(), hit = new Set();
    const put = (x, y, a, sx = 1, sy = 1) => { ball.style.transform = `translate(${x - w / 2}px,${y - h}px) translate(0,${h / 2}px) rotate(${a}deg) translate(0,${-h / 2}px) scale(${sx},${sy})`; };
    const frame = n => {
      if (over) return; let t = (n - t0) / 1000, i = 0; while (i < D.length && t > D[i]) { t -= D[i]; i++; if (i < 5 && !hit.has(i)) { hit.add(i); L[i - 1].animate([{ transform: 'scale(1.18,.68)' }, { transform: 'scale(.93,1.12)', offset: .4 }, { transform: 'none' }], { duration: 360, easing: 'ease-out' }); } }
      if (i < D.length) {
        const k = t / D[i], [x1, y1] = P[i], [x2, y2] = P[i + 1], up = i ? hop * (i === 4 ? .8 : 1) : 0, y = i ? y1 + (y2 - y1) * k - up * 4 * k * (1 - k) : y1 + (y2 - y1) * k * k, press = i && k < .14 ? 1 - k / .14 : k > .93 ? (k - .93) / .07 : 0;
        put(x1 + (x2 - x1) * k, y, i * 90 * (i > 3 ? 1 : 0) + (i ? (i - 1) * 360 + k * 360 : k * 90 - 90), 1 + press * .16, 1 - press * .2);
      } else { const k = Math.min(1, t / roll), x = P[5][0] + (innerWidth + w - P[5][0]) * k ** 1.5; put(x, floor, (x - P[5][0]) / r * 57.3 + 90 * k); if (k >= 1) { setTimeout(end, 260); return; } }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
