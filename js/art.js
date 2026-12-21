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
  const b64 = (s) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  for (const k in window.SPIRE_GLB) {
    try { ld.parse(b64(window.SPIRE_GLB[k]).buffer, '', (g) => { GLB[k] = g.scene; }, (e) => console.warn('glb', k, e)); } catch (e) { console.warn('glb fail', k, e); }
  }
  const Z = window.SPIRE_GLBZ || {}, lazy = Object.keys(Z).sort((p, q) => (/^m_/.test(q) ? 1 : 0) - (/^m_/.test(p) ? 1 : 0)), busy = {};
  const parseZ = (k) => {
    if (GLB[k] || busy[k] || !Z[k]) return Promise.resolve();
    busy[k] = 1;
    try {
      const st = new Blob([b64(Z[k])]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(st).arrayBuffer().then((buf) => { ld.parse(buf, '', (g) => { GLB[k] = g.scene; }, (e) => console.warn('glb', k, e)); }).catch((e) => console.warn('glbz', k, e));
    } catch (e) { console.warn('glbz fail', k, e); return Promise.resolve(); }
  };
  window.glbPrioritize = (id) => { const k = /^m_/.test(id) ? id : 'h_' + id, i = lazy.indexOf(k); if (i >= 0) { lazy.splice(i, 1); parseZ(k); } };
  const next = () => { const k = lazy.shift(); if (!k) return; parseZ(k).then(() => setTimeout(next, 30)); };
  setTimeout(next, 200);
  if (/dbg=1/.test(location.search)) setInterval(() => document.body.setAttribute('data-glb', Object.keys(GLB).length), 500);
}
// 손그림풍 셰이딩: 림라이트(팀색) + 밝기 단계 + 붓결 노이즈
function artStylize(mt, rim) {
  if (mt.userData.sty) return; mt.userData.sty = 1;
  const rc = rim.clone().lerp(new THREE.Color(0xbfe6ff), 0.15);
  mt.onBeforeCompile = (sh) => {
    sh.uniforms.rimCol = { value: rc };
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 rimCol;\nfloat sh21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\nvoid main() {')
      .replace('#include <dithering_fragment>', `
      {
        vec3 N = normalize(vNormal), V = normalize(vViewPosition);
        float fr = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);
        vec3 c = gl_FragColor.rgb;
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        vec3 q = c * (floor(l * 6.0 + 0.5) / 6.0 + 0.001) / (l + 0.001);
        c = mix(c, q, 0.30);
        float br = sh21(floor(gl_FragCoord.xy / 3.0));
        c *= 0.96 + 0.08 * br;
        c += rimCol * fr * 0.55;
        gl_FragColor.rgb = c;
      }
      #include <dithering_fragment>`);
  };
  mt.customProgramCacheKey = () => 'sty1';
  mt.needsUpdate = true;
}
function glbModel(key, team) {
  const src = GLB[key];
  if (!src) return null;
  const root = src.clone(true);
  const aoTex = artTex('ao_' + key, 1, 1, false);
  if (aoTex) { aoTex.wrapS = aoTex.wrapT = THREE.ClampToEdgeWrapping; aoTex.flipY = false; }
  const tc = new THREE.Color(CONFIG.TEAM_COLORS[team]);
  const cache = {};
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material, nm = m.name;
    if (nm === 'TEAM' || nm === 'CLOTH' || nm === 'CLOTH2') {
      const k = nm + team;
      if (!cache[k]) {
        const c = m.clone();
        if (nm === 'TEAM') { c.color.copy(tc); c.emissive.copy(tc); c.emissiveIntensity = 0.55; }
        else { c.color.copy(tc).multiplyScalar(nm === 'CLOTH' ? 0.17 : 0.06).add(new THREE.Color(nm === 'CLOTH' ? 0x0b1226 : 0x060a16)); }
        c.envMapIntensity = 0.12;
        cache[k] = c;
      }
      o.material = cache[k];
    }
    if (nm === 'stone' || nm === 'dstone') {
      const k = 'm_' + nm;
      if (!cache[k]) {
        const c = m.clone();
        const d = artTex('medieval_blocks_05_diff', 2, 2, true);
        if (d) { c.map = d; c.normalMap = artTex('medieval_blocks_05_nor', 2, 2, false); c.roughnessMap = artTex('medieval_blocks_05_rough', 2, 2, false); c.normalScale.set(1.2, 1.2); c.color.set(nm === 'stone' ? 0xb9bfd4 : 0x7d8399); c.roughness = 1; c.metalness = 0; }
        c.envMapIntensity = 0.5; cache[k] = c;
      }
      o.material = cache[k];
    } else if (!(nm === 'TEAM' || nm === 'CLOTH' || nm === 'CLOTH2')) {
      const k = 'm_' + nm;
      if (!cache[k]) { const c = m.clone(); c.metalness = Math.min(c.metalness, 0.28); c.roughness = Math.max(c.roughness, 0.5); c.color.multiplyScalar(/^steel/.test(nm) ? 0.55 : /^(fur|rb)/.test(nm) ? 0.8 : 1.25); if (/^dsteel/.test(nm)) { c.color.setRGB(0.2, 0.25, 0.36); c.metalness = 0.55; c.roughness = 0.38; } c.envMapIntensity = /^dsteel/.test(nm) ? 1.1 : /^steel/.test(nm) ? 0.22 : 0.45; cache[k] = c; }
      o.material = cache[k];
    }
    if (aoTex && o.geometry.attributes.uv && !/noao/.test(location.search)) {
      if (!o.geometry.attributes.uv2) o.geometry.setAttribute('uv2', o.geometry.attributes.uv);
      o.material = o.material.clone(); o.material.aoMap = aoTex; o.material.aoMapIntensity = 1.0;
    }
    if (/^(lin|bark|melee|ranged|siege|h_[a-z]+)$/.test(key)) { if (o.material === m || !o.material.userData.sty) artStylize(o.material, tc); }
    o.userData.glb = true;
  });
  if (/^h_/.test(key) && !/nooutline/.test(location.search)) {
    if (!window._olMat) {
      window._olMat = new THREE.MeshBasicMaterial({ color: 0x07090f, side: THREE.BackSide });
      window._olMat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.028;'); };
    }
    const ms = []; root.traverse((o) => { if (o.isMesh && !o.userData.ol && o.material && !(o.material.transparent)) ms.push(o); });
    for (const o of ms) { const ol = new THREE.Mesh(o.geometry, window._olMat); ol.userData.ol = true; ol.castShadow = false; ol.receiveShadow = false; o.add(ol); }
  }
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
  const gm = glbModel(def.glb || (def.name === '바르크' ? 'bark' : 'lin'), team);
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
function artNoiseCanvas(size, grain, contrast) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const im = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const v = 128 + (Math.random() - 0.5) * 255 * grain; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(0,0,0,${0.15 * contrast})`; g.lineWidth = 0.6; g.beginPath(); const x = Math.random() * size, y = Math.random() * size; g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 60); g.stroke(); }
  return c;
}
ART.noise = null;
function artGrainTex() {
  if (ART.noise) return ART.noise;
  const t = new THREE.CanvasTexture(artNoiseCanvas(256, 0.5, 1)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1.5);
  return (ART.noise = t);
}
function artStoneTexture(base) {
  const S = 512, T = 4;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const bc = document.createElement('canvas'); bc.width = bc.height = S;   // bump
  const g = c.getContext('2d'), gb = bc.getContext('2d');
  const col = new THREE.Color(base);
  const R = col.r * 255, G_ = col.g * 255, B = col.b * 255, cell = S / T;
  gb.fillStyle = '#808080'; gb.fillRect(0, 0, S, S);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const v = 0.72 + Math.random() * 0.3, tint = (Math.random() - 0.5) * 22;
    g.fillStyle = `rgb(${R * v + tint | 0},${G_ * v + tint * 0.7 | 0},${B * v + tint * 0.5 | 0})`;
    g.fillRect(x * cell, y * cell, cell, cell);
    // 타일 안 얼룩/긁힘
    for (let i = 0; i < 160; i++) {
      const dark = Math.random() < 0.55;
      g.fillStyle = `rgba(${dark ? '0,0,0' : '255,255,255'},${Math.random() * 0.07})`;
      const w = 1 + Math.random() * 10, h = 1 + Math.random() * 10;
      g.fillRect(x * cell + Math.random() * cell, y * cell + Math.random() * cell, w, h);
    }
    // 이끼
    if (Math.random() < 0.35) {
      const gr = g.createRadialGradient(x * cell + cell * Math.random(), y * cell + cell * Math.random(), 2, x * cell + cell / 2, y * cell + cell / 2, cell * 0.6);
      gr.addColorStop(0, 'rgba(60,110,70,0.22)'); gr.addColorStop(1, 'rgba(60,110,70,0)');
      g.fillStyle = gr; g.fillRect(x * cell, y * cell, cell, cell);
    }
    // 균열
    if (Math.random() < 0.5) {
      g.strokeStyle = 'rgba(0,0,0,0.55)'; gb.strokeStyle = 'rgba(0,0,0,0.9)'; g.lineWidth = 1.4; gb.lineWidth = 2.2;
      let px = x * cell + Math.random() * cell, py = y * cell + Math.random() * cell;
      g.beginPath(); gb.beginPath(); g.moveTo(px, py); gb.moveTo(px, py);
      for (let k = 0; k < 7; k++) { px += (Math.random() - 0.5) * 22; py += (Math.random() - 0.3) * 22; g.lineTo(px, py); gb.lineTo(px, py); }
      g.stroke(); gb.stroke();
    }
    // 가운데 룬 문양
    if (Math.random() < 0.12) {
      const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
      g.strokeStyle = 'rgba(120,230,255,0.55)'; g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, cell * 0.22, 0, 6.3); g.moveTo(cx - cell * 0.22, cy); g.lineTo(cx + cell * 0.22, cy); g.moveTo(cx, cy - cell * 0.22); g.lineTo(cx, cy + cell * 0.22); g.stroke();
    }
  }
  // 줄눈
  g.strokeStyle = 'rgba(0,0,0,0.65)'; g.lineWidth = 4; gb.strokeStyle = '#000'; gb.lineWidth = 6;
  for (let i = 0; i <= T; i++) { for (const ctx of [g, gb]) { ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, S); ctx.moveTo(0, i * cell); ctx.lineTo(S, i * cell); ctx.stroke(); } }
  const t = new THREE.CanvasTexture(c), tb = new THREE.CanvasTexture(bc);
  for (const x of [t, tb]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(1 / 8, 1 / 8); x.anisotropy = 8; }
  t.encoding = THREE.sRGBEncoding;
  t.userData.bump = tb;
  return t;
}

const TEXC = {};
function artTex(name, rx, ry, srgb) {
  const key = name + rx + ry;
  if (TEXC[key]) return TEXC[key];
  const data = window.SPIRE_TEX && window.SPIRE_TEX[name];
  if (!data) return null;
  const img = new Image();
  const t = new THREE.Texture(img);
  img.onload = () => { t.needsUpdate = true; };
  img.src = 'data:image/jpeg;base64,' + data;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  if (srgb) t.encoding = THREE.sRGBEncoding;
  return (TEXC[key] = t);
}
function artHdrSky(scene) {
  try {
    if (!window.SPIRE_SKY || !THREE.RGBELoader) return false;
    const bin = atob(window.SPIRE_SKY), buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    const ld = new THREE.RGBELoader(); ld.setDataType(THREE.HalfFloatType);
    const td = ld.parse(buf.buffer);
    const tex = new THREE.DataTexture(td.data, td.width, td.height, THREE.RGBAFormat, td.type, THREE.EquirectangularReflectionMapping, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, THREE.LinearFilter, THREE.LinearFilter, 1, THREE.LinearEncoding);
    tex.generateMipmaps = false; tex.flipY = true; tex.needsUpdate = true;
    ART.skyTex = tex;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 48, 24), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, color: 0x3a4262, fog: false, depthWrite: false, toneMapped: false }));
    sky.position.y = -30; sky.rotation.y = 0.6; scene.add(sky);
    return true;
  } catch (e) { console.warn('hdr sky fail', e); return false; }
}

function artSky(scene) {
  if (artHdrSky(scene)) return;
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
        ART.flames = ART.flames || []; ART.flames.push(glowSprite(scene, 0xffa64d, 2.2, x, y + 2.5, sz * (hz + 0.35), 0.8));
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
  const rockD = artTex('dark_rock_diff', 0.35, 0.35, true), rockN = artTex('dark_rock_nor', 0.35, 0.35, false);
  const rockMat = new THREE.MeshStandardMaterial({ map: rockD, normalMap: rockN, roughness: 0.95, metalness: 0, color: 0xc8cde0, emissive: 0x161c30, envMapIntensity: 0.5 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x3f6b4c, roughness: 1, metalness: 0, envMapIntensity: 0.3 });
  const island = (r, x, y, z) => {
    const g = new THREE.IcosahedronGeometry(r, 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const n = Math.sin(vx * 0.35 + vz * 0.2) * Math.cos(vz * 0.3 - vx * 0.15) * r * 0.1 + Math.sin(vx * 0.9 + vy * 0.7) * r * 0.03;
      if (vy > 0) vy *= 0.18; else vy *= 1.6 * (1 - Math.min(0.55, -vy / (r * 1.8)) * 0.4);
      const k = vy < 0 ? 1 - Math.min(0.7, -vy / (r * 2.4)) : 1;
      p.setXYZ(i, vx * k + n, vy + n * 0.6, vz * k + n);
    }
    g.computeVertexNormals();
    // uv: 월드 비례 평면 투영
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 6, p.getZ(i) / 6 + p.getY(i) / 9);
    const m = new THREE.Mesh(g, rockMat); m.position.set(x, y, z);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.78, 16), mossMat); cap.rotation.x = -Math.PI / 2; cap.position.y = r * 0.18 * 0.5 + 0.2; m.add(cap);
    m.castShadow = false; m.receiveShadow = true;
    scene.add(m); m.userData.s = Math.random() * 6; m.userData.y0 = y; ART.floaters.push(m);
    return m;
  };
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    island(7 + Math.random() * 16, (Math.random() - 0.5) * 340, -6 + Math.random() * 80, side * (60 + Math.random() * 120));
  }
  for (let i = 0; i < 26; i++) island(0.8 + Math.random() * 2.6, (Math.random() - 0.5) * 300, -10 + Math.random() * 90, (Math.random() < 0.5 ? -1 : 1) * (36 + Math.random() * 90));
  // 구름바다
  for (let i = 0; i < 26; i++) {
    const sp = glowSprite(scene, 0x9aa6d8, 70 + Math.random() * 90, (Math.random() - 0.5) * 360, -22 + Math.random() * 10, (Math.random() - 0.5) * 300, 0.1 + Math.random() * 0.08);
    sp.material.blending = THREE.NormalBlending; sp.scale.y *= 0.45;
  }
  // 떠다니는 마나 입자
  const pts = [];
  for (let i = 0; i < 260; i++) pts.push((Math.random() - 0.5) * 220, Math.random() * 40, (Math.random() - 0.5) * 40);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  ART.motes = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xbfe9ff, size: 0.35, transparent: true, opacity: 0.7, depthWrite: false }));
  scene.add(ART.motes);
}

function artWorldTick(t) {
  if (ART.flames) ART.flames.forEach((f, i) => { const k = 2.0 + Math.sin(t * 9 + i * 1.7) * 0.35 + Math.sin(t * 17 + i) * 0.15; f.scale.set(k, k, 1); f.material.opacity = 0.65 + Math.sin(t * 11 + i) * 0.15; });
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
let _inFx = false;
const _addFx0 = addFx;
addFx = function (kind, x, y, z, size, color, dur) {
  _addFx0(kind, x, y, z, size, color, dur);
  artSparks(x, y + 0.3, z, color, Math.min(40, 8 + size * 5), 3 + size);
  if (kind === 'ring' && size >= 1.6 && !_inFx) {   // 큰 충격파: 이중 링 + 섬광 + 흙먼지
    _inFx = true;
    try {
      _addFx0('ring', x, y + 0.05, z, size * 1.35, 0xffffff, dur * 1.5);
      _addFx0('sphere', x, y + 0.7, z, size * 0.45, 0xfff1c8, 0.22);
      artSparks(x, y + 0.2, z, 0x9a8f7a, Math.min(30, 10 + size * 4), 2 + size * 0.6);
      artSparks(x, y + 0.5, z, 0xffe9a8, Math.min(24, 6 + size * 3), 4 + size);
    } finally { _inFx = false; }
  }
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
  scene.traverse((o) => {   // 환경광에 하얗게 뜨는 구조물(기둥·벽·난간) 톤 다운
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial && o.material.envMapIntensity === 1) { o.material.envMapIntensity = 0.28; }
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
  if (/noaim/.test(location.search)) { if (AIM.g) { AIM.g.visible = false; AIM.mark.visible = false; AIM.tracer.visible = false; } return; }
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

// ================= 전투 이펙트 2차 =================
function fxMesh(geo, color, op, add) {
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }));
}
const _fxCyl = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
addBeam = function (a, b, color, dur, width) {
  netEmit({ e: 'bm', a: [r2(a.x), r2(a.y), r2(a.z), r2(b.x), r2(b.y), r2(b.z), color, dur, width || 0] });
  const dir = b.clone().sub(a), len = Math.max(0.01, dir.length());
  dir.normalize();
  const w = width && width > 0.15 ? width : 0.08;
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const mk = (rad, col, op, add) => {
    const m = fxMesh(_fxCyl.clone(), col, op, add);
    m.scale.set(rad, len, rad); m.position.copy(mid); m.quaternion.copy(q);
    G.scene.add(m); G.fx.push({ m, t0: G.time, dur, size: 0, kind: 'beam2' });
  };
  mk(w * 0.35, 0xffffff, 0.95, true);          // 밝은 심
  mk(w * 1.4, color, 0.55, true);               // 색 광휘
  mk(w * 3.2, color, 0.18, true);               // 번짐
  // 총구 섬광 + 착탄 불꽃
  const fl = fxMesh(new THREE.SphereGeometry(1, 10, 8), color, 0.9, true);
  fl.position.copy(a); fl.scale.setScalar(Math.max(0.18, w * 3)); G.scene.add(fl); G.fx.push({ m: fl, t0: G.time, dur: Math.min(0.12, dur), size: 0, kind: 'beam2' });
  const hit = fxMesh(new THREE.SphereGeometry(1, 10, 8), 0xffffff, 0.9, true);
  hit.position.copy(b); hit.scale.setScalar(Math.max(0.2, w * 2.4)); G.scene.add(hit); G.fx.push({ m: hit, t0: G.time, dur: Math.min(0.18, dur + 0.05), size: 0, kind: 'beam2' });
  artSparks(b.x, b.y, b.z, color, 5, 3);
};
