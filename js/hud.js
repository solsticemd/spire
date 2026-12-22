// HUD: 체력바 오버레이, 스킬바, 점수, 미니맵.

const H = { over: null, octx: null, mini: null, mctx: null, mapFloor: -1, built: false, notice: 0 };

function $(id) { return document.getElementById(id); }

const ICONS = {};
function skillIcon(id, hue) {
  const key = id + hue;
  if (ICONS[key]) return ICONS[key];
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(48, 40, 6, 48, 48, 60);
  bg.addColorStop(0, `hsl(${hue},60%,34%)`); bg.addColorStop(1, `hsl(${hue},55%,10%)`);
  g.fillStyle = bg; g.fillRect(0, 0, 96, 96);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const gold = '#ffe08a', cy = '#9fe8ff';
  const glow = (col, w) => { g.strokeStyle = col; g.lineWidth = w; g.shadowColor = col; g.shadowBlur = 10; };
  switch (id) {
    case 'netTrap': glow(cy, 3); for (let r = 12; r <= 36; r += 12) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); } g.closePath(); g.stroke(); } for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(48, 48); g.lineTo(48 + Math.cos(a) * 36, 48 + Math.sin(a) * 36); g.stroke(); } break;
    case 'smoke': g.shadowBlur = 12; g.shadowColor = '#fff'; g.fillStyle = 'rgba(230,240,255,0.85)'; for (const [x, y, r] of [[36, 56, 16], [58, 52, 18], [48, 38, 17], [30, 42, 11], [66, 66, 11]]) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); } break;
    case 'grapple': glow(gold, 4); g.beginPath(); g.moveTo(20, 76); g.lineTo(60, 36); g.stroke(); g.beginPath(); g.arc(66, 30, 14, 0.4, 4.4); g.stroke(); g.beginPath(); g.moveTo(74, 14); g.lineTo(80, 26); g.stroke(); break;
    case 'pierce': glow(cy, 4); g.beginPath(); g.moveTo(10, 48); g.lineTo(86, 48); g.stroke(); g.beginPath(); g.moveTo(70, 34); g.lineTo(88, 48); g.lineTo(70, 62); g.stroke(); glow('#fff', 2); for (const x of [26, 44, 60]) { g.beginPath(); g.moveTo(x, 36); g.lineTo(x + 6, 60); g.stroke(); } break;
    case 'wall': glow(gold, 4); g.beginPath(); g.moveTo(48, 12); g.lineTo(78, 24); g.lineTo(74, 56); g.quadraticCurveTo(70, 76, 48, 86); g.quadraticCurveTo(26, 76, 22, 56); g.lineTo(18, 24); g.closePath(); g.stroke(); glow(cy, 2); g.beginPath(); g.moveTo(48, 24); g.lineTo(48, 74); g.moveTo(30, 44); g.lineTo(66, 44); g.stroke(); break;
    case 'cone': glow(gold, 4); g.beginPath(); g.moveTo(48, 80); g.lineTo(18, 28); g.arc(48, 80, 58, -2.1, -1.04); g.closePath(); g.stroke(); glow('#fff', 3); g.beginPath(); g.moveTo(36, 78); g.lineTo(62, 22); g.moveTo(52, 22); g.lineTo(72, 22); g.stroke(); break;
    case 'dash': glow(cy, 5); for (const dy of [-16, 0, 16]) { g.beginPath(); g.moveTo(18, 48 + dy); g.lineTo(70, 48 + dy); g.lineTo(60, 40 + dy); g.moveTo(70, 48 + dy); g.lineTo(60, 56 + dy); g.stroke(); } break;
    case 'floorBreak': glow(gold, 3); g.beginPath(); g.moveTo(48, 18); g.lineTo(42, 40); g.lineTo(58, 52); g.lineTo(40, 66); g.lineTo(50, 86); g.stroke(); g.beginPath(); g.moveTo(58, 52); g.lineTo(80, 48); g.moveTo(40, 66); g.lineTo(20, 70); g.stroke(); break;
    default: glow(cy, 3); g.beginPath(); g.arc(48, 48, 22, 0, 6.3); g.stroke(); g.beginPath(); g.arc(48, 48, 6, 0, 6.3); g.stroke();
  }
  g.shadowBlur = 0;
  const vg = g.createRadialGradient(48, 48, 30, 48, 48, 70); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = vg; g.fillRect(0, 0, 96, 96);
  return (ICONS[key] = c.toDataURL());
}

function buildHud() {
  H.over = $('over'); H.octx = H.over.getContext('2d');
  H.mini = $('mini'); H.mctx = H.mini.getContext('2d');
  const sk = $('skills');
  sk.innerHTML = '';
  for (const k of SKILL_KEYS) {
    const d = document.createElement('div');
    d.className = 'sk'; d.id = 'sk' + k;
    d.innerHTML = '<div class="ic"></div><span class="k">' + ({Q:'Q',E:'W',Shift:'E',F:'R'})[k] + '</span><div class="n"></div><div class="r"></div><div class="sweep"></div><div class="cdv" style="display:none"></div><b class="plus" style="display:none">+</b>';
    d.querySelector('.plus').addEventListener('mousedown', (e) => { e.stopPropagation(); const P = G.player; if (P && P.sp > 0 && P.rank[k] < 3) { P.rank[k]++; P.sp--; } });
    sk.appendChild(d);
  }
  document.querySelectorAll('#tabs button').forEach((b) => {
    b.addEventListener('mousedown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      H.mapFloor = parseInt(b.dataset.f, 10);
      document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
    });
  });
  H.mini.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const r = H.mini.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * H.mini.width;
    const my = ((e.clientY - r.top) / r.height) * H.mini.height;
    const x = (mx / H.mini.width) * 2 * CONFIG.X_HALF - CONFIG.X_HALF;
    let z = (my / H.mini.height) * 2 * MAP_HALF_Z - MAP_HALF_Z;
    z = Math.max(-MAP_HALF_Z + 1, Math.min(MAP_HALF_Z - 1, z));
    G.player.nav = { x, z, f: laneOfZ(z) };
  });
  H.mini.addEventListener('mousedown', (e) => e.stopPropagation());
  window.addEventListener('resize', resizeOver);
  resizeOver();
  H.built = true;
}

function resizeOver() {
  if (!H.over) return;
  H.over.width = innerWidth; H.over.height = innerHeight;
}

function viewFloor() { return H.mapFloor >= 0 ? H.mapFloor : G.player.floor; }

function notice(text) {
  const n = $('notice');
  n.textContent = text; n.classList.add('on');
  clearTimeout(H.notice);
  H.notice = setTimeout(() => n.classList.remove('on'), 1600);
}

const _p = new THREE.Vector3();
function project(x, y, z) {
  _p.set(x, y, z).project(G.camera);
  if (_p.z > 1 || _p.z < -1) return null;
  return { x: (_p.x * 0.5 + 0.5) * H.over.width, y: (-_p.y * 0.5 + 0.5) * H.over.height };
}

function drawBars() {
  const c = H.octx, P = G.player;
  c.clearRect(0, 0, H.over.width, H.over.height);
  c.textAlign = 'center';
  for (const u of G.units) {
    if (u.dead || u === P || u.seen === false) continue;
    const d = Math.hypot(u.x - G.camera.position.x, u.y - G.camera.position.y, u.z - G.camera.position.z);
    if (d > (u.type === 'minion' ? 38 : 80)) continue;
    const s = project(u.x, u.y + u.height + 0.5, u.z);
    if (!s) continue;
    const w = u.type === 'hero' ? 74 : u.type === 'structure' ? 90 : 34;
    const hh = u.type === 'minion' ? 4 : 7;
    const col = u.team === 2 ? '#e0b040' : u.team === P.team ? '#4da3ff' : '#ff5a5a';
    c.fillStyle = '#000a'; c.fillRect(s.x - w / 2 - 1, s.y - 1, w + 2, hh + 2);
    c.fillStyle = col; c.fillRect(s.x - w / 2, s.y, w * Math.max(0, u.hp / u.maxhp), hh);
    if (u.type === 'structure' && !structureOpen(u)) { c.fillStyle = '#ffffff99'; c.fillRect(s.x - w / 2, s.y, w, 2); }
    if (u.type === 'hero') {
      c.font = '12px sans-serif'; c.fillStyle = '#fff';
      c.fillText(u.level + ' ' + u.name, s.x, s.y - 4);
    }
  }
  // 데미지 숫자
  c.font = 'bold 16px sans-serif';
  for (let i = G.floaters.length - 1; i >= 0; i--) {
    const f = G.floaters[i], age = G.time - f.t;
    if (age > 0.9) { G.floaters.splice(i, 1); continue; }
    const s = project(f.x, f.y + age * 1.4, f.z);
    if (!s) continue;
    c.globalAlpha = 1 - age / 0.9;
    c.fillStyle = '#000'; c.fillText(f.text, s.x + 1, s.y + 1);
    c.fillStyle = f.color; c.fillText(f.text, s.x, s.y);
    c.globalAlpha = 1;
  }
}

function updateHud() {
  const P = G.player, def = HEROES[P.heroId];
  $('sBlue').textContent = G.kills[0];
  $('sRed').textContent = G.kills[1];
  $('sTime').textContent = fmtTime(G.time);
  $('sTowers').textContent = '남은 타워  블루 ' + G.towersLeft[0] + ' · 레드 ' + G.towersLeft[1];
  if (!H.ptSet) { H.ptSet = 1; $('panel').style.setProperty('--pt', 'url(' + heroPt(P.heroId) + ')'); }
  $('pname').textContent = def.name + ' (' + roleKo(def.role) + ') · Lv ' + P.level;
  $('hpf').style.width = Math.max(0, (P.hp / P.maxhp) * 100) + '%';
  $('hpt').textContent = Math.ceil(P.hp) + ' / ' + Math.ceil(P.maxhp);
  $('xpf').style.width = (P.level >= CONFIG.MAX_LEVEL ? 100 : (P.xp / xpNeed(P.level)) * 100) + '%';
  if (def.resource.type === 'ammo') {
    const rl = P.reloadEnd > G.time;
    $('ammo').textContent = rl ? '재장전 중…' : '탄약 ' + '●'.repeat(P.ammo) + '○'.repeat(def.resource.max - P.ammo);
  } else $('ammo').textContent = '';
  for (const k of SKILL_KEYS) {
    const sk = def.skills[k], el = $('sk' + k);
    el.querySelector('.n').textContent = sk.name;
    if (!el._ic) { el._ic = 1; el.querySelector('.ic').style.backgroundImage = 'url(' + skillIcon(sk.id, k === 'Q' ? 200 : k === 'E' ? 150 : k === 'Shift' ? 40 : 330) + ')'; }
    const lock = (k === 'F' && P.level < CONFIG.ULT_LEVEL);
    el.classList.toggle('lock', lock);
    el.querySelector('.r').textContent = lock ? 'Lv ' + CONFIG.ULT_LEVEL + ' unlock' : '●'.repeat(P.rank[k]) + '○'.repeat(3 - P.rank[k]);
    const pl = el.querySelector('.plus'); pl.style.display = (P.sp > 0 && k !== 'F' && P.rank[k] < 3) ? 'flex' : 'none';
    const cdv = el.querySelector('.cdv');
    const left = P.cd[k] - G.time;
    const sw = el.querySelector('.sweep');
    if (left > 0) {
      cdv.style.display = 'flex'; cdv.textContent = left > 9.5 ? Math.ceil(left) : left.toFixed(1);
      let tot = 10; try { tot = skillCd(P, k) || tot; } catch (e) { /* ignore */ }
      sw.style.display = 'block'; sw.style.background = 'conic-gradient(rgba(0,0,0,0) ' + Math.max(0, 360 * (1 - left / tot)) + 'deg, rgba(4,8,18,0.78) 0)';
    } else { cdv.style.display = 'none'; sw.style.display = 'none'; }
  }
  const fl = $('feed');
  fl.innerHTML = '';
  for (const f of G.feed) {
    if (G.time - f.t > 7) continue;
    const d = document.createElement('div');
    d.textContent = f.text; d.style.color = f.color;
    fl.appendChild(d);
  }
  const dm = $('deadmsg');
  if (P.dead) { dm.style.display = 'block'; dm.textContent = '부활까지 ' + Math.max(0, Math.ceil(P.respawnAt - G.time)) + '초'; } else dm.style.display = 'none';
  $('hurt').classList.toggle('on', !P.dead && G.time - P.lastHit < 0.12 && P.lastHit > 0 && P.hp < P.maxhp);
  document.querySelectorAll('#tabs button')[3].textContent = '현재 (' + CONFIG.FLOOR_NAMES[P.floor] + ')';
}

function drawMinimap() {
  const c = H.mctx, W_ = H.mini.width, H_ = H.mini.height, P = G.player;
  const f = G.player.floor;
  const mx = (x) => ((x + CONFIG.X_HALF) / (2 * CONFIG.X_HALF)) * W_;
  const my = (z) => ((z + MAP_HALF_Z) / (2 * MAP_HALF_Z)) * H_;
  c.clearRect(0, 0, W_, H_);
  c.fillStyle = '#0a0f1e'; c.fillRect(0, 0, W_, H_);
  c.fillStyle = '#2d5231'; c.fillRect(0, 0, W_, H_);
  // 강
  c.strokeStyle = '#2d6f9c'; c.lineWidth = 9; c.beginPath(); c.moveTo(mx(-98), my(-98)); c.lineTo(mx(98), my(98)); c.stroke();
  // 라인
  c.strokeStyle = '#b59b66'; c.lineWidth = 7; c.lineJoin = 'round';
  for (const p of LANE_PATHS) { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(mx(q[0]), my(q[1])) : c.moveTo(mx(q[0]), my(q[1])))); c.stroke(); }
  c.fillStyle = '#3a2150'; c.beginPath(); c.arc(mx(-38), my(-38), 6, 0, 7); c.fill();
  c.fillStyle = '#6a2a1c'; c.beginPath(); c.arc(mx(38), my(38), 6, 0, 7); c.fill();
  for (const t of [0, 1]) { c.fillStyle = t ? '#7a2b2b' : '#2b4a8a'; c.beginPath(); c.arc(mx(BASE_POS[t].x), my(BASE_POS[t].z), 14, 0, 7); c.fill(); }
  for (const h of HOLES) {
    if (h.floor !== f) continue;
    c.fillStyle = '#05060c';
    c.fillRect(mx(h.x - h.w / 2), my(h.z - h.d / 2), (h.w / (2 * CONFIG.X_HALF)) * W_, (h.d / 28) * H_);
    c.strokeStyle = '#ffb020'; c.lineWidth = 1;
    c.strokeRect(mx(h.x - h.w / 2), my(h.z - h.d / 2), (h.w / (2 * CONFIG.X_HALF)) * W_, (h.d / 28) * H_);
  }
  for (const p of PADS) {
    if (p.floor !== f) continue;
    c.fillStyle = '#35e0ff'; c.beginPath(); c.arc(mx(p.x), my(p.z), 4, 0, 7); c.fill();
  }
  for (const u of G.units) {
    if (u.dead) continue;
    if (u.team !== P.team && !u.seen) continue;
    const col = u.team === 2 ? '#e0b040' : u.team === 0 ? '#4da3ff' : '#ff5a5a';
    c.fillStyle = col;
    if (u.type === 'structure') {
      const s = u.kind === 'core' ? 9 : u.kind === 'inhib' ? 7 : 6;
      c.fillRect(mx(u.x) - s / 2, my(u.z) - s / 2, s, s);
      c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(mx(u.x) - s / 2, my(u.z) - s / 2, s, s);
    } else if (u.type === 'hero') {
      const im = (H.pts = H.pts || {})[u.heroId] || (H.pts[u.heroId] = Object.assign(new Image(), { src: heroPt(u.heroId) }));
      const X = mx(u.x), Y = my(u.z);
      c.save(); c.beginPath(); c.arc(X, Y, 8, 0, 7); c.clip();
      if (im.complete && im.naturalWidth) c.drawImage(im, X - 8, Y - 8, 16, 16); else c.fill();
      c.restore();
      c.beginPath(); c.arc(X, Y, 8, 0, 7); c.strokeStyle = u === P ? '#ffe28a' : col; c.lineWidth = 2; c.stroke();
    } else {
      c.fillRect(mx(u.x) - 1.5, my(u.z) - 1.5, 3, 3);
    }
  }
  // 나: 방향 화살표
  if (!P.dead) {
    const x = mx(P.x), y = my(P.z), a = Math.atan2(-Math.cos(P.yaw), -Math.sin(P.yaw));
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(8, 0); c.lineTo(-5, -5); c.lineTo(-5, 5); c.closePath(); c.fill();
    c.restore();
  }
  if (P.nav) {
    c.strokeStyle = '#ffd23f'; c.lineWidth = 2;
    c.beginPath(); c.arc(mx(P.nav.x), my(P.nav.z), 6, 0, 7); c.stroke();
    if (!P.dead) { c.setLineDash([4, 4]); c.beginPath(); c.moveTo(mx(P.x), my(P.z)); c.lineTo(mx(P.nav.x), my(P.nav.z)); c.stroke(); c.setLineDash([]); }
  }
  c.fillStyle = '#ffffffcc'; c.font = '11px sans-serif'; c.textAlign = 'left';
}
