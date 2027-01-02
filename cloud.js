// 로그인, 프로필, 친구, 룸. Firebase Authentication과 Firestore를 쓴다.
import { firebaseConfig } from './config.js';

const DOMAIN = '@studyclock.invalid';   // 아이디 로그인을 위해 내부에서만 쓰는 주소 꼴. 메일은 오가지 않는다.
// 아이디: 가입할 때 정하고 바꿀 수 없다. 로그인, 친구 추가, 룸 초대에 쓴다. 디스플레이 네임은 언제든지 바꿀 수 있다.
export const checkId = id => /^[a-z0-9_]{4,20}$/.test(id);
export const cleanId = s => {
  s = String(s).trim();
  try { s = new URL(s).searchParams.get('add') || s; } catch {}
  s = s.toLowerCase().replace(/^@/, '');
  return checkId(s) ? s : '';
};
const MSG = {
  'auth/email-already-in-use': '이미 쓰고 있는 아이디입니다.', 'auth/invalid-credential': '아이디나 비밀번호가 맞지 않습니다.', 'auth/invalid-login-credentials': '아이디나 비밀번호가 맞지 않습니다.', 'auth/wrong-password': '아이디나 비밀번호가 맞지 않습니다.', 'auth/user-not-found': '아이디나 비밀번호가 맞지 않습니다.',
  'auth/weak-password': '더 긴 비밀번호를 써 주세요.', 'auth/too-many-requests': '여러 번 틀려 잠시 막혔습니다. 몇 분 뒤 다시 시도해 주세요.', 'auth/network-request-failed': '인터넷에 연결되어 있지 않습니다.',
  'auth/operation-not-allowed': 'Firebase 콘솔에서 이메일/비밀번호 로그인을 켜 주세요.', 'permission-denied': '권한이 없거나 이미 바뀐 내용입니다.', 'unavailable': '서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
};
export const why = e => e?.say || MSG[e?.code] || '처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
const say = t => Object.assign(new Error(t), { say: t });

export const C = {
  enabled: !!firebaseConfig, solo: false, ready: !firebaseConfig, uid: null, people: new Map(),
  incoming: [], outgoing: [], friends: [], rooms: [], invites: [], room: null, screens: new Map(),
};
let F, auth, db, offs = [], roomOff = null, changed = () => {}, onState = () => {}, wanted = '', closing = false;
const ref = (...p) => F.doc(db, ...p);
const pair = (a, b) => a < b ? [a, b] : [b, a];
export const me = () => C.people.get(C.uid);

export async function start(hooks) {
  ({ changed, onState } = hooks);
  if (!firebaseConfig) return;
  F = await import('./vendor/firebase.js');
  const app = F.initializeApp(firebaseConfig);
  auth = F.getAuth(app); db = F.getFirestore(app);
  F.onAuthStateChanged(auth, async user => {
    offs.forEach(f => f()); offs = []; openRoom(null);
    Object.assign(C, { uid: user?.uid || null, incoming: [], outgoing: [], friends: [], rooms: [], invites: [] });
    C.people.clear(); closing = false;
    if (user) {
      hooks.onUser(user.uid);
      try { await ensureProfile(); } catch (e) { hooks.onError(why(e)); }
      if (C.uid === user.uid) listen();
    } else hooks.onUser(null);
    C.ready = true; changed();
  });
}

// ── 로그인 ──
export async function signUp(id, pw, name) {
  if (!checkId(id)) throw say('아이디는 영문 소문자, 숫자, 밑줄로 4~20자여야 합니다.');
  if (pw.length < 8) throw say('비밀번호는 8자 이상이어야 합니다.');
  wanted = name.trim().slice(0, 12);
  await F.createUserWithEmailAndPassword(auth, id + DOMAIN, pw);
}
export const signIn = (id, pw) => F.signInWithEmailAndPassword(auth, id.trim().toLowerCase() + DOMAIN, pw);
export const signOut = () => F.signOut(auth);
export const loginId = () => auth?.currentUser?.email?.split('@')[0] || '';

async function ensureProfile() {
  const uid = C.uid, id = loginId(), s = await F.getDoc(ref('profiles', uid)), old = s.exists() ? s.data() : null;
  if (old?.id === id) { C.people.set(uid, tidy(old)); return; }
  const p = { name: String(old?.name || wanted || id).slice(0, 12), id, photo: old?.photo || '' }, b = F.writeBatch(db); wanted = '';
  b.set(ref('ids', id), { uid }); b.set(ref('profiles', uid), p);
  await b.commit(); C.people.set(uid, tidy(p));
}
const tidy = p => ({ name: String(p.name || '이름 없음').slice(0, 12), id: checkId(p.id || '') ? p.id : '', photo: /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.photo || '') ? p.photo : '' });
export async function saveProfile(patch) {
  const p = { ...me(), ...patch, id: loginId() };
  await F.setDoc(ref('profiles', C.uid), p); C.people.set(C.uid, p); changed();
}
const asked = new Map();
export async function need(uids, again) {
  await Promise.all(uids.filter(u => u && (again || !C.people.has(u))).map(u => {
    if (!asked.has(u)) asked.set(u, F.getDoc(ref('profiles', u)).then(s => C.people.set(u, s.exists() ? tidy(s.data()) : { name: '탈퇴한 사용자', id: '', photo: '' })).catch(() => {}).finally(() => asked.delete(u)));
    return asked.get(u);
  }));
}

function listen() {
  const uid = C.uid, on = (q, f) => offs.push(F.onSnapshot(q, f, () => {}));
  const all = (path, field, op, f) => on(F.query(F.collection(db, path), F.where(field, op, uid)), async s => {
    const rows = s.docs.map(d => ({ id: d.id, ...d.data() })), who = f(rows, s);
    changed(); await need(who); if (C.uid === uid) changed();
  });
  on(ref('states', uid), s => { if (!closing) onState(s.exists() ? s.data() : null, s.metadata.fromCache, s.metadata.hasPendingWrites); });
  all('requests', 'to', '==', r => { C.incoming = r; return r.map(x => x.from); });
  all('requests', 'from', '==', r => { C.outgoing = r; return r.map(x => x.to); });
  all('friendships', 'users', 'array-contains', r => { C.friends = r.map(x => x.users.find(u => u !== uid)); return C.friends; });
  all('rooms', 'members', 'array-contains', (r, s) => {
    C.rooms = r;
    if (C.room && !r.some(x => x.id === C.room) && !s.metadata.fromCache) openRoom(null);
    return r.flatMap(x => x.members);
  });
  all('rooms', 'invited', 'array-contains', r => { C.invites = r; return r.map(x => x.owner); });
}

// 같은 문서는 한 번에 하나씩, 마지막 내용만 보낸다
function writer(send) {
  let busy = false, next = null;
  return async function push(data) {
    if (busy) { next = data; return; }
    busy = true;
    try { await send(data); } catch {} finally { busy = false; }
    if (next) { const n = next; next = null; push(n); }
  };
}
const putState = writer(({ uid, st }) => C.uid === uid && !closing ? F.setDoc(ref('states', uid), st) : null);
export const saveState = st => { if (C.uid && !closing) putState({ uid: C.uid, st }); };
const putScreen = writer(({ rid, uid, data }) => C.uid === uid && C.rooms.some(r => r.id === rid) && !closing ? F.setDoc(ref('rooms', rid, 'screens', uid), data) : null);
export const sendScreen = data => { if (C.uid && C.room) putScreen({ rid: C.room, uid: C.uid, data }); };

// ── 친구 ──
export async function findId(text) {
  const id = cleanId(text);
  if (!id) throw say('아이디는 영문 소문자, 숫자, 밑줄로 4~20자입니다. 다시 확인해 주세요.');
  const s = await F.getDoc(ref('ids', id));
  if (!s.exists()) throw say(`"${id}" 아이디를 찾지 못했습니다.`);
  const uid = s.data().uid;
  if (uid === C.uid) throw say('본인의 아이디입니다.');
  await need([uid]); return uid;
}
export async function askFriend(text) {
  const to = await findId(text);
  const name = C.people.get(to)?.name || '친구';
  if (C.friends.includes(to)) throw say(`${name}님과는 이미 친구입니다.`);
  const theirs = C.incoming.find(r => r.from === to);
  if (theirs) { await acceptFriend(theirs); return `${name}님과 친구가 되었습니다.`; }
  if (C.outgoing.some(r => r.to === to)) throw say(`${name}님에게 이미 요청을 보냈습니다.`);
  await F.setDoc(ref('requests', C.uid + '_' + to), { from: C.uid, to, at: Date.now() });
  return `${name}님에게 친구 요청을 보냈습니다.`;
}
export async function acceptFriend(r) {
  const users = pair(r.from, C.uid), b = F.writeBatch(db);
  b.set(ref('friendships', users.join('_')), { users }); b.delete(ref('requests', r.id));
  await b.commit();
}
export const dropRequest = r => F.deleteDoc(ref('requests', r.id));
export const unfriend = uid => F.deleteDoc(ref('friendships', pair(uid, C.uid).join('_')));

// ── 룸 ──
export async function makeRoom(name, max, invited) {
  if (invited.length >= max) throw say(`${max}명 룸에는 다른 사람을 ${max - 1}명까지 부를 수 있습니다.`);
  const r = F.doc(F.collection(db, 'rooms'));
  await F.setDoc(r, { name: name.trim().slice(0, 20) || '공부 룸', owner: C.uid, max, members: [C.uid], invited, at: Date.now() });
  return r.id;
}
const change = (rid, f) => F.runTransaction(db, async t => {
  const s = await t.get(ref('rooms', rid)); if (!s.exists()) throw say('없어진 룸입니다.');
  t.update(ref('rooms', rid), f(s.data()));
});
export const joinRoom = rid => change(rid, r => {
  if (r.members.length >= r.max) throw say('룸이 가득 찼습니다.');
  return { members: [...r.members, C.uid], invited: r.invited.filter(u => u !== C.uid) };
});
export const declineRoom = rid => change(rid, r => ({ invited: r.invited.filter(u => u !== C.uid) }));
export const renameRoom = (rid, name) => change(rid, () => ({ name: name.trim().slice(0, 20) }));
export const inviteTo = (rid, uid) => change(rid, r => {
  if (r.members.includes(uid)) throw say('이미 룸에 있습니다.');
  if (r.invited.includes(uid)) throw say('이미 초대했습니다.');
  if (r.members.length + r.invited.length >= r.max) throw say('자리가 없습니다.');
  return { invited: [...r.invited, uid] };
});
export async function leaveRoom(rid) {
  const r = C.rooms.find(x => x.id === rid); if (!r) return;
  if (C.room === rid) openRoom(null);
  if (r.members.length === 1) {
    await F.deleteDoc(ref('rooms', rid, 'screens', C.uid)).catch(() => {});
    await F.deleteDoc(ref('rooms', rid)); return;
  }
  await change(rid, x => { const members = x.members.filter(u => u !== C.uid); return { members, owner: x.owner === C.uid ? members[0] : x.owner }; });
  await F.deleteDoc(ref('rooms', rid, 'screens', C.uid)).catch(() => {});
}
export function openRoom(rid) {
  if (C.room === rid) return;
  roomOff?.(); roomOff = null; C.room = rid; C.screens = new Map();
  if (rid) roomOff = F.onSnapshot(F.collection(db, 'rooms', rid, 'screens'), s => { C.screens = new Map(s.docs.map(d => [d.id, d.data()])); changed(); }, () => {});
}

// flight/월요일/users/사용자 의 sec에는 비행 점수를 넣는다
// ── 랭킹 ── daily/날짜/users/사용자, weekly/월요일/users/사용자 에 공부한 초만 올린다. boards/사용자 에는 보여 줄 방을 둔다
export async function topOf(kind, key, n = 10) {
  const s = await F.getDocs(F.query(F.collection(db, kind, key, 'users'), F.orderBy('sec', 'desc'), F.limit(n)));
  if (s.metadata.fromCache) throw { code: 'unavailable' };
  return s.docs.map(d => ({ uid: d.id, sec: Number(d.data().sec) || 0 })).filter(r => r.sec > 0);
}
export const scoreOf = async (kind, key) => { const s = await F.getDoc(ref(kind, key, 'users', C.uid)); return s.exists() ? Number(s.data().sec) || 0 : 0; };
export const sendScore = (kind, key, sec) => closing ? null : F.setDoc(ref(kind, key, 'users', C.uid), { sec });
export const sendBoard = data => closing ? null : F.setDoc(ref('boards', C.uid), data);
export const boardOf = async uid => { const s = await F.getDoc(ref('boards', uid)); return s.exists() ? s.data() : null; };
export const sendPresence = data => closing ? null : F.setDoc(ref('presence', C.uid), data);   // 친구 목록에 보이는 지금 상태
export const presenceOf = async uid => { const s = await F.getDoc(ref('presence', uid)); return s.exists() ? s.data() : null; };
export const joinedAt = () => Date.parse(auth?.currentUser?.metadata?.creationTime) || 0;
export async function clearRank({ daily, weekly, flight = [] }) {
  const list = [ref('boards', C.uid), ...daily.map(d => ref('daily', d, 'users', C.uid)), ...weekly.map(w => ref('weekly', w, 'users', C.uid))];
  for (let i = 0; i < list.length; i += 400) { const b = F.writeBatch(db); for (const x of list.slice(i, i + 400)) b.delete(x); await b.commit(); }
  // 규칙을 아직 다시 게시하지 않았으면 비행 점수는 올라간 적이 없으므로 넘어간다
  for (const w of flight) await F.deleteDoc(ref('flight', w, 'users', C.uid)).catch(e => { if (e?.code !== 'permission-denied') throw e; });
}

// ── 계정 삭제: 남긴 것을 모두 지운 뒤 계정을 없앤다 ──
export async function removeAccount(pw, ranks) {
  const u = auth.currentUser, uid = u.uid, id = loginId();
  await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, pw));
  for (const r of [...C.rooms]) await leaveRoom(r.id);
  for (const r of [...C.invites]) await declineRoom(r.id).catch(() => {});
  for (const f of [...C.friends]) await unfriend(f);
  for (const r of [...C.incoming, ...C.outgoing]) await dropRequest(r);
  closing = true;
  if (ranks) await clearRank(ranks);
  await F.deleteDoc(ref('presence', uid)).catch(e => { if (e?.code !== 'permission-denied') throw e; });
  await F.deleteDoc(ref('states', uid));
  await F.deleteDoc(ref('profiles', uid));
  await F.deleteDoc(ref('ids', id));
  await F.deleteUser(u);
}
