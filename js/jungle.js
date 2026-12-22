// 정글 몬스터 모델 (직접 만든 도형 조합): 늑대, 돌 골렘, 용
(function () {
  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(c).multiplyScalar(0.42), roughness: 0.7, metalness: 0.1, envMapIntensity: 0.25 }, o || {}));
  const G_ = (c, i) => new THREE.MeshBasicMaterial({ color: c });
  function add(g, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = true; g.add(m); return m;
  }
  const BOX = new THREE.BoxGeometry(1, 1, 1), SPH = new THREE.SphereGeometry(1, 14, 10), CON = new THREE.ConeGeometry(1, 1, 8), CYL = new THREE.CylinderGeometry(1, 1, 1, 10);
  function wolf() {
    const g = new THREE.Group(), fur = M(0x56607a), dk = M(0x2c3248), eye = G_(0xffd24a);
    add(g, SPH, fur, 0, 0.72, 0, 0.5, 0.42, 0.85);
    add(g, SPH, dk, 0, 0.95, -0.55, 0.38, 0.34, 0.4);                      // 머리
    add(g, CON, dk, 0, 0.9, -1.0, 0.16, 0.5, 0.16, -Math.PI / 2);           // 주둥이
    add(g, CON, dk, -0.2, 1.32, -0.5, 0.1, 0.3, 0.1); add(g, CON, dk, 0.2, 1.32, -0.5, 0.1, 0.3, 0.1);
    add(g, SPH, eye, -0.16, 1.0, -0.86, 0.06, 0.04, 0.04); add(g, SPH, eye, 0.16, 1.0, -0.86, 0.06, 0.04, 0.04);
    add(g, CON, fur, 0, 0.95, 0.95, 0.15, 0.9, 0.15, Math.PI / 2 + 0.5);      // 꼬리
    g.userData.legs = [];
    for (const [x, z] of [[-0.3, -0.4], [0.3, -0.4], [-0.3, 0.45], [0.3, 0.45]]) {
      const l = new THREE.Group(); l.position.set(x, 0.6, z); add(l, CYL, dk, 0, -0.3, 0, 0.1, 0.6, 0.1); g.add(l); g.userData.legs.push(l);
    }
    add(g, CON, M(0x7ad8ff, { emissive: 0x2a8aff, emissiveIntensity: 0.8 }), 0, 1.25, 0.1, 0.12, 0.35, 0.12);   // 등 수정
    return g;
  }
  function golem() {
    const g = new THREE.Group(), st = M(0x6b6a72, { roughness: 0.95 }), mo = M(0x3d5a3a), core = M(0xffb04a, { emissive: 0xff8a1f, emissiveIntensity: 1.4 });
    add(g, BOX, st, 0, 1.3, 0, 1.7, 1.5, 1.1);
    add(g, BOX, st, 0, 2.3, -0.1, 0.9, 0.7, 0.8);
    add(g, BOX, mo, 0, 2.05, 0.45, 1.5, 0.3, 0.3);
    add(g, BOX, core, 0, 1.4, -0.58, 0.5, 0.5, 0.15);
    add(g, BOX, core, -0.2, 2.35, -0.55, 0.2, 0.1, 0.08); add(g, BOX, core, 0.2, 2.35, -0.55, 0.2, 0.1, 0.08);
    add(g, BOX, st, -1.2, 1.2, 0, 0.6, 1.5, 0.6); add(g, BOX, st, 1.2, 1.2, 0, 0.6, 1.5, 0.6);
    add(g, BOX, st, -1.2, 0.3, 0, 0.8, 0.7, 0.8); add(g, BOX, st, 1.2, 0.3, 0, 0.8, 0.7, 0.8);
    add(g, BOX, st, -0.5, 0.45, 0, 0.6, 0.9, 0.6); add(g, BOX, st, 0.5, 0.45, 0, 0.6, 0.9, 0.6);
    for (let i = 0; i < 5; i++) add(g, CON, M(0x80e0a0, { emissive: 0x20a060, emissiveIntensity: 0.7 }), -0.8 + i * 0.4, 2.2, 0.55, 0.12, 0.5, 0.12);
    return g;
  }
  function dragon() {
    const g = new THREE.Group(), sc = M(0x6a2a3e, { roughness: 0.55 }), dk = M(0x2c1420), gold = M(0xe0b04a, { metalness: 0.8, roughness: 0.3 }), eye = G_(0xffe27a), flame = M(0xff9a3a, { emissive: 0xff6a1a, emissiveIntensity: 1.4 });
    add(g, SPH, sc, 0, 2.0, 0, 1.5, 1.2, 2.3);                               // 몸통
    add(g, SPH, sc, 0, 2.9, -2.0, 0.55, 0.55, 1.4, -0.7);                    // 목
    add(g, SPH, sc, 0, 3.9, -3.0, 0.75, 0.6, 0.9);                           // 머리
    add(g, CON, dk, 0, 3.75, -3.85, 0.4, 0.9, 0.4, -Math.PI / 2);            // 주둥이
    add(g, CON, gold, -0.4, 4.6, -2.8, 0.14, 0.9, 0.14, -0.3); add(g, CON, gold, 0.4, 4.6, -2.8, 0.14, 0.9, 0.14, 0.3);
    add(g, SPH, eye, -0.38, 4.0, -3.5, 0.11, 0.08, 0.08); add(g, SPH, eye, 0.38, 4.0, -3.5, 0.11, 0.08, 0.08);
    add(g, CON, sc, 0, 1.9, 3.0, 0.7, 3.4, 0.7, Math.PI / 2);                // 꼬리
    for (const s of [-1, 1]) {                                                // 날개
      const w = new THREE.Group(); w.position.set(s * 1.2, 3.0, 0.2);
      add(w, BOX, dk, s * 2.2, 0.8, 0, 4.4, 0.12, 0.2, 0, 0, s * 0.25);
      add(w, BOX, sc, s * 2.5, 0.2, 0.9, 4.0, 0.06, 2.0, 0, 0, s * 0.2);
      g.add(w); (g.userData.wings = g.userData.wings || []).push([w, s]);
    }
    for (const x of [-0.9, 0.9]) for (const z of [-1.0, 1.2]) add(g, CYL, dk, x, 0.8, z, 0.35, 1.6, 0.35);
    for (let i = 0; i < 6; i++) add(g, CON, flame, 0, 3.1 - i * 0.05, -1.2 + i * 0.5, 0.16, 0.5, 0.16);   // 등 가시
    g.add(new THREE.PointLight(0xff8a3a, 1.0, 12));
    return g;
  }
  function colossus() {
    const g = golem(); g.scale.setScalar(2.0);
    const l = new THREE.PointLight(0xb070ff, 0.5, 12); l.position.set(0, 3, -0.6); g.add(l);
    g.traverse((o) => { if (o.material && o.material.emissive && o.material.emissiveIntensity > 0.6) { o.material = o.material.clone(); o.material.color.set(0xb070ff); o.material.emissive.set(0x9040ff); } });
    return g;
  }
  const _mm = minionMesh;
  minionMesh = function (type, team) {
    if (!MINIONS[type] || !MINIONS[type].neutral) return _mm(type, team);
    if (type === 'bluebuff' || type === 'redbuff') {
      const o = minionMesh('golem', team), b = o.userData.body, c = new THREE.Color(type === 'bluebuff' ? 0x2a8cff : 0xff3b2a);
      b.scale.setScalar(1.35);
      b.traverse((m) => { if (m.material) { m.material = m.material.clone(); if (m.material.emissive && m.material.emissiveIntensity > 0.5) { m.material.color.copy(c); m.material.emissive.copy(c); } else m.material.color.lerp(c, 0.22); } });
      b.add(new THREE.PointLight(c.getHex(), 0.7, 12));
      return o;
    }
    const gk = type === 'colossus' ? 'm_golem' : 'm_' + type;
    let g;
    if (GLB[gk]) {
      g = glbModel(gk, 2);
      if (type === 'colossus') { g.scale.setScalar(2.0); g.traverse((o) => { if (o.material && /^g(s|core|cry)/.test(o.material.name || '')) { o.material = o.material.clone(); o.material.color.lerp(new THREE.Color(0x7a4ab0), 0.6); if (/core|cry/.test(o.material.name)) { o.material.emissive.set(0x9040ff); } } }); g.add(new THREE.PointLight(0xb070ff, 0.5, 12)); }
      if (type === 'dragon') { g.traverse((o) => { if (o.material && /^d(r1|r2|wing|bel)/.test(o.material.name || '')) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.5); o.material.envMapIntensity = 0.1; if (o.material.roughness !== undefined) o.material.roughness = 0.9; } }); g.add(new THREE.PointLight(0xff8a3a, 0.4, 10)); }
    } else g = type === 'wolf' ? wolf() : type === 'golem' ? golem() : type === 'colossus' ? colossus() : dragon();
    const inner = new THREE.Group(); inner.rotation.y = 0; inner.add(g); g.userData.root = inner;
    const out = new THREE.Group(); out.add(g);
    out.userData = { body: g }; return out;
  };
  const _tick = artWorldTick;
  artWorldTick = function () {
    const r = _tick.apply(this, arguments); const t = performance.now() / 1000;
    const dtm = Math.min(0.05, Math.max(0.001, (t - (window._mt || t)))); window._mt = t;
    for (const u of G.units) {                       // 부드러운 회전, 착지 찌그러짐
      if (!u.mesh || u.dead || (u.type !== 'hero' && u.type !== 'minion') || u.type === 'minion' && u.team === 2) continue;
      if (u._vy === undefined) u._vy = u.yaw;
      let df = u.yaw - u._vy; df = Math.atan2(Math.sin(df), Math.cos(df));
      u._vy += df * Math.min(1, dtm * (u.type === 'hero' ? 14 : 9));
      u.mesh.rotation.y = u._vy;
      if (u.type === 'hero') {
        const air = !u.grounded;
        if (u._wasAir && !air) u._sq = t;
        u._wasAir = air;
        const k = u._sq ? Math.max(0, 1 - (t - u._sq) / 0.28) : 0;
        const sc = (HEROES[u.heroId] && HEROES[u.heroId].scale) || 1;
        u.mesh.scale.set(sc * (1 + 0.12 * k), sc * (1 - 0.14 * k), sc * (1 + 0.12 * k));
      }
    }
    for (const u of G.units) {
      if (!u.mesh || !u.mesh.userData || !u.mesh.userData.body || u.dead) continue;
      const b = u.mesh.userData.body, ph = u.id * 1.7, mv = u._px !== undefined ? Math.hypot(u.x - u._px, u.z - u._pz) : 0;
      u._px = u.x; u._pz = u.z;
      b.position.y = Math.sin(t * (mv > 0.01 ? 9 : 2) + ph) * (mv > 0.01 ? 0.07 : 0.03);
      if (b.userData.legs) b.userData.legs.forEach((l, i) => { l.rotation.x = mv > 0.01 ? Math.sin(t * 10 + (i % 2) * Math.PI + ph) * 0.6 : 0; });
      if (b.userData.wings) b.userData.wings.forEach(([w, s]) => { w.rotation.z = s * Math.sin(t * 1.6 + ph) * 0.18; });
      if (u.mtype === 'dragon') b.rotation.z = Math.sin(t * 0.9) * 0.02;
    }
    if (/tpmon=/.test(location.search) && !window._tp && G.started && G.time > 9 && G.camps) {
      const k = /tpmon=(\w+)/.exec(location.search)[1]; const m = G.units.find((u) => u.mtype === k && !u.dead);
      if (m) { window._tp = 1; G.player.floor = m.floor; G.player.x = m.x + 9; G.player.z = m.z; G.player.y = m.y; }
    }
    return r;
  };
})();
