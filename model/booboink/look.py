"""Materials, studio lights, cameras and Cycles stills for both figures."""
import bpy
from mathutils import Vector

SKIN = (0.61, 0.37, 0.24)
FABRIC = (0.60, 0.02, 0.05)
# skin tone: scale and detail of the broad noise, and the two tints it blends between, as factors on SKIN
TONE_NOISE, TONE_WARM, TONE_COOL = (16.0, 5.0), (1.04, 0.93, 0.90), (0.97, 1.03, 1.04)
# mottle: its noise, the part of it that turns the skin redder, how far, and that tint
MOTTLE_NOISE, MOTTLE_RANGE, MOTTLE_AMOUNT, MOTTLE_TINT = (130.0, 3.0), (0.45, 0.8), 0.35, (1.05, 0.86, 0.84)
# roughness follows the mottle between these two; light scatters under the skin by this radius per colour and scale
SKIN_ROUGHNESS, SUBSURFACE_RADIUS, SUBSURFACE_SCALE = (0.40, 0.56), (1.0, 0.35, 0.2), 0.005
# pores and weave: scale and detail of the noise, then strength and distance in metres of the bump
PORE_NOISE, PORE_BUMP = (1400.0, 3.0), (0.2, 0.00015)
WEAVE_NOISE, WEAVE_BUMP = (2600.0, 2.0), (0.25, 0.0001)
FABRIC_ROUGHNESS, FABRIC_SHEEN = 0.7, 0.15
TARGET = (0.0, -0.09, 0.022)
SHOTS = {"front": (0.0, -0.87, 0.04), "three_quarter": (0.46, -0.74, 0.10), "side": (0.78, -0.12, 0.03)}
SAMPLES, RESOLUTION, LENS_MM = 160, (1600, 1200), 85.0
# nearest and furthest distance a still camera draws, in metres
CLIP = (0.05, 20.0)
BACKDROP = (0.012, 0.012, 0.015)
# name, location, size in metres, power in watts, colour
LIGHTS = (
    ("key", (-0.8, -1.3, 0.8), 1.0, 90.0, (1.0, 0.95, 0.9)),
    ("fill", (1.0, -1.0, 0.0), 1.2, 16.0, (0.9, 0.95, 1.0)),
    ("rim", (0.8, 0.5, 0.7), 0.6, 110.0, (1.0, 0.97, 0.95)),
)


def _linear(c):
    """An sRGB colour as the linear RGBA that Blender takes, by the standard formula."""
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c) + (1.0,)


def _principled(name):
    """A new material with nodes: the material, its node tree and its Principled BSDF."""
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except AttributeError:
        pass
    nt = m.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        out = out or nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m, nt, bsdf


def _noise(nt, scale, detail):
    """Output of a new noise texture on object coordinates."""
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value = scale, detail
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    return nz.outputs["Fac"]


def _remap(nt, value, lo, hi, to_lo, to_hi):
    """Output of a new node that maps value from one range onto another."""
    mr = nt.nodes.new("ShaderNodeMapRange")
    for key, val in (("From Min", lo), ("From Max", hi), ("To Min", to_lo), ("To Max", to_hi)):
        mr.inputs[key].default_value = val
    nt.links.new(value, mr.inputs["Value"])
    return mr.outputs["Result"]


def _mix(nt, factor, a, b):
    """Output of a new colour mix of a and b, each a colour tuple or another node's output."""
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    for key, val in (("A", a), ("B", b)):
        if isinstance(val, tuple):
            mix.inputs[key].default_value = val
        else:
            nt.links.new(val, mix.inputs[key])
    nt.links.new(factor, mix.inputs["Factor"])
    return mix.outputs["Result"]


def _bump(nt, bsdf, height, strength, distance):
    """Feed a height into the material's normal through a new bump node."""
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = strength, distance
    nt.links.new(height, bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])


def skin():
    """Skin: random-walk subsurface, two scales of tone variation, uneven sheen and a pore-scale bump."""
    m, nt, bsdf = _principled("skin")
    base = _linear(SKIN)

    def tint(factors):
        return (*(v * f for v, f in zip(base, factors)), 1.0)

    tone = _mix(nt, _noise(nt, *TONE_NOISE), tint(TONE_WARM), tint(TONE_COOL))
    mottle = _noise(nt, *MOTTLE_NOISE)
    tone = _mix(nt, _remap(nt, mottle, *MOTTLE_RANGE, 0.0, MOTTLE_AMOUNT), tone, tint(MOTTLE_TINT))
    nt.links.new(tone, bsdf.inputs["Base Color"])
    nt.links.new(_remap(nt, mottle, 0.0, 1.0, *SKIN_ROUGHNESS), bsdf.inputs["Roughness"])
    bsdf.subsurface_method = "RANDOM_WALK_SKIN"
    bsdf.inputs["Subsurface Weight"].default_value = 1.0
    bsdf.inputs["Subsurface Radius"].default_value = SUBSURFACE_RADIUS
    bsdf.inputs["Subsurface Scale"].default_value = SUBSURFACE_SCALE
    _bump(nt, bsdf, _noise(nt, *PORE_NOISE), *PORE_BUMP)
    return m


def fabric():
    """Fabric: one colour, a little sheen and a fine bump."""
    m, nt, bsdf = _principled("fabric")
    bsdf.inputs["Base Color"].default_value = _linear(FABRIC)
    bsdf.inputs["Roughness"].default_value = FABRIC_ROUGHNESS
    bsdf.inputs["Sheen Weight"].default_value = FABRIC_SHEEN
    _bump(nt, bsdf, _noise(nt, *WEAVE_NOISE), *WEAVE_BUMP)
    return m


def _aim(ob, target):
    """Turn an object so that it looks at the target."""
    ob.rotation_euler = (Vector(target) - ob.location).to_track_quat("-Z", "Y").to_euler()


def _area(scene, target, name, loc, size, power, color):
    """One area light in the scene, aimed at the target."""
    light = bpy.data.lights.new(name, "AREA")
    light.size, light.energy, light.color = size, power, color
    ob = bpy.data.objects.new(name, light)
    ob.location = loc
    _aim(ob, target)
    scene.collection.objects.link(ob)


def studio(scene, samples, target):
    """Cycles on the GPU when there is one, a dark backdrop and three soft lights."""
    scene.render.engine = "CYCLES"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "OPTIX"
        prefs.get_devices()
        for dev in prefs.devices:
            dev.use = dev.type == "OPTIX"
        scene.cycles.device = "GPU"
    except (KeyError, TypeError):
        pass
    scene.cycles.samples, scene.cycles.use_denoising = samples, True
    scene.render.resolution_x, scene.render.resolution_y = RESOLUTION
    world = bpy.data.worlds.new("backdrop")
    try:
        world.use_nodes = True
    except AttributeError:
        pass
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (*BACKDROP, 1.0)
    scene.world = world
    for light in LIGHTS:
        _area(scene, target, *light)


def stills(out_dir, samples=SAMPLES, target=TARGET, lens=LENS_MM):
    """Render every shot in SHOTS and return the paths."""
    scene = bpy.context.scene
    studio(scene, samples, target)
    paths = []
    for name, loc in SHOTS.items():
        cam = bpy.data.cameras.new(name)
        cam.lens, (cam.clip_start, cam.clip_end) = lens, CLIP
        ob = bpy.data.objects.new(name, cam)
        ob.location = loc
        _aim(ob, target)
        scene.collection.objects.link(ob)
        scene.camera = ob
        scene.render.filepath = str(out_dir / f"{name}.png")
        bpy.ops.render.render(write_still=True)
        paths.append(scene.render.filepath)
    return paths
