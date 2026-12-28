"""What every figure uses: smooth steps, nearest samples, grid quads, path lengths, and armatures with their weights."""
import bpy
import numpy as np

NEAREST_CHUNK = 4000


def smoothstep(e0, e1, x):
    """0 at e0 rising smoothly to 1 at e1 and level beyond both; e0 may be the larger."""
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def nearest(p, samples):
    """Index and distance of the nearest sample for each point, in chunks to keep memory flat."""
    index, dist = np.empty(len(p), dtype=np.int64), np.empty(len(p))
    for i in range(0, len(p), NEAREST_CHUNK):
        d = np.linalg.norm(p[i:i + NEAREST_CHUNK, None, :] - samples[None, :, :], axis=2)
        index[i:i + NEAREST_CHUNK], dist[i:i + NEAREST_CHUNK] = d.argmin(axis=1), d.min(axis=1)
    return index, dist


def quads(grid):
    """The quads between the points of an index grid, as (rows - 1, columns - 1, 4)."""
    return np.stack((grid[:-1, :-1], grid[:-1, 1:], grid[1:, 1:], grid[1:, :-1]), axis=-1)


def arc_length(path):
    """Distance along a polyline (N, 3) at each of its points, starting at 0."""
    return np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])


def armature(name, bones):
    """Armature object from rows of (name, head, tail, parent name or None), made in that order."""
    arm = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name, arm)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    for bone_name, head, tail, parent in bones:
        bone = arm.edit_bones.new(bone_name)
        bone.head, bone.tail = head, tail
        if parent:
            bone.parent = arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    return ob


def bind(ob, rig, names, shares):
    """Hang an object on an armature: shares (N, bones) holds the weight of every vertex on each named bone."""
    for name, values in zip(names, shares.T):
        group = ob.vertex_groups.new(name=name)
        for i in np.flatnonzero(values):
            group.add((int(i),), float(values[i]), "REPLACE")
    ob.parent = rig
    ob.modifiers.new("rig", "ARMATURE").object = rig
