// 유닛: 영웅/병력/구조물 생성, 물리, 전투, 효과.

const G = {
  scene: null, camera: null,
  units: [], structures: [], traps: [], smokes: [], fx: [], floaters: [], feed: [],
  time: 0, player: null, over: false, started: false,
  kills: [0, 0], nextId: 1, waveNo: 0, nextWave: CONFIG.FIRST_WAVE, spawnQueue: [],
  towersLeft: [0, 0], byId: {}, vis: [],
};

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const r2 = (v) => Math.round(v * 100) / 100;
const hdist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- 메쉬 ----------
const GEO = {
  body: new THREE.CylinderGeometry(0.38, 0.46, 1.1, 10),
  head: new THREE.SphereGeometry(0.3, 10, 8),
  mBody: new THREE.CylinderGeometry(0.3, 0.42, 0.95, 8),
  mHead: new THREE.SphereGeometry(0.26, 8, 6),
  ring: new THREE.RingGeometry(0.75, 0.95, 24),
  box: new THREE.BoxGeometry(1, 1, 1),
};
const MAT = {};
function mat(c) { return MAT[c] || (MAT[c] = new THREE.MeshLambertMaterial({ color: c })); }
function basic(c) { const k = 'b' + c; return MAT[k] || (MAT[k] = new THREE.MeshBasicMaterial({ color: c })); }

function heroMesh(def, team) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(GEO.body, mat(def.color));
  body.position.y = 0.75;
  const head = new THREE.Mesh(GEO.head, mat(0xf0d8c0));
  head.position.y = 1.62;
  const gun = new THREE.Mesh(GEO.box, mat(team === 0 ? 0x1d4ed8 : 0xb91c1c));
  gun.scale.set(0.16, 0.2, 0.9);
  gun.position.set(0.38, 1.05, -0.45);
  const ring = new THREE.Mesh(GEO.ring, basic(CONFIG.TEAM_COLORS[team]));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  ring.scale.setScalar(def.stats.radius * 1.6);
  g.add(body, head, gun, ring);
  g.userData = { body, head, gun };
  return g;
}

function minionMesh(type, team) {
  const g = new THREE.Group();
  const col = CONFIG.TEAM_COLORS[team];
  const s = type === 'super' ? 2.0 : type === 'siege' ? 1.6 : type === 'ranged' ? 0.9 : 1.0;
  const b = new THREE.Mesh(GEO.mBody, mat(type === 'siege' ? 0x888888 : col));
  b.position.y = 0.5 * s; b.scale.setScalar(s);
  const h = new THREE.Mesh(GEO.mHead, mat(type === 'ranged' ? 0xffe08a : 0xe8d4b8));
  h.position.y = 1.2 * s; h.scale.setScalar(s);
  const stripe = new THREE.Mesh(GEO.ring, basic(col));
  stripe.rotation.x = -Math.PI / 2; stripe.position.y = 0.04; stripe.scale.setScalar(0.6 * s);
  g.add(b, h, stripe);
  return g;
}

// ---------- 유닛 생성 ----------
function heroStats(u) {
  const d = HEROES[u.heroId].stats, L = (u.level - 1) * (0.7025 + 0.0175 * (u.level - 1)); // 롤 능력치 성장 공식
  const ratio = u.maxhp ? u.hp / u.maxhp : 1;
  u.maxhp = d.hp + d.hpL * L;
  u.ad = d.ad + d.adL * L;
  u.armor = d.armor + d.armorL * L;
  u.as = d.as * (1 + 0.025 * L);
  u.baseSpeed = d.speed;
  u.hp = u.maxhp * ratio;
}

function xpNeed(level) { return 100 + 50 * level; } // 롤보다 빠른 템포(웹 한 판 20분 기준)

function spawnHero(heroId, team, floor, isPlayer, name) {
  const def = HEROES[heroId];
  const u = {
    id: G.nextId++, type: 'hero', heroId, team, name, isPlayer: !!isPlayer, bot: !isPlayer,
    x: 0, y: 0, z: 0, vy: 0, kx: 0, kz: 0, yaw: team === 0 ? -Math.PI / 2 : Math.PI / 2, pitch: 0,
    radius: def.stats.radius, height: def.stats.height, level: 1, xp: 0, hp: 1, maxhp: 0,
    dead: false, grounded: false, fallY: 0, lastHit: -99, stun: 0, root: 0, slowUntil: 0, slowMul: 1,
    rank: { Q: 1, E: 1, Shift: 1, F: 0 }, cd: { Q: 0, E: 0, Shift: 0, F: 0 },
    nextAtk: 0, ammo: def.resource.max || 0, reloadEnd: 0, scoped: false, padCd: 0,
    kills: 0, deaths: 0, respawnAt: 0, laneFloor: floor, revealUntil: 0, grapple: null, dashUntil: 0,
    nav: null, brain: { t: 0, retreat: false, strafe: 1, strafeT: 0 }, floor,
  };
  heroStats(u);
  u.hp = u.maxhp;
  u.mesh = heroMesh(def, team);
  G.scene.add(u.mesh);
  placeAtBase(u, floor);
  G.units.push(u);
  return u;
}

function placeAtBase(u, floor) {
  const sx = u.team === 0 ? -1 : 1;
  u.x = BASE_POS[u.team].x + (Math.random() - 0.5) * 8; u.z = BASE_POS[u.team].z + (Math.random() - 0.5) * 8;
  u.y = 0; u.vy = 0; u.kx = u.kz = 0; u.floor = laneOfPos(u.x, u.z);
  u.grounded = true; u.fallY = u.y;
}

function spawnMinion(type, team, floor) {
  const d = MINIONS[type];
  const sx = team === 0 ? -1 : 1;
  const upg = Math.floor(G.time / 90);
  const u = {
    id: G.nextId++, type: 'minion', mtype: type, team, name: '', x: lanePoint(floor, team, 6).x + (Math.random() - 0.5) * 2.2, z: lanePoint(floor, team, 6).z + (Math.random() - 0.5) * 2.2,
    y: CONFIG.FLOOR_Y[floor], vy: 0, kx: 0, kz: 0, yaw: team === 0 ? -Math.PI / 2 : Math.PI / 2,
    radius: d.radius, height: d.height, hp: Math.round(d.hp * (1 + 0.035 * upg)), maxhp: Math.round(d.hp * (1 + 0.035 * upg)), ad: d.dmg * (1 + 0.05 * upg), armor: d.armor + (type === 'melee' ? Math.min(20, upg * 0.5) : 0), as: d.as,
    baseSpeed: d.speed, range: d.range, laneZ: 0, dead: false, grounded: true, fallY: 0, lastHit: -99,
    stun: 0, root: 0, slowUntil: 0, slowMul: 1, dashUntil: 0, nextAtk: 0, floor, target: null, scanT: Math.random() * 0.3, revealUntil: 0,
  };
  u.mesh = minionMesh(type, team);
  G.scene.add(u.mesh);
  G.units.push(u);
  return u;
}

function addStructure(kind, team, floor, x, name) {
  const d = STRUCTURES[kind];
  const sx = team === 0 ? -1 : 1;
  const s = {
    id: G.nextId++, type: 'structure', kind, team, floor, name, x: lanePoint(floor, team, (93 - x) / 186 * LANE_LEN[floor]).x, z: lanePoint(floor, team, (93 - x) / 186 * LANE_LEN[floor]).z, y: CONFIG.FLOOR_Y[floor],
    radius: d.radius, height: d.height, hp: d.hp, maxhp: d.hp, armor: d.armor, ad: d.dmg || 0, as: d.as || 0,
    range: d.range || 0, dead: false, seen: true, nextAtk: 0, prereq: null, prereqAny: null, lastHit: -99, revealUntil: 0,
    vy: 0, kx: 0, kz: 0, stun: 0, root: 0, slowUntil: 0, slowMul: 1, dashUntil: 0, grounded: true, target: null, scanT: 0,
  };
  const g = structureMesh(kind, team, d, s);
  g.position.set(s.x, s.y, s.z);
  G.scene.add(g);
  s.mesh = g;
  s.ob = { x: s.x, z: s.z, r: d.radius, y0: s.y, y1: s.y + d.height, team };
  W.obstacles.push(s.ob);
  G.structures.push(s);
  G.units.push(s);
  G.byId[s.id] = s;
  return s;
}

function buildStructures() {
  for (const team of [0, 1]) {
    const cores = addStructure('core', team, 1, 93, '핵');
    const inhibs = [];
    for (let f = 0; f < 3; f++) {
      const t1 = addStructure('tower', team, f, 34, CONFIG.FLOOR_NAMES[f] + ' 외곽 타워');
      const t2 = addStructure('tower', team, f, 58, CONFIG.FLOOR_NAMES[f] + ' 내부 타워');
      const ih = addStructure('inhib', team, f, 76, CONFIG.FLOOR_NAMES[f] + ' 억제기');
      t2.prereq = t1; ih.prereq = t2;
      inhibs.push(ih);
    }
    cores.prereqAny = inhibs;
    G.towersLeft[team] = 6;
  }
}

function structureOpen(s) {
  if (s.type !== 'structure') return true;
  if (s.prereq && !s.prereq.dead) return false;
  if (s.prereqAny && !s.prereqAny.some((i) => i.dead)) return false;
  return true;
}

// ---------- 물리 ----------
function pushOutOfObstacles(u) {
  for (const ob of W.obstacles) {
    if (ob.team !== undefined && ob.team === u.team) continue; // 아군 구조물은 통과
    if (u.y + u.height <= ob.y0 || u.y >= ob.y1) continue;
    const dx = u.x - ob.x, dz = u.z - ob.z;
    const d = Math.hypot(dx, dz), min = ob.r + u.radius;
    if (d < min) {
      const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
      u.x = ob.x + nx * min;
      u.z = ob.z + nz * min;
    }
  }
}

function groundMove(u, dt, wx, wz, speed) {
  const incap = u.stun > G.time;
  const rooted = u.root > G.time || incap;
  const slow = u.slowUntil > G.time ? u.slowMul : 1;
  let vx = 0, vz = 0;
  if (!rooted) { vx = wx * speed * slow; vz = wz * speed * slow; }
  // 밀려남/돌진 속도
  vx += u.kx; vz += u.kz;
  if (u.dashUntil <= G.time) {
    const dec = Math.max(0, 1 - 7 * dt);
    u.kx *= dec; u.kz *= dec;
    if (Math.abs(u.kx) < 0.05) u.kx = 0;
    if (Math.abs(u.kz) < 0.05) u.kz = 0;
  }
  u.x += vx * dt; u.z += vz * dt;
  u.x = Math.max(-CONFIG.X_HALF + 0.5, Math.min(CONFIG.X_HALF - 0.5, u.x));
  u.z = Math.max(-MAP_HALF_Z + 0.5, Math.min(MAP_HALF_Z - 0.5, u.z));
  pushOutOfObstacles(u);
  stepVertical(u, dt);
  if (u.type !== 'minion') u.floor = laneOfPos(u.x, u.z);
}

function stepVertical(u, dt) {
  if (u.grapple) { // 갈고리 중에는 중력 없음
    u.y += u.vy * dt;
    u.grounded = false;
    return;
  }
  u.vy = Math.max(-45, u.vy - CONFIG.GRAVITY * dt);
  const ny = u.y + u.vy * dt;
  if (u.vy <= 0) {
    const g = groundAt(u.x, u.z, u.y);
    if (ny <= g) {
      const h = u.fallY - g;
      u.y = g; u.vy = 0;
      if (!u.grounded && h > 4 && u.type === 'hero') onHeroLand(u, h);
      u.grounded = true; u.fallY = u.y;
    } else {
      if (u.grounded) u.fallY = u.y;
      u.y = ny; u.grounded = false;
      if (u.y > u.fallY) u.fallY = u.y;
    }
  } else {
    const c = ceilingAt(u.x, u.z, u.y, u.height, ny);
    if (c !== null) { u.y = c; u.vy = 0; } else { u.y = ny; }
    u.grounded = false;
    if (u.y > u.fallY) u.fallY = u.y;
  }
  if (u.y < -25) { // 추락사
    if (u.type === 'hero') killUnit(u, null); else { u.hp = 0; killUnit(u, null); }
  }
}

// ---------- 전투 ----------
function enemiesOf(team) { return G.units.filter((e) => e.team !== team && !e.dead); }

function inRange3(a, b, r) {
  return hdist(a, b) <= r + b.radius && Math.abs((a.y) - (b.y)) < 7;
}

function dealDamage(src, tgt, amount, opts) {
  opts = opts || {};
  if (tgt.dead || G.over) return 0;
  if (tgt.type === 'structure' && !structureOpen(tgt)) return 0;
  if (src && src.type === 'minion' && src.team !== 2 && (tgt.type === 'hero' || tgt.type === 'structure')) amount *= 0.6; // 미니언은 챔피언/구조물에 60% 피해
  const dmg = opts.pure ? amount : (amount * 100) / (100 + tgt.armor);
  tgt.hp -= dmg;
  tgt.lastHit = G.time;
  if (src && src.type === 'hero' && tgt.type === 'hero') { src.aggroT = G.time; src.aggroTeam = tgt.team; }
  tgt.revealUntil = G.time + 1.2;
  if (src) src.revealUntil = G.time + 1.0;
  if (tgt.type !== 'structure' || dmg > 5) {
    addFloater(tgt, Math.round(dmg), src && src.isPlayer ? '#ffd23f' : tgt.isPlayer ? '#ff5a5a' : '#ffffff');
    netEmit({ e: 'dm', x: r2(tgt.x), y: r2(tgt.y + tgt.height + 0.4), z: r2(tgt.z), n: Math.round(dmg), s: src ? src.id : 0, t: tgt.id });
  }
  if (tgt.hp <= 0) killUnit(tgt, src);
  return dmg;
}

function giveXP(team, x, z, amount, only) {
  for (const h of G.units) {
    if (h.type !== 'hero' || h.dead || h.team !== team) continue;
    if (only ? h !== only : Math.hypot(h.x - x, h.z - z) > CONFIG.XP_RANGE * 1.4) continue;
    addXP(h, amount);
  }
}

function addXP(h, amt) {
  if (h.level >= CONFIG.MAX_LEVEL) return;
  h.xp += amt;
  while (h.level < CONFIG.MAX_LEVEL && h.xp >= xpNeed(h.level)) {
    h.xp -= xpNeed(h.level);
    h.level++;
    heroStats(h);
    // 스킬 강화: 가장 낮은 계급의 Q/E/Shift 올리기, 궁극기는 6/11/15
    if (h.level === 6) h.rank.F = 1; else if (h.level === 11) h.rank.F = 2; else if (h.level === 15) h.rank.F = 3;
    else if (h.isPlayer && !h.bot && !G.autoplay) { h.sp = (h.sp || 0) + 1; if (G.player === h) notice('스킬 포인트! 스킬 위의 + 를 클릭하세요'); }
    else {
      const ks = ['Q', 'E', 'Shift'].filter((k) => h.rank[k] < 3).sort((a, b) => h.rank[a] - h.rank[b]);
      if (ks.length) h.rank[ks[0]]++;
    }
    h.hp = Math.min(h.maxhp, h.hp + h.maxhp * 0.12);
    if (h.isPlayer) pushFeed('레벨 ' + h.level + '!', '#ffd23f');
  }
}

function killUnit(u, killer) {
  if (u.dead) return;
  u.dead = true;
  u.hp = 0;
  if (u.type === 'hero') {
    u.deaths++;
    u.respawnAt = G.time + 6 + u.level * 2.2 + G.time / 60 * 0.5; // 롤: 레벨·게임 시간에 따라 부활 대기 증가
    u.mesh.visible = false;
    u.grapple = null;
    if (killer && killer.type === 'hero') {
      killer.kills++; G.kills[killer.team]++;
      giveXP(killer.team, u.x, u.z, CONFIG.HERO_XP + u.level * 10);
      pushFeed(killer.name + ' → ' + u.name, killer.team === 0 ? '#7db4ff' : '#ff8a8a');
    } else {
      G.kills[1 - u.team]++;
      pushFeed(u.name + ' 처치됨', '#cccccc');
    }
  } else if (u.type === 'minion') {
    G.scene.remove(u.mesh);
    if (u.team === 2) {
      if (killer && killer.team !== 2) {
        const big = u.mtype === 'dragon' || u.mtype === 'colossus';
        giveXP(killer.team, u.x, u.z, u.mtype === 'colossus' ? 600 : big ? 400 : (u.mtype === 'bluebuff' || u.mtype === 'redbuff') ? 220 : u.mtype === 'golem' ? 160 : 70, big ? null : (killer.type === 'hero' ? killer : null));
        if (big) {
          for (const h of G.units) if (h.type === 'hero' && !h.dead && h.team === killer.team) h.hp = Math.min(h.maxhp, h.hp + h.maxhp * 0.3);
          for (const h of G.units) if (h.type === 'hero' && !h.dead && h.team === killer.team) h.gold = (h.gold || 0) + (u.mtype === 'colossus' ? 300 : 100);
          pushFeed(CONFIG.TEAM_NAMES[killer.team] + (u.mtype === 'colossus' ? ' 고대 거신 처치 (전원 골드 +300)' : ' 장로 드레이크 처치 (전원 골드 +100)'), killer.team === 0 ? '#7db4ff' : '#ff8a8a');
        }
      }
      if (killer && killer.type === 'hero' && (u.mtype === 'bluebuff' || u.mtype === 'redbuff')) {
        killer.gold = (killer.gold || 0) + 120; killer.hp = killer.maxhp;
        if (u.mtype === 'bluebuff' && killer.cd) for (const k in killer.cd) killer.cd[k] = 0;
        pushFeed(CONFIG.TEAM_NAMES[killer.team] + ' ' + (u.mtype === 'bluebuff' ? '블루 정령' : '레드 정령') + ' 처치 (체력 회복 · ' + (u.mtype === 'bluebuff' ? '스킬 초기화 · ' : '') + '골드 +120)', killer.team === 0 ? '#7db4ff' : '#ff8a8a');
      }
      addFx('ring', u.x, u.y + 0.5, u.z, u.radius * 3, 0xd9a441, 0.5);
    } else if (killer) giveXP(killer.team, u.x, u.z, (u.mtype === 'siege' ? 93 : u.mtype === 'ranged' ? 30 : 60), killer.type === 'hero' ? killer : null);
    else giveXP(1 - u.team, u.x, u.z, 10);
    addFx('ring', u.x, u.y + 0.5, u.z, 1.2, 0xffffff, 0.3);
  } else if (u.type === 'structure') {
    u.mesh.visible = false;
    const i = W.obstacles.indexOf(u.ob);
    if (i >= 0) W.obstacles.splice(i, 1);
    addFx('ring', u.x, u.y + 1, u.z, u.radius * 4, 0xffa500, 0.8);
    addFx('ring', u.x, u.y + 3, u.z, u.radius * 3, 0xffffff, 0.6);
    if (u.kind === 'tower') G.towersLeft[u.team]--;
    pushFeed(CONFIG.TEAM_NAMES[u.team] + ' ' + u.name + ' 파괴', u.team === 0 ? '#ff8a8a' : '#7db4ff');
    if (killer) giveXP(killer.team, u.x, u.z, 80);
    if (u.kind === 'core') endGame(1 - u.team);
    if (u.kind === 'inhib') u.reviveAt = G.time + 300; // 롤: 억제기는 5분 뒤 재생성
  }
}

function endGame(winner) {
  if (G.over) return;
  netEmit({ e: 'end', w: winner });
  G.over = true;
  G.winner = winner;
  document.exitPointerLock && document.exitPointerLock();
  const el = document.getElementById('end');
  el.style.display = 'flex';
  const win = G.player && G.player.team === winner;
  document.getElementById('endTitle').textContent = win ? '승리' : '패배';
  document.getElementById('endSub').textContent = (win ? '적의 핵을 파괴했습니다. ' : '우리 핵이 파괴되었습니다. ') +
    '킬 ' + G.player.kills + ' · 데스 ' + G.player.deaths + ' · ' + fmtTime(G.time);
}

function fmtTime(t) {
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return m + ':' + (s < 10 ? '0' : '') + s;
}

function pushFeed(text, color) { netEmit({ e: 'fd', x: text, c: color }); G.feed.push({ text, color, t: G.time }); if (G.feed.length > 6) G.feed.shift(); }

function addFloater(u, n, color) {
  G.floaters.push({ x: u.x + (Math.random() - 0.5) * 0.6, y: u.y + u.height + 0.4, z: u.z, text: String(n), color, t: G.time });
  if (G.floaters.length > 40) G.floaters.shift();
}

function onHeroLand(u, h) {
  const d = HEROES[u.heroId];
  if (d.passive.id !== 'weight') return;
  const dmg = Math.min(260, d.passive.perMeter * h * (1 + 0.02 * u.level));
  for (const e of enemiesOf(u.team)) {
    if (e.type === 'structure') continue;
    if (hdist(u, e) <= d.passive.radius + e.radius && Math.abs(u.y - e.y) < 3) dealDamage(u, e, dmg);
  }
  addFx('ring', u.x, u.y + 0.2, u.z, d.passive.radius, 0xf5a524, 0.45);
}

function respawn(u) {
  u.dead = false;
  u.hp = u.maxhp;
  u.stun = u.root = 0;
  u.mesh.visible = true;
  u.ammo = HEROES[u.heroId].resource.max || 0;
  placeAtBase(u, 1);
  u.nav = null;
  u.brain.retreat = false;
}

// ---------- 효과 ----------
function addFx(kind, x, y, z, size, color, dur) {
  netEmit({ e: 'fx', a: [kind, r2(x), r2(y), r2(z), r2(size), color, dur] });
  let m;
  if (kind === 'ring') {
    m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
  } else {
    m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }));
  }
  m.position.set(x, y, z);
  m.scale.setScalar(0.1);
  G.scene.add(m);
  G.fx.push({ m, t0: G.time, dur, size, kind });
}

function addBeam(a, b, color, dur, width) {
  netEmit({ e: 'bm', a: [r2(a.x), r2(a.y), r2(a.z), r2(b.x), r2(b.y), r2(b.z), color, dur, width || 0] });
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 }));
  G.scene.add(line);
  G.fx.push({ m: line, t0: G.time, dur, size: 0, kind: 'beam', geo });
  if (width && width > 1) {
    const dir = b.clone().sub(a), len = dir.length();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(width, width, len, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }));
    cyl.position.copy(a).add(b).multiplyScalar(0.5);
    cyl.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize());
    G.scene.add(cyl);
    G.fx.push({ m: cyl, t0: G.time, dur, size: 0, kind: 'beam2' });
  }
}

function updateFx() {
  for (let i = G.fx.length - 1; i >= 0; i--) {
    const f = G.fx[i];
    const k = (G.time - f.t0) / f.dur;
    if (k >= 1) {
      G.scene.remove(f.m);
      if (f.m.geometry) f.m.geometry.dispose();
      if (f.m.material) f.m.material.dispose();
      G.fx.splice(i, 1);
      continue;
    }
    if (f.kind === 'ring' || f.kind === 'sphere') {
      f.m.scale.setScalar(Math.max(0.1, f.size * Math.min(1, k * 1.6)));
      f.m.material.opacity = 0.85 * (1 - k);
    } else {
      f.m.material.opacity = 1 - k;
    }
  }
}

// ---------- 병력/구조물 AI ----------
function nearestEnemy(u, range, pred) {
  let best = null, bd = 1e9;
  for (const e of G.units) {
    if (e.dead || e.team === u.team) continue;
    if (e.type === 'structure' && !structureOpen(e)) continue;
    if (Math.abs(e.y - u.y) > 6) continue;
    if (pred && !pred(e)) continue;
    const d = hdist(u, e) - e.radius;
    if (d < range && d < bd) { bd = d; best = e; }
  }
  return best;
}

function inSmoke(e, team) {
  for (const s of G.smokes) {
    if (s.team !== team && Math.hypot(e.x - s.x, e.z - s.z) < s.r && Math.abs(e.y - s.y) < 4) return true;
  }
  return false;
}

function minionAI(u, dt) {
  if (u.stun > G.time) { groundMove(u, dt, 0, 0, 0); return; }
  u.scanT -= dt;
  if (u.scanT <= 0 || !u.target || u.target.dead) {
    u.scanT = 0.3;
    // 병력 > 영웅 > 구조물 순으로 선호, 가까울수록 우선
    u.target = nearestEnemy(u, 9, (e) => !(e.type === 'hero' && inSmoke(e, u.team)));
    if (u.target && u.target.type === 'hero') {
      const m = nearestEnemy(u, 9, (e) => e.type === 'minion');
      if (m) u.target = m;
    }
  }
  const tgt = u.target;
  let wx = 0, wz = 0;
  const dirx = u.team === 0 ? 1 : -1;
  if (tgt && !tgt.dead) {
    const d = hdist(u, tgt) - tgt.radius;
    const dx = tgt.x - u.x, dz = tgt.z - u.z, l = Math.hypot(dx, dz) || 1;
    u.yaw = Math.atan2(-dx, -dz);
    if (d > u.range - 0.4) { wx = dx / l; wz = dz / l; }
    else if (G.time >= u.nextAtk) {
      u.nextAtk = G.time + 1 / u.as;
      const mul = tgt.type === 'structure' && u.mtype === 'siege' ? MINIONS.siege.structMul : 1;
      if (u.range > 3) {
        addBeam(V3(u.x, u.y + 1, u.z), V3(tgt.x, tgt.y + Math.min(tgt.height * 0.6, 1.2), tgt.z), u.team === 0 ? 0x7db4ff : 0xff8a8a, 0.12);
      }
      dealDamage(u, tgt, u.ad * mul);
    }
  } else {
    const pj = laneProject(u.floor, u.x, u.z), L = LANE_LEN[u.floor];
    const sOwn = u.team === 0 ? pj.s : L - pj.s;
    const pp = lanePoint(u.floor, u.team, Math.min(L, sOwn + 10));
    const ddx = pp.x - u.x, ddz = pp.z - u.z, dl = Math.hypot(ddx, ddz) || 1;
    wx = ddx / dl; wz = ddz / dl;
    u.yaw = Math.atan2(-ddx, -ddz);
  }
  groundMove(u, dt, wx, wz, u.baseSpeed);
}

function towerAI(s, dt) {
  if (s.kind !== 'tower') return;
  if (G.time < s.nextAtk) return;
  const open = true;
  // 롤 포탑 우선순위: (아군 챔피언을 때린 적 챔피언) > 대포 > 근접 > 마법 > 챔피언. 한 번 정한 대상은 유지
  let tgt = s.tgt && !s.tgt.dead && s.tgt.seen !== false && hdist(s, s.tgt) <= s.range ? s.tgt : null;
  if (tgt && tgt.type === 'hero' && G.time - (s.tgtT || 0) > 1) tgt = null;
  if (!tgt) {
    tgt = nearestEnemy(s, s.range, (e) => e.type === 'hero' && G.time - (e.aggroT || -9) < 2 && e.aggroTeam === s.team && !(inSmoke(e, s.team) && hdist(s, e) > 6));
    for (const mt of ['siege', 'melee', 'ranged']) { if (tgt) break; tgt = nearestEnemy(s, s.range, (e) => e.type === 'minion' && e.mtype === mt); }
    if (!tgt) tgt = nearestEnemy(s, s.range, (e) => e.type === 'hero' && !(inSmoke(e, s.team) && hdist(s, e) > 6));
    s.tgt = tgt; s.tgtT = G.time;
  }
  if (!tgt) return;
  s.nextAtk = G.time + 1 / s.as;
  const col = s.team === 0 ? 0x7db4ff : 0xff6a6a;
  addBeam(V3(s.x, s.y + s.height, s.z), V3(tgt.x, tgt.y + tgt.height * 0.6, tgt.z), col, 0.18, 0.06);
  // 같은 대상을 연속으로 때리면 +50%씩(최대 +150%), 5초 지나면 초기화
  if (s.rampT !== tgt.id || G.time - (s.rampLast || 0) > 5) { s.rampN = 0; s.rampT = tgt.id; }
  s.rampLast = G.time;
  const mul = 1 + 0.5 * Math.min(3, s.rampN++);
  dealDamage(s, tgt, s.ad * (tgt.type === 'minion' && tgt.mtype === 'siege' ? 0.7 : 1) * mul);
}

// ---------- 정글 몬스터 ----------
function campList() {
  const L = [];
  // 블루 진영 정글(왼쪽/아래쪽)을 점대칭으로 레드 진영에도 배치
  const blue = [['bluebuff', 1, -56, 16, '블루 정령'], ['golem', 1, -62, -10, '돌 골렘'], ['wolf', 3, -48, 40, '늑대 무리'], ['redbuff', 1, -38, 58, '레드 정령'], ['wolf', 3, -16, 56, '늑대 무리'], ['golem', 1, -6, 63, '돌 골렘']];
  for (const [k, n, x, z, name] of blue) for (const sg of [1, -1]) L.push({ kind: k, n, x: x * sg, z: z * sg, floor: 1, respawn: 75, name });
  L.push({ kind: 'colossus', n: 1, x: -38, z: -38, floor: 0, respawn: 240, name: '고대 거신', boss: 2, first: /bossfast/.test(location.search) ? 8 : 420 });
  L.push({ kind: 'dragon', n: 1, x: 38, z: 38, floor: 2, respawn: 150, name: '장로 드레이크', boss: 1 });
  return L;
}
function spawnMonster(kind, x, z, floor, camp) {
  const d = MINIONS[kind];
  const u = {
    id: G.nextId++, type: 'minion', mtype: kind, team: 2, name: '', x, z, y: CONFIG.FLOOR_Y[floor], vy: 0, kx: 0, kz: 0, yaw: Math.random() * 6.28,
    radius: d.radius, height: d.height, hp: d.hp, maxhp: d.hp, ad: d.dmg, armor: d.armor, as: d.as, baseSpeed: d.speed, range: d.range,
    dead: false, grounded: true, fallY: 0, lastHit: -99, stun: 0, root: 0, slowUntil: 0, slowMul: 1, dashUntil: 0, nextAtk: 0, floor,
    target: null, scanT: 0, revealUntil: 0, home: { x, z }, camp,
  };
  u.mesh = minionMesh(kind, 2);
  G.scene.add(u.mesh);
  G.units.push(u);
  return u;
}
function updateCamps(dt) {
  if (NET.role === 'guest' || G.mode === 'aram') return;
  if (!G.camps) G.camps = campList().map((c) => Object.assign(c, { alive: [], at: c.first || 8 }));
  for (const c of G.camps) {
    c.alive = c.alive.filter((m) => !m.dead);
    if (c.alive.length === 0 && c.cleared == null && c.spawned) { c.cleared = G.time; c.at = G.time + c.respawn; }
    if (c.alive.length === 0 && G.time >= c.at) {
      for (let i = 0; i < c.n; i++) {
        const a = (i / c.n) * 6.28;
        c.alive.push(spawnMonster(c.kind, c.x + (c.n > 1 ? Math.cos(a) * 2.2 : 0), c.z + (c.n > 1 ? Math.sin(a) * 2.2 : 0), c.floor, c));
      }
      c.spawned = true; c.cleared = null;
      if (c.boss) pushFeed(c.name + ' 등장', c.boss === 2 ? '#d08aff' : '#ffcf5a');
    }
  }
}
function monsterAI(u, dt) {
  if (u.stun > G.time) { groundMove(u, dt, 0, 0, 0); return; }
  u.scanT -= dt;
  const away = Math.hypot(u.x - u.home.x, u.z - u.home.z);
  if (u.scanT <= 0 || !u.target || u.target.dead) {
    u.scanT = 0.3;
    const provoked = G.time - u.lastHit < 5;
    u.target = nearestEnemy(u, provoked ? 14 : 5.5, (e) => e.type === 'hero' || e.type === 'minion');
    if (u.camp && u.camp.boss === 1 && !u.target) u.target = null;
  }
  let wx = 0, wz = 0;
  const tgt = u.target;
  if (tgt && !tgt.dead && away < 20) {
    const d = hdist(u, tgt) - tgt.radius;
    const dx = tgt.x - u.x, dz = tgt.z - u.z, l = Math.hypot(dx, dz) || 1;
    u.yaw = Math.atan2(-dx, -dz);
    if (d > u.range - 0.4) { wx = dx / l; wz = dz / l; }
    else if (G.time >= u.nextAtk) {
      u.nextAtk = G.time + 1 / u.as;
      dealDamage(u, tgt, u.ad);
      addFx('ring', tgt.x, tgt.y + 0.3, tgt.z, 1.6, 0xffb060, 0.2);
    }
  } else {
    u.target = null;
    if (away > 0.8) {
      const dx = u.home.x - u.x, dz = u.home.z - u.z, l = Math.hypot(dx, dz) || 1;
      wx = dx / l; wz = dz / l; u.yaw = Math.atan2(-dx, -dz);
      u.hp = Math.min(u.maxhp, u.hp + u.maxhp * 0.12 * dt);
    }
  }
  groundMove(u, dt, wx, wz, u.baseSpeed);
}

// ---------- 웨이브 ----------
function queueWave() {
  G.waveNo++;
  const w = G.waveNo, min = G.time / 60;
  // 롤: 대포 미니언은 3번째 웨이브, 이후 14분까지 3웨이브마다, 25분까지 2웨이브마다, 이후 매 웨이브
  const siege = min < 14 ? w % 3 === 0 : min < 25 ? w % 2 === 0 : true;
  for (const team of [0, 1]) {
    for (const f of (G.mode === 'aram' ? [1] : [0, 1, 2])) {
      const seq = ['melee', 'melee', 'melee', 'ranged', 'ranged', 'ranged'];
      if (siege) { seq.push('siege'); if (min >= 14) seq.shift(); }
      // 적 억제기가 파괴된 라인은 슈퍼 미니언 합류 (롤)
      const inh = G.units.filter((x) => x.type === 'structure' && x.kind === 'inhib' && x.team !== team && x.floor === f && x.dead).length;
      if (inh) seq.unshift('super');
      seq.forEach((tp, i) => G.spawnQueue.push({ at: G.time + i * 0.8, type: tp, team, floor: f }));
    }
  }
}

function updateWaves(dt) {
  for (const u of G.units) if (u.type === 'structure' && u.kind === 'inhib' && u.dead && u.reviveAt && G.time >= u.reviveAt) {
    u.dead = false; u.hp = u.maxhp; u.reviveAt = 0; if (u.mesh) u.mesh.visible = true;
    if (u.ob && W.obstacles.indexOf(u.ob) < 0) W.obstacles.push(u.ob);
    pushFeed(CONFIG.TEAM_NAMES[u.team] + ' ' + u.name + ' 재생성', '#d0b060');
  }
  if (G.time >= G.nextWave) { queueWave(); G.nextWave += G.time >= 1800 ? 20 : G.time >= 840 ? 25 : CONFIG.WAVE_INTERVAL; }
  for (let i = G.spawnQueue.length - 1; i >= 0; i--) {
    const q = G.spawnQueue[i];
    if (G.time >= q.at) { spawnMinion(q.type, q.team, q.floor); G.spawnQueue.splice(i, 1); }
  }
}

// ---------- 시야 ----------
// 두 팀 모두 계산한다 (온라인에서 참가자에게는 자기 팀이 보는 것만 보낸다).
function seenBy(e, team, allies) {
  if (e.team === team) return !e.dead;
  if (e.dead) return false;
  if (e.revealUntil > G.time) return true;
  // 수풀: 안에 있는 유닛은 같은 수풀 근처에 적 시야가 없으면 보이지 않는다 (롤)
  if (window.BRUSH && e.type !== 'structure' && e.team !== 2) {
    let inB = false;
    for (const b of window.BRUSH) if (Math.abs(b[0] - e.x) < 2.4 && Math.abs(b[1] - e.z) < 2.4) { inB = true; break; }
    if (inB) { let near = false; for (const a of allies[team]) if (hdist(a, e) < 7) { near = true; break; } if (!near) return false; }
  }
  const smoked = inSmoke(e, team);
  for (const a of allies[team]) {
    if (Math.abs(a.y - e.y) > 6) continue;
    const r = a.type === 'hero' ? 26 : a.type === 'structure' ? 22 : 15;
    const d = hdist(a, e);
    if (d < r && (!smoked || d < 6)) return true;
  }
  return false;
}

function updateVision() {
  const allies = [[], [], []];
  for (const u of G.units) if (!u.dead) allies[u.team].push(u);
  const mt = G.player.team;
  for (const e of G.units) {
    if (e.type === 'structure') { e.seen = true; e.seenT = [true, true]; e.mesh.visible = !e.dead; continue; }
    e.seenT = [seenBy(e, 0, allies), seenBy(e, 1, allies)];
    e.seen = e.seenT[mt];
    if (e.mesh) {
      if (e.team === mt) e.mesh.visible = !e.dead && !(e.isPlayer && G.fp);
      else e.mesh.visible = e.seen && !(e.dead);
    }
  }
}

// ---------- 참가자(클라이언트)용 대리 유닛 ----------
function proxyHero(id, heroId, team, name) {
  const def = HEROES[heroId];
  const u = {
    id, type: 'hero', heroId, team, name, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, radius: def.stats.radius, height: def.stats.height,
    level: 1, xp: 0, hp: 1, maxhp: 1, dead: false, floor: 1, seen: true, kills: 0, deaths: 0,
    rank: { Q: 1, E: 1, Shift: 1, F: 0 }, cd: { Q: 0, E: 0, Shift: 0, F: 0 }, ammo: 0, reloadEnd: 0, respawnAt: 0, lastHit: -99,
    nav: null, tx: 0, ty: 0, tz: 0, tyaw: 0, proxy: true, isPlayer: false, scoped: false, fresh: true, stun: 0, root: 0,
  };
  u.mesh = heroMesh(def, team);
  G.scene.add(u.mesh);
  G.units.push(u); G.byId[id] = u;
  return u;
}

function proxyMinion(id, mtype, team) {
  const d = MINIONS[mtype];
  const u = {
    id, type: 'minion', mtype, team, name: '', x: 0, y: 0, z: 0, yaw: 0, radius: d.radius, height: d.height, hp: d.hp, maxhp: d.hp,
    dead: false, floor: 1, seen: true, tx: 0, ty: 0, tz: 0, tyaw: 0, proxy: true, fresh: true,
  };
  u.mesh = minionMesh(mtype, team);
  G.scene.add(u.mesh);
  G.units.push(u); G.byId[id] = u;
  return u;
}
