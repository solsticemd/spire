// 영웅 기본 공격과 스킬. 플레이어와 봇이 같은 함수를 쓴다.
// aim = { o: 눈 위치(Vector3), d: 조준 방향(정규화 Vector3) }

function eyeOf(u) { return V3(u.x, u.y + u.height * 0.92, u.z); }

function aimYaw(a) { return Math.atan2(-a.d.x, -a.d.z); }

function sphereHit(o, d, c, r) {
  const ox = c.x - o.x, oy = c.y - o.y, oz = c.z - o.z;
  const t = ox * d.x + oy * d.y + oz * d.z;
  if (t < 0) return -1;
  const px = o.x + d.x * t - c.x, py = o.y + d.y * t - c.y, pz = o.z + d.z * t - c.z;
  const dd = px * px + py * py + pz * pz;
  if (dd > r * r) return -1;
  return t - Math.sqrt(r * r - dd);
}

function unitSphere(e) {
  const r = e.type === 'structure' ? Math.max(e.radius * 1.3, 1.6) : Math.max(e.radius * 1.15, e.height * 0.42, 0.55);
  return { c: V3(e.x, e.y + e.height * 0.5, e.z), r };
}

// 광선이 처음 맞히는 적 (월드에 가려지면 무시)
function firstEnemyOnRay(o, d, max, team, includeHidden) {
  const wd = worldRay(o, d, max);
  let best = null, bt = wd;
  for (const e of G.units) {
    if (e.dead || e.team === team) continue;
    if (e.type === 'structure' && !structureOpen(e)) { /* 열리지 않은 구조물은 총알만 막는다 */ }
    if (!includeHidden && e.seen === false) continue;
    const s = unitSphere(e);
    const t = sphereHit(o, d, s.c, s.r);
    if (t >= 0 && t < bt) { bt = t; best = e; }
  }
  return { unit: best, t: bt, world: wd };
}

function groundPoint(a, range) {
  const wd = worldRay(a.o, a.d, range);
  const p = a.o.clone().addScaledVector(a.d, Math.min(wd, range));
  const g = groundAt(p.x, p.z, p.y + 0.5);
  if (g > -500) p.y = Math.max(g, 0);
  return p;
}

function skillVal(u, key, field) {
  const sk = HEROES[u.heroId].skills[key];
  const r = u.rank[key] || 1;
  return sk[field] * (1 + 0.3 * (r - 1));
}

function skillCd(u, key) {
  const sk = HEROES[u.heroId].skills[key];
  return sk.cd * (1 - 0.07 * ((u.rank[key] || 1) - 1));
}

function canAct(u) { return !u.dead && u.stun <= G.time && !G.over; }

// ---------- 기본 공격 ----------
function tryBasic(u, a) {
  if (!canAct(u) || G.time < u.nextAtk) return false;
  const def = HEROES[u.heroId];
  if (def.basic.id === 'hitscan') {
    if (u.reloadEnd > G.time) return false;
    if (u.ammo <= 0) { u.reloadEnd = G.time + def.resource.reload; return false; }
    u.ammo--;
    u.nextAtk = G.time + 1 / u.as;
    const hit = firstEnemyOnRay(a.o, a.d, def.basic.range + (u.scoped ? 20 : 0), u.team, true);
    const end = a.o.clone().addScaledVector(a.d, hit.t);
    const muzzle = a.o.clone().addScaledVector(a.d, 0.8).add(V3(0, -0.15, 0));
    addBeam(muzzle, end, u.team === 0 ? 0x9bd4ff : 0xffb0a0, 0.07);
    if (hit.unit) {
      let dmg = u.ad * (u.scoped ? 1 + def.rmb.dmgBonus : 1);
      if (u.y > hit.unit.y + 1.5) dmg *= 1 + def.passive.bonus;
      dealDamage(u, hit.unit, dmg);
    }
    if (u.ammo <= 0) u.reloadEnd = G.time + def.resource.reload;
    return true;
  }
  // 근접
  u.nextAtk = G.time + 1 / u.as;
  const yaw = aimYaw(a);
  u.yaw = yaw;
  swingCone(u, yaw, def.basic.range, def.basic.arc, u.ad, 0, 2);
  addFx('ring', u.x - Math.sin(yaw) * 1.5, u.y + 1, u.z - Math.cos(yaw) * 1.5, 1.4, 0xffffff, 0.15);
  return true;
}

function swingCone(u, yaw, range, arcDeg, dmg, stun, maxTargets) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const cand = [];
  for (const e of G.units) {
    if (e.dead || e.team === u.team) continue;
    if (e.type === 'structure' && !structureOpen(e)) continue;
    const dx = e.x - u.x, dz = e.z - u.z, d = Math.hypot(dx, dz);
    if (d - e.radius > range || Math.abs(e.y - u.y) > 4) continue;
    const cos = (dx * fx + dz * fz) / (d || 1);
    if (Math.acos(Math.max(-1, Math.min(1, cos))) > (arcDeg * Math.PI) / 360 + 0.3 && d > e.radius + 0.5) continue;
    cand.push({ e, d });
  }
  cand.sort((p, q) => p.d - q.d);
  let n = 0;
  for (const c of cand) {
    if (n++ >= maxTargets) break;
    dealDamage(u, c.e, dmg);
    if (stun) c.e.stun = Math.max(c.e.stun, G.time + stun);
  }
  return cand.length;
}

// ---------- 스킬 ----------
function castSkill(u, key, a) {
  if (!canAct(u)) return false;
  if (u.cd[key] > G.time) return false;
  if (key === 'F' && u.level < CONFIG.ULT_LEVEL) return false;
  const rank = u.rank[key];
  if (!rank) return false;
  const sk = HEROES[u.heroId].skills[key];
  let ok = false;
  switch (sk.id) {
    case 'netTrap': ok = castNet(u, sk, a); break;
    case 'smoke': ok = castSmoke(u, sk, a); break;
    case 'grapple': ok = castGrapple(u, sk, a); break;
    case 'pierce': ok = castPierce(u, sk, a); break;
    case 'wall': ok = castWall(u, sk, a); break;
    case 'cone': ok = castCone(u, key, sk, a); break;
    case 'dash': ok = castDash(u, key, sk, a); break;
    case 'floorBreak': ok = castBreak(u, key, sk, a); break;
  }
  if (ok) u.cd[key] = G.time + skillCd(u, key);
  return ok;
}

function makeTrapVis(x, y, z) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.08, 16), new THREE.MeshBasicMaterial({ color: 0x57ffb0, transparent: true, opacity: 0.55 }));
  mesh.position.set(x, y + 0.06, z);
  G.scene.add(mesh);
  return mesh;
}

function castNet(u, sk, a) {
  const p = groundPoint(a, sk.range);
  const mesh = makeTrapVis(p.x, p.y, p.z);
  G.traps.push({ x: p.x, y: p.y, z: p.z, team: u.team, armed: G.time + 0.5, until: G.time + sk.life, dmg: skillVal(u, 'Q', 'dmg') + u.ad * 0.3, root: sk.root, owner: u, mesh });
  netEmit({ e: 'tr', x: r2(p.x), y: r2(p.y), z: r2(p.z), tm: u.team, l: sk.life });
  return true;
}

function makeSmokeVis(x, y, z, r) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: 0xcfd6e4, transparent: true, opacity: 0.35, depthWrite: false }));
  mesh.position.set(x, y + r * 0.5, z);
  G.scene.add(mesh);
  return mesh;
}

function castSmoke(u, sk, a) {
  const p = groundPoint(a, sk.range);
  const life = sk.life + 0.5 * (u.rank.E - 1);
  const mesh = makeSmokeVis(p.x, p.y, p.z, sk.radius);
  G.smokes.push({ x: p.x, y: p.y, z: p.z, r: sk.radius, team: u.team, until: G.time + life, mesh });
  netEmit({ e: 'sm', x: r2(p.x), y: r2(p.y), z: r2(p.z), r: sk.radius, l: life });
  return true;
}

function castGrapple(u, sk, a) {
  const hit = worldRay(a.o, a.d, sk.range);
  if (hit >= sk.range - 0.01) return false;
  const p = a.o.clone().addScaledVector(a.d, hit);
  // 난간/벽 윗면 쪽으로 약간 끌어올림
  u.grapple = { tx: p.x - a.d.x * 0.8, ty: p.y + 1.1, tz: p.z - a.d.z * 0.8, until: G.time + 1.3 };
  addBeam(eyeOf(u), p, 0xe8e8e8, 0.35);
  return true;
}

function castPierce(u, sk, a) {
  const len = sk.length;
  const dmg = skillVal(u, 'F', 'dmg') + u.ad * sk.adRatio;
  const end = a.o.clone().addScaledVector(a.d, len);
  addBeam(a.o.clone().addScaledVector(a.d, 0.8), end, 0xfff27a, 0.4, 0.22);
  for (const e of G.units) {
    if (e.dead || e.team === u.team) continue;
    const s = unitSphere(e);
    if (sphereHit(a.o, a.d, s.c, s.r * 1.1) >= 0 && sphereHit(a.o, a.d, s.c, s.r * 1.1) < len) dealDamage(u, e, dmg);
  }
  return true;
}

function makeWallVis(cx, cz, base, yaw, w, h) {
  const group = new THREE.Group();
  const slab = new THREE.Mesh(GEO.box, new THREE.MeshLambertMaterial({ color: 0xc2c8d8, transparent: true, opacity: 0.85 }));
  slab.scale.set(w, h, 0.6);
  slab.position.y = h / 2;
  group.add(slab);
  group.position.set(cx, base, cz);
  group.rotation.y = yaw;
  G.scene.add(group);
  return group;
}

function castWall(u, sk, a) {
  const yaw = aimYaw(a);
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), px = Math.cos(yaw), pz = -Math.sin(yaw);
  const cx = u.x + fx * 3.5, cz = u.z + fz * 3.5;
  const w = sk.width + 1.2 * (u.rank.Q - 1);
  const until = G.time + sk.life;
  const y0 = groundAt(cx, cz, u.y + 0.5);
  const base = y0 > -500 ? y0 : u.y;
  const group = makeWallVis(cx, cz, base, yaw, w, sk.height);
  const n = Math.ceil(w / 1.6);
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * (w / n);
    W.obstacles.push({ x: cx + px * o, z: cz + pz * o, r: w / n / 2 + 0.35, y0: base, y1: base + sk.height, dyn: true, until, group });
  }
  netEmit({ e: 'wl', x: r2(cx), z: r2(cz), b: r2(base), yw: r2(yaw), w: r2(w), h: sk.height, l: sk.life });
  return true;
}

function castCone(u, key, sk, a) {
  const yaw = aimYaw(a);
  u.yaw = yaw;
  const dmg = skillVal(u, key, 'dmg') + u.ad * sk.adRatio;
  swingCone(u, yaw, sk.range, sk.arc, dmg, sk.stun, 99);
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  addFx('ring', u.x + fx * 2.2, u.y + 0.5, u.z + fz * 2.2, sk.range * 0.55, 0xffc04d, 0.3);
  addFx('sphere', u.x + fx * 2.6, u.y + 1.1, u.z + fz * 2.6, sk.range * 0.3, 0xfff1b0, 0.18);
  addFx('ring', u.x + fx * 2.6, u.y + 1.0, u.z + fz * 2.6, sk.range * 0.8, 0xffffff, 0.22);
  return true;
}

function castDash(u, key, sk, a) {
  const yaw = aimYaw(a);
  u.yaw = yaw;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const dur = 0.26;
  u.kx = fx * sk.dist / dur; u.kz = fz * sk.dist / dur;
  u.dashUntil = G.time + dur;
  u.dashHit = new Set();
  u.dashSk = { dmg: skillVal(u, key, 'dmg') + u.ad * sk.adRatio, knock: sk.knock };
  return true;
}

function updateDash(u) {
  if (u.dashUntil <= G.time) { if (u.dashSk) { u.kx = u.kz = 0; u.dashSk = null; } return; }
  if (!u.dashSk) return;
  for (const e of G.units) {
    if (e.dead || e.team === u.team || e.type === 'structure' || u.dashHit.has(e.id)) continue;
    if (hdist(u, e) < u.radius + e.radius + 0.7 && Math.abs(e.y - u.y) < 3) {
      u.dashHit.add(e.id);
      dealDamage(u, e, u.dashSk.dmg);
      const l = Math.hypot(u.kx, u.kz) || 1;
      e.kx = (u.kx / l) * u.dashSk.knock * 2.4; e.kz = (u.kz / l) * u.dashSk.knock * 2.4;
    }
  }
}

function castBreak(u, key, sk, a) {
  const dmg = skillVal(u, key, 'dmg') + u.ad * sk.adRatio;
  const r = sk.radius;
  addFx('ring', u.x, u.y + 0.3, u.z, r, 0xff8a1f, 0.6);
  addFx('sphere', u.x, u.y + 0.5, u.z, r * 0.6, 0xff8a1f, 0.4);
  const drop = (e) => {
    if (e.floor > 0 && e.type !== 'structure') {
      e.y = CONFIG.FLOOR_Y[e.floor - 1] + 0.3; e.vy = -2; e.grounded = false; e.fallY = e.y + 3;
    }
  };
  for (const e of G.units) {
    if (e.dead || e.team === u.team || e.type === 'structure') continue;
    if (hdist(u, e) <= r + e.radius && Math.abs(e.y - u.y) < 4) {
      dealDamage(u, e, dmg);
      e.stun = Math.max(e.stun, G.time + sk.stun);
      drop(e);
    }
  }
  drop(u);
  return true;
}

// ---------- 매 프레임 갱신 ----------
function updateHeroCommon(u, dt) {
  if (u.dead) {
    if (G.time >= u.respawnAt) respawn(u);
    return;
  }
  // 재장전
  if (u.reloadEnd && u.reloadEnd <= G.time && u.ammo < (HEROES[u.heroId].resource.max || 0)) {
    u.ammo = HEROES[u.heroId].resource.max;
    u.reloadEnd = 0;
  }
  // 재생
  const quiet = G.time - u.lastHit > 5;
  const atBase = Math.abs(u.x) > 82 && Math.sign(u.x) === (u.team === 0 ? -1 : 1);
  u.hp = Math.min(u.maxhp, u.hp + u.maxhp * (atBase ? 0.12 : quiet ? 0.02 : 0.004) * dt);
  updateDash(u);
  // 패드 발사
  if (u.grounded && G.time > u.padCd) {
    for (const p of PADS) {
      if (p.floor === u.floor && Math.hypot(u.x - p.x, u.z - p.z) < 1.25) {
        u.vy = 33; u.grounded = false; u.padCd = G.time + 1.2; u.fallY = u.y;
        addFx('ring', p.x, u.y + 0.2, p.z, 2.4, 0x35e0ff, 0.4);
        break;
      }
    }
  }
  // 갈고리
  if (u.grapple) {
    const g = u.grapple;
    const dx = g.tx - u.x, dy = g.ty - (u.y + 0.9), dz = g.tz - u.z;
    const d = Math.hypot(dx, dy, dz);
    if (d < 1.8 || G.time > g.until) {
      u.grapple = null;
      u.vy = d < 1.8 ? 8 : 0;
      u.kx *= 0.4; u.kz *= 0.4;
    } else {
      const sp = 40;
      u.kx = (dx / d) * sp; u.kz = (dz / d) * sp; u.vy = (dy / d) * sp;
    }
  }
}

function heroTick(u, dt, wx, wz, speedMul) {
  const slowScope = u.scoped ? HEROES[u.heroId].rmb.slow : 1;
  groundMove(u, dt, wx, wz, u.baseSpeed * (speedMul || 1) * slowScope);
  if (u.mesh) {
    u.mesh.position.set(u.x, u.y, u.z);
    u.mesh.rotation.y = u.yaw;
  }
}
