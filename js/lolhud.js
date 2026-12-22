// 롤식 HUD 배치: 우상단 KDA/CS/시간 패널, 스킬바 오른쪽 아이템 6칸(2x3)+골드, 좌상단 도움말 축소
(function () {
  const st = document.createElement('style');
  st.textContent = `
#goldbox{display:none!important}
#itemgrid{position:absolute;left:50%;bottom:34px;transform:translateX(262px);display:grid;grid-template-columns:repeat(3,38px);gap:3px}
#itemgrid i{width:38px;height:38px;border:1px solid #8a7a4a;background:#0a0f1e;display:flex;align-items:center;justify-content:center;font:16px SpireDisplay,serif;color:#fff;box-shadow:inset 0 0 6px #000}
#goldbox .it{display:none!important}
#goldtxt{position:absolute;left:50%;bottom:8px;transform:translateX(262px);color:#f2d37a;font:bold 14px SpireBody,sans-serif;text-shadow:0 1px 2px #000;background:#0a0f1ecc;border:1px solid #8a7a4a;padding:1px 8px;border-radius:3px}
#kda{position:absolute;right:14px;top:8px;display:flex;gap:14px;align-items:center;background:linear-gradient(#141c33ee,#0a0f1eee);border:1px solid #8a7a4a;border-radius:4px;padding:4px 12px;color:#e8dcb8;font:14px SpireBody,sans-serif;pointer-events:none}
#kda b{color:#f2d37a}
#sTime{font-size:17px}
#help{top:auto!important;bottom:150px;left:16px;opacity:.55}
`;
  document.head.appendChild(st);
  const hud = document.getElementById('hud');
  const kda = document.createElement('div'); kda.id = 'kda'; hud.appendChild(kda);
  const ig = document.createElement('div'); ig.id = 'itemgrid'; hud.appendChild(ig);
  const gt = document.createElement('div'); gt.id = 'goldtxt'; hud.appendChild(gt);
  const hue = (id) => { const x = window.ITEMS && window.ITEMS.find((i) => i.id === id); return x ? x : null; };
  const _uh = updateHud;
  updateHud = function () {
    _uh();
    const P = G.player; if (!P) return;
    const m = Math.floor(G.time / 60), s = Math.floor(G.time % 60);
    kda.innerHTML = '<span><b>' + P.kills + '</b> / ' + P.deaths + ' / ' + (P.assists || 0) + '</span><span>CS <b>' + (P.cs || 0) + '</b></span><span>' + m + ':' + (s < 10 ? '0' : '') + s + '</span>';
    let h = '';
    for (let i = 0; i < 6; i++) {
      const x = hue((P.items || [])[i]);
      h += x ? '<i title="' + x.name + '" style="background:hsl(' + x.hue + ',55%,32%)">' + x.name[0] + '</i>' : '<i></i>';
    }
    if (ig.dataset.k !== h) { ig.innerHTML = h; ig.dataset.k = h; }
    const g = $('goldtxt'); if (g) g.textContent = '● ' + Math.floor(P.gold || 0);
  };
  // CS, 어시스트 집계
  const _k = killUnit;
  killUnit = function (u, killer) {
    const was = u.dead; _k(u, killer);
    if (was || !u.dead || !killer || killer.type !== 'hero') return;
    if (u.type === 'minion') killer.cs = (killer.cs || 0) + 1;
  };
})();

// 스킬 툴팁: 이름, 키, 재사용 대기시간, 설명 (롤)
(function () {
  const st = document.createElement('style');
  st.textContent = `#sktip{position:fixed;display:none;width:260px;z-index:25;pointer-events:none;background:linear-gradient(#141c33f5,#090d1af5);border:1px solid #8a7a4a;box-shadow:0 0 0 2px #0a0f1e,0 6px 18px #000c;padding:10px 12px;color:#cfd6ea;font:12px/1.5 SpireBody,sans-serif}
#sktip h4{margin:0 0 2px;color:#f2d37a;font:bold 15px SpireBody,sans-serif}#sktip .m{color:#7d8bb0;margin-bottom:6px}#sktip b{color:#ffd869;font-weight:600}
#skills .sk{pointer-events:auto}`;
  document.head.appendChild(st);
  const tip = document.createElement('div'); tip.id = 'sktip'; document.body.appendChild(tip);
  const KN = { Q: 'Q', E: 'W', Shift: 'E', F: 'R' };
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest && e.target.closest('.sk'); if (!el || !G.player) { tip.style.display = 'none'; return; }
    const k = el.id.slice(2), s = HEROES[G.player.heroId].skills[k]; if (!s) return;
    const d = (window.CODEX_DESC && window.CODEX_DESC[s.id]) || '';
    const st = [];
    if (s.cd) st.push('재사용 대기시간 <b>' + s.cd + '초</b>'); if (s.range) st.push('사거리 <b>' + s.range + '</b>');
    if (s.dmg) st.push('피해량 <b>' + s.dmg + '</b>'); if (s.stun) st.push('기절 <b>' + s.stun + '초</b>'); if (s.root) st.push('속박 <b>' + s.root + '초</b>');
    tip.innerHTML = '<h4>' + s.name + ' <small style="color:#9fb0d8">[' + KN[k] + ']</small></h4><div class="m">' + (k === 'F' ? '궁극기' : '일반 스킬') + ' · 랭크 ' + G.player.rank[k] + '/3</div>' + d + '<div style="margin-top:6px">' + st.join(' · ') + '</div>';
    const r = el.getBoundingClientRect(); tip.style.display = 'block';
    tip.style.left = Math.max(8, Math.min(innerWidth - 270, r.left + r.width / 2 - 130)) + 'px'; tip.style.top = (r.top - tip.offsetHeight - 10) + 'px';
  });
})();
