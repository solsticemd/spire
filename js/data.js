// 스파이어 데이터: 맵 상수와 영웅 정의.
// 영웅은 코드가 아니라 이 데이터로 만든다. 새 영웅은 HEROES에 항목을 추가하고,
// 필요한 스킬 부품이 없을 때만 abilities.js에 새 부품을 만든다.

const CONFIG = {
  FLOOR_Y: [0, 14, 28],
  FLOOR_NAMES: ['기지', '중층', '정상'],
  FLOOR_COLORS: [0x8a6a3c, 0x2f7d7a, 0x5b4aa8],
  X_END: 86,
  GRAVITY: 32,
  JUMP: 11,
  WAVE_INTERVAL: 25,
  FIRST_WAVE: 4,
  XP_RANGE: 18,
  MINION_XP: 30,
  HERO_XP: 150,
  MAX_LEVEL: 15,
  ULT_LEVEL: 6,
  TEAM_COLORS: [0x3b82f6, 0xef4444, 0xd9a441],
  TEAM_NAMES: ['블루', '레드'],
};

CONFIG.X_HALF = 98;
const FLOOR_HALF_Z = [26, 18, 12];

// 구멍(낙하 구멍): 위층 바닥에 뚫린 곳. 떨어지면 아래층으로 간다. (z 0 근처는 라인이라 비워 둠)
const HOLES = [
  { floor: 1, x: -22, z: 5.5, w: 6, d: 5 },
  { floor: 1, x: 22, z: 5.5, w: 6, d: 5 },
  { floor: 1, x: -70, z: -5.5, w: 6, d: 5 },
  { floor: 1, x: 70, z: -5.5, w: 6, d: 5 },
  { floor: 2, x: -40, z: 3, w: 5, d: 4 },
  { floor: 2, x: 40, z: 3, w: 5, d: 4 },
  { floor: 2, x: -64, z: -3, w: 5, d: 4 },
  { floor: 2, x: 64, z: -3, w: 5, d: 4 },
];

// 도약 패드: 위층 구멍 바로 아래. 밟으면 한 층 위로 튀어 오른다.
const PADS = [
  { floor: 0, x: -22, z: 5.5 }, { floor: 0, x: 22, z: 5.5 },
  { floor: 0, x: -70, z: -5.5 }, { floor: 0, x: 70, z: -5.5 },
  { floor: 1, x: -40, z: 3 }, { floor: 1, x: 40, z: 3 },
  { floor: 1, x: -64, z: -3 }, { floor: 1, x: 64, z: -3 },
];

const MINIONS = {
  melee: { hp: 320, dmg: 14, range: 2.0, as: 1.0, speed: 4.4, radius: 0.45, height: 1.0, armor: 0 },
  ranged: { hp: 210, dmg: 20, range: 7.5, as: 0.8, speed: 4.4, radius: 0.4, height: 1.1, armor: 0 },
  wolf: { hp: 650, dmg: 38, range: 2.0, as: 1.1, speed: 5.2, radius: 0.7, height: 1.2, armor: 10, neutral: 1 },
  golem: { hp: 1900, dmg: 70, range: 2.6, as: 0.6, speed: 3.6, radius: 1.3, height: 2.6, armor: 40, neutral: 1 },
  dragon: { hp: 5200, dmg: 110, range: 4.5, as: 0.55, speed: 3.4, radius: 2.4, height: 4.2, armor: 50, neutral: 1 },
  colossus: { hp: 9000, dmg: 150, range: 5.5, as: 0.5, speed: 3.0, radius: 3.0, height: 5.5, armor: 70, neutral: 1 },
  siege: { hp: 700, dmg: 40, range: 9, as: 0.5, speed: 4.0, radius: 0.7, height: 1.4, armor: 20, structMul: 2.5 },
};

const STRUCTURES = {
  tower: { hp: 1600, dmg: 120, range: 14, as: 0.9, radius: 1.4, height: 6.5, armor: 40 },
  inhib: { hp: 1100, radius: 1.6, height: 3.2, armor: 30 },
  core: { hp: 2400, radius: 2.6, height: 7, armor: 30 },
};

const HEROES = {
  lin: {
    name: '린',
    title: '스파이어의 파수꾼',
    role: 'Marksman',
    color: 0x4fd1ff,
    desc: '감시자 가면을 쓴 여우 저격수. 높은 곳에서 쏠수록 강하고, 갈고리로 윗층까지 올라간다.',
    stats: { hp: 560, hpL: 85, ad: 56, adL: 4.5, armor: 25, armorL: 3.5, as: 1.15, speed: 7.2, radius: 0.5, height: 1.8 },
    resource: { type: 'ammo', name: '탄약', max: 6, reload: 1.4 },
    basic: { id: 'hitscan', range: 32 },
    passive: { id: 'highGround', name: '고지대', bonus: 0.15, desc: '대상보다 높은 곳에서 쏘면 피해량 +15%' },
    rmb: { id: 'scope', name: '조준경', fov: 36, slow: 0.5, dmgBonus: 0.25 },
    skills: {
      Q: { id: 'netTrap', name: '그물 덫', cd: 10, range: 15, root: 1.5, dmg: 50, life: 20 },
      E: { id: 'smoke', name: '연막탄', cd: 14, range: 16, radius: 4, life: 4.5 },
      Shift: { id: 'grapple', name: '갈고리', cd: 10, range: 26 },
      F: { id: 'pierce', name: '관통 사격', cd: 40, dmg: 260, adRatio: 1.3, length: 95 },
    },
  },
  bark: {
    name: '바르크',
    title: '추락의 파괴자',
    role: 'Tank',
    color: 0xf5a524,
    desc: '갑옷 입은 곰. 높이 떨어질수록 강하게 착지하며, 바닥을 부수고 적을 아래층으로 끌어내린다.',
    stats: { hp: 760, hpL: 115, ad: 64, adL: 5, armor: 38, armorL: 4.5, as: 0.85, speed: 6.7, radius: 0.7, height: 2.1 },
    resource: { type: 'none' },
    basic: { id: 'melee', range: 3.4, arc: 70 },
    passive: { id: 'weight', name: '무게 중심', perMeter: 8, radius: 3.8, desc: '착지 충격파 피해가 낙하 높이에 비례' },
    rmb: null,
    skills: {
      Q: { id: 'wall', name: '강철 벽', cd: 14, life: 3.5, width: 5, height: 3.4 },
      E: { id: 'cone', name: '망치 휘두르기', cd: 8, range: 4.8, arc: 70, dmg: 80, adRatio: 0.8, stun: 0.8 },
      Shift: { id: 'dash', name: '돌진', cd: 9, dist: 8.5, dmg: 60, adRatio: 0.4, knock: 6 },
      F: { id: 'floorBreak', name: '대지 파쇄', cd: 45, radius: 5.5, dmg: 200, adRatio: 1.0, stun: 1.0 },
    },
  },
};

const SKILL_KEYS = ['Q', 'E', 'Shift', 'F'];

const ROLE_KO = { Marksman: '원거리 딜러', Tank: '탱커', Fighter: '전사', Assassin: '암살자', Mage: '마법사', Support: '서포터' };
const roleKo = (r) => ROLE_KO[r] || r;
