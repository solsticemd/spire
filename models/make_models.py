import bpy, math, os, sys
from mathutils import Vector, Matrix

OUT = sys.argv[-1]
PI = math.pi
MATS = {}

def mat(name, color, metal=0.0, rough=0.55, emit=0.0):
    key = name
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    c = ((color >> 16 & 255) / 255, (color >> 8 & 255) / 255, (color & 255) / 255, 1)
    # sRGB -> linear
    lin = tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c[:3]) + (1,)
    b.inputs["Base Color"].default_value = lin
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if emit > 0:
        b.inputs["Emission Color"].default_value = lin
        b.inputs["Emission Strength"].default_value = emit
    MATS[key] = m
    return m

STEEL = lambda: mat("steel", 0x8a93a3, 0.85, 0.32)
DSTEEL = lambda: mat("dsteel", 0x3b4150, 0.7, 0.45)
GOLD = lambda: mat("gold", 0xd9a53a, 0.9, 0.28)
LEATHER = lambda: mat("leather", 0x4a3022, 0.0, 0.7)
SKIN = lambda: mat("skin", 0xe3b896, 0.0, 0.6)
TEAM = lambda: mat("TEAM", 0x3b82f6, 0.0, 0.4, 2.0)
CLOTH = lambda: mat("CLOTH", 0x24478f, 0.0, 0.8)
CLOTH2 = lambda: mat("CLOTH2", 0x16294a, 0.0, 0.8)
STONE = lambda: mat("stone", 0x6a7088, 0.0, 0.85)
DSTONE = lambda: mat("dstone", 0x3d4256, 0.0, 0.9)
WOOD = lambda: mat("wood", 0x5a3d22, 0.0, 0.75)
def GLOW(c=0x4fd1ff, e=4.0): return mat("GLOW%06x" % c, c, 0.0, 0.3, e)

ACC = []

def _fin(o, m, bevel, smooth=True):
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    o.data.materials.clear()
    o.data.materials.append(m)
    if bevel:
        md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = 2; md.limit_method = 'ANGLE'
        bpy.ops.object.modifier_apply(modifier=md.name)
    if smooth:
        try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
        except Exception: bpy.ops.object.shade_smooth()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.select_set(False)
    ACC.append(o)
    return o

def box(size, loc, m, bevel=0.02, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object; o.scale = size
    return _fin(o, m, bevel)

def cyl(r1, r2, h, loc, m, v=20, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=h, vertices=v, location=loc, rotation=rot)
    return _fin(bpy.context.active_object, m, bevel)

def cone(r, h, loc, m, v=12, rot=(0, 0, 0)):
    return cyl(r, 0.0, h, loc, m, v, rot)

def sph(r, loc, m, scale=(1, 1, 1), seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=max(8, seg // 2), location=loc)
    o = bpy.context.active_object; o.scale = scale
    return _fin(o, m, 0)

def ico(r, loc, m, sub=1, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=sub, location=loc)
    o = bpy.context.active_object; o.scale = scale
    return _fin(o, m, 0)

def tor(R, r, loc, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=40, minor_segments=8, location=loc, rotation=rot)
    return _fin(bpy.context.active_object, m, 0)

def group(name, pivot=(0, 0, 0)):
    global ACC
    objs = ACC; ACC = []
    if not objs: return None
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name; o.data.name = name
    o.data.transform(Matrix.Translation(-Vector(pivot)))
    o.location = pivot
    o.select_set(False)
    return o

NODES = {}
def group(name, pivot=(0, 0, 0)):
    global ACC
    objs = ACC; ACC = []
    if not objs: return None
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name; o.data.name = name
    o.data.transform(Matrix.Translation(-Vector(pivot)))
    o.location = pivot
    o.select_set(False)
    NODES[name] = o
    return o

def link(child, parent):
    bpy.context.view_layer.update()
    c, p = NODES[child], NODES[parent]
    c.parent = p
    c.matrix_parent_inverse = p.matrix_world.inverted()

def limb(p0, p1, r0, r1, m, v=16):
    a, b = Vector(p0), Vector(p1)
    d = b - a
    mid = (a + b) / 2
    bpy.ops.mesh.primitive_cone_add(radius1=r0, radius2=r1, depth=d.length, vertices=v, location=mid)
    o = bpy.context.active_object
    # cone: radius1 at -Z end (bottom), radius2 at +Z. we want r0 at p0 -> orient +Z toward p0 side? place so bottom=p0
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return _fin(o, m, 0)

def reset():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
    MATS.clear()


def bake_ao(name, res=1024, samples=24):
    import bpy
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
    bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new("ao_" + name, res, res)
    img.colorspace_settings.name = 'Non-Color'
    added = []
    for o in meshes:
        for m in o.data.materials:
            nt = m.node_tree
            n = nt.nodes.new('ShaderNodeTexImage'); n.image = img
            nt.nodes.active = n; added.append((nt, n))
    sc = bpy.context.scene
    if sc.world is None: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = 0.4
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    sc.cycles.use_denoising = False
    sc.render.bake.margin = 6
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.bake(type='AO')
    for nt, n in added: nt.nodes.remove(n)
    img.filepath_raw = os.path.join(OUT, "ao_" + name + ".png")
    img.file_format = 'PNG'
    img.save()
    print("baked", name)

def export(name):
    # root empty
    bpy.ops.object.empty_add(location=(0, 0, 0)); root = bpy.context.active_object; root.name = "root"
    for o in bpy.data.objects:
        if o is not root and o.type == 'MESH': o.parent = root
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + ".glb"), export_format='GLB', export_apply=True,
                              export_yup=True, export_materials='EXPORT', use_selection=True,
                              export_cameras=False, export_lights=False)
    reset()

# 좌표: Blender +Y = 앞(게임에서 -Z), Z = 위


def export(name):
    if name in ('lin','bark','melee','ranged','siege'): bake_ao(name)
    bpy.ops.object.empty_add(location=(0, 0, 0)); root = bpy.context.active_object; root.name = "root"
    for o in bpy.data.objects:
        if o is not root and o.type == 'MESH' and o.parent is None: o.parent = root
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + ".glb"), export_format='GLB', export_apply=True,
                              export_yup=True, export_materials='EXPORT', use_selection=True,
                              export_cameras=False, export_lights=False)
    NODES.clear(); reset()

EYEW = lambda: mat("eyew", 0xf4f4f0, 0.0, 0.3)
IRIS = lambda c: mat("iris%06x" % c, c, 0.0, 0.2, 2.5)
HAIR = lambda c=0x2a1d14: mat("hair%06x" % c, c, 0.0, 0.6)
LIP = lambda: mat("lip", 0x8a4a42, 0.0, 0.5)

def face(cx, cz, fy, s=1.0, iris=0x4fd1ff, brow=0x2a1d14, angry=0.0):
    """얼굴 이목구비. (cx, fy=얼굴 앞면 y, cz=눈 높이)"""
    for sx in (-1, 1):
        x = cx + sx * 0.075 * s
        sph(0.036 * s, (x, fy - 0.005, cz), EYEW(), (1, 0.6, 0.8), 12)
        sph(0.022 * s, (x, fy + 0.012 * s, cz), IRIS(iris), (1, 0.5, 1), 10)
        sph(0.011 * s, (x, fy + 0.02 * s, cz), mat("pupil", 0x050505, 0, 0.2), (1, 0.4, 1), 8)
        box((0.075 * s, 0.02 * s, 0.018 * s), (x, fy + 0.0, cz + 0.05 * s), HAIR(brow), 0.004, (0, sx * angry, -sx * angry))
    sph(0.026 * s, (cx, fy + 0.012 * s, cz - 0.05 * s), SKIN(), (0.8, 1.1, 1.0), 10)                    # 코
    box((0.07 * s, 0.014 * s, 0.014 * s), (cx, fy - 0.005, cz - 0.11 * s), LIP(), 0.004)                 # 입
    for sx in (-1, 1):
        sph(0.036 * s, (cx + sx * 0.2 * s, fy - 0.17 * s, cz - 0.01 * s), SKIN(), (0.4, 0.7, 1.0), 10)   # 귀

def mask(cx, cz, fy, s=1.0, iris=0x4fd1ff, brow=0x2a1d14, angry=0.0):
    """얼굴 대신 가면: 흰 가면판 + 빛나는 눈 틈. (사람 얼굴 없음)"""
    MW = mat("maskw", 0x8a97b0, 0.45, 0.42)
    sph(0.205 * s, (cx, fy - 0.075 * s, cz - 0.01 * s), MW, (0.98, 0.62, 1.08), 28)          # 가면 본체
    box((0.07 * s, 0.05 * s, 0.34 * s), (cx, fy + 0.035 * s, cz - 0.0), MW, 0.012)            # 코 능선
    for sx in (-1, 1):
        x = cx + sx * 0.078 * s
        box((0.085 * s, 0.025 * s, 0.03 * s), (x, fy + 0.043 * s, cz + 0.015 * s), GLOW(iris, 7), 0.006, (0, sx * angry * 0.9, -sx * (0.25 + angry * 0.6)))   # 눈 틈
        box((0.1 * s, 0.02 * s, 0.014 * s), (x, fy + 0.04 * s, cz + 0.07 * s), mat("maskd", 0x1c2233, 0.5, 0.4), 0.004, (0, sx * angry * 0.5, -sx * 0.2))       # 눈썹 선
        box((0.012 * s, 0.014 * s, 0.1 * s), (cx + sx * 0.14 * s, fy - 0.03 * s, cz - 0.07 * s), GLOW(iris, 2), 0.003)                                      # 뺨 룬
    for k in range(3):
        box((0.012 * s, 0.014 * s, 0.05 * s), (cx + (k - 1) * 0.03 * s, fy + 0.012 * s, cz - 0.13 * s), mat("maskd", 0x1c2233, 0.5, 0.4), 0.002)             # 입 통풍구

def hand(p, m, s=1.0, rot=(0, 0, 0)):
    box((0.075 * s, 0.09 * s, 0.1 * s), p, m, 0.02, rot)
    for i in range(4):
        box((0.015 * s, 0.05 * s, 0.015 * s), (p[0] + (i - 1.5) * 0.019 * s, p[1] + 0.06 * s, p[2] - 0.02 * s), m, 0.004, rot)
    box((0.02 * s, 0.05 * s, 0.02 * s), (p[0] - 0.045 * s, p[1] + 0.03 * s, p[2] + 0.01 * s), m, 0.004, rot)

def boot(x, z0, m, m2, s=1.0):
    box((0.18 * s, 0.34 * s, 0.13 * s), (x, 0.06 * s, z0 + 0.065 * s), m, 0.035)
    box((0.19 * s, 0.1 * s, 0.07 * s), (x, 0.24 * s, z0 + 0.04 * s), m2, 0.02)
    box((0.19 * s, 0.1 * s, 0.03 * s), (x, 0.0, z0 + 0.01 * s), mat("sole", 0x15161a, 0, 0.9), 0.01)

# ------------------------------------------------------------ 린
def build_lin():
    hz = 0.95
    FUR = HAIR(0xe6edf7); FURD = HAIR(0x2a3550)
    for sx, S in ((-1, "L"), (1, "R")):
        x = sx * 0.15
        # 아랫다리 (무릎 pivot)
        limb((x, 0.0, 0.52), (x, -0.01, 0.11), 0.085, 0.06, DSTEEL(), 16)
        sph(0.1, (x, 0.05, 0.5), STEEL(), (1, 0.8, 1), 14)
        box((0.1, 0.05, 0.3), (x, 0.065, 0.3), STEEL(), 0.015)
        boot(x, 0.0, LEATHER(), DSTEEL())
        box((0.15, 0.1, 0.05), (x, 0.02, 0.2), GLOW(0x4fd1ff, 2), 0.01)
        group("shin" + S, (x, 0, 0.52))
        limb((x, 0.0, hz - 0.02), (x, 0.0, 0.52), 0.125, 0.09, CLOTH2(), 16)
        box((0.07, 0.05, 0.25), (x + sx * 0.1, 0.0, 0.72), LEATHER(), 0.02)       # 허벅지 벨트 파우치
        group("leg" + S, (x, 0, hz))
    # 골반/벨트
    cyl(0.21, 0.19, 0.2, (0, 0, hz + 0.05), CLOTH2(), 20)
    box((0.5, 0.3, 0.07), (0, 0, hz + 0.1), LEATHER(), 0.02)
    box((0.1, 0.04, 0.07), (0, 0.15, hz + 0.1), GOLD(), 0.01)
    for sx in (-1, 1): box((0.1, 0.07, 0.14), (sx * 0.26, 0.05, hz + 0.0), LEATHER(), 0.03)
    box((0.07, 0.07, 0.07), (0.17, 0.17, hz + 0.1), TEAM(), 0.01)
    group("pelvis", (0, 0, hz))
    # 몸통
    cyl(0.25, 0.3, 0.7, (0, 0, 1.32), CLOTH(), 24)
    box((0.42, 0.2, 0.36), (0, 0.1, 1.45), STEEL(), 0.06)
    box((0.1, 0.03, 0.22), (0, 0.205, 1.46), GLOW(0x4fd1ff, 4), 0.01)
    box((0.1, 0.55, 0.05), (0.08, 0.1, 1.45), LEATHER(), 0.02, (0, 0.62, 0))                # 멜빵
    for i in range(5): cyl(0.016, 0.016, 0.08, (0.05 + i * 0.03, 0.2, 1.52 - i * 0.05), GOLD(), 8, (0, 0.62 + 0.0, 0))  # 탄약
    box((0.42, 0.2, 0.3), (0, -0.13, 1.4), LEATHER(), 0.04)                                  # 배낭
    cyl(0.04, 0.04, 0.5, (0.15, -0.2, 1.5), DSTEEL(), 10, (0, 0.2, 0))
    cyl(0.13, 0.15, 0.1, (0, 0, 1.66), CLOTH(), 16)
    for sx in (-1, 1):
        sph(0.15, (sx * 0.34, 0, 1.62), DSTEEL(), (1.15, 0.95, 0.75), 16)
        box((0.16, 0.14, 0.03), (sx * 0.35, 0, 1.69), TEAM(), 0.01)
    cape = box((0.62, 0.04, 1.1), (0, -0.2, 1.1), CLOTH2(), 0.015)
    cape.rotation_euler = (0.08, 0, 0)
    box((0.64, 0.05, 0.07), (0, -0.23, 0.55), TEAM(), 0.01)
    box((0.34, 0.04, 0.42), (0, 0.19, 0.78), CLOTH2(), 0.02)                                   # 앞 코트 자락
    box((0.36, 0.045, 0.04), (0, 0.195, 0.58), GOLD(), 0.01)
    box((0.48, 0.04, 0.5), (0, -0.19, 0.74), CLOTH2(), 0.02, (-0.08, 0, 0))                    # 뒤 코트 자락
    box((0.5, 0.045, 0.04), (0, -0.2, 0.48), TEAM(), 0.01)
    for k in range(9):                                                                         # 풍성한 꼬리
        t = k / 8.0
        sph(0.1 + 0.12 * math.sin(t * 3.0) , (0.18 + 0.0 * t, -0.3 - 0.28 * math.sin(t * 2.2), 0.95 + 0.62 * t), (FUR if k < 7 else GLOW(0x4fd1ff, 3)), (1.0, 1.1, 1.3), 14)
    group("torso", (0, 0, 1.0))
    # 머리
    cyl(0.07, 0.08, 0.1, (0, 0, 1.73), SKIN(), 12)
    sph(0.19, (0, 0, 1.88), SKIN(), (0.92, 1.0, 1.08), 28)
    mask(0, 1.9, 0.18, 0.95, 0x4fd1ff, 0x2a1d14, 0.15)
    H = HAIR(0xdfe8f5); HT = GLOW(0x4fd1ff, 1.6)
    sph(0.215, (0, -0.045, 1.94), H, (1.0, 1.05, 1.0), 28)                           # 머리숱
    for sx in (-1, 1):
        cone(0.055, 0.34, (sx * 0.185, 0.07, 1.78), H, 8, (PI, 0, sx * 0.08))         # 옆 머리
        cone(0.028, 0.1, (sx * 0.19, 0.07, 1.6), HT, 8, (PI, 0, 0))                   # 끝 염색
    for sx in (-1, 1): box((0.06, 0.04, 0.2), (sx * 0.17, 0.12, 1.85), CLOTH2(), 0.015)  # 헝겊
    cyl(0.05, 0.05, 0.3, (0, 0.13, 1.74), CLOTH(), 12, (0, PI / 2, 0))               # 스카프(턱)
    box((0.34, 0.07, 0.06), (0, 0.06, 2.09), LEATHER(), 0.02, (-0.25, 0, 0))                            # 이마 고글 밴드
    for sx in (-1, 1):
        cyl(0.055, 0.055, 0.04, (sx * 0.085, 0.1, 2.14), DSTEEL(), 16, (PI / 2 - 0.25, 0, 0))
        cyl(0.04, 0.04, 0.045, (sx * 0.085, 0.105, 2.145), GLOW(0x4fd1ff, 5), 16, (PI / 2 - 0.25, 0, 0))
    cone(0.07, 0.3, (0, -0.32, 1.9), CLOTH2(), 12, (-PI / 2.3, 0, 0))
    for sx in (-1, 1):                                                                         # 휘날리는 스카프 자락
        for k in range(4):
            box((0.1 - k * 0.012, 0.18, 0.025), (sx * 0.1 + sx * k * 0.02, -0.2 - k * 0.2, 1.78 - k * 0.07 + (k % 2) * 0.04), CLOTH(), 0.008, (0.25 + k * 0.05, 0, sx * (0.12 + k * 0.05)))
        box((0.1, 0.06, 0.03), (sx * 0.13, -0.85, 1.52), TEAM(), 0.005, (0.5, 0, sx * 0.3))
    for k in range(6):                                                                         # 땋은 머리
        sph(0.06 - k * 0.006, (0.0, -0.26 - k * 0.08, 1.98 - k * 0.12), (GLOW(0x4fd1ff, 1.6) if k == 5 else HAIR(0xdfe8f5)), (1, 1, 1), 10)
    for sx in (-1, 1):                                                                         # 여우 귀
        cone(0.1, 0.42, (sx * 0.13, -0.03, 2.2), FUR, 6, (0, sx * 0.28, 0))
        cone(0.06, 0.32, (sx * 0.13, 0.015, 2.19), GLOW(0x4fd1ff, 2.5), 6, (0, sx * 0.28, 0))
        cone(0.035, 0.1, (sx * 0.15, -0.03, 2.41), FURD, 6, (0, sx * 0.28, 0))
    sph(0.075, (0, 0.19, 1.86), FURD, (1.1, 1.0, 0.8), 12)                                     # 코끝
    for sx in (-1, 1):
        for k in range(3): cone(0.012, 0.12, (sx * 0.1, 0.17, 1.84 + (k - 1) * 0.03), FURD, 5, (0, 0, sx * (1.3 + k * 0.1)))   # 수염
    group("head", (0, 0, 1.73))
    # 팔 (사격 자세)
    for sx, S, sh, el, wr, ph in ((1, "R", (0.36, 0, 1.62), (0.42, 0.24, 1.42), (0.31, 0.5, 1.45), (0.3, 0.52, 1.43)),
                                  (-1, "L", (-0.36, 0, 1.62), (-0.28, 0.3, 1.4), (0.3, 0.8, 1.47), (0.3, 0.84, 1.46))):
        limb(el, wr, 0.065, 0.05, CLOTH(), 12)
        box((0.1, 0.1, 0.12), tuple((Vector(wr) * 0.88 + Vector(el) * 0.12)), DSTEEL(), 0.02)
        hand(ph, mat("glove", 0x24262e, 0, 0.7), 1.0)
        group("fore" + S, el)
        limb(sh, el, 0.085, 0.065, CLOTH(), 12)
        sph(0.08, el, STEEL(), (1, 1, 1), 10)
        group("arm" + S, sh)
    # 라이플 (몸통 하위)
    box((0.09, 0.5, 0.17), (0.3, 0.42, 1.43), DSTEEL(), 0.025)
    box((0.07, 0.34, 0.22), (0.3, 0.1, 1.4), LEATHER(), 0.04)
    cyl(0.028, 0.028, 0.95, (0.3, 1.18, 1.47), STEEL(), 16, (PI / 2, 0, 0))
    cyl(0.05, 0.05, 0.16, (0.3, 1.64, 1.47), DSTEEL(), 16, (PI / 2, 0, 0))
    cyl(0.055, 0.055, 0.42, (0.3, 0.55, 1.61), DSTEEL(), 20, (PI / 2, 0, 0))
    cyl(0.07, 0.055, 0.1, (0.3, 0.78, 1.61), STEEL(), 20, (PI / 2, 0, 0))
    cyl(0.048, 0.048, 0.02, (0.3, 0.84, 1.61), GLOW(0x4fd1ff, 9), 20, (PI / 2, 0, 0))
    cyl(0.065, 0.065, 0.1, (0.3, 0.3, 1.61), STEEL(), 20, (PI / 2, 0, 0))
    box((0.07, 0.1, 0.26), (0.3, 0.42, 1.27), DSTEEL(), 0.02)
    box((0.02, 0.45, 0.05), (0.348, 0.5, 1.43), GLOW(0x4fd1ff, 3), 0.005)
    box((0.1, 0.18, 0.02), (0.3, 0.26, 1.53), GOLD(), 0.005)
    group("gun", (0.3, 0.2, 1.43))
    for c, p in (("pelvis", "root"),):
        pass
    link("legL", "pelvis"); link("legR", "pelvis"); link("shinL", "legL"); link("shinR", "legR")
    link("torso", "pelvis"); link("head", "torso"); link("armL", "torso"); link("armR", "torso")
    link("foreL", "armL"); link("foreR", "armR"); link("gun", "torso")

# ------------------------------------------------------------ 바르크
def build_bark():
    hz = 1.08
    for sx, S in ((-1, "L"), (1, "R")):
        x = sx * 0.26
        limb((x, 0.0, 0.58), (x, 0.0, 0.13), 0.17, 0.12, STEEL(), 18)
        box((0.26, 0.1, 0.34), (x, 0.13, 0.36), DSTEEL(), 0.04)
        sph(0.16, (x, 0.08, 0.58), GOLD(), (1, 0.9, 1), 16)
        box((0.3, 0.5, 0.2), (x, 0.09, 0.1), DSTEEL(), 0.06)
        box((0.26, 0.14, 0.08), (x, 0.34, 0.05), STEEL(), 0.03)
        box((0.32, 0.05, 0.06), (x, 0.03, 0.3), GOLD(), 0.01)
        group("shin" + S, (x, 0, 0.58))
        limb((x, 0, hz), (x, 0, 0.58), 0.22, 0.17, DSTEEL(), 18)
        box((0.3, 0.2, 0.34), (x, 0.0, 0.84), STEEL(), 0.05)
        box((0.08, 0.04, 0.3), (x, 0.11, 0.84), GOLD(), 0.01)
        group("leg" + S, (x, 0, hz))
    cyl(0.44, 0.4, 0.22, (0, 0, hz + 0.05), DSTEEL(), 24)
    box((0.75, 0.4, 0.14), (0, 0, hz + 0.08), LEATHER(), 0.03)
    box((0.22, 0.05, 0.16), (0, 0.2, hz + 0.08), GOLD(), 0.02)
    for sx in (-1, 1):
        box((0.28, 0.1, 0.36), (sx * 0.28, 0.12, hz - 0.15), STEEL(), 0.04, (0, 0, sx * 0.3))   # 허리 갑옷 자락
    box((0.8, 0.2, 0.34), (0, 0.18, hz - 0.17), TEAM(), 0.02)
    group("pelvis", (0, 0, hz))
    cyl(0.54, 0.44, 0.88, (0, 0, 1.58), STEEL(), 28)
    cyl(0.47, 0.5, 0.22, (0, 0, 1.18), DSTEEL(), 24)
    for z in (1.25, 1.5, 1.75):
        tor(0.5 - (z - 1.25) * 0.08, 0.02, (0, 0, z), GOLD(), (0, 0, 0))
    box((0.52, 0.12, 0.54), (0, 0.4, 1.62), GOLD(), 0.05)
    box((0.15, 0.05, 0.36), (0, 0.47, 1.62), TEAM(), 0.01)
    box((0.3, 0.05, 0.1), (0, 0.46, 1.8), TEAM(), 0.01)
    box((0.6, 0.4, 0.2), (0, -0.42, 1.55), LEATHER(), 0.05)                                    # 등짐
    cape = box((0.8, 0.05, 1.0), (0, -0.46, 1.3), mat("CLOAK", 0x5a1d1d, 0, 0.85), 0.02)
    cyl(0.28, 0.32, 0.14, (0, 0, 2.0), DSTEEL(), 20)                                          # 목갑
    for sx in (-1, 1):
        for i, (r, z, m) in enumerate(((0.32, 2.0, STEEL()), (0.28, 1.92, GOLD()), (0.24, 1.84, STEEL()))):
            sph(r, (sx * (0.66 + i * 0.03), 0, z), m, (1.12, 1.0, 0.55), 22)
        cone(0.09, 0.42, (sx * 0.74, 0, 2.28), GOLD(), 8)
        box((0.2, 0.2, 0.04), (sx * 0.72, 0.0, 1.78), TEAM(), 0.01)
    for i in range(12):                                                                        # 털 목도리
        a = i * 2 * PI / 12
        sph(0.1, (math.cos(a) * 0.36, math.sin(a) * 0.3, 2.0), HAIR(0xd9d4c4), (1, 1, 0.8), 10)
    for sx in (-1, 1):
        box((0.12, 0.05, 0.5), (sx * 0.2, 0.5, 1.2), TEAM(), 0.01, (0.1, 0, sx * 0.08))           # 허리 천 장식
        box((0.14, 0.055, 0.05), (sx * 0.2, 0.505, 0.94), GOLD(), 0.01)
    group("torso", (0, 0, 1.2))
    # 머리: 개방형 투구 + 수염 얼굴
    sph(0.215, (0, 0, 2.2), mat("skinB", 0xd9a77c, 0, 0.6), (0.95, 1.0, 1.05), 28)
    mask(0, 2.24, 0.205, 1.05, 0xf5b942, 0x2a1d14, 0.3)
    sph(0.265, (0, -0.01, 2.3), STEEL(), (1.0, 1.05, 0.9), 28)                                      # 투구 돔
    box((0.32, 0.32, 0.06), (0, 0.0, 2.19), STEEL(), 0.01)
    tor(0.235, 0.03, (0, 0, 2.285), GOLD(), (0, 0, 0))
    box((0.05, 0.05, 0.22), (0, 0.23, 2.2), STEEL(), 0.015)                                          # 코가드
    for sx in (-1, 1):
        box((0.04, 0.2, 0.2), (sx * 0.23, 0.0, 2.18), STEEL(), 0.015)
        cone(0.08, 0.48, (sx * 0.27, 0.0, 2.45), GOLD(), 10, (0, sx * 1.0, 0))                       # 뿔
    box((0.08, 0.5, 0.2), (0, -0.02, 2.5), TEAM(), 0.03)                                             # 볏
    BFUR = HAIR(0x5a3a26)
    for sx in (-1, 1):                                                                         # 곰 귀
        sph(0.14, (sx * 0.2, -0.02, 2.42), BFUR, (1, 0.7, 1), 16)
        sph(0.08, (sx * 0.2, 0.05, 2.42), mat("earin", 0xc88a6a, 0, 0.7), (1, 0.5, 1), 12)
    sph(0.12, (0, 0.24, 2.17), mat("snout", 0x7a5438, 0, 0.7), (1.1, 0.9, 0.8), 18)           # 주둥이
    sph(0.04, (0, 0.34, 2.2), mat("nose", 0x0c0c10, 0.2, 0.3), (1.2, 0.8, 0.8), 10)            # 코
    group("head", (0, 0, 2.02))
    for sx, S, sh, el, wr in ((1, "R", (0.72, 0, 1.85), (0.74, 0.26, 1.58), (0.66, 0.5, 1.45)),
                              (-1, "L", (-0.72, 0, 1.85), (-0.8, 0.22, 1.55), (-0.78, 0.5, 1.42))):
        limb(el, wr, 0.14, 0.12, DSTEEL(), 14)
        box((0.24, 0.3, 0.24), tuple((Vector(wr) * 0.7 + Vector(el) * 0.3)), STEEL(), 0.04)
        sph(0.15, wr, STEEL(), (1, 1.1, 1), 12)
        hand((wr[0], wr[1] + 0.08, wr[2] - 0.02), mat("glove2", 0x3a2a20, 0, 0.7), 1.6)
        if S == "L":
            cyl(0.56, 0.56, 0.1, (-0.95, 0.6, 1.42), STEEL(), 6, (0, PI / 2, 0))                         # 방패
            cyl(0.43, 0.43, 0.13, (-1.0, 0.6, 1.42), DSTEEL(), 6, (0, PI / 2, 0))
            cyl(0.18, 0.18, 0.17, (-1.05, 0.6, 1.42), TEAM(), 14, (0, PI / 2, 0))
            tor(0.56, 0.035, (-0.95, 0.6, 1.42), GOLD(), (0, PI / 2, 0))
            for i in range(6):
                a = i * PI / 3
                sph(0.04, (-1.02, 0.6 + math.cos(a) * 0.5, 1.42 + math.sin(a) * 0.5), GOLD(), (1, 1, 1), 8)
        else:
            # 망치: 손잡이는 팔뚝 하위 -> 휘두를 때 함께 움직임
            cyl(0.038, 0.038, 1.6, (0.66, 0.6, 1.45), WOOD(), 12, (PI / 2 - 0.15, 0, 0))
            cyl(0.21, 0.21, 0.78, (0.66, 1.4, 1.65), STEEL(), 24, (0, PI / 2, 0), 0.02)          # 둥근 망치 머리
            for dx in (-0.36, 0.36):
                cyl(0.235, 0.235, 0.07, (0.66 + dx, 1.4, 1.65), GOLD(), 24, (0, PI / 2, 0), 0.01)
                cyl(0.12, 0.12, 0.09, (0.66 + dx * 1.04, 1.4, 1.65), GLOW(0xff9a4d, 4), 20, (0, PI / 2, 0))
            tor(0.21, 0.03, (0.66, 1.4, 1.65), TEAM(), (0, PI / 2, 0))
            for dx in (-0.14, 0.14): tor(0.215, 0.018, (0.66 + dx, 1.4, 1.65), GOLD(), (0, PI / 2, 0))
            box((0.06, 0.02, 0.22), (0.66, 1.4, 1.88), GLOW(0xff9a4d, 5), 0.005)
            sph(0.06, (0.66, -0.05, 1.28), GOLD(), (1, 1, 1), 10)
        group("fore" + S, el)
        limb(sh, el, 0.16, 0.14, STEEL(), 14)
        sph(0.14, el, GOLD(), (1, 1, 1), 12)
        group("arm" + S, sh)
    link("legL", "pelvis"); link("legR", "pelvis"); link("shinL", "legL"); link("shinR", "legR")
    link("torso", "pelvis"); link("head", "torso"); link("armL", "torso"); link("armR", "torso")
    link("foreL", "armL"); link("foreR", "armR")

# ------------------------------------------------------------ 병력
def minion_body(kind):
    mrobe = mat("ROBE", 0x3b2a6b, 0, 0.85)
    for sx, S in ((-1, "L"), (1, "R")):
        x = sx * 0.1
        limb((x, 0, 0.5), (x, 0, 0.06), 0.085, 0.06, CLOTH2() if kind == "melee" else mrobe, 10)
        boot(x, 0.0, LEATHER(), DSTEEL(), 0.7)
        group("leg" + S, (x, 0, 0.5))
    if kind == "melee":
        cyl(0.2, 0.25, 0.42, (0, 0, 0.72), CLOTH(), 18)
        box((0.38, 0.2, 0.26), (0, 0.07, 0.8), STEEL(), 0.04)
        box((0.1, 0.03, 0.1), (0, 0.17, 0.82), TEAM(), 0.01)
        box((0.46, 0.28, 0.06), (0, 0, 0.55), LEATHER(), 0.02)
        for sx in (-1, 1): sph(0.1, (sx * 0.26, 0, 0.95), STEEL(), (1.1, 1, 0.7), 12)
    else:
        cyl(0.2, 0.34, 0.75, (0, 0, 0.78), mrobe, 20)
        tor(0.29, 0.02, (0, 0, 0.5), TEAM(), (0, 0, 0))
        box((0.32, 0.2, 0.06), (0, 0.1, 0.9), TEAM(), 0.02)
        tor(0.17, 0.04, (0, 0, 1.08), GOLD(), (0, 0, 0))
    group("torso", (0, 0, 0.5))
    skin = SKIN()
    sph(0.16, (0, 0.0, 1.2), skin, (0.95, 1, 1.05), 18)
    ycol = 0xffd24a if kind == "ranged" else 0x4fd1ff
    if kind == "melee":                                                                        # 태엽 로봇 병사
        box((0.26, 0.1, 0.1), (0, 0.15, 1.2), mat("maskd", 0x1c2233, 0.5, 0.4), 0.02)
        box((0.2, 0.02, 0.04), (0, 0.205, 1.21), GLOW(ycol, 8), 0.005)
        for sx in (-1, 1):
            cyl(0.03, 0.03, 0.08, (sx * 0.17, 0.0, 1.22), DSTEEL(), 10, (0, PI / 2, 0))
            cyl(0.05, 0.05, 0.02, (sx * 0.22, 0.0, 1.22), STEEL(), 10, (0, PI / 2, 0))
        cyl(0.012, 0.012, 0.22, (0.0, 0.0, 1.55), DSTEEL(), 6); sph(0.035, (0.0, 0.0, 1.67), GLOW(ycol, 6), (1, 1, 1), 8)
    else:                                                                                      # 올빼미 마법사
        for sx in (-1, 1):
            cyl(0.075, 0.075, 0.03, (sx * 0.075, 0.15, 1.24), mat("owlring", 0xe8c36a, 0.3, 0.4), 18, (PI / 2, 0, 0))
            cyl(0.055, 0.055, 0.04, (sx * 0.075, 0.16, 1.24), GLOW(ycol, 7), 18, (PI / 2, 0, 0))
            cyl(0.02, 0.02, 0.045, (sx * 0.075, 0.165, 1.24), mat("pupil", 0x050505, 0, 0.2), 10, (PI / 2, 0, 0))
            cone(0.045, 0.2, (sx * 0.12, -0.02, 1.42), HAIR(0x6a5a8a), 6, (0, sx * 0.3, 0))
        cone(0.04, 0.12, (0, 0.2, 1.16), mat("beak", 0xe8a23a, 0.2, 0.5), 8, (-PI / 2 - 0.15, 0, 0))
    if kind == "melee":
        sph(0.2, (0, -0.01, 1.26), STEEL(), (1, 1.05, 0.85), 18)
        box((0.04, 0.34, 0.1), (0, 0, 1.4), TEAM(), 0.015)
        box((0.04, 0.04, 0.12), (0, 0.17, 1.2), DSTEEL(), 0.01)
    else:
        cyl(0.3, 0.3, 0.03, (0, 0, 1.33), mrobe, 20)
        cone(0.21, 0.55, (0, 0, 1.63), mrobe, 18)
        tor(0.2, 0.02, (0, 0, 1.4), TEAM(), (0, 0, 0))
    group("head", (0, 0, 1.05))
    for sx, S in ((1, "R"), (-1, "L")):
        sh = (sx * 0.27, 0, 0.98)
        if kind == "melee" and S == "R": el, wr = (sx * 0.3, 0.2, 0.8), (sx * 0.3, 0.38, 0.86)
        elif kind == "melee": el, wr = (sx * 0.3, 0.12, 0.76), (sx * 0.3, 0.2, 0.7)
        elif S == "R": el, wr = (sx * 0.3, 0.2, 0.82), (sx * 0.3, 0.4, 0.95)
        else: el, wr = (sx * 0.28, 0.1, 0.78), (sx * 0.26, 0.2, 0.68)
        limb(el, wr, 0.055, 0.045, CLOTH() if kind == "melee" else mrobe, 10)
        sph(0.055, wr, SKIN(), (1, 1, 1), 10)
        if kind == "melee" and S == "R":
            box((0.045, 0.62, 0.08), (wr[0], wr[1] + 0.25, wr[2]), STEEL(), 0.012)
            box((0.15, 0.04, 0.04), (wr[0], wr[1] - 0.04, wr[2]), GOLD(), 0.01)
            box((0.02, 0.5, 0.02), (wr[0], wr[1] + 0.25, wr[2] + 0.04), mat("edge", 0xe8f0ff, 0.2, 0.2, 0.6), 0.003)
        if kind == "melee" and S == "L":
            cyl(0.27, 0.27, 0.06, (wr[0] - 0.06, wr[1] + 0.1, wr[2] + 0.12), STEEL(), 6, (0, PI / 2, 0))
            cyl(0.11, 0.11, 0.08, (wr[0] - 0.1, wr[1] + 0.1, wr[2] + 0.12), TEAM(), 10, (0, PI / 2, 0))
        if kind == "ranged" and S == "R":
            cyl(0.025, 0.02, 1.5, (wr[0], wr[1], wr[2] + 0.25), WOOD(), 8, (0.1, 0, 0))
            tor(0.08, 0.02, (wr[0], wr[1] + 0.03, wr[2] + 0.98), GOLD(), (PI / 2, 0, 0))
            ico(0.08, (wr[0], wr[1] + 0.03, wr[2] + 0.98), TEAM(), 1)
        group("fore" + S, el)
        limb(sh, el, 0.07, 0.055, CLOTH() if kind == "melee" else mrobe, 10)
        group("arm" + S, sh)
    link("legL", "torso") if False else None
    link("head", "torso"); link("armL", "torso"); link("armR", "torso")
    link("foreL", "armL"); link("foreR", "armR")

def build_melee(): minion_body("melee")
def build_ranged(): minion_body("ranged")

def build_siege():
    box((1.3, 1.9, 0.35), (0, 0, 0.75), WOOD(), 0.05)
    box((1.4, 0.15, 0.2), (0, -0.85, 0.95), DSTEEL(), 0.03)
    box((1.4, 0.15, 0.2), (0, 0.85, 0.95), DSTEEL(), 0.03)
    for sx in (-1, 1):
        for sy in (-0.6, 0.6):
            cyl(0.45, 0.45, 0.16, (sx * 0.78, sy, 0.45), WOOD(), 18, (0, PI / 2, 0))
            cyl(0.47, 0.47, 0.06, (sx * 0.78, sy, 0.45), DSTEEL(), 18, (0, PI / 2, 0))
            cyl(0.12, 0.12, 0.2, (sx * 0.78, sy, 0.45), GOLD(), 10, (0, PI / 2, 0))
    cyl(0.34, 0.42, 1.6, (0, 0.4, 1.35), DSTEEL(), 24, (-PI / 2 + 0.35, 0, 0))
    for d in (0.1, 0.5, 0.9): tor(0.4, 0.04, (0, 0.2 + d * 0.9, 1.1 + d * 0.3), GOLD(), (PI / 2 - 0.35, 0, 0))
    sph(0.3, (0, 1.2, 1.7), TEAM(), (1, 1, 1), 16)
    box((1.3, 0.1, 0.1), (0, -0.9, 1.0), TEAM(), 0.01)
    group("body", (0, 0, 0))

# ------------------------------------------------------------ 구조물
def crystal(z, r, c, name):
    ico(r, (0, 0, z), TEAM(), 1, (1, 1, 1.6))
    group(name, (0, 0, z))
def rings(z, R, name, tilt=0.4):
    tor(R, 0.06, (0, 0, z), TEAM(), (tilt, 0, 0)); tor(R * 1.18, 0.04, (0, 0, z), GLOW(0xffffff, 2), (-tilt * 1.3, 0.5, 0))
    group(name, (0, 0, z))

def build_tower():
    h = 6.5
    cyl(2.1, 1.9, 0.7, (0, 0, 0.35), DSTONE(), 8)
    cyl(1.6, 1.2, h * 0.7, (0, 0, h * 0.35 + 0.7), STONE(), 8)
    cyl(1.15, 1.0, h * 0.4, (0, 0, h * 0.78), STONE(), 8)
    for t in (0.18, 0.45, 0.78):
        tor(1.55 - t * 0.5, 0.07, (0, 0, h * t + 0.7), GOLD(), (0, 0, 0))
    for i in range(8):
        a = i * PI / 4 + PI / 8
        box((0.22, 0.12, h * 0.42), (math.cos(a) * 1.45, math.sin(a) * 1.45, h * 0.45), TEAM(), 0.015, (0, 0, a))
        box((0.34, 0.34, 0.55), (math.cos(a) * 1.12, math.sin(a) * 1.12, h + 0.3), DSTONE(), 0.04, (0, 0, a))
        cone(0.2, 0.7, (math.cos(a) * 1.12, math.sin(a) * 1.12, h + 0.9), GOLD(), 5)
    for i in range(4):  # 아치 창
        a = i * PI / 2
        box((0.5, 0.12, 0.9), (math.cos(a) * 1.15, math.sin(a) * 1.15, h * 0.55), DSTONE(), 0.04, (0, 0, a))
        box((0.2, 0.06, 0.5), (math.cos(a) * 1.2, math.sin(a) * 1.2, h * 0.55), GLOW(0xffc27a, 3), 0.01, (0, 0, a))
    cyl(2.5, 2.4, 0.25, (0, 0, 0.12), DSTONE(), 8); cyl(2.9, 2.8, 0.2, (0, 0, 0.0), DSTONE(), 8)        # 계단 기단
    for t in (0.3, 0.6): tor(1.5 - t * 0.35, 0.05, (0, 0, h * t + 0.7), DSTONE(), (0, 0, 0))
    for i in range(4):                                                                              # 늘어진 깃발
        a = i * PI / 2 + PI / 4
        box((0.5, 0.05, 1.5), (math.cos(a) * 1.23, math.sin(a) * 1.23, h * 0.62), TEAM(), 0.01, (0, 0, a))
        box((0.56, 0.07, 0.09), (math.cos(a) * 1.25, math.sin(a) * 1.25, h * 0.62 + 0.78), GOLD(), 0.01, (0, 0, a))
        cone(0.14, 0.34, (math.cos(a) * 1.25, math.sin(a) * 1.25, h * 0.62 - 0.9), GOLD(), 4, (PI, 0, a))
        cyl(0.12, 0.1, 0.5, (math.cos(a + PI / 4) * 1.95, math.sin(a + PI / 4) * 1.95, 0.95), DSTONE(), 8)  # 화로
        ico(0.17, (math.cos(a + PI / 4) * 1.95, math.sin(a + PI / 4) * 1.95, 1.3), GLOW(0xffa64d, 6), 1)
    group("base")
    crystal(h + 1.5, 0.75, 0, "crystal")
    rings(h + 1.5, 1.1, "ring")

def build_inhib():
    cyl(2.3, 2.0, 0.6, (0, 0, 0.3), DSTONE(), 6)
    cyl(1.5, 1.2, 1.1, (0, 0, 1.15), STONE(), 6)
    tor(1.4, 0.08, (0, 0, 1.2), GOLD(), (0, 0, 0))
    for i in range(6):
        a = i * PI / 3
        cone(0.24, 1.8, (math.cos(a) * 1.75, math.sin(a) * 1.75, 1.3), GOLD(), 5)
        box((0.18, 0.1, 0.9), (math.cos(a) * 1.3, math.sin(a) * 1.3, 1.5), TEAM(), 0.01, (0, 0, a))
    for i in range(3):
        a = i * 2 * PI / 3
        box((0.4, 0.4, 0.14), (math.cos(a) * 2.1, math.sin(a) * 2.1, 0.7), GOLD(), 0.02, (0, 0, a))
        ico(0.22, (math.cos(a + 0.6) * 2.4, math.sin(a + 0.6) * 2.4, 3.2 + i * 0.3), TEAM(), 1, (1, 1, 1.7))
    group("base")
    crystal(3.0, 1.2, 0, "crystal")
    rings(3.0, 1.55, "ring", 0.7)

def build_core():
    cyl(3.7, 3.3, 0.8, (0, 0, 0.4), DSTONE(), 10)
    cyl(3.0, 2.4, 1.3, (0, 0, 1.45), STONE(), 10)
    tor(2.7, 0.1, (0, 0, 2.1), GOLD(), (0, 0, 0))
    for i in range(8):
        a = i * PI / 4
        cone(0.32, 2.6 + (i % 2) * 1.0, (math.cos(a) * 2.8, math.sin(a) * 2.8, 1.9), GOLD(), 6)
        box((0.26, 0.12, 1.1), (math.cos(a) * 2.65, math.sin(a) * 2.65, 1.5), TEAM(), 0.01, (0, 0, a))
    for i in range(6):                                                                              # 룬 기둥과 떠 있는 파편
        a = i * PI / 3 + PI / 6
        cyl(0.28, 0.34, 3.0, (math.cos(a) * 3.3, math.sin(a) * 3.3, 1.9), DSTONE(), 8)
        box((0.5, 0.5, 0.2), (math.cos(a) * 3.3, math.sin(a) * 3.3, 3.45), GOLD(), 0.03, (0, 0, a))
        box((0.1, 0.06, 1.4), (math.cos(a) * 3.0, math.sin(a) * 3.0, 1.9), GLOW(0x7fe8ff, 4), 0.01, (0, 0, a))
        ico(0.3, (math.cos(a + 0.5) * 3.9, math.sin(a + 0.5) * 3.9, 5.2 + (i % 2) * 0.8), TEAM(), 1, (1, 1, 1.8))
    group("base")
    ico(1.9, (0, 0, 4.9), TEAM(), 2)
    group("crystal", (0, 0, 4.9))
    rings(4.9, 2.7, "ring", 0.45)


def run():
    ONLY = os.environ.get("ONLY")
    for nm, fn in (("lin", build_lin), ("bark", build_bark), ("melee", build_melee), ("ranged", build_ranged),
                   ("siege", build_siege), ("tower", build_tower), ("inhib", build_inhib), ("core", build_core)):
        if ONLY and nm != ONLY: continue
        reset(); fn(); export(nm); print("exported", nm)
run()
