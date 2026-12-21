// 아트: 절차적 모델(영웅/병력/구조물)과 맵 장식. 외부 에셋 없이 코드로 만든다.

const ART = { mats: {}, geos: {} };
function amat(c, o) {
  const k = c + JSON.stringify(o || {});
  return ART.mats[k] || (ART.mats[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0.15 }, o || {})));
}
function aglow(c, op) { return new THREE.MeshBasicMaterial({ color: c, transparent: op !== undefined, opacity: op === undefined ? 1 : op, depthWrite: op === undefined }); }
function part(geo, m, x, y, z, parent, sx, sy, sz) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  if (sx !== undefined) o.scale.set(sx, sy, sz);
  if (parent) parent.add(o);
  return o;
}
const BX = new THREE.BoxGeometry(1, 1, 1);
const CY = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 10);
const SP = (r, w, h) => new THREE.SphereGeometry(r, w || 12, h || 10);
function pivot(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
function teamRing(g, team, r) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 32), aglow(CONFIG.TEAM_COLORS[team], 0.9));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; ring.scale.setScalar(r);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.8, 32), aglow(CONFIG.TEAM_COLORS[team], 0.15));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05; disc.scale.setScalar(r);
  g.add(ring, disc);
}

// ---- 린: 저격수 (후드 망토, 바이저, 긴 라이플) ----
function buildLin(g, team) {
  const tc = CONFIG.TEAM_COLORS[team];
  const cloth = amat(0x1b3a52), dark = amat(0x0f1b28), metal = amat(0x9fb4c4, { metalness: 0.7, roughness: 0.3 });
  const skin = amat(0xf0d2b8), glow = aglow(0x4fd1ff);
  const hips = pivot(g, 0, 0.95, 0);
  const legL = pivot(hips, -0.17, 0, 0), legR = pivot(hips, 0.17, 0, 0);
  for (const l of [legL, legR]) {
    part(CY(0.13, 0.1, 0.9, 8), dark, 0, -0.45, 0, l);
    part(BX, cloth, 0, -0.9, -0.06, l, 0.2, 0.12, 0.34);
  }
  const torso = pivot(g, 0, 0.95, 0);
  part(CY(0.3, 0.36, 0.75, 10), cloth, 0, 0.38, 0, torso);
  part(BX, metal, 0, 0.45, -0.3, torso, 0.36, 0.3, 0.06);         // 가슴 플레이트
  part(BX, glow, 0, 0.45, -0.34, torso, 0.1, 0.18, 0.02);
  part(BX, dark, 0, 0.02, 0, torso, 0.7, 0.1, 0.5);               // 벨트
  part(BX, aglow(tc), 0.2, 0.02, -0.26, torso, 0.1, 0.1, 0.03);
  // 망토
  const cape = part(BX, amat(0x12263a, { side: THREE.DoubleSide }), 0, 0.2, 0.34, torso, 0.62, 1.2, 0.05);
  cape.rotation.x = 0.12;
  part(BX, aglow(tc), 0, -0.35, 0.37, torso, 0.6, 0.06, 0.02);
  // 머리 + 후드
  const head = pivot(torso, 0, 0.95, 0);
  part(SP(0.24), skin, 0, 0, 0, head);
  const hood = part(SP(0.29, 12, 10), cloth, 0, 0.05, 0.05, head, 1, 1.05, 1.05);
  part(BX, glow, 0, 0.02, -0.22, head, 0.34, 0.07, 0.04);        // 바이저
  // 팔 + 라이플
  const armR = pivot(torso, 0.4, 0.72, 0), armL = pivot(torso, -0.4, 0.72, 0);
  for (const a of [armR, armL]) { part(CY(0.09, 0.08, 0.6, 8), cloth, 0, -0.28, 0, a); part(SP(0.09), skin, 0, -0.6, 0, a); }
  const gun = pivot(torso, 0.3, 0.45, -0.45);
  part(BX, dark, 0, 0, 0, gun, 0.12, 0.16, 1.2);
  part(CY(0.04, 0.04, 1.1, 8), metal, 0, 0.02, -1.0, gun).rotation.x = Math.PI / 2;
  part(CY(0.07, 0.07, 0.5, 8), metal, 0, 0.14, -0.1, gun).rotation.x = Math.PI / 2; // 스코프
  part(SP(0.07), glow, 0, 0.14, -0.38, gun);
  part(BX, glow, 0.07, 0, 0.1, gun, 0.02, 0.06, 0.5);
  armR.rotation.x = -1.1; armL.rotation.x = -1.2; armL.position.x = -0.2; armL.rotation.z = -0.5;
  g.userData = { legL, legR, torso, head, gun };
}

// ---- 바르크: 중장갑 탱커 (견갑, 방패, 망치) ----
function buildBark(g, team) {
  const tc = CONFIG.TEAM_COLORS[team];
  const steel = amat(0x6b7280, { metalness: 0.8, roughness: 0.35 }), dark = amat(0x2a2f3a, { metalness: 0.5 });
  const gold = amat(0xf5a524, { metalness: 0.8, roughness: 0.3 }), skin = amat(0xd9a77c);
  const hips = pivot(g, 0, 1.0, 0);
  const legL = pivot(hips, -0.26, 0, 0), legR = pivot(hips, 0.26, 0, 0);
  for (const l of [legL, legR]) {
    part(CY(0.2, 0.17, 0.95, 8), steel, 0, -0.48, 0, l);
    part(BX, dark, 0, -0.95, -0.08, l, 0.34, 0.16, 0.5);
    part(SP(0.2, 8, 6), gold, 0, -0.52, -0.12, l);                // 무릎
  }
  const torso = pivot(g, 0, 1.0, 0);
  part(CY(0.5, 0.45, 0.95, 10), steel, 0, 0.5, 0, torso);
  part(BX, gold, 0, 0.55, -0.42, torso, 0.5, 0.5, 0.06);
  part(BX, aglow(tc), 0, 0.55, -0.46, torso, 0.16, 0.34, 0.02);
  part(BX, dark, 0, 0.02, 0, torso, 0.95, 0.14, 0.7);
  for (const s of [-1, 1]) {                                       // 어깨 견갑
    const p = part(SP(0.34, 10, 8), steel, s * 0.6, 0.98, 0, torso, 1.15, 0.8, 1.1);
    part(new THREE.ConeGeometry(0.1, 0.38, 6), gold, s * 0.68, 1.3, 0, torso);
  }
  const head = pivot(torso, 0, 1.28, 0);
  part(SP(0.26), steel, 0, 0, 0, head, 1, 1.05, 1);
  part(BX, dark, 0, -0.02, -0.22, head, 0.3, 0.08, 0.06);
  part(BX, aglow(0xff6a3d), 0, -0.02, -0.25, head, 0.26, 0.03, 0.02);
  part(BX, gold, 0, 0.3, 0, head, 0.06, 0.2, 0.34);                 // 투구 볏
  const armR = pivot(torso, 0.7, 0.9, 0), armL = pivot(torso, -0.7, 0.9, 0);
  for (const a of [armR, armL]) { part(CY(0.15, 0.13, 0.75, 8), steel, 0, -0.35, 0, a); part(SP(0.15), dark, 0, -0.75, 0, a); }
  const gun = pivot(armR, 0, -0.75, 0);                             // 망치 (기존 'gun' 슬롯)
  part(CY(0.05, 0.05, 1.5, 6), dark, 0, 0, -0.1, gun).rotation.x = Math.PI / 2;
  part(BX, steel, 0, 0, -0.9, gun, 0.45, 0.4, 0.5);
  part(BX, aglow(tc), 0, 0, -0.9, gun, 0.47, 0.06, 0.52);
  armR.rotation.x = -0.9;
  const shield = pivot(armL, -0.1, -0.5, -0.1);                     // 방패
  part(CY(0.5, 0.5, 0.1, 6), steel, 0, 0, 0, shield).rotation.z = Math.PI / 2;
  part(CY(0.3, 0.3, 0.12, 6), gold, 0, 0, 0, shield).rotation.z = Math.PI / 2;
  part(CY(0.12, 0.12, 0.14, 8), aglow(tc), 0, 0, 0, shield).rotation.z = Math.PI / 2;
  armL.rotation.x = -0.5;
  g.userData = { legL, legR, torso, head, gun };
}


// ---- 블렌더 GLB 모델 ----
const GLB = {};
function artLoadModels() {
  if (!window.SPIRE_GLB || !THREE.GLTFLoader) return;
  const ld = new THREE.GLTFLoader();
  for (const k in window.SPIRE_GLB) {
    try {
      const bin = atob(window.SPIRE_GLB[k]), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      ld.parse(buf.buffer, '', (g) => { GLB[k] = g.scene; }, (e) => console.warn('glb', k, e));
    } catch (e) { console.warn('glb fail', k, e); }
  }
}
function glbModel(key, team) {
  const src = GLB[key];
  if (!src) return null;
  const root = src.clone(true);
  const tc = new THREE.Color(CONFIG.TEAM_COLORS[team]);
  const cache = {};
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material, nm = m.name;
    if (nm === 'TEAM' || nm === 'CLOTH' || nm === 'CLOTH2') {
      const k = nm + team;
      if (!cache[k]) {
        const c = m.clone();
        if (nm === 'TEAM') { c.color.copy(tc); c.emissive.copy(tc); c.emissiveIntensity = 0.9; }
        else { c.color.copy(tc).multiplyScalar(nm === 'CLOTH' ? 0.55 : 0.28); }
        cache[k] = c;
      }
      o.material = cache[k];
    }
    if (!(nm === 'TEAM' || nm === 'CLOTH' || nm === 'CLOTH2')) {
      const k = 'm_' + nm;
      if (!cache[k]) { const c = m.clone(); c.metalness = Math.min(c.metalness, 0.28); c.roughness = Math.max(c.roughness, 0.5); c.color.multiplyScalar(1.25); cache[k] = c; }
      o.material = cache[k];
    }
    o.userData.glb = true;
  });
  return root;
}
const RIG_NAMES = ['pelvis', 'torso', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR', 'gun'];
function rigData(gm, amp) {
  const n = glbNodes(gm), rest = {};
  for (const k of RIG_NAMES) if (n[k]) rest[k] = { rx: n[k].rotation.x, ry: n[k].rotation.y, rz: n[k].rotation.z, px: n[k].position.x, py: n[k].position.y, pz: n[k].position.z };
  return { n, rest, amp: amp || 0.3 };
}
function glbNodes(root) {
  const n = {};
  root.traverse((o) => { if (o.name) n[o.name] = o; });
  return n;
}
artLoadModels();

function heroMesh(def, team) {
  const g = new THREE.Group();
  const gm = glbModel(def.name === '바르크' ? 'bark' : 'lin', team);
  if (gm) {
    g.add(gm);
    const n = glbNodes(gm);
    const rg = rigData(gm, def.name === '바르크' ? 0.22 : 0.08);
    g.userData = { legL: n.legL, legR: n.legR, torso: n.torso, head: n.head, gun: n.gun, body: gm, torsoY0: n.torso.position.y, n: rg.n, rest: rg.rest, amp: rg.amp, kind: def.name === '바르크' ? 'bark' : 'lin' };
    teamRing(g, team, def.stats.radius * 1.7);
    return g;
  }
  const body = new THREE.Group(); g.add(body);
  (def.name === '바르크' ? buildBark : buildLin)(body, team);
  g.userData = body.userData;
  g.userData.body = body;
  teamRing(g, team, def.stats.radius * 1.7);
  return g;
}

function minionMesh(type, team) {
  const gm = glbModel(type, team);
  if (gm) {
    const g = new THREE.Group(); g.add(gm);
    const n = glbNodes(gm);
    const rg = rigData(gm, 0.35);
    g.userData = { legL: n.legL, legR: n.legR, torso: n.torso, torsoY0: n.torso ? n.torso.position.y : 0, n: n.legL ? rg.n : null, rest: rg.rest, amp: rg.amp, kind: type };
    teamRing(g, team, type === 'siege' ? 1.1 : 0.62);
    return g;
  }
  const g = new THREE.Group();
  const tc = CONFIG.TEAM_COLORS[team];
  const cloth = amat(team === 0 ? 0x24478f : 0x8f2a2a), metal = amat(0xa8b0bd, { metalness: 0.7, roughness: 0.35 }), skin = amat(0xd8b898);
  if (type === 'siege') {
    const wood = amat(0x5a3d22), iron = amat(0x4b5563, { metalness: 0.6 });
    part(BX, wood, 0, 0.7, 0, g, 1.3, 0.5, 1.9);
    for (const sx of [-1, 1]) for (const sz of [-0.6, 0.6]) {
      const w = part(CY(0.42, 0.42, 0.18, 12), iron, sx * 0.72, 0.42, sz, g); w.rotation.z = Math.PI / 2;
    }
    const barrel = part(CY(0.32, 0.4, 1.6, 12), iron, 0, 1.15, -0.4, g); barrel.rotation.x = Math.PI / 2 - 0.35;
    part(SP(0.3), aglow(tc), 0, 1.45, -1.1, g);
    part(BX, aglow(tc), 0, 1.0, 0.7, g, 1.3, 0.1, 0.1);
    g.userData = { legL: null, legR: null };
  } else {
    const ranged = type === 'ranged';
    const hips = pivot(g, 0, 0.5, 0);
    const legL = pivot(hips, -0.12, 0, 0), legR = pivot(hips, 0.12, 0, 0);
    for (const l of [legL, legR]) part(CY(0.09, 0.08, 0.5, 6), cloth, 0, -0.25, 0, l);
    const torso = pivot(g, 0, 0.5, 0);
    part(CY(0.24, 0.3, 0.55, 8), ranged ? amat(0x3b2a6b) : cloth, 0, 0.28, 0, torso);
    part(BX, aglow(tc), 0, 0.12, -0.25, torso, 0.4, 0.07, 0.03);
    const head = pivot(torso, 0, 0.7, 0);
    part(SP(0.2, 10, 8), skin, 0, 0, 0, head);
    if (ranged) {
      part(new THREE.ConeGeometry(0.24, 0.5, 8), amat(0x3b2a6b), 0, 0.28, 0, head);                 // 마법사 모자
      const staff = pivot(torso, 0.3, 0.2, -0.15);
      part(CY(0.03, 0.03, 1.3, 6), amat(0x5a3d22), 0, 0.2, 0, staff);
      part(SP(0.11), aglow(tc), 0, 0.88, 0, staff);
      g.userData = { legL, legR, staff };
    } else {
      part(SP(0.22, 10, 8), metal, 0, 0.03, 0, head, 1, 0.8, 1);                                      // 투구
      part(BX, aglow(tc), 0, 0.2, 0, head, 0.04, 0.12, 0.3);
      const sw = pivot(torso, 0.3, 0.35, -0.2);
      part(BX, metal, 0, 0, -0.3, sw, 0.05, 0.08, 0.7);
      part(BX, amat(0x5a3d22), 0, 0, 0.05, sw, 0.06, 0.06, 0.18);
      const sh = part(CY(0.24, 0.24, 0.06, 8), cloth, -0.32, 0.35, -0.12, torso); sh.rotation.z = Math.PI / 2;
      part(CY(0.1, 0.1, 0.08, 8), aglow(tc), -0.35, 0.35, -0.12, torso).rotation.z = Math.PI / 2;
      g.userData = { legL, legR, sw };
    }
  }
  teamRing(g, team, type === 'siege' ? 1.1 : 0.62);
  return g;
}

function structureMesh(kind, team, d, s) {
  const gm = glbModel(kind, team);
  if (gm) {
    const g = new THREE.Group(); g.add(gm);
    const n = glbNodes(gm);
    s.spin = n.crystal; s.spin2 = n.ring;
    const light = new THREE.PointLight(CONFIG.TEAM_COLORS[team], 0.8, kind === 'core' ? 22 : 14);
    light.position.y = d.height + 1; g.add(light);
    return g;
  }
  const g = new THREE.Group();
  const tc = CONFIG.TEAM_COLORS[team];
  const stone = amat(0x5b627a, { roughness: 0.85, metalness: 0.05 }), stoneD = amat(0x3a3f52, { roughness: 0.9 });
  const trim = amat(0xc9a14a, { metalness: 0.8, roughness: 0.35 });
  if (kind === 'tower') {
    part(CY(1.9, 2.1, 0.7, 8), stoneD, 0, 0.35, 0, g);
    part(CY(1.2, 1.6, d.height * 0.7, 8), stone, 0, d.height * 0.35 + 0.5, 0, g);
    part(CY(1.0, 1.2, d.height * 0.35, 8), stone, 0, d.height * 0.8, 0, g);
    for (const y of [0.25, 0.55, 0.85]) part(CY(1.35 - y * 0.3, 1.35 - y * 0.3, 0.12, 8), trim, 0, d.height * y + 0.7, 0, g);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      part(BX, aglow(tc, 0.9), Math.cos(a) * 1.28, d.height * 0.5, Math.sin(a) * 1.28, g, 0.14, d.height * 0.4, 0.14).rotation.y = -a;
      part(new THREE.ConeGeometry(0.28, 0.8, 5), trim, Math.cos(a) * 1.1, d.height + 0.55, Math.sin(a) * 1.1, g);
    }
    const crystal = part(new THREE.OctahedronGeometry(0.8), aglow(tc), 0, d.height + 1.4, 0, g, 1, 1.5, 1);
    const halo = part(new THREE.TorusGeometry(1.1, 0.06, 6, 24), aglow(tc, 0.6), 0, d.height + 1.4, 0, g); halo.rotation.x = Math.PI / 2;
    s.spin = crystal; s.spin2 = halo;
  } else if (kind === 'inhib') {
    part(CY(2.0, 2.3, 0.6, 6), stoneD, 0, 0.3, 0, g);
    part(CY(1.2, 1.5, 1.0, 6), stone, 0, 1.0, 0, g);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      part(new THREE.ConeGeometry(0.22, 1.6, 4), trim, Math.cos(a) * 1.7, 1.2, Math.sin(a) * 1.7, g);
    }
    const c = part(new THREE.OctahedronGeometry(1.2), aglow(tc), 0, 3.0, 0, g, 1, 1.6, 1);
    s.spin = c;
    const ring = part(new THREE.TorusGeometry(1.5, 0.07, 6, 28), aglow(tc, 0.5), 0, 3.0, 0, g); ring.rotation.x = Math.PI / 2.4;
    s.spin2 = ring;
  } else {
    part(CY(3.2, 3.6, 0.8, 10), stoneD, 0, 0.4, 0, g);
    part(CY(2.4, 2.9, 1.2, 10), stone, 0, 1.4, 0, g);
    part(CY(2.5, 2.5, 0.15, 10), trim, 0, 2.05, 0, g);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      part(new THREE.ConeGeometry(0.3, 2.2 + (i % 2), 5), trim, Math.cos(a) * 2.7, 1.8, Math.sin(a) * 2.7, g);
    }
    const c = part(new THREE.IcosahedronGeometry(1.9, 1), aglow(tc), 0, 4.9, 0, g);
    s.spin = c;
    const r1 = part(new THREE.TorusGeometry(2.7, 0.08, 6, 36), aglow(tc, 0.55), 0, 4.9, 0, g); r1.rotation.x = Math.PI / 2.3;
    const r2_ = part(new THREE.TorusGeometry(3.1, 0.06, 6, 36), aglow(0xffffff, 0.35), 0, 4.9, 0, g); r2_.rotation.x = Math.PI / 1.7; r2_.rotation.y = 0.6;
    s.spin2 = r1; s.spin3 = r2_;
  }
  const light = new THREE.PointLight(tc, 0.8, kind === 'core' ? 22 : 14);
  light.position.y = d.height + 1;
  g.add(light);
  return g;
}

// ---- 걷기/유휴 애니메이션 ----
function rigAnim(u, ud, t, dt, sp) {
  const n = ud.n, R = ud.rest, T = G.time;
  const set = (k, ax, v) => { if (n[k]) n[k].rotation[ax] = R[k]['r' + ax] + v; };
  const add = (k, ax, v) => { if (n[k]) n[k].rotation[ax] += v; };
  // 상태 감지
  if (u.nextAtk !== undefined) { if (u.nextAtk > (u._nA || 0) + 0.01 && u.nextAtk > T) u._atkT = T; u._nA = u.nextAtk; }
  if (u.cd) {
    u._cd = u._cd || {};
    for (const k in u.cd) { if (u.cd[k] > (u._cd[k] || 0) + 0.3 && u.cd[k] > T) { u._castT = T; u._castK = k; } u._cd[k] = u.cd[k]; }
  }
  const ph = u._ph, s = Math.sin(ph), c = Math.cos(ph);
  const air = u.type === 'hero' && !u.grounded;
  // 걷기
  set('legL', 'x', s * 0.8 * sp); set('legR', 'x', -s * 0.8 * sp);
  set('shinL', 'x', -Math.max(0, Math.sin(ph + 1.3)) * 1.0 * sp); set('shinR', 'x', -Math.max(0, -Math.sin(ph + 1.3)) * 1.0 * sp);
  set('armL', 'x', -s * ud.amp * sp); set('armR', 'x', s * ud.amp * sp);
  set('foreL', 'x', 0); set('foreR', 'x', 0);
  set('torso', 'x', 0.1 * sp); set('torso', 'y', s * 0.07 * sp); set('pelvis', 'y', -s * 0.09 * sp);
  set('head', 'x', Math.sin(t * 1.3 + u.id) * 0.03 - 0.05 * sp); set('head', 'y', -s * 0.04 * sp);
  if (n.pelvis) n.pelvis.position.y = R.pelvis.py + Math.abs(c) * 0.05 * sp;
  if (n.torso) { n.torso.scale.y = 1 + Math.sin(t * 2 + u.id) * 0.012; if (!n.pelvis) n.torso.position.y = ud.torsoY0 + Math.abs(c) * 0.05 * sp; }
  if (n.gun) { n.gun.position.z = R.gun.pz; n.gun.position.y = R.gun.py; }
  // 공중/돌진
  if (air) { add('legL', 'x', 0.55); add('legR', 'x', -0.25); add('shinL', 'x', -0.8); add('shinR', 'x', -0.9); add('armL', 'x', 0.5); add('armR', 'x', 0.5); add('torso', 'x', 0.1); }
  if (u.dashUntil > T) { add('torso', 'x', 0.45); add('legL', 'x', -0.6); add('legR', 'x', 0.7); add('armL', 'x', -0.7); add('armR', 'x', -0.7); }
  if (u.stun > T) { add('head', 'x', 0.35); add('torso', 'x', 0.2); }
  // 평타
  if (u._atkT !== undefined) {
    const dur = ud.kind === 'lin' ? 0.25 : ud.kind === 'bark' ? 0.5 : 0.45, p = (T - u._atkT) / dur;
    if (p < 1) {
      if (ud.kind === 'lin') {
        const k = Math.pow(1 - p, 2);
        if (n.gun) { n.gun.position.z += 0.13 * k; n.gun.position.y += 0.02 * k; }
        add('torso', 'x', -0.1 * k); add('armR', 'x', 0.05 * k); add('armL', 'x', 0.05 * k); add('head', 'x', 0.04 * k);
      } else {
        const v = p < 0.35 ? p / 0.35 : p < 0.6 ? 1 - (p - 0.35) / 0.25 * 1.12 : -0.12 * (1 - (p - 0.6) / 0.4);
        const big = ud.kind === 'bark' ? 2.4 : ud.kind === 'ranged' ? 1.3 : 2.0;
        add('armR', 'x', big * v); add('foreR', 'x', 0.5 * v);
        add('torso', 'x', v > 0 ? -0.22 * v : -0.35 * v); add('torso', 'y', -0.35 * v); add('head', 'x', v > 0 ? 0 : 0.1 * -v);
        if (ud.kind === 'bark') add('armL', 'x', 0.5 * v);
      }
    }
  }
  // 스킬 시전
  if (u._castT !== undefined) {
    const p = (T - u._castT) / 0.6;
    if (p < 1) {
      const v = Math.sin(p * Math.PI);
      if (ud.kind === 'lin') {
        add('armL', 'x', 0.8 * v); add('armR', 'x', 0.9 * v); add('foreL', 'x', 0.4 * v); add('foreR', 'x', 0.4 * v);
        add('torso', 'x', -0.2 * v); add('head', 'x', -0.15 * v);
      } else {
        const sl = p < 0.5 ? p / 0.5 : 1 - (p - 0.5) / 0.5 * 1.3;
        add('armR', 'x', 2.5 * sl); add('armL', 'x', 1.8 * sl); add('foreR', 'x', 0.5 * sl);
        add('torso', 'x', sl > 0 ? -0.3 * sl : -0.5 * sl); add('legL', 'x', 0.3 * v); add('legR', 'x', -0.3 * v);
      }
    }
  }
}

function artAnimate(t, dt) {
  for (const u of G.units) {
    if (!u.mesh || u.dead || !u.mesh.visible) continue;
    if (u.type === 'structure') {
      if (u.spin) { u.spin.rotation.y += dt * 1.2; }
      if (u.spin2) u.spin2.rotation.z += dt * 0.8;
      if (u.spin3) u.spin3.rotation.z -= dt * 0.5;
      continue;
    }
    const ud = u.mesh.userData;
    if (!ud || !ud.legL) continue;
    const px = u._ax === undefined ? u.x : u._ax, pz = u._az === undefined ? u.z : u._az;
    const sp = Math.min(1, Math.hypot(u.x - px, u.z - pz) / Math.max(dt, 1e-3) / 6);
    u._ax = u.x; u._az = u.z;
    u._ph = (u._ph || 0) + dt * (4 + sp * 8);
    if (ud.n) { rigAnim(u, ud, t, dt, sp); continue; }
    const sw = Math.sin(u._ph) * 0.8 * sp;
    ud.legL.rotation.x = sw; ud.legR.rotation.x = -sw;
    if (ud.torso) { ud.torso.position.y = (ud.torsoY0 !== undefined ? ud.torsoY0 : (u.type === 'hero' ? (u.heroId === 'bark' ? 1.0 : 0.95) : 0.5)) + Math.abs(Math.cos(u._ph)) * 0.07 * sp + Math.sin(t * 2 + u.id) * 0.01; }
    if (ud.sw) ud.sw.rotation.x = -0.3 + Math.sin(u._ph * 0.5) * 0.2 * sp;
  }
}

// ---- 맵 장식 ----
function artStoneTexture(base) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const col = new THREE.Color(base);
  const R = col.r * 255, G_ = col.g * 255, B = col.b * 255;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const v = 0.78 + Math.random() * 0.22;
    g.fillStyle = `rgb(${R * v | 0},${G_ * v | 0},${B * v | 0})`;
    g.fillRect(x * 64, y * 64, 64, 64);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.06})`;
      g.fillRect(x * 64 + Math.random() * 64, y * 64 + Math.random() * 64, 2 + Math.random() * 8, 2 + Math.random() * 8);
    }
  }
  g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 8, 1 / 8);
  t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
  return t;
}

function artSky(scene) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#050816'); gr.addColorStop(0.45, '#17204a'); gr.addColorStop(0.7, '#4a3a7a'); gr.addColorStop(0.85, '#c0627a'); gr.addColorStop(1, '#f2a65a');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 24, 16), new THREE.MeshBasicMaterial({ map: (function(){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;})(), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.position.y = -40;
  scene.add(sky);
  // 먼 구름 띠 + 달
  const moon = new THREE.Mesh(new THREE.CircleGeometry(22, 32), new THREE.MeshBasicMaterial({ color: 0xfff1d0, fog: false }));
  moon.position.set(-150, 130, -300); moon.lookAt(0, 0, 0); scene.add(moon);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(48, 32), new THREE.MeshBasicMaterial({ color: 0xfff1d0, transparent: true, opacity: 0.12, fog: false, depthWrite: false }));
  halo.position.copy(moon.position); halo.lookAt(0, 0, 0); scene.add(halo);
  for (let i = 0; i < 14; i++) {
    const cl = new THREE.Mesh(new THREE.CircleGeometry(30 + Math.random() * 40, 12), new THREE.MeshBasicMaterial({ color: 0x8a6fb0, transparent: true, opacity: 0.1, fog: false, depthWrite: false }));
    const a = Math.random() * Math.PI * 2, r = 250 + Math.random() * 80;
    cl.position.set(Math.cos(a) * r, -10 + Math.random() * 40, Math.sin(a) * r);
    cl.scale.y = 0.25; cl.lookAt(0, cl.position.y, 0);
    scene.add(cl);
  }
}

function artDecorate(scene) {
  artSky(scene);
  const hx = CONFIG.X_HALF;
  const stoneD = amat(0x2c3144, { roughness: 0.9 });
  const trims = [0xe2b04a, 0x49e0c9, 0xa78bfa];
  const lanterns = [];
  for (let f = 0; f < 3; f++) {
    const y = CONFIG.FLOOR_Y[f], hz = FLOOR_HALF_Z[f];
    // 가장자리 난간 + 발광 띠
    for (const sz of [-1, 1]) {
      part(BX, stoneD, 0, y + 0.45, sz * (hz + 0.35), scene, 2 * hx, 0.9, 0.7);
      part(BX, aglow(trims[f], 0.9), 0, y + 0.95, sz * (hz + 0.35), scene, 2 * hx, 0.08, 0.2);
      for (let x = -hx + 6; x <= hx - 6; x += 12) {
        part(BX, stoneD, x, y + 0.9, sz * (hz + 0.35), scene, 0.9, 1.8, 0.9);
        part(BX, aglow(trims[f]), x, y + 1.95, sz * (hz + 0.35), scene, 0.3, 0.3, 0.3);
        lanterns.push([x, y + 2.3, sz * hz]);
      }
    }
    for (const sx of [-1, 1]) {
      part(BX, stoneD, sx * (hx + 0.35), y + 0.45, 0, scene, 0.7, 0.9, 2 * hz);
      part(BX, aglow(trims[f], 0.9), sx * (hx + 0.35), y + 0.95, 0, scene, 0.2, 0.08, 2 * hz);
    }
    // 레인 중앙 룬 라인
    const lane = part(BX, aglow(trims[f], 0.18), 0, y + 0.03, 0, scene, 2 * hx - 24, 0.02, f === 0 ? 1.4 : 1.0);
    // 슬랩 옆면 장식
    part(BX, amat(0x1c2030), 0, y - 0.6, 0, scene, 2 * hx + 0.4, 1.0, 2 * hz + 0.4);
    part(BX, aglow(trims[f], 0.8), 0, y - 1.15, 0, scene, 2 * hx + 0.5, 0.1, 2 * hz + 0.5);
  }
  // 점광원 몇 개 (성능 위해 소수)
  for (let i = 0; i < lanterns.length; i += 4) {
    const p = new THREE.PointLight(0xffc27a, 0.5, 26); p.position.set(...lanterns[i]); scene.add(p);
  }
  // 베이스 샘/마법진
  for (const sx of [-1, 1]) {
    const col = CONFIG.TEAM_COLORS[sx < 0 ? 0 : 1];
    const pad = part(CY(7, 7.4, 0.3, 36), amat(0x20263a), sx * 90, 0.1, 0, scene);
    const ring = part(new THREE.RingGeometry(5.2, 5.6, 48), aglow(col, 0.8), sx * 90, 0.28, 0, scene); ring.rotation.x = -Math.PI / 2;
    const ring2 = part(new THREE.RingGeometry(3, 3.2, 6), aglow(col, 0.6), sx * 90, 0.29, 0, scene); ring2.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; part(CY(0.25, 0.35, 3.2 + (i % 2), 6), amat(0x4a5068), sx * 90 + Math.cos(a) * 6.3, 1.7, Math.sin(a) * 6.3, scene); part(SP(0.3), aglow(col), sx * 90 + Math.cos(a) * 6.3, 3.6 + (i % 2), Math.sin(a) * 6.3, scene); }
  }
  // 중앙 탑 코어 기둥(멀리 보이는 랜드마크) + 떠다니는 파편
  const spire = part(CY(2.5, 4, 80, 8), amat(0x2a3050, { roughness: 0.7 }), 0, 40, -FLOOR_HALF_Z[0] - 22, scene);
  part(new THREE.OctahedronGeometry(5), aglow(0xa78bfa), 0, 86, -FLOOR_HALF_Z[0] - 22, scene, 1, 1.8, 1);
  ART.floaters = [];
  for (let i = 0; i < 40; i++) {
    const m = part(new THREE.OctahedronGeometry(0.5 + Math.random() * 1.4), amat(0x3a4262, { flatShading: true }), (Math.random() - 0.5) * 300, -10 + Math.random() * 90, (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 90), scene);
    m.userData.s = Math.random() * 6; m.userData.y0 = m.position.y;
    ART.floaters.push(m);
  }
  // 떠다니는 마나 입자
  const pts = [];
  for (let i = 0; i < 260; i++) pts.push((Math.random() - 0.5) * 220, Math.random() * 40, (Math.random() - 0.5) * 40);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  ART.motes = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xbfe9ff, size: 0.35, transparent: true, opacity: 0.7, depthWrite: false }));
  scene.add(ART.motes);
}

function artWorldTick(t) {
  if (ART.floaters) for (const m of ART.floaters) { m.position.y = m.userData.y0 + Math.sin(t * 0.4 + m.userData.s) * 1.5; m.rotation.y += 0.002; m.rotation.x += 0.001; }
  if (ART.motes) ART.motes.position.y = Math.sin(t * 0.3) * 0.8;
}

// ================= 2차 연출: 그림자 / 외곽선 / 발광 / 파티클 =================
const GLOWTEX = (function () {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
function glowSprite(parent, color, size, x, y, z, op) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOWTEX, color, transparent: true, opacity: op === undefined ? 0.9 : op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.set(size, size, 1); s.position.set(x, y, z); parent.add(s); return s;
}
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x05070d, side: THREE.BackSide });
function artOutline(root, k) {
  const add = [];
  root.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.userData.noOutline) add.push(o); });
  for (const o of add) {
    const h = new THREE.Mesh(o.geometry, OUTLINE_MAT);
    h.scale.setScalar(k || 1.07); h.userData.noOutline = true;
    o.add(h);
  }
}
function artShadows(root) { root.traverse((o) => { if (o.isMesh && !(o.material && o.material.isMeshBasicMaterial)) o.castShadow = true; }); }

// 기존 생성 함수를 감싸 외곽선 + 그림자 + 발광을 추가
const _heroMesh0 = heroMesh, _minionMesh0 = minionMesh, _structMesh0 = structureMesh;
heroMesh = function (def, team) {
  const g = _heroMesh0(def, team);
  artOutline(g, 1.06); artShadows(g);
  const ud = g.userData, tc = CONFIG.TEAM_COLORS[team];
  const bk = def.name === '바르크';
  if (ud.torsoY0 !== undefined) {
    glowSprite(ud.torso, tc, 1.6, 0, 0.5, -0.4, 0.2);
  } else {
    if (ud.head) glowSprite(ud.head, bk ? 0xff7a3d : 0x4fd1ff, 0.9, 0, 0, -0.2, 0.55);
    if (ud.torso) glowSprite(ud.torso, tc, 1.6, 0, 0.5, -0.3, 0.25);
  }
  return g;
};
minionMesh = function (type, team) {
  const g = _minionMesh0(type, team);
  if (type !== 'siege') artOutline(g, 1.08);
  artShadows(g);
  return g;
};
structureMesh = function (kind, team, d, s) {
  const g = _structMesh0(kind, team, d, s);
  artShadows(g);
  if (s.spin) glowSprite(s.spin.parent, CONFIG.TEAM_COLORS[team], kind === 'core' ? 12 : 6, s.spin.position.x, s.spin.position.y, s.spin.position.z, 0.7);
  return g;
};

// ---- 파티클 풀 ----
const PART = { n: 400, i: 0, list: [] };
function artInitParticles(scene) {
  const pos = new Float32Array(PART.n * 3), col = new Float32Array(PART.n * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  PART.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.45, vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, map: GLOWTEX }));
  PART.pts.frustumCulled = false;
  scene.add(PART.pts);
  for (let i = 0; i < PART.n; i++) { PART.list.push({ life: 0, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, r: 0, g: 0, b: 0, max: 1 }); pos[i * 3 + 1] = -999; }
}
function artSparks(x, y, z, color, n, spd) {
  if (!PART.pts) return;
  const c = new THREE.Color(color);
  for (let k = 0; k < n; k++) {
    const p = PART.list[PART.i++ % PART.n];
    const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2, s = (0.4 + Math.random()) * spd;
    p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * Math.cos(e) * s; p.vy = Math.sin(e) * s + 2; p.vz = Math.sin(a) * Math.cos(e) * s;
    p.r = c.r; p.g = c.g; p.b = c.b; p.life = p.max = 0.5 + Math.random() * 0.6;
  }
}
function artParticleTick(dt) {
  if (!PART.pts) return;
  const pos = PART.pts.geometry.attributes.position.array, col = PART.pts.geometry.attributes.color.array;
  for (let i = 0; i < PART.n; i++) {
    const p = PART.list[i];
    if (p.life > 0) {
      p.life -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const k = Math.max(0, p.life / p.max);
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      col[i * 3] = p.r * k; col[i * 3 + 1] = p.g * k; col[i * 3 + 2] = p.b * k;
    } else pos[i * 3 + 1] = -999;
  }
  PART.pts.geometry.attributes.position.needsUpdate = true;
  PART.pts.geometry.attributes.color.needsUpdate = true;
}
// fx / 데미지 훅
const _addFx0 = addFx;
addFx = function (kind, x, y, z, size, color, dur) {
  _addFx0(kind, x, y, z, size, color, dur);
  artSparks(x, y + 0.3, z, color, Math.min(40, 8 + size * 5), 3 + size);
};
const _dealDamage0 = dealDamage;
dealDamage = function (src, tgt, amt) {
  const r = _dealDamage0.apply(this, arguments);
  if (tgt && tgt.mesh) artSparks(tgt.x, tgt.y + (tgt.height || 1.5) * 0.6, tgt.z, tgt.team === 0 ? 0x6aa8ff : 0xff6a5a, 6, 3);
  return r;
};

// ---- 그림자 광원/렌더러 설정 + 추가 연출 ----
function artSetup(renderer, scene) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.traverse((o) => {
    if (o.isDirectionalLight) {
      o.castShadow = true; ART.sun = o;
      o.shadow.mapSize.set(2048, 2048);
      const c = o.shadow.camera; c.left = -40; c.right = 40; c.top = 40; c.bottom = -40; c.near = 1; c.far = 160;
      o.shadow.bias = -0.0006;
      scene.add(o.target);
    }
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.castShadow) o.receiveShadow = true;
  });
  artInitParticles(scene);
}
function artSunFollow() {
  if (!ART.sun || !G.player) return;
  const P = G.player, o = ART.sun;
  o.target.position.set(P.x, P.y, P.z);
  o.position.set(P.x + 30, P.y + 70, P.z + 20);
}

// ================= 조준(공격 방향) 표시 — 롤식 =================
const AIM = { g: null };
function artAimInit(scene) {
  const g = new THREE.Group(); g.visible = false;
  const lm = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, depthTest: false });
  AIM.shaft = new THREE.Mesh(BX, lm(0x7fe3ff, 0.55), 0, 0, 0); AIM.shaft.renderOrder = 9;
  AIM.shaftEdge = new THREE.Mesh(BX, lm(0xffffff, 0.9)); AIM.shaftEdge.renderOrder = 10;
  AIM.head = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 3), lm(0xbff3ff, 0.9)); AIM.head.renderOrder = 10;
  AIM.head.rotation.x = -Math.PI / 2; AIM.head.rotation.z = Math.PI;
  AIM.range = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 64), lm(0x7fe3ff, 0.35)); AIM.range.rotation.x = -Math.PI / 2; AIM.range.renderOrder = 8;
  AIM.fan = new THREE.Mesh(new THREE.CircleGeometry(1, 28, -Math.PI / 2 - 0.6, 1.2), lm(0xffb347, 0.28)); AIM.fan.rotation.x = -Math.PI / 2; AIM.fan.renderOrder = 8; AIM.fan.visible = false;
  AIM.mark = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.7, 24), lm(0xffffff, 0.8)); AIM.mark.rotation.x = -Math.PI / 2; AIM.mark.renderOrder = 10;
  AIM.sk = new THREE.Mesh(new THREE.RingGeometry(0.99, 1, 64), lm(0xffe066, 0.6)); AIM.sk.rotation.x = -Math.PI / 2; AIM.sk.renderOrder = 8; AIM.sk.visible = false;
  const tr = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]);
  AIM.tracer = new THREE.Line(tr, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthTest: false }));
  AIM.tracer.frustumCulled = false; AIM.tracer.renderOrder = 9;
  g.add(AIM.shaft, AIM.shaftEdge, AIM.head, AIM.range, AIM.fan, AIM.sk);
  scene.add(g, AIM.mark, AIM.tracer);
  AIM.g = g;
}
function artAimTick() {
  const P = G.player;
  if (!AIM.g || !P || P.dead || !G.started) { if (AIM.g) { AIM.g.visible = false; AIM.mark.visible = false; AIM.tracer.visible = false; } return; }
  const def = HEROES[P.heroId], melee = def.basic.id === 'melee';
  const range = Math.min(def.basic.range, melee ? 3.4 : 16);
  let a; try { a = playerAim(); } catch (e) { return; }
  const pt = a.pt;
  let dx = pt[0] - P.x, dz = pt[2] - P.z;
  const dist = Math.hypot(dx, dz) || 1; dx /= dist; dz /= dist;
  const len = Math.max(1.5, Math.min(range, dist));
  const yaw = Math.atan2(dx, dz) + Math.PI; // -z 전방 기준
  AIM.g.visible = true;
  AIM.g.position.set(P.x, P.y + 0.12, P.z);
  AIM.g.rotation.y = yaw;
  AIM.shaft.scale.set(0.35, 0.02, len); AIM.shaft.position.set(0, 0, -len / 2);
  AIM.shaftEdge.scale.set(0.06, 0.03, len); AIM.shaftEdge.position.set(0, 0, -len / 2);
  AIM.head.position.set(0, 0, -len - 0.5);
  AIM.range.scale.set(range, range, 1);
  AIM.range.visible = !melee;
  AIM.fan.visible = melee; AIM.fan.scale.set(range, range, 1);
  // 눌린 스킬의 사거리 링
  const k = IN.keys, sk = k.KeyQ ? 'Q' : k.KeyE ? 'E' : (k.ShiftLeft || k.ShiftRight) ? 'Shift' : k.KeyF ? 'F' : null;
  const sdef = sk && def.skills && def.skills[sk];
  AIM.sk.visible = !!(sdef && sdef.range);
  if (sdef && sdef.range) AIM.sk.scale.set(sdef.range, sdef.range, 1);
  // 높이: 조준점 표식은 실제 조준 높이에, 지면 투영선을 함께 그림
  AIM.mark.visible = true;
  AIM.mark.position.set(pt[0], pt[1] + 0.12, pt[2]);
  AIM.mark.scale.setScalar(0.8 + Math.sin(G.time * 6) * 0.1);
  const pos = AIM.tracer.geometry.attributes.position;
  pos.setXYZ(0, P.x, P.y + 1.4, P.z); pos.setXYZ(1, pt[0], pt[1], pt[2]); pos.needsUpdate = true;
  AIM.tracer.visible = true;
  const col = pt[1] - P.y > 2 ? 0xffe066 : pt[1] - P.y < -2 ? 0xff8f6b : 0x7fe3ff; // 위/아래 층 조준 시 색 변화
  AIM.shaft.material.color.setHex(col); AIM.head.material.color.setHex(col); AIM.range.material.color.setHex(col);
}
