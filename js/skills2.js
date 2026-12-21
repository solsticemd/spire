// 추가 스킬 6종: nova(충격파), blink(순간이동), heal(회복), bolt(저격 탄), shield(방어막), pull(끌어당김)
(function () {
  const _cs = castSkill, NEW = { nova: 1, blink: 1, heal: 1, bolt: 1, shield: 1, pull: 1 };
  castSkill = function (u, key, a) {
    const sk = HEROES[u.heroId].skills[key];
    if (!sk || !NEW[sk.id]) return _cs(u, key, a);
    if (!canAct(u) || u.cd[key] > G.time) return false;
    if (key === 'F' && u.level < CONFIG.ULT_LEVEL) return false;
    if (!u.rank[key]) return false;
    let ok = false;
    const dmg = (sk.dmg || 0) + u.ad * (sk.adRatio || 0);
    const yaw = aimYaw(a), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const foes = (r, cb) => { for (const e of G.units) { if (e.dead || e.team === u.team || e.type === 'structure' && !structureOpen(e)) continue; if (Math.abs(e.y - u.y) > 4) continue; if (hdist(u, e) <= r + e.radius) cb(e); } };
    if (sk.id === 'nova') {
      addFx('ring', u.x, u.y + 0.3, u.z, sk.radius, 0xffd86a, 0.5); addFx('ring', u.x, u.y + 0.3, u.z, sk.radius * 0.6, 0xffffff, 0.35); addFx('sphere', u.x, u.y + 0.8, u.z, sk.radius * 0.35, 0xffe9a0, 0.25);
      foes(sk.radius, (e) => { dealDamage(u, e, dmg); e.slowUntil = G.time + 2; e.slowMul = 0.6; });
      ok = true;
    } else if (sk.id === 'blink') {
      let d = sk.dist || 7; while (d > 0.5 && !onFloor(u.floor, u.x + fx * d, u.z + fz * d)) d -= 0.5;
      addFx('ring', u.x, u.y + 0.3, u.z, 2, 0x9fd8ff, 0.3);
      u.x += fx * d; u.z += fz * d; u.nav = null;
      addFx('ring', u.x, u.y + 0.3, u.z, (sk.radius || 3), 0xffffff, 0.4);
      foes(sk.radius || 3, (e) => dealDamage(u, e, dmg));
      ok = true;
    } else if (sk.id === 'heal') {
      u.hp = Math.min(u.maxhp, u.hp + (sk.heal || 120) + u.maxhp * 0.08); u.slowMul = 1.3; u.slowUntil = G.time + 2.5;
      addFx('ring', u.x, u.y + 0.3, u.z, 3, 0x7dff9a, 0.6); addFx('sphere', u.x, u.y + 1, u.z, 1.2, 0x9fffb0, 0.35);
      ok = true;
    } else if (sk.id === 'bolt') {
      const hit = firstEnemyOnRay(a.o, a.d, sk.range || 30, u.team, true);
      const end = a.o.clone().addScaledVector(a.d, hit.t), muz = a.o.clone().addScaledVector(a.d, 0.8);
      addBeam(muz, end, 0xffd86a, 0.12, 0.18);
      if (hit.unit) { dealDamage(u, hit.unit, dmg); hit.unit.slowUntil = G.time + 1.5; hit.unit.slowMul = 0.6; addFx('ring', end.x, end.y, end.z, 1.8, 0xffe9a0, 0.3); }
      ok = true;
    } else if (sk.id === 'shield') {
      u.shieldUntil = G.time + (sk.life || 3); addFx('ring', u.x, u.y + 0.3, u.z, 2.6, 0x9fd8ff, 0.6); addFx('sphere', u.x, u.y + 1, u.z, 1.6, 0x9fd8ff, 3);
      ok = true;
    } else if (sk.id === 'pull') {
      let best = null, bd = 1e9; foes(sk.range || 10, (e) => { if (e.type === 'structure') return; const d = hdist(u, e); if (d < bd) { bd = d; best = e; } });
      if (best) { best.x = u.x + fx * 1.6; best.z = u.z + fz * 1.6; best.stun = Math.max(best.stun || 0, G.time + (sk.stun || 0.8)); dealDamage(u, best, dmg); addBeam(V3(u.x, u.y + 1, u.z), V3(best.x, best.y + 1, best.z), 0xffd86a, 0.2, 0.15); ok = true; }
      else addFx('ring', u.x + fx * 3, u.y + 0.3, u.z + fz * 3, 2, 0xffd86a, 0.25);
    }
    if (ok) u.cd[key] = G.time + skillCd(u, key);
    return ok;
  };
  const _dd = dealDamage;
  dealDamage = function (src, tgt, amount, opts) {
    if (tgt && tgt.shieldUntil > G.time) amount *= 0.45;
    return _dd(src, tgt, amount, opts);
  };
  // 아이콘
  const _si = skillIcon, IC = {};
  skillIcon = function (id, hue) {
    if (!NEW[id]) return _si(id, hue);
    const key = id + hue; if (IC[key]) return IC[key];
    const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
    const bg = g.createRadialGradient(48, 40, 6, 48, 48, 60); bg.addColorStop(0, `hsl(${hue},60%,34%)`); bg.addColorStop(1, `hsl(${hue},55%,10%)`); g.fillStyle = bg; g.fillRect(0, 0, 96, 96);
    g.lineCap = 'round'; g.lineJoin = 'round'; const gold = '#ffe08a', cy = '#9fe8ff';
    const glow = (col, w) => { g.strokeStyle = col; g.lineWidth = w; g.shadowColor = col; g.shadowBlur = 10; };
    if (id === 'nova') { glow(gold, 4); for (const r of [14, 26, 38]) { g.beginPath(); g.arc(48, 48, r, 0, 6.3); g.stroke(); } glow('#fff', 3); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(48 + Math.cos(a) * 18, 48 + Math.sin(a) * 18); g.lineTo(48 + Math.cos(a) * 32, 48 + Math.sin(a) * 32); g.stroke(); } }
    else if (id === 'blink') { glow(cy, 4); g.beginPath(); g.moveTo(16, 70); g.lineTo(46, 40); g.lineTo(40, 40); g.moveTo(46, 40); g.lineTo(46, 46); g.stroke(); glow('#fff', 3); g.beginPath(); g.arc(70, 28, 14, 0, 6.3); g.stroke(); g.beginPath(); g.arc(70, 28, 5, 0, 6.3); g.stroke(); }
    else if (id === 'heal') { glow('#9fffb0', 6); g.beginPath(); g.moveTo(48, 20); g.lineTo(48, 76); g.moveTo(20, 48); g.lineTo(76, 48); g.stroke(); glow('#fff', 2); g.beginPath(); g.arc(48, 48, 32, 0, 6.3); g.stroke(); }
    else if (id === 'bolt') { glow(gold, 5); g.beginPath(); g.moveTo(12, 70); g.lineTo(80, 26); g.stroke(); glow('#fff', 3); g.beginPath(); g.moveTo(66, 22); g.lineTo(84, 24); g.lineTo(74, 40); g.stroke(); g.beginPath(); g.arc(24, 62, 10, 0, 6.3); g.stroke(); }
    else if (id === 'shield') { glow(cy, 4); g.beginPath(); g.arc(48, 50, 30, Math.PI, 0); g.lineTo(78, 62); g.stroke(); g.beginPath(); g.arc(48, 50, 30, Math.PI, 0); g.stroke(); glow('#fff', 3); g.beginPath(); g.arc(48, 50, 18, Math.PI, 0); g.stroke(); }
    else { glow(gold, 4); g.beginPath(); g.moveTo(80, 48); g.lineTo(34, 48); g.moveTo(46, 36); g.lineTo(32, 48); g.lineTo(46, 60); g.stroke(); glow('#fff', 3); g.beginPath(); g.arc(18, 48, 8, 0, 6.3); g.stroke(); }
    g.shadowBlur = 0; const vg = g.createRadialGradient(48, 48, 30, 48, 48, 70); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = vg; g.fillRect(0, 0, 96, 96);
    return (IC[key] = c.toDataURL());
  };
  // 영웅별 스킬 교체 (이름은 로스터의 것을 유지)
  const OV = {
    vesper: { E: { id: 'bolt', cd: 9, range: 30, dmg: 70, adRatio: 0.6 } },
    kite: { E: { id: 'blink', cd: 12, dist: 7, radius: 3, dmg: 45, adRatio: 0.4 } },
    zeph: { Q: { id: 'bolt', cd: 8, range: 32, dmg: 80, adRatio: 0.7 } },
    nova: { E: { id: 'blink', cd: 11, dist: 6.5, radius: 3, dmg: 50, adRatio: 0.4 } },
    talon: { Q: { id: 'bolt', cd: 8, range: 34, dmg: 90, adRatio: 0.8 } },
    rivet: { E: { id: 'shield', cd: 14, life: 3 } },
    mist: { Q: { id: 'bolt', cd: 9, range: 36, dmg: 85, adRatio: 0.7 } },
    echo: { E: { id: 'nova', cd: 11, radius: 5, dmg: 60, adRatio: 0.5 } },
    spark: { Q: { id: 'blink', cd: 9, dist: 6, radius: 2.5, dmg: 40, adRatio: 0.4 } },
    quill: { E: { id: 'nova', cd: 10, radius: 5.5, dmg: 70, adRatio: 0.5 } },
    flint: { Q: { id: 'pull', cd: 12, range: 11, dmg: 50, adRatio: 0.4, stun: 0.8 } },
    orbit: { E: { id: 'heal', cd: 16, heal: 150 } },
    fang: { Q: { id: 'bolt', cd: 8, range: 32, dmg: 85, adRatio: 0.7 } }, whisk: { E: { id: 'blink', cd: 10, dist: 7, radius: 3, dmg: 55, adRatio: 0.5 } },
    lily: { E: { id: 'pull', cd: 12, range: 12, dmg: 55, adRatio: 0.5, stun: 0.8 } }, pingu: { E: { id: 'shield', cd: 14, life: 3 } },
    polly: { Q: { id: 'bolt', cd: 8, range: 34, dmg: 80, adRatio: 0.7 } }, elk: { E: { id: 'heal', cd: 16, heal: 160 } },
    saucy: { Q: { id: 'pull', cd: 12, range: 13, dmg: 60, adRatio: 0.5, stun: 0.9 } }, moth: { E: { id: 'nova', cd: 11, radius: 5, dmg: 60, adRatio: 0.5 } },
    brine: { E: { id: 'blink', cd: 10, dist: 7, radius: 3, dmg: 50, adRatio: 0.4 } }, cinder: { Q: { id: 'bolt', cd: 8, range: 33, dmg: 85, adRatio: 0.7 } },
    sable: { E: { id: 'blink', cd: 9, dist: 7.5, radius: 3, dmg: 55, adRatio: 0.5 } }, hop: { Q: { id: 'blink', cd: 8, dist: 6.5, radius: 3, dmg: 45, adRatio: 0.4 } },
    nip: { E: { id: 'bolt', cd: 8, range: 30, dmg: 75, adRatio: 0.6 } }, gear: { E: { id: 'shield', cd: 14, life: 3 } }, volt: { Q: { id: 'bolt', cd: 7, range: 34, dmg: 80, adRatio: 0.7 } }, ember: { E: { id: 'nova', cd: 11, radius: 5, dmg: 65, adRatio: 0.5 } },
    grit: { Q: { id: 'shield', cd: 14, life: 3.2 } }, moss: { E: { id: 'heal', cd: 18, heal: 220 } },
    anvil: { E: { id: 'nova', cd: 10, radius: 5.5, dmg: 75, adRatio: 0.6 } }, tusk: { Q: { id: 'pull', cd: 12, range: 9, dmg: 60, adRatio: 0.5, stun: 1.0 } },
    horn: { E: { id: 'nova', cd: 10, radius: 5, dmg: 75, adRatio: 0.6 } }, bulwark: { Q: { id: 'shield', cd: 13, life: 3.5 } },
    claw: { Q: { id: 'pull', cd: 11, range: 9, dmg: 55, adRatio: 0.5, stun: 0.9 } }, plate: { E: { id: 'shield', cd: 13, life: 3.2 } },
    maul: { Q: { id: 'nova', cd: 10, radius: 5.5, dmg: 80, adRatio: 0.6 } }, kiln: { E: { id: 'nova', cd: 9, radius: 5, dmg: 70, adRatio: 0.55 } },
    fjord: { E: { id: 'pull', cd: 12, range: 10, dmg: 60, adRatio: 0.5, stun: 1.0 } }, croc: { Q: { id: 'pull', cd: 11, range: 10, dmg: 65, adRatio: 0.5, stun: 1.0 } },
    hound: { E: { id: 'blink', cd: 10, dist: 6, radius: 3, dmg: 60, adRatio: 0.5 } }, bambo: { E: { id: 'heal', cd: 17, heal: 200 } },
    reef: { Q: { id: 'shield', cd: 13, life: 3.2 } }, ram: { E: { id: 'nova', cd: 10, radius: 5, dmg: 70, adRatio: 0.6 } },
    lance: { E: { id: 'blink', cd: 11, dist: 6, radius: 3, dmg: 65, adRatio: 0.5 } }, titan: { Q: { id: 'shield', cd: 13, life: 3.5 } },
    wolfen: { Q: { id: 'pull', cd: 11, range: 9, dmg: 60, adRatio: 0.5, stun: 0.9 } }, pebble: { E: { id: 'heal', cd: 17, heal: 200 } },
    rook: { E: { id: 'nova', cd: 10, radius: 5.5, dmg: 75, adRatio: 0.6 } }, burr: { Q: { id: 'shield', cd: 13, life: 3 } }, hopper: { E: { id: 'blink', cd: 10, dist: 7, radius: 3.5, dmg: 70, adRatio: 0.5 } },
    sol: { E: { id: 'nova', cd: 10, radius: 5.5, dmg: 80, adRatio: 0.6 } }, toro: { Q: { id: 'pull', cd: 11, range: 9, dmg: 65, adRatio: 0.5, stun: 1.0 } }, kodiak: { E: { id: 'shield', cd: 13, life: 3.5 } },
    plow: { E: { id: 'nova', cd: 10, radius: 5.5, dmg: 75, adRatio: 0.6 } }, bastion: { E: { id: 'heal', cd: 18, heal: 220 } },
    alpaca: { E: { id: 'heal', cd: 16, heal: 170 } }, stilt: { Q: { id: 'pull', cd: 12, range: 13, dmg: 55, adRatio: 0.5, stun: 0.8 } },
    river: { E: { id: 'shield', cd: 14, life: 3 } }, musk: { Q: { id: 'nova', cd: 10, radius: 5, dmg: 55, adRatio: 0.5 } },
    watch: { Q: { id: 'bolt', cd: 8, range: 34, dmg: 85, adRatio: 0.7 } }, peek: { E: { id: 'blink', cd: 10, dist: 7, radius: 3, dmg: 50, adRatio: 0.4 } },
    lumber: { E: { id: 'nova', cd: 10, radius: 5.5, dmg: 75, adRatio: 0.6 } }, scarab: { Q: { id: 'shield', cd: 13, life: 3.2 } },
    pinch: { Q: { id: 'pull', cd: 11, range: 9, dmg: 60, adRatio: 0.5, stun: 0.9 } }, dune: { E: { id: 'blink', cd: 10, dist: 7, radius: 3, dmg: 55, adRatio: 0.5 } },
    tall: { Q: { id: 'bolt', cd: 8, range: 36, dmg: 85, adRatio: 0.7 } }, splash: { E: { id: 'heal', cd: 17, heal: 190 } },
    stink: { E: { id: 'nova', cd: 11, radius: 5.5, dmg: 60, adRatio: 0.5 } }, dozer: { Q: { id: 'pull', cd: 12, range: 9, dmg: 65, adRatio: 0.5, stun: 1.0 } },
    rascal: { E: { id: 'blink', cd: 10, dist: 7, radius: 3, dmg: 50, adRatio: 0.4 } }, gale: { Q: { id: 'bolt', cd: 7, range: 36, dmg: 85, adRatio: 0.7 } },
    vault: { E: { id: 'blink', cd: 11, dist: 6.5, radius: 3.5, dmg: 70, adRatio: 0.5 } }, mire: { Q: { id: 'pull', cd: 11, range: 12, dmg: 55, adRatio: 0.5, stun: 0.8 } },
    zinc: { E: { id: 'shield', cd: 14, life: 3 } }, pyre: { E: { id: 'nova', cd: 10, radius: 5.5, dmg: 80, adRatio: 0.6 } },
    dapple: { E: { id: 'blink', cd: 9, dist: 7.5, radius: 3, dmg: 45, adRatio: 0.4 } }, bruin: { Q: { id: 'shield', cd: 13, life: 3.5 } },
    slink: { Q: { id: 'bolt', cd: 8, range: 30, dmg: 80, adRatio: 0.6 } }, cairn: { E: { id: 'heal', cd: 18, heal: 230 } },
    jolt: { Q: { id: 'nova', cd: 9, radius: 4.5, dmg: 60, adRatio: 0.5 } }, gloom: { E: { id: 'nova', cd: 11, radius: 5, dmg: 60, adRatio: 0.5 } },
    blaze: { E: { id: 'blink', cd: 11, dist: 6.5, radius: 3.5, dmg: 70, adRatio: 0.5 } }, quartz: { Q: { id: 'shield', cd: 13, life: 3.2 } },
    kelp: { E: { id: 'blink', cd: 9, dist: 7, radius: 3, dmg: 50, adRatio: 0.4 } }, tinder: { Q: { id: 'bolt', cd: 7, range: 35, dmg: 85, adRatio: 0.7 } },
    bishop: { E: { id: 'heal', cd: 17, heal: 200 } }, nimbus: { Q: { id: 'bolt', cd: 7, range: 36, dmg: 80, adRatio: 0.7 } },
    thistle: { E: { id: 'nova', cd: 10, radius: 5, dmg: 60, adRatio: 0.5 } }, mocha: { Q: { id: 'bolt', cd: 8, range: 38, dmg: 90, adRatio: 0.8 } },
    glacier: { Q: { id: 'pull', cd: 11, range: 10, dmg: 65, adRatio: 0.5, stun: 1.0 } }, pepper: { E: { id: 'nova', cd: 9, radius: 4.5, dmg: 55, adRatio: 0.5 } },
    orca: { E: { id: 'nova', cd: 10, radius: 5.5, dmg: 75, adRatio: 0.6 } }, wisp: { E: { id: 'heal', cd: 16, heal: 160 } },
    tango: { Q: { id: 'blink', cd: 9, dist: 6.5, radius: 3, dmg: 50, adRatio: 0.4 } }, monolith: { E: { id: 'shield', cd: 14, life: 3.5 } },
    rhaka: { Q: { id: 'blink', cd: 8, dist: 7, radius: 3, dmg: 60, adRatio: 0.5 } },
    clink: { E: { id: 'shield', cd: 14, life: 3.2 } }, snooze: { E: { id: 'heal', cd: 18, heal: 210 } },
  };
  for (const id in OV) { const h = HEROES[id]; if (!h) continue; for (const k in OV[id]) h.skills[k] = Object.assign({}, OV[id][k], { name: h.skills[k].name }); }
  // 도감 설명
  if (window.CODEX_DESC) Object.assign(window.CODEX_DESC, { nova: 'Release a shockwave around you that damages and slows nearby enemies.', blink: 'Teleport a short distance forward and hit enemies where you arrive.', heal: 'Restore health and gain a burst of speed.', bolt: 'Fire a heavy shot that damages and slows the first enemy hit.', shield: 'Take 55% less damage for a few seconds.', pull: 'Yank the nearest enemy to you and stun them briefly.' });
})();
