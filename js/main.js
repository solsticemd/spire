// 메인: 초기화, 입력, 카메라, 게임 루프. (오프라인 / 방장 / 참가자 세 가지 방식)

const IN = { keys: {}, lmb: false, rmb: false, locked: false, sens: 0.0022, paused: false };
let renderer, chosen = null, viewGun = null;

// ---------- 장면 준비 ----------
function initScene(heroId) {
  const scene = new THREE.Scene();
  G.scene = scene;
  G.camera = new THREE.PerspectiveCamera(78, innerWidth / innerHeight, 0.1, 400);
  scene.add(G.camera);
  buildWorld(scene);
  artSetup(renderer, scene); artAimInit(scene);
  buildStructures();
  viewGun = new THREE.Mesh(GEO.box, new THREE.MeshLambertMaterial({ color: HEROES[heroId].color }));
  viewGun.scale.set(0.12, 0.14, 0.7);
  viewGun.position.set(0.3, -0.26, -0.6);
  G.camera.add(viewGun);
  G.fp = false;
}

function showGame() {
  G.started = true;
  buildHud();
  $('hud').style.display = 'block';
  ['start', 'auth', 'room'].forEach((id) => { const e = $(id); if (e) e.style.display = 'none'; });
}

const pickHero = () => { const ids = Object.keys(HEROES); return ids[Math.floor(Math.random() * ids.length)]; };

// 오프라인: 나 + 아군 봇 2 vs 적 봇 3
function startGame(heroId) {
  initScene(heroId);
  G.player = spawnHero(heroId, 0, 1, true, '나');
  spawnHero(pickHero(), 0, 0, false, '아군 A');
  spawnHero(pickHero(), 0, 2, false, '아군 B');
  for (let f = 0; f < 3; f++) spawnHero(pickHero(), 1, f, false, '적 ' + 'ABC'[f]);
  showGame();
  queueWave();
  G.nextWave = CONFIG.FIRST_WAVE + CONFIG.WAVE_INTERVAL;
  notice('적 심장을 부수세요! 첫 병력은 곧 나옵니다');
}

// 온라인(방장): roster = [{uid,name,hero,team}], 빈 자리는 봇. 참가자 연결은 NET.peers[uid]에 이미 있어야 한다.
function startHost(roster, myUid) {
  const me = roster.find((m) => m.uid === myUid);
  initScene(me.hero);
  NET.role = 'host';
  let bn = 0;
  for (const team of [0, 1]) {
    const humans = roster.filter((m) => m.team === team);
    [1, 0, 2].forEach((f, i) => {
      const m = humans[i];
      if (!m) { spawnHero(pickHero(), team, f, false, '봇 ' + (++bn)); return; }
      const isMe = m.uid === myUid;
      const u = spawnHero(m.hero, team, f, isMe, m.name);
      if (isMe) G.player = u;
      else { u.bot = false; u.remote = true; u.peer = NET.peers[m.uid]; u.peer.unit = u; }
    });
  }
  showGame();
  queueWave();
  G.nextWave = CONFIG.FIRST_WAVE + CONFIG.WAVE_INTERVAL;
  const heroes = G.units.filter((u) => u.type === 'hero').map((u) => ({ id: u.id, heroId: u.heroId, team: u.team, name: u.name, x: r2(u.x), y: r2(u.y), z: r2(u.z) }));
  for (const id in NET.peers) {
    const p = NET.peers[id];
    if (p.unit) p.send('rel', { t: 'start', you: p.unit.id, heroes });
  }
  notice('온라인 대전 시작! 적 심장을 부수세요');
}

// 온라인(참가자): 방장이 보낸 시작 정보로 화면을 만든다.
function startGuest(m) {
  if (G.started) return;
  const mine = m.heroes.find((h) => h.id === m.you);
  initScene(mine.heroId);
  NET.role = 'guest';
  NET.myId = m.you;
  for (const h of m.heroes) {
    const u = proxyHero(h.id, h.heroId, h.team, h.name);
    u.x = u.tx = h.x; u.y = u.ty = h.y; u.z = u.tz = h.z; u.fresh = false;
  }
  G.player = G.byId[m.you];
  G.player.isPlayer = true;
  showGame();
  notice('온라인 대전 시작! 적 심장을 부수세요');
}

function setupRenderer() {
  renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setSize(innerWidth, innerHeight, false);
  window.addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight, false);
    if (G.camera) { G.camera.aspect = innerWidth / innerHeight; G.camera.updateProjectionMatrix(); }
  });
}

// ---------- 입력 ----------
function lockPointer() {
  const c = $('game');
  try { const p = c.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* 방향키로 시점 조작 가능 */ }
}

function setupInput() {
  window.addEventListener('keydown', (e) => {
    if (!G.started) return;
    const t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA') return;
    if (e.code === 'Tab') e.preventDefault();
    const k = e.code;
    IN.keys[k] = true;
    if (e.repeat) return;
    if (k === 'KeyC') cycleMapFloor();
    if (k === 'KeyR') {
      const P = G.player;
      if (NET.role === 'guest') guestSend('rel', { t: 'act', key: 'R' });
      else if (P.heroId === 'lin' && P.ammo < HEROES.lin.resource.max && P.reloadEnd <= G.time) P.reloadEnd = G.time + HEROES.lin.resource.reload;
    }
    if (k === 'KeyP' && NET.role === 'offline') togglePause();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { IN.keys[e.code] = false; });
  window.addEventListener('blur', () => { IN.keys = {}; IN.lmb = IN.rmb = false; });
  window.addEventListener('mousemove', (e) => {
    if (!G.started || !IN.locked || IN.paused) return;
    const P = G.player;
    P.yaw -= e.movementX * IN.sens;
    P.pitch = Math.max(-1.45, Math.min(1.45, P.pitch - e.movementY * IN.sens));
  });
  window.addEventListener('mousedown', (e) => {
    if (!G.started || G.over) return;
    if (IN.paused) { togglePause(); return; }
    if (!IN.locked) lockPointer();
    if (e.button === 0) IN.lmb = true;
    if (e.button === 2) IN.rmb = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) IN.lmb = false;
    if (e.button === 2) IN.rmb = false;
  });
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('pointerlockchange', () => { IN.locked = document.pointerLockElement === $('game'); });
}

function cycleMapFloor() {
  const order = [-1, 0, 1, 2];
  H.mapFloor = order[(order.indexOf(H.mapFloor) + 1) % order.length];
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', parseInt(b.dataset.f, 10) === H.mapFloor));
}

function togglePause() {
  if (G.over || NET.role !== 'offline') return;
  IN.paused = !IN.paused;
  $('paused').style.display = IN.paused ? 'flex' : 'none';
  if (IN.paused && document.exitPointerLock) document.exitPointerLock();
  else if (!IN.paused) lockPointer();
}

// ---------- 플레이어 ----------
function playerAim() {
  const P = G.player, cam = G.camera;
  const dirCam = new THREE.Vector3();
  cam.getWorldDirection(dirCam);
  const eye = eyeOf(P);
  const hit = firstEnemyOnRay(cam.position, dirCam, 200, P.team, false);
  const pt = cam.position.clone().addScaledVector(dirCam, hit.t);
  let d = pt.clone().sub(eye);
  if (d.lengthSq() < 1 || d.dot(dirCam) < 0) d = dirCam.clone();
  return { o: eye, d: d.normalize(), pt: [r2(pt.x), r2(pt.y), r2(pt.z)] };
}

// 키보드 입력 -> 이동 방향. 길찾기 중이면 그 방향.
function moveWish(P, dt) {
  const k = IN.keys;
  if (k.ArrowLeft) P.yaw += 2.2 * dt;
  if (k.ArrowRight) P.yaw -= 2.2 * dt;
  if (k.ArrowUp) P.pitch = Math.min(1.45, P.pitch + 1.6 * dt);
  if (k.ArrowDown) P.pitch = Math.max(-1.45, P.pitch - 1.6 * dt);
  const fwd = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), strafe = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
  let wx = 0, wz = 0;
  if (fwd || strafe) {
    P.nav = null;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    wx = fx * fwd + rx * strafe; wz = fz * fwd + rz * strafe;
    const l = Math.hypot(wx, wz); wx /= l; wz /= l;
  } else if (P.nav) {
    const n = navWish(P, P.nav.x, P.nav.z, P.nav.f);
    wx = n.wx; wz = n.wz;
    if (n.done) { P.nav = null; notice('도착'); }
  }
  return { wx, wz };
}

function playerTick(dt) {
  const P = G.player;
  if (P.dead) { updateHeroCommon(P, dt); return; }
  const k = IN.keys;
  const { wx, wz } = moveWish(P, dt);
  if (k.Space && P.grounded && P.stun <= G.time) { P.vy = CONFIG.JUMP; P.grounded = false; P.fallY = P.y; }
  P.scoped = !!(IN.rmb && HEROES[P.heroId].rmb && P.stun <= G.time);
  updateHeroCommon(P, dt);
  if (P.dead) return;
  const a = playerAim();
  if (IN.lmb) tryBasic(P, a);
  if (k.KeyQ) castSkill(P, 'Q', a);
  if (k.KeyE) castSkill(P, 'E', a);
  if (k.ShiftLeft || k.ShiftRight) castSkill(P, 'Shift', a);
  if (k.KeyF) castSkill(P, 'F', a);
  heroTick(P, dt, wx, wz, 1);
}

// 참가자: 입력만 방장에게 보낸다.
function guestTick(dt) {
  const P = G.player;
  const k = IN.keys;
  P.scoped = !!(IN.rmb && HEROES[P.heroId].rmb && !P.dead);
  const { wx, wz } = moveWish(P, dt);
  if (P.dead) return;
  NET.inpT -= dt;
  if (NET.inpT <= 0) {
    NET.inpT = 1 / 30;
    const a = playerAim();
    guestSend('fast', { t: 'inp', yaw: r2(P.yaw), pitch: r2(P.pitch), wx: r2(wx), wz: r2(wz), jump: k.Space ? 1 : 0, sc: P.scoped ? 1 : 0, fire: IN.lmb ? 1 : 0, pt: a.pt });
  }
  const pairs = [['Q', k.KeyQ], ['E', k.KeyE], ['Shift', k.ShiftLeft || k.ShiftRight], ['F', k.KeyF]];
  for (const [key, held] of pairs) {
    if (held && G.time - (NET.lastAct[key] === undefined ? -9 : NET.lastAct[key]) > 0.12) {
      NET.lastAct[key] = G.time;
      guestSend('rel', { t: 'act', key, pt: playerAim().pt });
    }
  }
}

function updateCamera(dt) {
  const P = G.player, cam = G.camera;
  const eye = eyeOf(P);
  cam.rotation.order = 'YXZ';
  cam.rotation.set(P.pitch, P.yaw, 0);
  let targetFov = G.fp ? 78 : 62;
  if (P.scoped && !P.dead) targetFov = HEROES[P.heroId].rmb.fov;
  cam.fov += (targetFov - cam.fov) * Math.min(1, dt * 14);
  cam.updateProjectionMatrix();
  if (/orbit=/.test(location.search)) { if (/orbit=2/.test(location.search)) cam.position.set(P.x - Math.sin(P.yaw) * 5.5 + Math.cos(P.yaw) * 1.2, P.y + 2.0, P.z - Math.cos(P.yaw) * 5.5 - Math.sin(P.yaw) * 1.2); else cam.position.set(P.x - 3.2, P.y + 2.2, P.z - 4.5); cam.lookAt(P.x, P.y + 1.2, P.z); cam.fov = 50; cam.updateProjectionMatrix(); viewGun.visible = false; return; }
  if (P.dead) {
    cam.position.set(P.x, P.y + 7, P.z).addScaledVector(V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), 6);
    cam.rotation.set(-0.9, P.yaw, 0);
    viewGun.visible = false;
    return;
  }
  const dir = V3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
  if (G.fp) {
    cam.position.copy(eye);
    viewGun.visible = true;
  } else {
    const right = V3(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
    const want = eye.clone().addScaledVector(dir, -(P.scoped ? 7 : 14)).addScaledVector(right, 0.6).add(V3(0, 3.2, 0));
    const toCam = want.clone().sub(eye), len = toCam.length();
    toCam.divideScalar(len);
    const hit = worldRay(eye, toCam, len);
    cam.position.copy(eye).addScaledVector(toCam, Math.max(0.4, Math.min(len, hit - 0.3)));
    viewGun.visible = false;
  }
}

// ---------- 갱신 ----------
function updateWorld(dt) {
  for (let i = G.traps.length - 1; i >= 0; i--) {
    const t = G.traps[i];
    let done = G.time > t.until;
    if (!done && G.time > t.armed) {
      for (const e of G.units) {
        if (e.dead || e.team === t.team || e.type === 'structure') continue;
        if (Math.hypot(e.x - t.x, e.z - t.z) < 1.5 + e.radius && Math.abs(e.y - t.y) < 3) {
          e.root = Math.max(e.root, G.time + t.root);
          dealDamage(t.owner, e, t.dmg);
          addFx('ring', t.x, t.y + 0.2, t.z, 2.2, 0x57ffb0, 0.4);
          done = true; break;
        }
      }
    }
    if (done) { G.scene.remove(t.mesh); G.traps.splice(i, 1); }
  }
  for (let i = G.smokes.length - 1; i >= 0; i--) {
    if (G.time > G.smokes[i].until) { G.scene.remove(G.smokes[i].mesh); G.smokes.splice(i, 1); }
  }
  for (let i = W.obstacles.length - 1; i >= 0; i--) {
    const o = W.obstacles[i];
    if (o.dyn && G.time > o.until) { if (o.group.parent) G.scene.remove(o.group); W.obstacles.splice(i, 1); }
  }
  for (const u of G.units.slice()) {
    if (u.dead) continue;
    if (u.type === 'minion') {
      minionAI(u, dt);
      u.mesh.position.set(u.x, u.y, u.z);
      u.mesh.rotation.y = u.yaw;
    } else if (u.type === 'structure') {
      towerAI(u, dt);
      if (u.spin) u.spin.rotation.y += dt;
    } else if (u.remote) {
      remoteTick(u, dt);
    } else if (u.bot) {
      updateHeroCommon(u, dt);
      if (!u.dead) botTick(u, dt);
    }
  }
  for (const u of G.units) if (u.type === 'hero' && (u.bot || u.remote) && u.dead) updateHeroCommon(u, dt);
  G.units = G.units.filter((u) => !(u.dead && u.type === 'minion'));
}

let last = 0, visT = 0, hudT = 0;
function step(dt) {
  G.time += dt;
  updateWaves(dt);
  if (G.autoplay) { updateHeroCommon(G.player, dt); if (!G.player.dead) botTick(G.player, dt); } else playerTick(dt);
  updateWorld(dt);
  updateFx();
  visT -= dt;
  if (visT <= 0) { visT = 0.1; updateVision(); }
}

function logic(dt) {
  if (NET.role === 'guest') {
    if (!G.over) { G.time += dt; guestTick(dt); }
    guestSmooth(dt);
    updateFx();
  } else {
    if (!IN.paused && !G.over) step(dt);
    if (NET.role === 'host' && !G.over) netHostSnap(dt);
    netFlush();
    if (G.player.mesh && !G.player.dead) {
      G.player.mesh.position.set(G.player.x, G.player.y, G.player.z);
      G.player.mesh.rotation.y = G.player.yaw;
    }
  }
}

function frame(ts) {
  requestAnimationFrame(frame);
  if (!G.started) return;
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts;
  if (!G.manual) logic(dt);
  updateCamera(dt);
  artAnimate(G.time, dt); artWorldTick(G.time); artSunFollow(); artParticleTick(dt); artAimTick();
  renderer.render(G.scene, G.camera);
  drawBars();
  hudT -= dt;
  if (hudT <= 0) { hudT = 0.08; updateHud(); }
  drawMinimap();
}

// 테스트용: ?auto=lin&sim=90 이면 시작하자마자 90초를 빠르게 돌린다
function runSim(sec, script) {
  const dt = 1 / 30;
  for (let t = 0; t < sec && !G.over; t += dt) {
    if (script) script(t);
    step(dt);
  }
}

// ---------- 시작 화면 ----------
function setupStart() {
  const wrap = $('heroes');
  for (const id of Object.keys(HEROES)) {
    const h = HEROES[id];
    const d = document.createElement('div');
    d.className = 'hc'; d.dataset.id = id;
    const sk = h.skills;
    d.innerHTML = '<b>' + h.name + '</b> <span class="role">' + h.title + ' · ' + h.role + '</span><p>' + h.desc + '</p><ul>' +
      '<li>패시브 ' + h.passive.name + ': ' + h.passive.desc + '</li>' +
      '<li>Q ' + sk.Q.name + ' · E ' + sk.E.name + '</li><li>Shift ' + sk.Shift.name + ' · F ' + sk.F.name + ' (Lv6)</li></ul>';
    d.addEventListener('click', () => {
      chosen = id;
      wrap.querySelectorAll('.hc').forEach((x) => x.classList.toggle('sel', x === d));
      document.querySelectorAll('.needhero').forEach((b) => { b.disabled = false; });
      if (window.onHeroChosen) window.onHeroChosen(id);
    });
    wrap.appendChild(d);
  }
  $('go').addEventListener('click', () => {
    if (!chosen) return;
    startGame(chosen);
    lockPointer();
  });
}

function reportErr(msg) {
  document.body.setAttribute('data-err', (document.body.getAttribute('data-err') || '') + ' | ' + msg);
  if (window.parent !== window) parent.postMessage({ report: { who: 'err', msg } }, '*');
}
window.addEventListener('error', (e) => reportErr(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));

window.addEventListener('DOMContentLoaded', () => {
  setupRenderer();
  setupInput();
  setupStart();
  const q = location.search;
  const m = /auto=(\w+)/.exec(q);
  const mock = /mock=(host|guest)/.exec(q);
  if (mock) {
    netMockInit(mock[1]);
    if (mock[1] === 'host') {
      const roster = [{ uid: 'h', name: '방장', hero: 'lin', team: 0 }, { uid: 'mock', name: '게스트', hero: 'bark', team: 1 }];
      NET.onHello = () => { if (!G.started) { startHost(roster, 'h'); G.autoplay = true; } };
    } else {
      NET.onStart = startGuest;
      guestSend('rel', { t: 'hello' });
      if (/script=1/.test(q)) setTimeout(() => { IN.keys.KeyW = true; IN.lmb = true; IN.keys.KeyE = true; IN.keys.KeyQ = true; IN.keys.ShiftLeft = true; }, 2500);
    }
    if (/manual=1/.test(q)) {
      G.manual = true;
      setInterval(() => { if (G.started) for (let i = 0; i < 6; i++) logic(1 / 30); }, 20);
    }
    setInterval(() => {
      if (!G.started) return;
      const P = G.player;
      const rep = { who: mock[1], t: r2(G.time), units: G.units.length, hp: Math.round(P.hp), x: r2(P.x), y: r2(P.y), z: r2(P.z), lvl: P.level, kills: G.kills };
      if (mock[1] === 'guest') {
        rep.snaps = NET.snaps; rep.evs = NET.evs;
        rep.minions = G.units.filter((u) => u.type === 'minion').length;
        rep.heroes = G.units.filter((u) => u.type === 'hero').map((u) => [u.name, r2(u.x), r2(u.z), Math.round(u.hp), u.seen ? 1 : 0]);
        rep.feed = G.feed.map((f) => f.text); rep.vis = G.vis.length;
      } else {
        const p = NET.peers.mock;
        rep.peerUnit = p && p.unit ? [r2(p.unit.x), r2(p.unit.z), Math.round(p.unit.hp), p.unit.level] : null;
        rep.over = G.over; if (p && p.unit) rep.peerCd = [r2(p.unit.cd.Q - G.time), r2(p.unit.cd.E - G.time), r2(p.unit.cd.Shift - G.time), p.unit.ammo, p.unit.nextAtk > 0 ? 1 : 0];
      }
      parent.postMessage({ report: rep }, '*');
    }, 1000);
  }
  if (m && HEROES[m[1]]) {
    startGame(m[1]);
    const sm = /sim=(\d+)/.exec(q);
    if (sm) {
      const P = G.player;
      if (/bot=1/.test(q)) { G.autoplay = true; P.laneFloor = 1; }
      runSim(parseInt(sm[1], 10), (t) => { IN.keys.KeyW = t > 2; IN.lmb = false; });
      IN.keys = {};
      const alive = G.units.filter((u) => !u.dead);
      document.body.setAttribute('data-stat', JSON.stringify({ t: Math.round(G.time), kills: G.kills, minions: alive.filter((u) => u.type === 'minion').length, towers: G.towersLeft, over: G.over, lvl: P.level }));
    }
  }
  if (window.lobbyInit && !m && !mock) window.lobbyInit();
  requestAnimationFrame(frame);
});
