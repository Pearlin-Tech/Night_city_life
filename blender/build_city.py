"""Builds every 3D asset of Night City Life from scratch.

Run:  blender -b --python blender/build_city.py
Out:  public/models/{city,interiors,actors}.glb, public/models/layout.json,
      blender/night_city.blend

All coordinates below are in web (three.js) space: x right, y up, z toward viewer.
"""
import json
import math
import os
import random

import bpy
from mathutils import Euler, Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "models")
os.makedirs(OUT, exist_ok=True)
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)


def to_bl(v):
    return (v[0], -v[2], v[1])


# ---------------------------------------------------------------- materials
MATS = {}


def lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def mat(color, rough=0.75, metal=0.0, glow=0.0):
    key = f"{color}_{rough}_{metal}_{glow}"
    if key in MATS:
        return MATS[key]
    rgb = [lin(int(color[i:i + 2], 16) / 255) for i in (1, 3, 5)]
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if glow:
        b.inputs["Emission Color"].default_value = (*rgb, 1)
        b.inputs["Emission Strength"].default_value = glow
    MATS[key] = m
    return m


def glow(color, s=2.0):
    return mat(color, 0.5, 0.0, s)


# ---------------------------------------------------------------- mesh builder
class G:
    """Collects primitives and emits one Blender object (one draw call per material)."""

    def __init__(self, name, pivot=(0, 0, 0), parent=None):
        self.name, self.pivot, self.parent = name, Vector(pivot), parent
        self.v, self.f, self.fm, self.mats = [], [], [], []
        self.xf = Matrix.Identity(4)
        self.obj = None

    def at(self, x=0, y=0, z=0, ry=0):
        self.xf = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(ry), 4, "Y")
        return self

    def add(self, verts, faces, m, pos=(0, 0, 0), rot=(0, 0, 0)):
        t = self.xf @ Matrix.Translation(pos) @ Euler([math.radians(a) for a in rot], "XYZ").to_matrix().to_4x4()
        base = len(self.v)
        self.v += [t @ Vector(p) for p in verts]
        if m not in self.mats:
            self.mats.append(m)
        mi = self.mats.index(m)
        for face in faces:
            self.f.append([base + i for i in face])
            self.fm.append(mi)

    @staticmethod
    def _orient(verts, face):
        pts = [Vector(verts[i]) for i in face]
        c = sum(pts, Vector()) / len(pts)
        n = (pts[1] - pts[0]).cross(pts[2] - pts[0])
        return face if n.dot(c) >= 0 else face[::-1]

    def box(self, pos, size, m, rot=(0, 0, 0), bevel=0.025):
        h = [s / 2 for s in size]
        r = min(bevel, min(h) * 0.45)
        if r <= 0:
            v = [(x * h[0], y * h[1], z * h[2]) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
            quads = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
            self.add(v, quads, m, pos, rot)
            return
        verts, idx = [], {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    s = (sx, sy, sz)
                    for axis in range(3):
                        p = [s[k] * (h[k] if k == axis else h[k] - r) for k in range(3)]
                        idx[(s, axis)] = len(verts)
                        verts.append(p)
        faces = []
        cyc = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        for a in range(3):
            b, c = [k for k in range(3) if k != a]
            for s in (-1, 1):
                f = []
                for u, w in cyc:
                    k = [0, 0, 0]
                    k[a], k[b], k[c] = s, u, w
                    f.append(idx[(tuple(k), a)])
                faces.append(f)
            for u, w in cyc:  # bevel strip along axis a
                k0, k1 = [0, 0, 0], [0, 0, 0]
                k0[a], k1[a] = -1, 1
                k0[b] = k1[b] = u
                k0[c] = k1[c] = w
                faces.append([idx[(tuple(k0), b)], idx[(tuple(k1), b)], idx[(tuple(k1), c)], idx[(tuple(k0), c)]])
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    faces.append([idx[((sx, sy, sz), a)] for a in range(3)])
        self.add(verts, [self._orient(verts, f) for f in faces], m, pos, rot)

    def pane(self, pos, w, h, m, rot=(0, 0, 0)):
        """Single quad facing +z."""
        self.add([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [[0, 1, 2, 3]], m, pos, rot)

    def cyl(self, pos, r, h, m, r2=None, seg=12, rot=(0, 0, 0)):
        r2 = r if r2 is None else r2
        verts = []
        for y, rad in ((-h / 2, r), (h / 2, max(r2, 0.001))):
            for i in range(seg):
                a = i / seg * math.tau
                verts.append((math.cos(a) * rad, y, math.sin(a) * rad))
        faces = [[i, (i + 1) % seg, (i + 1) % seg + seg, i + seg] for i in range(seg)]
        faces += [list(range(seg)), list(range(seg, seg * 2))]
        self.add(verts, [self._orient(verts, f) for f in faces], m, pos, rot)

    def ball(self, pos, size, m, seg=12, rings=8, rot=(0, 0, 0)):
        rx, ry, rz = size if isinstance(size, (tuple, list)) else (size,) * 3
        verts = []
        for j in range(rings + 1):
            p = -math.pi / 2 + math.pi * j / rings
            for i in range(seg):
                a = i / seg * math.tau
                verts.append((math.cos(p) * math.cos(a) * rx, math.sin(p) * ry, math.cos(p) * math.sin(a) * rz))
        faces = []
        for j in range(rings):
            for i in range(seg):
                a, b = j * seg + i, j * seg + (i + 1) % seg
                f = [a, b, b + seg, a + seg]
                if j == 0:
                    f = [a, b + seg, a + seg]
                elif j == rings - 1:
                    f = [a, b, a + seg]
                faces.append(self._orient(verts, f))
        self.add(verts, faces, m, pos, rot)

    def torus(self, pos, R, r, m, seg=48, side=8, rot=(0, 0, 0)):
        verts, faces = [], []
        for i in range(seg):
            a = i / seg * math.tau
            for j in range(side):
                b = j / side * math.tau
                d = R + math.cos(b) * r
                verts.append((math.cos(a) * d, math.sin(a) * d, math.sin(b) * r))
        for i in range(seg):
            for j in range(side):
                a, b = i * side + j, i * side + (j + 1) % side
                c, d = ((i + 1) % seg) * side + (j + 1) % side, ((i + 1) % seg) * side + j
                faces.append([a, d, c, b])
        self.add(verts, faces, m, pos, rot)

    def text(self, body, pos, size, m, rot=(0, 0, 0), depth=0.03):
        cu = bpy.data.curves.new("t", "FONT")
        cu.body, cu.size, cu.extrude = body, size, depth
        cu.align_x, cu.align_y = "CENTER", "CENTER"
        cu.resolution_u = 2
        tmp = bpy.data.objects.new("t", cu)
        bpy.context.scene.collection.objects.link(tmp)
        me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        # Blender text lies in its XY plane facing +Z, which is our "front".
        verts = [tuple(v.co) for v in me.vertices]
        faces = [list(p.vertices) for p in me.polygons]
        self.add(verts, faces, m, pos, rot)
        bpy.data.objects.remove(tmp)
        bpy.data.curves.remove(cu)
        bpy.data.meshes.remove(me)

    def emit(self):
        if self.v:
            me = bpy.data.meshes.new(self.name)
            me.from_pydata([to_bl(p - self.pivot) for p in self.v], [], self.f)
            for m in self.mats:
                me.materials.append(m)
            me.polygons.foreach_set("material_index", self.fm)
            me.update()
        else:
            me = None
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        if self.parent:
            o.parent = self.parent.obj
            o.location = to_bl(self.pivot - self.parent.pivot)
        else:
            o.location = to_bl(self.pivot)
        self.obj = o
        return o


def export(objs, filename):
    bpy.ops.object.select_all(action="DESELECT")

    def sel(o):
        o.select_set(True)
        for c in o.children:
            sel(c)

    for o in objs:
        sel(o)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, filename), export_format="GLB",
                              use_selection=True, export_apply=True, export_yup=True,
                              export_cameras=False, export_lights=False,
                              export_texcoords=False, export_draco_mesh_compression_enable=True,
                              export_draco_mesh_compression_level=6)


# ================================================================ CITY
colliders = []
lamps = []
doors = []


def solid(x, z, w, d):
    colliders.append([round(x - w / 2, 2), round(z - d / 2, 2), round(x + w / 2, 2), round(z + d / 2, 2)])


city = G("city_static")
top = []  # separate animated / toggled objects

ASPHALT, WALK, KERB = mat("#141a2a", 0.28, 0.2), mat("#3a4058", 0.8), mat("#6b7190", 0.7)
DARK, METAL, WOOD = mat("#161a2b", 0.6), mat("#4a5170", 0.35, 0.8), mat("#5a3a32", 0.7)
WARM, COOL, PINK, CYAN = glow("#ffc978", 2.2), glow("#8fc6ff", 1.6), glow("#ff5fa2", 3.0), glow("#4ff0ff", 3.0)
VIOLET, AMBER, MINT, WHITE = glow("#9a6bff", 3.0), glow("#ffae42", 3.0), glow("#6dffb8", 2.5), glow("#f4f7ff", 1.5)

# ground, road, sidewalks, lane markings
city.box((0, -0.3, 0), (220, 0.4, 150), mat("#10131f", 0.9), bevel=0)
city.box((0, -0.05, 0), (170, 0.1, 8), ASPHALT, bevel=0)
for s in (-1, 1):
    city.box((0, 0.06, s * 5.75), (170, 0.12, 3.5), WALK)
    city.box((0, 0.07, s * 4.06), (170, 0.16, 0.18), KERB)
    for x in range(-49, 50, 2):
        city.box((x, 0.122, s * 5.75), (0.03, 0.004, 3.4), DARK, bevel=0)
    city.box((0, 0.005, s * 3.55), (170, 0.01, 0.08), mat("#c9cde0", 0.6), bevel=0)
for x in range(-80, 81, 4):
    if -8 < x < 0:
        continue
    city.box((x, 0.008, 0), (1.9, 0.012, 0.14), mat("#d9b45c", 0.6, 0, 0.25), bevel=0)
for i in range(9):  # zebra crossing at x=-4
    city.box((-4, 0.012, -3.3 + i * 0.82), (3.0, 0.014, 0.45), mat("#dfe3f5", 0.5, 0, 0.12), bevel=0)
for x in (-30, -12, 9, 27):
    city.cyl((x, 0.012, 1.6), 0.55, 0.02, METAL, seg=20)


def window_unit(g, x, y, w, h, z, lit):
    g.box((x, y, z - 0.02), (w + 0.18, h + 0.18, 0.12), DARK)
    g.box((x, y, z + 0.05), (w, h, 0.02), lit, bevel=0)
    g.box((x, y, z + 0.08), (0.06, h, 0.04), DARK, bevel=0)
    g.box((x, y + h * 0.18, z + 0.08), (w, 0.05, 0.04), DARK, bevel=0)
    g.box((x, y - h / 2 - 0.1, z + 0.12), (w + 0.3, 0.1, 0.28), KERB)


def ac_unit(g, x, y, z):
    g.box((x, y, z + 0.22), (0.8, 0.55, 0.42), mat("#8d93ab", 0.5, 0.4))
    g.cyl((x - 0.1, y, z + 0.44), 0.2, 0.03, DARK, rot=(90, 0, 0))


BUILDINGS = [
    {"name": "MOON NOODLE HOUSE", "x": -15, "side": -1, "body": "#4a2b3f", "trim": "#7a4256", "neon": "#ff7a59"},
    {"name": "ASTER APARTMENTS", "x": 6, "side": -1, "body": "#27385a", "trim": "#46608f", "neon": "#4ff0ff"},
    {"name": "PIXEL KILN ARCADE", "x": -8, "side": 1, "body": "#33254f", "trim": "#5b3f87", "neon": "#ff5fa2"},
    {"name": "SILVER HALIDE STUDIO", "x": 14, "side": 1, "body": "#213f45", "trim": "#3a6a6d", "neon": "#ffd27a"},
]
W, D = 10.0, 8.0
FLOOR_Y = [0.12, 3.8, 7.0]
FLOOR_H = [3.68, 3.2, 3.2]

for bi, b in enumerate(BUILDINGS):
    ry = 0 if b["side"] < 0 else 180
    cz = b["side"] * (7.5 + D / 2)
    g = city.at(b["x"], 0, cz, ry)
    body, trim, neon = mat(b["body"], 0.82), mat(b["trim"], 0.6), glow(b["neon"], 3.2)
    front = D / 2
    g.box((0, 5.16, -0.1), (W, 10.1, D - 0.2), body, bevel=0.08)
    for sx in (-1, 1):
        g.box((sx * (W / 2 - 0.2), 5.16, front - 0.05), (0.4, 10.2, 0.35), trim, bevel=0.06)
    for y in (3.75, 6.95, 10.15):
        g.box((0, y, front + 0.05), (W + 0.3, 0.26, 0.5), trim, bevel=0.06)
    # upper storeys, added after the architecture kit is defined
    g.box((0, 10.45, front - 0.1), (W + 0.1, 0.45, 0.2), trim)
    # ground floor: door, shop window, awning
    g.box((2.6, 1.45, front + 0.02), (1.7, 2.75, 0.2), DARK)
    g.box((2.6, 1.4, front + 0.14), (1.35, 2.55, 0.05), mat("#7c5140", 0.55))
    g.box((2.6, 2.0, front + 0.18), (0.95, 0.9, 0.02), WARM, bevel=0)
    g.ball((3.05, 1.3, front + 0.22), 0.07, mat("#e8c372", 0.25, 1), seg=8, rings=5)
    g.box((2.6, 0.17, front + 0.55), (2.0, 0.1, 0.9), KERB)
    window_unit(g, -1.9, 1.75, 4.6, 2.3, front, glow("#c98a52", 0.8))
    for k in range(6):  # goods silhouettes in the shop window
        x = -3.8 + k * 0.76
        g.box((x, 0.95 + random.random() * 0.15, front + 0.07), (0.4, 0.5 + random.random() * 0.4, 0.02), mat("#3a2430", 0.9))
    for k in range(11):  # striped awning
        g.box((-4.5 + k * 0.9, 3.22, front + 0.75), (0.9, 0.1, 1.55), trim if k % 2 else mat("#e9e2d4", 0.8), rot=(16, 0, 0))
    g.box((-0.0, 3.6, front + 0.3), (8.6, 0.62, 0.14), DARK, bevel=0.06)
    g.text(b["name"], (0, 3.6, front + 0.39), 0.52, neon)
    # vertical blade sign
    g.box((-W / 2 - 0.1, 6.3, front + 0.55), (0.22, 3.6, 0.8), DARK, bevel=0.08)
    for k, ch in enumerate(["NOODLE", "ASTER", "ARCADE", "PHOTO"][bi]):
        for face, ang in ((0.02, 90), (-0.22, -90)):
            g.text(ch, (-W / 2 - 0.1 + face + 0.1, 7.75 - k * 0.55, front + 0.55), 0.46, neon, rot=(0, ang, 0))
    # pipes and cables
    g.cyl((W / 2 - 0.55, 5.2, front + 0.12), 0.08, 9.8, METAL, seg=8)
    ac_unit(g, -0.2, 5.0, front - 0.1)
    ac_unit(g, 0.3, 8.2, front - 0.1)
    # balcony on the top floor
    g.box((2.5, 7.25, front + 0.45), (3.6, 0.14, 0.9), KERB)
    g.box((2.5, 8.05, front + 0.86), (3.6, 0.08, 0.08), METAL)
    for k in range(13):
        g.box((0.75 + k * 0.29, 7.65, front + 0.86), (0.04, 0.8, 0.04), METAL, bevel=0)
    for k in range(3):
        g.cyl((1.2 + k * 1.2, 7.5, front + 0.5), 0.17, 0.34, mat("#a85d47"), r2=0.23)
        g.ball((1.2 + k * 1.2, 7.85, front + 0.5), (0.28, 0.3, 0.28), mat("#3f8a62", 0.8), seg=8, rings=5)
    # side windows
    for sx in (-1, 1):
        for y in (2.0, 5.3, 8.5):
            for zz in (-2.2, 0.8):
                lit = random.choice([mat("#1b2440", 0.2, 0.5), mat("#1b2440", 0.2, 0.5), glow("#ffc978", 0.9)])
                g.box((sx * (W / 2 + 0.01), y, zz), (0.06, 1.3, 1.1), lit, bevel=0)
                g.box((sx * (W / 2 + 0.05), y - 0.72, zz), (0.16, 0.09, 1.35), trim)
    # story windows on floors 2 and 3 (separate objects so the web app can light them)
    for f in (1, 2):
        wg = G(f"win_{bi}_{f}").at(b["x"], 0, cz, ry)
        for x in (-2.6, 2.4):
            window_unit(city, x, FLOOR_Y[f] + 1.6, 2.6, 1.75, front, DARK)
            wg.box((x, FLOOR_Y[f] + 1.6, front + 0.065), (2.56, 1.71, 0.012), glow("#ffc37a", 1.0), bevel=0)
        sil = mat("#2a1830", 1)
        wg.ball((-2.9, FLOOR_Y[f] + 1.55, front + 0.075), (0.22, 0.25, 0.008), sil)
        wg.ball((-2.9, FLOOR_Y[f] + 1.0, front + 0.075), (0.42, 0.34, 0.008), sil)
        wg.box((3.4, FLOOR_Y[f] + 1.55, front + 0.078), (0.5, 1.6, 0.012), mat("#c0586e", 0.9), bevel=0)
        for x in (-2.6, 2.4):
            wg.box((x, FLOOR_Y[f] + 1.6, front + 0.09), (0.06, 1.75, 0.02), DARK, bevel=0)
        top.append(wg.emit())
    solid(b["x"], cz, W + 0.2, D)
    fz = b["side"] * 7.5
    doors.append({"building": bi, "x": b["x"] + (2.6 if ry == 0 else -2.6), "z": round(fz - b["side"] * 0.9, 2)})

# ---- New York style architecture kit
far = G("city_far")
BRICK = ["#4a2a30", "#3b2b45", "#283452", "#53362c", "#2b3f4a", "#43405a", "#5a3a3a"]
STONE = ["#6a6782", "#7a6a68", "#55607e"]


def lit_window():
    r = random.random()
    if r < 0.24:
        return glow("#ffc978", 1.15)
    if r < 0.32:
        return glow("#ffe9c4", 1.0)
    if r < 0.40:
        return glow("#8fc6ff", 0.8)
    if r < 0.42:
        return glow("#ff8fc0", 0.9)
    return mat("#141d3a", 0.15, 0.6)


def water_tower(g, x, y, z):
    wood = mat("#6d4b45", 0.85)
    for sx in (-0.7, 0.7):
        for sz in (-0.7, 0.7):
            g.box((x + sx, y + 0.7, z + sz), (0.1, 1.4, 0.1), DARK, bevel=0)
    g.cyl((x, y + 2.3, z), 1.05, 1.8, wood, seg=14)
    for k in (1.7, 2.3, 2.9):
        g.cyl((x, y + k, z), 1.08, 0.07, DARK, seg=14)
    g.cyl((x, y + 3.55, z), 1.2, 0.7, DARK, r2=0.04, seg=14)


def cornice(g, y, w, d, m):
    g.box((0, y, 0), (w + 0.5, 0.22, d + 0.5), m, bevel=0.05)
    g.box((0, y - 0.22, 0), (w + 0.25, 0.22, d + 0.25), m, bevel=0)
    for k in range(int(w / 0.6)):
        g.box((-w / 2 + 0.3 + k * 0.6, y - 0.4, d / 2 + 0.1), (0.16, 0.18, 0.2), m, bevel=0)


def windows(g, y0, floors, w, d, step, cols, frame, sides=True, sills=True):
    for r in range(floors):
        y = y0 + r * step
        for c in range(cols):
            x = -w / 2 + (c + 0.5) * w / cols
            ww = min(1.05, w / cols * 0.62)
            g.pane((x, y, d / 2 + 0.02), ww, step * 0.66, lit_window())
            if sills:
                g.box((x, y - step * 0.36, d / 2 + 0.07), (ww + 0.2, 0.09, 0.14), frame, bevel=0)
                g.box((x, y + step * 0.36, d / 2 + 0.04), (ww + 0.14, 0.12, 0.08), frame, bevel=0)
                g.box((x, y, d / 2 + 0.04), (0.04, step * 0.66, 0.02), DARK, bevel=0)
                if random.random() < 0.07:
                    ac_unit(g, x, y - step * 0.22, d / 2 - 0.12)
        if sides:
            for sx in (-1, 1):
                for c in range(max(1, int(d / 2.2))):
                    z = -d / 2 + (c + 0.5) * d / max(1, int(d / 2.2))
                    g.pane((sx * (w / 2 + 0.02), y, z), 0.9, step * 0.62, lit_window(), rot=(0, sx * 90, 0))


def fire_escape(g, x, y0, floors, step, front):
    iron = mat("#171a26", 0.5, 0.7)
    for r in range(floors):
        y = y0 + r * step - step * 0.45
        g.box((x, y, front + 0.55), (2.5, 0.08, 1.0), iron, bevel=0)
        g.box((x, y + 0.85, front + 1.03), (2.5, 0.06, 0.06), iron, bevel=0)
        for k in range(11):
            g.box((x - 1.22 + k * 0.244, y + 0.43, front + 1.03), (0.03, 0.82, 0.03), iron, bevel=0)
        for sx in (-1.23, 1.23):
            g.box((x + sx, y + 0.85, front + 0.55), (0.05, 0.05, 0.96), iron, bevel=0)
        if r < floors - 1:
            lean = 1 if r % 2 else -1
            ang = math.degrees(math.atan2(step, 1.5)) * lean
            for dz in (0.3, 0.75):
                g.box((x, y + step / 2, front + dz), (math.hypot(1.5, step), 0.07, 0.05), iron, rot=(0, 0, ang), bevel=0)
    for dz in (-0.2, 0.2):
        g.box((x + 0.9 + dz, y0 - step * 1.1, front + 1.0), (0.04, step * 1.3, 0.04), iron, bevel=0)


SHOPS = ["DELI", "24HR", "BOOKS", "BAKERY", "RECORDS", "PHARMACY", "TEA", "FLOWERS", "PIZZA", "CAMERA", "BAR", "COMICS"]
NEON = ["#ff5fa2", "#4ff0ff", "#ffae42", "#9a6bff", "#6dffb8", "#ff6a4a"]
shop_count = [0]


def shopfront(g, w, front):
    name = SHOPS[shop_count[0] % len(SHOPS)]
    col = NEON[shop_count[0] % len(NEON)]
    shop_count[0] += 1
    g.box((0, 1.55, front + 0.02), (w - 0.5, 2.8, 0.1), DARK, bevel=0)
    n = max(2, int(w / 2.2))
    for k in range(n):
        x = -w / 2 + 0.45 + (k + 0.5) * (w - 0.9) / n
        pw = (w - 0.9) / n - 0.16
        g.pane((x, 1.45, front + 0.09), pw, 2.2, glow(random.choice(["#c98a52", "#c98a52", "#6f98bd"]), 0.75))
        for dx in (-pw / 2, 0, pw / 2):
            g.box((x + dx, 1.45, front + 0.12), (0.05, 2.2, 0.03), DARK, bevel=0)
        for dy in (0.38, 1.3, 2.05, 2.55):
            g.box((x, dy, front + 0.12), (pw, 0.05, 0.03), DARK, bevel=0)
        for q in range(3):
            g.box((x - 0.4 + q * 0.4, 0.65 + random.random() * 0.2, front + 0.11), (0.28, 0.5 + random.random() * 0.5, 0.02), mat("#33223a", 0.9), bevel=0)
    for k in range(int(w / 0.7)):
        g.box((-w / 2 + 0.35 + k * 0.7, 3.0, front + 0.6), (0.7, 0.08, 1.2), mat(col, 0.7) if k % 2 else mat("#e9e2d4", 0.8), rot=(18, 0, 0), bevel=0)
    g.box((0, 3.55, front + 0.2), (w * 0.7, 0.75, 0.16), DARK, bevel=0.05)
    g.text(name, (0, 3.55, front + 0.3), 0.55, glow(col, 3.0))


def blade(g, x, y, front, word, col):
    h = len(word) * 0.62 + 0.4
    g.box((x, y, front + 0.6), (0.2, h, 0.85), DARK, bevel=0.06)
    g.box((x, y + h / 2 + 0.06, front + 0.6), (0.26, 0.08, 0.95), glow(col, 2.5), bevel=0)
    g.box((x, y - h / 2 - 0.06, front + 0.6), (0.26, 0.08, 0.95), glow(col, 2.5), bevel=0)
    for k, ch in enumerate(word):
        for off, ang in ((0.12, 90), (-0.12, -90)):
            g.text(ch, (x + off, y + h / 2 - 0.5 - k * 0.62, front + 0.6), 0.52, glow(col, 3.0), rot=(0, ang, 0))


def billboard(g, x, y, front, w, h, col, a, b):
    g.box((x, y, front + 0.16), (w + 0.3, h + 0.3, 0.2), DARK, bevel=0.06)
    g.box((x, y, front + 0.28), (w, h, 0.02), glow(col, 0.55), bevel=0)
    g.text(a, (x, y + h * 0.16, front + 0.33), h * 0.36, WHITE)
    g.text(b, (x, y - h * 0.24, front + 0.33), h * 0.18, DARK)


def tower(x, z, w, d, h, facing, street=True, style=None):
    """A pre-war New York block: stone base, brick shaft, cornices, setbacks, roof furniture."""
    g = city.at(x, 0, z, 0 if facing > 0 else 180)
    brick = mat(random.choice(BRICK), 0.86)
    stone = mat(random.choice(STONE), 0.75)
    base = 4.2
    front = d / 2
    g.box((0, base / 2, 0), (w, base, d), stone, bevel=0.08)
    if street:
        shopfront(g, w, front)
    cornice(g, base + 0.15, w, d, stone)
    shaft = min(h, random.uniform(17, 25))
    g.box((0, (base + shaft) / 2, 0), (w - 0.1, shaft - base, d - 0.1), brick, bevel=0.05)
    cols = max(2, int(w / 1.75))
    step = 2.35
    n = int((shaft - base - 1.2) // step)
    windows(g, base + 1.55, n, w - 0.5, d - 0.1, step, cols, stone)
    for sx in (-1, 1):  # corner pilasters
        g.box((sx * (w / 2 - 0.17), (base + shaft) / 2, front), (0.34, shaft - base, 0.2), stone, bevel=0)
    cornice(g, shaft, w, d, stone)
    if street and random.random() < 0.65:
        fire_escape(g, random.choice([-1, 1]) * (w / 2 - 1.8), base + 1.55, n, step, front - 0.05)
    if street and random.random() < 0.55:
        blade(g, -w / 2 + 0.25, base + 3.6, front, random.choice(["HOTEL", "KARAOKE", "SUSHI", "CINEMA", "JAZZ"]), random.choice(NEON))
    top_y, tw, td = shaft, w, d
    while top_y < h - 4:  # wedding-cake setbacks
        tw, td = tw * 0.76, td * 0.8
        seg = min(h - top_y, random.uniform(7, 11))
        g.box((0, top_y + seg / 2, 0), (tw, seg, td), brick, bevel=0.06)
        windows(g, top_y + 1.4, int((seg - 1) // step), tw - 0.3, td, step, max(2, int(tw / 1.75)), stone, sills=False)
        top_y += seg
        cornice(g, top_y, tw, td, stone)
    g.box((0, top_y + 0.45, td / 2 - 0.1), (tw, 0.5, 0.18), stone, bevel=0)
    pick = random.random()
    if pick < 0.55:
        water_tower(g, -tw * 0.18, top_y + 0.1, -td * 0.12)
    elif pick < 0.8:
        g.cyl((0, top_y + 1.2, 0), tw * 0.22, 2.2, stone, seg=8)
        g.cyl((0, top_y + 3.4, 0), tw * 0.24, 2.4, mat("#3f8a80", 0.4, 0.5), r2=0.05, seg=8)
        g.cyl((0, top_y + 5.4, 0), 0.04, 2.2, METAL, seg=5)
        g.ball((0, top_y + 6.55, 0), 0.12, glow("#ff4455", 5), seg=6, rings=4)
    else:
        g.box((tw * 0.15, top_y + 0.7, 0), (tw * 0.4, 1.4, td * 0.45), METAL, bevel=0.1)
        g.cyl((-tw * 0.25, top_y + 1.8, 0), 0.04, 3.4, METAL, seg=5)
    return g


# street-wall between and beside the story buildings
for x, w, h in [(-27, 10, 30), (-5.2, 7.4, 34), (17.8, 10.4, 42), (29.5, 9, 26), (-38, 9, 36), (41, 10, 33)]:
    tower(x, -11.5, w, 7.6, h, 1)
    solid(x, -11.5, w, 7.6)
for x, w, h in [(-31, 12, 28), (-19.3, 8.8, 40), (2.8, 9.4, 32), (26.5, 11, 38), (40, 10, 26)]:
    tower(x, 11.5, w, 7.6, h, -1)
    solid(x, 11.5, w, 7.6)

city.at()
billboard(city, 17.8, 14.5, -7.7, 7.0, 3.4, "#ff5fa2", "MOONLIGHT SODA", "stay up a little longer")
billboard(city, -19.3, 13.0, -7.7, 6.4, 3.2, "#4ff0ff", "NIGHT LINE", "last train never leaves")
# the two billboards above face the street from the north and south walls
city.at(-19.3, 0, 7.7, 180)
billboard(city, 0, 13.0, 0, 6.4, 3.2, "#ffae42", "REN'S MOON RAMEN", "the third bowl is free")

# mid-distance and far skyline (no shadows, simpler windows)
def skyscraper(x, z, w, d, h, facing):
    g = far.at(x, 0, z, facing)
    body = mat(random.choice(["#1c2346", "#241f48", "#182a46", "#2b2040"]), 0.8)
    y, cw, cd = 0.0, w, d
    for frac in (0.55, 0.3, 0.15):
        seg = h * frac
        g.box((0, y + seg / 2, 0), (cw, seg, cd), body, bevel=0)
        lit = [glow("#ffd59a", 1.2), glow("#9fd0ff", 1.0), glow("#ffc978", 0.8)]
        cols = max(2, int(cw / 1.1))
        for r in range(int(seg // 1.5)):
            for c in range(cols):
                if random.random() < 0.34:
                    g.pane((-cw / 2 + (c + 0.5) * cw / cols, y + 0.8 + r * 1.5, cd / 2 + 0.03), 0.55, 0.8, random.choice(lit))
        y += seg
        g.box((0, y, 0), (cw + 0.2, 0.25, cd + 0.2), mat("#3a4272", 0.7), bevel=0)
        cw, cd = cw * 0.72, cd * 0.72
    if random.random() < 0.4:
        g.cyl((0, y + 2.5, 0), 0.07, 5, METAL, seg=5)
        g.ball((0, y + 5.1, 0), 0.18, glow("#ff4455", 5), seg=6, rings=4)


for side in (-1, 1):
    for row, (near, farz, lo, hi) in enumerate([(27, 31, 22, 44), (38, 46, 30, 62), (52, 64, 34, 74)]):
        x = -80.0
        while x < 90:
            w = random.uniform(5, 8.5)
            skyscraper(x + w / 2, side * random.uniform(near, farz), w, 5, random.uniform(lo, hi), 0 if side < 0 else 180)
            x += w + random.uniform(0.4, 2.0)
for end in (-1, 1):
    for z in (-21, -13, 13, 21):
        skyscraper(end * random.uniform(54, 60), z, 7, 6, random.uniform(26, 50), -end * 90)
    for z in (-30, -10, 10, 30):
        skyscraper(end * random.uniform(84, 98), z, 8, 7, random.uniform(30, 60), -end * 90)

# landmark spire closing the eastern vista
g = far.at(88, 0, 0, -90)
body = mat("#2a3060", 0.7, 0.2)
y = 0
for w, seg in [(13, 24), (10, 16), (7.5, 12), (5, 9), (3, 6)]:
    g.box((0, y + seg / 2, 0), (w, seg, w * 0.8), body, bevel=0)
    for r in range(int(seg // 1.6)):
        for c in range(int(w / 1.0)):
            if random.random() < 0.5:
                g.pane((-w / 2 + 0.55 + c * 1.0, y + 1 + r * 1.6, w * 0.4 + 0.05), 0.4, 1.0, glow("#ffe2ac", 1.2))
    y += seg
    g.box((0, y, 0), (w + 0.4, 0.4, w * 0.8 + 0.4), glow("#8fc6ff", 1.4), bevel=0)
g.cyl((0, y + 5, 0), 0.8, 10, body, r2=0.08, seg=8)
g.ball((0, y + 10.3, 0), 0.4, glow("#ff6a8a", 6), seg=8, rings=5)

# upper storeys of the four story buildings
city.at()
for bi, b in enumerate(BUILDINGS):
    cz = b["side"] * 12.3
    g = city.at(b["x"], 0, cz, 0 if b["side"] < 0 else 180)
    body, trim = mat(b["body"], 0.85), mat(b["trim"], 0.65)
    h = [27, 33, 24, 30][bi]
    g.box((0, (10.2 + h) / 2, 0), (9.4, h - 10.2, 6.4), body, bevel=0.08)
    windows(g, 11.6, int((h - 11) // 2.35), 8.8, 6.4, 2.35, 5, trim)
    cornice(g, h, 9.4, 6.4, trim)
    g.box((0, h + 3, -0.4), (6.4, 5.6, 4.4), body, bevel=0.1)
    windows(g, h + 1.4, 2, 6.0, 4.4, 2.35, 4, trim, sills=False)
    g.at(b["x"], 0, cz - b["side"] * 0.4, 0 if b["side"] < 0 else 180)
    cornice(g, h + 5.8, 6.4, 4.4, trim)
    water_tower(g, -1.4, h + 5.9, 0)
    g.cyl((2, h + 8, 0), 0.05, 4.4, METAL, seg=5)
    g.ball((2, h + 10.3, 0), 0.14, glow("#ff4455", 5), seg=6, rings=4)

# elevated railway behind the north block
city.at()
city.box((0, 6.2, -21), (120, 0.45, 3.2), mat("#2b3048", 0.7), bevel=0.08)
for x in range(-56, 57, 8):
    city.box((x, 3.0, -21), (0.7, 6.0, 0.9), mat("#2b3048", 0.7), bevel=0.1)
for z in (-21.8, -20.2):
    city.box((0, 6.5, z), (120, 0.1, 0.12), METAL, bevel=0)


def lamp(x, z, inward):
    g = city.at(x, 0, z)
    g.cyl((0, 2.1, 0), 0.09, 4.2, DARK, r2=0.06, seg=8)
    g.cyl((0, 0.25, 0), 0.2, 0.3, DARK)
    g.box((0, 4.2, inward * 0.45), (0.1, 0.1, 1.0), DARK)
    g.box((0, 4.12, inward * 0.95), (0.42, 0.12, 0.42), DARK, bevel=0.05)
    g.box((0, 4.04, inward * 0.95), (0.3, 0.05, 0.3), glow("#ffd9a0", 6), bevel=0)
    lamps.append([x, round(z + inward * 0.95, 2)])
    solid(x, z, 0.3, 0.3)


for x in (-34, -22, -10, 1, 11, 23, 34):
    lamp(x, -4.5, 1)
for x in (-28, -16, -1, 7, 19, 29):
    lamp(x, 4.5, -1)


def sakura(x, z):
    g = city.at(x, 0, z)
    bark = mat("#3d2a2c", 0.9)
    g.box((0, 0.2, 0), (1.1, 0.18, 1.1), KERB, bevel=0.06)
    g.cyl((0, 1.2, 0), 0.17, 2.2, bark, r2=0.1, seg=8)
    for ang in (35, -40):
        g.cyl((math.sin(math.radians(ang)) * -0.45, 2.45, 0), 0.08, 1.2, bark, r2=0.04, rot=(0, 0, ang), seg=6)
    cols = [glow("#ff9ec4", 0.45), glow("#ffb7d5", 0.35), glow("#e77fb4", 0.3)]
    for i in range(38):
        a, r = random.random() * math.tau, random.random() ** 0.5 * 1.35
        g.ball((math.cos(a) * r, 3.0 + random.uniform(-0.45, 0.75) * (1.4 - r * 0.6), math.sin(a) * r * 0.8),
               random.uniform(0.22, 0.45), random.choice(cols), seg=7, rings=5)
    for i in range(30):
        g.box((random.uniform(-1.8, 1.8), 0.13, random.uniform(-1.3, 1.3)), (0.08, 0.008, 0.06), cols[0],
              rot=(0, random.random() * 180, 0), bevel=0)
    solid(x, z, 0.5, 0.5)


for x, z in [(-24, -6.3), (-7.6, -6.5), (13.8, -6.3), (24, -6.3), (-18, 6.4), (2.5, 6.4), (23, 6.4)]:
    sakura(x, z)

interact = []


def vending(x, z, ry, color):
    g = city.at(x, 0, z, ry)
    g.box((0, 1.1, 0), (1.15, 2.0, 0.75), mat(color, 0.35, 0.3), bevel=0.09)
    g.box((-0.12, 1.45, 0.39), (0.78, 0.95, 0.02), glow("#dff2ff", 1.4), bevel=0)
    cans = [glow(c, 1.0) for c in ("#ff5a6e", "#5affb0", "#ffd34f", "#62a8ff")]
    for r in range(3):
        g.box((-0.12, 1.12 + r * 0.31, 0.41), (0.76, 0.025, 0.03), METAL, bevel=0)
        for c in range(5):
            g.cyl((-0.42 + c * 0.15, 1.24 + r * 0.31, 0.42), 0.05, 0.2, cans[(r + c) % 4], seg=8)
    g.box((0.42, 1.3, 0.4), (0.18, 0.5, 0.03), DARK)
    g.box((-0.12, 0.45, 0.39), (0.75, 0.22, 0.03), DARK)
    g.text("DRINKS", (0, 2.22, 0.2), 0.2, CYAN)
    solid(x, z, 1.2, 0.8)


vending(-9.2, -7.0, 0, "#b4364f")
vending(12.0, -7.0, 0, "#2d5fa8")
vending(-15.5, 7.0, 180, "#2f8a76")
interact += [{"type": "vending", "x": -9.2, "z": -6.2}, {"type": "vending", "x": 12, "z": -6.2},
             {"type": "vending", "x": -15.5, "z": 6.2}]


def bench(x, z, ry):
    g = city.at(x, 0, z, ry)
    for k in range(3):
        g.box((0, 0.56, -0.18 + k * 0.19), (1.9, 0.06, 0.16), WOOD)
    for k in range(2):
        g.box((0, 0.85 + k * 0.2, -0.33), (1.9, 0.15, 0.05), WOOD)
    for sx in (-0.82, 0.82):
        g.box((sx, 0.33, 0), (0.08, 0.45, 0.55), DARK)
        g.box((sx, 0.8, -0.34), (0.08, 0.6, 0.06), DARK)
    solid(x, z, 1.9 if ry % 180 == 0 else 0.7, 0.7 if ry % 180 == 0 else 1.9)


bench(-20.5, -6.5, 0)
bench(10, 6.6, 180)
interact += [{"type": "bench", "x": -20.5, "z": -5.7}, {"type": "bench", "x": 10, "z": 5.8}]

# pedestrian signals with push buttons
signals = []
for s, x in ((-1, -5.9), (1, -2.1)):
    g = city.at(x, 0, s * 4.45)
    g.cyl((0, 1.5, 0), 0.08, 3.0, DARK, seg=8)
    g.box((0, 3.05, 0), (0.42, 0.75, 0.3), DARK, bevel=0.07)
    g.box((0, 1.15, -s * 0.12), (0.22, 0.3, 0.14), mat("#d7a43c", 0.4, 0.4))
    g.ball((0, 1.15, -s * 0.21), 0.055, glow("#ff5a3c", 3), seg=8, rings=5)
    signals.append([x, 3.05, s * 4.28])
    interact.append({"type": "signal", "x": x, "z": s * 4.9})
    solid(x, s * 4.45, 0.2, 0.2)

# taxi stand
g = city.at(-30, 0, 4.6)
g.cyl((0, 1.3, 0), 0.06, 2.6, METAL, seg=8)
g.box((0, 2.75, 0), (1.2, 0.5, 0.12), DARK, bevel=0.08)
g.text("TAXI", (0, 2.75, 0.07), 0.36, AMBER)
g.text("TAXI", (0, 2.75, -0.07), 0.36, AMBER, rot=(0, 180, 0))
interact.append({"type": "taxi", "x": -30, "z": 5.3})

# clutter
for x, z in [(-21.5, 6.9), (10.5, -7.0), (21.8, -7.0), (-33, -6.8), (33, 6.6)]:
    g = city.at(x, 0, z)
    for i, (dx, dy) in enumerate([(0, 0.37), (0.55, 0.37), (0.25, 0.9)]):
        g.box((dx, dy, 0), (0.5, 0.5, 0.5), mat("#8b6242", 0.8), rot=(0, i * 13, 0), bevel=0.04)
        g.box((dx, dy, 0.255), (0.4, 0.07, 0.02), DARK, rot=(0, i * 13, 0), bevel=0)
    solid(x + 0.25, z, 1.1, 0.6)
for x, z in [(-12, 6.9), (0, -6.9), (31, -6.8)]:
    g = city.at(x, 0, z)
    g.cyl((0, 0.55, 0), 0.3, 0.86, mat("#31574f", 0.5, 0.4), r2=0.34, seg=14)
    g.cyl((0, 1.02, 0), 0.37, 0.09, DARK, seg=14)
    solid(x, z, 0.7, 0.7)
for x in range(-20, -10, 2):
    city.at(x, 0, -4.35).cyl((0, 0.45, 0), 0.07, 0.7, METAL, seg=8)

# strings of paper lanterns across the street, and power lines
city.at()
for x in (-18, -8.5, 3, 15):
    for i in range(17):
        t = i / 16
        z, y = -7.4 + 14.8 * t, 6.4 - math.sin(t * math.pi) * 1.0
        if i < 16:
            t2 = (i + 1) / 16
            z2, y2 = -7.4 + 14.8 * t2, 6.4 - math.sin(t2 * math.pi) * 1.0
            city.box((x, (y + y2) / 2, (z + z2) / 2), (0.025, 0.025, math.hypot(z2 - z, y2 - y) + 0.02), DARK,
                     rot=(-math.degrees(math.atan2(y2 - y, z2 - z)), 0, 0), bevel=0)
        if i % 2 == 1:
            city.ball((x, y - 0.32, z), (0.2, 0.26, 0.2), glow("#ff6a4a" if i % 4 == 1 else "#ffd27a", 2.6), seg=10, rings=6)
            city.cyl((x, y - 0.05, z), 0.09, 0.07, DARK, seg=8)
for x in (-25, 0, 26):
    for z in (-7.3, 7.3):
        city.cyl((x, 4, z), 0.11, 8, mat("#2c2633", 0.9), seg=8)
        city.box((x, 7.7, z), (0.12, 0.12, 1.3), DARK)
for z in (-7.6, -7.0, 7.0, 7.6):
    city.box((0, 7.75, z), (92, 0.015, 0.015), DARK, bevel=0)

# subway entrance (west end) and the Great Gate (east end)
g = city.at(-41, 0, 0)
for z in (-4.5, 4.5):
    g.box((0, 2.5, z), (1.0, 5.0, 0.8), mat("#4d5575", 0.6), bevel=0.15)
g.box((0, 5.2, 0), (1.2, 0.8, 10.5), mat("#4d5575", 0.6), bevel=0.2)
g.text("LANTERN DISTRICT", (0.64, 5.2, 0), 0.62, CYAN, rot=(0, 90, 0))
solid(-41, 0, 1.4, 10)

g = city.at(37, 0, 0)
stone = mat("#39324f", 0.8)
for z in (-4.8, 4.8):
    g.box((0, 3.4, z), (1.3, 6.8, 1.3), stone, bevel=0.25)
    g.box((0, 0.5, z), (1.8, 1.0, 1.8), DARK, bevel=0.2)
    for y in (2.0, 3.2, 4.4, 5.6):
        g.box((-0.67, y, z), (0.05, 0.5, 0.5), VIOLET, rot=(45, 0, 0), bevel=0)
g.box((0, 7.1, 0), (1.5, 0.8, 12.8), stone, bevel=0.3)
g.box((0, 8.3, 0), (1.1, 0.55, 14.2), stone, bevel=0.2)
g.torus((0, 3.7, 0), 3.1, 0.12, VIOLET, rot=(0, 90, 0))
solid(37, -4.8, 1.8, 1.8)
solid(37, 4.8, 1.8, 1.8)

# hydrants, newsstand, mailbox and mast-arm traffic lights
for x, z in [(-26.5, -4.7), (6.5, 4.7), (20, -4.7)]:
    g = city.at(x, 0, z)
    red = mat("#c23a3a", 0.4, 0.3)
    g.cyl((0, 0.45, 0), 0.17, 0.65, red, seg=10)
    g.ball((0, 0.8, 0), (0.18, 0.14, 0.18), red, seg=10, rings=6)
    g.cyl((0, 0.55, 0), 0.08, 0.5, red, rot=(0, 0, 90), seg=8)
    solid(x, z, 0.4, 0.4)
g = city.at(21.5, 0, -6.9)
g.box((0, 1.15, 0), (2.4, 2.1, 0.9), mat("#2f5a4a", 0.6), bevel=0.08)
g.box((0, 2.35, 0.3), (2.8, 0.14, 1.5), mat("#1f3d32", 0.6), bevel=0.04)
g.box((0, 1.35, 0.47), (1.9, 1.1, 0.02), glow("#ffdca0", 1.0), bevel=0)
for r in range(3):
    for c in range(6):
        g.box((-0.78 + c * 0.31, 1.0 + r * 0.36, 0.49), (0.26, 0.31, 0.02), mat(random.choice(["#e2504f", "#4f8ae2", "#f0c84f", "#e8e4ee"]), 0.7), bevel=0)
g.text("NEWS", (0, 2.15, 0.5), 0.3, glow("#ffd27a", 2.5))
solid(21.5, -6.9, 2.4, 0.9)
g = city.at(-3, 0, 6.9)
g.box((0, 0.7, 0), (0.6, 0.9, 0.55), mat("#2b4fa0", 0.4, 0.3), bevel=0.2)
g.box((0, 0.18, 0), (0.5, 0.2, 0.45), DARK, bevel=0)
solid(-3, 6.9, 0.6, 0.55)
for x, s_ in ((-7.6, -1), (-0.4, 1), (18, -1), (-26, 1)):
    g = city.at(x, 0, s_ * 4.4)
    g.cyl((0, 2.9, 0), 0.11, 5.8, DARK, seg=8)
    g.box((0, 5.6, -s_ * 1.7), (0.1, 0.1, 3.5), DARK, bevel=0)
    g.box((0, 5.25, -s_ * 3.0), (0.3, 0.8, 0.3), mat("#c99a2a", 0.5, 0.4), bevel=0.06)
    for k, col in enumerate(["#ff4a4a", "#4a3a1a", "#1a3a2a"]):
        lamp_m = glow(col, 3.0) if k == 0 else mat(col, 0.4)
        for face in (-0.16, 0.16):
            g.ball((face, 5.5 - k * 0.25, -s_ * 3.0), (0.03, 0.09, 0.09), lamp_m, seg=8, rings=5)
    g.box((0, 4.3, 0), (0.06, 0.34, 1.5), mat("#2f7a4a", 0.6), bevel=0)
    g.text("LANTERN AVE", (0.045, 4.3, 0), 0.2, WHITE, rot=(0, 90, 0), depth=0.005)
    g.text("LANTERN AVE", (-0.045, 4.3, 0), 0.2, WHITE, rot=(0, -90, 0), depth=0.005)
    solid(x, s_ * 4.4, 0.3, 0.3)

# moon and crossing road at both ends so traffic never drives into a wall
far.at().ball((64, 70, -92), 6.5, glow("#dfe8ff", 2.2), seg=24, rings=16)

city.at()
top.append(city.emit())
far.at()
top.append(far.emit())

# ================================================================ INTERIORS
interior_root = []
rooms = []


def frame_picture(g, x, y, z, w, h, col):
    g.box((x, y, z), (w + 0.12, h + 0.12, 0.06), WOOD)
    g.box((x, y, z + 0.04), (w, h, 0.01), mat(col, 0.8), bevel=0)
    g.ball((x - w * 0.15, y - h * 0.05, z + 0.05), (w * 0.2, h * 0.2, 0.005), mat("#f2d9b8", 0.8), seg=8, rings=5)


def p_bed(g, x, z, col):
    g.box((x, 0.3, z), (1.9, 0.4, 3.0), WOOD, bevel=0.08)
    g.box((x, 0.62, z), (1.8, 0.28, 2.85), mat("#e8e4ee", 0.9), bevel=0.12)
    g.box((x, 0.76, z + 0.45), (1.88, 0.2, 1.9), mat(col, 0.95), bevel=0.1)
    g.box((x, 0.87, z - 1.05), (1.2, 0.2, 0.55), mat("#f6f2ff", 0.95), bevel=0.1)
    g.box((x, 0.95, z - 1.55), (2.0, 1.3, 0.16), WOOD, bevel=0.08)


def p_table(g, x, z, w=1.8, d=1.0, h=0.82, col=None):
    g.box((x, h, z), (w, 0.09, d), col or WOOD, bevel=0.035)
    for sx in (-1, 1):
        for sz in (-1, 1):
            g.box((x + sx * (w / 2 - 0.1), h / 2, z + sz * (d / 2 - 0.1)), (0.09, h, 0.09), DARK)


def p_chair(g, x, z, col, ry=0):
    keep = g.xf.copy()
    g.xf = keep @ Matrix.Translation((x, 0, z)) @ Matrix.Rotation(math.radians(ry), 4, "Y")
    g.box((0, 0.5, 0), (0.62, 0.12, 0.6), mat(col, 0.8), bevel=0.05)
    g.box((0, 0.95, 0.27), (0.62, 0.7, 0.1), mat(col, 0.8), bevel=0.05)
    for sx in (-0.25, 0.25):
        for sz in (-0.23, 0.23):
            g.box((sx, 0.23, sz), (0.06, 0.46, 0.06), DARK)
    g.xf = keep


def p_sofa(g, x, z, col):
    m = mat(col, 0.95)
    g.box((x, 0.35, z), (2.6, 0.45, 1.0), m, bevel=0.14)
    g.box((x, 0.85, z - 0.4), (2.6, 0.75, 0.28), m, bevel=0.14)
    for sx in (-1.3, 1.3):
        g.box((x + sx, 0.62, z), (0.3, 0.55, 1.05), m, bevel=0.13)
    for sx in (-0.65, 0.65):
        g.box((x + sx, 0.66, z + 0.05), (1.15, 0.2, 0.8), m, bevel=0.09)


def p_shelf(g, x, z, cols=("#c25b6a", "#5a88c9", "#d8b25a", "#69a67c")):
    g.box((x, 1.35, z - 0.18), (2.0, 2.7, 0.08), DARK)
    for sx in (-1.0, 1.0):
        g.box((x + sx, 1.35, z), (0.1, 2.7, 0.45), WOOD)
    for r in range(4):
        y = 0.2 + r * 0.68
        g.box((x, y, z), (2.0, 0.08, 0.45), WOOD)
        px = x - 0.9
        while px < x + 0.85:
            w, h = random.uniform(0.07, 0.15), random.uniform(0.32, 0.52)
            g.box((px + w / 2, y + 0.04 + h / 2, z), (w, h, 0.3), mat(random.choice(cols), 0.8), bevel=0.012)
            px += w + 0.015


def p_plant(g, x, z, s=1.0, y=0.0):
    g.cyl((x, y + 0.22 * s, z), 0.2 * s, 0.44 * s, mat("#b0664b"), r2=0.27 * s)
    for i in range(14):
        a = i / 14 * math.tau
        r = random.uniform(0.05, 0.28) * s
        g.ball((x + math.cos(a) * r, y + (0.55 + random.random() * 0.6) * s, z + math.sin(a) * r),
               (0.12 * s, 0.22 * s, 0.07 * s), mat(random.choice(["#3f8a62", "#57a56f", "#2e6b52"])), seg=7, rings=5,
               rot=(random.uniform(-30, 30), math.degrees(a), random.uniform(-30, 30)))


def p_lamp(g, x, z, y=0.0, h=1.7):
    g.cyl((x, y + 0.04, z), 0.2, 0.08, DARK)
    g.cyl((x, y + h / 2, z), 0.03, h, METAL, seg=6)
    g.cyl((x, y + h, z), 0.34, 0.38, glow("#ffcf8a", 2.4), r2=0.2, seg=16)


def p_computer(g, x, y, z, screen="#69d8ff"):
    g.box((x, y + 0.45, z), (1.05, 0.66, 0.07), DARK)
    g.box((x, y + 0.45, z + 0.04), (0.96, 0.57, 0.01), glow(screen, 1.2), bevel=0)
    for k in range(6):
        g.box((x - 0.2 + random.uniform(-0.1, 0.1), y + 0.65 - k * 0.075, z + 0.05), (random.uniform(0.25, 0.5), 0.025, 0.004), DARK, bevel=0)
    g.cyl((x, y + 0.08, z), 0.04, 0.16, METAL)
    g.box((x, y + 0.015, z + 0.45), (0.8, 0.03, 0.28), METAL)


def p_piano(g, x, z):
    black = mat("#0d0d14", 0.15, 0.4)
    g.box((x, 0.95, z), (2.4, 0.9, 0.7), black, bevel=0.06)
    g.box((x, 0.85, z + 0.5), (2.4, 0.12, 0.4), black)
    for i in range(28):
        g.box((x - 1.1 + i * 0.081, 0.93, z + 0.52), (0.072, 0.03, 0.32), mat("#f4f1e8", 0.3), bevel=0.006)
        if i % 7 in (0, 1, 3, 4, 5):
            g.box((x - 1.06 + i * 0.081, 0.955, z + 0.45), (0.04, 0.035, 0.18), black, bevel=0.006)
    for sx in (-1.1, 1.1):
        g.box((x + sx, 0.4, z + 0.5), (0.14, 0.8, 0.14), black)


def p_washer(g, x, z):
    g.box((x, 0.65, z), (1.05, 1.3, 0.9), mat("#d9deec", 0.3, 0.3), bevel=0.08)
    g.torus((x, 0.6, z + 0.46), 0.33, 0.06, METAL, seg=24)
    g.cyl((x, 0.6, z + 0.45), 0.31, 0.03, glow("#7ac4ff", 0.8), rot=(90, 0, 0), seg=24)
    g.box((x, 1.18, z + 0.46), (0.9, 0.14, 0.02), DARK)


def p_cabinet(g, x, z, col, screen):
    g.box((x, 0.85, z), (1.0, 1.7, 0.85), mat(col, 0.5), bevel=0.08)
    g.box((x, 1.9, z - 0.15), (1.0, 0.55, 0.6), mat(col, 0.5), bevel=0.08)
    g.box((x, 1.5, z + 0.4), (0.82, 0.66, 0.05), glow(screen, 1.6), rot=(-14, 0, 0), bevel=0)
    g.box((x, 1.07, z + 0.55), (1.0, 0.09, 0.4), DARK, rot=(12, 0, 0))
    g.ball((x - 0.22, 1.2, z + 0.58), 0.06, glow("#ff4060", 2), seg=8, rings=5)
    for k in range(3):
        g.cyl((x + 0.05 + k * 0.14, 1.14, z + 0.6), 0.045, 0.04, glow("#ffd34f", 2), seg=8)
    g.box((x, 1.98, z + 0.17), (0.86, 0.26, 0.02), glow("#ff5fa2", 2), bevel=0)


def p_easel(g, x, z, col):
    for sx, rz in ((-0.42, -9), (0.42, 9)):
        g.box((x + sx, 1.0, z), (0.08, 2.0, 0.08), WOOD, rot=(0, 0, rz))
    g.box((x, 1.35, z + 0.08), (1.3, 1.05, 0.06), mat("#eee8da", 0.95), rot=(-6, 0, 0))
    for i in range(12):
        g.ball((x + random.uniform(-0.45, 0.45), 1.35 + random.uniform(-0.35, 0.35), z + 0.13),
               (random.uniform(0.08, 0.22), random.uniform(0.05, 0.14), 0.008), mat(random.choice(col), 0.7), seg=8, rings=5)


def p_telescope(g, x, z):
    for a in (0, 120, 240):
        g.box((x + math.sin(math.radians(a)) * 0.28, 0.55, z + math.cos(math.radians(a)) * 0.28), (0.06, 1.2, 0.06), WOOD,
              rot=(-math.cos(math.radians(a)) * 14, 0, math.sin(math.radians(a)) * 14))
    g.cyl((x, 1.35, z - 0.1), 0.13, 1.3, mat("#c79a4a", 0.25, 0.9), r2=0.19, rot=(-55, 0, 0))


def p_counter(g, x, z):
    g.box((x, 0.55, z), (4.2, 1.1, 0.8), mat("#5d2f34", 0.6), bevel=0.06)
    g.box((x, 1.14, z + 0.05), (4.4, 0.1, 1.0), WOOD, bevel=0.035)
    for k in range(3):
        bx = x - 1.4 + k * 1.4
        g.cyl((bx, 0.42, z + 1.0), 0.05, 0.8, METAL, seg=8)
        g.cyl((bx, 0.86, z + 1.0), 0.28, 0.13, mat("#c0404e"), seg=16)
        g.cyl((bx, 1.28, z), 0.14, 0.16, mat("#e9e4dc", 0.3), r2=0.27, seg=16)


def story_room(i, floor_col, wall_col, rug_col):
    root = G(f"room_{i}")
    root.emit()
    g = G(f"room_{i}_static", parent=root)
    wall, floor = mat(wall_col, 0.92), mat(floor_col, 0.65)
    g.box((0, -0.15, 0), (11, 0.3, 9), mat("#14111f", 0.9), bevel=0.04)
    for k in range(22):
        g.box((-5.25 + k * 0.5, 0.005, 0), (0.485, 0.02, 8.8), floor if k % 3 else mat(floor_col, 0.55), bevel=0.004)
    # back wall with a window cut out
    g.box((-3.4, 1.9, -4.35), (4.2, 3.8, 0.3), wall)
    g.box((3.4, 1.9, -4.35), (4.2, 3.8, 0.3), wall)
    g.box((0, 0.55, -4.35), (2.6, 1.1, 0.3), wall)
    g.box((0, 3.45, -4.35), (2.6, 0.7, 0.3), wall)
    g.box((0, 2.1, -4.52), (2.6, 2.0, 0.03), glow("#1d3470", 1.0), bevel=0)
    for k in range(9):
        h = random.uniform(0.3, 1.3)
        g.box((-1.15 + k * 0.29, 1.1 + h / 2, -4.49), (0.26, h, 0.02), mat("#0b1126", 1), bevel=0)
        for q in range(int(h / 0.25)):
            if random.random() < 0.4:
                g.box((-1.15 + k * 0.29, 1.2 + q * 0.25, -4.47), (0.06, 0.08, 0.005), glow("#ffd48a", 2), bevel=0)
    g.ball((0.75, 2.75, -4.48), (0.2, 0.2, 0.01), glow("#eef2ff", 2.5))
    for sx in (-1.3, 0, 1.3):
        g.box((sx, 2.1, -4.3), (0.08, 2.0, 0.1), DARK)
    for y in (1.1, 3.1):
        g.box((0, y, -4.22), (2.8, 0.12, 0.28), WOOD)
    for sx in (-1.75, 1.75):
        for k in range(4):
            g.cyl((sx + k * 0.12 - 0.18, 2.1, -4.14), 0.08, 2.35, mat(rug_col, 0.95), seg=8)
    for sx in (-5.35, 5.35):
        g.box((sx, 1.9, 0), (0.3, 3.8, 9), wall)
        g.box((sx * 0.968, 0.1, 0), (0.06, 0.2, 8.8), DARK)
    g.box((0, 0.1, -4.16), (10.4, 0.2, 0.06), DARK)
    g.box((0, 0.025, 0.4), (4.6, 0.02, 3.0), mat(rug_col, 1), bevel=0.01)
    g.box((0, 0.038, 0.4), (4.1, 0.01, 2.5), mat(floor_col, 1), bevel=0)
    g.box((0, 0.046, 0.4), (3.8, 0.01, 2.2), mat(rug_col, 1), bevel=0)
    # fairy lights
    for k in range(26):
        g.ball((-4.9 + k * 0.392, 3.55 - abs(math.sin(k * 0.75)) * 0.22, -4.14), 0.035,
               glow(["#ffcf8a", "#ff9ec4", "#8fe8ff"][k % 3], 4), seg=6, rings=4)
    interior_root.append(root.obj)
    return root, g


def clue(i, k, root, pos, build):
    g = G(f"clue_{i}_{k}", pivot=pos, parent=root)
    g.at(*pos)
    build(g)
    g.emit()


def c_paper(col="#f3ead2"):
    def f(g):
        g.box((0, 0.02, 0), (0.42, 0.025, 0.55), mat(col, 0.9, 0, 0.25), rot=(0, 18, 0), bevel=0.006)
        for n in range(4):
            g.box((0, 0.038, -0.16 + n * 0.1), (0.28, 0.004, 0.02), DARK, rot=(0, 18, 0), bevel=0)
    return f


def c_photo(g):
    g.box((0, 0.22, 0), (0.42, 0.44, 0.05), mat("#d9a860", 0.3, 0.8), rot=(-8, 0, 0))
    g.box((0, 0.22, 0.032), (0.32, 0.34, 0.01), mat("#7a93c2", 0.8, 0, 0.2), rot=(-8, 0, 0), bevel=0)
    g.ball((0, 0.2, 0.045), (0.07, 0.09, 0.008), mat("#f2d9b8"), rot=(-8, 0, 0))


def c_mug(col):
    def f(g):
        g.cyl((0, 0.13, 0), 0.11, 0.26, mat(col, 0.3))
        g.torus((0.13, 0.13, 0), 0.07, 0.022, mat(col, 0.3), seg=16, side=6)
        g.cyl((0, 0.262, 0), 0.095, 0.006, mat("#4a2a1c", 0.2))
    return f


def c_device(col):
    def f(g):
        g.box((0, 0.04, 0), (0.3, 0.07, 0.56), mat("#222635", 0.3, 0.6), rot=(0, -22, 0), bevel=0.03)
        g.box((0, 0.08, 0), (0.24, 0.006, 0.46), glow(col, 1.6), rot=(0, -22, 0), bevel=0)
    return f


def c_box(col):
    def f(g):
        g.box((0, 0.16, 0), (0.5, 0.32, 0.38), mat(col, 0.6), rot=(0, 14, 0), bevel=0.05)
        g.box((0, 0.16, 0), (0.09, 0.34, 0.4), mat("#f0d27a", 0.3, 0.7), rot=(0, 14, 0))
        g.torus((0, 0.38, 0), 0.08, 0.02, mat("#f0d27a", 0.3, 0.7), seg=14, side=6)
    return f


def c_rocket(g):
    g.cyl((0, 0.42, 0), 0.14, 0.6, mat("#e8ecf8", 0.3))
    g.cyl((0, 0.86, 0), 0.14, 0.28, mat("#e2504f"), r2=0.0)
    for a in (0, 120, 240):
        g.box((math.sin(math.radians(a)) * 0.17, 0.18, math.cos(math.radians(a)) * 0.17), (0.04, 0.3, 0.16), mat("#e2504f"), rot=(0, a, 0))
    g.ball((0, 0.52, 0.135), (0.06, 0.06, 0.03), glow("#69d8ff", 1.5))


# ---------------------------------------------------------------- characters
def human(name, skin, hair, coat, legs, accent, style=0, parent=None, pos=(0, 0, 0), seated=False):
    """Stylised anime figure with separate limbs, ~1.7 units tall, facing +z."""
    base = Vector(pos)
    root = G(name, pivot=base, parent=parent)
    root.emit()
    S, H, C, L, A = mat(skin, 0.8), mat(hair, 0.55), mat(coat, 0.75), mat(legs, 0.85), mat(accent, 0.6, 0, 0.35)
    drop = -0.28 if seated else 0

    def part(suffix, pivot, par=root):
        g = G(f"{name}_{suffix}", pivot=base + Vector(pivot) + Vector((0, drop, 0)), parent=par)
        g.at(*g.pivot)
        return g

    for s, tag in ((-1, "legL"), (1, "legR")):
        g = part(tag, (s * 0.13, 0.82, 0))
        g.cyl((0, -0.34, 0), 0.085, 0.68, L, r2=0.11, seg=10)
        g.box((0, -0.74, 0.06), (0.18, 0.16, 0.34), mat("#14141f", 0.5), bevel=0.07)
        g.box((0, -0.815, 0.06), (0.2, 0.035, 0.36), mat("#d8d8e4", 0.6), bevel=0.01)
        o = g.emit()
        if seated:
            o.rotation_euler.x = math.radians(-90)
    t = part("torso", (0, 0.82, 0))
    t.box((0, 0.3, 0), (0.46, 0.6, 0.27), C, bevel=0.11)
    t.cyl((0, 0.02, 0), 0.27, 0.34, C, r2=0.22, seg=12)
    t.box((0, 0.36, 0.14), (0.05, 0.42, 0.02), A, bevel=0.006)
    t.box((0, 0.12, 0), (0.5, 0.07, 0.31), mat("#1a1724", 0.6), bevel=0.02)
    t.torus((0, 0.6, 0), 0.13, 0.055, A, seg=20, side=8, rot=(90, 0, 0))
    if name == "player":
        t.box((-0.06, 0.32, -0.17), (0.36, 0.4, 0.14), mat("#6b4a38", 0.7), bevel=0.06)
        t.cyl((0.02, 0.32, -0.26), 0.08, 0.08, METAL, rot=(90, 0, 0))
        t.box((0.14, 0.4, -0.17), (0.1, 0.36, 0.04), A, rot=(0, 0, 34))
    t.emit()
    for s, tag in ((-1, "armL"), (1, "armR")):
        g = part(tag, (s * 0.29, 1.37, 0), t)
        g.cyl((s * 0.035, -0.26, 0), 0.065, 0.52, C, r2=0.09, seg=10, rot=(0, 0, s * 8))
        g.cyl((s * 0.072, -0.52, 0), 0.072, 0.09, A, seg=10)
        g.ball((s * 0.08, -0.62, 0), (0.062, 0.085, 0.055), S, seg=8, rings=6)
        o = g.emit()
        if seated:
            o.rotation_euler.x = math.radians(-35)
    h = part("head", (0, 1.45, 0), t)
    h.cyl((0, 0.03, 0), 0.07, 0.12, S, seg=10)
    h.ball((0, 0.27, 0), (0.235, 0.25, 0.22), S, seg=20, rings=14)
    h.ball((0, 0.17, 0.05), (0.16, 0.12, 0.16), S, seg=14, rings=8)
    for s in (-1, 1):  # large anime eyes
        h.ball((s * 0.088, 0.25, 0.205), (0.048, 0.062, 0.022), mat("#f8f6ff", 0.4, 0, 0.25), seg=10, rings=8)
        h.ball((s * 0.085, 0.243, 0.222), (0.032, 0.048, 0.014), mat(accent, 0.2, 0, 0.8), seg=10, rings=8)
        h.ball((s * 0.083, 0.238, 0.233), (0.015, 0.026, 0.006), DARK, seg=8, rings=6)
        h.ball((s * 0.075, 0.262, 0.238), 0.01, glow("#ffffff", 2), seg=6, rings=4)
        h.box((s * 0.09, 0.325, 0.21), (0.1, 0.016, 0.02), H, rot=(0, 0, -s * 7), bevel=0.004)
        h.ball((s * 0.225, 0.24, 0), (0.035, 0.055, 0.03), S, seg=8, rings=6)
    h.box((0, 0.13, 0.208), (0.055, 0.012, 0.01), mat("#a0525a"), bevel=0.003)
    # hair: cap, back and pointed locks
    h.ball((0, 0.36, -0.035), (0.265, 0.2, 0.25), H, seg=18, rings=10)
    h.ball((0, 0.27, -0.09), (0.255, 0.23, 0.19), H, seg=16, rings=10)
    for k in range(7):
        x = -0.18 + k * 0.06
        h.cyl((x, 0.375 - abs(x) * 0.12, 0.17), 0.05, 0.2, H, r2=0.0, seg=6, rot=(155, 0, x * 190 + random.uniform(-8, 8)))
    for s in (-1, 1):
        h.cyl((s * 0.21, 0.24, 0.06), 0.065, 0.36 if style == 1 else 0.24, H, r2=0.0, seg=7, rot=(172, 0, s * 8))
    if style == 0:
        for k in range(8):
            a = math.radians(100 + k * 23)
            h.cyl((math.cos(a) * 0.2, 0.4, -abs(math.sin(a)) * 0.13 - 0.03), 0.085, 0.24, H, r2=0.0, seg=6,
                  rot=(-50, 0, -math.cos(a) * 80))
    elif style == 1:
        for k in range(7):
            x = -0.18 + k * 0.06
            h.cyl((x, 0.04, -0.16), 0.08, 0.52, H, r2=0.015, seg=7, rot=(8, 0, x * -30))
    elif style == 2:
        h.ball((0, 0.55, -0.1), (0.13, 0.12, 0.13), H)
        h.torus((0, 0.49, -0.08), 0.085, 0.022, A, seg=16, side=6, rot=(75, 0, 0))
    else:
        for k in range(16):
            a = k / 16 * math.tau
            h.ball((math.cos(a) * 0.19, 0.4 + random.uniform(-0.04, 0.07), math.sin(a) * 0.16 - 0.05), 0.095, H, seg=8, rings=6)
    h.emit()
    return root.obj


def room(i, floor, wall, rug, props, clue_specs, npc_args, npc_pos, solids, seated=False):
    root, g = story_room(i, floor, wall, rug)
    props(g)
    g.emit()
    for k, (pos, build) in enumerate(clue_specs):
        clue(i, k, root, pos, build)
    human(f"npc_{i}", *npc_args, parent=root, pos=npc_pos, seated=seated)
    rooms.append({"clues": [list(c[0]) for c in clue_specs], "npc": list(npc_pos), "solids": solids})


def box2d(x, z, w, d):
    return [x - w / 2, z - d / 2, x + w / 2, z + d / 2]


# --- building 0: noodle house
def r0(g):
    p_counter(g, -1.6, -2.2)
    for x in (-4.3, 3.9):
        p_shelf(g, x, -3.95, ("#c9c2b0", "#8a5a46", "#b84a52"))
    p_table(g, 3.0, 0.3, 1.5, 1.5)
    p_chair(g, 3.0, 1.45, "#7a3b44")
    p_plant(g, 4.6, 3.4, 1.3)
    for x in (-3, -1.5, 0):
        g.cyl((x, 3.1, -2.2), 0.015, 0.7, DARK, seg=6)
        g.ball((x, 2.7, -2.2), (0.26, 0.32, 0.26), glow("#ff6a4a", 2.4))
    frame_picture(g, 2.3, 2.4, -4.15, 0.9, 0.7, "#6a88b5")


room(0, "#6e4638", "#5a2f3d", "#b8454f", r0,
     [((-2.9, 1.2, -1.95), c_paper()), ((3.0, 0.87, 0.3), c_mug("#e2504f")), ((4.4, 0.02, -1.2), c_box("#8b4a52"))],
     ("#e8b79a", "#3a3238", "#e9e4dc", "#2c2c3c", "#d8495a", 2), (-1.2, 0, -3.1),
     [box2d(-1.6, -2.2, 4.4, 1.4), box2d(3, 0.3, 1.6, 1.6), box2d(-4.3, -3.9, 2.1, 0.6), box2d(3.9, -3.9, 2.1, 0.6)])


def r1(g):
    p_bed(g, -3.7, -2.4, "#5a7fb8")
    p_sofa(g, 2.6, -3.3, "#4f6f8f")
    p_table(g, 2.6, -1.6, 1.3, 0.8, 0.5)
    p_lamp(g, 4.7, -3.6)
    p_plant(g, -4.7, 3.3, 1.0)
    g.box((4.95, 1.1, 0.6), (0.4, 2.2, 1.4), mat("#c9d2e8", 0.6), bevel=0.08)
    g.box((4.72, 1.6, 0.6), (0.03, 0.7, 0.45), mat("#cfe8ff", 0.8, 0, 0.3))
    frame_picture(g, -3.0, 2.6, -4.15, 0.7, 0.9, "#c77f95")
    for k in range(5):
        g.box((-2.0, 0.05 + k * 0.09, 2.4), (0.55, 0.08, 0.4), mat(["#d56a75", "#6a95d5", "#e2bd6a"][k % 3]), rot=(0, k * 11, 0))


room(1, "#4d5470", "#37507a", "#7fa8d8", r1,
     [((2.3, 0.56, -1.6), c_mug("#7fb4e8")), ((-2.2, 0.03, -1.0), c_device("#69d8ff")), ((4.2, 0.02, 2.0), c_paper("#ffd9e2"))],
     ("#d99a7c", "#2a2030", "#8fd8d0", "#3b5670", "#4fb8c8", 1), (2.6, 0, -3.1),
     [box2d(-3.7, -2.4, 2.1, 3.2), box2d(2.6, -3.3, 3.0, 1.2), box2d(2.6, -1.6, 1.3, 0.8), box2d(4.95, 0.6, 0.6, 1.5)], seated=True)


def r2(g):
    p_piano(g, -2.6, -3.5)
    p_chair(g, -2.6, -2.3, "#40304f")
    p_shelf(g, 3.8, -3.95)
    p_sofa(g, 3.0, 0.0, "#6a4a80")
    p_lamp(g, -4.7, -3.5)
    p_plant(g, 4.6, 3.3, 1.5)
    for k in range(9):
        g.box((random.uniform(-3, 1), 0.06, random.uniform(-0.5, 2.8)), (0.35, 0.006, 0.48), mat("#efe8d8"), rot=(0, random.uniform(0, 180), 0), bevel=0)
    frame_picture(g, 1.9, 2.5, -4.15, 0.8, 1.0, "#544878")


room(2, "#5a3f44", "#453261", "#8a5fb0", r2,
     [((-3.4, 1.42, -3.45), c_photo), ((-0.6, 0.06, 0.9), c_paper()), ((4.6, 0.02, 1.4), c_box("#4a3a70"))],
     ("#f0c4a8", "#cfc8d8", "#2e2842", "#22202e", "#a878e8", 0), (-2.6, 0, -2.35),
     [box2d(-2.6, -3.5, 2.6, 1.2), box2d(3.8, -3.9, 2.1, 0.6), box2d(3, 0, 3.0, 1.2)], seated=True)


# --- building 1: apartments
def r3(g):
    for k in range(3):
        p_washer(g, -4.3 + k * 1.15, -3.6)
        p_washer(g, 2.3 + k * 1.15, -3.6)
    p_table(g, 2.4, 0.2, 2.2, 1.0, 0.85, mat("#c8cfe0", 0.4))
    for k in range(3):
        g.box((2.9, 0.95 + k * 0.1, 0.2), (0.6, 0.1, 0.45), mat(["#e8e4ee", "#8fb8e8", "#e89aa8"][k]), bevel=0.045)
    bx = -4.6
    g.box((bx, 0.45, 0.8), (0.8, 0.1, 2.4), WOOD)
    g.box((bx, 0.2, 0.8), (0.6, 0.4, 0.1), DARK)
    p_plant(g, 4.6, 3.3, 1.1)
    g.text("WASH  &  WAIT", (0, 3.5, -4.15), 0.3, CYAN)


room(3, "#7d8496", "#2f4a68", "#4f86c4", r3,
     [((2.0, 0.9, 0.3), c_paper()), ((-4.6, 0.52, 0.2), c_box("#3f7ea8")), ((0.6, 0.02, -1.8), c_device("#ffd34f"))],
     ("#c98d6a", "#8a8490", "#6a8a9a", "#39404f", "#ffd27a", 3), (-1.8, 0, -1.4),
     [box2d(-3.15, -3.6, 3.5, 1.0), box2d(3.45, -3.6, 3.5, 1.0), box2d(2.4, 0.2, 2.2, 1.0), box2d(-4.6, 0.8, 0.8, 2.4)])


def r4(g):
    p_bed(g, 3.7, -2.4, "#d85a50")
    p_table(g, -3.4, -3.6, 2.0, 0.9)
    p_lamp(g, -4.1, -3.6, 0.86, 0.6)
    p_chair(g, -3.3, -2.6, "#3a5a8a")
    for k in range(5):
        g.ball((-4.6 + k * 0.55, 2.3 + math.sin(k) * 0.35, -4.14), (0.12, 0.12, 0.02), glow(["#ffd34f", "#8fc6ff"][k % 2], 1.2))
    for k in range(6):
        g.box((random.uniform(-2, 2), 0.16, random.uniform(1.0, 2.6)), (0.24, 0.24, 0.24), mat(["#e2504f", "#4f8ae2", "#f0c84f"][k % 3]), rot=(0, random.uniform(0, 90), 0))
    g.ball((1.8, 0.28, -2.9), 0.28, mat("#f0a84f"))


room(4, "#765038", "#24466a", "#e8b050", r4,
     [((-2.9, 0.87, -3.55), c_rocket), ((0.4, 0.06, 2.0), c_paper("#cfe8ff")), ((-4.4, 0.02, 0.4), c_device("#6dffb8"))],
     ("#e8b79a", "#5a3a28", "#f0c84f", "#3a5a8a", "#e2504f", 3), (0.8, 0, 0.2),
     [box2d(3.7, -2.4, 2.1, 3.2), box2d(-3.4, -3.6, 2.1, 1.0)])


def r5(g):
    for x in (-4.5, -3.3, 3.3, 4.5):
        p_plant(g, x, -3.6, 1.5)
    for k in range(4):
        p_plant(g, -4.7, -2.0 + k * 1.1, 1.0)
        p_plant(g, -2.2 + k * 0.5, -4.1, 0.55, 1.16)
    p_table(g, 2.3, -0.4, 1.3, 1.3, 0.55)
    p_chair(g, 2.3, -1.6, "#8a6a4a", 180)
    p_chair(g, 3.6, -0.4, "#8a6a4a", 90)
    g.cyl((2.3, 0.75, -0.4), 0.17, 0.26, mat("#c8d8c8", 0.3), r2=0.12)
    p_lamp(g, 4.7, 2.4)


room(5, "#7a5c40", "#2e5048", "#c87f6a", r5,
     [((2.0, 0.6, -0.1), c_photo), ((-3.9, 0.02, 1.2), c_mug("#57a56f")), ((3.9, 0.02, 2.6), c_paper())],
     ("#e2ad90", "#e8e6ee", "#8a5a7a", "#4a3a4a", "#ffb7d5", 2), (1.0, 0, -1.6),
     [box2d(-3.9, -3.6, 1.9, 0.9), box2d(3.9, -3.6, 1.9, 0.9), box2d(-4.7, -0.35, 0.7, 4.0), box2d(2.3, -0.4, 1.3, 1.3)])


# --- building 2: arcade
def r6(g):
    cols = [("#3a2a7a", "#4ff0ff"), ("#7a2a5a", "#ffd34f"), ("#1f5a6a", "#ff5fa2")]
    for k in range(3):
        p_cabinet(g, -4.2 + k * 1.25, -3.6, *cols[k])
        p_cabinet(g, 1.9 + k * 1.25, -3.6, *cols[2 - k])
    g.box((-4.7, 0.5, 1.0), (0.8, 1.0, 2.0), mat("#2a2440", 0.5), bevel=0.08)
    g.box((-4.7, 1.05, 1.0), (0.9, 0.1, 2.1), glow("#9a6bff", 1.4))
    g.text("HIGH SCORE CLUB", (0, 3.5, -4.15), 0.3, PINK)
    for x in (-2.4, 2.4):
        g.cyl((x, 0.4, -2.4), 0.26, 0.8, mat("#40305f"), r2=0.3)


room(6, "#2a2545", "#2b1c4d", "#e05598", r6,
     [((-2.95, 1.15, -3.0), c_device("#ff5fa2")), ((-4.7, 1.12, 0.8), c_paper()), ((3.6, 0.02, 1.6), c_box("#6a3a9a"))],
     ("#d99a7c", "#e05598", "#2a2a40", "#33334a", "#4ff0ff", 0), (0.9, 0, -2.2),
     [box2d(-2.95, -3.6, 3.7, 1.0), box2d(3.15, -3.6, 3.7, 1.0), box2d(-4.7, 1.0, 0.9, 2.1)])


def r7(g):
    p_table(g, -0.2 - 2.9, -3.5, 3.0, 1.0)
    p_computer(g, -3.7, 0.86, -3.65, "#6dffb8")
    p_computer(g, -2.5, 0.86, -3.65)
    p_chair(g, -3.1, -2.4, "#2a2a3f")
    p_bed(g, 3.8, -2.4, "#3a3a5a")
    for k in range(9):
        g.cyl((random.uniform(-4.5, -1.6), 0.95, -3.2), 0.06, 0.18, mat("#c8403a", 0.3, 0.6), seg=10)
    g.box((-4.9, 0.9, 0.2), (0.5, 1.8, 1.0), DARK, bevel=0.06)
    for k in range(10):
        g.box((-4.62, 0.25 + k * 0.16, 0.2), (0.02, 0.05, 0.6), glow(["#6dffb8", "#4ff0ff"][k % 2], 2), bevel=0)
    p_plant(g, 1.9, -3.8, 0.8)
    frame_picture(g, 3.0, 2.5, -4.15, 1.2, 0.8, "#2f6a7a")


room(7, "#34384f", "#222c48", "#4ab89a", r7,
     [((-1.95, 0.87, -3.2), c_mug("#4ab89a")), ((0.9, 0.03, 0.8), c_paper("#dfffe8")), ((2.4, 0.02, -0.8), c_device("#8fc6ff"))],
     ("#c98d6a", "#1c1c28", "#44546a", "#22242f", "#6dffb8", 3), (-3.1, 0, -2.4),
     [box2d(-3.1, -3.5, 3.1, 1.1), box2d(3.8, -2.4, 2.1, 3.2), box2d(-4.9, 0.2, 0.6, 1.1)], seated=True)


def r8(g):
    paint = ["#e2504f", "#4f8ae2", "#f0c84f", "#57a56f", "#a878e8"]
    p_easel(g, -2.8, -2.8, paint)
    p_easel(g, 3.0, -3.0, paint)
    for k in range(5):
        g.box((-4.9, 0.6, -3.0 + k * 0.45), (0.06, 1.1, 0.9), mat(paint[k]), rot=(0, 0, -12 - k))
    p_table(g, 3.6, 0.4, 1.4, 0.8)
    for k in range(10):
        g.cyl((3.1 + random.random(), 0.96, 0.15 + random.random() * 0.5), 0.05, random.uniform(0.1, 0.24), mat(random.choice(paint), 0.3), seg=8)
    for k in range(26):
        g.ball((random.uniform(-3.8, 0), 0.05, random.uniform(-2.4, 0.4)), (random.uniform(0.03, 0.14), 0.004, random.uniform(0.03, 0.14)), mat(random.choice(paint)), seg=8, rings=4)
    p_lamp(g, 0.0 + 4.6, -3.7)


room(8, "#8a7260", "#5c3550", "#6a95d5", r8,
     [((3.5, 0.87, 0.6), c_paper()), ((-4.3, 0.02, 1.6), c_box("#a0522d")), ((0.9, 0.02, -2.9), c_photo)],
     ("#f0c4a8", "#8a3a3a", "#e8d8c0", "#4a5a7a", "#f0c84f", 1), (-1.6, 0, -2.2),
     [box2d(-2.8, -2.8, 1.4, 0.5), box2d(3, -3, 1.4, 0.5), box2d(-4.9, -2.1, 0.5, 2.4), box2d(3.6, 0.4, 1.4, 0.8)])


# --- building 3: photo studio
def r9(g):
    for k in range(3):
        for sx in (-1, 1):
            z = -2.2 + k * 2.0
            g.box((sx * 5.17, 2.0, z), (0.07, 1.34, 1.64), DARK)
    for x in (-3.9, 3.9):
        g.box((x, 2.0, -4.17), (1.64, 1.34, 0.07), DARK)
    p_table(g, -3.4, -2.6, 2.2, 0.9, 0.82, mat("#2a2a38", 0.4))
    for k, c in enumerate(["#ff5560", "#c23a4a", "#8a2a3a"]):
        g.box((-4.1 + k * 0.7, 0.93, -2.6), (0.55, 0.1, 0.5), mat(c, 0.2, 0, 0.3), bevel=0.02)
    g.box((0, 2.9, -2.4), (5.0, 0.02, 0.02), METAL, bevel=0)
    for k in range(8):
        g.box((-2.2 + k * 0.62, 2.62, -2.4), (0.4, 0.52, 0.015), mat("#e8e0d0", 0.7, 0, 0.15), rot=(0, random.uniform(-15, 15), 0), bevel=0)
    for x in (-4.6, 4.6):
        p_lamp(g, x, 3.2, 0, 2.2)


room(9, "#3c3540", "#1f3b40", "#c88a48", r9,
     [((-2.6, 0.89, -2.3), c_paper()), ((3.4, 0.02, -1.6), c_box("#2a6a6a")), ((0.5, 0.02, 1.8), c_photo)],
     ("#e8b79a", "#2f2420", "#2f5a5c", "#2a2a34", "#ffd27a", 2), (2.0, 0, -2.6),
     [box2d(-3.4, -2.6, 2.3, 1.0)])


def r10(g):
    p_shelf(g, -3.9, -3.95, ("#8a6a4a", "#4a4a5a", "#c8b898"))
    p_sofa(g, 3.0, -3.2, "#8a5a40")
    p_table(g, -2.0, -0.6, 1.2, 1.2, 0.7)
    for k in range(3):
        x = -4.7 + k * 0.05
        g.box((x, 0.9 + k * 0.62, 1.0), (0.45, 0.06, 1.8), WOOD)
        for q in range(4):
            g.box((x, 1.06 + k * 0.62, 0.35 + q * 0.43), (0.22, 0.26, 0.3), DARK, bevel=0.05)
            g.cyl((x + 0.17, 1.05 + k * 0.62, 0.35 + q * 0.43), 0.09, 0.14, METAL, rot=(0, 0, 90))
    frame_picture(g, 2.0, 2.5, -4.15, 0.8, 0.6, "#7a93c2")
    frame_picture(g, 3.1, 2.5, -4.15, 0.8, 0.6, "#c28a7a")
    frame_picture(g, 4.2, 2.5, -4.15, 0.6, 0.8, "#7ac29a")
    p_lamp(g, 4.7, -0.6)


room(10, "#66493a", "#4a3a2e", "#3f7a70", r10,
     [((-2.1, 0.75, -0.5), c_photo), ((2.6, 0.02, -0.6), c_paper()), ((-3.6, 0.02, 2.4), c_box("#6a4a2a"))],
     ("#d9a585", "#d8d4dc", "#6a5a4a", "#3a3430", "#c8b070", 0), (2.6, 0, -3.0),
     [box2d(-3.9, -3.9, 2.1, 0.6), box2d(3, -3.2, 3.0, 1.2), box2d(-2, -0.6, 1.2, 1.2), box2d(-4.7, 1.0, 0.6, 1.9)], seated=True)


def r11(g):
    p_telescope(g, -0.2, -3.0)
    p_table(g, 3.5, -3.5, 2.2, 0.9)
    p_computer(g, 3.5, 0.86, -3.65, "#8fa0ff")
    p_shelf(g, -3.9, -3.95, ("#2a3a7a", "#4a2a7a", "#c8a84a"))
    g.ball((-3.6, 1.0, 0.6), 0.5, mat("#3a6aa8", 0.5))
    g.torus((-3.6, 1.0, 0.6), 0.62, 0.02, mat("#c79a4a", 0.25, 0.9), rot=(70, 20, 0))
    g.cyl((-3.6, 0.3, 0.6), 0.09, 0.6, WOOD)
    for k in range(70):
        g.ball((random.uniform(-5, 5), random.uniform(2.3, 3.75), -4.16), random.uniform(0.008, 0.028), glow("#e8efff", 4), seg=5, rings=3)
    g.cyl((0, 3.3, -1), 0.02, 0.9, DARK, seg=5)
    g.ball((0, 2.75, -1), 0.3, glow("#ffdc9a", 1.6))
    g.torus((0, 2.75, -1), 0.48, 0.025, glow("#ff9ec4", 1.2), rot=(75, 0, 15))


room(11, "#262c4a", "#171d40", "#5a5ad0", r11,
     [((2.7, 0.87, -3.25), c_device("#9a6bff")), ((1.6, 0.03, 0.9), c_paper("#dfe4ff")), ((-2.6, 0.02, 2.2), c_box("#3a3a8a"))],
     ("#f0c4a8", "#3a3a6a", "#4a3a8a", "#22243a", "#8fc6ff", 1), (0.9, 0, -2.3),
     [box2d(-0.2, -3, 0.9, 0.9), box2d(3.5, -3.5, 2.3, 1.0), box2d(-3.9, -3.9, 2.1, 0.6), box2d(-3.6, 0.6, 1.2, 1.2)])

# ================================================================ ACTORS
actors = []
actors.append(human("player", "#eebc9c", "#6e4a3c", "#232c52", "#1b1d2e", "#35d6c8", style=0))

# Miso, the calico cat
cat = G("cat")
cat.emit()
CREAM, ORANGE, BLACK, NOSE = mat("#f1e6d6", 0.95), mat("#d9813c", 0.95), mat("#2c2529", 0.95), mat("#e88a94", 0.7)
b = G("cat_body", pivot=(0, 0.3, 0), parent=cat)
b.at(0, 0.3, 0)
b.ball((0, 0, 0), (0.17, 0.165, 0.29), CREAM, seg=18, rings=12)
b.ball((0.05, 0.08, -0.08), (0.135, 0.1, 0.14), ORANGE)
b.ball((-0.08, 0.07, 0.07), (0.1, 0.1, 0.11), BLACK)
b.ball((0, 0.02, 0.19), (0.13, 0.14, 0.12), CREAM)
b.emit()
h = G("cat_head", pivot=(0, 0.45, 0.25), parent=b)
h.at(0, 0.45, 0.25)
h.ball((0, 0.04, 0.02), (0.175, 0.155, 0.155), CREAM, seg=18, rings=12)
h.ball((0.08, 0.1, 0.01), (0.1, 0.09, 0.12), ORANGE)
h.ball((-0.09, 0.09, -0.01), (0.085, 0.08, 0.11), BLACK)
h.ball((0, -0.01, 0.14), (0.085, 0.058, 0.055), CREAM)
h.ball((0, 0.012, 0.193), (0.022, 0.016, 0.012), NOSE, seg=8, rings=5)
for s in (-1, 1):
    h.cyl((s * 0.11, 0.2, 0.0), 0.075, 0.14, ORANGE if s > 0 else BLACK, r2=0.0, seg=4, rot=(0, 45, -s * 20))
    h.cyl((s * 0.108, 0.19, 0.025), 0.045, 0.09, NOSE, r2=0.0, seg=4, rot=(0, 45, -s * 20))
    h.ball((s * 0.065, 0.055, 0.155), (0.038, 0.044, 0.018), glow("#b8ff7a", 1.3), seg=10, rings=8)
    h.ball((s * 0.064, 0.055, 0.172), (0.012, 0.034, 0.006), BLACK, seg=8, rings=6)
    for k in (-1, 1):
        h.box((s * 0.14, -0.005 + k * 0.016, 0.15), (0.13, 0.004, 0.004), WHITE, rot=(0, -s * 15, k * s * 8), bevel=0)
h.emit()
for i, (sx, sz) in enumerate([(-1, 1), (1, 1), (-1, -1), (1, -1)]):
    leg = G(f"cat_leg{i}", pivot=(sx * 0.095, 0.24, sz * 0.16), parent=cat)
    leg.at(sx * 0.095, 0.24, sz * 0.16)
    leg.cyl((0, -0.1, 0), 0.04, 0.22, CREAM, r2=0.055, seg=8)
    leg.ball((0, -0.205, 0.025), (0.055, 0.038, 0.07), CREAM if i < 3 else ORANGE, seg=8, rings=6)
    leg.emit()
prev, pos = cat, Vector((0, 0.34, -0.27))
for i in range(5):
    seg = G(f"cat_tail{i}", pivot=pos, parent=prev)
    seg.at(*pos)
    seg.ball((0, 0, -0.06), (0.05 - i * 0.004, 0.05 - i * 0.004, 0.095), [ORANGE, BLACK, ORANGE, CREAM, BLACK][i], seg=8, rings=6)
    seg.emit()
    prev, pos = seg, pos + Vector((0, 0, -0.12))
collar = G("cat_collar", parent=b, pivot=(0, 0.4, 0.21))
collar.at(0, 0.4, 0.21)
collar.torus((0, 0, 0), 0.105, 0.018, mat("#d8333f", 0.5), seg=20, side=6, rot=(68, 0, 0))
collar.ball((0, -0.09, 0.08), 0.032, mat("#f0c84f", 0.2, 0.9), seg=8, rings=6)
collar.emit()
actors.append(cat.obj)


def car(name, color, taxi=False):
    g = G(name)
    paint = mat(color, 0.22, 0.55)
    g.box((0, 0.62, 0), (3.9, 0.55, 1.8), paint, bevel=0.24)
    g.box((-0.2, 1.12, 0), (2.1, 0.56, 1.64), paint, bevel=0.26)
    glass = mat("#10182c", 0.08, 0.7)
    for s in (-1, 1):
        g.box((-0.68, 1.15, s * 0.825), (0.85, 0.36, 0.03), glass, bevel=0.01)
        g.box((0.3, 1.15, s * 0.825), (0.85, 0.36, 0.03), glass, bevel=0.01)
        g.box((1.94, 0.66, s * 0.56), (0.06, 0.16, 0.42), glow("#fff1c4", 5), bevel=0.02)
        g.box((-1.94, 0.68, s * 0.6), (0.06, 0.14, 0.38), glow("#ff2840", 4), bevel=0.02)
        for x in (-1.3, 1.3):
            g.cyl((x, 0.37, s * 0.84), 0.36, 0.24, mat("#0c0c12", 0.9), rot=(90, 0, 0), seg=18)
            g.cyl((x, 0.37, s * 0.97), 0.2, 0.03, METAL, rot=(90, 0, 0), seg=12)
    g.box((0.86, 1.13, 0), (0.05, 0.4, 1.45), glass, rot=(0, 0, 18), bevel=0.01)
    g.box((-1.26, 1.13, 0), (0.05, 0.4, 1.45), glass, rot=(0, 0, -18), bevel=0.01)
    g.box((0, 0.36, 0), (3.95, 0.14, 1.72), DARK)
    if taxi:
        g.box((-0.2, 1.52, 0), (0.6, 0.22, 0.45), AMBER, bevel=0.06)
        for s in (-1, 1):
            for k in range(10):
                g.box((-1.1 + k * 0.22, 0.7 + (k % 2) * 0.1, s * 0.91), (0.21, 0.1, 0.02), DARK, bevel=0)
    actors.append(g.emit())


car("car_a", "#b0304a")
car("car_b", "#3a62b8")
car("car_c", "#c9cfe0")
car("taxi", "#f0b42c", taxi=True)

train = G("train")
for c in range(4):
    x = c * 9.2
    train.box((x, 1.3, 0), (8.8, 2.3, 2.4), mat("#9aa6c4", 0.3, 0.7), bevel=0.4)
    train.box((x, 0.55, 0), (8.85, 0.22, 2.45), glow("#4ff0ff", 2))
    for k in range(7):
        for s in (-1, 1):
            train.box((x - 3.3 + k * 1.1, 1.6, s * 1.22), (0.75, 0.85, 0.02), glow("#ffe3ad", 2), bevel=0)
actors.append(train.emit())

# ================================================================ EXPORT
export(top, "city.glb")
export(interior_root, "interiors.glb")
export(actors, "actors.glb")
with open(os.path.join(OUT, "layout.json"), "w") as fh:
    json.dump({"colliders": colliders, "doors": doors, "lamps": lamps, "interact": interact,
               "signals": signals, "rooms": rooms}, fh, separators=(",", ":"))

# keep the .blend browsable: park interiors and actors beside the city
for i, o in enumerate(interior_root):
    o.location = to_bl(((i % 4) * 14 - 21, 0, 60 + (i // 4) * 12))
for i, o in enumerate(actors):
    o.location = to_bl((i * 4 - 14, 0, 50))
cam = bpy.data.objects.new("preview_cam", bpy.data.cameras.new("preview_cam"))
bpy.context.scene.collection.objects.link(cam)
cam.location = to_bl((-34, 9, 2))
cam.rotation_euler = (Vector(to_bl((4, 3, -2))) - Vector(to_bl((-34, 9, 2)))).to_track_quat("-Z", "Y").to_euler()
cam.data.lens = 28
bpy.context.scene.camera = cam
world = bpy.data.worlds.new("night")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.012, 0.018, 0.06, 1)
bpy.context.scene.world = world
sun = bpy.data.objects.new("moon", bpy.data.lights.new("moon", "SUN"))
sun.data.energy, sun.data.color = 1.4, (0.55, 0.65, 1.0)
sun.rotation_euler = (math.radians(45), math.radians(25), 0)
bpy.context.scene.collection.objects.link(sun)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "blender", "night_city.blend"), compress=True)
print("BUILD OK", {f: os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)})
