# 영웅 23종을 종마다 다른 체형/머리/꼬리/장식으로 만든다. make_models.py 의 헬퍼를 그대로 쓴다.
import os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "make_models.py")).read()
exec(_src[:_src.index("def run():")])

FWD = (-PI / 2, 0, 0)

def fur(c, dark=False):
    return mat("fur%06x" % c, c, 0.0, 0.8)

def eyes(zc, y, sp, col, s=1.0):
    EB = mat("eyeblk", 0x050608, 0.2, 0.25)
    for sx in (-1, 1):
        # 갸름한 아몬드 눈 + 발광 홍채 + 날카로운 눈썹
        sph(0.07 * s, (sx * sp, y, zc), GLOW(col, 12), (1.0, 0.45, 0.42), 12)
        box((0.1 * s, 0.03, 0.03 * s), (sx * sp, y + 0.02 * s, zc + 0.04 * s), EB, 0.004, (0.0, 0, sx * 0.42))
        sph(0.018 * s, (sx * sp, y + 0.03 * s, zc), EB, (0.6, 0.5, 1.4), 6)

def head_build(kind, S, hz):
    """머리를 (0,0,hz) 목 위에 만든다. S=스펙."""
    F, D, B, A = fur(S["fur"]), fur(S["dark"]), fur(S["belly"]), S["glow"]
    cz = hz + 0.2
    hr = S.get("hr", 0.2)
    DK = mat("dkplate", 0x20242e, 0.5, 0.4)
    HRN = mat("horn", 0xe8e0c8, 0.1, 0.5)
    if kind in ("fox", "lynx", "weasel", "badger", "raccoon", "porcupine"):
        sph(hr, (0, 0, cz), F, (1, 1.1, 0.95), 20)
        sph(hr * 0.62, (0, hr * 0.95, cz - 0.04), B, (0.8, 1.3, 0.7), 14)
        sph(0.03, (0, hr * 1.55, cz - 0.02), DK, (1, 1, 1), 8)
        for sx in (-1, 1):
            h = 0.36 if kind in ("fox", "lynx") else 0.2
            cone(0.09, h, (sx * hr * 0.7, -0.02, cz + hr * 0.95), F, 8, (0, sx * 0.25, 0))
            cone(0.05, h * 0.7, (sx * hr * 0.7, 0.0, cz + hr * 0.93), D, 8, (0, sx * 0.25, 0))
            if kind == "lynx": cone(0.02, 0.18, (sx * hr * 0.7, -0.02, cz + hr * 0.95 + h * 0.9), DK, 6, (0, sx * 0.25, 0))
        if kind == "badger" or kind == "raccoon":
            box((0.04, 0.3, 0.12), (0, hr * 0.7, cz + 0.03), D, 0.01); box((0.3, 0.04, 0.08), (0, hr * 0.98, cz + 0.07), DK, 0.01)
        if kind == "porcupine":
            for i in range(7): cone(0.03, 0.42, ((i - 3) * 0.06, -hr * 0.9 - 0.1 * (i % 2), cz + 0.05 + 0.05 * (3 - abs(i - 3))), D, 6, (0.7, 0, 0))
        if kind == "weasel": sph(hr * 0.9, (0, -0.1, cz), F, (1, 1.8, 0.8), 14)
        eyes(cz + 0.04, hr * 0.92, hr * 0.42, A)
    elif kind == "owl":
        sph(hr * 1.1, (0, 0, cz), F, (1.1, 0.95, 1.0), 20)
        for sx in (-1, 1):
            cyl(0.085, 0.085, 0.03, (sx * 0.09, hr, cz + 0.02), B, 18, (PI / 2, 0, 0)); cyl(0.055, 0.055, 0.04, (sx * 0.09, hr + 0.02, cz + 0.02), GLOW(A, 7), 18, (PI / 2, 0, 0))
            cone(0.05, 0.26, (sx * 0.15, 0, cz + hr * 1.05), D, 6, (0, sx * 0.4, 0))
        cone(0.045, 0.14, (0, hr * 1.1, cz - 0.03), mat("beak", 0xe8a23a, 0.2, 0.5), 8, (PI / 2 + 0.2, 0, 0))
    elif kind in ("hawk", "eagle", "heron"):
        sph(hr * 0.85, (0, 0, cz), F, (0.9, 1.05, 0.95), 18)
        L = 0.62 if kind == "heron" else 0.2
        cone(0.06, L, (0, hr * 0.8 + L / 2, cz - 0.02), mat("beak", 0xe8b23a, 0.2, 0.5), 8, (PI / 2 + 0.05, 0, 0))
        if kind != "heron": cone(0.045, 0.1, (0, hr * 0.8 + L * 0.9, cz - 0.09), mat("beak", 0xe8b23a, 0.2, 0.5), 6, (PI + 0.3, 0, 0))
        for i in range(4): cone(0.025, 0.3 - i * 0.03, (0, -0.06 - i * 0.04, cz + hr * 0.75), D, 5, (0.6 + i * 0.12, 0, 0))
        box((0.3, 0.06, 0.05), (0, hr * 0.7, cz + 0.08), D, 0.01) if kind != "heron" else None
        eyes(cz + 0.03, hr * 0.75, hr * 0.5, A, 0.8)
    elif kind == "bat":
        sph(hr * 0.9, (0, 0, cz), F, (1, 1, 1), 18)
        sph(hr * 0.5, (0, hr * 0.9, cz - 0.04), B, (1, 1, 0.8), 12)
        for sx in (-1, 1):
            cone(0.12, 0.55, (sx * 0.14, 0, cz + 0.32), F, 4, (0, sx * 0.3, 0)); cone(0.07, 0.4, (sx * 0.14, 0.02, cz + 0.3), D, 4, (0, sx * 0.3, 0))
            cone(0.015, 0.06, (sx * 0.04, hr * 1.3, cz - 0.1), HRN, 5, (PI, 0, 0))
        eyes(cz + 0.04, hr * 0.85, hr * 0.4, A)
    elif kind in ("boar", "rhino", "walrus", "mammoth"):
        sph(hr * 1.15, (0, 0.02, cz), F, (1.1, 1.05, 0.95), 20)
        if kind == "boar":
            cyl(0.1, 0.12, 0.26, (0, hr * 1.15, cz - 0.07), B, 14, (PI / 2, 0, 0)); cyl(0.11, 0.11, 0.03, (0, hr * 1.15 + 0.14, cz - 0.07), DK, 14, (PI / 2, 0, 0))
            for sx in (-1, 1): cone(0.04, 0.3, (sx * 0.1, hr * 1.1, cz - 0.1), HRN, 8, (0.25, sx * 0.1, 0)); cone(0.07, 0.18, (sx * 0.22, -0.03, cz + 0.17), F, 6)
        elif kind == "rhino":
            cyl(0.12, 0.14, 0.3, (0, hr * 1.1, cz - 0.07), B, 14, (PI / 2, 0, 0)); cone(0.08, 0.42, (0, hr * 1.2, cz + 0.07), HRN, 10, (-0.35, 0, 0)); cone(0.045, 0.2, (0, hr * 0.9, cz + 0.17), HRN, 8, (-0.2, 0, 0))
            for sx in (-1, 1): cone(0.06, 0.16, (sx * 0.22, -0.03, cz + 0.17), F, 6)
        elif kind == "walrus":
            for sx in (-1, 1): sph(0.1, (sx * 0.07, hr * 1.05, cz - 0.1), B, (1, 0.9, 0.9), 12); cone(0.035, 0.38, (sx * 0.09, hr * 1.0, cz - 0.28), HRN, 8, (PI, 0, 0))
        else:
            for sx in (-1, 1):
                cyl(0.3, 0.3, 0.03, (sx * 0.32, -0.05, cz + 0.02), F, 20, (0, PI / 2, 0)); cyl(0.2, 0.2, 0.035, (sx * 0.325, -0.03, cz + 0.02), D, 20, (0, PI / 2, 0))
                cone(0.05, 0.5, (sx * 0.12, hr * 1.1, cz - 0.4), HRN, 8, (0.1, sx * 0.1, 0))
            for i, (y, z) in enumerate(((0.25, -0.05), (0.3, -0.3), (0.28, -0.52))): sph(0.1 - i * 0.02, (0, hr * 0.9 + y * 0.6, cz + z), F, (1, 1, 1), 10)
            tor(0.0, 0.0, (0, 0, 0), F) if False else None
        eyes(cz + 0.07, hr * 1.1, hr * 0.5, A, 0.8)
    elif kind == "gorilla":
        sph(hr * 1.05, (0, 0, cz), F, (1.15, 1.0, 1.0), 20)
        box((0.36, 0.14, 0.1), (0, hr * 0.85, cz + 0.09), D, 0.03); box((0.3, 0.16, 0.16), (0, hr * 0.78, cz - 0.1), DK, 0.03)
        for sx in (-1, 1): sph(0.06, (sx * hr * 1.2, 0, cz), D, (0.5, 0.8, 1), 8)
        box((0.14, 0.03, 0.03), (0, hr * 0.99, cz + 0.02), GLOW(A, 7), 0.005)
        cone(0.12, 0.2, (0, -0.02, cz + hr * 1.0), D, 6)
    elif kind in ("tortoise", "armadillo", "newt"):
        L = 0.25 if kind == "tortoise" else 0.2
        sph(hr * 0.8, (0, 0.04, cz), F, (0.95, 1.3 if kind != "newt" else 1.0, 0.85), 16)
        if kind == "armadillo": cone(0.1, 0.35, (0, hr * 1.1, cz - 0.07), D, 8, (PI / 2 + 0.2, 0, 0)); [cone(0.07, 0.2, (sx * 0.11, 0, cz + 0.2), D, 6) for sx in (-1, 1)]
        if kind == "newt":
            box((0.34, 0.2, 0.1), (0, 0.06, cz), F, 0.04)
            for sx in (-1, 1):
                for k in range(3): cone(0.03, 0.2 + k * 0.04, (sx * (0.15 + k * 0.03), -0.1, cz + 0.02 - k * 0.04), mat("frill", 0xff9a4a, 0, 0.5, 0.6), 5, (0, sx * 1.1, 0))
        else: cone(0.06, 0.14, (0, hr * 0.9, cz - 0.04), HRN, 8, (PI / 2, 0, 0))
        eyes(cz + 0.04, hr * 0.78, hr * 0.5, A, 0.8)
    elif kind in ("wolf", "croc", "cat", "dog"):
        L = 0.38 if kind == "croc" else 0.3 if kind == "wolf" else 0.18
        sph(hr * 0.95, (0, 0, cz), F, (1, 1.05, 0.95), 18)
        sph(hr * 0.55, (0, hr * 0.8 + L * 0.5, cz - 0.04), B, (0.8, 1.0 + L * 2, 0.7), 14)
        sph(0.03, (0, hr * 0.8 + L * 1.0, cz - 0.02), DK, (1, 1, 1), 8)
        for sx in (-1, 1):
            cone(0.09, 0.3 if kind != "dog" else 0.18, (sx * hr * 0.7, -0.02, cz + hr * 0.9), F, 7, (0, sx * 0.25, 0 if kind != "dog" else sx * 0.9))
            if kind == "croc": sph(0.05, (sx * 0.1, hr * 0.5, cz + 0.17), F, (1, 1, 1), 8); cone(0.015, 0.06, (sx * 0.07, hr * 1.0 + L * 0.8, cz - 0.08), HRN, 5, (PI, 0, 0))
        if kind == "cat": [box((0.2, 0.005, 0.005), (sx * 0.13, hr * 1.0, cz - 0.04 + k * 0.025), HRN, 0.001) for sx in (-1, 1) for k in range(3)]
        eyes(cz + 0.05, hr * 0.9, hr * 0.42, A)
    elif kind in ("llama", "giraffe", "otter", "skunk", "sloth", "meerkat", "beetle", "crab"):
        sph(hr * (0.95 if kind != "sloth" else 1.05), (0, 0, cz), F, (1.0, 1.05, 0.95), 18)
        if kind == "llama":
            sph(hr * 0.6, (0, hr * 0.8, cz - 0.07), B, (0.8, 1.2, 0.9), 14)
            for sx in (-1, 1): cone(0.05, 0.4, (sx * 0.1, -0.02, cz + hr * 0.95), F, 6, (0, sx * 0.1, 0)); cone(0.05, 0.3, (sx * 0.1, 0.0, cz + hr * 0.95), D, 6)
        elif kind == "giraffe":
            sph(hr * 0.6, (0, hr * 0.8, cz - 0.05), B, (0.8, 1.3, 0.8), 12)
            for sx in (-1, 1): cyl(0.015, 0.015, 0.22, (sx * 0.08, 0, cz + hr * 1.0 + 0.1), HRN, 6); sph(0.04, (sx * 0.08, 0, cz + hr * 1.0 + 0.22), D, (1, 1, 1), 8); sph(0.05, (sx * hr * 0.9, 0, cz + 0.08), F, (0.5, 1.4, 0.6), 8)
            [sph(0.035, (0.1 * (i % 2 * 2 - 1), 0.1 + i * 0.03, cz + 0.12 - i * 0.04), D, (1, 1, 1), 6) for i in range(4)]
        elif kind == "otter":
            sph(hr * 0.55, (0, hr * 0.85, cz - 0.05), B, (1.2, 0.9, 0.8), 12); sph(0.03, (0, hr * 1.3, cz - 0.04), DK, (1, 1, 1), 8)
            for sx in (-1, 1): sph(0.05, (sx * hr * 0.75, 0, cz + hr * 0.7), F, (0.8, 0.6, 1), 8); [box((0.18, 0.005, 0.005), (sx * 0.13, hr * 1.2, cz - 0.1 + k * 0.03), HRN, 0.001) for k in range(2)]
        elif kind == "skunk":
            sph(hr * 0.5, (0, hr * 0.8, cz - 0.04), D, (0.9, 1.1, 0.8), 12); box((0.07, 0.3, 0.02), (0, 0.0, cz + hr * 0.95), B, 0.005); box((0.07, 0.3, 0.02), (0, -0.2, cz + hr * 0.7), B, 0.005)
            for sx in (-1, 1): sph(0.06, (sx * hr * 0.75, -0.02, cz + hr * 0.8), D, (1, 0.6, 1), 8)
        elif kind == "sloth":
            sph(hr * 0.5, (0, hr * 0.85, cz - 0.07), B, (1, 0.8, 0.8), 12); sph(0.04, (0, hr * 1.2, cz - 0.07), DK, (1, 1, 1), 8)
            for sx in (-1, 1): sph(0.08, (sx * 0.1, hr * 0.88, cz + 0.03), DK, (1, 0.4, 1.8), 8)
        elif kind == "meerkat":
            sph(hr * 0.55, (0, hr * 0.8, cz - 0.05), B, (0.8, 1.2, 0.8), 12); sph(0.03, (0, hr * 1.25, cz - 0.04), DK, (1, 1, 1), 8)
            for sx in (-1, 1): sph(0.045, (sx * hr * 0.85, 0, cz + 0.05), D, (0.5, 0.8, 1), 8); sph(0.07, (sx * 0.1, hr * 0.8, cz + 0.02), D, (1, 0.5, 1.2), 8)
        elif kind == "beetle":
            for sx in (-1, 1): cone(0.05, 0.28, (sx * 0.09, hr * 0.95, cz - 0.1), HRN, 6, (PI / 2 + 0.3, sx * 0.3, 0)); cyl(0.012, 0.012, 0.4, (sx * 0.1, 0.1, cz + hr * 0.9 + 0.2), D, 6, (0, sx * 0.4, 0))
            cone(0.1, 0.38, (0, hr * 0.3, cz + hr * 1.1), HRN, 8, (-0.7, 0, 0))
        elif kind == "crab":
            for sx in (-1, 1): cyl(0.012, 0.012, 0.22, (sx * 0.1, hr * 0.5, cz + hr * 0.95), D, 6); sph(0.05, (sx * 0.1, hr * 0.5, cz + hr * 0.95 + 0.12), mat("eyew", 0xf4f4f0, 0, 0.3), (1, 1, 1), 8)
            box((0.3, 0.04, 0.03), (0, hr * 0.9, cz - 0.1), DK, 0.005)
        eyes(cz + 0.05, hr * 0.9, hr * 0.42, A, 0.9)
    elif kind in ("bear", "bull", "lion", "rabbit", "mouse"):
        sph(hr * (1.05 if kind in ("bear", "bull", "lion") else 0.9), (0, 0, cz), F, (1.05, 1.0, 0.98), 20)
        if kind in ("bear", "lion", "bull"):
            sph(hr * 0.6, (0, hr * 0.85, cz - 0.05), B, (0.9, 0.9, 0.7), 14); sph(0.035, (0, hr * 1.35, cz - 0.03), DK, (1, 1, 1), 8)
        if kind == "bear":
            for sx in (-1, 1): sph(0.09, (sx * hr * 0.8, -0.02, cz + hr * 0.85), F, (1, 0.6, 1), 10)
        elif kind == "bull":
            for sx in (-1, 1): cone(0.07, 0.38, (sx * hr * 1.0, 0, cz + 0.1), HRN, 8, (0, sx * 1.1, 0)); cone(0.06, 0.2, (sx * hr * 0.95, -0.02, cz + 0.02), F, 6, (0, sx * 1.4, 0))
            tor(0.07, 0.015, (0, hr * 1.3, cz - 0.1), mat("ring", 0xe8c36a, 0.8, 0.3), (PI / 2, 0, 0))
        elif kind == "lion":
            for i in range(14):
                a = i / 14 * 2 * PI; cone(0.07, 0.3, (math.sin(a) * 0.26, -0.06, cz + math.cos(a) * 0.26), D, 6, (0, 0, -a))
            for sx in (-1, 1): sph(0.06, (sx * hr * 0.8, 0, cz + hr * 0.75), F, (1, 0.6, 1), 8)
        elif kind == "rabbit":
            sph(hr * 0.5, (0, hr * 0.8, cz - 0.05), B, (0.9, 1.0, 0.8), 12); sph(0.03, (0, hr * 1.2, cz - 0.04), DK, (1, 1, 1), 8)
            for sx in (-1, 1): sph(1, (sx * 0.09, -0.02, cz + 0.55), F, (0.07, 0.06, 0.4), 10); sph(1, (sx * 0.09, 0.0, cz + 0.55), D, (0.04, 0.05, 0.3), 8)
        elif kind == "mouse":
            for sx in (-1, 1): cyl(0.15, 0.15, 0.03, (sx * 0.22, -0.02, cz + 0.17), F, 16, (PI / 2, 0, 0)); cyl(0.1, 0.1, 0.035, (sx * 0.22, 0.0, cz + 0.17), D, 16, (PI / 2, 0, 0))
            sph(hr * 0.55, (0, hr * 0.8, cz - 0.05), B, (0.8, 1.1, 0.7), 12); sph(0.03, (0, hr * 1.35, cz - 0.04), DK, (1, 1, 1), 8)
        eyes(cz + 0.05, hr * 0.92, hr * 0.42, A)
    elif kind in ("frog", "panda", "penguin", "shark", "parrot", "ram", "deer"):
        sph(hr * (1.1 if kind in ("frog", "panda") else 0.95), (0, 0, cz), F if kind != "panda" else B, (1.1 if kind == "frog" else 1, 1, 0.95), 20)
        if kind == "frog":
            for sx in (-1, 1): sph(0.07, (sx * 0.13, 0.05, cz + hr * 0.9), F, (1, 1, 1), 10); sph(0.04, (sx * 0.13, 0.11, cz + hr * 0.95), GLOW(A, 8), (1, 0.4, 1), 8)
            box((0.34, 0.03, 0.03), (0, hr * 0.9, cz - 0.07), DK, 0.005)
        elif kind == "panda":
            for sx in (-1, 1): sph(0.08, (sx * hr * 0.75, 0, cz + hr * 0.8), D, (1, 0.6, 1), 10); sph(0.07, (sx * 0.1, hr * 0.85, cz + 0.02), D, (1, 0.5, 1.3), 10)
            sph(0.04, (0, hr * 1.0, cz - 0.03), DK, (1, 1, 1), 8)
        elif kind == "penguin":
            cone(0.07, 0.2, (0, hr * 0.9, cz - 0.03), mat("beak", 0xffb030, 0.2, 0.5), 8, (PI / 2, 0, 0)); sph(hr * 0.9, (0, hr * 0.25, cz - 0.04), B, (0.9, 0.6, 0.9), 12)
        elif kind == "shark":
            cone(0.1, 0.4, (0, -0.02, cz + hr * 1.0), D, 4, (0.1, 0, 0)); cone(0.13, 0.35, (0, hr * 0.8, cz - 0.02), F, 10, (PI / 2, 0, 0))
            box((0.26, 0.04, 0.03), (0, hr * 1.0, cz - 0.08), HRN, 0.005); [cone(0.01, 0.05, (sx * 0.07, hr * 1.0, cz - 0.1), HRN, 4, (PI, 0, 0)) for sx in (-1, 1)]
        elif kind == "parrot":
            cone(0.07, 0.17, (0, hr * 0.85, cz - 0.02), mat("beak", 0x303030, 0.2, 0.5), 8, (PI / 2 + 0.3, 0, 0))
            for i in range(5): cone(0.03, 0.3, ((i - 2) * 0.05, -0.05, cz + hr * 0.8 + 0.04 * (2 - abs(i - 2))), mat("frill", 0xff4a4a, 0, 0.5, 0.4) if i % 2 else mat("frill", 0x4aaaff, 0, 0.5, 0.4), 5, (0.3 * (i - 2), 0, 0))
        elif kind == "ram":
            for sx in (-1, 1): tor(0.14, 0.05, (sx * 0.2, 0.0, cz + 0.05), HRN, (PI / 2, 0, 0.3 * sx))
        elif kind == "deer":
            cone(0.1, 0.25, (0, hr * 0.85, cz - 0.04), B, 8, (PI / 2, 0, 0))
            for sx in (-1, 1):
                for k in range(3): cone(0.025, 0.3, (sx * (0.1 + k * 0.05), -0.03, cz + hr * 0.9 + k * 0.12), HRN, 5, (0, sx * (0.5 + k * 0.2), 0))
        eyes(cz + 0.04, hr * (1.0 if kind in ("frog", "panda") else 0.85), hr * 0.45, A, 0.8)
    else:
        raise Exception("head " + kind)

def robot_head(kind, S, hz):
    cz = hz + 0.2
    M, M2 = mat("rb%06x" % S["fur"], S["fur"], 0.75, 0.38), mat("rb%06x" % S["dark"], S["dark"], 0.6, 0.45)
    A = S["glow"]
    if kind == "drone":
        sph(0.24, (0, 0, cz), M, (1, 1, 1), 22); cyl(0.22, 0.22, 0.04, (0, 0.18, cz), GLOW(A, 6), 20, (PI / 2, 0, 0)); tor(0.34, 0.02, (0, 0, cz), GLOW(A, 6), (PI / 2.4, 0, 0)); tor(0.28, 0.015, (0, 0, cz + 0.04), M2, (PI / 2.4, 0.5, 0))
    elif kind == "clock":
        box((0.34, 0.3, 0.3), (0, 0, cz), M, 0.05); box((0.3, 0.05, 0.1), (0, 0.16, cz + 0.02), GLOW(A, 8), 0.01)
        for sx in (-1, 1): cyl(0.06, 0.06, 0.1, (sx * 0.2, 0, cz), M2, 10, (0, PI / 2, 0)); cyl(0.14, 0.14, 0.03, (sx * 0.13, 0, cz + 0.2), M2, 10)
        cyl(0.015, 0.015, 0.3, (0.1, 0, cz + 0.4), M2, 6)
    elif kind == "dish":
        sph(0.2, (0, 0, cz), M, (1, 1, 0.9), 18); cyl(0.3, 0.05, 0.1, (0, 0.05, cz + 0.28), M2, 20, (-0.6, 0, 0)); cyl(0.015, 0.015, 0.2, (0, 0.05, cz + 0.2), M, 6); sph(0.04, (0, 0.17, cz + 0.4), GLOW(A, 8), (1, 1, 1), 8)
        box((0.26, 0.06, 0.08), (0, 0.15, cz), GLOW(A, 8), 0.01)
    elif kind == "anvil":
        box((0.5, 0.3, 0.14), (0, 0, cz + 0.12), M, 0.04); box((0.3, 0.3, 0.16), (0, 0, cz), M2, 0.04); box((0.2, 0.05, 0.06), (0, 0.16, cz), GLOW(A, 8), 0.01)
        cone(0.12, 0.3, (0.3, 0, cz + 0.12), M, 8, (0, PI / 2, 0))
    elif kind == "knight":
        box((0.3, 0.3, 0.34), (0, 0, cz), M, 0.06); box((0.3, 0.04, 0.05), (0, 0.16, cz + 0.02), GLOW(A, 8), 0.01); cone(0.08, 0.4, (0, -0.05, cz + 0.37), mat("frill", 0xc03030, 0, 0.5), 6)
        box((0.04, 0.3, 0.08), (0, 0.04, cz + 0.2), M2, 0.01)
    elif kind == "saucer":
        cyl(0.34, 0.34, 0.05, (0, 0, cz + 0.03), M, 24); sph(0.18, (0, 0, cz + 0.12), mat("glass", 0x88d8ff, 0.1, 0.1, 1.5), (1, 1, 0.9), 16); sph(0.05, (0, 0.12, cz + 0.1), GLOW(A, 8), (1, 1, 1), 8)
    elif kind == "mech":
        box((0.42, 0.34, 0.26), (0, 0, cz + 0.02), M, 0.05); sph(0.09, (-0.1, 0.17, cz + 0.05), GLOW(A, 8), (1, 1, 1), 10); sph(0.09, (0.1, 0.17, cz + 0.05), GLOW(A, 8), (1, 1, 1), 10)
        cyl(0.03, 0.03, 0.3, (0.2, 0, cz + 0.28), M2, 6); cyl(0.03, 0.03, 0.2, (-0.2, 0, cz + 0.23), M2, 6)
    elif kind == "turret":
        cyl(0.26, 0.3, 0.26, (0, 0, cz), M, 8); cyl(0.06, 0.06, 0.4, (0, 0.3, cz + 0.02), M2, 10, (PI / 2, 0, 0)); box((0.36, 0.05, 0.05), (0, 0.24, cz + 0.1), GLOW(A, 8), 0.01)
        cyl(0.2, 0.2, 0.06, (0, 0, cz + 0.16), M2, 8)


import zlib
def outfit_torso(S, H, th, tw, td, ZT):
    h = zlib.crc32(S["id"].encode()); st = h % 6
    CL = mat("CLOTH", 0x24478f, 0, 0.8); CL2 = mat("CLOTH2", 0x16294a, 0, 0.8)
    A = S["glow"]; GM = mat("acc%06x" % A, A, 0.0, 0.5, 0.5)
    if st in (0, 3):   # 망토
        L = 0.55 + (h >> 4) % 5 * 0.07
        box((tw * 2.0, 0.035, L), (0, -td - 0.06, ZT + th * 0.35 - L * 0.5), CL, 0.015, (0.12, 0, 0))
        box((tw * 2.3, 0.04, 0.07), (0, -td - 0.05, ZT + th * 0.42), CL2, 0.02)
    elif st == 1:      # 머플러
        tor(tw * 0.85, 0.07, (0, 0.0, ZT + th * 0.46), CL, (0, 0, 0))
        box((0.1, 0.035, 0.4), (tw * 0.6, td + 0.03, ZT + th * 0.1), CL, 0.015, (0, 0.1, 0.15)); box((0.1, 0.035, 0.12), (tw * 0.6, td + 0.05, ZT - th * 0.2), GM, 0.01)
    elif st == 2:      # 판초 (원뿔)
        cone(tw * 1.9, th * 0.9, (0, 0, ZT + th * 0.05), CL, 16, (PI, 0, 0)); tor(tw * 1.5, 0.025, (0, 0, ZT - th * 0.34), GM, (0, 0, 0))
    elif st == 4:      # 배낭 + 가슴 보석
        box((tw * 1.2, 0.16, th * 0.7), (0, -td - 0.1, ZT + 0.0), CL2, 0.05); sph(0.045, (0, td * 1.0, ZT + th * 0.25), GLOW(A, 9), (1, 0.6, 1), 10)
    else:              # 어깨 망토 짧게 + 허리 술
        box((tw * 2.4, 0.04, 0.25), (0, -td - 0.04, ZT + th * 0.3), CL, 0.02, (0.2, 0, 0))
        for k in range(5): cone(0.025, 0.16, (-tw * 0.8 + k * tw * 0.4, td * 0.9, H + 0.05), GM, 6, (PI, 0, 0))

def outfit_head(S, hz, cz):
    h = zlib.crc32(S["id"].encode()) >> 3; hr = S.get("hr", 0.2); top = cz + hr * 1.0
    st = h % 6
    A = S["glow"]; ST = mat("steelhd", 0x7a8294, 0.35, 0.45); DK = mat("dkhd", 0x14161c, 0.7, 0.4); GM = mat("acc%06x" % A, A, 0.0, 0.4, 1.4)
    if S["head"] in ("hawk", "eagle", "heron", "owl", "parrot", "penguin"): st = 3 + (h % 3)
    # 얼굴 아래 마스크/이마 보호대는 전부 공통: 이마 가로 철판 + 광선
    box((hr * 1.35, 0.03, 0.05), (0, hr * 0.78, cz + hr * 0.52), ST, 0.012, (-0.2, 0, 0)); box((hr * 0.9, 0.02, 0.012), (0, hr * 0.83, cz + hr * 0.52), GM, 0.002, (-0.2, 0, 0))
    if st == 0:   # 휘어진 뿔 한 쌍
        for sx in (-1, 1):
            cone(0.05, 0.42, (sx * hr * 0.6, 0.0, top + 0.1), DK, 8, (0.0, sx * 0.55, 0)); cone(0.03, 0.3, (sx * hr * 1.0, 0.0, top + 0.3), ST, 8, (0.0, sx * 1.0, 0))
    elif st == 1: # 가시 왕관
        tor(hr * 0.8, 0.03, (0, -0.01, top - 0.01), ST, (0, 0, 0)); [cone(0.028, 0.16 + 0.07 * (i % 2), (math.cos(a) * hr * 0.8, math.sin(a) * hr * 0.8 - 0.01, top + 0.08), GM if i % 2 else ST, 6) for i, a in enumerate([i * PI / 3.5 for i in range(7)])]
    elif st == 2: # 후드 + 어깨까지 내려오는 두건
        sph(hr * 1.14, (0, -0.04, cz + hr * 0.1), DK, (1, 1, 0.8), 18); sph(hr * 0.5, (0, 0.04, top + hr * 0.45), DK, (0.9, 1.4, 1.1), 12); box((hr * 1.7, 0.05, 0.08), (0, hr * 0.7, cz + hr * 0.62), GM, 0.01, (-0.2, 0, 0))
    elif st == 3: # 날개형 투구 장식
        for sx in (-1, 1):
            for k in range(3): cone(0.03, 0.34 - k * 0.07, (sx * (hr * 0.8 + k * 0.05), -0.02, cz + hr * 0.4 + k * 0.09), ST if k % 2 else GM, 5, (0.0, sx * (0.9 + k * 0.15), 0))
    elif st == 4: # 중앙 칼날 볏
        for k in range(4): cone(0.035, 0.34 - k * 0.04, (0, -0.1 - k * 0.07, top + 0.02 - k * 0.03), ST if k % 2 == 0 else GM, 4, (-0.55 - k * 0.12, 0, 0))
    else:         # 반가면 + 귀 장식
        box((hr * 1.5, 0.05, hr * 0.7), (0, hr * 0.82, cz - hr * 0.35), ST, 0.02); [cone(0.04, 0.3, (sx * hr * 0.95, 0, top - 0.02), DK, 6, (0, sx * 0.5, 0)) for sx in (-1, 1)]

def build_creature(S):
    S = dict(S); _h = zlib.crc32(S["id"].encode()) % 5
    if not S.get("fixed") and not S.get("robot"):
        _m = [(1.0,1.0,1.0,1.0,1.0),(1.35,0.82,0.78,1.0,1.05),(0.86,1.14,1.2,0.85,0.9),(1.05,1.0,0.85,1.3,1.1),(1.2,0.9,1.0,0.8,0.8)][_h]
        S["hr"] = S.get("hr", 0.2) * _m[0]; S["th"] = S.get("th", 0.5) * _m[1]; S["hip"] = S.get("hip", 0.9) * _m[2]
        S["tw"] = S.get("tw", 0.22) * _m[3]; S["arm"] = S.get("arm", 0.4) * _m[4]
    F, D, B, A = fur(S["fur"]), fur(S["dark"]), fur(S["belly"]), S["glow"]
    rob = S.get("robot", False)
    BM = mat("rb%06x" % S["fur"], S["fur"], 0.75, 0.38) if rob else F
    BM2 = mat("rb%06x" % S["dark"], S["dark"], 0.6, 0.45) if rob else D
    H = S.get("hip", 0.9); tw = S.get("tw", 0.22); th = S.get("th", 0.5); td = S.get("td", 0.18); lt = S.get("lt", 0.08)
    sw = S.get("shoulder", tw * 1.25); al = S.get("arm", 0.4)
    ZT = H + th * 0.5
    big = S.get("brute", False)
    # 다리
    for sx, Sd in ((-1, "L"), (1, "R")):
        x = sx * tw * 0.6
        if S.get("hover"):
            cone(0.1, 0.5, (x, 0, H * 0.5), BM2, 10, (PI, 0, 0)); sph(0.07, (x, 0, 0.1), GLOW(A, 8), (1, 1, 0.6), 10)
        else:
            knee = S.get("digi", 0.0)
            limb((x, 0, H), (x, -knee, H * 0.5), lt * 1.15, lt * 0.8, BM, 12)
            limb((x, -knee, H * 0.5), (x, 0.0, 0.08), lt * 0.8, lt * 0.65, BM2 if rob else BM, 12)
            foot = S.get("foot", 0.26)
            box((lt * 2.2, foot, 0.09), (x, foot * 0.25, 0.05), BM2, 0.03)
            cyl(lt * 1.0, lt * 1.15, 0.12, (x, -(S.get('digi', 0.0)) * 0.0, 0.24), BM2, 12)
            if S.get("claws"): [cone(0.02, 0.1, (x + (i - 1) * 0.04, foot * 0.55, 0.05), mat("horn", 0xe8e0c8, 0.1, 0.5), 5, (PI / 2, 0, 0)) for i in range(3)]
        group("leg" + Sd, (x, 0, H))
    # 몸통
    tk = S.get("torso", "ell")
    if tk == "ell": sph(1, (0, 0, ZT), F, (tw, td, th * 0.58), 22)
    elif tk == "box": box((tw * 2, td * 2, th), (0, 0, ZT), BM, 0.06)
    elif tk == "barrel": cyl(tw, tw * 0.85, th, (0, 0, ZT), BM, 14)
    elif tk == "dome": sph(1, (0, 0, ZT), F, (tw * 1.1, td * 1.2, th * 0.6), 22)
    box((tw * 1.6, td * 1.7 + 0.02, 0.1), (0, 0, H + 0.06), mat("CLOTH", 0x24478f, 0, 0.8), 0.02)        # 허리 천(팀색)
    box((tw * 1.2, 0.03, th * 0.7), (0, td * 0.95, ZT - 0.02), mat("CLOTH", 0x24478f, 0, 0.8), 0.01)     # 앞 천
    box((tw * 1.1, 0.03, 0.05), (0, td * 1.0, ZT + th * 0.28), mat("TEAM", 0x3b82f6, 0, 0.4, 2.0), 0.005)   # 가슴 팀 띠
    cyl(0.05, 0.05, 0.03, (0, td * 1.05, H + 0.09), GLOW(A, 5), 10, (PI / 2, 0, 0))
    box((tw * 1.3, 0.05, th * 0.85), (0, -td * 1.0, ZT - 0.05), mat("CLOTH2", 0x16294a, 0, 0.8), 0.015)
    if S.get("shell"): sph(1, (0, -td * 0.8, ZT + 0.1), BM2 if rob else D, (tw * 1.5, td * 1.6, th * 0.8), 20); [tor(tw * 1.35 - i * 0.05, 0.03, (0, -td * 0.6, ZT + 0.05 + i * 0.12), mat("horn", 0xe8e0c8, 0.1, 0.5), (0.3, 0, 0)) for i in range(3)]
    if S.get("plates"): [tor(tw * 1.05, 0.04, (0, 0, H + 0.12 + i * 0.13), BM2 if rob else D, (0, 0, 0)) for i in range(4)]
    if S.get("pack"): box((tw * 1.4, 0.2, th * 0.7), (0, -td - 0.08, ZT + 0.05), BM2, 0.04); cyl(0.05, 0.05, 0.35, (tw * 0.5, -td - 0.12, ZT + 0.4), BM, 8)
    for ws in S.get("wings", []):
        for sx in (-1, 1):
            for k in range(4): cone(0.05, 0.7 - k * 0.08, (sx * (tw + 0.15 + k * 0.07), -td - 0.12, ZT + 0.2 - k * 0.07), D if k % 2 else F, 5, (0.3, 0, sx * (1.3 - k * 0.12)))
    tl = S.get("tail")
    if tl == "bushy": sph(1, (0, -td - 0.35, H + 0.1), F, (0.16, 0.45, 0.16), 14); sph(1, (0, -td - 0.65, H + 0.25), B, (0.12, 0.22, 0.12), 10)
    elif tl == "long": cone(0.08, 0.8, (0, -td - 0.4, H + 0.05), F, 8, (-1.9, 0, 0))
    elif tl == "lizard": cone(0.14, 1.0, (0, -td - 0.5, H - 0.05), F, 10, (-1.75, 0, 0)); [cone(0.03, 0.14, (0, -td - 0.2 - i * 0.18, H + 0.08 - i * 0.02), mat("frill", 0xff9a4a, 0, 0.5, 0.6), 5) for i in range(4)]
    elif tl == "stub": sph(0.08, (0, -td - 0.06, H + 0.12), B, (1, 1, 1), 10)
    elif tl == "pipe": cyl(0.04, 0.04, 0.4, (0.1, -td - 0.1, ZT + 0.2), BM2, 8); sph(0.05, (0.1, -td - 0.1, ZT + 0.42), GLOW(A, 6), (1, 1, 1), 8)
    _ST = mat("steelar", 0x8a92a4, 0.35, 0.45); _GM = mat("acc%06x" % A, A, 0.0, 0.4, 1.6)
    if not rob:
        box((tw * 1.55, 0.07, th * 0.8), (0, td * 0.92, ZT + th * 0.05), _ST, 0.035, (0.08, 0, 0))                  # 가슴 흉갑
        box((0.05, 0.02, th * 0.7), (0, td * 0.98 + 0.03, ZT + th * 0.05), _GM, 0.004)                                 # 중앙 발광 라인
        for k in range(3): box((tw * 1.3 - k * 0.1, 0.05, 0.055), (0, td * 0.85, ZT - th * 0.38 - k * 0.06), _ST, 0.02)  # 복부 판금
    for sx in (-1, 1):
        if not rob:
            sph(sw * 0.62, (sx * (sw + 0.03), 0, ZT + th * 0.42), _ST, (1.0, 1.05, 0.62), 16)                         # 견갑 1층
            sph(sw * 0.5, (sx * (sw + 0.05), 0, ZT + th * 0.5), F, (1.0, 1.0, 0.5), 14)
            cone(0.045, 0.3 + 0.1 * big, (sx * (sw + 0.12), 0, ZT + th * 0.62), _GM, 6, (0, sx * 0.9, 0)); cone(0.035, 0.22, (sx * (sw + 0.02), 0.08, ZT + th * 0.66), _ST, 6, (0.4, sx * 0.4, 0))
            box((0.1, 0.12, 0.2), (sx * (tw * 0.6), 0.05, H + 0.03), _ST, 0.03)                                         # 허벅지 갑옷
        if S.get("spikes"): cone(0.07, 0.36, (sx * (sw + 0.05), 0, ZT + th * 0.5 + 0.15), mat("horn", 0xe8e0c8, 0.1, 0.5), 7, (0, sx * 0.5, 0))
    outfit_torso(S, H, th, tw, td, ZT)
    group("torso", (0, 0, H))
    # 머리
    nk = S.get("neck", 0.0)
    if nk: limb((0, 0, H + th - 0.05), (0, 0.04, H + th + nk), 0.07, 0.06, F, 10)
    hz = H + th + nk - 0.06
    robot_head(S["head"], S, hz) if rob else head_build(S["head"], S, hz)
    if not S.get("robot"): outfit_head(S, hz, hz + 0.2)
    group("head", (0, 0, H + th - 0.05))
    # 팔
    for sx, Sd in ((1, "R"), (-1, "L")):
        sh = (sx * sw, 0, ZT + th * 0.38)
        el = (sx * (sw + 0.05), 0.12, ZT + th * 0.38 - al * 0.5)
        wr = (sx * (sw + 0.04), 0.22 + (0.15 if Sd == "R" else 0), ZT + th * 0.38 - al * 0.9)
        wm = S.get("armr", 0.075)
        limb(el, wr, wm * 0.85, wm * 0.7, BM, 10)
        cyl(wm * 1.05, wm * 1.05, 0.09, tuple((Vector(wr) * 0.8 + Vector(el) * 0.2)), BM2, 10)
        (box((0.12, 0.14, 0.14), wr, BM2, 0.03) if rob or big else sph(wm * 1.1, wr, D, (1, 1, 1), 10))
        if Sd == "R" and S.get("weapon") == "hammer":
            cyl(0.03, 0.03, 1.2, (wr[0], wr[1] + 0.1, wr[2] + 0.1), WOOD(), 8, (0, 0, 0)); cyl(0.2, 0.2, 0.42, (wr[0], wr[1] + 0.1, wr[2] + 0.72), BM2 if rob else DSTEEL(), 14, (0, PI / 2, 0)); cyl(0.21, 0.21, 0.06, (wr[0] + 0.2, wr[1] + 0.1, wr[2] + 0.72), GOLD(), 14, (0, PI / 2, 0)); cyl(0.21, 0.21, 0.06, (wr[0] - 0.2, wr[1] + 0.1, wr[2] + 0.72), GOLD(), 14, (0, PI / 2, 0))
        if Sd == "L" and S.get("weapon") in ("hammer", "shield"):
            cyl(0.3, 0.3, 0.07, (wr[0] - 0.05, wr[1] + 0.15, wr[2] + 0.1), BM2 if rob else DSTEEL(), S.get("shieldv", 8), (0, PI / 2, 0)); cyl(0.12, 0.12, 0.09, (wr[0] - 0.09, wr[1] + 0.15, wr[2] + 0.1), GLOW(A, 5), 12, (0, PI / 2, 0))
        group("fore" + Sd, el)
        limb(sh, el, wm * 1.2, wm * 0.9, BM, 10)
        sph(wm * 1.15, el, BM2 if rob else D, (1, 1, 1), 8)
        group("arm" + Sd, sh)
    # 소총(저격수)
    if S.get("weapon") == "rifle":
        gx, gz = 0.3, ZT + 0.1
        box((0.09, 0.5, 0.17), (gx, 0.42, gz), DSTEEL(), 0.025); box((0.07, 0.34, 0.22), (gx, 0.1, gz - 0.03), LEATHER(), 0.04)
        cyl(0.028, 0.028, 0.9, (gx, 1.15, gz + 0.04), STEEL(), 12, (PI / 2, 0, 0)); cyl(0.055, 0.055, 0.4, (gx, 0.55, gz + 0.18), DSTEEL(), 14, (PI / 2, 0, 0))
        cyl(0.048, 0.048, 0.02, (gx, 0.77, gz + 0.18), GLOW(A, 9), 14, (PI / 2, 0, 0)); box((0.1, 0.18, 0.02), (gx, 0.26, gz + 0.1), GOLD(), 0.005)
        group("gun", (gx, 0.2, gz))
    link("head", "torso"); link("armL", "torso"); link("armR", "torso"); link("foreL", "armL"); link("foreR", "armR")
    if S.get("weapon") == "rifle": link("gun", "torso")

SP = {}
def sp(id, head, fur_, dark, belly, glow, **kw):
    d = dict(id=id, head=head, fur=fur_, dark=dark, belly=belly, glow=glow); d.update(kw); SP[id] = d
M = "rifle"; HM = "hammer"; SH = "shield"
# 저격형
sp("vesper", "owl", 0x6a5a8a, 0x3a2f55, 0xd8d0e8, 0xffd24a, weapon=M, hip=0.85, tw=0.2, th=0.5, torso="ell", wings=[1], tail="stub", hr=0.2, digi=0.1, claws=1, pads=False)
sp("kite", "hawk", 0x8a5a3a, 0x3a2418, 0xf0e0c8, 0xffe070, weapon=M, hip=1.0, tw=0.17, th=0.52, neck=0.05, wings=[1], tail="long", hr=0.18, digi=0.14, claws=1, pads=False, lt=0.065)
sp("zeph", "drone", 0xc8d0e0, 0x4a5568, 0x9fb0c8, 0x7df0ff, weapon=M, robot=True, hover=True, hip=0.7, tw=0.22, th=0.5, torso="barrel", tail="pipe", pack=1)
sp("nova", "lynx", 0xe8c070, 0x6a4a28, 0xfff0d0, 0xffe070, weapon=M, hip=0.95, tw=0.19, th=0.5, tail="long", hr=0.2, digi=0.12, lt=0.07, claws=1)
sp("talon", "eagle" if False else "hawk", 0xd8d0c0, 0x4a3a2a, 0xffffff, 0xff9d5c, weapon=M, hip=0.95, tw=0.22, th=0.55, neck=0.08, wings=[1], tail="stub", hr=0.19, digi=0.1, claws=1, spikes=1, pads=False)
sp("rivet", "clock", 0xb08a5a, 0x3a3228, 0x907048, 0x4fd1ff, weapon=M, robot=True, hip=0.8, tw=0.26, th=0.5, torso="box", pack=1, tail="pipe")
sp("mist", "heron", 0xb8c8d8, 0x4a5a6a, 0xf0f4f8, 0x9fd0ff, weapon=M, hip=1.25, tw=0.15, th=0.5, neck=0.3, tail="stub", hr=0.15, lt=0.05, digi=0.1, foot=0.32, pads=False, arm=0.45)
sp("echo", "bat", 0x4a3a5a, 0x241a30, 0x8a7a9a, 0xb06bff, weapon=M, hip=0.8, tw=0.17, th=0.45, wings=[1], hr=0.18, lt=0.06, pads=False)
sp("spark", "weasel", 0xc8884a, 0x5a3a1c, 0xfff0d0, 0xfff04a, weapon=M, hip=0.62, tw=0.17, th=0.4, tail="long", hr=0.17, digi=0.08, lt=0.06, arm=0.34)
sp("quill", "porcupine", 0x7a8a5a, 0x2a3220, 0xd8d8b0, 0xa0ff6a, weapon=M, hip=0.75, tw=0.24, th=0.5, torso="ell", spikes=1, tail="stub", hr=0.2, plates=0)
sp("flint", "raccoon", 0x8a8a90, 0x303038, 0xe8e8ec, 0xffa04a, weapon=M, hip=0.78, tw=0.22, th=0.46, tail="bushy", hr=0.21, pack=1)
sp("orbit", "dish", 0xd8e0f0, 0x3a4a6a, 0x90a0c0, 0x6ab8ff, weapon=M, robot=True, hover=True, hip=0.9, tw=0.2, th=0.42, torso="barrel", pack=1, tail="pipe", neck=0.1)
# 탱커형
sp("grit", "boar", 0x7a5030, 0x3a2412, 0xc09870, 0xff9a4a, weapon=HM, brute=True, hip=0.85, tw=0.34, th=0.6, td=0.26, torso="ell", hr=0.24, lt=0.11, spikes=1, tail="stub", armr=0.1, arm=0.5)
sp("moss", "tortoise", 0x5a8a50, 0x2a4a28, 0xc8d8a0, 0x9fff9f, weapon=SH, brute=True, hip=0.7, tw=0.34, th=0.55, td=0.28, torso="ell", shell=1, neck=0.12, hr=0.2, lt=0.12, tail="stub", armr=0.1, shieldv=10)
sp("anvil", "anvil", 0x7a8294, 0x2a2f3a, 0x606a7c, 0xff9a3a, weapon=HM, robot=True, brute=True, hip=0.8, tw=0.36, th=0.62, td=0.28, torso="box", pack=1, plates=0, lt=0.12, armr=0.11, arm=0.5, tail="pipe")
sp("tusk", "mammoth", 0x8a6a50, 0x3a2a1c, 0xc8b098, 0x9fe0ff, weapon=HM, brute=True, hip=1.0, tw=0.4, th=0.7, td=0.32, torso="ell", hr=0.28, lt=0.15, tail="stub", armr=0.12, arm=0.52, pads=False)
sp("horn", "rhino", 0x8a8a94, 0x3a3a44, 0xc8c8d0, 0xff6a6a, weapon=HM, brute=True, hip=0.88, tw=0.38, th=0.62, td=0.3, torso="ell", hr=0.26, lt=0.13, tail="stub", armr=0.11, spikes=1)
sp("bulwark", "turret", 0x4a5a7a, 0x1c2230, 0x2a3448, 0x80a0ff, weapon=SH, robot=True, brute=True, hip=0.7, tw=0.42, th=0.6, td=0.32, torso="box", plates=1, lt=0.13, armr=0.12, hover=True, shieldv=6)
sp("claw", "badger", 0x6a6a6a, 0x202020, 0xf0f0f0, 0xffffff, weapon=HM, brute=True, hip=0.72, tw=0.34, th=0.54, td=0.26, torso="ell", hr=0.23, lt=0.1, claws=1, tail="stub", armr=0.1)
sp("plate", "armadillo", 0xb09a68, 0x5a4a2a, 0xe8d8b0, 0xffd060, weapon=SH, brute=True, hip=0.75, tw=0.33, th=0.56, td=0.28, torso="dome", shell=1, plates=1, hr=0.2, lt=0.11, tail="long", armr=0.1, shieldv=12)
sp("maul", "gorilla", 0x3a4a3a, 0x181e18, 0x5a6a5a, 0x9fff6a, weapon=HM, brute=True, hip=0.7, tw=0.42, th=0.7, td=0.3, torso="ell", hr=0.23, lt=0.12, armr=0.14, arm=0.65, shoulder=0.55, neck=0.0)
sp("kiln", "newt", 0xc84a2a, 0x401a10, 0xffb060, 0xffd24a, weapon=HM, brute=True, hip=0.68, tw=0.3, th=0.52, td=0.24, torso="ell", hr=0.22, tail="lizard", lt=0.1, armr=0.09)
sp("fjord", "walrus", 0x7a8aa0, 0x2a3446, 0xd0dce8, 0x9fe0ff, weapon=SH, brute=True, hip=0.7, tw=0.42, th=0.62, td=0.34, torso="ell", hr=0.26, lt=0.13, tail="stub", armr=0.11, pads=False)

def sp2(*a, **k): sp(*a, **k)
M_ = "rifle"
sp("fang", "wolf", 0x6a7080, 0x2a2e38, 0xd8dce8, 0x9fd0ff, weapon=M_, hip=0.95, tw=0.2, th=0.5, tail="long", hr=0.2, digi=0.12, lt=0.07, claws=1)
sp("croc", "croc", 0x4a8a50, 0x1c3a22, 0xd8e8a0, 0xffd24a, weapon=HM, brute=True, hip=0.7, tw=0.36, th=0.55, td=0.28, tail="lizard", hr=0.22, lt=0.11, claws=1, armr=0.1)
sp("whisk", "cat", 0xe0a060, 0x7a4a24, 0xfff0e0, 0xffe070, weapon=M_, hip=0.9, tw=0.17, th=0.45, tail="long", hr=0.2, digi=0.1, lt=0.06)
sp("hound", "dog", 0xb08a60, 0x4a3420, 0xf0e0c8, 0xff9a4a, weapon=HM, hip=0.85, tw=0.26, th=0.55, tail="long", hr=0.21, lt=0.09, claws=1)
sp("lily", "frog", 0x5ab060, 0x1c4a28, 0xd8f0a0, 0x9fff9f, weapon=M_, hip=0.6, tw=0.22, th=0.42, tail="none", hr=0.2, digi=0.25, lt=0.08, foot=0.34)
sp("bambo", "panda", 0xf0f0f0, 0x202020, 0xffffff, 0x9fff9f, weapon=HM, brute=True, hip=0.8, tw=0.4, th=0.64, td=0.34, hr=0.26, lt=0.13, tail="stub", armr=0.12, pads=False)
sp("pingu", "penguin", 0x2a3040, 0x101420, 0xf0f4ff, 0x9fe0ff, weapon=M_, hip=0.55, tw=0.26, th=0.55, td=0.24, torso="ell", hr=0.2, lt=0.07, foot=0.3, tail="stub", pads=False)
sp("reef", "shark", 0x5a7a9a, 0x2a3a50, 0xe0ecf8, 0x7df0ff, weapon=HM, brute=True, hip=0.8, tw=0.34, th=0.6, td=0.26, hr=0.24, lt=0.1, tail="long", armr=0.1)
sp("polly", "parrot", 0x40a060, 0x1c5030, 0xffe070, 0xff6a6a, weapon=M_, hip=0.85, tw=0.18, th=0.46, tail="long", wings=[1], hr=0.17, lt=0.055, claws=1, pads=False)
sp("ram", "ram", 0xe0d8c8, 0x7a6a50, 0xffffff, 0xffd060, weapon=HM, brute=True, hip=0.85, tw=0.34, th=0.58, td=0.28, hr=0.22, lt=0.1, tail="stub", armr=0.1)
sp("elk", "deer", 0xb08a5a, 0x4a3420, 0xf0e0c8, 0x9fffd0, weapon=M_, hip=1.05, tw=0.17, th=0.5, neck=0.1, tail="stub", hr=0.18, lt=0.06, digi=0.12)
sp("lance", "knight", 0xc8d0e0, 0x4a5568, 0x90a0c0, 0xffd24a, weapon=SH, robot=True, brute=True, hip=0.8, tw=0.32, th=0.58, td=0.26, torso="box", pack=1, lt=0.1, armr=0.1, shieldv=6)
sp("saucy", "saucer", 0xa0b0d0, 0x3a4a6a, 0x607090, 0x7dff9a, weapon=M_, robot=True, hover=True, hip=0.8, tw=0.2, th=0.45, torso="barrel", tail="pipe")
sp("titan", "mech", 0x6a7a8a, 0x1c222c, 0x4a5868, 0xff6a3a, weapon=HM, robot=True, brute=True, hip=0.95, tw=0.44, th=0.7, td=0.32, torso="box", plates=1, lt=0.14, armr=0.13, arm=0.6)
sp("wolfen", "wolf", 0x3a3a48, 0x14141c, 0x9090a0, 0xff4a4a, weapon=HM, brute=True, hip=0.8, tw=0.34, th=0.6, td=0.26, tail="long", hr=0.23, lt=0.1, claws=1, armr=0.1, spikes=1)
sp("moth", "bat", 0xc8b8e0, 0x6a5a90, 0xffffff, 0xd0a0ff, weapon=M_, hip=0.8, tw=0.16, th=0.44, wings=[1], hr=0.17, lt=0.055, pads=False, tail="stub")
sp("brine", "shark", 0x2a5a8a, 0x10304a, 0xc8e0f0, 0x7dffe0, weapon=M_, hip=0.85, tw=0.2, th=0.5, hr=0.2, lt=0.07, tail="long")
sp("cinder", "fox", 0xe06a2a, 0x401a0a, 0xfff0d0, 0xffd24a, weapon=M_, hip=0.9, tw=0.18, th=0.48, tail="bushy", hr=0.2, digi=0.12, lt=0.065)
sp("pebble", "tortoise", 0x7a7a8a, 0x30303a, 0xc8c8d0, 0xa0ffd0, weapon=SH, brute=True, hip=0.62, tw=0.32, th=0.5, td=0.26, shell=1, hr=0.18, lt=0.11, tail="stub", neck=0.08, shieldv=10)
sp("rook", "knight", 0x4a4a58, 0x16161e, 0x30303c, 0xff4a4a, weapon=HM, robot=True, brute=True, hip=0.75, tw=0.38, th=0.6, td=0.3, torso="box", lt=0.12, armr=0.11, plates=1)
sp("burr", "porcupine", 0x8a6a40, 0x3a2a18, 0xe0d0a0, 0xffd24a, weapon=HM, brute=True, hip=0.7, tw=0.34, th=0.55, td=0.28, spikes=1, hr=0.2, lt=0.1, tail="stub", armr=0.1)
sp("hopper", "frog", 0x4a90d0, 0x10305a, 0xe0f0ff, 0xffe070, weapon=HM, brute=True, hip=0.62, tw=0.32, th=0.5, td=0.26, hr=0.22, digi=0.22, lt=0.1, foot=0.34, tail="none", armr=0.1)
sp("sable", "cat", 0x2a2a38, 0x101018, 0x6a6a80, 0xb06bff, weapon=M_, hip=0.9, tw=0.17, th=0.46, tail="long", hr=0.2, digi=0.1, lt=0.06)

sp("sol", "lion", 0xd09a40, 0x6a3a14, 0xf0d8a0, 0xffd24a, weapon=HM, brute=True, hip=0.85, tw=0.38, th=0.62, td=0.3, hr=0.22, lt=0.11, tail="bushy", armr=0.11, claws=1)
sp("toro", "bull", 0x6a3a2a, 0x2a1410, 0xc8a080, 0xff5a3a, weapon=HM, brute=True, hip=0.88, tw=0.4, th=0.64, td=0.3, hr=0.24, lt=0.12, tail="stub", armr=0.12, spikes=1)
sp("kodiak", "bear", 0x5a4030, 0x241810, 0xc09870, 0xffd060, weapon=SH, brute=True, hip=0.8, tw=0.44, th=0.68, td=0.34, hr=0.26, lt=0.14, tail="stub", armr=0.13, pads=False)
sp("hop", "rabbit", 0xf0e8e0, 0xa89888, 0xffffff, 0xff8aa0, weapon=M_, hip=0.9, tw=0.16, th=0.44, tail="stub", hr=0.18, digi=0.18, lt=0.06, foot=0.32)
sp("nip", "mouse", 0xb0a090, 0x5a4a3a, 0xf0e8e0, 0xffd24a, weapon=M_, hip=0.62, tw=0.15, th=0.38, tail="long", hr=0.19, lt=0.055, arm=0.32)
sp("gear", "clock", 0xd0a050, 0x4a3820, 0xa07830, 0xffe070, weapon=M_, robot=True, hip=0.8, tw=0.22, th=0.48, torso="barrel", pack=1, tail="pipe", plates=1)
sp("volt", "drone", 0x6ac0ff, 0x1c4a7a, 0x3a80c0, 0xf0ff6a, weapon=M_, robot=True, hover=True, hip=0.75, tw=0.18, th=0.44, torso="box", tail="pipe", pack=1)
sp("plow", "mech", 0x8a6a4a, 0x2a1c10, 0x5a4a30, 0xff9a3a, weapon=HM, robot=True, brute=True, hip=0.8, tw=0.42, th=0.66, td=0.32, torso="box", plates=1, lt=0.13, armr=0.12, spikes=1)
sp("bastion", "turret", 0x7a8ad0, 0x20285a, 0x3a4a90, 0x9fd0ff, weapon=SH, robot=True, brute=True, hip=0.7, tw=0.44, th=0.62, td=0.32, torso="box", plates=1, lt=0.13, armr=0.12, hover=True, shieldv=6)
sp("ember", "dog", 0xd05a30, 0x50200c, 0xffc890, 0xffe070, weapon=M_, hip=0.85, tw=0.19, th=0.48, tail="long", hr=0.2, digi=0.1, lt=0.065, claws=1)

sp("alpaca", "llama", 0xe8d8b8, 0x8a7a5a, 0xffffff, 0xff9ad0, weapon=M_, hip=1.0, tw=0.2, th=0.5, neck=0.12, tail="stub", hr=0.18, lt=0.065, digi=0.1)
sp("stilt", "giraffe", 0xe0b050, 0x7a4a1a, 0xf8e8b8, 0xffe070, weapon=M_, hip=1.2, tw=0.17, th=0.5, neck=0.4, tail="long", hr=0.15, lt=0.055, digi=0.08, arm=0.45)
sp("river", "otter", 0x7a5a40, 0x2a1c10, 0xe0c8a0, 0x7df0ff, weapon=M_, hip=0.72, tw=0.19, th=0.46, tail="long", hr=0.2, lt=0.06)
sp("musk", "skunk", 0x2a2a30, 0x101014, 0xf4f4f4, 0x9fff6a, weapon=M_, hip=0.7, tw=0.2, th=0.46, tail="bushy", hr=0.2, lt=0.06)
sp("lumber", "sloth", 0x8a7a60, 0x3a2e20, 0xd8c8a8, 0x9fffa0, weapon=HM, brute=True, hip=0.68, tw=0.4, th=0.64, td=0.32, hr=0.24, lt=0.12, tail="none", armr=0.12, arm=0.7, claws=1)
sp("watch", "meerkat", 0xc8a070, 0x5a3a1a, 0xf0e0c0, 0xffd24a, weapon=M_, hip=0.82, tw=0.15, th=0.46, tail="long", hr=0.17, lt=0.055, digi=0.1)
sp("scarab", "beetle", 0x2a6a5a, 0x0c2a22, 0x9fe0c8, 0xffd24a, weapon=HM, brute=True, hip=0.7, tw=0.36, th=0.56, td=0.3, torso="dome", shell=1, hr=0.2, lt=0.1, tail="none", armr=0.1, spikes=1)
sp("pinch", "crab", 0xd04a3a, 0x501410, 0xf8c8a8, 0xffe070, weapon=HM, brute=True, hip=0.62, tw=0.4, th=0.5, td=0.34, hr=0.2, lt=0.1, tail="none", armr=0.14, arm=0.5, pads=False)
sp("dune", "llama", 0xc89a60, 0x6a4a28, 0xf0d8b0, 0xffd060, weapon=HM, brute=True, hip=0.95, tw=0.36, th=0.62, td=0.3, neck=0.1, hr=0.22, lt=0.11, tail="stub", armr=0.1)
sp("tall", "giraffe", 0x9a7a40, 0x3a2a14, 0xe8d8a8, 0x9fd0ff, weapon=SH, brute=True, hip=1.15, tw=0.34, th=0.6, td=0.28, neck=0.3, hr=0.2, lt=0.1, tail="long", armr=0.1, shieldv=8)
sp("splash", "otter", 0x4a7a9a, 0x18304a, 0xd8ecf8, 0xffffff, weapon=HM, brute=True, hip=0.72, tw=0.34, th=0.54, td=0.28, hr=0.22, lt=0.1, tail="long", armr=0.1)
sp("stink", "skunk", 0x4a4a52, 0x16161c, 0xe8e8f0, 0xa0ff40, weapon=SH, brute=True, hip=0.7, tw=0.36, th=0.56, td=0.3, hr=0.22, lt=0.11, tail="bushy", armr=0.11)
sp("dozer", "mech", 0xd0a030, 0x4a380c, 0x8a6a20, 0xff6a3a, weapon=HM, robot=True, brute=True, hip=0.7, tw=0.42, th=0.6, td=0.34, torso="box", plates=1, lt=0.13, armr=0.12, tail="pipe")
sp("clink", "knight", 0xb0b8c8, 0x3a4252, 0x707a8c, 0x7dffe0, weapon=SH, robot=True, brute=True, hip=0.62, tw=0.4, th=0.5, td=0.34, torso="box", lt=0.11, armr=0.13, pads=False, hover=True, shieldv=6)
sp("peek", "dish", 0x8a9ab0, 0x2a3446, 0xd0dcec, 0x7df0ff, weapon=M_, robot=True, hip=0.8, tw=0.16, th=0.44, torso="barrel", hr=0.17, tail="pipe")
sp("snooze", "sloth", 0x5a6a8a, 0x20284a, 0xb0c0e0, 0xd0a0ff, weapon=SH, brute=True, hip=0.68, tw=0.4, th=0.62, td=0.32, hr=0.24, lt=0.12, tail="none", armr=0.12, arm=0.65)

def run2():
    ONLY = os.environ.get("ONLY")
    for nm, S in SP.items():
        if ONLY and nm not in ONLY.split(","): continue
        reset(); build_creature(S); export("h_" + nm); print("exported", nm)
sp("rascal", "raccoon", 0x70788a, 0x23262e, 0xe8e8f0, 0xff6ad0, weapon=M_, hip=0.85, tw=0.19, th=0.46, tail="long", hr=0.21, lt=0.07, claws=1)
sp("gale", "owl", 0x7ab0c8, 0x2a4458, 0xf4ffff, 0x9ff8ff, weapon=M, hip=0.95, tw=0.2, th=0.5, wings=[1], tail="stub", hr=0.2, digi=0.12, pads=False)
sp("vault", "lion", 0xd8a040, 0x6a3a14, 0xffe8b0, 0xff5a3a, weapon=HM, brute=True, hip=0.75, tw=0.38, th=0.58, td=0.32, hr=0.25, lt=0.12, armr=0.12, tail="long")
sp("mire", "frog", 0x4a8a4a, 0x1a3a1a, 0xd8f0a0, 0xb4ff3a, weapon=M_, hip=0.7, tw=0.28, th=0.4, tail="none", hr=0.24, lt=0.09)
sp("zinc", "drone", 0xa0b8d0, 0x2a3a50, 0xffffff, 0x3affd0, weapon=M, robot=True, hip=0.9, tw=0.16, th=0.4, torso="barrel", hover=True)
sp("pyre", "mech", 0xc04a2a, 0x3a1410, 0xff9a5a, 0xffd23a, weapon=HM, robot=True, brute=True, hip=0.7, tw=0.4, th=0.55, td=0.34, torso="box", plates=1, lt=0.13, armr=0.12)
sp("dapple", "deer", 0xc08a5a, 0x5a3a20, 0xfff4e0, 0xa4ff6a, weapon=M, hip=1.0, tw=0.2, th=0.5, tail="stub", hr=0.2, digi=0.12, lt=0.065)
sp("bruin", "bear", 0x6a4a3a, 0x2a1a12, 0xd8b090, 0xff9a3a, weapon=SH, brute=True, hip=0.7, tw=0.42, th=0.6, td=0.34, hr=0.26, lt=0.13, tail="none", armr=0.13, shieldv=3)
sp("slink", "weasel", 0x9a6aa8, 0x32203a, 0xf0e0f8, 0xff7ad8, weapon=M_, hip=0.8, tw=0.15, th=0.42, tail="long", hr=0.17, lt=0.055, claws=1)
sp("cairn", "tortoise", 0x7a8a5a, 0x2a321a, 0xd8e0a0, 0xffe070, weapon=SH, brute=True, hip=0.6, tw=0.4, th=0.5, td=0.34, hr=0.2, lt=0.12, tail="none", armr=0.12)
sp("jolt", "dog", 0xe0d040, 0x4a4410, 0xfffbe0, 0x4ad0ff, weapon=M_, hip=0.9, tw=0.18, th=0.46, tail="long", hr=0.2, digi=0.1, lt=0.065)
sp("gloom", "bat", 0x3a4a6a, 0x141a2a, 0x9ab0e0, 0x5affb0, weapon=M, hip=0.85, tw=0.17, th=0.46, wings=[1], hr=0.19, lt=0.06, pads=False)
sp("blaze", "lion", 0xe05a3a, 0x501810, 0xffd0a0, 0xffc83a, weapon=HM, brute=True, hip=0.75, tw=0.4, th=0.6, td=0.32, hr=0.26, lt=0.12, tail="long", armr=0.12)
sp("quartz", "armadillo", 0xb0a8d8, 0x40386a, 0xf0ecff, 0xd070ff, weapon=SH, brute=True, hip=0.62, tw=0.38, th=0.5, td=0.3, hr=0.2, lt=0.11, tail="stub", armr=0.12)
sp("kelp", "otter", 0x3a8a7a, 0x143a34, 0xc8f0e0, 0x7dffd0, weapon=M_, hip=0.8, tw=0.18, th=0.44, tail="long", hr=0.2, lt=0.065)
sp("tinder", "fox", 0xf08a3a, 0x6a2a10, 0xfff0e0, 0xff5a2a, weapon=M, hip=0.95, tw=0.18, th=0.48, tail="bushy", hr=0.2, digi=0.12, lt=0.065, claws=1)
sp("bishop", "knight", 0xe8e8f0, 0x5a5a78, 0xffffff, 0xffe070, weapon=SH, robot=True, hip=0.8, tw=0.3, th=0.55, torso="box", lt=0.1, armr=0.1, shieldv=8)
sp("nimbus", "saucer", 0xd0e8ff, 0x405a80, 0xffffff, 0x9fe8ff, weapon=M, robot=True, hover=True, hip=0.8, tw=0.2, th=0.42, torso="barrel")
sp("thistle", "porcupine", 0x8a9a5a, 0x3a4a1a, 0xe8f0c0, 0xff6ad0, weapon=M_, hip=0.8, tw=0.22, th=0.48, tail="stub", hr=0.19, lt=0.07)
sp("mocha", "llama", 0xd8b898, 0x5a3a24, 0xfff4e4, 0xff9a6a, weapon=M, hip=1.05, tw=0.2, th=0.5, neck=0.2, tail="stub", hr=0.17, lt=0.06)
sp("glacier", "walrus", 0xa8d0f0, 0x38608a, 0xf4fcff, 0x7df0ff, weapon=HM, brute=True, hip=0.7, tw=0.42, th=0.62, td=0.34, hr=0.26, lt=0.13, tail="stub", armr=0.12)
sp("pepper", "mouse", 0xc86a5a, 0x4a1c14, 0xffe0d0, 0xffe070, weapon=M_, hip=0.75, tw=0.15, th=0.4, tail="long", hr=0.2, lt=0.055)
sp("orca", "shark", 0x3a4a6a, 0x10182a, 0xf0f4ff, 0x7dc0ff, weapon=HM, brute=True, hip=0.8, tw=0.4, th=0.62, td=0.32, hr=0.25, lt=0.12, tail="stub", armr=0.12)
sp("wisp", "rabbit", 0xe8d8f8, 0x7a5aa8, 0xffffff, 0xc89aff, weapon=M, hip=0.9, tw=0.17, th=0.44, tail="stub", hr=0.2, lt=0.06)
sp("tango", "meerkat", 0xd8a860, 0x6a4418, 0xfff0d0, 0xff7a3a, weapon=M_, hip=0.85, tw=0.17, th=0.46, tail="long", hr=0.18, lt=0.06, claws=1)
sp("monolith", "mech", 0x6a7a8a, 0x20262e, 0xb0c0d0, 0x7dffe0, weapon=SH, robot=True, brute=True, hip=0.7, tw=0.46, th=0.66, td=0.36, torso="box", plates=1, lt=0.14, armr=0.14, shieldv=6)
sp("rhaka", "wolf", 0x8a2a2e, 0x24090e, 0xd8c8b8, 0xffb03a, weapon=M_, hip=0.95, tw=0.2, th=0.5, tail="long", hr=0.22, digi=0.14, lt=0.07, claws=1, spikes=1, fixed=True)
run2()
