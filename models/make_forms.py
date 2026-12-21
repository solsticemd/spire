# 뱀형 / 날개형(맹금) / 거인형 영웅 (오리지널). make_models.py 헬퍼 사용.
import os, sys
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "make_models.py")).read()
exec(_src[:_src.index("def run():")])

def MM(P):
    d = dict(fur=0x5a8a4a, fur2=0x1a301a, belly=0xe0d890, glow=0xffe040, trim=0xe0b04a, stl=0x3a404e); d.update(P)
    F = mat("fur%06x" % d["fur"], d["fur"], 0, 0.7); F2 = mat("fur%06x" % d["fur2"], d["fur2"], 0, 0.7); B = mat("fur%06x" % d["belly"], d["belly"], 0, 0.7)
    S = mat("steelhd1", d["stl"], 0.8, 0.32); G = mat("acc%06x" % d["trim"], d["trim"], 0.9, 0.25, 0.7); E = GLOW(d["glow"], 14)
    T = mat("fang", 0xf0ecdc, 0, 0.4); EB = mat("eyeblk", 0x050608, 0.2, 0.25)
    CL = mat("CLOTH", 0x24478f, 0, 0.8); TM = mat("TEAM", 0x3b82f6, 0, 0.4, 2.0)
    return d, F, F2, B, S, G, E, T, EB, CL, TM

def eye(sx, x, y, z, E, F2, s=1.0):
    sph(0.06 * s, (sx * x, y, z), E, (1.0, 0.4, 0.45), 12); box((0.16 * s, 0.05, 0.035), (sx * x, y + 0.02, z + 0.06), F2, 0.01, (0, 0, sx * 0.45))

# ---------------- 뱀형 ----------------
def serpent(P):
    d, F, F2, B, S, G, E, T, EB, CL, TM = MM(P)
    cw = P.get("coil", 1.0)
    # 똬리(좌/우를 leg 노드로 -> 걸을 때 꿈틀)
    for sx, Sd in ((-1, "L"), (1, "R")):
        for k in range(3):
            tor(0.42 * cw - k * 0.04, 0.17 - k * 0.025, (sx * 0.12, 0.0, 0.17 + k * 0.2), F if (k + (sx > 0)) % 2 == 0 else F2, (0, 0, 0))
        sph(0.12, (sx * 0.62 * cw, 0.2, 0.15), F2, (1, 1.6, 1), 10)
        group("leg" + Sd, (sx * 0.12, 0, 0.5))
    # 몸통: 위로 솟는 S자
    pts = [(0, 0.0, 0.75, 0.34), (0, -0.05, 1.0, 0.3), (0, 0.04, 1.3, 0.27), (0, 0.0, 1.6, 0.26), (0, 0.04, 1.9, 0.24), (0, 0.1, 2.15, 0.2)]
    prev = None
    for (x, y, z, r) in pts:
        sph(1, (x, y, z), F if int(z * 5) % 2 == 0 else F2, (r, r, 0.2), 18)
        if prev: limb(prev, (x, y, z), prev[3] if False else r * 1.1, r, F, 14)
        prev = (x, y, z)
    sph(1, (0, 0.2, 1.3), B, (0.2, 0.13, 0.9), 16)                                   # 배 비늘
    for k in range(8): box((0.3, 0.02, 0.05), (0, 0.3, 0.8 + k * 0.17), G if k % 3 == 0 else B, 0.01)
    for k in range(10): cone(0.04, 0.2, (0, -0.15, 0.7 + k * 0.17), F2, 5, (-0.4, 0, 0))   # 등 가시
    # 어깨 견갑 + 가슴판
    for sx in (-1, 1): sph(0.17, (sx * 0.33, 0, 1.95), S, (1, 1.1, 0.6), 14); cone(0.045, 0.34, (sx * 0.4, 0, 2.1), G, 6, (0, sx * 0.8, 0))
    box((0.46, 0.06, 0.4), (0, 0.27, 1.75), S, 0.03, (0.1, 0, 0)); box((0.05, 0.02, 0.32), (0, 0.31, 1.75), G, 0.004)
    box((0.5, 0.3, 0.07), (0, 0.0, 1.2), CL, 0.02); box((0.5, 0.04, 0.03), (0, 0.16, 1.2), TM, 0.004)
    # 꼬리 끝
    limb((0, -0.1, 0.4), (0, -0.9, 0.12), 0.2, 0.04, F, 12)
    group("torso", (0, 0, 1.0))
    # 머리: 후드 + 쐐기형 주둥이
    hz = 2.45
    limb((0, 0.1, 2.15), (0, 0.2, hz - 0.1), 0.16, 0.14, F, 12)
    for sx in (-1, 1): sph(0.3, (sx * 0.2, 0.0, hz - 0.05), F2, (0.7, 0.25, 1.1), 16); sph(0.18, (sx * 0.27, 0.02, hz - 0.1), G, (0.5, 0.15, 0.9), 12)   # 후드 날개
    sph(1, (0, 0.2, hz + 0.05), F, (0.18, 0.26, 0.17), 20); sph(1, (0, 0.5, hz - 0.02), F, (0.11, 0.22, 0.09), 16); sph(0.03, (0, 0.72, hz - 0.03), EB, (1.2, 0.8, 0.8), 8)
    limb((0, 0.2, hz - 0.12), (0, 0.66, hz - 0.1), 0.07, 0.035, F2, 10)
    for sx in (-1, 1):
        cone(0.02, 0.22, (sx * 0.06, 0.62, hz - 0.1), T, 5, (PI, 0, 0)); eye(sx, 0.11, 0.38, hz + 0.1, E, F2)
        cone(0.04, 0.4, (sx * 0.14, 0.05, hz + 0.28), S, 6, (-0.9, sx * 0.3, 0)); cone(0.025, 0.26, (sx * 0.2, 0.0, hz + 0.18), G, 5, (-1.0, sx * 0.6, 0))
    box((0.08, 0.3, 0.03), (0, 0.32, hz + 0.2), S, 0.01, (-0.12, 0, 0)); box((0.03, 0.26, 0.015), (0, 0.33, hz + 0.22), G, 0.004, (-0.12, 0, 0))
    group("head", (0, 0.1, 2.15))
    # 팔
    for sx, Sd in ((1, "R"), (-1, "L")):
        sh = (sx * 0.4, 0.0, 1.9); el = (sx * 0.52, 0.12, 1.55); wr = (sx * 0.5, 0.32, 1.3)
        limb(el, wr, 0.07, 0.055, F, 10); sph(0.06, wr, F2, (1, 1, 1), 8); limb(el, tuple(Vector(el) * 0.4 + Vector(wr) * 0.6), 0.09, 0.075, S, 10)
        for c in (-1, 0, 1): cone(0.014, 0.16, (wr[0] + c * 0.035, wr[1] + 0.12, wr[2]), T, 5, (PI / 2.2, 0, 0))
        cone(0.03, 0.55, (wr[0], wr[1] + 0.3, wr[2] + 0.04), S, 4, (PI / 2.15, 0, 0)); box((0.012, 0.4, 0.04), (wr[0], wr[1] + 0.26, wr[2] + 0.05), G, 0.002)
        group("fore" + Sd, el)
        limb(sh, el, 0.09, 0.07, F, 10); sph(0.07, el, S, (1, 1, 1), 8)
        group("arm" + Sd, sh)
    link("head", "torso"); link("armL", "torso"); link("armR", "torso"); link("foreL", "armL"); link("foreR", "armR")

# ---------------- 날개 달린 맹금형 ----------------
def raptor(P):
    d, F, F2, B, S, G, E, T, EB, CL, TM = MM(P)
    H = 0.95
    for sx, Sd in ((-1, "L"), (1, "R")):
        x = sx * 0.17
        limb((x, 0.0, H), (x, 0.2, H * 0.6), 0.12, 0.08, F, 12); sph(0.08, (x, 0.2, H * 0.6), F2, (1, 1, 1), 10)
        limb((x, 0.2, H * 0.6), (x, -0.04, 0.16), 0.065, 0.04, B, 10)
        limb((x, -0.04, 0.16), (x, 0.14, 0.04), 0.04, 0.035, B, 8)
        for c in (-1, 0, 1): cone(0.02, 0.2, (x + c * 0.05, 0.32, 0.04), T, 5, (PI / 2, 0, 0))
        cone(0.02, 0.14, (x, -0.1, 0.07), T, 5, (-PI / 2.2, 0, 0))
        box((0.09, 0.07, 0.3), (x, 0.18, H * 0.6 - 0.02), S, 0.03, (0.3, 0, 0))
        group("leg" + Sd, (x, 0, H))
    ZT = H + 0.5
    sph(1, (0, 0, H + 0.1), F, (0.22, 0.24, 0.2), 20); sph(1, (0, 0.03, ZT), F, (0.3, 0.26, 0.36), 22); sph(1, (0, 0.14, ZT - 0.04), B, (0.22, 0.16, 0.3), 16)
    box((0.5, 0.06, 0.4), (0, 0.18, ZT + 0.05), S, 0.03, (0.12, 0, 0)); box((0.05, 0.02, 0.34), (0, 0.22, ZT + 0.05), G, 0.004, (0.12, 0, 0))
    for k in range(3): box((0.34 - k * 0.03, 0.06, 0.05), (0, 0.14, H + 0.32 - k * 0.07), S if k % 2 else G, 0.02)
    box((0.46, 0.28, 0.1), (0, 0.02, H + 0.02), CL, 0.025); box((0.46, 0.03, 0.04), (0, 0.17, H + 0.04), TM, 0.004)
    for k in range(7):  # 꼬리 깃
        a = (k - 3) * 0.2; cone(0.05, 0.75, (math.sin(a) * 0.35, -0.5, H - 0.08), F2 if k % 2 else F, 5, (-2.0, 0, -a))
    for k in range(6): cone(0.04, 0.2, (0, -0.1, ZT + 0.25 - k * 0.12), F2, 5, (-0.6, 0, 0))   # 등 깃털
    group("torso", (0, 0, H))
    hz = ZT + 0.52
    limb((0, 0.05, ZT + 0.3), (0, 0.18, hz - 0.08), 0.13, 0.11, F, 12)
    for k in range(10): cone(0.04, 0.2, (math.cos(k * 0.63) * 0.13, 0.17 + math.sin(k * 0.63) * 0.05, hz - 0.2), B, 5, (0, 0, 0))   # 목 깃털 컬러
    sph(1, (0, 0.2, hz + 0.04), F, (0.17, 0.2, 0.17), 20)
    cone(0.07, 0.3, (0, 0.46, hz - 0.02), G, 8, (-PI / 2, 0, 0)); cone(0.05, 0.14, (0, 0.55, hz - 0.1), G, 8, (PI * 0.8, 0, 0))   # 갈고리 부리
    for sx in (-1, 1):
        eye(sx, 0.11, 0.33, hz + 0.08, E, F2, 1.15); box((0.14, 0.06, 0.04), (sx * 0.12, 0.34, hz + 0.15), S, 0.01, (0, 0, sx * 0.5))
        for k in range(4): cone(0.025, 0.3 - k * 0.04, (sx * (0.12 + k * 0.03), -0.0, hz + 0.18 + k * 0.05), G if k % 2 == 0 else S, 5, (-0.7, sx * 0.4, 0))
    cone(0.04, 0.34, (0, 0.0, hz + 0.25), F2, 5, (-0.5, 0, 0))
    group("head", (0, 0.05, ZT + 0.3))
    # 날개 = 팔
    for sx, Sd in ((1, "R"), (-1, "L")):
        sh = (sx * 0.32, 0.0, ZT + 0.25); el = (sx * 0.9, -0.1, ZT + 0.6); wt = (sx * 1.6, -0.3, ZT + 0.2)
        limb(el, wt, 0.07, 0.04, F2, 8)
        for k in range(8):   # 바깥 날개깃
            t = k / 7; px = el[0] + (wt[0] - el[0]) * t; pz = el[2] + (wt[2] - el[2]) * t
            cone(0.055, 0.9 - t * 0.35, (px, -0.2 - t * 0.2, pz - 0.35), F if k % 2 else F2, 5, (-PI / 2 - 0.1, 0, 0))
        sph(0.1, wt, G, (1, 1.6, 0.6), 10)
        group("fore" + Sd, el)
        limb(sh, el, 0.1, 0.075, F, 10)
        for k in range(5): cone(0.05, 0.55 - k * 0.05, (sh[0] + (el[0] - sh[0]) * k / 4, -0.1, sh[2] + (el[2] - sh[2]) * k / 4 - 0.15), B if k % 2 else F, 5, (-PI / 2 - 0.1, 0, 0))
        sph(0.16, (sx * 0.38, 0.0, ZT + 0.32), S, (1, 1.1, 0.6), 14); cone(0.045, 0.34, (sx * 0.44, 0, ZT + 0.48), G, 6, (0, sx * 0.8, 0))
        group("arm" + Sd, sh)
    link("head", "torso"); link("armL", "torso"); link("armR", "torso"); link("foreL", "armL"); link("foreR", "armR")

# ---------------- 거인형 ----------------
def giant(P):
    d, F, F2, B, S, G, E, T, EB, CL, TM = MM(P)
    R = mat("stone%06x" % d["fur"], d["fur"], 0.1, 0.85); R2 = mat("stone%06x" % d["fur2"], d["fur2"], 0.1, 0.9)
    CR = mat("crys%06x" % d["glow"], d["glow"], 0.0, 0.2, 2.2); H = 0.9
    for sx, Sd in ((-1, "L"), (1, "R")):
        x = sx * 0.3
        box((0.3, 0.34, 0.5), (x, 0.02, 0.28), R, 0.06); box((0.36, 0.48, 0.14), (x, 0.08, 0.07), R2, 0.04)
        limb((x, 0.0, H), (x, 0.02, 0.45), 0.24, 0.2, R, 8); sph(0.2, (x, 0.04, 0.5), R2, (1, 1, 1), 8)
        box((0.26, 0.1, 0.22), (x, 0.2, 0.6), S, 0.03); cone(0.05, 0.25, (x, 0.26, 0.64), G, 5, (PI / 2, 0, 0))
        group("leg" + Sd, (x, 0, H))
    ZT = H + 0.62
    box((0.8, 0.5, 0.32), (0, 0, H + 0.05), R2, 0.06)                                         # 골반
    box((1.0, 0.62, 0.8), (0, 0.02, ZT), R, 0.1)                                              # 상체 블록
    box((0.74, 0.1, 0.62), (0, 0.34, ZT + 0.02), S, 0.04, (0.06, 0, 0)); box((0.07, 0.03, 0.52), (0, 0.4, ZT + 0.02), CR, 0.004)    # 흉판 + 발광 균열
    sph(0.14, (0, 0.43, ZT + 0.24), CR, (1, 0.5, 1), 10)
    for k in range(5): box((0.8 - k * 0.04, 0.12, 0.08), (0, 0.18, H + 0.22 - k * 0.0 + k * 0.0 + (k - 2) * 0.01 - 0.0), R2 if k % 2 else R, 0.03) if False else None
    for sx in (-1, 1):
        box((0.04, 0.02, 0.5), (sx * 0.28, 0.4, ZT), CR, 0.004, (0.0, 0, sx * 0.2))
    for k in range(6): cone(0.1 - k * 0.008, 0.55 - k * 0.04, (math.sin(k * 1.1) * 0.3, -0.34, ZT + 0.35 - k * 0.14), CR if k % 2 else R2, 5, (-0.5, 0, 0))   # 등 수정
    box((0.9, 0.35, 0.1), (0, 0.02, H + 0.0), CL, 0.03); box((0.9, 0.04, 0.04), (0, 0.2, H + 0.02), TM, 0.004)
    group("torso", (0, 0, H))
    hz = ZT + 0.85
    box((0.5, 0.42, 0.4), (0, 0.06, hz - 0.1), R, 0.07); box((0.52, 0.16, 0.18), (0, 0.2, hz - 0.02), S, 0.04)      # 머리 블록 + 눈 가리개
    for sx in (-1, 1):
        box((0.14, 0.05, 0.04), (sx * 0.14, 0.28, hz - 0.02), E, 0.01, (0, 0, sx * 0.4))
        cone(0.08, 0.5, (sx * 0.2, 0.0, hz + 0.18), G, 6, (0.0, sx * 0.35, 0)); cone(0.05, 0.3, (sx * 0.28, 0.0, hz + 0.1), R2, 6, (0.0, sx * 0.9, 0))
    box((0.22, 0.1, 0.06), (0, 0.26, hz - 0.2), R2, 0.02)
    group("head", (0, 0.05, ZT + 0.5))
    for sx, Sd in ((1, "R"), (-1, "L")):
        sh = (sx * 0.65, 0.0, ZT + 0.3); el = (sx * 0.85, 0.1, ZT - 0.2); wr = (sx * 0.85, 0.28, ZT - 0.78)
        limb(el, wr, 0.2, 0.16, R, 8); sph(0.18, wr, R2, (1, 1, 1), 8)
        box((0.4, 0.4, 0.42), (wr[0], wr[1] + 0.1, wr[2] - 0.22), R, 0.07); box((0.3, 0.1, 0.1), (wr[0], wr[1] + 0.3, wr[2] - 0.2), G, 0.02)   # 주먹
        for c in (-1, 0, 1): cone(0.04, 0.2, (wr[0] + c * 0.1, wr[1] + 0.32, wr[2] - 0.18), CR, 5, (PI / 2, 0, 0))
        group("fore" + Sd, el)
        limb(sh, el, 0.22, 0.2, R, 8); sph(0.2, el, R2, (1, 1, 1), 8)
        sph(0.34, (sx * 0.7, 0.0, ZT + 0.45), R2, (1, 1, 0.75), 10); sph(0.22, (sx * 0.75, 0.0, ZT + 0.6), S, (1, 1, 0.6), 10)
        cone(0.09, 0.45, (sx * 0.8, 0.0, ZT + 0.82), CR, 6, (0, sx * 0.5, 0))
        group("arm" + Sd, sh)
    link("head", "torso"); link("armL", "torso"); link("armR", "torso"); link("foreL", "armL"); link("foreR", "armR")

HERO = {
 # 뱀형
 "quill": (serpent, dict(fur=0x3a8a5a, fur2=0x0e2a1a, belly=0xe8e0a0, glow=0xffe040, trim=0xe0b04a)),
 "lily":  (serpent, dict(fur=0x8a4a9a, fur2=0x2a1036, belly=0xf0d8f8, glow=0xff6ad0, trim=0xe8c0ff, coil=1.15)),
 "brine": (serpent, dict(fur=0x2a7a9a, fur2=0x0a2a3a, belly=0xc8f0f8, glow=0x7dffe0, trim=0x80e0ff)),
 "dune":  (serpent, dict(fur=0xc8a050, fur2=0x4a3010, belly=0xfff0c0, glow=0xff7a2a, trim=0xe0a030, coil=0.9)),
 # 날개형
 "kite":  (raptor, dict(fur=0x8a5a3a, fur2=0x2a1608, belly=0xf0e0c8, glow=0xffe070, trim=0xe0b050)),
 "talon": (raptor, dict(fur=0xd8d0c0, fur2=0x4a3a2a, belly=0xffffff, glow=0xff9d5c, trim=0xe0a050)),
 "gale":  (raptor, dict(fur=0x6a9ac8, fur2=0x1a3858, belly=0xf4ffff, glow=0x9ff8ff, trim=0xc0e0ff)),
 "vesper":(raptor, dict(fur=0x5a4a7a, fur2=0x1a1430, belly=0xd8d0e8, glow=0xffd24a, trim=0xc0a0ff)),
 "polly": (raptor, dict(fur=0x2a9a5a, fur2=0x0a3a1c, belly=0xffe070, glow=0xff4a4a, trim=0xff6a6a)),
 # 거인형
 "titan": (giant, dict(fur=0x8a8a96, fur2=0x2a2c34, glow=0x7affd0, trim=0xe0b858, stl=0x4a5262)),
 "bastion":(giant, dict(fur=0x9a7a5a, fur2=0x3a2a1a, glow=0xffb03a, trim=0xe0a030, stl=0x50402e)),
 "pebble":(giant, dict(fur=0x6a8a7a, fur2=0x1c2e26, glow=0x9aff7a, trim=0xb0e8a0, stl=0x344a40)),
 "anvil": (giant, dict(fur=0x5a5a64, fur2=0x14141a, glow=0xff6a2a, trim=0xff9a3a, stl=0x2a2a34)),
 "rook":  (giant, dict(fur=0xa89a8a, fur2=0x3a3228, glow=0x9fd0ff, trim=0xd0d8e8, stl=0x5a5a6a)),
}
ONLY = os.environ.get("ONLY")
for nm, (fn, P) in HERO.items():
    if ONLY and nm not in ONLY.split(","): continue
    reset(); fn(P); export("h_" + nm); print("exported", nm)
