// 품종, 털색, 눈 색. m 몸, s 그늘, l 밝은 부분, d 진한 부분, p 발끝, dark 얼굴이 어두워 눈을 또렷하게 그려야 하는 털색
// eyes: 그 털색에서 나올 수 있는 눈 색. 'blue-brown'처럼 두 색이면 오드아이
export const EYES = { black: ['흑갈색', '#4a342c'], brown: ['갈색', '#8a5230'], hazel: ['헤이즐색', '#9c8a35'], amber: ['호박색', '#d98a1f'], gold: ['금색', '#f0bd2c'], copper: ['구리색', '#c8662a'], green: ['초록색', '#58ad57'], blue: ['파란색', '#4f9fe8'], sapphire: ['짙은 파란색', '#3470d6'], sky: ['하늘색', '#7cc6f2'] };
export const eyeName = e => String(e || '').split('-').map(k => EYES[k]?.[0]).filter(Boolean).join('과 ') + (String(e).includes('-') ? ' 오드아이' : '');
export const BREEDS = {
  frenchie: { kind: 'dog', name: '프렌치 불독', coats: [
    { name: '폰', m: '#dfb27c', s: '#c9965c', l: '#f3dcb8', d: '#5d4840', mask: '#6f564b', p: '#ecc899', eyes: ['black', 'brown'] },
    { name: '브린들', m: '#66503f', s: '#4e3c30', l: '#f4ece2', d: '#9a7655', mask: '#8d7566', p: '#584436', dark: 1, eyes: ['black', 'brown'] },
    { name: '크림', m: '#f6e6c9', s: '#e2caa2', l: '#fffaf0', d: '#e8d2ab', mask: '#fff6e4', p: '#fffaf0', eyes: ['black', 'brown'] }] },
  golden: { kind: 'dog', name: '골든 리트리버', coats: [
    { name: '골든', m: '#e9b562', s: '#d3983f', l: '#fbe3b0', d: '#cf9138', p: '#f5d79c', eyes: ['black', 'brown'] },
    { name: '라이트 골든', m: '#f5dfb4', s: '#e2c48e', l: '#fff8e6', d: '#e3bf83', p: '#fff3d8', eyes: ['black', 'brown'] },
    { name: '다크 골든', m: '#c57f3c', s: '#a8662b', l: '#ecbf84', d: '#a05f28', p: '#dda566', eyes: ['black', 'brown'] }] },
  collie: { kind: 'dog', name: '보더콜리', coats: [
    { name: '블랙 앤 화이트', m: '#3d3d4a', s: '#2f2f3a', l: '#ffffff', d: '#2b2b35', p: '#ffffff', dark: 1, eyes: ['black', 'brown'] },
    { name: '레드 앤 화이트', m: '#9c5a36', s: '#7f4527', l: '#fffaf3', d: '#7a4226', p: '#fffaf3', eyes: ['amber', 'hazel', 'brown'] },
    { name: '블루 멀', m: '#9dabbd', s: '#8391a5', l: '#ffffff', d: '#4c5363', p: '#ffffff', merle: 1, eyes: ['blue', 'brown', 'blue-brown'] }] },
  bichon: { kind: 'dog', name: '비숑 프리제', coats: [
    { name: '화이트', m: '#ffffff', s: '#dfe3ec', l: '#ffffff', d: '#eef0f5', p: '#ffffff', eyes: ['black', 'brown'] },
    { name: '크림', m: '#fbf0d9', s: '#e8d5b0', l: '#fffaf0', d: '#f2e2c2', p: '#fffaf0', eyes: ['black', 'brown'] },
    { name: '애프리콧', m: '#f6cfa3', s: '#e2b07c', l: '#fdebd4', d: '#ecbd8a', p: '#fdebd4', eyes: ['black', 'brown'] }] },
  forest: { kind: 'cat', name: '노르웨이안 숲', coats: [
    { name: '브라운 태비', m: '#b08a63', s: '#93704c', l: '#fff6e8', d: '#5e432e', p: '#fff6e8', tabby: 1, eyes: ['green', 'gold', 'copper'] },
    { name: '실버 태비', m: '#cfd4dc', s: '#b1b8c4', l: '#ffffff', d: '#646c7b', p: '#ffffff', tabby: 1, eyes: ['green', 'gold'] },
    { name: '화이트', m: '#ffffff', s: '#dde2ea', l: '#ffffff', d: '#e9ecf2', p: '#ffffff', eyes: ['blue', 'gold', 'green', 'blue-gold'] }] },
  fold: { kind: 'cat', name: '스코티시 폴드', coats: [
    { name: '블루', m: '#93a0b3', s: '#7a879b', l: '#a9b5c6', d: '#74819a', p: '#a3afc0', eyes: ['gold', 'copper'] },
    { name: '실버 태비', m: '#d5d9df', s: '#b7bdc8', l: '#ffffff', d: '#737a88', p: '#ffffff', tabby: 1, eyes: ['green', 'gold', 'hazel'] },
    { name: '크림', m: '#f6d9b0', s: '#e2bd8a', l: '#fff6e6', d: '#e5bd86', p: '#fff6e6', tabby: 1, eyes: ['gold', 'copper'] }] },
  munchkin: { kind: 'cat', name: '먼치킨', coats: [
    { name: '치즈 태비', m: '#f8b765', s: '#e59b45', l: '#fff4e0', d: '#d9822e', p: '#fff4e0', tabby: 1, eyes: ['gold', 'copper', 'green'] },
    { name: '고등어 태비', m: '#a9a59f', s: '#8d8983', l: '#fbfaf8', d: '#57534f', p: '#fbfaf8', tabby: 1, eyes: ['green', 'gold', 'hazel'] },
    { name: '칼리코', m: '#fffaf2', s: '#e4dccf', l: '#ffffff', d: '#4a4048', p: '#ffffff', calico: '#ee9a45', eyes: ['gold', 'copper', 'green'] }] },
  siam: { kind: 'cat', name: '샴', coats: [
    { name: '실 포인트', m: '#f1e1c8', s: '#d9c3a2', l: '#fbf1e0', d: '#58433a', p: '#4b3831', q: '#b39a84', point: 1, eyes: ['blue', 'sapphire', 'sky'] },
    { name: '블루 포인트', m: '#eef0f3', s: '#d2d7df', l: '#fbfcfd', d: '#7c8799', p: '#717c8e', q: '#bcc4cf', point: 1, eyes: ['blue', 'sapphire', 'sky'] },
    { name: '초콜릿 포인트', m: '#fbf1e2', s: '#e6d4bb', l: '#fffaf2', d: '#a37154', p: '#966549', q: '#dcb99b', point: 1, eyes: ['blue', 'sapphire', 'sky'] }] },
};
export const breedsOf = kind => Object.keys(BREEDS).filter(k => BREEDS[k].kind === kind);
export const randomEye = (breed, coat) => { const e = BREEDS[breed].coats[coat].eyes; return e[Math.floor(Math.random() * e.length)]; };
// 저장된 값이나 친구가 보낸 값이 이상하면 첫 번째로
export const cleanLook = p => {
  const breed = typeof p.breed === 'string' && Object.hasOwn(BREEDS, p.breed) && BREEDS[p.breed].kind === p.kind ? p.breed : breedsOf(p.kind)[p.kind === 'dog' ? 1 : 2], coat = BREEDS[breed].coats[p.coat] ? p.coat : 0, ok = BREEDS[breed].coats[coat].eyes;
  return { kind: p.kind, breed, coat, eye: ok.includes(p.eye) ? p.eye : ok[0] };
};

const line = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const both = (d, c) => `<path d="${d}" fill="${c}"/><path d="${d}" fill="${c}" transform="scale(-1 1)"/>`;
const puff = (cx, cy, rx, ry, n, r, c, a0 = 0, a1 = 6.283) => `<g fill="${c}">${Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return `<circle cx="${(cx + Math.cos(a) * rx).toFixed(1)}" cy="${(cy + Math.sin(a) * ry).toFixed(1)}" r="${r}"/>`; }).join('')}</g>`;
const skull = (c, rx = 42, ry = 37) => `<ellipse rx="${rx}" ry="${ry}" fill="${c.m}"/><path d="M${-rx + 1} 8C${-rx + 8} ${ry + 9} ${rx - 8} ${ry + 9} ${rx - 1} 8 30 ${ry - 3}-30 ${ry - 3}${-rx + 1} 8Z" fill="${c.s}"/>`;
const PINK = '#f29a9f', tabby = c => c.tabby ? line('M0-36V-25M-14-34V-26M14-34V-26', 6, c.d) + line('M-42 6H-33M42 6H33', 5, c.d) : '';
const calico = c => c.calico ? `<g clip-path="url(#cb-head)"><path d="M4-40H46V6C30 10 10 0 4-14Z" fill="${c.calico}"/><path d="M-46-40H-10C-12-22-24-10-46-8Z" fill="${c.d}"/></g>` : '';

// 머리. ex 눈 사이, ey 눈 높이, ny 코 높이(칸이 아니라 그림 단위), wide 볼록한 눈, r 수염 자리
export const HEAD = {
  frenchie: { ex: 22, r: 44, draw: (c, back) => `${both('M-38-10C-50-38-42-64-30-64-16-62-10-44-9-28Z', c.m)}${back ? '' : both('M-33-22C-40-40-36-54-30-54-22-52-18-42-17-32Z', PINK)}${skull(c, 45, 36)}${back ? '' : `<path d="M-30 14C-30 0-14-6 0-6S30 0 30 14 18 36 0 36-30 28-30 14Z" fill="${c.mask}"/>${line('M-7-17Q0-21 7-17', 3.5, c.s)}`}` },
  golden: { ex: 17, r: 40, draw: (c, back) => `${skull(c, 41, 38)}${back ? '' : `<path d="M-9-37C-4-16-8-8-22 6-24 40 24 40 22 6 8-8 4-16 9-37Z" fill="${c.l}" opacity="0"/><ellipse cy="18" rx="22" ry="17" fill="${c.l}"/>`}${both('M-20-34C-44-40-58-16-55 8-54 28-42 34-36 20-32 4-30-10-17-24Z', c.d)}` },
  collie: { ex: 18, r: 42, draw: (c, back) => `${both('M-38-10C-42-30-42-46-36-54-26-52-12-44-7-30Z', c.m)}${both('M-37-53C-46-50-54-38-52-28-44-30-32-38-26-48Z', c.d)}${skull(c)}${c.merle ? `<g fill="${c.d}" clip-path="url(#cb-head)"><ellipse cx="-28" cy="-14" rx="12" ry="9"/><ellipse cx="30" cy="8" rx="9" ry="11"/><circle cx="16" cy="-27" r="7"/></g>` : ''}${back ? '' : `<path d="M-5-37H5C6-18 10-6 21 6 25 40-25 40-21 6-10-6-6-18-5-37Z" fill="${c.l}"/>`}` },
  bichon: { ex: 15, r: 40, fluffy: 1, draw: (c, back) => `${puff(0, -2, 40, 36, 15, 13, c.m)}<ellipse rx="44" ry="40" cy="-2" fill="${c.m}"/>${puff(0, -2, 41, 37, 9, 9, c.s, .35, 3.1)}<ellipse rx="40" ry="35" cy="-3" fill="${c.m}"/>${both('M-40-10C-56-4-56 22-44 26-34 26-32 10-34-4Z', c.d)}${back ? '' : `<ellipse cy="19" rx="21" ry="14" fill="${c.l}"/>${line('M-18 28Q-9 35 0 29 9 35 18 28', 3.5, c.s)}`}` },
  forest: { ex: 17, r: 42, draw: (c, back) => `${both('M-40-6C-45-34-44-56-37-62-28-58-12-42-6-30Z', c.m)}${both('M-39-58-42-70-31-57Z', c.d)}${back ? '' : both('M-35-18-35-46-18-29Z', PINK)}${both('M-38 2-58 14-46 17-56 30-40 29-38 40-18 34Z', c.tabby ? c.l : c.s)}${skull(c)}${back ? '' : tabby(c)}${back ? '' : `<path d="M0-12C6 0 20 6 24 20 20 38-20 38-24 20-20 6-6 0 0-12Z" fill="${c.l}"/>`}` },
  fold: { ex: 18, r: 45, wide: 1, draw: (c, back) => `${skull(c, 46, 41)}${both('M-40-24C-42-42-26-50-11-40-14-28-26-18-40-24Z', c.m)}${both('M-40-24C-33-33-22-37-11-39-14-26-26-16-40-24Z', c.s)}${line('M-40-23C-33-33-22-37-11-39', 3, c.d)}${line('M40-23C33-33 22-37 11-39', 3, c.d)}${back ? '' : tabby(c) + `<ellipse cy="21" rx="19" ry="13" fill="${c.l}"/>`}` },
  munchkin: { ex: 17, r: 42, draw: (c, back) => `${both('M-40-8C-44-32-42-52-34-53-27-54-12-42-6-31Z', c.m)}${c.calico ? `<path d="M-40-8C-44-32-42-52-34-53-27-54-12-42-6-31Z" fill="${c.d}"/><path d="M40-8C44-32 42-52 34-53 27-54 12-42 6-31Z" fill="${c.calico}"/>` : ''}${back ? '' : both('M-34-20-32-42-18-30Z', PINK)}${skull(c)}${calico(c)}${back ? '' : tabby(c) + `<ellipse cy="20" rx="18" ry="12" fill="${c.l}"/>`}` },
  siam: { ex: 19, r: 42, draw: (c, back) => `${both('M-40-6C-45-32-44-52-37-57-29-57-13-43-6-31Z', c.d)}${back ? '' : both('M-34-20-33-44-19-30Z', '#e9a3a3')}${skull(c, 43, 37)}${back ? '' : `<path d="M0-4C6-4 7 4 11 9 23 14 22 33 0 33S-23 14-11 9C-7 4-6-4 0-4Z" fill="${c.q}"/><path d="M0 3C4 3 5 9 8 12 17 16 16 29 0 29S-17 16-8 12C-5 9-4 3 0 3Z" fill="${c.d}"/>`}` },
};

// 몸. drop 다리가 짧아 몸이 내려온 만큼, sit 앉은 키, tail 꼬리 모양, long 긴 털
export const BODYS = {
  frenchie: { drop: 13, sit: .9, tail: 'stub', bulk: 1 }, golden: { drop: 0, sit: 1, tail: 'flag', long: 1 }, collie: { drop: 0, sit: 1, tail: 'plume', long: 1, collar: 1 }, bichon: { drop: 8, sit: .94, tail: 'curl', curly: 1 },
  forest: { drop: 2, sit: 1, tail: 'bush', long: 1, ruff: 1 }, fold: { drop: 6, sit: .96, tail: 'cat', bulk: 1 }, munchkin: { drop: 20, sit: .86, tail: 'cat' }, siam: { drop: 0, sit: 1, tail: 'slim', slim: 1 },
};
export function tailOf(b, c, base) {
  const T = BODYS[b].tail, st = base === 'stand', d = st ? 'M52 102C36 94 28 78 33 58' : 'M130 160C156 160 168 142 160 122', w = { flag: 19, plume: 21, bush: 27, cat: 13, slim: 10 }[T], col = b === 'siam' ? c.d : c.m;
  if (T === 'stub') return st ? `<circle cx="47" cy="98" r="7" fill="${c.m}"/>` : `<circle cx="138" cy="156" r="7" fill="${c.m}"/>`;
  if (T === 'curl') return st ? puff(44, 74, 9, 9, 6, 9, c.m) + line('M52 100 46 84', 14, c.m) : puff(152, 138, 9, 10, 6, 9, c.m) + line('M134 158 148 148', 14, c.m);
  const tip = T === 'plume' ? line(st ? 'M31 70 33 58' : 'M163 132 160 122', w - 1, c.l) : T === 'flag' ? line(st ? 'M42 98C32 90 24 80 27 68' : 'M136 168C158 168 172 152 168 134', 6, c.l) : c.tabby ? (T === 'bush' ? line(st ? 'M18 84H38M17 68H40' : 'M150 148 168 154M154 130 172 132', 6, c.d) : line(st ? 'M29 84H34M29 68H33' : 'M156 149 160 151M160 134 163 134', 7, c.d)) : c.calico ? line(st ? 'M34 72 33 58' : 'M164 136 160 122', w, c.d) : '';
  return line(d, w, col) + (T === 'bush' ? puff(st ? 31 : 163, st ? 62 : 128, 6, 8, 5, 11, col) : '') + tip;
}
export function bodyMarks(b, c, base) {
  const B = BODYS[b], pick = (stand, sit, sleep) => base === 'stand' ? stand : base === 'sit' ? sit : sleep; let x = '';
  if (c.tabby) x += pick(line('M62 78V96M80 76V98M98 78V95', 7, c.d), line('M62 124H76M60 142H74M138 124H124M140 142H126', 7, c.d), line('M98 104V122M118 104V124M138 108V124', 7, c.d));
  if (c.calico) x += pick(`<ellipse cx="66" cy="88" rx="22" ry="18" fill="${c.calico}"/><ellipse cx="102" cy="84" rx="15" ry="14" fill="${c.d}"/>`, `<ellipse cx="134" cy="134" rx="18" ry="22" fill="${c.calico}"/><ellipse cx="68" cy="112" rx="14" ry="18" fill="${c.d}"/>`, `<ellipse cx="142" cy="122" rx="24" ry="17" fill="${c.calico}"/><ellipse cx="106" cy="112" rx="13" ry="12" fill="${c.d}"/>`);
  if (c.merle) x += `<g fill="${c.d}">${pick('<ellipse cx="62" cy="96" rx="12" ry="9"/><ellipse cx="86" cy="84" rx="10" ry="8"/><circle cx="96" cy="112" r="8"/>', '<ellipse cx="70" cy="126" rx="9" ry="12"/><ellipse cx="132" cy="146" rx="10" ry="9"/>', '<ellipse cx="112" cy="116" rx="13" ry="9"/><ellipse cx="146" cy="130" rx="11" ry="10"/>')}</g>`;
  if (b === 'frenchie' && c.name === '브린들') x += pick(line('M60 84 66 104M76 82 82 104M92 82 98 100', 5, c.d), line('M66 118 74 128M134 118 126 128M64 138 72 146M136 138 128 146', 5, c.d), line('M100 112 106 126M118 110 124 126M136 114 142 128', 5, c.d));
  if (B.collar) x += pick(`<path d="M106 74C126 74 142 84 142 108 142 130 128 144 112 144 104 122 100 96 106 74Z" fill="${c.l}"/>`, `<path d="M66 92C80 76 120 76 134 92 132 118 122 150 100 156 78 150 68 118 66 92Z" fill="${c.l}"/>`, `<path d="M70 102C92 100 98 112 98 130 96 152 90 168 80 174 60 172 50 140 70 102Z" fill="${c.l}"/>`);
  else if (b === 'siam') x += pick(`<path d="M44 84C60 74 84 76 96 80 88 92 60 98 44 104Z" fill="${c.s}"/>`, `<path d="M124 100C142 120 142 160 134 170H116C130 150 130 122 124 100Z" fill="${c.s}"/>`, `<path d="M120 108C150 110 168 132 166 152 150 128 136 118 120 108Z" fill="${c.s}"/>`);
  return x;
}
// 몸 바깥으로 삐져나온 털
export function fur(b, c, base) {
  const B = BODYS[b];
  if (B.curly) return base === 'stand' ? puff(90, 110, 42, 26, 13, 12, c.m) + puff(90, 114, 40, 24, 6, 8, c.s, .3, 2.9) : base === 'sit' ? puff(100, 134, 33, 34, 13, 12, c.m) : puff(104, 142, 56, 26, 15, 13, c.m);
  if (!B.long) return '';
  const k = B.collar || B.ruff ? c.l : c.l;
  return base === 'stand' ? `<g fill="${c.m}"><path d="M52 126 48 152 62 142 68 154 78 143 88 154 96 142 106 150 116 130Z"/></g><path d="M116 92 144 98 148 112 141 114 143 128 133 128 130 142 120 134Z" fill="${k}"/>` : base === 'sit' ? `<path d="M62 122 52 140 60 142 54 158 66 160ZM138 122 148 140 140 142 146 158 134 160Z" fill="${c.m}"/><path d="M68 90 62 108 70 108 72 124 82 120 88 138 100 130 112 138 118 120 128 124 130 108 138 108 132 90Z" fill="${k}"/>` : `<path d="M150 112 168 118 164 126 176 138 168 144 174 158 160 160Z" fill="${c.m}"/>`;
}
