"""The hallway every picture is taken in: one green door seen from inside, its hardware, and a phone.

    blender -b -P art/house.py -- --shot hero --still
    blender -b -P art/house.py -- --shot bell --frames 0:60

A shot is a function of time, so any frame can be rendered alone and a stopped render can be picked up again.
"""
import argparse
import math
import sys
import time
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "art" / "out"
FPS = 24


# ---------------------------------------------------------------- basics

def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


def mat(name, color, rough=.5, metal=0., coat=0., glass=0., glow=0., grain=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = .12
    b.inputs["Transmission Weight"].default_value = glass
    b.inputs["IOR"].default_value = 1.45
    if glass:
        m.use_raytrace_refraction = True
    if glow:
        b.inputs["Emission Color"].default_value = rgb(color)
        b.inputs["Emission Strength"].default_value = glow
    if grain:
        scale, depth, second = grain
        at = nt.nodes.new("ShaderNodeTexCoord")
        noise = nt.nodes.new("ShaderNodeTexNoise")
        stretch = nt.nodes.new("ShaderNodeMapping")
        stretch.inputs["Scale"].default_value = scale
        noise.inputs["Scale"].default_value = 1
        noise.inputs["Detail"].default_value = 5
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = depth
        bump.inputs["Distance"].default_value = .004
        nt.links.new(at.outputs["Object"], stretch.inputs["Vector"])
        nt.links.new(stretch.outputs["Vector"], noise.inputs["Vector"])
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
        if second:
            mix = nt.nodes.new("ShaderNodeValToRGB")
            mix.color_ramp.elements[0].color = rgb(color)
            mix.color_ramp.elements[0].position = .38
            mix.color_ramp.elements[1].color = rgb(second)
            mix.color_ramp.elements[1].position = .66
            nt.links.new(noise.outputs["Fac"], mix.inputs["Fac"])
            nt.links.new(mix.outputs["Color"], b.inputs["Base Color"])
    return m


def keep(o, m, parent=None, smooth=False):
    o.data.materials.append(m)
    if parent:
        o.parent = parent
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.parent = parent
    return o


def box(size, loc, m, parent=None, bevel=.004):
    x, y, z = (s / 2 for s in size)
    v = [(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me = bpy.data.meshes.new("box")
    me.from_pydata(v, [], f)
    o = bpy.data.objects.new("box", me)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL")
        b.width, b.segments = bevel, 3
    return keep(o, m, parent, smooth=bool(bevel))


def lathe(points, m, loc=(0, 0, 0), parent=None, axis="Z", seg=64):
    """Spins (radius, height) pairs into a solid. axis is where 'height' points."""
    v, f = [], []
    n = len(points)
    for i in range(seg):
        a = math.tau * i / seg
        v += [(r * math.cos(a), r * math.sin(a), h) for r, h in points]
        for j in range(n - 1):
            k = (i + 1) % seg
            f.append((i * n + j, k * n + j, k * n + j + 1, i * n + j + 1))
    me = bpy.data.meshes.new("lathe")
    me.from_pydata(v, [], f)
    me.validate()
    o = bpy.data.objects.new("lathe", me)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    if axis == "-Y":
        o.rotation_euler = (math.pi / 2, 0, 0)
    elif axis == "X":
        o.rotation_euler = (0, math.pi / 2, 0)
    w = o.modifiers.new("weld", "WELD")
    w.merge_threshold = 1e-5
    s = o.modifiers.new("edges", "EDGE_SPLIT")
    s.split_angle = math.radians(38)
    return keep(o, m, parent, smooth=True)


def tube(points, m, radius, parent=None, cyclic=False, kind="BEZIER"):
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u = "3D", radius, 5, 10
    sp = cu.splines.new("BEZIER" if kind == "BEZIER" else "POLY")
    pts = sp.bezier_points if kind == "BEZIER" else sp.points
    pts.add(len(points) - 1)
    for p, c in zip(pts, points):
        if kind == "BEZIER":
            p.co = c
            p.handle_left_type = p.handle_right_type = "AUTO"
        else:
            p.co = (*c, 1)
    sp.use_cyclic_u = cyclic
    o = bpy.data.objects.new("tube", cu)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    o.parent = parent
    return o


def aim(o, at):
    o.rotation_euler = (Vector(at) - o.location).to_track_quat("-Z", "Y").to_euler()


def light(loc, power, size, color="#FFFFFF", at=(0, 0, 1), kind="AREA"):
    d = bpy.data.lights.new("light", kind)
    d.energy, d.color = power, rgb(color)[:3]
    if kind == "AREA":
        d.size = size
    else:
        d.shadow_soft_size = size
        if kind == "SPOT":
            d.spot_size, d.spot_blend = math.radians(70), .5
    o = bpy.data.objects.new("light", d)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    aim(o, at)
    return o


def camera(loc, at, lens=50, focus=None, fstop=4.):
    sc = bpy.context.scene
    c = sc.camera
    if not c:
        c = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
        sc.collection.objects.link(c)
        sc.camera = c
    c.location = loc
    aim(c, at)
    c.data.lens = lens
    c.data.clip_start = .01
    c.data.dof.use_dof = focus is not None
    if focus is not None:
        c.data.dof.focus_distance = (Vector(focus) - Vector(loc)).length
        c.data.dof.aperture_fstop = fstop


def ease(t, a, b):
    """0 before a, 1 after b, and gentle between them."""
    x = min(1, max(0, (t - a) / (b - a)))
    return x * x * (3 - 2 * x)


def ringing(t, start, speed=9, fade=3.2):
    """A knock that dies away."""
    return 0 if t < start else math.sin((t - start) * math.tau * speed) * math.exp(-(t - start) * fade)


# ---------------------------------------------------------------- materials and set

class Paint:
    def __init__(self):
        self.green = mat("door", "#0E624A", .34, coat=.55, grain=((3, 3, .8), .12, None))
        self.brass = mat("brass", "#C79A3E", .2, metal=1)
        self.dull = mat("old brass", "#8E6B2A", .36, metal=1)
        self.steel = mat("steel", "#B9BFBC", .24, metal=1)
        self.wall = mat("wall", "#F1F4EE", .72, grain=((26, 26, 26), .1, None))
        self.trim = mat("trim", "#F3F5F1", .38, coat=.25)
        self.floor = mat("floor", "#9A7350", .42, coat=.2, grain=((22, 1.3, 1), .22, "#7A5638"))
        self.gap = mat("board gap", "#4A3220", .9)
        self.glass = mat("glass", "#A9DCCB", .015, glass=1)
        self.clear = mat("acrylic", "#E9FFF7", .03, glass=1)
        self.lens = mat("lens", "#CFE8E0", .02, glass=.9)
        self.black = mat("bakelite", "#0D1512", .24, coat=.7)
        self.cream = mat("dial", "#EDE9DA", .5)
        self.brick = mat("brick", "#8F4B37", .9, grain=((9, 9, 9), .8, "#6E3527"))
        self.mortar = mat("mortar", "#B9B3A6", .95)


W, H = .92, 2.08          # door leaf
CHAIN_Z = 1.3
CHAIN_LENGTH = .205


class House:
    def __init__(self, p):
        self.p = p
        # wall with an opening
        t = .16
        o = W + .02
        box((4, t, 3.2), (-2 - o / 2, t / 2, 1.6), p.wall, bevel=0)
        box((4, t, 3.2), (2 + o / 2, t / 2, 1.6), p.wall, bevel=0)
        box((o, t, 1.2), (0, t / 2, H + .01 + .6), p.wall, bevel=0)
        for s in (-1, 1):
            box((.1, .035, H + .06), (s * (o / 2 + .05), -.017, (H + .06) / 2), p.trim, bevel=.008)
            box((.014, .05, H), (s * (o / 2 - .005), .075, H / 2), p.trim, bevel=.002)
        box((o + .2, .035, .11), (0, -.017, H + .065), p.trim, bevel=.008)
        for s in (-1, 1):
            box((3.4, .02, .15), (s * (1.7 + o / 2 + .1), -.01, .075), p.trim, bevel=.006)
        # floor boards run towards the door
        box((9, 9, .1), (0, -3.6, -.058), p.gap, bevel=0)
        for i in range(-22, 23):
            box((.146, 9, .02), (i * .15 + .03 * (i % 2), -4.44, -.012), p.floor, bevel=.002)
        box((o, .22, .03), (0, .08, -.002), p.dull, bevel=.006)
        # outside
        self.outside = box((7, .02, 5), (0, 3.2, 1.6), mat("outside", "#FFD9A0", 1, glow=1), bevel=0)
        self.path = box((7, 3.2, .04), (0, 1.8, -.04), mat("path", "#7A776E", .9), bevel=0)
        self.leaf()
        self.build_chain()

    def leaf(self):
        p = self.p
        self.hinge = h = empty("hinge", (-W / 2, 0, 0))
        c = W / 2
        box((W, .044, H), (c, .022, H / 2 + .006), p.green, h, .003)
        for x in (.255, .665):
            for z, tall in ((.52, .62), (1.42, .86)):
                box((.3, .012, tall), (x, -.003, z), p.green, h, .006)
                box((.236, .02, tall - .064), (x, -.008, z), p.green, h, .012)
        # peephole
        lathe([(0, .012), (.012, .012), (.0155, .010), (.017, .004), (.019, 0)], p.brass, (c, -.001, 1.56), h, "-Y")
        lathe([(0, .0135), (.006, .0128), (.0105, .0118)], p.lens, (c, -.001, 1.56), h, "-Y")
        # letter plate
        box((.27, .008, .075), (c, -.012, .93), p.brass, h, .004)
        box((.2, .01, .034), (c, -.017, .932), p.dull, h, .004)
        # knob and lock
        lathe([(0, .068), (.018, .066), (.028, .056), (.029, .046), (.02, .034), (.011, .026), (.011, .008), (.028, .006), (.031, 0)], p.brass, (W - .072, 0, 1.02), h, "-Y")
        box((.034, .006, .062), (W - .072, -.003, 1.17), p.brass, h, .003)
        for z in (.24, 1.04, 1.84):
            lathe([(.0001, -.05), (.009, -.05), (.009, .05), (.0001, .05)], p.dull, (-.004, -.008, z), h)

    def open(self, degrees):
        self.hinge.rotation_euler = (0, 0, -math.radians(degrees))
        self.drape()

    # The chain has a fixed length. It sags when the door is shut and goes straight when the door pulls it.
    def build_chain(self):
        p = self.p
        self.on_leaf = Vector((W - .055, -.014, CHAIN_Z))
        self.on_frame = Vector((W / 2 + .075, -.05, CHAIN_Z))
        box((.1, .006, .03), (W - .075, -.003, CHAIN_Z), p.brass, self.hinge, .003)
        lathe([(0, .016), (.006, .015), (.007, .008), (.005, 0)], p.brass, (W - .055, -.004, CHAIN_Z), self.hinge, "-Y", 32)
        box((.036, .008, .06), (W / 2 + .075, -.037, CHAIN_Z), p.brass, None, .003)
        lathe([(0, .016), (.006, .015), (.007, .008), (.005, 0)], p.brass, (W / 2 + .075, -.04, CHAIN_Z), None, "-Y", 32)
        self.links = []
        n = 13
        for i in range(n):
            s, r = .0062, .0044
            ring = [(s * math.copysign(1, math.cos(a)) + r * math.cos(a), r * math.sin(a), 0) for a in (math.tau * k / 16 + .01 for k in range(16))]
            o = tube(ring, p.brass, .0016, cyclic=True)
            self.links.append(o)

    def drape(self):
        a = Matrix.Rotation(self.hinge.rotation_euler.z, 4, "Z") @ self.on_leaf + self.hinge.location
        b = self.on_frame
        d = (b - a).length
        self.pull = d / CHAIN_LENGTH
        sag = math.sqrt(max(0, 3 / 8 * d * (CHAIN_LENGTH - d))) if d < CHAIN_LENGTH else 0
        n = len(self.links)

        def at(u):
            q = a.lerp(b, u)
            q.z -= sag * 4 * u * (1 - u)
            return q
        # even spacing along the curve
        steps = [at(i / 200) for i in range(201)]
        run = [0]
        for i in range(200):
            run.append(run[-1] + (steps[i + 1] - steps[i]).length)
        for i, o in enumerate(self.links):
            want = run[-1] * (i + .5) / n
            j = next(k for k in range(201) if run[k] >= want)
            j = min(max(j, 1), 199)
            t = (steps[j + 1] - steps[j - 1]).normalized()
            up = Vector((0, 0, 1)) if abs(t.z) < .95 else Vector((0, 1, 0))
            side = t.cross(up).normalized()
            up = side.cross(t)
            turn = math.radians(45 + 90 * (i % 2))
            y = side * math.cos(turn) + up * math.sin(turn)
            z = t.cross(y)
            stretch = max(1, run[-1] / n / .0158)
            m = Matrix((t * stretch, y, z)).transposed().to_4x4()
            m.translation = steps[j]
            o.matrix_world = m


def phone(p, loc, turn=0, scale=1.):
    """A desk telephone with a dial. Returns the handset, so it can rattle."""
    r = empty("phone", loc)
    r.rotation_euler = (0, 0, math.radians(turn))
    r.scale = (scale,) * 3
    v = [(-.1, -.1, 0), (.1, -.1, 0), (.1, .09, 0), (-.1, .09, 0), (-.085, -.09, .035), (.085, -.09, .035), (.062, .06, .105), (-.062, .06, .105), (-.062, .085, .1), (.062, .085, .1)]
    f = [(3, 2, 1, 0), (0, 1, 5, 4), (4, 5, 6, 7), (7, 6, 9, 8), (8, 9, 2, 3), (1, 2, 9, 6, 5), (0, 4, 7, 8, 3)]
    me = bpy.data.meshes.new("body")
    me.from_pydata(v, [], f)
    o = bpy.data.objects.new("body", me)
    bpy.context.scene.collection.objects.link(o)
    b = o.modifiers.new("b", "BEVEL")
    b.width, b.segments = .014, 5
    keep(o, p.black, r, True)
    tilt = empty("dial", (0, -.02, .073), r)
    tilt.rotation_euler = (math.radians(25), 0, 0)
    lathe([(0, .006), (.044, .006), (.048, .004), (.05, 0)], p.cream, (0, 0, .002), tilt)
    lathe([(.022, .012), (.046, .012), (.047, .009), (.022, .009)], p.steel, (0, 0, .002), tilt)
    for i in range(10):
        a = math.radians(60 + i * 28)
        lathe([(0, .0125), (.0052, .0125), (.0056, .0119)], p.black, (.0345 * math.cos(a), .0345 * math.sin(a), .0021), tilt, seg=20)
    lathe([(0, .013), (.02, .013), (.021, .008)], p.cream, (0, 0, .002), tilt)
    for x in (-.05, .05):
        box((.02, .05, .03), (x, .07, .112), p.black, r, .006)
    hand = empty("handset", (0, .07, .138), r)
    tube([(-.088, 0, -.012), (-.06, 0, .012), (0, 0, .02), (.06, 0, .012), (.088, 0, -.012)], p.black, .0125, hand)
    for s in (-1, 1):
        cup = lathe([(0, -.024), (.022, -.024), (.028, -.018), (.026, -.004), (.014, .01), (0, .012)], p.black, (s * .09, 0, -.012), hand)
        cup.rotation_euler = (0, s * math.radians(14), 0)
    turns = 26
    coil = [(-.1 - .06 * math.sin(math.pi * u) + .006 * math.cos(u * turns * math.tau), .07 - .1 * u, .1 - .092 * ease(u, 0, .8) + .006 * math.sin(u * turns * math.tau)) for u in (i / 420 for i in range(421))]
    tube(coil, p.black, .0022, r, kind="POLY")
    return hand


def bell(p, loc, scale=1.):
    r = empty("bell", loc)
    r.scale = (scale,) * 3
    lathe([(0, 0), (.044, 0), (.046, .004), (.044, .008), (.036, .011), (0, .011)], p.black, parent=r)
    dome = empty("dome", (0, 0, .013), r)
    lathe([(.041, 0), (.0415, .003), (.0395, .012), (.034, .022), (.025, .03), (.013, .035), (.005, .0362), (.005, .0345), (.013, .033), (.024, .028), (.0325, .021), (.038, .012), (.0395, .001)], p.brass, parent=dome)
    button = empty("button", (0, 0, .049), r)
    lathe([(0, .013), (.005, .0125), (.0066, .010), (.0066, .008), (.003, .0066), (.003, -.006), (0, -.006)], p.steel, parent=button)
    return dome, button


def tumbler(p, parent):
    lathe([(0, 0), (.028, 0), (.0305, .002), (.036, .1), (.0366, .1015), (.0352, .1022), (.0342, .1005), (.0288, .013), (.026, .010), (0, .0095)], p.glass, parent=parent)


def practice_lock(p, loc):
    """A see-through lock: the pins are in plain view, so you can learn how it opens."""
    r = empty("lock", loc)
    body = box((.15, .046, .07), (0, 0, .05), p.clear, r, .008)
    barrel = empty("barrel", (0, 0, .034), r)
    lathe([(0, -.073), (.0125, -.073), (.0125, .073), (0, .073)], mat("barrel", "#F2DDA8", .22, metal=1), parent=barrel, axis="X")
    pins = []
    for i in range(5):
        pin = empty("pin", (-.048 + i * .024, 0, .048), r)
        lathe([(0, -.004), (.0032, -.001), (.0036, .001), (.0036, .013), (0, .013)], p.brass, parent=pin, seg=28)
        lathe([(0, .0142), (.0036, .0142), (.0036, .021), (0, .021)], p.steel, parent=pin, seg=28)
        spring = [(.0028 * math.cos(u * math.tau * 5), .0028 * math.sin(u * math.tau * 5), .021 + .011 * u) for u in (k / 80 for k in range(81))]
        tube(spring, p.steel, .0005, pin, kind="POLY")
        pins.append(pin)
    key = empty("key", (0, 0, .034), r)
    box((.15, .0024, .011), (-.095, 0, -.001), p.brass, key, .0008)
    for i in range(6):
        box((.011, .0024, .004 + .003 * ((i * 7) % 3) / 2), (-.075 + i * .02, 0, .006), p.brass, key, .0008)
    head = lathe([(.012, -.0016), (.021, -.0016), (.022, 0), (.021, .0016), (.012, .0016), (.012, -.0016)], p.brass, (-.187, 0, 0), key, "-Y")
    return r, pins, key, barrel, body


def bricks(p, y=.12):
    """What the false door opens onto."""
    box((1.1, .02, 2.2), (0, y + .035, 1.1), p.mortar, bevel=0)
    for row in range(28):
        for col in range(-3, 4):
            x = col * .222 + (.111 if row % 2 else 0)
            if abs(x) < .62:
                box((.21, .04, .066), (x, y + .008 * math.sin(row * 7 + col * 3) * .4, .04 + row * .077), p.brick, bevel=.006)


# ---------------------------------------------------------------- shots

def daylight(sky=.55):
    """Soft room light, with a warm strip coming in past the door."""
    light((-2.4, -3.2, 3.1), 330 * sky, 2.6, "#F4FAFF", (0, 0, 1))
    light((2.8, -2.4, 2.3), 130 * sky, 1.8, "#FFF7EA", (0, 0, 1))
    return light((-.75, 1.5, 1.75), 210, .5, "#FFC67A", (.75, -.9, .5))


def night():
    light((-2.2, -2.6, 2.8), 85, 2.4, "#9FC2D8", (0, 0, 1))
    light((2.2, -2.8, 2.2), 45, 1.8, "#C9DDE6", (0, 0, 1))
    return light((-.75, 1.5, 1.75), 190, .4, "#FFB65C", (.75, -.9, .4))


def cord(p):
    return tube([(.8, -.63, .03), (.78, -.5, .008), (.7, -.4, .008), (.6, -.3, .008), (.45, -.2, .008), (.4, -.06, .02), (.36, .1, .02), (.2, .5, .0), (-.4, 1.2, -.01)], p.black, .0042)


def hero(p, night_time=False):
    h = House(p)
    warm = night() if night_time else daylight()
    phone(p, (.8, -.72, 0), 24, 1.25)
    cord(p)
    h.outside.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 1.6 if night_time else 2.4
    camera((1.62, -2.95, 1.42), (.2, -.1, .93), 38, (.45, -.1, 1.2), 5)
    base = warm.data.energy

    def at(t):
        # Four seconds that end where they began: someone leans on the door, twice.
        lean = max(0, math.sin(t / 4 * math.tau)) ** 2 * .6 + max(0, math.sin(t / 4 * math.tau - 2.2)) ** 4 * .3
        h.open(12.1 - 1.7 * (1 - lean))
        warm.data.energy = base * (1 + .05 * math.sin(t / 4 * math.tau * 3))
        warm.location.x = -.75 + .1 * math.sin(t / 4 * math.tau)
    return at


def peephole(p):
    h = House(p)
    daylight(.7)
    r = empty("cover", (-W / 2 + W / 2, -.017, 1.583))
    lathe([(0, .003), (.017, .003), (.0185, .0015), (.0185, 0), (0, 0)], p.brass, (0, 0, -.023), r, "-Y")
    box((.008, .003, .014), (0, -.0012, -.004), p.brass, r, .001)
    lathe([(0, .006), (.003, .0055), (.0035, .003), (.0035, 0)], p.dull, (0, 0, 0), r, "-Y", 24)
    glow = lathe([(0, .0142), (.0062, .0132)], mat("someone", "#FFD48A", .4, glow=3.2), (0, -.001, 1.56), h.hinge, "-Y")
    glow.location.x = W / 2
    em = glow.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    camera((.14, -.34, 1.6), (0, -.01, 1.555), 62, (0, -.02, 1.56), 5.6)

    def at(t):
        h.open(0)
        r.rotation_euler = (0, math.radians(118) * ease(t, .25, 1.05) + math.radians(5) * ringing(t, 1.05, 3, 4), 0)
        # Someone outside steps across the light.
        em.default_value = 3.4 - 2.9 * ease(t, 1.35, 1.6) * (1 - ease(t, 1.95, 2.2))
    return at


def glass(p):
    House(p).open(0)
    daylight(.45)
    # The middle of the upper left panel, which stands a little proud of the door.
    x, z, face = -.205, 1.42, -.018
    light((x - .5, -.6, z + .55), 7, .1, "#FFF1D8", (x, 0, z))
    light((x + .45, -.35, z + .1), 3, .25, "#DDF3FF", (x, -.08, z))
    p.glass.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = rgb("#E6FBF3")
    r = empty("tumbler", (x, 0, z))
    tumbler(p, r)
    rings = [lathe([(.04, 0), (.0415, .0016), (.043, 0)], p.green, (x, face, z), axis="-Y") for _ in range(3)]
    camera((x + .3, -.4, z + .13), (x + .005, -.06, z), 52, (x, -.07, z), 5.6)

    def at(t):
        gone = 1 - ease(t, .1, .75)
        # The mouth meets the door, then the sound shows as rings in the paint.
        r.location = (x + .05 * gone, face - .1025 - .085 * gone, z - .015 * gone)
        r.rotation_euler = (-math.pi / 2 + .32 * gone, 0, .4 * gone)
        for i, o in enumerate(rings):
            u = (t - .8 - i * .32) / 1.15
            s = 1 + 1.7 * u if 0 < u < 1 else .5
            o.scale = (s, s, 1.8 * math.sin(math.pi * u) if 0 < u < 1 else .01)
    return at


def desk_bell(p):
    h = House(p)
    h.open(0)
    daylight(.75)
    box((1.1, .3, .03), (.95, -.17, .985), p.floor, None, .006)
    dome, button = bell(p, (.98, -.19, 1.0), 1)
    camera((1.2, -.56, 1.17), (.98, -.18, 1.028), 60, (.98, -.22, 1.03), 5.6)

    def at(t):
        hit = ease(t, .25, .36) * (1 - ease(t, .42, .6)) + ease(t, 1.1, 1.2) * (1 - ease(t, 1.26, 1.45))
        button.location.z = .049 - .0062 * hit
        shake = ringing(t, .36, 11, 3.4) + ringing(t, 1.2, 11, 3)
        dome.rotation_euler = (.045 * shake, .03 * shake, 0)
    return at


def chain(p):
    h = House(p)
    daylight(.6)
    camera((.98, -.72, 1.42), (.47, -.06, 1.27), 58, (.48, -.1, 1.29), 5.6)

    def at(t):
        h.open(1.2 + 11.1 * ease(t, .25, .62) - 1.1 * abs(ringing(t, .62, 2.2, 3.2)))
    return at


def false_door(p):
    h = House(p)
    daylight(.75)
    h.outside.hide_render = h.path.hide_render = True
    bricks(p)
    for o in h.links:
        o.hide_render = True
    camera((1.5, -2.55, 1.35), (.02, -.15, 1.04), 40)

    def at(t):
        h.open(2 + 66 * ease(t, .2, 1.5) + 1.5 * ringing(t, 1.5, 1.4, 3))
    return at


def lock(p):
    h = House(p)
    h.open(0)
    daylight(.8)
    box((1.1, .3, .03), (.95, -.17, .985), p.floor, None, .006)
    r, pins, key, barrel, _ = practice_lock(p, (1.0, -.19, 1.0))
    r.rotation_euler = (0, 0, math.radians(-18))
    camera((1.1, -.62, 1.2), (.965, -.19, 1.038), 54, (.97, -.21, 1.045), 6.3)

    def at(t):
        slide = ease(t, .15, 1.15)
        key.location.x = -.115 * (1 - slide)
        for i, pin in enumerate(pins):
            tip = key.location.x + .035
            under = ease(tip, -.06 + i * .024, -.045 + i * .024)
            pin.location.z = .048 + .0045 * under + .0018 * under * math.sin(slide * 40 + i * 2) * (1 - ease(t, 1.1, 1.2))
        turn = math.radians(62) * ease(t, 1.35, 1.85)
        key.rotation_euler = barrel.rotation_euler = (turn, 0, 0)
    return at


def film(p, only):
    """The film's shots: the same hallway after dark, painted deep green so the light at the door is the brightest thing in it.

    The camera stands still and only the moving part of each shot is rendered. art/film/stage.js holds the last
    frame and adds the slow push, which is what lets an ordinary laptop make a smooth 1080p film.
    """
    for m, color in ((p.wall, "#2F765E"), (p.trim, "#419074"), (p.floor, "#A06F42")):
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = rgb(color)
    h = House(p)
    glow = h.outside.data.materials[0].node_tree.nodes["Principled BSDF"]
    glow.inputs["Emission Color"].default_value = rgb("#FF8A14")
    glow.inputs["Emission Strength"].default_value = 1.25
    light((-2.4, -2.6, 2.9), 62, 2.2, "#A8E0CC", (0, 0, 1))
    # A lamp somewhere behind the camera: it warms the brass and keeps the dark side of the room green, not black.
    light((2.4, -2.6, 2.0), 58, .8, "#FFC07A", (.5, 0, .8))
    warm = light((-.8, 1.6, 1.9), 700, .3, "#FF9B30", (.75, -1.0, .3))
    if only == "bell":
        warm.data.energy, warm.data.size = 60, .1
        light((.2, -1.2, 1.7), 12, .35, "#FFE2B0", (.8, -.26, 1.03))
    base = warm.data.energy

    if only == "ring":
        hand = phone(p, (.62, -.86, 0), 16, 1.25)
        cord(p).hide_render = True
        rest = hand.location.copy()
        h.open(3.2)
        camera((.86, -2.02, .3), (.3, -.5, .27), 40, (.62, -.95, .14), 2.2)

        def at(t):
            hand.location = rest + Vector((0, 0, .005 * abs(math.sin(t * 40))))
            hand.rotation_euler = (0, .045 * math.sin(t * 46), 0)
    elif only == "push":
        # One second a step. Each thing the caller says pushes the door a little further.
        camera((1.2, -2.35, 1.5), (-.12, -.1, 1.16), 36, (.45, -.1, 1.2), 4)

        def at(t):
            h.open(.8 + 3.6 * ease(t, 0, .7) + .35 * ringing(t, .6, 2.4, 4) + 3.4 * ease(t, 1, 1.7) + .35 * ringing(t, 1.6, 2.4, 4))
    elif only == "near":
        # The third push, from close by: the light through the gap falls right across the picture.
        camera((1.0, -1.25, 1.36), (.16, -.08, 1.2), 40, (.45, -.1, 1.2), 2.8)

        def at(t):
            h.open(7.8 + 2.8 * ease(t, 0, .55) + .3 * ringing(t, .45, 2.4, 5))
    elif only == "strain":
        camera((1.02, -.95, 1.42), (.3, -.05, 1.25), 44, (.48, -.1, 1.29), 2.4)

        def at(t):
            h.open(7.8 + 4.4 * ease(t, 0, .4) - .9 * abs(ringing(t, .4, 2.6, 2.6)))
    elif only == "bell":
        box((2.4, .4, .03), (.9, -.24, .985), p.floor, None, .006)
        dome, button = bell(p, (.8, -.26, 1.0), 1.25)
        h.open(6)
        camera((1.02, -.8, 1.16), (.66, -.2, 1.075), 46, (.8, -.3, 1.04), 2.8)

        def at(t):
            hit = ease(t, .03, .1) * (1 - ease(t, .16, .34))
            button.location.z = .049 - .0062 * hit
            shake = ringing(t, .1, 9, 2.6)
            dome.rotation_euler = (.06 * shake, .04 * shake, 0)
    else:
        camera((1.35, -2.75, 1.36), (-.1, -.1, 1.1), 36, (.3, -.1, 1.1), 5)

        def at(t):
            shut = ease(t, 0, .8)
            h.open(9 * (1 - shut))
            warm.data.energy = base * (1 - .4 * shut)
    return at


SHOTS = {
    "hero": (hero, 4, (1200, 1500)),
    "hero-night": (lambda p: hero(p, True), 4, (1200, 1500)),
    "peephole": (peephole, 2.5, (720, 720)),
    "glass": (glass, 2.5, (720, 720)),
    "bell": (desk_bell, 2.5, (720, 720)),
    "chain": (chain, 2.5, (720, 720)),
    "false-door": (false_door, 2.5, (720, 720)),
    "lock": (lock, 2.5, (720, 720)),
    "social": (lambda p: hero(p, True), 4, (1200, 630)),
}
for scene in ("ring", "push", "near", "strain", "bell", "shut"):
    SHOTS[f"night-{scene}"] = (lambda p, s=scene: film(p, s), None, (1920, 1080))


def setup(engine, samples, size, scale):
    sc = bpy.context.scene
    r = sc.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = *size, scale
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    w = bpy.data.worlds.new("air")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = rgb("#DCE6E4")
    w.node_tree.nodes["Background"].inputs[1].default_value = .55
    sc.world = w
    if engine == "cycles":
        r.engine = "CYCLES"
        sc.cycles.samples = samples
        sc.cycles.use_denoising = True
        sc.cycles.max_bounces = 8
        sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False
    else:
        r.engine = "BLENDER_EEVEE"
        sc.eevee.taa_render_samples = samples
        sc.eevee.use_raytracing = True
        sc.eevee.use_shadows = True


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--shot", required=True, choices=SHOTS)
    a.add_argument("--engine", choices=("eevee", "cycles"), default="eevee")
    a.add_argument("--samples", type=int, default=24)
    a.add_argument("--scale", type=int, default=100)
    a.add_argument("--at", type=float, help="one still at this many seconds")
    a.add_argument("--frames", help="first:last:step, last not included")
    o = a.parse_args(sys.argv[sys.argv.index("--") + 1:])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    make, _, size = SHOTS[o.shot]
    setup(o.engine, o.samples, size, o.scale)
    if o.shot.startswith("night") or o.shot in ("social", "hero-night"):
        bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = .1
    at = make(Paint())
    fps = 30 if o.shot.startswith("night") else FPS
    jobs = [(o.at, OUT / f"{o.shot}.png")] if o.at is not None else []
    if o.frames:
        jobs = [(f / fps, OUT / o.shot / f"{f:04d}.png") for f in range(*map(int, o.frames.split(":")))]
    for t, path in jobs:
        if o.frames and path.exists():
            continue
        began = time.time()
        at(t)
        bpy.context.view_layer.update()
        bpy.context.scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        print("DONE", path.name, round(time.time() - began, 1), flush=True)


main()
