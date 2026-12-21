// 도감(Codex): 영웅과 스킬을 상점 화면 같은 3단 패널로 보여준다.
(function () {
  const DESC = window.CODEX_DESC = {
    netTrap: 'Set a hidden net on the ground. The first enemy to step on it is rooted and takes damage.',
    smoke: 'Throw a smoke bomb that blocks enemy vision inside its radius for a few seconds.',
    grapple: 'Fire a grapple hook at a ledge and pull yourself up to a higher floor.',
    pierce: 'Ultimate. A long piercing round that damages every enemy along its line, even through walls.',
    wall: 'Raise a steel wall in front of you. Blocks enemy movement and shots for a short time.',
    cone: 'Swing the hammer in a wide arc. Damages and stuns every enemy in front of you.',
    dash: 'Charge forward, knocking enemies aside and dealing damage.',
    floorBreak: 'Ultimate. Smash the floor beneath you, damaging and stunning everything nearby and dropping foes a level.',
    highGround: 'Passive. Deals bonus damage to targets standing below you.',
    weight: 'Passive. Falling from height charges a shockwave that hits nearby enemies on landing.',
  };
  const hues = { Q: 200, E: 150, Shift: 40, F: 330 };
  let cur = null, cat = 'all';
  function entries() {
    const out = [];
    for (const hid of Object.keys(HEROES)) {
      const h = HEROES[hid];
      out.push({ kind: 'hero', hero: h.name, cls: h.role, name: h.passive.name, key: 'PASSIVE', id: h.passive.id, hue: 270, text: DESC[h.passive.id] || h.passive.desc, stats: [['Class', h.role], ['Bonus', h.passive.desc]] });
      for (const k of ['Q', 'E', 'Shift', 'F']) {
        const s = h.skills[k]; const st = [['Hero', h.name], ['Key', k + (k === 'F' ? ' (Lv 6)' : '')]];
        if (s.cd) st.push(['Cooldown', s.cd + 's']); if (s.range) st.push(['Range', s.range + 'm']); if (s.dmg) st.push(['Damage', s.dmg]);
        if (s.stun) st.push(['Stun', s.stun + 's']); if (s.root) st.push(['Root', s.root + 's']); if (s.radius) st.push(['Radius', s.radius + 'm']);
        out.push({ kind: 'skill', hero: h.name, cls: h.role, name: s.name, key: k, id: s.id, hue: hues[k], text: DESC[s.id] || '', stats: st });
      }
    }
    return out;
  }
  function icon(e) { let u = ''; try { u = skillIcon(e.id, e.hue); } catch (x) { /* 아이콘 없이도 표시 */ } return u; }
  function render() {
    const root = document.getElementById('codex'); const all = entries();
    const cats = ['all', ...new Set(all.map((e) => e.hero))];
    const list = all.filter((e) => cat === 'all' || e.hero === cat);
    if (!cur || !list.includes(cur)) cur = list[0];
    root.querySelector('.cx-cats').innerHTML = cats.map((c) => '<button data-c="' + c + '" class="' + (c === cat ? 'on' : '') + '">' + (c === 'all' ? 'All Abilities' : c) + '</button>').join('');
    root.querySelector('.cx-grid').innerHTML = list.map((e, i) => '<div class="cx-it' + (e === cur ? ' sel' : '') + '" data-i="' + i + '"><i style="background-image:url(' + icon(e) + ')"></i><b>' + e.name + '</b><span>' + e.hero + ' · ' + e.key + '</span></div>').join('');
    const d = root.querySelector('.cx-det');
    d.innerHTML = '<div class="cx-hd"><i style="background-image:url(' + icon(cur) + ')"></i><div><b>' + cur.name + '</b><span>' + cur.hero + ' · ' + cur.key + '</span></div></div>' +
      '<p>' + cur.text + '</p><div class="cx-st">' + cur.stats.map((s) => '<div><u>' + s[0] + '</u><em>' + s[1] + '</em></div>').join('') + '</div>';
    root.querySelectorAll('.cx-cats button').forEach((b) => b.onclick = () => { cat = b.dataset.c; render(); });
    root.querySelectorAll('.cx-it').forEach((el) => el.onclick = () => { cur = list[+el.dataset.i]; render(); });
  }
  window.openCodex = function () { document.getElementById('codex').style.display = 'flex'; render(); };
  window.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('codexBtn'), c = document.getElementById('codex');
    if (b) b.addEventListener('click', window.openCodex);
    if (c) c.querySelector('.cx-x').addEventListener('click', () => { c.style.display = 'none'; });
    if (/showcodex/.test(location.search)) { document.getElementById('start').style.display = 'none'; document.getElementById('auth').style.display = 'none'; setTimeout(window.openCodex, 300); }
  });
})();
