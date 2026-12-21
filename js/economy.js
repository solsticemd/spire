// 골드, 아이템 상점(V), 귀환(B). 연습/방장 모드에서 동작한다. 이름과 아이콘은 자체 제작.
(function () {
  const ITEMS = [
    { id: 'gauntlet', name: 'Ironbound Gauntlet', cost: 350, ad: 18, hue: 20, d: '+18 Attack' },
    { id: 'treads', name: 'Gale Treads', cost: 300, spd: 0.7, hue: 150, d: '+0.7 Move Speed' },
    { id: 'heart', name: 'Heartwood Core', cost: 400, hp: 260, hue: 110, d: '+260 Health' },
    { id: 'plate', name: 'Bulwark Plate', cost: 350, armor: 20, hue: 210, d: '+20 Armor' },
    { id: 'cord', name: 'Swiftstring Cord', cost: 400, asp: 0.16, hue: 50, d: '+16% Attack Speed' },
    { id: 'anvil', name: "Titan's Anvil", cost: 900, ad: 36, hp: 160, hue: 0, d: '+36 Attack, +160 Health' },
    { id: 'aegis', name: 'Aegis Bark', cost: 950, armor: 36, hp: 320, hue: 190, d: '+36 Armor, +320 Health' },
    { id: 'lens', name: 'Stormcaller Lens', cost: 850, asp: 0.28, ad: 14, hue: 270, d: '+28% Attack Speed, +14 Attack' },
    { id: 'idol', name: 'Lifeblood Idol', cost: 800, hp: 520, hue: 330, d: '+520 Health' },
    { id: 'spurs', name: 'Skyward Spurs', cost: 750, spd: 1.0, ad: 12, hue: 170, d: '+1.0 Move Speed, +12 Attack' },
  ];
  const BY = {}; ITEMS.forEach((i) => { BY[i.id] = i; });
  window.ITEMS = ITEMS;
  const MAXI = 6;

  const _hs = heroStats;
  heroStats = function (u) {
    const ratio = u.maxhp ? u.hp / u.maxhp : 1;
    _hs(u);
    const dr = (G.drake && G.drake[u.team]) || 0;
    if (G.bless && G.bless[u.team] > G.time) u.ad += 30;
    if (dr) { u.ad += 8 * dr; u.maxhp += 60 * dr; u.hp = Math.min(u.maxhp, u.maxhp * ratio); }
    const it = u.items || [];
    if (it.length) {
      let ad = 0, hp = 0, ar = 0, sp = 0, as = 0;
      for (const id of it) { const x = BY[id]; ad += x.ad || 0; hp += x.hp || 0; ar += x.armor || 0; sp += x.spd || 0; as += x.asp || 0; }
      u.ad += ad; u.maxhp += hp; u.armor += ar; u.baseSpeed += sp; u.as *= 1 + as;
      u.hp = Math.min(u.maxhp, u.maxhp * ratio);
    }
  };
  const atBase = (u) => Math.abs(u.x) > 82 && Math.sign(u.x) === (u.team === 0 ? -1 : 1);
  function give(u, g) { if (u && u.type === 'hero') u.gold = (u.gold || 0) + g; }
  function buy(u, id) {
    const x = BY[id]; u.items = u.items || [];
    if (!x || (u.gold || 0) < x.cost || u.items.length >= MAXI) return false;
    u.gold -= x.cost; u.items.push(id); heroStats(u); return true;
  }
  function sell(u, idx) {
    const id = (u.items || [])[idx]; if (!id) return;
    u.items.splice(idx, 1); u.gold += Math.floor(BY[id].cost * 0.6); heroStats(u);
  }
  window.econ = { buy, sell, give };

  // 골드 지급: 처치 시
  const _kill = killUnit;
  killUnit = function (u, killer) {
    const was = u.dead;
    _kill(u, killer);
    if (was || !u.dead || !killer) return;
    let g = 0;
    if (u.type === 'minion') g = u.team === 2 ? (u.mtype === 'dragon' ? 0 : u.mtype === 'golem' ? 110 : 45) : (u.mtype === 'siege' ? 60 : 20);
    else if (u.type === 'hero') g = 300;
    else if (u.type === 'structure') g = u.kind === 'core' ? 0 : 150;
    if (killer.type === 'hero') give(killer, g);
    if (u.mtype === 'colossus' && killer.team !== 2) {
      G.bless = G.bless || [0, 0]; G.bless[killer.team] = G.time + 90;
      for (const h of G.units) if (h.type === 'hero' && h.team === killer.team) { give(h, 300); if (!h.dead) h.hp = h.maxhp; heroStats(h); }
      pushFeed(CONFIG.TEAM_NAMES[killer.team] + ' slew the Ancient Colossus', '#d08aff');
      if (killer.team === G.player.team) notice('Colossus slain! +30 Attack for 90 seconds');
    }
    if (u.mtype === 'dragon' && killer.team !== 2) { G.drake = G.drake || [0, 0]; G.drake[killer.team]++; for (const h of G.units) if (h.type === 'hero' && h.team === killer.team) { give(h, 220); heroStats(h); } if (killer.team === G.player.team) notice('Drake slain! Team gains +8 Attack, +60 Health (stacks)'); }
    if (u.type === 'structure' && killer.team !== undefined) for (const h of G.units) if (h.type === 'hero' && h.team === killer.team && h !== killer) give(h, 60);
  };

  // 매 프레임: 기본 수입, 봇 구매, 귀환 진행
  const BOTBUY = { Marksman: ['cord', 'gauntlet', 'lens', 'treads', 'anvil', 'spurs'], Tank: ['plate', 'heart', 'aegis', 'idol', 'treads', 'anvil'] };
  const _cu = updateCamps;
  updateCamps = function (dt) {
    _cu(dt);
    if (G.bless) for (const t of [0, 1]) if (G.bless[t] && G.bless[t] <= G.time) { G.bless[t] = 0; for (const h of G.units) if (h.type === 'hero' && h.team === t) heroStats(h); }
    for (const h of G.units) {
      if (h.type !== 'hero') continue;
      if (h.gold === undefined) { h.gold = 500; h.items = []; }
      if (!h.dead) h.gold += 2.2 * dt;
      if (h.bot && (h.dead || atBase(h)) && h.items.length < MAXI) {
        const list = BOTBUY[HEROES[h.heroId].role] || BOTBUY.Tank;
        for (const id of list) { if (h.items.indexOf(id) < 0 && h.gold >= BY[id].cost) { buy(h, id); break; } }
      }
      const r = h.recall;
      if (r) {
        const moved = Math.hypot(h.x - r.x, h.z - r.z) > 0.6;
        if (h.dead || moved || h.lastHit > r.t0 || h.stun > G.time) { h.recall = null; if (h.isPlayer) notice('Recall canceled'); }
        else if (G.time - r.t0 >= 5) {
          h.recall = null; addFx('ring', h.x, h.y + 0.2, h.z, 3, 0x7dd0ff, 0.5);
          placeAtBase(h, h.floor); h.hp = h.maxhp; h.nav = null;
          addFx('ring', h.x, h.y + 0.2, h.z, 3, 0x7dd0ff, 0.5);
          if (h.mesh) h.mesh.position.set(h.x, h.y, h.z);
        } else if (h.isPlayer) { const l = $('recallbar'); if (l) { l.style.display = 'block'; l.firstChild.style.width = ((G.time - r.t0) / 5 * 100) + '%'; } }
      }
      if (h.isPlayer && !h.recall) { const l = $('recallbar'); if (l) l.style.display = 'none'; }
    }
  };

  // UI
  const css = document.createElement('style');
  css.textContent = `#goldbox{position:absolute;left:20px;bottom:150px;font:15px SpireBody,sans-serif;color:#ffd869;text-shadow:0 1px 2px #000;display:flex;gap:6px;align-items:center}
#goldbox .it{width:26px;height:26px;border:1px solid #6b5a30;background:#10162c;display:inline-block}
#recallbar{display:none;position:absolute;left:50%;bottom:170px;transform:translateX(-50%);width:220px;height:12px;border:2px solid #b8923a;background:#0a1020}
#recallbar i{display:block;height:100%;width:0;background:linear-gradient(#7dd0ff,#3a78d0)}
#recallbar span{position:absolute;top:-20px;left:0;right:0;text-align:center;font:12px SpireBody,sans-serif;color:#cfe8ff}
#shop{display:none;position:fixed;inset:0;background:#000a;z-index:30;align-items:center;justify-content:center}
#shop .win{width:760px;max-height:560px;overflow:auto;background:#0f1530;border:3px solid #b8923a;padding:16px;color:#e8dcb8;font-family:SpireBody,sans-serif}
#shop h2{margin:0 0 10px;font:22px SpireDeco,serif;color:#ffd869;display:flex;justify-content:space-between}
#shop .grid{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
#shop .card{border:1px solid #6b5a30;background:#141b3a;padding:8px;text-align:center;cursor:pointer;font-size:12px}
#shop .card:hover{border-color:#ffd869}#shop .card.no{opacity:.45}
#shop .ic{width:52px;height:52px;margin:0 auto 6px;border:2px solid #b8923a;display:flex;align-items:center;justify-content:center;font:22px SpireDisplay,serif;color:#fff}
#shop .own{margin-top:12px;display:flex;gap:8px;align-items:center}
#shop .own .it{width:44px;height:44px;border:2px solid #6b5a30;display:flex;align-items:center;justify-content:center;cursor:pointer;color:#fff;font:18px SpireDisplay,serif}
#shop small{display:block;color:#9fb0d8;margin-top:6px}`;
  document.head.appendChild(css);
  const hudEl = document.getElementById('hud');
  const gb = document.createElement('div'); gb.id = 'goldbox'; hudEl.appendChild(gb);
  const rb = document.createElement('div'); rb.id = 'recallbar'; rb.innerHTML = '<i></i><span>Recalling…</span>'; hudEl.appendChild(rb);
  const shop = document.createElement('div'); shop.id = 'shop'; document.body.appendChild(shop);
  const col = (h) => 'hsl(' + h + ',55%,32%)';
  function drawOwned(u) { return (u.items || []).map((id, i) => '<div class="it" data-s="' + i + '" style="background:' + col(BY[id].hue) + '" title="' + BY[id].name + ' (click to sell)">' + BY[id].name[0] + '</div>').join('') || '<small>No items yet</small>'; }
  function render() {
    const P = G.player;
    shop.innerHTML = '<div class="win"><h2><span>SHOP</span><span>Gold ' + Math.floor(P.gold || 0) + '</span></h2><div class="grid">' +
      ITEMS.map((x) => '<div class="card' + ((P.gold || 0) < x.cost ? ' no' : '') + '" data-i="' + x.id + '"><div class="ic" style="background:' + col(x.hue) + '">' + x.name[0] + '</div><b>' + x.name + '</b><small>' + x.d + '</small><div style="color:#ffd869;margin-top:4px">' + x.cost + 'g</div></div>').join('') +
      '</div><div class="own"><b>Items (' + (P.items || []).length + '/' + MAXI + ')</b>' + drawOwned(P) + '</div><small>V: close · click an item to buy · click owned item to sell (60%) · Shop works at your base</small></div>';
    shop.querySelectorAll('.card').forEach((c) => c.addEventListener('click', () => {
      if (!(atBase(P) || P.dead)) { notice('Return to your base to shop (B: recall)'); return; }
      if (!buy(P, c.dataset.i)) notice('Not enough gold or inventory full'); render();
    }));
    shop.querySelectorAll('.own .it').forEach((c) => c.addEventListener('click', () => { sell(P, +c.dataset.s); render(); }));
  }
  function toggleShop(force) {
    const on = force !== undefined ? force : shop.style.display !== 'flex';
    if (on && NET.role === 'guest') { notice('Shop is only available in practice / host games for now'); return; }
    shop.style.display = on ? 'flex' : 'none';
    if (on) { render(); if (document.exitPointerLock) document.exitPointerLock(); } else lockPointer();
  }
  window.addEventListener('keydown', (e) => {
    if (!G.started || e.repeat) return;
    const t = e.target && e.target.tagName; if (t === 'INPUT') return;
    if (e.code === 'KeyV') toggleShop();
    if (e.code === 'KeyB' && G.player && !G.player.dead && NET.role !== 'guest') {
      const P = G.player; if (atBase(P)) { notice('You are already at your base'); return; }
      P.recall = { t0: G.time, x: P.x, z: P.z }; notice('Recalling… stand still for 5 seconds');
    }
    if (e.code === 'Escape' && shop.style.display === 'flex') shop.style.display = 'none';
  });
  const _uh = updateHud;
  updateHud = function () {
    _uh();
    const P = G.player; if (!P) return;
    gb.innerHTML = 'Gold ' + Math.floor(P.gold || 0) + ' ' + (P.items || []).map((id) => '<span class="it" style="background:' + col(BY[id].hue) + '" title="' + BY[id].name + '"></span>').join('');
  };
})();
// Tab 스코어보드 (누르고 있는 동안)
(function () {
  const st = document.createElement('style');
  st.textContent = `#sb{display:none;position:fixed;left:50%;top:90px;transform:translateX(-50%);width:640px;background:#0b1020ee;border:2px solid #b8923a;color:#e8dcb8;font:13px SpireBody,sans-serif;z-index:20;padding:10px}
#sb table{width:100%;border-collapse:collapse}#sb th{color:#ffd869;text-align:left;border-bottom:1px solid #4a3d22;padding:3px 6px;font-weight:normal}
#sb td{padding:4px 6px}#sb tr.me td{background:#1c2650}#sb .t0{color:#7db4ff}#sb .t1{color:#ff8a8a}
#sb .pp{display:inline-block;width:26px;height:26px;border:1px solid #6b5a30;background-size:cover;vertical-align:middle;margin-right:6px}`;
  document.head.appendChild(st);
  const sb = document.createElement('div'); sb.id = 'sb'; document.body.appendChild(sb);
  function draw() {
    const hs = G.units.filter((u) => u.type === 'hero').sort((a, b) => a.team - b.team);
    sb.innerHTML = '<table><tr><th>Champion</th><th>Name</th><th>Lv</th><th>K / D</th><th>Gold</th><th>Items</th></tr>' + hs.map((h) =>
      '<tr class="' + (h === G.player ? 'me' : '') + '"><td class="t' + h.team + '"><span class="pp" style="background-image:url(' + heroPt(h.heroId) + ')"></span>' + HEROES[h.heroId].name + '</td><td>' + h.name + '</td><td>' + h.level + '</td><td>' + h.kills + ' / ' + h.deaths + '</td><td>' + Math.floor(h.gold || 0) + '</td><td>' + (h.items || []).length + '</td></tr>').join('') + '</table>';
  }
  let timer = null;
  window.addEventListener('keydown', (e) => { if (e.code === 'Tab' && G.started) { e.preventDefault(); if (!timer) { draw(); sb.style.display = 'block'; timer = setInterval(draw, 400); } } });
  window.addEventListener('keyup', (e) => { if (e.code === 'Tab') { sb.style.display = 'none'; clearInterval(timer); timer = null; } });
})();
