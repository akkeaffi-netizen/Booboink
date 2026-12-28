"""The rear figure: skin, bottoms, cords and rig. Surface dimensions are in mm; build.py scales them to metres."""
import numpy as np

from . import bikini, shared
from .shared import smoothstep as smooth

MM = 0.001

# Standing rear sections in mm. Height, half breadth and depth at the outer edge.
CONTOUR = np.array([
    [-240, 149, -16], [-192, 156.5, -6], [-145, 164.5, 4], [-112, 170.6, 10],
    [-87, 175.9, 14], [-64, 181.3, 16], [-37, 185.8, 17], [-10, 185, 16],
    [18, 178, 13], [47, 165, 10], [76, 153, 5], [112, 139, 0],
    [146, 124, -4], [180, 119, -5], [205, 121, -3], [240, 130, 0],
], dtype=float)
# Height, lateral position of the high point, depth there and drop to the midline.
BACK = np.array([
    [-240, 96, 82, 98], [-185, 94, 98, 103], [-147, 90, 105, 101], [-111, 82, 103, 96],
    [-65, 77, 107, 80], [-24, 74, 109, 66], [5, 70, 110, 54],
    [30, 66, 110, 36], [60, 58, 108, 18], [90, 48, 102, 9],
    [116, 37, 95, 5], [150, 30, 87, 5], [184, 27, 83, 5],
    [212, 26, 86, 5], [240, 28, 92, 6],
], dtype=float)
GLUTE = np.array([
    [-240, 0], [-145, 0], [-126, 0], [-113, -1], [-106, 5], [-98, 23],
    [-85, 44], [-69, 58], [-47, 66], [-22, 68], [4, 62], [26, 52],
    [52, 35], [80, 17], [110, 5], [145, 0], [240, 0],
], dtype=float)
LOWER_CHEEK = 6
FOLD_HEIGHT, FOLD_WIDTH = -97, 15
FOLD_START, FOLD_END = 46, 138
LEG_START = -116
THIGH_SLOPE, THIGH_BLEND = 0.25, 27
# the seat line rises toward the midline (mm, and the x range it fades over) and droops past an outer x (per mm2)
ARCH, ARCH_SPAN, DROOP, DROOP_FROM = 17, (68, -16), 0.0035, 79
# height range over which that takes hold
ARCH_RISE = (-27, -96)
# the outer hip: its rise in mm, the height of its centre and its half height; then where it takes over from the cheek
HIP, HIP_FADE = (68, -29, 79), (3, -23)
# height range over which the cleft closes into the back
CLEFT_FADE = (-38, 45)
# two shallow dents and a swell in depth: mm, x centre, x half width, height, half height
DIMPLES = ((-3.4, 44, 12, 98, 14), (-1.4, 96, 29, 31, 34), (2.8, 113, 34, 76, 27))
# the back of the thigh: where it starts, then a swell and a groove across it (mm, place from 0 to 1, half width)
LEG_FADE, THIGH_SWELL, THIGH_GROOVE = (-91, -170), (6, 0.43, 0.36), (1.5, 0.73, 0.24)
# how far the skin tucks up into the fold: mm at the midline, more toward the outside, and the x range of that
TUCK, TUCK_MORE, TUCK_SPAN = 8, 6, (0, 53)
# where the lower cheek is fuller (x range, then the height ranges above and below), and how it spreads and sags
CHEEK_X, CHEEK_TOP, CHEEK_BOTTOM = (62, 116), (-25, -86), (-130, -86)
CHEEK_SPREAD, CHEEK_SAG = 0.45, 0.5
# baked shade under the cheeks, close to the fold of the bust: the crease, and the thigh below it (mm from the crease)
CREASE_SHADE, UNDER_SHADE, UNDER_FADE = 0.48, 0.21, (34, 14)
CREASE_DROP, CREASE_WIDTH, UNDER_START = 12, 10, (-4, 6)
# more baked shade: between the thighs (strength, height, half height, half width), in the cleft (strength, height
# range, falloff in mm) and at the top of the inner thigh (strength, height range, half width)
THIGH_SHADE, CLEFT_SHADE, GROIN_SHADE = (0.30, -118, 38, 36), (0.83, (53, -32), 13), (0.89, (-80, -104), 7)
ENDS = -228, 228
HIP_ANGLE = np.pi + 0.32
SKIN_GRID, CLOTH_GRID = (84, 144), (82, 52)
# the page finds the bones by these names
JOINTS = ("root", "hip_L", "hip_R", "follow_L", "follow_R")
AXIS_X, AXIS_DEPTH = 0.079, 0.089
# bones in metres: the root's length, a hip bone's head height and its tail, and the follower's tail (depth, height)
ROOT_LENGTH, HIP_HEAD_Z, HIP_TAIL, FOLLOW_TAIL = 0.06, -0.006, (-0.138, -0.026), (-0.164, -0.044)
WAIST = 45
# the top hem climbs toward the sides: mm, and the power of the curve
WAIST_RISE, WAIST_CURVE = 27, 1.85
# bone weights. Half width of the band on the midline where weight passes from one side to the other
SIDE_BLEND = 33
# toward the outer hip the weight reaches further up and down: mm, and the x range over which it does
HIP_BLEND, HIP_BLEND_SPAN = 38, (103, 175)
# height ranges where the weight fades in from below and out under the waistband, and the depth range it grows over
WEIGHT_LOW, WEIGHT_HIGH, WEIGHT_DEPTH = (-168, -45), (WAIST - 2, -57), (0, 147)
# share of the weight left at the midline, what the outside adds, and the x range between
WEIGHT_MIDLINE = (0.62, 0.38, (0, 68))
# the follower's share of the weight, and where it holds: x, depth and height ranges
FOLLOW, FOLLOW_X, FOLLOW_DEPTH, FOLLOW_Z = 0.82, (33, 76), (75, 157), (57, -35)
PANEL = 0.80
PANEL_ANGLE = np.arccos(1 - 2 * PANEL)
CENTRE_DIP, DIP_WIDTH = 7, 13
DIP_FADE = (-104, -45, -23, 39)
# the cloth between the legs is pulled up: mm, the height range, and its half width
GUSSET_LIFT, GUSSET_RISE, GUSSET_WIDTH = 17, (-92, -127), 36
# the waistband presses in: mm and half height, the angles past the panel edge it fades over, where it pulls sideways
WAISTBAND, WAISTBAND_EDGE, WAISTBAND_PULL = (1.25, 7), (0.045, -0.02), (0.44, 1)
# how the knit settles onto the skin beside its stretched centre: least and extra blend in mm, height and x ranges
DRAPE_BLEND, DRAPE_MORE, DRAPE_Z, DRAPE_X = 4, 9, (-36, -84), (38, 10)
DRAPE_SIDE = (1.0, 0.63)
# rows of the panel crowd toward both hems by this much
ROW_GATHER = 0.64
# the cloth: flat across the midline over this x range, its rise off the skin in mm, more in the rolled hem, and how
# far the two hems turn back in
SEAM_FLAT, CLOTH_RISE, ROLL_RISE, HEM_TUCK = (0, 8), 1.6, 0.85, 1.15
# gathers from the side ties: distance from the top hem in mm, slope and length of each
PLEATS = ((4, 0.15, 34), (8, 0.30, 45), (11, 0.53, 29))
# their run along the hem in mm per radian, width (mm, growth along the run), rise in mm and fade at the hem
PLEAT_RUN, PLEAT_WIDTH, PLEAT_RISE, PLEAT_FADE = 105, (1.7, 0.045), 1.95, (1, 6)
# a cord's centre sits this far off the skin; the two steps (angle, height) measure the skin's normal
CORD_OFFSET, NORMAL_STEP = 1.85, (0.002, 0.2)
# points along a side cord, the heights where the two leave the panel, and how far inside its edge they start
TIE_POINTS, SIDE_CORDS, CORD_TUCK = 36, (61, 69), 0.015
# the band across the back: radius factor and rise in mm
BAND_RADIUS, BAND_RISE = 1.16, 7
KNOT_ANGLE, KNOT_HEIGHT = 2.75, 83
# js/cloth.js and js/christmas.js count the rings of a loose cord and of the stopper knot that holds the bell
TAIL_RINGS = 28
BELL_LENGTH, BELL_SPREAD, BELL_LIFT = 49, -0.54, 4
BELL_SEAT, BELL_STEP = (138, -126, 42), (1.55, 0.65, -1.05)
STOPPER = (1.23, 1.51, 1.30, 0.55)
# where along the bell cord it straightens into the ring, and the rings before the stopper its seat is counted from
SEAT_BLEND, SEAT_RING = (0.5, 0.78), 1.5
# the bow at each hip, in mm from KNOT_OFFSET off the skin: two loops and the knot, each with its radius factor
KNOT_OFFSET, BOW_TILT = (2, -3, 0), 0.11
BOW = (
    ([(0, 0, 0), (-6, -15, 8), (-15, -31, 15), (-19, -38, 11), (-16, -37, 6), (-8, -24, 3), (0, -2, -1)], 0.97),
    ([(0, 0, 0), (9, -5, 8), (23, -9, 10), (27, -9, 5), (23, -10, 1), (13, -8, 2), (0, 0, 0)], 0.98),
)
BOW_KNOT = ([(-4, -1, -1), (-3, -5, 3), (0, -6, 4), (4, -4, 0), (3, -4, -3), (0, -6, -4), (-4, -5, 0), (-1, -7, 3),
             (2, -7, -2)], 1.24)
# loose ends: the long one (mm, mm more on the left, swing in radians) and the short one opposite the bell
LONG_TAIL, SHORT_TAIL = (64, 4, 0.26), (47, -0.24)
# a loose end wavers (radians, rate along it), stands off the skin at its start and tip (mm), and swells before its
# tip (radius factor, extra, place from 0 to 1, half width)
TAIL_WAVE, TAIL_OUT, TAIL_BACK = (0.047, 7), (2.4, 2), (1, 5, 5)
TAIL_RADIUS, TAIL_SWELL = 0.98, (0.53, 0.93, 0.047)
LEG_LINE = np.array([
    [0, -119], [0.075, -114], [0.132, -92], [0.228, -45], [0.355, -7],
    [0.46, 16], [0.58, 35], [0.69, 48], [PANEL, 58],
])
# Height and depth of the stretched centre of the panel, in mm.
KNIT = np.array([
    [-124, 8], [-114, 32], [-105, 51], [-95, 78], [-85, 103], [-72, 125],
    [-56, 141], [-38, 151], [-20, 154], [0, 150], [17, 142], [34, 133],
    [48, 124], [77, 102],
])
HEM = bikini.HEM_WIDTH / MM
PANEL_THICKNESS = 0.002
# what the stills look at, in metres, and their lens
STILL_TARGET, STILL_LENS_MM = (0.0, -0.075, 0.0), 65.0


def bell(t):
    """Gaussian bump: 1 at 0, falling off over about one unit of t."""
    return np.exp(-t * t)


def profile(table, z):
    """The columns of a table after its first, interpolated smoothly at z along the first."""
    h, value = table[:, 0], table[:, 1:].T
    i = np.clip(np.searchsorted(h, z) - 1, 0, len(h) - 2)
    step = h[i + 1] - h[i]
    t = (z - h[i]) / step
    slope = np.gradient(value, h, axis=1)
    a, b = value[:, i], value[:, i + 1]
    tangents = (1 - t) * slope[:, i] - t * slope[:, i + 1]
    return a + (b - a) * t**2 * (3 - 2 * t) + step * t * (1 - t) * tangents


def edges(f):
    """Heights of the leg hem and the top hem of the panel at f, from 0 on the midline to PANEL at its side."""
    f = np.minimum(f, PANEL)
    low, = profile(LEG_LINE, f)
    return low, WAIST + WAIST_RISE * (f / PANEL)**WAIST_CURVE


def surface(theta, z, cloth):
    """Points (x, y, z) in mm and baked shade at angle theta round the figure and height z: skin, or the knit on it."""
    f = 0.5 * (1 - np.cos(theta))
    side = np.where(theta > np.pi, -1, 1)
    width, flank = profile(CONTOUR, z)
    # Start tangent to the midline and ease into the angle of the inner thigh.
    drop = np.maximum(LEG_START - z, 0)
    gap = 0 if cloth else THIGH_SLOPE * (np.hypot(drop, THIGH_BLEND) - THIGH_BLEND)
    x = gap + (width - gap) * f
    centre, base, medial = profile(BACK, z)
    _, high = edges(f)
    arch = ARCH * smooth(*ARCH_SPAN, x) + DROOP * np.maximum(x - DROOP_FROM, 0)**2
    seat_z = z - arch * smooth(*ARCH_RISE, z)
    rise, = profile(GLUTE, seat_z)
    # The fold ends before the outer hip, where the contour flows into the thigh.
    fold = smooth(FOLD_END, FOLD_START, x)
    hip, hip_z, hip_height = HIP
    lateral = hip * bell((z - hip_z) / hip_height)
    rise += (lateral - rise) * (1 - fold) * smooth(*HIP_FADE, z)
    inner = (x - gap) / (centre - gap)
    outer = np.maximum(0, (x - centre) / (width - centre))
    outer_curve = side * np.sqrt(np.maximum(0, 1 - outer**2))
    inner_curve = np.sqrt(np.maximum(0, 1 - np.maximum(0, 1 - inner)**2))
    inner_curve += (smooth(0, 1, inner) - inner_curve) * smooth(*CLEFT_FADE, z)
    depth = flank + (base + rise - flank) * outer_curve - medial * (1 - inner_curve)
    for amount, at_x, half_x, at_z, half_z in DIMPLES:
        depth += amount * bell((x - at_x) / half_x) * bell((z - at_z) / half_z)
    leg = smooth(*LEG_FADE, z)
    (swell, swell_at, swell_width), (groove, groove_at, groove_width) = THIGH_SWELL, THIGH_GROOVE
    depth += leg * (swell * bell((inner - swell_at) / swell_width) - groove * bell((inner - groove_at) / groove_width))
    tuck = (TUCK + TUCK_MORE * smooth(*TUCK_SPAN, x)) * fold * bell((seat_z - FOLD_HEIGHT) / FOLD_WIDTH)
    fullness = LOWER_CHEEK * smooth(*CHEEK_X, x) * smooth(*CHEEK_TOP, z) * smooth(*CHEEK_BOTTOM, z)
    depth += fullness * outer_curve
    x += CHEEK_SPREAD * fullness * outer**2
    height = z - tuck - CHEEK_SAG * fullness * outer_curve**2
    if cloth:
        height += GUSSET_LIFT * smooth(*GUSSET_RISE, z) * bell(x / GUSSET_WIDTH)
    top = high - z
    panel = smooth(PANEL_ANGLE + WAISTBAND_EDGE[0], PANEL_ANGLE + WAISTBAND_EDGE[1], theta)
    tension = WAISTBAND[0] * bell(top / WAISTBAND[1]) * panel
    depth -= tension * outer_curve
    x -= tension * smooth(*WAISTBAND_PULL, f)
    if cloth:
        # Hold the knit at the hem and let the skin support it over the two high points.
        middle, = profile(KNIT, z)
        crest, = profile(GLUTE, z)
        drape = middle + (base + crest - middle) * smooth(0, 1, inner)
        bottom, lower, upper, waist = DIP_FADE
        drape -= CENTRE_DIP * bell(x / DIP_WIDTH) * smooth(bottom, lower, z) * smooth(waist, upper, z)
        clearance = drape - depth
        blend = DRAPE_BLEND + DRAPE_MORE * smooth(*DRAPE_Z, z) * smooth(*DRAPE_X, x)
        lift = np.maximum(0, clearance) + np.maximum(0, blend - np.abs(clearance))**2 / (4 * blend)
        depth += lift * smooth(*DRAPE_SIDE, inner)
    below = FOLD_HEIGHT - CREASE_DROP - seat_z
    shade = 1 - CREASE_SHADE * fold * bell(below / CREASE_WIDTH)
    shade *= 1 - UNDER_SHADE * fold * smooth(*UNDER_START, below) * smooth(*UNDER_FADE, below)
    strength, at_z, half_z, half_x = THIGH_SHADE
    shade *= 1 - strength * bell((z - at_z) / half_z) * bell(x / half_x)
    strength, span, falloff = CLEFT_SHADE
    shade *= 1 - strength * smooth(*span, z) * np.exp(-(x + gap) / falloff)
    strength, span, half_x = GROIN_SHADE
    shade *= 1 - strength * smooth(*span, z) * bell(x / half_x)
    return np.stack((x, -depth, height), axis=-1), shade


def unit(v):
    """Vectors scaled to length 1 along the last axis."""
    return v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))


def weights(p):
    """Bone weights (N, 5) of points in mm, in the order of JOINTS."""
    x, depth, z = p[:, 0], -p[:, 1], p[:, 2]
    left = smooth(-SIDE_BLEND, SIDE_BLEND, x)
    # Fade the pull below the waistband so the back and ties stay on the root.
    blend = HIP_BLEND * smooth(*HIP_BLEND_SPAN, np.abs(x))
    anchored = smooth(WEIGHT_LOW[0], WEIGHT_LOW[1] + blend, z) * smooth(WEIGHT_HIGH[0], WEIGHT_HIGH[1] - blend, z)
    held, more, span = WEIGHT_MIDLINE
    movement = anchored * smooth(*WEIGHT_DEPTH, depth) * (held + more * smooth(*span, np.abs(x)))
    follow = FOLLOW * smooth(*FOLLOW_X, np.abs(x)) * smooth(*FOLLOW_DEPTH, depth) * smooth(*FOLLOW_Z, z)
    main, lag = movement * (1 - follow), movement * follow
    return np.stack([1 - movement, main * left, main * (1 - left), lag * left, lag * (1 - left)], axis=1)


def skeleton():
    """Armature object with a fixed root, a bone in each cheek and a follower on the end of each."""
    bones = [(JOINTS[0], (0, 0, 0), (0, 0, ROOT_LENGTH), None)]
    for i, side in enumerate((1, -1)):
        x = AXIS_X * side
        tail = (x, *HIP_TAIL)
        bones.append((JOINTS[i + 1], (x, -AXIS_DEPTH, HIP_HEAD_Z), tail, JOINTS[0]))
        bones.append((JOINTS[i + 3], tail, (x, *FOLLOW_TAIL), JOINTS[i + 1]))
    return shared.armature("hips", bones)


def cord_points(angle, height):
    """Centre line of a cord lying on the skin at the given angles and heights."""
    p = surface(angle, height, False)[0]
    du = surface(angle + NORMAL_STEP[0], height, False)[0] - p
    dv = surface(angle, height + NORMAL_STEP[1], False)[0] - p
    return p + CORD_OFFSET * unit(np.cross(du, dv))


def spline(points, steps=6):
    """A smooth line through the points, with this many steps between each two."""
    path = np.array(points, dtype=float)
    table = np.column_stack((np.arange(len(path)), path))
    sample = np.linspace(0, len(path) - 1, steps * (len(path) - 1) + 1)
    return profile(table, sample).T


def ties():
    """Every cord as a path in mm with its radius factors, and which of the paths are loose ends."""
    paths, radii, tails = [], [], []
    for side in (-1, 1):
        def add(path, radius=1):
            paths.append(path * [side, 1, 1])
            radii.append(np.broadcast_to(radius, (len(path),)))

        t = np.linspace(0, 1, TIE_POINTS)
        for edge in SIDE_CORDS:
            angle = PANEL_ANGLE - CORD_TUCK + (KNOT_ANGLE - PANEL_ANGLE + CORD_TUCK) * t
            add(cord_points(angle, edge + (KNOT_HEIGHT - edge) * t))
        add(cord_points(KNOT_ANGLE + t * (HIP_ANGLE - KNOT_ANGLE), KNOT_HEIGHT + BAND_RISE * t), BAND_RADIUS)
        knot = cord_points(np.array(KNOT_ANGLE), np.array(KNOT_HEIGHT)) + KNOT_OFFSET

        def loop(points, radius):
            line = spline(points)
            line[:, 2] += side * line[:, 0] * BOW_TILT
            add(knot + line, radius)

        for points, radius in BOW:
            loop(points, radius)
        end = np.linspace(0, 1, TAIL_RINGS)
        long = (LONG_TAIL[0] + LONG_TAIL[1] * side, LONG_TAIL[2], False)
        short = (BELL_LENGTH, BELL_SPREAD, True) if side > 0 else (*SHORT_TAIL, False)
        for length, spread, pendant in [long, short]:
            a = KNOT_ANGLE + spread * (1 - (1 - end)**2) + TAIL_WAVE[0] * np.sin(TAIL_WAVE[1] * end + side) * end
            tail = cord_points(a, KNOT_HEIGHT - end * length)
            tail[:, 0] += TAIL_OUT[0] * (1 - end)**3 + TAIL_OUT[1] * end**6
            tail[:, 1] -= TAIL_BACK[0] + TAIL_BACK[1] * (1 - end)**2 + TAIL_BACK[2] * end**6
            tails.append(len(paths))
            extra, place, half = TAIL_SWELL
            radius = TAIL_RADIUS + extra * bell((end - place) / half)
            if pendant:
                tail[:, 1] -= BELL_LIFT * np.sin(np.pi * end)**2
                # Keep the cord straight through the brass ring before it widens into the knot.
                offset = np.arange(TAIL_RINGS) - (TAIL_RINGS - len(STOPPER) - SEAT_RING)
                seat = BELL_SEAT + offset[:, None] * BELL_STEP
                tail += (seat - tail) * smooth(*SEAT_BLEND, end)[:, None]
                radius[:-len(STOPPER)] = TAIL_RADIUS
                radius[-len(STOPPER):] = STOPPER
            add(tail, radius)
        loop(*BOW_KNOT)
    return paths, radii, tails


def ring_order(paths):
    """The points of all paths in the order Blender stores their rings."""
    # Blender stores cap pairs in reverse order before the spline rings.
    return np.vstack([p[[-1, 0]] for p in reversed(paths)] + paths)


def dress(p, z, theta):
    """Lift the panel grid p off the skin, with its rolled hems and gathers; returns weave and trim coordinates."""
    flat = p.reshape(-1, 3)
    top = shared.nearest(flat, p[-1])[1].reshape(z.shape)
    rim = shared.nearest(flat, p[0])[1].reshape(z.shape)
    edge = np.minimum(top, rim)
    normal = unit(np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0)))
    normal[..., 0] *= smooth(*SEAM_FLAT, np.abs(p[..., 0]))
    roll = np.sin(np.pi * np.minimum(edge / HEM, 1))**2
    run = (PANEL_ANGLE - theta) * PLEAT_RUN
    pleats = np.zeros_like(run)
    for c, k, length in PLEATS:
        pleats += bell((top - c - k * run) / (PLEAT_WIDTH[0] + PLEAT_WIDTH[1] * run)) * bell(run / length)
    height = CLOTH_RISE + ROLL_RISE * roll + PLEAT_RISE * pleats * smooth(*PLEAT_FADE, edge)
    p += normal * height[..., None]
    p[[0, -1]] -= normal[[0, -1]] * HEM_TUCK
    across = shared.arc_length(p[-1])
    u = np.broadcast_to(across - across[-1] / 2, z.shape)
    uv = np.stack((u, z), axis=2) * MM
    trim = np.stack((edge, top, np.zeros_like(z)), axis=2)
    return uv, (trim * MM / [*bikini.TRIM_RANGE, 1]).clip(0, 1)


def skin(contacts):
    """The skin, shaded where the bikini touches it: vertices, quads, baked shade and bone weights."""
    cols, rows = SKIN_GRID
    t = np.linspace(-1, 1, 2 * cols + 1)
    t[cols] = 0
    t = np.insert(t * HIP_ANGLE, cols, -0.0)
    theta, v = np.meshgrid(np.abs(t), np.linspace(0, 1, rows + 1))
    z = ENDS[0] + v * (ENDS[1] - ENDS[0])
    p, shade = surface(theta, z, False)
    p[..., 0] = np.copysign(p[..., 0], t)
    shares = weights(p.reshape(-1, 3))
    shade = shade.ravel() * bikini.contact_shade(p.reshape(-1, 3) * MM, [path * MM for path in contacts])
    # The two halves share their midline above the legs and part below it.
    grid = np.arange(v.size).reshape(v.shape)
    joined = z[:, cols] >= LEG_START
    grid[joined, cols + 1] = grid[joined, cols]
    faces = np.delete(shared.quads(grid), cols, axis=1)
    return p.reshape(-1, 3), faces.reshape(-1, 4), shade, shares


def bottoms():
    """The panel: vertices, quads, weave, trim distances, simulation chart, bone weights and the two hems."""
    cols, rows = CLOTH_GRID
    t = np.linspace(-1, 1, 2 * cols + 1)
    t[cols] = 0
    # Even spacing across the panel avoids subpixel triangles along the centre.
    t = np.sign(t) * np.arccos(1 - 2 * PANEL * np.abs(t))
    theta, v = np.meshgrid(np.abs(t), np.linspace(0, 1, rows + 1))
    low, high = edges(0.5 * (1 - np.cos(theta)))
    v -= ROW_GATHER * np.sin(2 * np.pi * v) / (2 * np.pi)
    z = low + v * (high - low)
    p = surface(theta, z, True)[0]
    p[..., 0] = np.copysign(p[..., 0], t)
    under = surface(theta, z, False)[0]
    under[..., 0] *= np.sign(t)
    shares = weights(under.reshape(-1, 3))
    weave, trim = dress(p, z, theta)
    chart = np.stack((np.sign(t) * (1 - np.cos(theta)) / (4 * PANEL) + 0.5, 1 - v), axis=2)
    faces = shared.quads(np.arange(v.size).reshape(v.shape))
    return (p.reshape(-1, 3), faces.reshape(-1, 4), weave.reshape(-1, 2), trim.reshape(-1, 3), chart.reshape(-1, 2),
            shares, [p[0], p[-1]])


def rings(paths, tails):
    """The centre of every cord ring in mesh order, and its simulation chart: which loose end, and how far down it."""
    chart = [np.zeros((len(p), 2)) for p in paths]
    for strand, i in enumerate(tails, 1):
        chart[i][:, 0] = strand
        chart[i][:, 1] = 1 - np.linspace(0, 1, len(paths[i]))
    return ring_order(paths), ring_order(chart)
