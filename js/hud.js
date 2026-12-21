// HUD: 체력바 오버레이, 스킬바, 점수, 미니맵.

const H = { over: null, octx: null, mini: null, mctx: null, mapFloor: -1, built: false, notice: 0 };

function $(id) { return document.getElementById(id); }

function buildHud() {
  H.over = $('over'); H.octx = H.over.getContext('2d');
  H.mini = $('mini'); H.mctx = H.mini.getContext('2d');
  const sk = $('skills');
  sk.innerHTML = '';
  for (const k of SKILL_KEYS) {
    const d = document.createElement('div');
    d.className = 'sk'; d.id = 'sk' + k;
    d.innerHTML = '<span class="k">' + (k === 'Shift' ? 'Shift' : k) + '</span><div class="n"></div><div class="r"></div><div class="cdv" style="display:none"></div>';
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
    const f = viewFloor();
    const hz = FLOOR_HALF_Z[f];
    let z = (my / H.mini.height) * 28 - 14;
    z = Math.max(-hz + 1, Math.min(hz - 1, z));
    G.player.nav = { x, z, f };
    notice('자동 이동: ' + CONFIG.FLOOR_NAMES[f]);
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
    const col = u.team === P.team ? '#4da3ff' : '#ff5a5a';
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
  $('sTowers').textContent = '남은 포탑  파랑 ' + G.towersLeft[0] + ' · 빨강 ' + G.towersLeft[1];
  $('pname').textContent = def.name + ' (' + def.role + ') · 레벨 ' + P.level;
  $('hpf').style.width = Math.max(0, (P.hp / P.maxhp) * 100) + '%';
  $('hpt').textContent = Math.ceil(P.hp) + ' / ' + Math.ceil(P.maxhp);
  $('xpf').style.width = (P.level >= CONFIG.MAX_LEVEL ? 100 : (P.xp / xpNeed(P.level)) * 100) + '%';
  if (def.resource.type === 'ammo') {
    const rl = P.reloadEnd > G.time;
    $('ammo').textContent = rl ? '재장전 중…' : '탄창 ' + '●'.repeat(P.ammo) + '○'.repeat(def.resource.max - P.ammo);
  } else $('ammo').textContent = '';
  for (const k of SKILL_KEYS) {
    const sk = def.skills[k], el = $('sk' + k);
    el.querySelector('.n').textContent = sk.name;
    const lock = (k === 'F' && P.level < CONFIG.ULT_LEVEL);
    el.classList.toggle('lock', lock);
    el.querySelector('.r').textContent = lock ? 'Lv ' + CONFIG.ULT_LEVEL + ' 해금' : '●'.repeat(P.rank[k]) + '○'.repeat(3 - P.rank[k]);
    const cdv = el.querySelector('.cdv');
    const left = P.cd[k] - G.time;
    if (left > 0) { cdv.style.display = 'flex'; cdv.textContent = Math.ceil(left); } else cdv.style.display = 'none';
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
  document.querySelectorAll('#tabs button')[3].textContent = '내 층(' + CONFIG.FLOOR_NAMES[P.floor] + ')';
}

function drawMinimap() {
  const c = H.mctx, W_ = H.mini.width, H_ = H.mini.height, P = G.player;
  const f = viewFloor();
  const mx = (x) => ((x + CONFIG.X_HALF) / (2 * CONFIG.X_HALF)) * W_;
  const my = (z) => ((z + 14) / 28) * H_;
  c.clearRect(0, 0, W_, H_);
  c.fillStyle = '#0a0f1e'; c.fillRect(0, 0, W_, H_);
  const hz = FLOOR_HALF_Z[f];
  c.fillStyle = '#' + CONFIG.FLOOR_COLORS[f].toString(16).padStart(6, '0') + '99';
  c.fillRect(0, my(-hz), W_, my(hz) - my(-hz));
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
    if (u.dead || u.floor !== f) continue;
    if (u.team !== P.team && !u.seen) continue;
    const col = u.team === 0 ? '#4da3ff' : '#ff5a5a';
    c.fillStyle = col;
    if (u.type === 'structure') {
      const s = u.kind === 'core' ? 9 : u.kind === 'inhib' ? 7 : 6;
      c.fillRect(mx(u.x) - s / 2, my(u.z) - s / 2, s, s);
      c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(mx(u.x) - s / 2, my(u.z) - s / 2, s, s);
    } else if (u.type === 'hero') {
      c.beginPath(); c.arc(mx(u.x), my(u.z), 5, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
    } else {
      c.fillRect(mx(u.x) - 1.5, my(u.z) - 1.5, 3, 3);
    }
  }
  // 나: 방향 화살표
  if (!P.dead && P.floor === f) {
    const x = mx(P.x), y = my(P.z), a = Math.atan2(-Math.cos(P.yaw), -Math.sin(P.yaw));
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(8, 0); c.lineTo(-5, -5); c.lineTo(-5, 5); c.closePath(); c.fill();
    c.restore();
  }
  if (P.nav && P.nav.f === f) {
    c.strokeStyle = '#ffd23f'; c.lineWidth = 2;
    c.beginPath(); c.arc(mx(P.nav.x), my(P.nav.z), 6, 0, 7); c.stroke();
    if (!P.dead && P.floor === f) { c.setLineDash([4, 4]); c.beginPath(); c.moveTo(mx(P.x), my(P.z)); c.lineTo(mx(P.nav.x), my(P.nav.z)); c.stroke(); c.setLineDash([]); }
  }
  c.fillStyle = '#ffffffcc'; c.font = '11px sans-serif'; c.textAlign = 'left';
  c.fillText(CONFIG.FLOOR_NAMES[f], 6, 13);
}
