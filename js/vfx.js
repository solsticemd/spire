// 스킬 시각효과 보강: 연막(구름 뭉치), 그물 덫(룬 진). hero.js 이후에 로드한다.
(function () {
  function canvasTex(draw, size) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  const PUFF = canvasTex((g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,0.95)'); r.addColorStop(0.45, 'rgba(235,240,250,0.55)'); r.addColorStop(1, 'rgba(220,228,245,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  }, 128);
  const RUNE = canvasTex((g, s) => {
    const c = s / 2; g.translate(c, c); g.lineCap = 'round';
    const ring = (r, w, a) => { g.strokeStyle = `rgba(110,255,200,${a})`; g.lineWidth = w; g.shadowColor = '#57ffb0'; g.shadowBlur = 14; g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.stroke(); };
    ring(c * 0.93, 6, 0.95); ring(c * 0.8, 3, 0.8); ring(c * 0.38, 3, 0.8);
    g.lineWidth = 3; g.strokeStyle = 'rgba(160,255,225,0.85)';
    for (let k = 0; k < 6; k++) {               // 육각 그물
      const a0 = k * Math.PI / 3, a1 = (k + 1) * Math.PI / 3;
      g.beginPath(); g.moveTo(Math.cos(a0) * c * 0.8, Math.sin(a0) * c * 0.8); g.lineTo(Math.cos(a1) * c * 0.8, Math.sin(a1) * c * 0.8); g.stroke();
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a0) * c * 0.8, Math.sin(a0) * c * 0.8); g.stroke();
      g.beginPath(); g.moveTo(Math.cos(a0 + 0.5) * c * 0.38, Math.sin(a0 + 0.5) * c * 0.38); g.lineTo(Math.cos(a0 + 0.5) * c * 0.8, Math.sin(a0 + 0.5) * c * 0.8); g.stroke();
    }
    for (let k = 0; k < 12; k++) {              // 바깥 룬 눈금
      const a = k * Math.PI / 6; g.strokeStyle = 'rgba(190,255,235,0.9)'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(Math.cos(a) * c * 0.84, Math.sin(a) * c * 0.84); g.lineTo(Math.cos(a) * c * 0.92, Math.sin(a) * c * 0.92); g.stroke();
    }
  }, 256);

  makeSmokeVis = function (x, y, z, r) {
    const grp = new THREE.Group(); grp.position.set(x, y, z);
    const puffs = [];
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r * 0.75;
      const m = new THREE.SpriteMaterial({ map: PUFF, color: 0xdfe5f2, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
      const s = new THREE.Sprite(m); const sz = r * (0.9 + Math.random() * 0.9);
      s.scale.set(sz, sz, 1); s.position.set(Math.cos(a) * d, 0.5 + Math.random() * r * 0.8, Math.sin(a) * d);
      s.userData = { a, d, sz, ph: Math.random() * 6.283, y0: s.position.y };
      grp.add(s); puffs.push(s);
    }
    grp.userData.anim = (t) => { for (const s of puffs) { const u = s.userData; const a = u.a + t * 0.25; s.position.x = Math.cos(a) * u.d; s.position.z = Math.sin(a) * u.d; s.position.y = u.y0 + Math.sin(t * 0.9 + u.ph) * 0.25; const k = 1 + 0.08 * Math.sin(t * 1.3 + u.ph); s.scale.set(u.sz * k, u.sz * k, 1); } };
    G.scene.add(grp); return grp;
  };
  makeTrapVis = function (x, y, z) {
    const grp = new THREE.Group(); grp.position.set(x, y + 0.08, z);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: RUNE, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.rotation.x = -Math.PI / 2; grp.add(m);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28), new THREE.MeshBasicMaterial({ color: 0x1fc98a, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = -0.01; grp.add(glow);
    const bars = [];
    for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 1.3, 5, 1, true), new THREE.MeshBasicMaterial({ color: 0x9dffe0, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); const a = k * 1.047; b.position.set(Math.cos(a) * 1.25, 0.65, Math.sin(a) * 1.25); grp.add(b); bars.push(b); }
    grp.userData.anim = (t) => { m.rotation.z = t * 0.35; const p = 0.8 + 0.2 * Math.sin(t * 3); m.material.opacity = 0.75 * p + 0.2; bars.forEach((b, i) => { b.scale.y = 0.7 + 0.3 * Math.sin(t * 2.2 + i); b.material.opacity = 0.2 + 0.2 * Math.sin(t * 2 + i * 1.3); }); };
    G.scene.add(grp); return grp;
  };

  const STEELTEX = canvasTex((g, s) => {
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#5d6a80'); gr.addColorStop(0.5, '#3a4458'); gr.addColorStop(1, '#262d3f');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * s, Math.random() * s, Math.random() * 40, 1); }
    g.strokeStyle = '#d8b25a'; g.lineWidth = 10; g.strokeRect(5, 5, s - 10, s - 10);
    g.strokeStyle = '#8a6a2a'; g.lineWidth = 3; g.strokeRect(20, 20, s - 40, s - 40);
    g.shadowColor = '#7fe8ff'; g.shadowBlur = 14; g.strokeStyle = '#9ff0ff'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(s * 0.5, s * 0.2); g.lineTo(s * 0.5, s * 0.8); g.moveTo(s * 0.3, s * 0.4); g.lineTo(s * 0.5, s * 0.55); g.lineTo(s * 0.7, s * 0.4); g.stroke();
    g.beginPath(); g.arc(s * 0.5, s * 0.5, s * 0.28, 0, 6.2832); g.stroke();
    for (const [x, y] of [[26, 26], [s - 26, 26], [26, s - 26], [s - 26, s - 26]]) { g.fillStyle = '#e8c870'; g.beginPath(); g.arc(x, y, 7, 0, 6.2832); g.fill(); }
  }, 256);
  makeWallVis = function (cx, cz, base, yaw, w, h) {
    const group = new THREE.Group();
    const tex = STEELTEX.clone(); tex.needsUpdate = true; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(Math.max(1, Math.round(w / h)), 1);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0x2a6a88, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.45, envMapIntensity: 0.3, transparent: true, opacity: 0.96 }));
    slab.position.y = h / 2; group.add(slab);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.16, 0.7), new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: 0.8, roughness: 0.3, envMapIntensity: 0.3 }));
    cap.position.y = h + 0.05; group.add(cap);
    const base_ = cap.clone(); base_.position.y = 0.04; group.add(base_);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.1, h * 1.1), new THREE.MeshBasicMaterial({ color: 0x5fd8ff, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    gl.position.set(0, h / 2, 0.35); group.add(gl);
    group.position.set(cx, base, cz); group.rotation.y = yaw; G.scene.add(group); return group;
  };
  const _tick0 = artWorldTick;
  artWorldTick = function () {
    const r = _tick0.apply(this, arguments);
    const t = performance.now() / 1000;  // 연출용 시계
    if (/vfxdemo/.test(location.search) && !window._vd && G.player && G.started && G.time > 3) {   // 확인용: 앞에 연막과 덫 생성
      window._vd = 1; const wl = makeWallVis(G.player.x + (-Math.sin(G.player.yaw)) * 2.5 - Math.cos(G.player.yaw) * 5.5, G.player.z + (-Math.cos(G.player.yaw)) * 2.5 + Math.sin(G.player.yaw) * 5.5, G.player.y, G.player.yaw, 5, 3.4); const P = G.player, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
      G.smokes.push({ x: P.x + fx * 2.5 + fz * 3.5, y: P.y, z: P.z + fz * 2.5 - fx * 3.5, r: 2.2, team: 0, until: G.time + 99, mesh: makeSmokeVis(P.x + fx * 2.5 + fz * 3.5, P.y, P.z + fz * 2.5 - fx * 3.5, 2.2) });
      G.traps.push({ x: P.x + fx * 3 - fz * 2.4, y: P.y, z: P.z + fz * 3 + fx * 2.4, team: 0, armed: G.time + 99, until: G.time + 99, dmg: 0, root: 0, owner: P, mesh: makeTrapVis(P.x + fx * 3 - fz * 2.4, P.y, P.z + fz * 3 + fx * 2.4) });
    }
    for (const s of G.smokes) if (s.mesh && s.mesh.userData && s.mesh.userData.anim) s.mesh.userData.anim(t);
    for (const s of G.traps) if (s.mesh && s.mesh.userData && s.mesh.userData.anim) s.mesh.userData.anim(t);
    if (G.vis) for (const s of G.vis) if (s.obj && s.obj.userData && s.obj.userData.anim) s.obj.userData.anim(t);
    return r;
  };
})();
