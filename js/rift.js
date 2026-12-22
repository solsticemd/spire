// 소환사의 협곡식 맵 바닥 그림과 정글 장식 (정사각형, 대각선 강, 3개 라인, 드래곤/바론 둥지)
function buildRift(scene) {
  const SZ = 2048, S = 98, k = SZ / (2 * S);
  const cv = document.createElement('canvas'); cv.width = cv.height = SZ;
  const g = cv.getContext('2d');
  const P = (x, z) => [(x + S) * k, (z + S) * k];
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // 정글 바닥: 세 가지 풀색 얼룩 + 잔 풀잎 점
  g.fillStyle = '#2a4f2e'; g.fillRect(0, 0, SZ, SZ);
  const blob = (cols, n, rmin, rmax) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(rnd() * cols.length) | 0]; g.beginPath(); g.arc(rnd() * SZ, rnd() * SZ, rmin + rnd() * (rmax - rmin), 0, 7); g.fill(); } };
  blob(['rgba(30,70,34,0.20)', 'rgba(18,48,24,0.20)', 'rgba(70,110,52,0.14)'], 700, 20, 90);
  blob(['rgba(95,135,60,0.10)', 'rgba(20,55,28,0.14)'], 1500, 6, 22);
  for (let i = 0; i < 14000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(120,170,80,0.18)' : 'rgba(10,35,15,0.22)'; g.beginPath(); g.arc(rnd() * SZ, rnd() * SZ, 1 + rnd() * 1.8, 0, 7); g.fill(); }
  const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w * k; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach((q, i) => { const [x, y] = P(q[0], q[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  // 둥글게 일렁이는 가장자리를 만드는 경로 칠하기
  const wob = (pts, r, col, j) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az); for (let t = 0; t <= l; t += 1.2) { const x = ax + (bx - ax) * t / l, z = az + (bz - az) * t / l, [px, py] = P(x + (rnd() - 0.5) * j, z + (rnd() - 0.5) * j); g.fillStyle = col; g.beginPath(); g.arc(px, py, (r + (rnd() - 0.5) * j * 0.6) * k, 0, 7); g.fill(); } } };
  // 강 (좌상 -> 우하 대각선): 둑(모래) -> 물 -> 깊은 물
  const river = [[-104, -104], [104, 104]];
  wob(river, 13.5, '#7d8a55', 2.4); wob(river, 11.5, '#bfae7a', 1.8); wob(river, 9.4, '#2b6f99', 1.0); wob(river, 6.2, '#3d8bb8', 0.8); wob(river, 2.8, '#69afd2', 0.6);
  for (let i = 0; i < 160; i++) { const t = (rnd() - 0.5) * 200, o = (rnd() - 0.5) * 12; const [px, py] = P(t + o * 0.7, t - o * 0.7); g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.ellipse(px, py, (1 + rnd() * 3) * k, 0.4 * k, 0.78, 0, 7); g.fill(); }
  // 라인: 흙길 + 자갈 + 중앙 밝은 길
  for (const pth of LANE_PATHS) {
    wob(pth, 12.2, '#4f5f36', 2.6); wob(pth, 10.8, '#6f6446', 1.6); wob(pth, 9.6, '#857550', 1.2); wob(pth, 5.5, '#908058', 1.6);
    for (let i = 0; i < 700; i++) { const sg = (rnd() * (pth.length - 1)) | 0, t = rnd(); const x = pth[sg][0] + (pth[sg + 1][0] - pth[sg][0]) * t + (rnd() - 0.5) * 20, z = pth[sg][1] + (pth[sg + 1][1] - pth[sg][1]) * t + (rnd() - 0.5) * 20; const [px, py] = P(x, z); g.fillStyle = rnd() < 0.5 ? 'rgba(60,50,30,0.30)' : 'rgba(210,190,140,0.25)'; g.beginPath(); g.arc(px, py, (0.15 + rnd() * 0.3) * k, 0, 7); g.fill(); }
  }
  // 베이스
  for (const t of [0, 1]) {
    const [x, y] = P(BASE_POS[t].x, BASE_POS[t].z);
    const col = t ? ['#6a2a2a', '#a14646'] : ['#26417a', '#4a72b8'];
    g.fillStyle = col[0]; g.beginPath(); g.arc(x, y, 15 * k, 0, 7); g.fill();
    g.fillStyle = col[1]; g.beginPath(); g.arc(x, y, 12 * k, 0, 7); g.fill();
    g.fillStyle = '#c9b88a'; g.beginPath(); g.arc(x, y, 6 * k, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; for (let r2 = 3; r2 <= 12; r2 += 3) { g.beginPath(); g.arc(x, y, r2 * k, 0, 7); g.stroke(); }
    for (let a2 = 0; a2 < 12; a2++) { g.beginPath(); g.moveTo(x + Math.cos(a2 * 0.5236) * 6 * k, y + Math.sin(a2 * 0.5236) * 6 * k); g.lineTo(x + Math.cos(a2 * 0.5236) * 12 * k, y + Math.sin(a2 * 0.5236) * 12 * k); g.stroke(); }
  }
  // 둥지: 바론(좌상), 드래곤(우하)
  for (const [px, pz, c1, c2] of [[-38, -38, '#2a1640', '#4b2a6b'], [38, 38, '#4a1c14', '#7a3524']]) {
    const [x, y] = P(px, pz);
    g.fillStyle = '#1a1612'; g.beginPath(); g.arc(x, y, 12 * k, 0, 7); g.fill();
    g.fillStyle = c1; g.beginPath(); g.arc(x, y, 10 * k, 0, 7); g.fill();
    g.fillStyle = c2; g.beginPath(); g.arc(x, y, 6 * k, 0, 7); g.fill();
  }
  // 몬스터 캠프 자리
  for (const c of campList()) { if (c.boss) continue; const [x, y] = P(c.x, c.z); g.fillStyle = '#6b5a3a'; g.beginPath(); g.arc(x, y, 4.2 * k, 0, 7); g.fill(); g.fillStyle = '#7d6b46'; g.beginPath(); g.arc(x, y, 2.8 * k, 0, 7); g.fill(); }
  const tex = new THREE.CanvasTexture(cv);
  tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2 * S, 2 * S), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0, color: 0x707070, envMapIntensity: 0.05 }));
  plane.rotation.x = -Math.PI / 2; plane.position.y = 0.03; plane.receiveShadow = true;
  scene.add(plane);

  // 정글 나무와 바위 (라인, 강, 둥지, 기지 주변은 비운다)
  const free = (x, z) => {
    for (let i = 0; i < 3; i++) if (laneProject(i, x, z).d < 15) return false;
    if (Math.abs(x - z) / 1.414 < 12) return false;
    if (Math.hypot(x + 38, z + 38) < 15 || Math.hypot(x - 38, z - 38) < 15) return false;
    for (const b of BASE_POS) if (Math.hypot(x - b.x, z - b.z) < 28) return false;
    for (const c of campList()) if (Math.hypot(x - c.x, z - c.z) < 9) return false;
    return Math.abs(x) < 94 && Math.abs(z) < 94;
  };
  const trees = [];
  for (let tries = 0; trees.length < 520 && tries < 9000; tries++) {
    const x = (rnd() - 0.5) * 190, z = (rnd() - 0.5) * 190;
    if (free(x, z)) trees.push([x, z, 0.55 + rnd() * 0.6]);
  }
  const cone = new THREE.ConeGeometry(1.25, 4.6, 8); cone.translate(0, 3.4, 0);
  const trunk = new THREE.CylinderGeometry(0.35, 0.5, 2.2, 6); trunk.translate(0, 1.1, 0);
  const mT = new THREE.InstancedMesh(cone, new THREE.MeshStandardMaterial({ color: 0x0c3016, roughness: 0.9, flatShading: true }), trees.length);
  const mK = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: 0x20140a, roughness: 1 }), trees.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  trees.forEach(([x, z, s], i) => {
    ps.set(x, 0, z); sc.set(s, s * (0.9 + rnd() * 0.5), s); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28);
    m4.compose(ps, q, sc); mT.setMatrixAt(i, m4); mK.setMatrixAt(i, m4);
    W.obstacles.push({ x, z, r: 0.9 * s, y0: 0, y1: 8 });
  });
  scene.add(mT); scene.add(mK);
  // 정글 벽: 각 라인 바깥쪽을 따라 바위 벽을 세우고, 일정 간격으로 입구를 남긴다
  const rocks = [];
  const nearOther = (x, z) => { for (let i = 0; i < 3; i++) if (laneProject(i, x, z).d < 13.5) return true; return false; };
  const okWall = (x, z) => {
    if (Math.abs(x) > 95 || Math.abs(z) > 95) return false;
    if (nearOther(x, z)) return false;
    if (Math.abs(x - z) / 1.414 < 13) return false;
    if (Math.hypot(x + 38, z + 38) < 16 || Math.hypot(x - 38, z - 38) < 16) return false;
    for (const b of BASE_POS) if (Math.hypot(x - b.x, z - b.z) < 30) return false;
    for (const c of campList()) if (Math.hypot(x - c.x, z - c.z) < 8) return false;
    return true;
  };
  for (let lane = 0; lane < 3; lane++) {
    for (let s = 0; s < LANE_LEN[lane]; s += 3.4) {
      if ((s % 52) < 14) continue; // 입구
      const a = lanePointB(lane, s), b = lanePointB(lane, s + 1), dx = b.x - a.x, dz = b.z - a.z, dl = Math.hypot(dx, dz) || 1;
      for (const sd of [-1, 1]) {
        const x = a.x + (-dz / dl) * 16.5 * sd + (rnd() - 0.5) * 1.2, z = a.z + (dx / dl) * 16.5 * sd + (rnd() - 0.5) * 1.2;
        if (okWall(x, z)) rocks.push([x, z, 1.3 + rnd() * 0.9]);
      }
    }
  }
  const rg = new THREE.DodecahedronGeometry(1.25, 0); rg.translate(0, 1.1, 0);
  const rm = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0x25221c, roughness: 1, flatShading: true }), rocks.length);
  rocks.forEach(([x, z, sc2], i) => {
    ps.set(x, 0, z); sc.set(sc2 * 1.1, sc2 * (1.1 + rnd() * 0.7), sc2 * 1.1); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28);
    m4.compose(ps, q, sc); rm.setMatrixAt(i, m4);
    W.obstacles.push({ x, z, r: 1.6 * sc2, y0: 0, y1: 5 });
  });
  scene.add(rm);
  // 부쉬: 강 둑과 라인 입구 쪽
  const bush = [];
  for (let t = -86; t <= 86; t += 7.5) for (const sd of [-1, 1]) {
    const o = (9 + rnd() * 3) * sd; const x = t + o * 0.707, z = t - o * 0.707;
    if (rnd() < 0.55 && Math.abs(x) < 92 && Math.abs(z) < 92 && !nearOther(x, z)) bush.push([x, z]);
  }
  for (let lane = 0; lane < 3; lane++) for (let s = 14; s < LANE_LEN[lane]; s += 52) {
    const a = lanePointB(lane, s + 4), b = lanePointB(lane, s + 5), dx = b.x - a.x, dz = b.z - a.z, dl = Math.hypot(dx, dz) || 1;
    for (const sd of [-1, 1]) { const x = a.x + (-dz / dl) * 12.5 * sd, z = a.z + (dx / dl) * 12.5 * sd; if (okWall(x, z)) bush.push([x, z]); }
  }
  // 롤처럼 수풀을 3~4개씩 큰 덩어리로 묶는다
  { const base = bush.slice(); for (const [x, z] of base) { const n = 2 + (rnd() * 2 | 0); for (let i = 0; i < n; i++) { const an = rnd() * 6.28, r = 2.2 + rnd() * 1.4, nx = x + Math.cos(an) * r, nz = z + Math.sin(an) * r; if (Math.abs(nx) < 92 && Math.abs(nz) < 92 && okWall(nx, nz)) bush.push([nx, nz]); } } }
  window.BRUSH = bush;
  const bg = new THREE.IcosahedronGeometry(1.2, 1); bg.scale(1.4, 0.7, 1.2); bg.translate(0, 0.8, 0);
  const bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0x0d3a18, roughness: 1, flatShading: true }), bush.length);
  bush.forEach(([x, z], i) => { ps.set(x, 0, z); sc.set(1, 0.9 + rnd() * 0.5, 1); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28); m4.compose(ps, q, sc); bm.setMatrixAt(i, m4); });
  scene.add(bm);
  // 기지 샘 (팀 색 링)
  for (const t of [0, 1]) {
    const col = CONFIG.TEAM_COLORS[t];
    const ring = new THREE.Mesh(new THREE.RingGeometry(6, 6.5, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(BASE_POS[t].x, 0.08, BASE_POS[t].z); scene.add(ring);
  }
}

// 강 물결: 흐르는 하이라이트 띠 (바닥 그림 위에 얹는 반투명 판)
(function () {
  const _b = buildRift;
  buildRift = function (scene) {
    _b(scene);
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d'); g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 46; i++) { g.strokeStyle = 'rgba(255,255,255,' + (0.10 + Math.random() * 0.2) + ')'; g.lineWidth = 1 + Math.random() * 1.6; const x = Math.random() * 256, y = Math.random() * 256, l = 10 + Math.random() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y); g.stroke(); g.beginPath(); g.moveTo(x - 256, y); g.quadraticCurveTo(x - 256 + l / 2, y - 3, x - 256 + l, y); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 1.2);
    const len = 2 * 104 * Math.SQRT2;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 14), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.45 }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.PI / 4; m.position.set(0, 0.07, 0);
    scene.add(m); window._riverTex = t;
  };
  window.addEventListener('DOMContentLoaded', () => {
    const _t = artWorldTick;
    artWorldTick = function () { const r = _t.apply(this, arguments); if (window._riverTex) window._riverTex.offset.x = (performance.now() / 9000) % 1; return r; };
  });
})();
