// 길찾기(자동 이동)와 영웅 봇 AI.

// 목표 (tx,tz) 층 tf 까지 가는 이동 방향. 층이 다르면 가까운 도약 패드(올라갈 때)나 구멍(내려갈 때)을 거친다.
function navWish(u, tx, tz, tf) {
  const f = u.floor; tf = f;
  let gx = tx, gz = tz;
  if (false) {
    const list = f < tf ? PADS.filter((p) => p.floor === f) : HOLES.filter((h) => h.floor === f);
    let best = null, bd = 1e9;
    for (const p of list) {
      const d = Math.hypot(p.x - u.x, p.z - u.z) + Math.hypot(p.x - tx, p.z - tz) * 0.6;
      if (d < bd) { bd = d; best = p; }
    }
    if (best) { gx = best.x; gz = best.z; }
  }
  const dx = gx - u.x, dz = gz - u.z, d = Math.hypot(dx, dz);
  const arrive = f === tf ? 1.3 : 0.2;
  if (d < arrive && f === tf) return { wx: 0, wz: 0, done: true };
  if (d < 0.05) return { wx: 0, wz: 0, done: false };
  return { wx: dx / d, wz: dz / d, done: false };
}

function losClear(u, e) {
  const o = eyeOf(u);
  const t = V3(e.x, e.y + e.height * 0.6, e.z);
  const d = t.clone().sub(o);
  const len = d.length();
  if (len < 0.5) return true;
  d.divideScalar(len);
  return worldRay(o, d, len) >= len - 0.3;
}

function botAim(u, e, feet) {
  const o = eyeOf(u);
  const t = feet ? V3(e.x, e.y + 0.1, e.z) : V3(e.x + (Math.random() - 0.5) * 0.7, e.y + e.height * 0.6 + (Math.random() - 0.5) * 0.5, e.z + (Math.random() - 0.5) * 0.7);
  const d = t.sub(o).normalize();
  return { o, d };
}

function botThink(u) {
  const b = u.brain;
  const def = HEROES[u.heroId];
  const ranged = def.basic.id === 'hitscan';
  const sgn = u.team === 0 ? 1 : -1; // 전진 방향(x)
  b.wx = 0; b.wz = 0; b.fire = null; b.faceE = null;

  if (u.hp < u.maxhp * 0.3) b.retreat = true;
  else if (u.hp > u.maxhp * 0.75) b.retreat = false;

  const foes = G.units.filter((e) => !e.dead && e.team !== u.team && Math.abs(e.y - u.y) < 5 && hdist(u, e) < 34 &&
    !(e.type === 'hero' && inSmoke(e, u.team) && hdist(u, e) > 6) && (e.type !== 'structure' || structureOpen(e)));
  const heroes = foes.filter((e) => e.type === 'hero');
  const others = foes.filter((e) => e.type !== 'hero');
  const near = (arr) => arr.sort((p, q) => hdist(u, p) - hdist(u, q))[0];

  // 다른 층이면 자기 라인 층으로 이동
  

  let tgt = null;
  if (!b.retreat) {
    tgt = near(heroes.filter((e) => losClear(u, e)));
    if (!tgt) tgt = near(others.filter((e) => hdist(u, e) < (ranged ? 24 : 7)));
  }

  if (b.retreat) {
    // 자기 진영 쪽으로 후퇴. 사격 가능하면 쏘면서
    { const bx = BASE_POS[u.team].x - u.x, bz = BASE_POS[u.team].z - u.z, bl = Math.hypot(bx, bz) || 1; b.wx = bx / bl; b.wz = bz / bl; }
    const h = near(heroes);
    if (h && ranged && losClear(u, h)) { b.fire = botAim(u, h); b.faceE = h; }
    if (h && !ranged) { b.faceE = null; }
    if (h && hdist(u, h) < 14 && HEROES[u.heroId].skills.E.id === 'smoke' && u.cd.E <= G.time) {
      castSkill(u, 'E', { o: eyeOf(u), d: V3(0, -1, 0) });
    }
    return;
  }

  if (tgt) {
    const d = hdist(u, tgt);
    const dx = tgt.x - u.x, dz = tgt.z - u.z, l = Math.hypot(dx, dz) || 1;
    b.faceE = tgt;
    const isH = tgt.type === 'hero';
    if (ranged) {
      const want = isH ? 17 : 18;
      let k = 0;
      if (d < want - 4) k = -1; else if (d > want + 4) k = 1;
      b.wx = (dx / l) * k; b.wz = (dz / l) * k;
      if (isH) { // 좌우 회피
        b.strafeT -= 0.12;
        if (b.strafeT <= 0) { b.strafe = Math.random() < 0.5 ? -1 : 1; b.strafeT = 0.7 + Math.random(); }
        b.wx += (-dz / l) * 0.6 * b.strafe; b.wz += (dx / l) * 0.6 * b.strafe;
      }
      b.fire = botAim(u, tgt);
      if (isH) {
        if (d < 16 && u.cd.Q <= G.time) castSkill(u, 'Q', botAim(u, tgt, true));
        if (u.level >= 6 && u.cd.F <= G.time && tgt.hp < tgt.maxhp * 0.7 && d < 60 && losClear(u, tgt)) castSkill(u, 'F', botAim(u, tgt));
      }
    } else {
      const reach = isH ? 3.0 : tgt.radius + 2.4;
      if (d > reach) { b.wx = dx / l; b.wz = dz / l; }
      b.fire = botAim(u, tgt);
      if (isH || others.length > 2) {
        if (d < 4.4 && u.cd.E <= G.time) castSkill(u, 'E', botAim(u, tgt));
        if (isH && d > 5 && d < 12 && u.cd.Shift <= G.time) castSkill(u, 'Shift', botAim(u, tgt));
        if (isH && u.cd.Q <= G.time && d < 12 && u.hp < u.maxhp * 0.7) castSkill(u, 'Q', botAim(u, tgt));
        if (u.level >= 6 && u.cd.F <= G.time && (heroes.filter((h) => hdist(u, h) < 6).length >= 1 || others.filter((o) => hdist(u, o) < 5).length >= 4)) castSkill(u, 'F', botAim(u, tgt));
      }
    }
    return;
  }

  // 적이 없으면 아군 병력 선두를 따라 전진 (선두 약간 뒤)
  const lane = u.laneFloor, LL = LANE_LEN[lane];
  let front = -1;
  for (const m of G.units) {
    if (m.type !== 'minion' || m.dead || m.team !== u.team || m.floor !== lane) continue;
    const pj = laneProject(lane, m.x, m.z); const so = u.team === 0 ? pj.s : LL - pj.s;
    if (so > front) front = so;
  }
  const goalS = front < 0 ? 24 : Math.max(10, front - (ranged ? 6 : 2));
  const gp = lanePoint(lane, u.team, goalS);
  const gx = gp.x - u.x, gz = gp.z - u.z, gl = Math.hypot(gx, gz);
  if (gl > 2) { b.wx = gx / gl; b.wz = gz / gl; }
}

// 맵 끝/옆으로 떨어지지 않게 이동 방향을 보정
function edgeGuard(u, b) {
  if (Math.abs(u.x) > 93 && Math.sign(u.x) * b.wx > 0) b.wx = 0;
  if (Math.abs(u.z) > MAP_HALF_Z - 1.5) b.wz = -Math.sign(u.z) * 0.8;
}

function botTick(u, dt) {
  const b = u.brain;
  b.t -= dt;
  if (b.t <= 0) { b.t = 0.12 + Math.random() * 0.05; botThink(u); edgeGuard(u, b); }
  const wx = b.wx || 0, wz = b.wz || 0;
  if (b.faceE) u.yaw = Math.atan2(-(b.faceE.x - u.x), -(b.faceE.z - u.z));
  else if (wx || wz) u.yaw = Math.atan2(-wx, -wz);
  if (b.fire) { const f = b.fire; b.fire = null; tryBasic(u, f); }
  heroTick(u, dt, wx, wz, 1);
}
