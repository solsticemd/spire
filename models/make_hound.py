# 영웅 RHAKA: 손으로 조형한 상세 사냥개 전사(오리지널). make_models.py 헬퍼 사용.
import os, sys
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "make_models.py")).read()
exec(_src[:_src.index("def run():")])

DEF = dict(fur=0x8a2a2e, fur2=0x3a0e14, belly=0xd8c8b8, glow=0xffb03a, trim=0xe0a238, snout=1.0, ear=1.0, horn=1.0, mane=1.0, tail=1.0, wide=1.0, stl=0x353b48, round=0.0)
def build(P=DEF):
    P = dict(DEF, **P); SN = P["snout"]; EA = P["ear"]; MN = P["mane"]; WD = P["wide"]
    FUR = mat("fur%06x" % P["fur"], P["fur"], 0, 0.8); FUR2 = mat("fur%06x" % P["fur2"], P["fur2"], 0, 0.8); BEL = mat("fur%06x" % P["belly"], P["belly"], 0, 0.8)
    STL = mat("steelhd1", P["stl"], 0.9, 0.28); STL2 = mat("steelhd2", 0x1a1d26, 0.85, 0.35); GLD = mat("acc%06x" % P["trim"], P["trim"], 0.9, 0.25, 0.6)
    EYE = GLOW(P["glow"], 14); TOOTH = mat("fang", 0xf4f0e0, 0, 0.35); NOSE = mat("nose", 0x120808, 0.3, 0.3)
    CL = mat("CLOTH", 0x24478f, 0, 0.8); TM = mat("TEAM", 0x3b82f6, 0, 0.4, 2.0)
    H = 0.95   # 엉덩이 높이
    # ---- 다리(역관절): 허벅지 앞으로, 정강이 뒤로, 발목, 발
    for sx, Sd in ((-1, "L"), (1, "R")):
        x = sx * 0.2
        limb((x, 0.0, H), (x, 0.18, H * 0.62), 0.14, 0.1, FUR, 14)              # 허벅지
        sph(0.1, (x, 0.18, H * 0.62), FUR2, (1, 1, 1), 12)                      # 무릎
        limb((x, 0.18, H * 0.62), (x, -0.06, 0.2), 0.09, 0.05, FUR, 12)         # 정강이(뒤로)
        box((0.12, 0.1, 0.3), (x, 0.16, H * 0.62 - 0.04), STL, 0.03, (0.3, 0, 0))  # 무릎 보호대
        box((0.1, 0.07, 0.34), (x, -0.02, 0.4), STL2, 0.02, (-0.2, 0, 0))       # 정강이 보호대
        sph(0.06, (x, -0.06, 0.2), FUR2, (1, 1, 1), 10)                         # 발목
        limb((x, -0.06, 0.2), (x, 0.12, 0.04), 0.055, 0.05, FUR2, 10)           # 발등
        box((0.13, 0.3, 0.06), (x, 0.18, 0.035), FUR2, 0.03)                    # 발바닥
        for c in (-1, 0, 1): cone(0.018, 0.14, (x + c * 0.045, 0.36, 0.045), TOOTH, 5, (PI / 2, 0, 0))
        cone(0.02, 0.12, (x, -0.1, 0.1), TOOTH, 5, (-PI / 2.2, 0, 0))           # 뒷발톱
        group("leg" + Sd, (x, 0.0, H))
    # ---- 몸통: 가슴(넓음) + 허리(좁음) + 엉덩이
    ZT = H + 0.55
    sph(1, (0, 0.0, H + 0.12), FUR, (0.27, 0.26, 0.22), 20)                     # 엉덩이
    sph(1, (0, 0.04, H + 0.36), FUR, (0.22, 0.22, 0.24), 20)                    # 허리
    sph(1, (0, 0.08, ZT + 0.08), FUR, (0.36, 0.3, 0.34), 24)                    # 가슴
    sph(1, (0, 0.2, ZT - 0.02), BEL, (0.26, 0.18, 0.3), 18)                     # 앞가슴 밝은 털
    # 등 털 갈기(뾰족한 가시털 줄)
    for i in range(9):
        t = i / 8; cone((0.05 - t * 0.02) * MN, (0.3 - t * 0.1) * MN, (0, -0.2 - t * 0.04, ZT + 0.3 - t * 0.62), FUR2, 6, (-0.5 - t * 0.3, 0, 0))
    # 어깨 갈기 털뭉치
    for sx in (-1, 1):
        for k in range(4): cone(0.04 * MN, (0.26 - k * 0.03) * MN, (sx * (0.35 + k * 0.02), -0.02, ZT + 0.3 - k * 0.08), FUR2, 5, (-0.2, sx * (0.6 + k * 0.15), 0))
    # 갑옷: 흉갑(곡면 3겹) + 복갑 + 허리 천 + 팀색
    sph(1, (0, 0.14, ZT + 0.12), STL, (0.31, 0.22, 0.27), 20)
    sph(1, (0, 0.17, ZT + 0.12), STL2, (0.2, 0.18, 0.2), 16)
    box((0.045, 0.02, 0.4), (0, 0.33, ZT + 0.1), GLD, 0.005); box((0.2, 0.02, 0.04), (0, 0.33, ZT + 0.2), GLD, 0.005)
    sph(0.04, (0, 0.34, ZT + 0.05), EYE, (1, 0.5, 1), 8)
    for k in range(4): box((0.3 - k * 0.02, 0.07, 0.055), (0, 0.17, H + 0.4 - k * 0.075), STL if k % 2 == 0 else STL2, 0.02)
    box((0.62, 0.34, 0.12), (0, 0.04, H + 0.02), CL, 0.03); box((0.2, 0.3, 0.5), (0, 0.22, H - 0.18), CL, 0.025, (0.1, 0, 0))  # 허리띠+앞 천
    box((0.64, 0.02, 0.05), (0, 0.2, H + 0.06), TM, 0.005)
    tor(0.3, 0.025, (0, 0.04, H + 0.1), GLD, (0, 0, 0))
    # 꼬리(굵은 털, 곡선)
    prev = (0, -0.18, H + 0.18)
    TL = P['tail']
    for i, (y, z, r) in enumerate(((-0.45 * TL, H + 0.28, 0.1 * TL), (-0.78 * TL, H + 0.26, 0.095 * TL), (-1.08 * TL, H + 0.14, 0.08 * TL), (-1.3 * TL, H - 0.04, 0.06 * TL))):
        limb(prev, (0, y, z), r * 1.1, r, FUR if i < 3 else FUR2, 10); sph(r, (0, y, z), FUR2 if i % 2 else FUR, (1, 1, 1), 10); prev = (0, y, z)
    cone(0.07 * TL, 0.35 * TL, (0, -1.48 * TL, H - 0.2), FUR2, 8, (-1.8, 0, 0))
    group("torso", (0, 0, H))
    # ---- 머리(길쭉한 주둥이, 이빨, 눈, 귀, 뿔 장식)
    nk = ZT + 0.4; hz = nk + 0.1
    limb((0, 0.1, ZT + 0.3), (0, 0.3, hz - 0.02), 0.14, 0.11, FUR, 12)          # 목
    sph(1, (0, 0.28, hz + 0.04), FUR, (0.2, 0.26, 0.19), 22)                    # 두개골
    sph(1, (0, 0.3 + 0.32 * SN, hz - 0.04), FUR, (0.12, 0.3 * SN, 0.11), 18)                    # 윗주둥이
    sph(1, (0, 0.3 + 0.52 * SN, hz - 0.06), BEL, (0.085, 0.16 * SN, 0.075), 14)                 # 코끝 밝은 털
    sph(0.04, (0, 0.3 + 0.67 * SN, hz - 0.03), NOSE, (1.2, 0.8, 0.8), 10)                  # 코
    limb((0, 0.3, hz - 0.17), (0, 0.3 + 0.54 * SN, hz - 0.14), 0.07, 0.04, FUR2, 10)       # 아래턱
    for sx in (-1, 1):
        for k in range(5): cone(0.013, 0.07 - abs(k - 2) * 0.008, (sx * 0.065, 0.3 + (0.15 + k * 0.1) * SN, hz - 0.115), TOOTH, 4, (PI, 0, 0))   # 윗니
        for k in range(3): cone(0.011, 0.055, (sx * 0.045, 0.3 + (0.22 + k * 0.1) * SN, hz - 0.17), TOOTH, 4, (0, 0, 0))                        # 아랫니
        cone(0.022, 0.12, (sx * 0.07, 0.3 + 0.58 * SN, hz - 0.12), TOOTH, 5, (PI, 0, 0))                                                      # 송곳니
        # 눈: 갸름하고 날카로운 발광 눈 + 짙은 눈 위 능선
        sph(0.05, (sx * 0.12, 0.47, hz + 0.07), EYE, (1.0, 0.4, 0.45), 12)
        box((0.16, 0.05, 0.035), (sx * 0.12, 0.49, hz + 0.12), FUR2, 0.01, (0.0, 0, sx * 0.45))
        box((0.12, 0.03, 0.025), (sx * 0.13, 0.5, hz + 0.01), STL2, 0.008, (0, 0, -sx * 0.3))
        # 큰 귀(겹귀) + 뒤로 휘어진 뿔 칼날
        cone(0.11 * EA, 0.5 * EA, (sx * 0.16, 0.18, hz + 0.3 + 0.08 * EA), FUR, 8, (0.15, sx * 0.25, 0)); cone(0.065 * EA, 0.36 * EA, (sx * 0.16, 0.2, hz + 0.28 + 0.06 * EA), FUR2, 8, (0.15, sx * 0.25, 0))
        cone(0.04, 0.6 * P['horn'], (sx * 0.12, 0.05, hz + 0.28), STL, 6, (-1.15, sx * 0.25, 0)); cone(0.025, 0.4, (sx * 0.2, 0.0, hz + 0.15), GLD, 5, (-1.25, sx * 0.55, 0))
        # 볼 털
        for k in range(3): cone(0.03, 0.22 - k * 0.04, (sx * (0.2 + k * 0.03), 0.3 - k * 0.06, hz - 0.08 - k * 0.04), FUR2, 5, (0, sx * (1.2 + k * 0.1), 0))
    box((0.1, 0.34, 0.04), (0, 0.44, hz + 0.215), STL2, 0.015, (-0.12, 0, 0))   # 이마 갑옷
    box((0.04, 0.3, 0.02), (0, 0.46, hz + 0.24), GLD, 0.004, (-0.12, 0, 0))
    group("head", (0, 0.1, ZT + 0.3))
    # ---- 팔: 어깨 갑옷, 상완, 팔꿈치, 전완 보호대+칼날, 손+발톱
    for sx, Sd in ((1, "R"), (-1, "L")):
        sh = (sx * 0.42, 0.04, ZT + 0.18); el = (sx * 0.5, 0.14, ZT - 0.1); wr = (sx * 0.5, 0.34 if Sd == "R" else 0.28, ZT - 0.32)
        # 전완(자식)
        limb(el, wr, 0.085, 0.065, FUR, 12); sph(0.06, wr, FUR2, (1, 1, 1), 10)
        limb(el, tuple(Vector(el) * 0.3 + Vector(wr) * 0.7), 0.1, 0.085, STL, 12)  # 전완 보호대
        box((0.09, 0.1, 0.1), tuple(Vector(wr) + Vector((0, 0.04, -0.02))), STL2, 0.02)
        for c in (-1, 0, 1): cone(0.016, 0.2, (wr[0] + c * 0.04, wr[1] + 0.14, wr[2] - 0.04), TOOTH, 5, (PI / 2.2, 0, 0))
        cone(0.035, 0.7, (wr[0], wr[1] + 0.35, wr[2] + 0.03), STL, 4, (PI / 2.15, 0, 0)); box((0.012, 0.5, 0.05), (wr[0], wr[1] + 0.3, wr[2] + 0.05), GLD, 0.002)   # 손등 칼날
        group("fore" + Sd, el)
        limb(sh, el, 0.11, 0.085, FUR, 12); sph(0.085, el, STL2, (1, 1, 1), 10)
        # 견갑(3겹) + 가시
        sph(0.17, (sx * 0.46, 0.02, ZT + 0.24), STL, (1.0, 1.0, 0.6), 18); sph(0.13, (sx * 0.48, 0.02, ZT + 0.3), STL2, (1, 1, 0.5), 14)
        cone(0.05, 0.36, (sx * 0.52, 0.0, ZT + 0.46), GLD, 6, (0, sx * 0.6, 0)); cone(0.04, 0.26, (sx * 0.4, -0.06, ZT + 0.46), STL, 6, (-0.4, sx * 0.3, 0))
        tor(0.12, 0.018, (sx * 0.46, 0.02, ZT + 0.2), GLD, (0, PI / 2, 0))
        group("arm" + Sd, sh)
    link("head", "torso"); link("armL", "torso"); link("armR", "torso"); link("foreL", "armL"); link("foreR", "armR")


HERO = {
 "rhaka": {},
 "fang": dict(fur=0x6a7080, fur2=0x20242e, belly=0xe0e4ee, glow=0x9fd0ff, trim=0xc0c8d8, snout=1.15, ear=0.9, mane=1.3, tail=1.1, stl=0x2a303c),
 "tinder": dict(fur=0xe0782a, fur2=0x4a1a08, belly=0xfff0e0, glow=0xff4a1a, trim=0xffd070, snout=0.9, ear=1.35, mane=0.7, tail=1.5, horn=0.6, stl=0x3a2a20),
 "blaze": dict(fur=0xd89a3a, fur2=0x6a2a0a, belly=0xf0d8a0, glow=0xff6a1a, trim=0xffc040, snout=0.55, ear=0.5, mane=2.2, tail=1.0, horn=0.5, stl=0x50301c),
 "whisk": dict(fur=0xc8a888, fur2=0x3a2a20, belly=0xfff4e8, glow=0x7dffb0, trim=0x90e0c0, snout=0.5, ear=1.1, mane=0.5, tail=1.3, horn=0.4, stl=0x303a3a),
 "nova": dict(fur=0xd8b870, fur2=0x5a3a18, belly=0xfff0d0, glow=0xffe040, trim=0xe8c060, snout=0.6, ear=1.2, mane=0.9, tail=0.7, horn=0.8, stl=0x40382a),
 "jolt": dict(fur=0xd8c840, fur2=0x3a3408, belly=0xfffbe0, glow=0x4ad0ff, trim=0x60d0ff, snout=0.95, ear=0.85, mane=1.0, tail=1.2, horn=1.1, stl=0x30343c),
 "rascal": dict(fur=0x707888, fur2=0x1a1c24, belly=0xe8e8f0, glow=0xff4ad0, trim=0xff80e0, snout=0.7, ear=0.8, mane=0.8, tail=1.4, horn=0.7, stl=0x2a2c38),
 "hound": dict(fur=0x7a5a40, fur2=0x2a1a10, belly=0xe0c8a8, glow=0xffa040, trim=0xd0a050, snout=0.9, ear=1.0, mane=1.0, tail=1.1, stl=0x3a3028),
}
ONLY = os.environ.get("ONLY")
for nm, P in HERO.items():
    if ONLY and nm not in ONLY.split(","): continue
    reset(); build(P); export("h_" + nm); print("exported", nm)
