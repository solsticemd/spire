// 계정(Firebase 로그인), 로비(빠른 매칭, 방 만들기, 코드 입장), 대기실.
// 설정 방법은 README.txt 의 "온라인 설정" 참고. 설정이 비어 있으면 오프라인(봇전)만 된다.

const LB = { db: null, auth: null, user: null, name: '', code: null, host: false, ref: null, members: {}, quick: false, started: false, timer: null, left: 0, mode: 'login', hero: null };

const fbConfigured = () => {
  const c = window.SPIRE_FIREBASE;
  return !!(window.firebase && c && c.apiKey && c.databaseURL && !/^(YOUR|여기)/.test(c.apiKey));
};
const show = (id, on, disp) => { const e = $(id); if (e) e.style.display = on ? (disp || 'flex') : 'none'; };
const toEmail = (id) => id.toLowerCase() + '@spire-game.app';
const lmsg = (t) => { const e = $('lobbyMsg'); if (e) e.textContent = t || ''; };
const MAXTEAM = 3;

window.onHeroChosen = (id) => { LB.hero = id; };

window.lobbyInit = function () {
  const ui = /ui=(auth|sign|room)/.exec(location.search); // 화면 미리보기용
  if (ui) {
    setupAuthForm();
    show('start', false);
    if (ui[1] === 'room') {
      LB.user = { uid: 'a' }; LB.code = 'K7M2Q'; LB.host = true; LB.quick = true; LB.left = 18;
      LB.members = { a: { name: 'ycycy', hero: 'lin', team: 0 }, b: { name: 'friend01', hero: 'bark', team: 0 }, c: { name: 'minjun', hero: 'lin', team: 1 } };
      $('rCode').textContent = 'K7M2Q'; $('rLink').value = 'https://example.github.io/spire/?room=K7M2Q';
      show('room', true); renderRoom();
    } else { show('auth', true); if (ui[1] === 'sign') $('tSign').click(); }
    return;
  }
  $('aOffline').addEventListener('click', () => { show('auth', false); show('start', true); show('acct', false); show('online', false); });
  if (!fbConfigured() || location.protocol === 'file:') {
    show('start', true);
    $('offlineNote').style.display = 'block';
    if (location.protocol === 'file:' && fbConfigured()) $('offlineNote').textContent = '파일로 직접 열면 온라인이 안 돼요. 웹 주소(https)로 열어 주세요. 지금은 혼자 연습만 가능해요.';
    return;
  }
  firebase.initializeApp(window.SPIRE_FIREBASE);
  LB.auth = firebase.auth();
  LB.db = firebase.database();
  setupAuthForm();
  LB.auth.onAuthStateChanged((user) => {
    LB.user = user;
    if (user) {
      LB.name = (user.email || '').split('@')[0];
      $('acctName').textContent = LB.name;
      show('auth', false); show('start', true); show('acct', true, 'block'); show('online', true);
      const m = /[?&]room=([A-Za-z0-9]+)/.exec(location.search);
      if (m && !LB.code && !LB.started) { $('joinCode').value = m[1].toUpperCase(); lmsg('초대받은 방 ' + m[1].toUpperCase() + ' — 영웅을 고르면 입장합니다'); LB.pendingJoin = m[1].toUpperCase(); }
    } else {
      show('start', false); show('auth', true);
    }
  });
  $('logout').addEventListener('click', () => LB.auth.signOut());
  $('qm').addEventListener('click', () => guard(quickMatch));
  $('mk').addEventListener('click', () => guard(() => createRoom(false)));
  $('jn').addEventListener('click', () => guard(() => joinRoom($('joinCode').value)));
  $('rLeave').addEventListener('click', () => leaveRoom());
  $('rStart').addEventListener('click', () => hostStart());
  $('rTeam').addEventListener('click', switchTeam);
  $('rCopy').addEventListener('click', () => {
    const el = $('rLink'); el.select();
    try { navigator.clipboard.writeText(el.value); $('rMsg').textContent = '초대 링크를 복사했어요'; } catch (e) { document.execCommand('copy'); }
  });
  NET.onStart = (m) => { LB.started = true; startGuest(m); lockPointer(); };
  NET.onClosed = () => { if (G.started && !G.over) netLost('방장과 연결이 끊겼어요'); else if (!G.started) leaveRoom('방장과 연결이 끊겼어요'); };
  setInterval(() => { // 게임이 끝나면 방장이 방을 지운다
    if (LB.host && G.over && LB.ref) { LB.ref.remove().catch(() => {}); LB.ref = null; }
  }, 2000);
  const ids = $('heroes');
  ids.addEventListener('click', () => {
    if (LB.pendingJoin && LB.hero) { const c = LB.pendingJoin; LB.pendingJoin = null; guard(() => joinRoom(c)); }
  });
};

function guard(fn) {
  if (!LB.hero) { lmsg('먼저 영웅을 고르세요'); return; }
  lmsg('');
  Promise.resolve().then(fn).catch((e) => lmsg(typeof e === 'string' ? e : '오류: ' + (e && e.message ? e.message : e)));
}

// ---------- 로그인 / 회원가입 ----------
function setupAuthForm() {
  const setMode = (m) => {
    LB.mode = m;
    $('tLogin').classList.toggle('on', m === 'login'); $('tSign').classList.toggle('on', m === 'sign');
    $('aEmail').style.display = m === 'sign' ? 'block' : 'none';
    $('aPw2').style.display = m === 'sign' ? 'block' : 'none';
    $('aGo').textContent = m === 'sign' ? 'SIGN UP' : 'LOGIN';
    $('aPw').autocomplete = m === 'sign' ? 'new-password' : 'current-password';
    $('aErr').textContent = '';
  };
  $('tLogin').addEventListener('click', () => setMode('login'));
  $('tSign').addEventListener('click', () => setMode('sign'));
  $('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('aId').value.trim(), pw = $('aPw').value, err = $('aErr');
    err.textContent = '';
    if (!/^[A-Za-z0-9_]{3,16}$/.test(id)) { err.textContent = '아이디는 영문, 숫자, _ 로 3~16자여야 해요'; return; }
    if (pw.length < 6) { err.textContent = '비밀번호는 6자 이상이어야 해요'; return; }
    $('aGo').disabled = true;
    try {
      if (LB.mode === 'sign') {
        const email = $('aEmail').value.trim();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw { code: 'my/email' };
        if (pw !== $('aPw2').value) throw { code: 'my/pw2' };
        const cred = await LB.auth.createUserWithEmailAndPassword(toEmail(id), pw);
        await LB.db.ref('users/' + cred.user.uid).set({ name: id, email, createdAt: firebase.database.ServerValue.TIMESTAMP });
      } else {
        await LB.auth.signInWithEmailAndPassword(toEmail(id), pw);
      }
    } catch (ex) {
      const map = {
        'auth/email-already-in-use': '이미 사용 중인 아이디예요',
        'auth/invalid-credential': '아이디 또는 비밀번호가 틀렸어요',
        'auth/wrong-password': '아이디 또는 비밀번호가 틀렸어요',
        'auth/user-not-found': '아이디 또는 비밀번호가 틀렸어요',
        'auth/weak-password': '비밀번호가 너무 약해요 (6자 이상)',
        'auth/too-many-requests': '시도가 너무 많아요. 잠시 후 다시 해 주세요',
        'auth/network-request-failed': '인터넷 연결을 확인해 주세요',
        'auth/operation-not-allowed': 'Firebase에서 "이메일/비밀번호" 로그인을 켜 주세요 (README 참고)',
        'my/email': '이메일 형식이 올바르지 않아요',
        'my/pw2': '비밀번호 확인이 다릅니다',
      };
      err.textContent = map[ex.code] || '오류: ' + (ex.message || ex.code);
    }
    $('aGo').disabled = false;
  });
}

// ---------- 방 ----------
const genCode = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };

async function createRoom(open) {
  const code = genCode(), uid = LB.user.uid;
  const ref = LB.db.ref('rooms/' + code);
  await ref.set({ host: uid, open: !!open, status: 'lobby', createdAt: firebase.database.ServerValue.TIMESTAMP, members: { [uid]: { name: LB.name, hero: LB.hero, team: 0 } } });
  ref.onDisconnect().remove();
  LB.quick = !!open;
  enterRoom(code, true);
}

async function joinRoom(raw) {
  const code = (raw || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(code)) throw '방 코드는 5자리예요';
  const uid = LB.user.uid, ref = LB.db.ref('rooms/' + code);
  const r = (await ref.once('value')).val();
  if (!r) throw '방을 찾을 수 없어요';
  if (r.status !== 'lobby') throw '이미 시작한 방이에요';
  const mem = r.members || {}, ids = Object.keys(mem);
  const cnt = [0, 0];
  ids.forEach((i) => { if (i !== uid) cnt[mem[i].team]++; });
  const team = cnt[0] <= cnt[1] ? 0 : 1;
  if (cnt[team] >= MAXTEAM) throw '방이 가득 찼어요';
  await ref.child('members/' + uid).set({ name: LB.name, hero: LB.hero, team });
  ref.child('members/' + uid).onDisconnect().remove();
  enterRoom(code, false);
}

async function quickMatch() {
  lmsg('방을 찾는 중…');
  const snap = await LB.db.ref('rooms').orderByChild('open').equalTo(true).limitToFirst(20).once('value');
  const cands = [];
  snap.forEach((c) => {
    const r = c.val();
    if (r.status === 'lobby' && r.host !== LB.user.uid && Date.now() - (r.createdAt || 0) < 20 * 60 * 1000 && Object.keys(r.members || {}).length < 6) cands.push(c.key);
  });
  for (const code of cands) {
    try { await joinRoom(code); return; } catch (e) { /* 다음 방 */ }
  }
  lmsg('');
  await createRoom(true);
}

function enterRoom(code, isHost) {
  const uid = LB.user.uid;
  LB.code = code; LB.host = isHost; LB.started = false;
  LB.ref = LB.db.ref('rooms/' + code);
  show('start', false); show('room', true);
  $('rCode').textContent = code;
  $('rLink').value = location.href.split('?')[0] + '?room=' + code;
  $('rStart').style.display = isHost ? 'inline-block' : 'none';
  $('rMsg').textContent = '';
  LB.ref.on('value', (snap) => {
    const r = snap.val();
    if (!r) { if (!LB.started && LB.code) leaveRoom('방이 사라졌어요'); return; }
    LB.members = r.members || {};
    LB.hostId = r.host;
    if (!LB.members[uid] && !LB.started && LB.code) { leaveRoom('방에서 나왔어요'); return; }
    renderRoom();
  });
  if (isHost) {
    NET.role = 'host-lobby';
    LB.ref.child('members').on('child_added', (s) => {
      const id = s.key;
      if (id === uid || NET.peers[id]) return;
      LB.ref.child('signal/' + id).remove().catch(() => {}).then(() => {
        if (!LB.code || NET.peers[id]) return;
        hostConnect(LB.db, code, id, s.val().name, () => { LB.ref.child('signal/' + id).remove(); renderRoom(); });
      });
    });
    LB.ref.child('members').on('child_removed', (s) => { const p = NET.peers[s.key]; if (p && !LB.started) peerGone(p); if (LB.ref) LB.ref.child('signal/' + s.key).remove().catch(() => {}); renderRoom(); });
    NET.onPeerGone = () => renderRoom();
    if (LB.quick) { LB.left = 30; clearInterval(LB.timer); LB.timer = setInterval(quickTick, 1000); }
  } else {
    guestConnect(LB.db, code, uid, () => { renderRoom(); });
  }
}

function quickTick() {
  if (!LB.host || LB.started || !LB.code) { clearInterval(LB.timer); return; }
  const n = Object.keys(LB.members).length;
  if (n >= 6 && LB.left > 3) LB.left = 3;
  LB.left--;
  renderRoom();
  if (LB.left <= 0) { clearInterval(LB.timer); hostStart(); }
}

function renderRoom() {
  if (!LB.code) return;
  const uid = LB.user.uid, m = LB.members;
  const teams = [[], []];
  Object.keys(m).forEach((id) => teams[m[id].team].push(id));
  const el = $('rList');
  el.innerHTML = '';
  [0, 1].forEach((t) => {
    const col = document.createElement('div');
    col.className = 'tcol t' + t;
    const h = document.createElement('b');
    h.textContent = CONFIG.TEAM_NAMES[t] + ' Team';
    col.appendChild(h);
    for (let i = 0; i < MAXTEAM; i++) {
      const id = teams[t][i], row = document.createElement('div');
      row.className = 'slot';
      if (id) {
        const mm = m[id], hn = HEROES[mm.hero] ? HEROES[mm.hero].name : '?';
        const conn = LB.host ? (id === uid || (NET.peers[id] && NET.peers[id].open) ? '' : ' (연결 중…)') : '';
        row.textContent = mm.name + ' · ' + hn + (id === uid ? ' (나)' : '') + (m[id] && id === (LB.hostId || '') ? ' ★' : '') + conn;
      } else { row.textContent = '봇 (빈 자리)'; row.classList.add('bot'); }
      col.appendChild(row);
    }
    el.appendChild(col);
  });
  const n = Object.keys(m).length;
  $('rInfo').textContent = LB.host
    ? (LB.quick ? '빠른 매칭 대기 중 · ' + Math.max(0, LB.left) + '초 뒤 자동 시작 (빈 자리는 봇) · ' : '친구에게 초대 링크나 코드를 보내세요 · ') + n + '/6명'
    : '방장이 시작하기를 기다리는 중 · ' + n + '/6명';
}

async function switchTeam() {
  const uid = LB.user.uid, me = LB.members[uid];
  if (!me) return;
  const other = 1 - me.team;
  const cnt = Object.values(LB.members).filter((x) => x.team === other).length;
  if (cnt >= MAXTEAM) { $('rMsg').textContent = '상대 팀이 가득 찼어요'; return; }
  await LB.ref.child('members/' + uid + '/team').set(other);
}

async function hostStart() {
  if (!LB.host || LB.started || !LB.ref) return;
  const uid = LB.user.uid;
  LB.started = true;
  clearInterval(LB.timer);
  const roster = [];
  for (const id of Object.keys(LB.members)) {
    const mm = LB.members[id];
    if (id === uid || (NET.peers[id] && NET.peers[id].open)) roster.push({ uid: id, name: mm.name, hero: mm.hero, team: mm.team });
    else { LB.ref.child('members/' + id).remove(); if (NET.peers[id]) peerGone(NET.peers[id]); }
  }
  try { await LB.ref.update({ status: 'playing', open: false }); } catch (e) { /* 무시 */ }
  show('room', false);
  startHost(roster, uid);
  lockPointer();
}

function leaveRoom(msg) {
  clearInterval(LB.timer);
  const ref = LB.ref, uid = LB.user && LB.user.uid;
  LB.code = null; LB.ref = null; LB.started = false;
  if (ref) {
    ref.off(); ref.child('members').off();
    if (LB.host) ref.remove().catch(() => {}); else if (uid) ref.child('members/' + uid).remove().catch(() => {});
  }
  for (const id in NET.peers) { try { NET.peers[id].pc.close(); } catch (e) { /* 무시 */ } delete NET.peers[id]; }
  if (NET.link && NET.link.pc) { try { NET.link.pc.close(); } catch (e) { /* 무시 */ } }
  NET.link = null; NET.role = 'offline';
  LB.host = false;
  show('room', false); show('start', true);
  lmsg(msg || '');
}

function netLost(msg) {
  if (G.over) return;
  G.over = true;
  document.exitPointerLock && document.exitPointerLock();
  show('end', true);
  $('endTitle').textContent = '연결 끊김';
  $('endSub').textContent = msg;
}
