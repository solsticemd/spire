// 세계: 3층 탑 맵 생성, 바닥/구멍 판정, 장애물, 광선 판정.

const W = {
  scene: null,
  solid: [],       // 광선이 막히는 메쉬 (바닥, 기둥)
  obstacles: [],   // 원기둥 장애물 {x,z,r,y0,y1,life?,mesh?}
  raycaster: null,
};

function inHole(f, x, z) {
  for (const h of HOLES) {
    if (h.floor === f && Math.abs(x - h.x) < h.w / 2 && Math.abs(z - h.z) < h.d / 2) return true;
  }
  return false;
}

function onFloor(f, x, z) {
  return Math.abs(x) <= CONFIG.X_HALF && Math.abs(z) <= MAP_HALF_Z;
}

// (x,z)에서 y 이하로 서 있을 수 있는 가장 높은 바닥 높이. 없으면 -1000.
function groundAt(x, z, y) {
  for (let f = 2; f >= 0; f--) {
    if (CONFIG.FLOOR_Y[f] <= y + 0.6 && onFloor(f, x, z)) return CONFIG.FLOOR_Y[f];
  }
  return -1000;
}

// 위로 올라가다 바닥 슬래브 밑면에 부딪히면 그 높이를 돌려준다.
function ceilingAt(x, z, y, h, ny) {
  return null;
  for (let f = 0; f < 3; f++) {
    const bottom = CONFIG.FLOOR_Y[f] - 1.2;
    if (y + h <= bottom + 0.01 && ny + h > bottom && onFloor(f, x, z)) return bottom - h;
  }
  return null;
}

function floorOfY(y, z) {
  if (z !== undefined) return laneOfZ(z);
  let best = 0, bd = 1e9;
  for (let f = 0; f < 3; f++) {
    const d = Math.abs(y - CONFIG.FLOOR_Y[f]);
    if (d < bd) { bd = d; best = f; }
  }
  return best;
}

function makeGridTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(0,0,0,0.28)';
  g.lineWidth = 4;
  g.strokeRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(0,0,0,0.06)';
  g.fillRect(0, 0, 64, 64);
  g.fillRect(64, 64, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 4, 1 / 4);
  return t;
}

function addColumn(scene, f, x, z, r, h) {
  const y0 = CONFIG.FLOOR_Y[f];
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r * 1.08, h, 12),
    new THREE.MeshStandardMaterial({ color: 0x5a6078, roughness: 0.8 })
  );
  z += LANE_Z[f];
  m.position.set(x, y0 + h / 2, z);
  scene.add(m);
  W.solid.push(m);
  W.obstacles.push({ x, z, r: r + 0.05, y0, y1: y0 + h });
}

function buildWorld(scene) {
  W.scene = scene;
  W.raycaster = new THREE.Raycaster();
  scene.background = new THREE.Color(0x0a0f1e);
  scene.fog = new THREE.Fog(0x1b2144, 90, 330);

  scene.add(new THREE.HemisphereLight(0xdbe4ff, 0x20253a, 0.6));
  const sun = new THREE.DirectionalLight(0xffe2b8, 0.8);
  sun.position.set(30, 80, 20);
  scene.add(sun);

  const tex = makeGridTexture();
  const hx = CONFIG.X_HALF;

  for (let f = 0; f < 1; f++) {
    const hz = MAP_HALF_Z;
    const shape = new THREE.Shape();
    shape.moveTo(-hx, -hz); shape.lineTo(hx, -hz); shape.lineTo(hx, hz); shape.lineTo(-hx, hz); shape.lineTo(-hx, -hz);
    for (const h of HOLES) {
      if (h.floor !== f) continue;
      const p = new THREE.Path();
      const x0 = h.x - h.w / 2, x1 = h.x + h.w / 2, y0 = -(h.z - h.d / 2), y1 = -(h.z + h.d / 2);
      p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); p.lineTo(x0, y0);
      shape.holes.push(p);
    }
    const thick = 3;
    const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const phD = artTex('monastery_stone_floor_diff', 1 / 9, 1 / 9, true);
    let mat;
    if (phD) {
      mat = new THREE.MeshStandardMaterial({ map: phD, normalMap: artTex('monastery_stone_floor_nor', 1 / 9, 1 / 9, false), roughnessMap: artTex('monastery_stone_floor_rough', 1 / 9, 1 / 9, false), roughness: 1, metalness: 0, envMapIntensity: 0.45 });
      mat.normalScale.set(1.3, 1.3); mat.envMapIntensity = 0.22;
      mat.color = new THREE.Color(0xffffff).lerp(new THREE.Color(CONFIG.FLOOR_COLORS[f]), 0.5);
    } else {
      const stx = artStoneTexture(CONFIG.FLOOR_COLORS[f]);
      mat = new THREE.MeshStandardMaterial({ map: stx, bumpMap: stx.userData.bump, bumpScale: 2.2, roughness: 0.78, metalness: 0.05, envMapIntensity: 0.5 });
    }
    mat.onBeforeCompile = (sh) => {   // 층 아랫면은 어둡게 (하늘빛에 뜨지 않도록)
      sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `
        { vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          gl_FragColor.rgb *= mix(0.16, 1.0, smoothstep(-0.25, 0.25, wN.y)); }
        #include <dithering_fragment>`);
    };
    mat.customProgramCacheKey = () => 'floorU';
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = CONFIG.FLOOR_Y[f] - thick;
    scene.add(mesh);
    W.solid.push(mesh);

    // 구멍 테두리 표시
    for (const h of HOLES) {
      if (h.floor !== f) continue;
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(h.w + 0.5, 0.15, h.d + 0.5),
        new THREE.MeshBasicMaterial({ color: 0xffb020 })
      );
      rim.position.set(h.x, CONFIG.FLOOR_Y[f] + 0.02, h.z);
      scene.add(rim);
      const dark = new THREE.Mesh(
        new THREE.BoxGeometry(h.w, 0.2, h.d),
        new THREE.MeshBasicMaterial({ color: 0x05060c })
      );
      dark.position.set(h.x, CONFIG.FLOOR_Y[f] + 0.06, h.z);
      // 구멍 위는 비어 있어야 하므로 어두운 표식은 한 층 아래 바닥에 깐다
      dark.position.y = CONFIG.FLOOR_Y[f] - 14 + 0.08;
      if (f >= 1) scene.add(dark);
    }
  }

  // 도약 패드
  for (const p of PADS) {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.3, 0.2, 20),
      new THREE.MeshBasicMaterial({ color: 0x35e0ff })
    );
    m.position.set(p.x, CONFIG.FLOOR_Y[p.floor] + 0.12, p.z);
    scene.add(m);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 12, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x35e0ff, transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.set(p.x, CONFIG.FLOOR_Y[p.floor] + 6, p.z);
    scene.add(beam);
  }

  // 1층(기반층) 바깥벽
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x2a2f45, roughness: 0.9 });
  const wall = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    scene.add(m);
    W.solid.push(m);
  };
  wall(2 * hx + 4, 5, 1, 0, 2.5, -MAP_HALF_Z - 0.5);
  wall(2 * hx + 4, 5, 1, 0, 2.5, MAP_HALF_Z + 0.5);
  wall(1, 5, 2 * MAP_HALF_Z, -hx - 0.5, 2.5, 0);
  wall(1, 5, 2 * MAP_HALF_Z, hx + 0.5, 2.5, 0);
  // 라인 표시 (바닥 띠)
  for (let f = 0; f < 3; f++) {
    const band = new THREE.Mesh(new THREE.PlaneGeometry(2 * hx, 2 * 11), new THREE.MeshBasicMaterial({ color: CONFIG.FLOOR_COLORS[f], transparent: true, opacity: 0.12, depthWrite: false }));
    band.rotation.x = -Math.PI / 2; band.position.set(0, 0.04, LANE_Z[f]); scene.add(band);
  }

  // 기둥 (엄폐물)
  for (const sx of [-1, 1]) {
    addColumn(scene, 0, sx * 12, 7.5, 1.2, 7);
    addColumn(scene, 0, sx * 12, -7.5, 1.2, 7);
    addColumn(scene, 0, sx * 50, 7.5, 1.2, 7);
    addColumn(scene, 0, sx * 50, -7.5, 1.2, 7);
    addColumn(scene, 1, sx * 10, 6, 1.0, 6);
    addColumn(scene, 1, sx * 10, -6, 1.0, 6);
    addColumn(scene, 1, sx * 52, 6.5, 1.0, 6);
    addColumn(scene, 1, sx * 52, -6.5, 1.0, 6);
  }
  addColumn(scene, 0, 0, 8, 1.4, 7);
  addColumn(scene, 0, 0, -8, 1.4, 7);

  // 멀리 보이는 탑 중심 기둥 (층 구분 랜드마크)
  for (let f = 0; f < 3; f++) {
    const ring = new THREE.Mesh(
      new THREE.BoxGeometry(2 * hx, 0.6, 0.6),
      new THREE.MeshBasicMaterial({ color: CONFIG.FLOOR_COLORS[f] })
    );
    ring.position.set(0, CONFIG.FLOOR_Y[f] + 8.5, -FLOOR_HALF_Z[f] - 0.3);
    if (false) scene.add(ring);
  }

  artDecorate(scene);
  // 별
  const pts = [];
  for (let i = 0; i < 400; i++) {
    pts.push((Math.random() - 0.5) * 600, 20 + Math.random() * 200, (Math.random() - 0.5) * 600);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, fog: false })));
}

// 광선(월드 지오메트리 + 방벽)에 처음 막히는 거리
const _wo = new THREE.Vector3(), _wd = new THREE.Vector3();
function worldRay(o, d, max) {
  _wo.copy(o); _wd.copy(d);
  W.raycaster.set(_wo, _wd);
  W.raycaster.near = 0;
  W.raycaster.far = max;
  const hits = W.raycaster.intersectObjects(W.solid, false);
  let best = hits.length ? hits[0].distance : max;
  for (const ob of W.obstacles) {
    if (!ob.dyn) continue;
    // 방벽: 수평 원과 광선의 교차
    const ox = o.x - ob.x, oz = o.z - ob.z;
    const a = d.x * d.x + d.z * d.z;
    if (a < 1e-6) continue;
    const b = 2 * (ox * d.x + oz * d.z);
    const c = ox * ox + oz * oz - ob.r * ob.r;
    const disc = b * b - 4 * a * c;
    if (disc < 0) continue;
    const t = (-b - Math.sqrt(disc)) / (2 * a);
    if (t > 0 && t < best) {
      const y = o.y + d.y * t;
      if (y >= ob.y0 && y <= ob.y1) best = t;
    }
  }
  return best;
}
