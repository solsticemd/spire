// 도감(Codex): 영웅과 스킬을 상점 화면 같은 3단 패널로 보여준다.
(function () {
  const DESC = window.CODEX_DESC = {
    netTrap: '땅에 숨겨진 그물을 설치합니다. 처음 밟은 적은 속박되고 피해를 입습니다.',
    smoke: '연막탄을 던져 범위 안의 적 시야를 몇 초 동안 가립니다.',
    grapple: '갈고리를 발사해 턱에 걸고 윗층으로 올라갑니다.',
    pierce: '궁극기. 벽도 통과하는 긴 관통탄으로 직선상의 모든 적에게 피해를 줍니다.',
    wall: '앞에 강철 벽을 세웁니다. 잠시 동안 적의 이동과 사격을 막습니다.',
    cone: '망치를 넓게 휘두릅니다. 앞의 모든 적에게 피해를 주고 기절시킵니다.',
    dash: '앞으로 돌진해 적을 밀쳐내고 피해를 줍니다.',
    floorBreak: '궁극기. 발밑 바닥을 부수어 주변 모두에게 피해와 기절을 주고 적을 아래층으로 떨어뜨립니다.',
    highGround: '고유 능력. 자신보다 낮은 곳에 있는 대상에게 추가 피해를 줍니다.',
    weight: '고유 능력. 높은 곳에서 떨어지면 착지 시 충격파가 주변 적을 때립니다.',
  };
  const hues = { Q: 200, E: 150, Shift: 40, F: 330 };
  let cur = null, cat = 'all';
  function entries() {
    const out = [];
    for (const hid of Object.keys(HEROES)) {
      const h = HEROES[hid];
      out.push({ kind: 'hero', hero: h.name, cls: roleKo(h.role), name: h.passive.name, key: '고유', id: h.passive.id, hue: 270, text: DESC[h.passive.id] || h.passive.desc, stats: [['직업', roleKo(h.role)], ['효과', h.passive.desc]] });
      for (const k of ['Q', 'E', 'Shift', 'F']) {
        const s = h.skills[k]; const st = [['영웅', h.name], ['키', ({Q:'Q',E:'W',Shift:'E',F:'R'})[k] + (k === 'F' ? ' (6레벨)' : '')]];
        if (s.cd) st.push(['재사용 대기시간', s.cd + '초']); if (s.range) st.push(['사거리', s.range + 'm']); if (s.dmg) st.push(['피해량', s.dmg]);
        if (s.stun) st.push(['기절', s.stun + '초']); if (s.root) st.push(['속박', s.root + '초']); if (s.radius) st.push(['범위', s.radius + 'm']);
        out.push({ kind: 'skill', hero: h.name, cls: roleKo(h.role), name: s.name, key: ({Q:'Q',E:'W',Shift:'E',F:'R'})[k], id: s.id, hue: hues[k], text: DESC[s.id] || '', stats: st });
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
    root.querySelector('.cx-cats').innerHTML = cats.map((c) => '<button data-c="' + c + '" class="' + (c === cat ? 'on' : '') + '">' + (c === 'all' ? '전체 능력' : c) + '</button>').join('');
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
