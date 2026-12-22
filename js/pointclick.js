// 롤식 조작: 우클릭 이동/공격, 좌클릭 UI, Q W E R 스킬, D F 소환사 주문. 방장/연습에서 기본값.
(function () {
  const q = location.search;
  window.PCMODE = !/ctl=wasd/.test(q) && !(/auto=/.test(q) && !/pc=1/.test(q));
  const on = () => window.PCMODE && G.started && !G.autoplay;
  const onHost = () => on() && NET.role !== 'guest';
  const KEYMAP = { KeyQ: 'Q', KeyW: 'E', KeyE: 'Shift', KeyR: 'F' };
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 }, rc = new THREE.Raycaster();
  let gp = new THREE.Vector3();
  function cursorGround() {
    const P = G.player, cam = G.camera, c = $('game'), r = c.getBoundingClientRect();
    const v = new THREE.Vector2(((mouse.x - r.left) / r.width) * 2 - 1, -((mouse.y - r.top) / r.height) * 2 + 1);
    rc.setFromCamera(v, cam);
    const o = rc.ray.origin, d = rc.ray.direction;
    const t = d.y < -0.001 ? (P.y + 0.05 - o.y) / d.y : 60;
    gp.set(o.x + d.x * t, P.y, o.z + d.z * t);
    return gp;
  }
  function pickEnemy(p) {
    const P = G.player; let best = null, bd = 1e9;
    for (const e of G.units) {
      if (e.dead || e.team === P.team || e.seen === false || e === P) continue;
      if (e.type === 'structure' && !structureOpen(e)) continue;
      if (Math.abs(e.y - P.y) > 6) continue;
      const d = Math.hypot(e.x - p.x, e.z - p.z) - e.radius;
      if (d < 1.0 && d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function aimAt(x, z, y) {
    const P = G.player, eye = eyeOf(P);
    const pt = V3(x, y, z); const d = pt.clone().sub(eye);
    if (d.lengthSq() < 0.01) d.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
    return { o: eye, d: d.normalize(), pt: [r2(x), r2(y), r2(z)] };
  }
  // ---- 입력
  window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; if (on() && IN.rmb) rightOrder(false); });
  function rightOrder(first) {
    const P = G.player; if (!P || P.dead) return;
    const p = cursorGround(), en = first ? pickEnemy(p) : (P.pcTarget || null);
    P.nav = null;
    if (en) { P.pcTarget = en; P.pcMove = null; }
    else { P.pcTarget = null; P.pcMove = { x: p.x, z: p.z }; if (first) addFx('ring', p.x, p.y + 0.1, p.z, 0.9, 0x7dff9a, 0.35); }
    if (en && first) addFx('ring', en.x, en.y + 0.1, en.z, en.radius * 2.4, 0xff5a5a, 0.4);
  }
  window.addEventListener('mousedown', (e) => {
    if (!on() || e.target.closest && e.target.closest('#shop,#mapbox')) return;
    if (e.button === 2) rightOrder(true);
  }, true);
  // 이 모드에서는 포인터 잠금을 쓰지 않는다
  const _lp = lockPointer;
  lockPointer = function () { if (on()) return; _lp(); };
  // ---- 카메라: 탑다운 추적
  const camPos = new THREE.Vector3(), camTarget = new THREE.Vector3(); let first = true, zoom = 0.5;
  window.addEventListener('wheel', (e) => { zoom = Math.max(0.55, Math.min(1.8, zoom + Math.sign(e.deltaY) * 0.1)); });
  const _uc = updateCamera;
  updateCamera = function (dt) {
    if (!on() || /orbit=/.test(q)) { if (window.PCMODE && !on()) {} return _uc(dt); }
    const P = G.player, cam = G.camera;
    const tx = P.x, ty = P.y + 1.0, tz = P.z;
    const dist = 120 * zoom, want = V3(tx, ty + dist * 0.9, tz + dist * 0.43);
    if (first) { camPos.copy(want); camTarget.set(tx, ty, tz); first = false; }
    const k = 1 - Math.pow(0.0005, dt);
    camPos.lerp(want, k); camTarget.lerp(V3(tx, ty, tz), k);
    cam.position.copy(camPos); cam.lookAt(camTarget);
    cam.fov = 16; cam.far = 600;
    if (!window._clipPl) { window._clipPl = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0); renderer.clippingPlanes = [window._clipPl]; }
    window._clipPl.constant = P.y + 60; cam.updateProjectionMatrix();
    G.fp = false; if (viewGun) viewGun.visible = false;
    const cr = $('cross'); if (cr) cr.style.display = 'none';
    $('game').style.cursor = 'crosshair';
  };
  // ---- 플레이어 틱
  const _pt = playerTick;
  playerTick = function (dt) {
    if (!onHost()) return _pt(dt);
    const P = G.player;
    if (P.dead) { updateHeroCommon(P, dt); return; }
    const k = IN.keys; let wx = 0, wz = 0;
    if (k.KeyS) { P.pcMove = null; P.pcTarget = null; P.nav = null; }
    
    const tg = P.pcTarget;
    if (tg && (tg.dead || (tg.seen === false))) P.pcTarget = null;
    const t2 = P.pcTarget;
    if (t2) {
      const def = HEROES[P.heroId], range = (def.basic.range || 3) * 0.92;
      const dx = t2.x - P.x, dz = t2.z - P.z, d = Math.hypot(dx, dz) - t2.radius;
      P.yaw = Math.atan2(-dx, -dz);
      if (d > range) { wx = dx / (d + t2.radius); wz = dz / (d + t2.radius); }
      else { const a = aimAt(t2.x, t2.y + t2.height * 0.55, t2.z); tryBasic(P, a); }
    } else if (P.pcMove) {
      const dx = P.pcMove.x - P.x, dz = P.pcMove.z - P.z, d = Math.hypot(dx, dz);
      if (d < 0.45) P.pcMove = null; else { wx = dx / d; wz = dz / d; P.yaw = Math.atan2(-wx, -wz); }
    } else if (P.nav) {
      const n = navWish(P, P.nav.x, P.nav.z, P.nav.f); wx = n.wx; wz = n.wz;
      if (n.done) { P.nav = null; notice('도착'); } else if (wx || wz) P.yaw = Math.atan2(-wx, -wz);
    }
    if (P.stun > G.time) { wx = wz = 0; }
    updateHeroCommon(P, dt);
    if (P.dead) return;
    heroTick(P, dt, wx, wz);
    const p = cursorGround();
    guide(P, p, k);
    for (const key in KEYMAP) {
      if (held[key] && !k[key]) {
        held[key] = 0;
        const sk = KEYMAP[key], a = aimAt(p.x, p.y + 0.9, p.z);
        const keep = P.yaw; P.yaw = aimYaw(a);
        if (!castSkill(P, sk, a)) P.yaw = keep;
      } else if (k[key]) held[key] = 1;
    }
    if (k.KeyD) spell(P, 'D'); if (k.KeyF) spell(P, 'F');
    if (P.mesh) { P.mesh.position.set(P.x, P.y, P.z); P.mesh.rotation.y = P.yaw; }
  };

  // ---- 스킬 가이드: 키를 누르고 있는 동안 사거리 원 + 조준선, 뗄 때 시전
  const held = {};
  let gRing = null, gLine = null;
  function guide(P, p, k) {
    if (!gRing) {
      const m = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
      gRing = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 96), m(0xdfe8ff, 0.85));
      gRing.rotation.x = -Math.PI / 2; gRing.renderOrder = 30;
      gLine = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m(0x5ec8ff, 0.45));
      gLine.rotation.x = -Math.PI / 2; gLine.renderOrder = 30;
      G.scene.add(gRing, gLine); gRing.visible = gLine.visible = false;
    }
    let key = null;
    for (const kc in KEYMAP) if (k[kc]) key = KEYMAP[kc];
    if (!key || P.dead) { gRing.visible = gLine.visible = false; return; }
    const sk = HEROES[P.heroId].skills[key];
    const R = Math.min(sk.range || 14, 40), dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz) || 1, L = Math.min(R, d);
    gRing.visible = gLine.visible = true;
    gRing.position.set(P.x, P.y + 0.12, P.z); gRing.scale.setScalar(R);
    const w = Math.max(0.5, sk.radius || 1.2) * 1.1;
    gLine.scale.set(w, L, 1);
    gLine.rotation.set(-Math.PI / 2, 0, 0); gLine.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), Math.atan2(-dx, -dz));
    gLine.position.set(P.x + dx / d * L / 2, P.y + 0.11, P.z + dz / d * L / 2);
  }
  // ---- 참가자(온라인): 같은 조작을 입력 패킷으로 방장에게 보낸다
  const _gt = guestTick;
  guestTick = function (dt) {
    if (!on()) return _gt(dt);
    const P = G.player; if (P.dead) return;
    const k = IN.keys; let wx = 0, wz = 0, fire = 0, ptA = null;
    if (k.KeyS) { P.pcMove = null; P.pcTarget = null; P.nav = null; }
    if (P.pcTarget && (P.pcTarget.dead || P.pcTarget.seen === false)) P.pcTarget = null;
    const t2 = P.pcTarget;
    if (t2) {
      const dx = t2.x - P.x, dz = t2.z - P.z, d = Math.hypot(dx, dz) - t2.radius, range = (HEROES[P.heroId].basic.range || 3) * 0.92;
      P.yaw = Math.atan2(-dx, -dz);
      if (d > range) { wx = dx / (d + t2.radius); wz = dz / (d + t2.radius); } else { fire = 1; ptA = [r2(t2.x), r2(t2.y + t2.height * 0.55), r2(t2.z)]; }
    } else if (P.pcMove) {
      const dx = P.pcMove.x - P.x, dz = P.pcMove.z - P.z, d = Math.hypot(dx, dz);
      if (d < 0.45) P.pcMove = null; else { wx = dx / d; wz = dz / d; P.yaw = Math.atan2(-wx, -wz); }
    }
    const p = cursorGround();
    NET.inpT -= dt;
    if (NET.inpT <= 0) {
      NET.inpT = 1 / 30;
      guestSend('fast', { t: 'inp', yaw: r2(P.yaw), pitch: 0, wx: r2(wx), wz: r2(wz), jump: k.Space ? 1 : 0, sc: 0, fire, pt: ptA || [r2(p.x), r2(p.y + 0.9), r2(p.z)] });
    }
    for (const key of ['KeyD', 'KeyF']) if (k[key]) { const sk = key === 'KeyD' ? 'SpD' : 'SpF'; if (G.time - (NET.lastAct[sk] === undefined ? -9 : NET.lastAct[sk]) > 0.3) { NET.lastAct[sk] = G.time; guestSend('rel', { t: 'act', key: sk, pt: [r2(p.x), r2(p.y + 0.9), r2(p.z)] }); } }
    guide(P, p, k);
    for (const key in KEYMAP) {
      if (k[key]) held[key] = 1;
      else if (held[key]) {
        held[key] = 0;
        const sk = KEYMAP[key];
        if (G.time - (NET.lastAct[sk] === undefined ? -9 : NET.lastAct[sk]) > 0.12) { NET.lastAct[sk] = G.time; guestSend('rel', { t: 'act', key: sk, pt: [r2(p.x), r2(p.y + 0.9), r2(p.z)] }); }
      }
    }
  };
  // ---- 소환사 주문
  const SP = {
    flash: { name: '점멸', cd: 300, hue: 190, d: '커서 방향으로 순간이동' },
    ignite: { name: '점화', cd: 180, hue: 15, d: '가장 가까운 적 챔피언을 불태움' },
    heal: { name: '회복', cd: 240, hue: 120, d: '체력 22% 회복 및 이동 속도 증가' },
    ghost: { name: '유체화', cd: 210, hue: 270, d: '6초간 이동 속도 30% 증가' },
  };
  window.SPELLS = SP;
  window.SPELL_SEL = window.SPELL_SEL || { D: 'flash', F: 'ignite' };
  function spell(P, key, pt) {
    P.spellCd = P.spellCd || { D: 0, F: 0 };
    if (P.spellCd[key] > G.time) return;
    const id = window.SPELL_SEL[key], s = SP[id];
    if (id === 'flash') {
      const p = pt ? { x: pt[0], z: pt[2] } : cursorGround(); let dx = p.x - P.x, dz = p.z - P.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
      let dist = Math.min(6.5, d);
      while (dist > 0.5 && !onFloor(P.floor, P.x + dx * dist, P.z + dz * dist)) dist -= 0.5;
      addFx('ring', P.x, P.y + 0.3, P.z, 2, 0x8ad0ff, 0.3);
      P.x += dx * dist; P.z += dz * dist; P.pcMove = null; P.yaw = Math.atan2(-dx, -dz);
      addFx('ring', P.x, P.y + 0.3, P.z, 2.4, 0xffffff, 0.35);
    } else if (id === 'ignite') {
      let best = null, bd = 1e9; for (const e of G.units) { if (e.dead || e.team === P.team || e.team === 2 || e.type !== 'hero') continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < 9 && d < bd) { bd = d; best = e; } }
      if (!best) { notice('범위 안에 챔피언이 없습니다'); return; }
      G.dots.push({ t: best, src: P, until: G.time + 5, next: G.time + 0.5, dmg: (70 + 20 * P.level) / 10 });
      addFx('sphere', best.x, best.y + 1, best.z, 1.2, 0xff6a2a, 0.4);
    } else if (id === 'heal') {
      P.hp = Math.min(P.maxhp, P.hp + P.maxhp * 0.22); P.slowMul = 1.25; P.slowUntil = G.time + 2.5; addFx('ring', P.x, P.y + 0.3, P.z, 2.4, 0x7dff9a, 0.5);
    } else if (id === 'ghost') { P.slowMul = 1.3; P.slowUntil = G.time + 6; addFx('ring', P.x, P.y + 0.3, P.z, 2.4, 0xc08aff, 0.5); }
    P.spellCd[key] = G.time + s.cd;
  }
  const _cu2 = updateCamps;
  updateCamps = function (dt) {
    _cu2(dt);
    G.dots = G.dots || [];
    if (/pcmove=/.test(q) && G.player && G.time > 1 && !window._pm) { window._pm = 1; const m = /pcmove=(-?\d+),(-?\d+)/.exec(q); G.player.pcMove = { x: G.player.x + +m[1], z: G.player.z + +m[2] }; }
    for (let i = G.dots.length - 1; i >= 0; i--) {
      const d = G.dots[i];
      if (d.t.dead || G.time > d.until) { G.dots.splice(i, 1); continue; }
      if (G.time >= d.next) { d.next += 0.5; dealDamage(d.src, d.t, d.dmg, { pure: true }); }
    }
  };
  if (typeof remoteTick === 'function') {
    const _rt = remoteTick;
    remoteTick = function (u, dt) {
      if (u.peer && u.peer.acts && !u.dead) {
        for (let i = u.peer.acts.length - 1; i >= 0; i--) {
          const a = u.peer.acts[i];
          if (a.key === 'SpD' || a.key === 'SpF') { u.peer.acts.splice(i, 1); try { spell(u, a.key === 'SpD' ? 'D' : 'F', Array.isArray(a.pt) ? a.pt : null); } catch (e) {} }
        }
      }
      return _rt(u, dt);
    };
  }
  // ---- HUD
  const st = document.createElement('style');
  st.textContent = `#spells{position:absolute;left:calc(50% - 262px);bottom:22px;display:flex;gap:8px}
#spells .s{width:46px;height:46px;border:2px solid #b8923a;background:#10162c center/cover;position:relative;box-shadow:0 0 0 1px #1a1408}
#spells .s b{position:absolute;left:2px;top:0;font:11px SpireDeco,serif;color:#ffd869;text-shadow:0 1px 2px #000}
#spells .s u{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#000a;color:#fff;font:15px SpireBody,sans-serif;text-decoration:none}
#spells .s span{position:absolute;bottom:-14px;left:0;right:0;text-align:center;font:10px SpireBody,sans-serif;color:#cfd8f0}`;
  document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'spells'; document.getElementById('hud').appendChild(box);
  const _uh2 = updateHud;
  updateHud = function () {
    _uh2();
    const P = G.player; if (!P) return;
    if (!on()) { box.style.display = 'none'; return; }
    box.style.display = 'flex';
    const kl = { Q: 'Q', E: 'W', Shift: 'E', F: 'R' }; for (const k in kl) { const sp = document.querySelector('#sk' + k + ' .k'); if (sp && sp.textContent !== kl[k]) sp.textContent = kl[k]; }
    if (!box.firstChild) box.innerHTML = ['D', 'F'].map((k) => '<div class="s" data-k="' + k + '"><b>' + k + '</b><u></u><span></span></div>').join('');
    box.querySelectorAll('.s').forEach((el) => {
      const k = el.dataset.k, id = window.SPELL_SEL[k], s = SP[id], left = ((P.spellCd || {})[k] || 0) - G.time;
      if (el._id !== id) { el._id = id; el.style.backgroundImage = 'url(' + skillIcon(id, s.hue) + ')'; el.querySelector('span').textContent = s.name; }
      const u = el.querySelector('u'); u.style.display = left > 0 ? 'flex' : 'none'; u.textContent = Math.ceil(left);
    });
  };
  // 도움말
  document.addEventListener('DOMContentLoaded', () => {
    const h = document.getElementById('help');
    if (h && window.PCMODE) h.textContent = 'Right-click move / attack · Q W E R skills · D F summoner spells · S stop · B recall · V shop · mouse wheel zoom in/out';
  });
})();
