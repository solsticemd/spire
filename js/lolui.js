// 롤 클라이언트풍 시작 화면 (요소 id는 그대로 두고 배치만 바꾼다)
(function () {
  const $ = (i) => document.getElementById(i);
  const card = document.querySelector('#start .card');
  if (!card || typeof HEROES === "undefined") return;
  const logo = card.querySelector('.logobox');
  const nav = document.createElement('div'); nav.id = 'lnav';
  nav.innerHTML = '<div class="lnlogo"></div><div id="lnGo"></div><div class="ltab on">플레이</div><div class="ltab" id="lnCodex">영웅 도감</div><div id="lnR"></div>';
  card.appendChild(nav);
  if (logo) nav.querySelector('.lnlogo').appendChild(logo.firstElementChild || logo);
  nav.querySelector('#lnGo').appendChild($('go'));
  nav.querySelector('#lnR').appendChild($('acct'));
  $('lnCodex').onclick = () => $('codexBtn').click();

  const left = document.createElement('div'); left.id = 'lleft';
  left.innerHTML = '<h3>게임 모드</h3>';
  left.appendChild($('modes'));
  const h2 = document.createElement('h3'); h2.textContent = '소환사 주문 · 조작'; left.appendChild(h2);
  left.appendChild($('ctlrow'));
  const h3 = document.createElement('h3'); h3.textContent = '온라인 대전'; left.appendChild(h3);
  left.appendChild($('online')); left.appendChild($('lobbyMsg'));
  card.appendChild(left);

  const ids = Object.keys(HEROES);
  const show = document.createElement('div'); show.id = 'lshow';
  show.innerHTML = '<div class="lring"><i id="lbig"></i></div><div class="lname"><small id="lrole"></small><h2 id="lname"></h2><span id="ltitle"></span></div><div id="lstrip"></div>';
  show.appendChild($('hdetail') || document.createElement('div'));
  card.appendChild(show);

  const right = document.createElement('div'); right.id = 'lright';
  right.innerHTML = '<h3>챔피언 선택</h3>'; right.appendChild($('heroes')); card.appendChild(right);
  card.appendChild($('team'));

  const img = (id) => 'img/big_' + id + '.jpg';
  const sm = (id) => { try { return heroPt(id); } catch (e) { return 'img/pt_' + id + '.jpg'; } };
  let cur = null;
  function showHero(id) {
    const h = HEROES[id]; if (!h) return; cur = id;
    const big = $('lbig');
    big.style.backgroundImage = 'url(' + img(id) + '),url(' + sm(id) + ')';
    $('lname').textContent = h.name; $('ltitle').textContent = h.title;
    $('lrole').textContent = roleKo(h.role);
    const i = ids.indexOf(id), strip = $('lstrip'); strip.innerHTML = '';
    for (let d = -4; d <= 4; d++) {
      const k = ids[(i + d + ids.length) % ids.length];
      const t = document.createElement('i'); t.style.backgroundImage = 'url(' + sm(k) + ')';
      if (d === 0) t.className = 'on';
      t.onclick = () => { const tile = document.querySelector('#heroes .ht[data-id="' + k + '"]'); if (tile) tile.click(); else showHero(k); };
      strip.appendChild(t);
    }
  }
  const prev = window.onHeroChosen;
  window.onHeroChosen = (id) => { if (prev) prev(id); showHero(id); };
  showHero(ids[Math.floor(Math.random() * ids.length)]);
})();

// 위에서 내려다보는 시점에 맞게 영웅과 미니언을 키워서 보이게 한다 (충돌 크기는 그대로)
(function () {
  if (typeof heroMesh === 'function') { const _h = heroMesh; heroMesh = function () { const g = _h.apply(this, arguments); if (g) g.scale.multiplyScalar(1.5); return g; }; }
  if (typeof minionMesh === 'function') { const _m = minionMesh; minionMesh = function (type) { const g = _m.apply(this, arguments); if (g && !(MINIONS[type] && MINIONS[type].neutral)) g.scale.multiplyScalar(1.35); return g; }; }
})();
