// 온라인: "방장 서버" 방식.
// 방장 브라우저가 게임을 시뮬레이션한다(서버 권위). 참가자는 입력만 보내고 스냅샷을 받아 그린다.
// 연결은 WebRTC 데이터 채널(rel: 순서 보장, fast: 유실 허용), 연결 정보 교환은 Firebase 실시간 DB를 쓴다.

const NET = {
  role: 'offline', // 'offline' | 'host' | 'guest'
  peers: {},       // 방장: uid -> peer
  link: null,      // 참가자: 방장으로 보내는 통로 {send(kind,obj)}
  evq: [],
  snapT: 0, inpT: 0,
  lastAct: {},
  myId: 0,
  snaps: 0, evs: 0,
  onHello: null, onStart: null, onClosed: null,
};
const RTC_CFG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] };

function netEmit(ev) { if (NET.role === 'host') NET.evq.push(ev); }

function netFlush() {
  if (NET.role !== 'host' || !NET.evq.length) return;
  const msg = { t: 'ev', list: NET.evq };
  NET.evq = [];
  for (const id in NET.peers) NET.peers[id].send('rel', msg);
}

// ================= 방장 쪽 =================
function buildSnap(p) {
  const me = p.unit, team = me.team, u = [];
  for (const e of G.units) {
    if (e.type === 'structure') { u.push([e.id, 's', Math.round(e.hp), e.dead ? 1 : 0]); continue; }
    if (e.dead && e.type === 'minion') continue;
    if (e.team !== team && !(e.seenT && e.seenT[team])) continue;
    if (e.type === 'hero') u.push([e.id, 'h', e.team, e.heroId, e.name, r2(e.x), r2(e.y), r2(e.z), r2(e.yaw), Math.round(e.hp), Math.round(e.maxhp), e.level, e.dead ? 1 : 0, e.kills, e.deaths]);
    else u.push([e.id, 'm', e.team, e.mtype, r2(e.x), r2(e.y), r2(e.z), r2(e.yaw), Math.round(e.hp), Math.round(e.maxhp)]);
  }
  const left = (t) => Math.max(0, r2(t - G.time));
  return {
    t: 'snap', T: r2(G.time), k: G.kills, tw: G.towersLeft, u,
    me: {
      lv: me.level, xp: Math.round(me.xp), hp: Math.round(me.hp), mh: Math.round(me.maxhp),
      cd: [left(me.cd.Q), left(me.cd.E), left(me.cd.Shift), left(me.cd.F)], rk: [me.rank.Q, me.rank.E, me.rank.Shift, me.rank.F],
      am: me.ammo, rl: me.reloadEnd > G.time ? left(me.reloadEnd) : 0, dd: me.dead ? 1 : 0, rs: me.dead ? left(me.respawnAt) : 0,
    },
  };
}

function netHostSnap(dt) {
  NET.snapT -= dt;
  if (NET.snapT > 0) return;
  NET.snapT = 1 / 15;
  for (const id in NET.peers) {
    const p = NET.peers[id];
    if (p.unit) p.send('fast', buildSnap(p));
  }
}

const fin = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);

function hostOnMsg(peer, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'hello') { if (NET.onHello) NET.onHello(peer); return; }
  const u = peer.unit;
  if (!u) return;
  if (m.t === 'inp') {
    u.inp = {
      yaw: fin(m.yaw), pitch: Math.max(-1.45, Math.min(1.45, fin(m.pitch))),
      wx: fin(m.wx), wz: fin(m.wz), jump: !!m.jump, sc: !!m.sc, fire: !!m.fire,
      pt: Array.isArray(m.pt) && m.pt.length === 3 ? m.pt.map(fin) : null, at: G.time,
    };
  } else if (m.t === 'act') {
    if (peer.acts.length < 8) peer.acts.push({ key: String(m.key), pt: m.pt });
  }
}

function aimFromPt(u, pt) {
  const o = eyeOf(u);
  let d = null;
  if (pt && pt.length === 3) {
    d = V3(pt[0] - o.x, pt[1] - o.y, pt[2] - o.z);
    if (d.lengthSq() < 0.25) d = null;
  }
  if (!d) d = V3(-Math.sin(u.yaw) * Math.cos(u.pitch), Math.sin(u.pitch), -Math.cos(u.yaw) * Math.cos(u.pitch));
  return { o, d: d.normalize() };
}

// 원격 플레이어(사람)의 영웅을 입력대로 움직인다.
function remoteTick(u, dt) {
  updateHeroCommon(u, dt);
  if (u.dead) { u.peer.acts.length = 0; return; }
  const i = u.inp;
  if (!i || G.time - i.at > 1.5) { heroTick(u, dt, 0, 0, 1); return; }
  u.yaw = i.yaw; u.pitch = i.pitch;
  let wx = i.wx, wz = i.wz;
  const l = Math.hypot(wx, wz);
  if (l > 1) { wx /= l; wz /= l; }
  if (i.jump && u.grounded && u.stun <= G.time) { u.vy = CONFIG.JUMP; u.grounded = false; u.fallY = u.y; }
  u.scoped = !!(i.sc && HEROES[u.heroId].rmb && u.stun <= G.time);
  const acts = u.peer.acts;
  while (acts.length) {
    const a = acts.shift();
    if (a.key === 'R') {
      const r = HEROES[u.heroId].resource;
      if (r.type === 'ammo' && u.ammo < r.max && u.reloadEnd <= G.time) u.reloadEnd = G.time + r.reload;
    } else if (SKILL_KEYS.includes(a.key)) castSkill(u, a.key, aimFromPt(u, Array.isArray(a.pt) ? a.pt.map(fin) : null));
  }
  if (i.fire) tryBasic(u, aimFromPt(u, i.pt));
  heroTick(u, dt, wx, wz, 1);
}

function peerGone(peer) {
  if (!peer || peer.gone) return;
  peer.gone = true;
  delete NET.peers[peer.id];
  try { peer.pc && peer.pc.close(); } catch (e) { /* 무시 */ }
  const u = peer.unit;
  if (u && G.started && !G.over) {
    u.remote = false; u.bot = true; u.peer = null;
    pushFeed(u.name + ' 연결 끊김 → 봇이 대신합니다', '#cccccc');
  }
  if (NET.onPeerGone) NET.onPeerGone(peer);
}

function newPeerObj(id, name) {
  return { id, name, unit: null, acts: [], open: false, gone: false, send() {} };
}

// ================= 참가자 쪽 =================
function guestSend(kind, obj) { if (NET.link) NET.link.send(kind, obj); }

function guestOnMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'snap') { NET.snaps++; if (G.started && G.player) guestApplySnap(m); }
  else if (m.t === 'ev') { NET.evs++; if (G.started) guestEvents(m.list); }
  else if (m.t === 'start') { if (NET.onStart) NET.onStart(m); }
}

function guestApplySnap(s) {
  G.time = s.T;
  G.kills = s.k; G.towersLeft = s.tw;
  const present = new Set();
  for (const r of s.u) {
    const id = r[0], tp = r[1];
    if (tp === 's') {
      const st = G.byId[id];
      if (!st) continue;
      st.hp = r[2];
      if (r[3] && !st.dead) {
        st.dead = true; st.mesh.visible = false;
        addFx('ring', st.x, st.y + 1, st.z, st.radius * 4, 0xffa500, 0.8);
      }
      continue;
    }
    let u = G.byId[id];
    if (tp === 'h') {
      if (!u) u = proxyHero(id, r[3], r[2], r[4]);
      u.tx = r[5]; u.ty = r[6]; u.tz = r[7]; u.tyaw = r[8];
      u.hp = r[9]; u.maxhp = r[10]; u.level = r[11]; u.dead = !!r[12]; u.kills = r[13]; u.deaths = r[14];
    } else {
      if (!u) u = proxyMinion(id, r[3], r[2]);
      u.tx = r[4]; u.ty = r[5]; u.tz = r[6]; u.tyaw = r[7]; u.hp = r[8]; u.maxhp = r[9];
    }
    if (u.fresh) { u.x = u.tx; u.y = u.ty; u.z = u.tz; u.yaw = u.tyaw; u.fresh = false; }
    u.seen = true;
    present.add(id);
  }
  for (let i = G.units.length - 1; i >= 0; i--) {
    const u = G.units[i];
    if (!u.proxy || present.has(u.id)) continue;
    if (u.type === 'minion') { G.scene.remove(u.mesh); G.units.splice(i, 1); delete G.byId[u.id]; }
    else if (u !== G.player) { u.seen = false; u.mesh.visible = false; }
  }
  const P = G.player, m = s.me;
  if (m.hp < P.hp - 0.5) P.lastHit = G.time;
  P.level = m.lv; P.xp = m.xp; P.hp = m.hp; P.maxhp = m.mh;
  P.cd = { Q: G.time + m.cd[0], E: G.time + m.cd[1], Shift: G.time + m.cd[2], F: G.time + m.cd[3] };
  P.rank = { Q: m.rk[0], E: m.rk[1], Shift: m.rk[2], F: m.rk[3] };
  P.ammo = m.am; P.reloadEnd = m.rl ? G.time + m.rl : 0;
  P.dead = !!m.dd; P.respawnAt = G.time + m.rs;
}

function guestEvents(list) {
  const P = G.player;
  for (const e of list) {
    switch (e.e) {
      case 'fx': addFx(...e.a); break;
      case 'bm': addBeam(V3(e.a[0], e.a[1], e.a[2]), V3(e.a[3], e.a[4], e.a[5]), e.a[6], e.a[7], e.a[8]); break;
      case 'dm': G.floaters.push({ x: e.x, y: e.y, z: e.z, text: String(e.n), color: e.s === NET.myId ? '#ffd23f' : e.t === NET.myId ? '#ff5a5a' : '#ffffff', t: G.time }); if (G.floaters.length > 40) G.floaters.shift(); break;
      case 'fd': pushFeed(e.x, e.c); break;
      case 'sm': G.vis.push({ obj: makeSmokeVis(e.x, e.y, e.z, e.r), until: G.time + e.l }); break;
      case 'tr': if (e.tm === P.team) G.vis.push({ obj: makeTrapVis(e.x, e.y, e.z), until: G.time + e.l }); break;
      case 'wl': G.vis.push({ obj: makeWallVis(e.x, e.z, e.b, e.yw, e.w, e.h), until: G.time + e.l }); break;
      case 'end': endGame(e.w); break;
    }
  }
}

function guestSmooth(dt) {
  const k = Math.min(1, dt * 18);
  for (const u of G.units) {
    if (!u.proxy) continue;
    const d = Math.hypot(u.tx - u.x, u.ty - u.y, u.tz - u.z);
    if (d > 6) { u.x = u.tx; u.y = u.ty; u.z = u.tz; }
    else { u.x += (u.tx - u.x) * k; u.y += (u.ty - u.y) * k; u.z += (u.tz - u.z) * k; }
    if (u !== G.player) {
      let dy = u.tyaw - u.yaw;
      while (dy > Math.PI) dy -= 2 * Math.PI;
      while (dy < -Math.PI) dy += 2 * Math.PI;
      u.yaw += dy * k;
    }
    u.floor = floorOfY(u.y);
    u.mesh.position.set(u.x, u.y, u.z);
    u.mesh.rotation.y = u.yaw;
    if (u.type === 'hero') {
      if (u === G.player) u.mesh.visible = !u.dead && !G.fp;
      else u.mesh.visible = u.seen && !u.dead;
    }
  }
  for (let i = G.vis.length - 1; i >= 0; i--) {
    if (G.time > G.vis[i].until) { G.scene.remove(G.vis[i].obj); G.vis.splice(i, 1); }
  }
}

// ================= WebRTC 연결 (Firebase 실시간 DB로 신호 교환) =================
function setupChannel(ch, onmsg) {
  ch.onmessage = (e) => { try { onmsg(JSON.parse(e.data)); } catch (err) { /* 무시 */ } };
}

function hostConnect(db, code, uid, name, onOpen) {
  const pc = new RTCPeerConnection(RTC_CFG);
  const rel = pc.createDataChannel('rel');
  const fast = pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 });
  const peer = newPeerObj(uid, name);
  peer.pc = pc;
  peer.send = (kind, obj) => {
    const ch = kind === 'fast' ? fast : rel;
    if (ch.readyState === 'open') ch.send(JSON.stringify(obj));
  };
  NET.peers[uid] = peer;
  rel.onopen = () => { peer.open = true; if (onOpen) onOpen(peer); };
  rel.onclose = () => peerGone(peer);
  setupChannel(rel, (m) => hostOnMsg(peer, m));
  setupChannel(fast, (m) => hostOnMsg(peer, m));
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') peerGone(peer); };
  const sig = db.ref('rooms/' + code + '/signal/' + uid);
  const pending = [];
  let remoteSet = false;
  pc.onicecandidate = (e) => { if (e.candidate) sig.child('hc').push(JSON.stringify(e.candidate)); };
  sig.child('answer').on('value', async (snap) => {
    const v = snap.val();
    if (!v || remoteSet) return;
    remoteSet = true;
    await pc.setRemoteDescription(JSON.parse(v));
    for (const c of pending) pc.addIceCandidate(c).catch(() => {});
    pending.length = 0;
  });
  sig.child('gc').on('child_added', (snap) => {
    const c = JSON.parse(snap.val());
    if (remoteSet) pc.addIceCandidate(c).catch(() => {}); else pending.push(c);
  });
  pc.createOffer().then((off) => pc.setLocalDescription(off)).then(() => sig.child('offer').set(JSON.stringify(pc.localDescription)));
  return peer;
}

function guestConnect(db, code, uid, onOpen) {
  const pc = new RTCPeerConnection(RTC_CFG);
  NET.role = 'guest';
  const chans = {};
  NET.link = { send(kind, obj) { const ch = chans[kind === 'fast' ? 'fast' : 'rel']; if (ch && ch.readyState === 'open') ch.send(JSON.stringify(obj)); }, pc };
  pc.ondatachannel = (e) => {
    const ch = e.channel;
    chans[ch.label] = ch;
    setupChannel(ch, guestOnMsg);
    if (ch.label === 'rel') {
      ch.onopen = () => { if (onOpen) onOpen(); };
      ch.onclose = () => { if (NET.onClosed) NET.onClosed(); };
    }
  };
  const sig = db.ref('rooms/' + code + '/signal/' + uid);
  const pending = [];
  let remoteSet = false;
  pc.onicecandidate = (e) => { if (e.candidate) sig.child('gc').push(JSON.stringify(e.candidate)); };
  sig.child('offer').on('value', async (snap) => {
    const v = snap.val();
    if (!v || remoteSet) return;
    remoteSet = true;
    await pc.setRemoteDescription(JSON.parse(v));
    for (const c of pending) pc.addIceCandidate(c).catch(() => {});
    pending.length = 0;
    const ans = await pc.createAnswer();
    await pc.setLocalDescription(ans);
    sig.child('answer').set(JSON.stringify(pc.localDescription));
  });
  sig.child('hc').on('child_added', (snap) => {
    const c = JSON.parse(snap.val());
    if (remoteSet) pc.addIceCandidate(c).catch(() => {}); else pending.push(c);
  });
  return pc;
}

// ================= 테스트용 가짜 통로 (두 iframe을 postMessage로 연결) =================
function netMockInit(role) {
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || !d.spireNet) return;
    if (role === 'host') { const p = NET.peers.mock; if (p) hostOnMsg(p, d.msg); }
    else guestOnMsg(d.msg);
  });
  if (role === 'host') {
    const p = newPeerObj('mock', '게스트');
    p.open = true;
    p.send = (k, o) => parent.postMessage({ spireNet: true, to: 'guest', msg: JSON.parse(JSON.stringify(o)) }, '*');
    NET.peers.mock = p;
  } else {
    NET.role = 'guest';
    NET.link = { send: (k, o) => parent.postMessage({ spireNet: true, to: 'host', msg: o }, '*') };
  }
}
