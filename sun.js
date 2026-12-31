// 해의 높이와 하늘빛. 날짜와 위치로 계산하므로 여름과 겨울, 아침과 저녁이 다르다
const R = Math.PI / 180;
export function sunAt(lat, lon, ms = Date.now()) {
  const d = ms / 86400000 - 10957.5, g = (357.529 + .98560028 * d) * R, q = 280.459 + .98564736 * d, L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = 23.439 * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / R, dec = Math.asin(Math.sin(e) * Math.sin(L)), side = 280.46062 + 360.98564737 * d + lon;
  const ha = ((side - ra) % 360 + 540) % 360 - 180;   // 해가 남쪽에 온 때부터의 각도. 음수면 오전
  return { alt: Math.asin(Math.sin(lat * R) * Math.sin(dec) + Math.cos(lat * R) * Math.cos(dec) * Math.cos(ha * R)) / R, ha };
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
// 해 높이(도)에 따른 하늘 네 띠. 저녁은 붉고 아침은 분홍빛이 돈다
const EVE = [[-14, '#121836', '#1a234c', '#263263', '#354379'], [-8, '#1c2453', '#38336f', '#654583', '#96587f'], [-4, '#333a7c', '#6d4a90', '#bd5c85', '#f08362'], [0, '#5563b2', '#a874ae', '#f38a63', '#ffbf58'], [5, '#74a0da', '#b9b8dc', '#ffc391', '#ffde95'], [12, '#6fb6ec', '#93cbf2', '#bfe0f4', '#f3ecd0'], [22, '#6fbdf0', '#8fcdf5', '#b0def9', '#d2eefc']];
const MORN = [[-14, '#121836', '#1a234c', '#263263', '#354379'], [-8, '#1f2a5a', '#3a427c', '#64609a', '#8f7fa8'], [-4, '#3f5192', '#7674ae', '#b98fb4', '#efaaa2'], [0, '#6684c4', '#a5a4d2', '#f2b4b6', '#ffd6a0'], [5, '#7cb0e4', '#aecbea', '#f5d3cd', '#ffe9bd'], [12, '#6fb6ec', '#93cbf2', '#bfe0f4', '#ecf0dc'], [22, '#6fbdf0', '#8fcdf5', '#b0def9', '#d2eefc']];
export function skyBands({ alt, ha }) {
  const K = ha > 0 ? EVE : MORN; if (alt <= K[0][0]) return K[0].slice(1); if (alt >= K.at(-1)[0]) return K.at(-1).slice(1);
  const i = K.findIndex(k => k[0] > alt), a = K[i - 1], b = K[i], k = (alt - a[0]) / (b[0] - a[0]); return [1, 2, 3, 4].map(n => mix(a[n], b[n], k));
}
export const dusk = alt => Math.exp(-(((alt - .5) / 5.5) ** 2));       // 노을의 세기 0~1
export const dark = alt => Math.min(1, Math.max(0, (-alt - 3) / 9));   // 어두운 정도 0~1
export const phase = ({ alt, ha }) => alt > 9 ? '낮' : alt > -.8 ? (ha > 0 ? '해 질 녘' : '아침 햇살') : alt > -9 ? (ha > 0 ? '노을' : '새벽') : '밤';
