// 언어. 처음 오는 기기는 영어로 시작한다(index.html의 첫 줄에서 정한다). 앱의 문구는 한국어로 쓰고, 다른 언어를 고르면 화면에 나타나는 문구를 lang/의 사전으로 바꾼다
export const LANGS = { ko: '한국어', en: 'English', fr: 'Français', ru: 'Русский', zh: '中文', ja: '日本語', de: 'Deutsch' };
const KEY = 'study-clock-lang', KO = /[가-힣]/; let now = 'en'; try { const v = localStorage.getItem(KEY); if (Object.hasOwn(LANGS, v)) now = v; } catch {}
export const lang = now;
export function setLang(id) { if (!Object.hasOwn(LANGS, id) || id === lang) return; try { localStorage.setItem(KEY, id); } catch {} location.reload(); }
let words = null, rules = [], blocks = {}; const memo = new Map();
// 사전 왼쪽의 {n} 숫자, {d} 시간 길이, {t} 번역할 말, {w} 그대로 둘 말, <이|가> 둘 가운데 하나
const SLOT = { n: '([-+\\d.,:~]+)', d: '(\\d+시간(?: \\d+분)?|\\d+분)', t: '(.+?)', w: '(.+?)' };
function rule(ko, to) {
  const kinds = [], body = ko.replace(/[.*+?^$()[\]\\]/g, '\\$&').replace(/\{([ndtw])\}/g, (_, k) => { kinds.push(k); return SLOT[k]; }).replace(/<([^>]+)>/g, '(?:$1)');
  return { re: new RegExp('^' + body + '$', 's'), kinds, to, size: ko.replace(/\{.\}|<[^>]+>/g, '').length };
}
const month = m => { try { return new Intl.DateTimeFormat(lang, { month: 'short' }).format(new Date(2027, +m - 1, 15)); } catch { return m; } };
function find(s, deep) {
  if (!KO.test(s)) return s; if (Object.hasOwn(words, s)) return words[s];
  for (const r of rules) { const m = r.re.exec(s); if (!m) continue; const v = m.map((x, i) => i && 'td'.includes(r.kinds[i - 1]) ? find(x, deep + 1) : x); return r.to.replace(/%M(\d)|\$(\d)/g, (_, a, b) => a ? month(v[a]) : v[b]); }
  for (const cut of [' | ', ', ', ' · ']) if (deep < 4 && s.includes(cut)) { const a = s.split(cut), b = a.map(x => find(x, deep + 1)); if (a.some((x, i) => x !== b[i])) return b.join(cut); }
  return s;
}
export function T(s) {
  if (!words || !KO.test(s)) return s; let r = memo.get(s); if (r === undefined) { const [, a, b, c] = /^(\s*)([^]*?)(\s*)$/.exec(s); r = a + find(b, 0) + c; if (memo.size > 3000) memo.clear(); memo.set(s, r); } return r;
}
const OK = /^(이름 없음|탈퇴한 사용자|공부방|\d+명)$| \(나\)$|네 공부방$/, raw = s => s.split(' · ').map(x => OK.test(x) ? T(x) : x).join(' · '), ATTR = ['title', 'aria-label', 'placeholder'];   // .raw 안은 사람이 쓴 글이므로 건드리지 않는다
function text(n) { const s = n.data; if (!KO.test(s)) return; const p = n.parentElement; if (!p || p.closest('script,style')) return; const r = p.closest('.raw') ? raw(s) : T(s); if (r !== s) n.data = r; }
function attrs(e) { for (const a of ATTR) { const s = e.getAttribute(a); if (s && KO.test(s)) { const r = T(s); if (r !== s) e.setAttribute(a, r); } } }
function walk(root) {
  if (root.nodeType === 3) return text(root); if (root.nodeType !== 1) return;
  if (root.dataset?.h && blocks[root.dataset.h]) { root.innerHTML = blocks[root.dataset.h]; return; }
  attrs(root); for (const c of [...root.childNodes]) walk(c);
}
if (lang !== 'ko') {
  try {
    const d = await import(`./lang/${lang}.js`); words = d.words; blocks = d.blocks; rules = Object.entries(words).filter(([k]) => /\{[ndtw]\}/.test(k)).map(([k, v]) => rule(k, v)).sort((a, b) => b.size - a.size);
    document.documentElement.lang = lang; walk(document.documentElement);
    new MutationObserver(L => { for (const m of L) { if (m.type === 'characterData') text(m.target); else if (m.type === 'attributes') attrs(m.target); else for (const n of m.addedNodes) walk(n); } }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  } catch {}
}
document.documentElement.classList.remove('wait');
