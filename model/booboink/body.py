"""Bust, shoulders/underarms, and midriff with navel as a signed distance field in metres."""
import math

import numpy as np

VOXEL = 0.0025
BOUNDS = ((-0.26, 0.26), (-0.22, 0.055), (-0.24, 0.25))
Z_TOP, Z_BOTTOM, Y_BACK = 0.235, -0.225, 0.032
CUT_SLACK = 0.1

# z, half width, half depth, y centre of each torso section (midriff -> chest -> shoulders)
CHEST = np.array([
    (-0.24, 0.128, 0.092, -0.004),
    (-0.17, 0.118, 0.086, -0.005),
    (-0.10, 0.124, 0.089, -0.002),
    (-0.03, 0.136, 0.095, 0.004),
    (0.04, 0.144, 0.098, 0.011),
    (0.11, 0.152, 0.094, 0.019),
    (0.17, 0.178, 0.084, 0.025),
    (0.23, 0.205, 0.072, 0.030),
])
SECTION_POWER = 2.4
PROFILE_SMOOTH = 0.032

# Subtle raised arm / underarm shoulder extension
ARM_ORIGIN = (0.145, 0.012, 0.155)
ARM_DIR = (0.68, 0.06, 0.73)
ARM_RADIUS, ARM_LEN = 0.044, 0.135
ARM_BLEND = 0.036

# Navel dimple on the lower abdomen (-y front, x = 0)
NAVEL = (-0.155, 0.0062, 0.016, 0.013)

BREAST_X, BREAST_Z, BREAST_EMBED = 0.082, 0.0, 0.022
BREAST_RX, BREAST_RY, BREAST_RZ_TOP, BREAST_RZ_BOTTOM = 0.078, 0.078, 0.075, 0.064
BREAST_YAW = math.radians(8.0)
BREAST_DROOP, BREAST_SAG = 0.012, 0.005
BLEND_FOLD, BLEND_UPPER, BLEND_MEDIAL, BLEND_LATERAL = 0.012, 0.093, 0.36, 0.66
BLEND_RISE, BLEND_SPREAD, BLEND_FLANK = (-0.045, 0.065), (-0.01, 0.13), (0.10, 0.155)
UPPER_TAPER, TAPER_SPAN = 0.075, (0.0, 0.077)
FURROW = (0.003, 0.020, 0.0, -0.065)
FOSSA = (0.002, 0.028, -0.095, 0.032)

WEIGHT_FULL, WEIGHT_NONE = 0.75, 1.45
WEIGHT_NONE_LOW, WEIGHT_LOW_SPAN = 1.05, (-0.8, -0.2)
WEIGHT_DEPTH = (-0.07, -0.02)
TIP_DEPTH = (0.02, BREAST_RY)
OCCLUSION_STRENGTH = 0.7
OCCLUSION = ((0.004, 0.35), (0.010, 0.25), (0.020, 0.20), (0.035, 0.12), (0.050, 0.08))
NEAREST_CHUNK = 4000
PROJECT_ROUNDS = 6

_ZU = np.arange(CHEST[0, 0], CHEST[-1, 0] + 1e-9, 0.02)
_VU = np.stack([np.interp(_ZU, CHEST[:, 0], CHEST[:, i]) for i in (1, 2, 3)], axis=1)
_ARM_DIR = np.asarray(ARM_DIR, dtype=np.float64)
_ARM_DIR /= np.linalg.norm(_ARM_DIR)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b + (a - b) * h - k * h * (1.0 - h)


def profile(z):
    """Half width, half depth and y centre of the torso section at z."""
    z = np.asarray(z, dtype=np.float64)
    w = np.exp(-(((z[..., None] - _ZU) / PROFILE_SMOOTH) ** 2))
    return [(w * _VU[:, i]).sum(-1) / w.sum(-1) for i in range(3)]


def front(z):
    """y of the torso wall on the midline at height z."""
    _, b, yc = profile(z)
    return float(yc - b)


def wall(x, y, z):
    a, b, yc = profile(z)
    n = SECTION_POWER
    u, v = np.abs(x) / a, np.abs(y - yc) / b
    q = np.maximum((u ** n + v ** n) ** (1.0 / n), 1e-3)
    g = q ** (1.0 - n) * np.hypot(u ** (n - 1.0) / a, v ** (n - 1.0) / b) + 1e-9
    return np.maximum((q - 1.0) / g, -0.08)


def arm_capsule(x, y, z, side=1.0):
    """Signed distance to one raised shoulder/upper-arm capsule."""
    ox, oy, oz = ARM_ORIGIN
    px = side * x - ox
    py = y - oy
    pz = z - oz
    proj = np.clip(px * _ARM_DIR[0] + py * _ARM_DIR[1] + pz * _ARM_DIR[2], 0.0, ARM_LEN)
    cx = proj * _ARM_DIR[0]
    cy = proj * _ARM_DIR[1]
    cz = proj * _ARM_DIR[2]
    r_taper = ARM_RADIUS * (1.0 - 0.22 * (proj / ARM_LEN))
    return np.sqrt((px - cx) ** 2 + (py - cy) ** 2 + (pz - cz) ** 2) - r_taper


def breast_centre(side=1):
    return np.array([side * BREAST_X, front(BREAST_Z) + BREAST_EMBED, BREAST_Z])


def level_axes(side=1):
    """Level forward and outward unit vectors of one breast, before it hangs."""
    c, s = math.cos(BREAST_YAW), math.sin(BREAST_YAW)
    return np.array([side * s, -c, 0.0]), np.array([side * c, s, 0.0])


def breast_axes(side=1):
    """Forward (from the centre through the apex), outward and up unit vectors of one breast."""
    level, out = level_axes(side)
    fwd = level * BREAST_RY - np.array([0.0, 0.0, BREAST_DROOP + BREAST_SAG])
    fwd /= np.linalg.norm(fwd)
    return fwd, out, np.cross(fwd, out) * side


def breast(x, y, z):
    """Teardrop for the +x side: an ellipsoid with a longer upper half, sheared down toward the apex."""
    cx, cy, cz = breast_centre()
    fwd, out = level_axes()
    qr = (x - cx) * out[0] + (y - cy) * out[1]
    qf = (x - cx) * fwd[0] + (y - cy) * fwd[1]
    t = np.maximum(qf, 0.0) / BREAST_RY
    qu = (z - cz) + BREAST_DROOP * t + BREAST_SAG * t ** 2
    qf = qf * (1.0 + UPPER_TAPER * smoothstep(*TAPER_SPAN, qu))
    rz = np.where(qu > 0, BREAST_RZ_TOP, BREAST_RZ_BOTTOM)
    k0 = np.sqrt((qr / BREAST_RX) ** 2 + (qf / BREAST_RY) ** 2 + (qu / rz) ** 2)
    k1 = np.sqrt((qr / BREAST_RX ** 2) ** 2 + (qf / BREAST_RY ** 2) ** 2 + (qu / rz ** 2) ** 2) + 1e-9
    return k0 * (k0 - 1.0) / k1


def cut(x, y, z):
    """Distance past the planes that crop the patch: top, bottom and back."""
    return np.maximum(np.maximum(z - Z_TOP, Z_BOTTOM - z), y - Y_BACK)


def fields(x, y, z):
    """Distance fields by name: chest (torso wall) and full (torso + arms + navel + breasts)."""
    x, y, z = (np.asarray(v, dtype=np.float64) for v in (x, y, z))
    depth, width, start, full_at = FURROW
    dent = depth * np.exp(-((x / width) ** 2)) * smoothstep(start, full_at, z)
    f_depth, f_width, f_centre, f_height = FOSSA
    dent = dent + f_depth * np.exp(-((x / f_width) ** 2) - ((z - f_centre) / f_height) ** 2)

    nz, ndepth, nrx, nrz = NAVEL
    y_front = front(nz)
    navel_dent = ndepth * np.exp(-((x / nrx) ** 2) - ((z - nz) / nrz) ** 2) * smoothstep(0.035, 0.0, np.abs(y - y_front))

    torso = wall(x, y, z) + dent + navel_dent
    for s in (1.0, -1.0):
        torso = smin(torso, arm_capsule(x, y, z, s), ARM_BLEND)

    k = BLEND_FOLD + (BLEND_UPPER - BLEND_FOLD) * smoothstep(BREAST_Z + BLEND_RISE[0], BREAST_Z + BLEND_RISE[1], z)
    full = torso
    for s in (1.0, -1.0):
        across = BLEND_MEDIAL + (1.0 - BLEND_MEDIAL) * smoothstep(*BLEND_SPREAD, s * x)
        across = across * (1.0 + (BLEND_LATERAL - 1.0) * smoothstep(*BLEND_FLANK, s * x))
        full = smin(full, breast(s * x, y, z), k * across)
    crop = cut(x, y, z)
    return {"chest": np.maximum(torso, crop), "full": np.maximum(full, crop)}


def sdf(p, key="full"):
    """Distance of points (N, 3) to the named field."""
    return fields(p[:, 0], p[:, 1], p[:, 2])[key]


def grad(p, key="full", eps=5e-4):
    """Unit gradient of the named field at points (N, 3)."""
    g = np.empty_like(p)
    for i in range(3):
        e = np.zeros(3)
        e[i] = eps
        g[:, i] = sdf(p + e, key) - sdf(p - e, key)
    return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-12)


def jiggle_weight(p, side):
    """1 over the mound, fading out on the torso skin around it; zero on lower abdomen/arms."""
    d = p - breast_centre(side)
    fwd, out, up = breast_axes(side)
    qr, qf, qu = d @ out, d @ fwd, d @ up
    across, along = qr / BREAST_RX, qu / np.where(qu > 0, BREAST_RZ_TOP, BREAST_RZ_BOTTOM)
    rho = np.hypot(across, along)
    wide = smoothstep(*WEIGHT_LOW_SPAN, along / np.maximum(rho, 1e-9))
    none = WEIGHT_NONE_LOW + (WEIGHT_NONE - WEIGHT_NONE_LOW) * wide
    midriff_gate = smoothstep(-0.145, -0.085, p[:, 2])
    return smoothstep(none, WEIGHT_FULL, rho) * smoothstep(*WEIGHT_DEPTH, qf) * midriff_gate


def tip_share(p, side):
    """0 at the base of the mound rising to 1 at its apex."""
    return smoothstep(*TIP_DEPTH, (p - breast_centre(side)) @ breast_axes(side)[0])


def nearest(p, samples):
    """Index and distance of the nearest sample for each point, in chunks."""
    index, dist = np.empty(len(p), dtype=np.int64), np.empty(len(p))
    for i in range(0, len(p), NEAREST_CHUNK):
        d = np.linalg.norm(p[i:i + NEAREST_CHUNK, None, :] - samples[None, :, :], axis=2)
        index[i:i + NEAREST_CHUNK], dist[i:i + NEAREST_CHUNK] = d.argmin(axis=1), d.min(axis=1)
    return index, dist


def occlusion(p, n):
    """1 in the open, toward 0 in the fold, cleavage, underarms, and navel."""
    occ = np.zeros(len(p))
    for h, w in OCCLUSION:
        occ += w * np.clip((h - sdf(p + n * h)) / h - 0.05, 0.0, 1.0)
    return 1.0 - OCCLUSION_STRENGTH * occ


def project(p):
    """Points (N, 3) moved onto the surface."""
    p = np.array(p, dtype=np.float64)
    for _ in range(PROJECT_ROUNDS):
        p -= sdf(p)[:, None] * grad(p)
    return p


def mesh(voxel=VOXEL):
    """Quad mesh of the skin: vertices (N, 3) and quads (M, 4)."""
    import openvdb

    axes = [np.arange(lo + voxel / 2, hi, voxel) for lo, hi in BOUNDS]
    d = np.empty([len(a) for a in axes], dtype=np.float32)
    for i0 in range(0, len(axes[2]), 32):
        zs = axes[2][i0:i0 + 32]
        d[:, :, i0:i0 + 32] = fields(axes[0][:, None, None], axes[1][None, :, None], zs[None, None, :])["full"]
    band = 3.0 * voxel
    grid = openvdb.FloatGrid(band)
    grid.copyFromArray(np.ascontiguousarray(np.clip(d, -band, band)))
    grid.transform = openvdb.createLinearTransform(voxel)
    pts, quads = grid.convertToQuads(0.0)
    pts = project(pts.astype(np.float64) + np.array([a[0] for a in axes]))
    a, b, c = pts[quads[:, 0]], pts[quads[:, 1]], pts[quads[:, 2]]
    if np.einsum("ij,ij->i", a, np.cross(b, c)).sum() < 0:
        quads = quads[:, ::-1]
    on_cut = cut(pts[:, 0], pts[:, 1], pts[:, 2]) > -CUT_SLACK * voxel
    used, quads = np.unique(quads[~on_cut[quads].all(axis=1)], return_inverse=True)
    return pts[used], np.ascontiguousarray(quads.reshape(-1, 4))