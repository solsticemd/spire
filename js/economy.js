// 골드, 아이템 상점(V), 귀환(B). 연습/방장 모드에서 동작한다. 이름과 아이콘은 자체 제작.
(function () {
  // 롤 구조: 기본(재료) -> 서사급 -> 전설급 조합. 이름/아이콘은 자체 제작, 수치는 롤 상점 비율 기준.
  const ITEMS = [
    { id: 'gauntlet', name: '강철 장갑', cost: 350, ad: 10, hue: 20, tier: 0, d: '공격력 +10' },
    { id: 'dagger', name: '속사 단검', cost: 300, asp: 0.12, hue: 50, tier: 0, d: '공격 속도 +12%' },
    { id: 'plate', name: '삼베 갑옷', cost: 300, armor: 15, hue: 210, tier: 0, d: '방어력 +15' },
    { id: 'ruby', name: '붉은 결정', cost: 400, hp: 150, hue: 350, tier: 0, d: '체력 +150' },
    { id: 'bfsword', name: '거대 검', cost: 1300, ad: 40, hue: 5, tier: 0, d: '공격력 +40' },
    { id: 'boots', name: '신발', cost: 300, spd: 0.32, hue: 120, tier: 0, boot: 1, d: '이동 속도 +25' },
    { id: 'vest', name: '사슬 갑옷', cost: 800, armor: 40, hue: 200, tier: 1, from: ['plate', 'plate'], d: '방어력 +40' },
    { id: 'belt', name: '거인의 허리띠', cost: 900, hp: 350, hue: 340, tier: 1, from: ['ruby'], d: '체력 +350' },
    { id: 'bow', name: '곡궁', cost: 700, asp: 0.25, hue: 55, tier: 1, from: ['dagger', 'dagger'], d: '공격 속도 +25%' },
    { id: 'anvil', name: '거인의 모루', cost: 1050, ad: 25, hp: 200, hue: 15, tier: 1, from: ['gauntlet', 'ruby'], d: '공격력 +25, 체력 +200' },
    { id: 'lens', name: '폭풍소환 렌즈', cost: 1000, ad: 15, asp: 0.25, hue: 270, tier: 1, from: ['gauntlet', 'dagger'], d: '공격력 +15, 공속 +25%' },
    { id: 'swift', name: '질풍의 신발', cost: 900, spd: 0.62, hue: 150, tier: 2, from: ['boots'], boot: 1, d: '이동 속도 +45' },
    { id: 'rage', name: '광전사의 신발', cost: 1100, spd: 0.45, asp: 0.35, hue: 25, tier: 2, from: ['boots', 'dagger'], boot: 1, d: '이동 +35, 공격 속도 +35%' },
    { id: 'guard', name: '수호의 신발', cost: 1100, spd: 0.45, armor: 25, hue: 190, tier: 2, from: ['boots', 'plate'], boot: 1, d: '이동 +35, 방어력 +25' },
    { id: 'edge', name: '무한의 칼날', cost: 3400, ad: 75, asp: 0.15, hue: 0, tier: 3, from: ['bfsword', 'lens'], d: '공격력 +75, 공속 +15%' },
    { id: 'thirst', name: '흡혈의 대검', cost: 3200, ad: 70, ls: 0.15, hue: 345, tier: 3, from: ['bfsword', 'anvil'], d: '공격력 +70, 생명력 흡수 15%' },
    { id: 'storm', name: '폭풍의 활', cost: 2900, ad: 45, asp: 0.55, hue: 285, tier: 3, from: ['bow', 'lens'], d: '공격력 +45, 공속 +55%' },
    { id: 'warmog', name: '전사의 갑주', cost: 3000, hp: 900, hue: 130, tier: 3, from: ['belt', 'belt'], d: '체력 +900' },
    { id: 'thorn', name: '가시 조끼', cost: 2700, armor: 70, hp: 350, hue: 175, tier: 3, from: ['vest', 'belt'], d: '방어력 +70, 체력 +350' },
    { id: 'titan', name: '거신의 심장', cost: 3100, armor: 50, hp: 550, ad: 20, hue: 95, tier: 3, from: ['vest', 'anvil'], d: '방어력 +50, 체력 +550, 공격력 +20' },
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
      let ad = 0, hp = 0, ar = 0, sp = 0, as = 0; u.ls = 0;
      for (const id of it) { const x = BY[id]; ad += x.ad || 0; hp += x.hp || 0; ar += x.armor || 0; sp += x.spd || 0; as += x.asp || 0; u.ls += x.ls || 0; }
      u.ad += ad; u.maxhp += hp; u.armor += ar; u.baseSpeed += sp; u.as *= 1 + as;
      u.hp = Math.min(u.maxhp, u.maxhp * ratio);
    }
  };
  const atBase = (u) => Math.hypot(u.x - BASE_POS[u.team].x, u.z - BASE_POS[u.team].z) < 20;
  function give(u, g) { if (u && u.type === 'hero') u.gold = (u.gold || 0) + g; }
  function priceFor(u, x) {
    let c = x.cost; const pool = (u.items || []).slice();
    if (x.from) for (const f of x.from) { const i = pool.indexOf(f); if (i >= 0) { pool.splice(i, 1); c -= BY[f].cost; } }
    return c;
  }
  function buy(u, id) {
    const x = BY[id]; u.items = u.items || [];
    if (!x) return false;
    const c = priceFor(u, x);
    if ((u.gold || 0) < c) return false;
    if (x.boot && u.items.some((i) => BY[i].boot && BY[i].tier >= x.tier && !(x.from && x.from.indexOf(i) >= 0))) return false; // 신발은 하나만
    const left = u.items.slice();
    if (x.from) for (const f of x.from) { const i = left.indexOf(f); if (i >= 0) left.splice(i, 1); }
    if (left.length >= MAXI) return false;
    u.gold -= c; u.items = left; u.items.push(id); heroStats(u); return true;
  }
  function sell(u, idx) {
    const id = (u.items || [])[idx]; if (!id) return;
    u.items.splice(idx, 1); u.gold += Math.floor(BY[id].cost * 0.7); heroStats(u);
  }
  window.econ = { buy, sell, give };
  const _dd = dealDamage;
  dealDamage = function (src, tgt, amount, opts) {
    const r = _dd(src, tgt, amount, opts);
    if (r > 0 && src && src.type === 'hero' && src.ls && !src.dead) src.hp = Math.min(src.maxhp, src.hp + r * src.ls * ((opts && opts.basic) ? 1 : 0.4));
    return r;
  };

  // 골드 지급: 처치 시
  const _kill = killUnit;
  killUnit = function (u, killer) {
    const was = u.dead;
    _kill(u, killer);
    if (was || !u.dead || !killer) return;
    let g = 0;
    if (u.type === 'minion') g = u.team === 2 ? (u.mtype === 'dragon' ? 0 : u.mtype === 'golem' ? 110 : 45) : (u.mtype === 'siege' ? 60 : u.mtype === 'ranged' ? 14 : 21);
    else if (u.type === 'hero') g = 300;
    else if (u.type === 'structure') g = u.kind === 'core' ? 0 : u.kind === 'inhib' ? 50 : 250;
    if (killer.type === 'hero') give(killer, g);
    if (u.mtype === 'colossus' && killer.team !== 2) {
      G.bless = G.bless || [0, 0]; G.bless[killer.team] = G.time + 90;
      for (const h of G.units) if (h.type === 'hero' && h.team === killer.team) { give(h, 300); if (!h.dead) h.hp = h.maxhp; heroStats(h); }
      pushFeed(CONFIG.TEAM_NAMES[killer.team] + ' 고대 거신 처치', '#d08aff');
      if (killer.team === G.player.team) notice('고대 거신 처치! 90초간 공격력 +30');
    }
    if (u.mtype === 'dragon' && killer.team !== 2) { G.drake = G.drake || [0, 0]; G.drake[killer.team]++; for (const h of G.units) if (h.type === 'hero' && h.team === killer.team) { give(h, 220); heroStats(h); } if (killer.team === G.player.team) notice('드레이크 처치! 팀 공격력 +8, 체력 +60 (중첩)'); }
    if (u.type === 'structure' && killer.team !== undefined) for (const h of G.units) if (h.type === 'hero' && h.team === killer.team && h !== killer) give(h, 60);
  };

  // 매 프레임: 기본 수입, 봇 구매, 귀환 진행
  const BOTBUY = { Marksman: ['boots', 'dagger', 'gauntlet', 'bow', 'lens', 'rage', 'storm', 'edge', 'thirst'], Tank: ['boots', 'plate', 'ruby', 'vest', 'belt', 'guard', 'warmog', 'thorn', 'titan'] };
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
        for (const id of list) { h._b = h._b || {}; if (!h._b[id] && h.gold >= priceFor(h, BY[id])) { if (buy(h, id)) { h._b[id] = 1; break; } h._b[id] = 1; } }
      }
      const r = h.recall;
      if (r) {
        const moved = Math.hypot(h.x - r.x, h.z - r.z) > 0.6;
        if (h.dead || moved || h.lastHit > r.t0 || h.stun > G.time) { h.recall = null; if (h.isPlayer) notice('귀환 취소'); }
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
  const rb = document.createElement('div'); rb.id = 'recallbar'; rb.innerHTML = '<i></i><span>귀환 중…</span>'; hudEl.appendChild(rb);
  const shop = document.createElement('div'); shop.id = 'shop'; document.body.appendChild(shop);
  const col = (h) => 'hsl(' + h + ',55%,32%)';
  function drawOwned(u) { return (u.items || []).map((id, i) => '<div class="it" data-s="' + i + '" style="background:' + col(BY[id].hue) + '" title="' + BY[id].name + ' (클릭하여 판매)">' + BY[id].name[0] + '</div>').join('') || '<small>아이템 없음</small>'; }
  function render() {
    const P = G.player;
    shop.innerHTML = '<div class="win"><h2><span>상점</span><span>골드 ' + Math.floor(P.gold || 0) + '</span></h2><div class="grid">' +
      ITEMS.map((x) => '<div class="card' + ((P.gold || 0) < priceFor(P, x) ? ' no' : '') + '" data-i="' + x.id + '"><div class="ic" style="background:' + col(x.hue) + '">' + x.name[0] + '</div><b>' + x.name + '</b><small>' + x.d + '</small><div style="color:#ffd869;margin-top:4px">' + priceFor(P, x) + '골드' + (x.from ? ' <span style="color:#9fb0d8">(조합 ' + x.cost + ')</span>' : '') + '</div>' + (x.from ? '<small>재료: ' + x.from.map((f) => BY[f].name).join(' + ') + '</small>' : '') + '</div>').join('') +
      '</div><div class="own"><b>아이템 (' + (P.items || []).length + '/' + MAXI + ')</b>' + drawOwned(P) + '</div><small>V: 닫기 · 아이템 클릭: 구매 · 보유 아이템 클릭: 판매(70%) · 기지에서만 이용 가능</small></div>';
    shop.querySelectorAll('.card').forEach((c) => c.addEventListener('click', () => {
      if (!(atBase(P) || P.dead)) { notice('상점은 기지에서만 이용할 수 있어요 (B: 귀환)'); return; }
      if (!buy(P, c.dataset.i)) notice('골드가 부족하거나 가방이 가득 찼습니다'); render();
    }));
    shop.querySelectorAll('.own .it').forEach((c) => c.addEventListener('click', () => { sell(P, +c.dataset.s); render(); }));
  }
  function toggleShop(force) {
    const on = force !== undefined ? force : shop.style.display !== 'flex';
    if (on && NET.role === 'guest') { notice('상점은 연습·방장 게임에서만 쓸 수 있어요'); return; }
    shop.style.display = on ? 'flex' : 'none';
    if (on) { render(); if (document.exitPointerLock) document.exitPointerLock(); } else lockPointer();
  }
  window.addEventListener('keydown', (e) => {
    if (!G.started || e.repeat) return;
    const t = e.target && e.target.tagName; if (t === 'INPUT') return;
    if (e.code === 'KeyV') toggleShop();
    if (e.code === 'KeyB' && G.player && !G.player.dead && NET.role !== 'guest') {
      const P = G.player; if (atBase(P)) { notice('이미 기지에 있습니다'); return; }
      P.recall = { t0: G.time, x: P.x, z: P.z }; notice('귀환 중… 5초간 가만히 서 계세요');
    }
    if (e.code === 'Escape' && shop.style.display === 'flex') shop.style.display = 'none';
  });
  const _uh = updateHud;
  updateHud = function () {
    _uh();
    const P = G.player; if (!P) return;
    gb.innerHTML = '골드 ' + Math.floor(P.gold || 0) + ' ' + (P.items || []).map((id) => '<span class="it" style="background:' + col(BY[id].hue) + '" title="' + BY[id].name + '"></span>').join('');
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
    sb.innerHTML = '<table><tr><th>챔피언</th><th>이름</th><th>레벨</th><th>킬 / 데스</th><th>골드</th><th>아이템</th></tr>' + hs.map((h) =>
      '<tr class="' + (h === G.player ? 'me' : '') + '"><td class="t' + h.team + '"><span class="pp" style="background-image:url(' + heroPt(h.heroId) + ')"></span>' + HEROES[h.heroId].name + '</td><td>' + h.name + '</td><td>' + h.level + '</td><td>' + h.kills + ' / ' + h.deaths + '</td><td>' + Math.floor(h.gold || 0) + '</td><td>' + (h.items || []).length + '</td></tr>').join('') + '</table>';
  }
  let timer = null;
  window.addEventListener('keydown', (e) => { if (e.code === 'Tab' && G.started) { e.preventDefault(); if (!timer) { draw(); sb.style.display = 'block'; timer = setInterval(draw, 400); } } });
  window.addEventListener('keyup', (e) => { if (e.code === 'Tab') { sb.style.display = 'none'; clearInterval(timer); timer = null; } });
})();
