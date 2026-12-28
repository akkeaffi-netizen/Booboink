"""Jiggle rig: a fixed root bone, a bone per breast with a tip bone on it, and the weights that bind meshes to them."""
import bpy
import numpy as np

from . import body, shared

# the page finds the breast bones and their tip bones by these names
BONES = ("root", "breast_L", "breast_R", "tip_L", "tip_R")
BONE_LENGTH = 0.05
# how far along the breast axis the tip bone starts
TIP_HEAD = 0.045
# half width of the band on the midline where weight passes from one side to the other
MIDLINE_BLEND = 0.008


def armature():
    """Armature object with a fixed root, one bone at each breast centre and a tip bone further along its axis."""
    back = (0.0, body.Y_BACK, 0.0)
    bones = [(BONES[0], back, (0.0, body.Y_BACK, BONE_LENGTH), None)]
    for name, tip_name, side in ((BONES[1], BONES[3], 1), (BONES[2], BONES[4], -1)):
        centre, axis = body.breast_centre(side), body.breast_axes(side)[0]
        bones.append((name, centre, centre + axis * BONE_LENGTH, BONES[0]))
        bones.append((tip_name, centre + axis * TIP_HEAD, centre + axis * (TIP_HEAD + BONE_LENGTH), name))
    return shared.armature("rig", bones)


def skin_weights(p):
    """Weights (N, 4) of points for the bones after the root, from where the skin under them sits."""
    # split at the midline, then shared with the tip bone by depth, so the tip bone moves nothing at the rim
    p = p - body.sdf(p)[:, None] * body.grad(p)
    left = shared.smoothstep(-MIDLINE_BLEND, MIDLINE_BLEND, p[:, 0])
    whole = [body.jiggle_weight(p, 1) * left, body.jiggle_weight(p, -1) * (1.0 - left)]
    tips = [w * body.tip_share(p, side) for w, side in zip(whole, (1, -1))]
    return np.stack([whole[0] - tips[0], whole[1] - tips[1], *tips], axis=1)


def string_weights(p, paths, free):
    """Weights of string vertices: each ring takes those of its path sample, so the tube keeps its section."""
    rows = []
    for i, path in enumerate(paths):
        w = skin_weights(path)
        # the free path hangs in the air and runs straight between its ends; the others follow the skin they lie on
        if i == free:
            s = shared.arc_length(path)
            w = w[0] + (w[-1] - w[0]) * (s / s[-1])[:, None]
            # between its ends it would hang on five bones, and the exported file allows a vertex four
            w = np.hstack([w[:, :2] + w[:, 2:], np.zeros_like(w[:, 2:])])
        rows.append(w)
    index, _ = shared.nearest(p, np.vstack(paths))
    return np.vstack(rows)[index]


def bind(ob, rig, paths=None, free=None):
    """Bind an object to the rig: skin and cloth follow the skin under them, strings follow their paths."""
    p = np.array([v.co for v in ob.data.vertices], dtype=np.float64)
    w = skin_weights(p) if paths is None else string_weights(p, paths, free)
    shared.bind(ob, rig, BONES, np.column_stack([1.0 - w.sum(axis=1), w]))
