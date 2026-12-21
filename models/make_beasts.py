# 네발 짐승형 영웅(오리지널). 사람처럼 서지 않는 체형. make_models.py 헬퍼 사용.
import os, sys
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "make_models.py")).read()
exec(_src[:_src.index("def run():")])

DEF = dict(fur=0x6a4a3a, fur2=0x24140c, belly=0xd0b898, glow=0xffb03a, trim=0xd8a040, stl=0x3a404e,
           L=1.0, H=0.8, bulk=1.0, snout=0.6, snoutw=0.12, ear=0.6, horn="none", tail="long", mane=0.6, tusk=0.0, hump=0.0, jaw=1.0, spikes=1.0, eye=1.0)

def build(P=DEF):
    P = dict(DEF, **P); L, H, K = P["L"], P["H"], P["bulk"]
    FUR = mat("fur%06x" % P["fur"], P["fur"], 0, 0.8); FUR2 = mat("fur%06x" % P["fur2"], P["fur2"], 0, 0.8); BEL = mat("fur%06x" % P["belly"], P["belly"], 0, 0.8)
    STL = mat("steelhd1", P["stl"], 0.8, 0.32); GLD = mat("acc%06x" % P["trim"], P["trim"], 0.9, 0.25, 0.7); EYE = GLOW(P["glow"], 14)
    TOOTH = mat("fang", 0xf0ecdc, 0, 0.4); HRN = mat("horn", 0xe6dcc0, 0.1, 0.5); NOSE = mat("nose", 0x120808, 0.3, 0.3); EB = mat("eyeblk", 0x050608, 0.2, 0.25)
    CL = mat("CLOTH", 0x24478f, 0, 0.8); TM = mat("TEAM", 0x3b82f6, 0, 0.4, 2.0)
    yF, yR = 0.5 * L, -0.5 * L           # 앞/뒤 다리 위치
    # ---- 뒷다리 (legL/legR): 역관절 모양
    for sx, Sd in ((-1, "L"), (1, "R")):
        x = sx * 0.24 * K
        limb((x, yR, H * 0.95), (x, yR + 0.16, H * 0.55), 0.17 * K, 0.11 * K, FUR, 14)
        sph(0.11 * K, (x, yR + 0.16, H * 0.55), FUR2, (1, 1, 1), 12)
        limb((x, yR + 0.16, H * 0.55), (x, yR - 0.04, 0.16), 0.1 * K, 0.06 * K, FUR, 12)
        box((0.13 * K, 0.1, 0.3), (x, yR + 0.14, H * 0.55 - 0.02), STL, 0.03, (0.3, 0, 0))
        box((0.16 * K, 0.34, 0.07), (x, yR + 0.08, 0.04), FUR2, 0.03)
        for c in (-1, 0, 1): cone(0.02, 0.13, (x + c * 0.05, yR + 0.27, 0.05), TOOTH, 5, (PI / 2, 0, 0))
        group("leg" + Sd, (x, yR, H * 0.95))
    # ---- 몸통: 엉덩이~가슴~등 (가로로 긴 몸)
    sph(1, (0, yR, H + 0.08), FUR, (0.32 * K, 0.36 * L, 0.3 * K), 22)                       # 엉덩이
    sph(1, (0, 0, H + 0.06), FUR, (0.3 * K, 0.4 * L, 0.27 * K), 22)                        # 허리
    sph(1, (0, yF, H + 0.1 + P["hump"]), FUR, (0.38 * K, 0.36 * L, 0.36 * K + P["hump"] * 0.8), 24)   # 가슴/어깨(혹)
    sph(1, (0, yF + 0.05, H - 0.04), BEL, (0.28 * K, 0.3 * L, 0.26 * K), 18)                # 아랫가슴 밝은 털
    # 등 능선 가시
    for i in range(10):
        t = i / 9; cone(0.045 * P["spikes"], 0.26 * P["spikes"], (0, yF - t * (yF - yR) * 1.05, H + 0.36 * K + P["hump"] * (1 - t)), FUR2, 6, (-0.35 * (1 - t) - 0.2, 0, 0))
    # 갑옷: 안장판 + 어깨 견갑 + 가슴 판 + 발광 문양
    box((0.5 * K, 0.7 * L, 0.05), (0, 0.05, H + 0.34 * K + P["hump"] * 0.5), STL, 0.03, (0.0, 0, 0))
    for k in range(5): box((0.5 * K, 0.07, 0.06), (0, yF - 0.35 - k * 0.18 * L, H + 0.37 * K + P["hump"] * 0.4), STL if k % 2 else GLD, 0.02)
    box((0.05, 0.9 * L, 0.02), (0, 0.05, H + 0.38 * K + P["hump"] * 0.5), GLD, 0.004)
    for sx in (-1, 1):
        sph(0.2 * K, (sx * 0.36 * K, yF, H + 0.28 * K), STL, (1, 1.2, 0.62), 16)
        cone(0.05, 0.36, (sx * 0.42 * K, yF, H + 0.46 * K), GLD, 6, (0, sx * 0.8, 0))
    box((0.4 * K, 0.06, 0.34), (0, yF + 0.36 * L, H + 0.1), STL, 0.03, (0.2, 0, 0))     # 가슴판
    box((0.06, 0.02, 0.26), (0, yF + 0.4 * L, H + 0.12), GLD, 0.004, (0.2, 0, 0))
    box((0.46 * K, 0.3, 0.06), (0, yR + 0.05, H + 0.3 * K), CL, 0.02); box((0.46 * K, 0.04, 0.03), (0, yR + 0.2, H + 0.3 * K), TM, 0.004)   # 천 + 팀 띠
    # 꼬리
    tl = P["tail"]
    if tl == "long":
        prev = (0, yR - 0.3 * L, H + 0.1)
        for i, (y, z, r) in enumerate(((yR - 0.55, H + 0.2, 0.1), (yR - 0.9, H + 0.28, 0.085), (yR - 1.2, H + 0.2, 0.07), (yR - 1.42, H + 0.05, 0.05))):
            limb(prev, (0, y, z), r * 1.1, r, FUR if i < 3 else FUR2, 10); sph(r, (0, y, z), FUR2 if i % 2 else FUR, (1, 1, 1), 10); prev = (0, y, z)
    elif tl == "croc":
        limb((0, yR - 0.2, H + 0.05), (0, yR - 1.2, H - 0.1), 0.22 * K, 0.05, FUR, 14)
        for i in range(8): cone(0.05, 0.2, (0, yR - 0.3 - i * 0.12, H + 0.18 - i * 0.025), FUR2, 5, (-0.2, 0, 0))
    elif tl == "bushy":
        sph(1, (0, yR - 0.5, H + 0.3), FUR, (0.16, 0.5, 0.18), 14); sph(1, (0, yR - 0.95, H + 0.4), BEL, (0.12, 0.3, 0.12), 12)
    else:
        sph(0.1, (0, yR - 0.3 * L, H + 0.12), BEL, (1, 1.2, 1), 10)
    group("torso", (0, 0, H))
    # ---- 머리: 앞쪽 낮게 내민 형태
    nz = H + 0.32 * K; hy = yF + 0.55 * L; hz = H + 0.34 * K + P["hump"] * 0.4
    limb((0, yF + 0.2, H + 0.12), (0, hy - 0.08, hz), 0.24 * K, 0.18 * K, FUR, 14)          # 굵은 목
    for sx in (-1, 1): [cone(0.04 * P["mane"], 0.3 * P["mane"], (sx * 0.12, yF + 0.25 + k * 0.12, H + 0.4 + k * 0.04), FUR2, 5, (-0.5, sx * 0.3, 0)) for k in range(3)]
    SN = P["snout"]
    sph(1, (0, hy, hz), FUR, (0.2 * K, 0.24, 0.19 * K), 22)                                  # 두개골
    sph(1, (0, hy + 0.2 + 0.15 * SN, hz - 0.05), FUR, (P["snoutw"] * K, 0.1 + 0.28 * SN, 0.11 * K), 18)  # 주둥이
    sph(1, (0, hy + 0.34 + 0.4 * SN, hz - 0.06), BEL, (P["snoutw"] * 0.75 * K, 0.1 + 0.1 * SN, 0.08 * K), 14)
    sph(0.04, (0, hy + 0.42 + 0.58 * SN, hz - 0.04), NOSE, (1.3, 0.8, 0.8), 10)
    limb((0, hy, hz - 0.15), (0, hy + 0.4 + 0.5 * SN, hz - 0.13), 0.075 * K * P["jaw"], 0.04, FUR2, 10)     # 아래턱
    for sx in (-1, 1):
        for k in range(4): cone(0.013, 0.07, (sx * 0.06 * K, hy + 0.2 + k * (0.1 + 0.08 * SN), hz - 0.12), TOOTH, 4, (PI, 0, 0))
        cone(0.024, 0.12 + 0.18 * P["tusk"], (sx * 0.08 * K, hy + 0.45 + 0.5 * SN, hz - 0.1), TOOTH if P["tusk"] < 0.2 else HRN, 5, (PI * (1 if P["tusk"] < 0.2 else 0.7), 0, sx * (0 if P["tusk"] < 0.2 else 0.3)))
        e = P["eye"]; sph(0.06 * e, (sx * 0.14 * K, hy + 0.16, hz + 0.08), EYE, (1.0, 0.4, 0.45), 12); box((0.16 * e, 0.05, 0.035), (sx * 0.14 * K, hy + 0.18, hz + 0.14), FUR2, 0.01, (0, 0, sx * 0.45))
        cone(0.1 * P["ear"], 0.34 * P["ear"], (sx * 0.17 * K, hy - 0.08, hz + 0.28), FUR, 8, (0.1, sx * 0.3, 0)); cone(0.06 * P["ear"], 0.24 * P["ear"], (sx * 0.17 * K, hy - 0.07, hz + 0.25), FUR2, 8, (0.1, sx * 0.3, 0))
    ht = P["horn"]
    if ht == "bull":
        for sx in (-1, 1): cone(0.07, 0.5, (sx * 0.28 * K, hy - 0.05, hz + 0.08), HRN, 8, (0, sx * 1.1, 0)); cone(0.04, 0.34, (sx * 0.52 * K, hy - 0.05, hz + 0.28), HRN, 8, (0, sx * 0.4, 0))
    elif ht == "rhino":
        cone(0.12, 0.55, (0, hy + 0.55 + 0.3 * SN, hz + 0.04), HRN, 10, (-0.3, 0, 0)); cone(0.07, 0.3, (0, hy + 0.35, hz + 0.18), HRN, 8, (-0.2, 0, 0))
    elif ht == "stag":
        for sx in (-1, 1):
            limb((sx * 0.1, hy - 0.05, hz + 0.18), (sx * 0.26, hy - 0.1, hz + 0.7), 0.04, 0.03, HRN, 6)
            for k in range(4): cone(0.025, 0.3 - k * 0.04, (sx * (0.12 + k * 0.045), hy - 0.08 - k * 0.04, hz + 0.3 + k * 0.1), HRN, 5, (0.3, sx * 0.7, 0))
    elif ht == "ram":
        for sx in (-1, 1): tor(0.22, 0.07, (sx * 0.22 * K, hy - 0.08, hz + 0.04), HRN, (0, PI / 2, 0))
    elif ht == "blades":
        for sx in (-1, 1): cone(0.04, 0.7, (sx * 0.1, hy - 0.12, hz + 0.22), STL, 6, (-1.15, sx * 0.25, 0)); cone(0.025, 0.4, (sx * 0.2, hy - 0.14, hz + 0.1), GLD, 5, (-1.25, sx * 0.55, 0))
    box((0.1, 0.34, 0.04), (0, hy + 0.05, hz + 0.2), STL, 0.015, (-0.12, 0, 0)); box((0.04, 0.3, 0.02), (0, hy + 0.06, hz + 0.22), GLD, 0.004, (-0.12, 0, 0))
    group("head", (0, yF + 0.2, H + 0.12))
    # ---- 앞다리 (armL/armR + foreL/foreR)
    for sx, Sd in ((1, "R"), (-1, "L")):
        sh = (sx * 0.3 * K, yF, H + 0.1); el = (sx * 0.32 * K, yF + 0.04, H * 0.5); fo = (sx * 0.3 * K, yF + 0.02, 0.12)
        limb(el, fo, 0.1 * K, 0.07 * K, FUR, 12); sph(0.07 * K, fo, FUR2, (1, 1, 1), 10)
        box((0.16 * K, 0.34, 0.07), (sx * 0.3 * K, yF + 0.1, 0.04), FUR2, 0.03)
        for c in (-1, 0, 1): cone(0.022, 0.16, (sx * 0.3 * K + c * 0.05, yF + 0.3, 0.05), TOOTH, 5, (PI / 2, 0, 0))
        limb(el, tuple(Vector(el) * 0.4 + Vector(fo) * 0.6), 0.12 * K, 0.1 * K, STL, 12)  # 정강이 보호대
        group("fore" + Sd, el)
        limb(sh, el, 0.17 * K, 0.1 * K, FUR, 14); sph(0.1 * K, el, STL, (1, 1, 1), 10)
        group("arm" + Sd, sh)
    link("head", "torso"); link("armL", "torso"); link("armR", "torso"); link("foreL", "armL"); link("foreR", "armR")

HERO = {
 "grit":   dict(fur=0x6a4a3a, fur2=0x1c1210, belly=0xc8a888, glow=0xff8a2a, trim=0xd8a040, bulk=1.15, L=0.95, H=0.72, snout=0.5, snoutw=0.15, ear=0.4, horn="none", tusk=1.0, hump=0.12, mane=1.2),
 "horn":   dict(fur=0x7a808c, fur2=0x2a2e38, belly=0xc8ccd8, glow=0x9fd0ff, trim=0xc0c8d8, bulk=1.25, L=1.05, H=0.78, snout=0.4, snoutw=0.16, ear=0.4, horn="rhino", tail="short", hump=0.1, stl=0x2a303c),
 "toro":   dict(fur=0x8a3a2a, fur2=0x2a0e08, belly=0xe0c8a8, glow=0xff4a2a, trim=0xe0b04a, bulk=1.15, L=0.95, H=0.78, snout=0.35, snoutw=0.15, ear=0.5, horn="bull", hump=0.2, tail="short", mane=1.4),
 "elk":    dict(fur=0xb08a5a, fur2=0x4a3018, belly=0xf0e0c8, glow=0x9aff7a, trim=0xe0d090, bulk=0.85, L=1.0, H=1.1, snout=0.9, snoutw=0.09, ear=0.9, horn="stag", tail="short", mane=0.6),
 "wolfen": dict(fur=0x5a6070, fur2=0x1a1e28, belly=0xdce0ea, glow=0xff4a4a, trim=0xb0b8c8, bulk=0.9, L=1.1, H=0.85, snout=1.1, snoutw=0.1, ear=1.0, horn="blades", tail="bushy", mane=1.5),
 "croc":   dict(fur=0x4a7a4a, fur2=0x1a301a, belly=0xd8e0a0, glow=0xffe040, trim=0xc0a040, bulk=1.1, L=1.2, H=0.5, snout=1.6, snoutw=0.13, ear=0.2, horn="none", tail="croc", jaw=1.3, spikes=1.5, mane=0.3),
 "sable":  dict(fur=0x2a2e3a, fur2=0x0c0e14, belly=0x7a8298, glow=0x7affd0, trim=0x6ad0b0, bulk=0.85, L=1.1, H=0.78, snout=0.35, snoutw=0.1, ear=0.8, horn="none", tail="long", mane=0.4, stl=0x303846),
 "tusk":   dict(fur=0x8a6a50, fur2=0x2a1c10, belly=0xc8b098, glow=0x9fe0ff, trim=0xe0c070, bulk=1.45, L=1.15, H=0.95, snout=0.9, snoutw=0.14, ear=1.6, horn="none", tusk=3.0, tail="short", hump=0.18, mane=0.5),
 "ram":    dict(fur=0xe8e0d0, fur2=0x6a5a48, belly=0xffffff, glow=0xffd070, trim=0xe0b050, bulk=1.1, L=0.9, H=0.78, snout=0.45, snoutw=0.11, ear=0.7, horn="ram", tail="short", mane=1.0),
 "claw":   dict(fur=0xd8902a, fur2=0x2a1408, belly=0xfff0d0, glow=0xffe040, trim=0xe0a030, bulk=1.0, L=1.15, H=0.8, snout=0.3, snoutw=0.13, ear=0.5, horn="none", tail="long", mane=0.9, spikes=0.7),
 "maul":   dict(fur=0x4a3a30, fur2=0x140e0a, belly=0x9a8068, glow=0xff7a2a, trim=0xc09040, bulk=1.4, L=1.0, H=0.82, snout=0.55, snoutw=0.14, ear=0.4, horn="none", tail="short", hump=0.2, mane=1.0),
 "kodiak": dict(fur=0x7a5a40, fur2=0x2a1c10, belly=0xd0b090, glow=0xffc060, trim=0xe0b858, bulk=1.5, L=1.0, H=0.85, snout=0.5, snoutw=0.15, ear=0.35, horn="none", tail="short", hump=0.22, mane=1.2),
}
ONLY = os.environ.get("ONLY")
for nm, P in HERO.items():
    if ONLY and nm not in ONLY.split(","): continue
    reset(); build(P); export("h_" + nm); print("exported", nm)
