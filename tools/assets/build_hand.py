"""Cuts one gloved hand out of the MakeHuman base mesh (CC0) with a light finger rig. Writes public/assets/hand.glove.

Set MAKEHUMAN to a clone of https://github.com/makehumancommunity/makehuman (the inner makehuman/data folder is used).
Output frame: centimetres, wrist at the origin, fingers along -Y, back of the hand towards +X, thumb towards -Z. Left hand.
"""
import json, os, struct
import bpy, numpy as np
D = os.environ.get('MAKEHUMAN', 'makehuman') + '/makehuman/data/'; OUT = os.path.join(os.path.dirname(__file__), '../../public/assets/hand.glove')
V, F, g = [], [], ''
for l in open(D + '3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g = l.split()[1]
    elif l.startswith('f ') and g == 'body': F.append([int(t.split('/')[0]) - 1 for t in l.split()[1:]])
V = np.array(V) * 10; rig = json.load(open(D + 'rigs/default.mhskel')); W = json.load(open(D + 'rigs/default_weights.mhw'))['weights']
J = lambda b, e='head': V[rig['joints'][rig['bones'][b][e]]].mean(0)
fing = [f'finger{i}-{j}.L' for i in range(1, 6) for j in (1, 2, 3)]; names = ['wrist.L'] + fing; merge = {**{n: k for k, n in enumerate(names)}, **{f'metacarpal{i}.L': 0 for i in range(1, 5)}, 'lowerarm02.L': 0}
w = np.zeros((len(V), 16)); hand = np.zeros(len(V))
for b, k in merge.items():
    for i, x in W.get(b, []): w[i, k] += x; hand[i] += x * (b != 'lowerarm02.L')
keep = hand > .12; faces = [f for f in F if all(keep[i] for i in f)]
wrist = J('wrist.L'); down = J('finger3-1.L') - wrist; down /= np.linalg.norm(down); side = J('finger2-1.L') - J('finger5-1.L'); n = np.cross(side, down); n /= np.linalg.norm(n)
thumb = np.cross(down, n); M = np.stack([n, -down, thumb]);
if (J('finger1-2.L') - wrist) @ thumb > 0: M = np.stack([-n, -down, -thumb])
used = sorted({i for f in faces for i in f}); at = {v: k for k, v in enumerate(used)}
me = bpy.data.meshes.new('h'); me.from_pydata([tuple(M @ (V[i] - wrist)) for i in used], [], [[at[i] for i in f] for f in faces]); o = bpy.data.objects.new('h', me); bpy.context.scene.collection.objects.link(o)
for k, nme in enumerate(names):
    vg = o.vertex_groups.new(name=nme)
    for i in used:
        if w[i, k] > 0: vg.add([at[i]], float(w[i, k]), 'REPLACE')
s = o.modifiers.new('sm', 'CORRECTIVE_SMOOTH'); s.iterations = 3; s.factor = .4; s.use_only_smooth = True
s = o.modifiers.new('sub', 'SUBSURF'); s.levels = 1; s = o.modifiers.new('dis', 'DISPLACE'); s.strength = .13; s.mid_level = 0
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
P = np.array([v.co for v in e.vertices]); T = np.array([t.vertices for t in e.loop_triangles]); K = np.zeros((len(P), 16))
for i, v in enumerate(e.vertices):
    for gg in v.groups: K[i, gg.group] = gg.weight
if np.linalg.det(M) < 0: T = T[:, ::-1]
top = np.argsort(-K, 1)[:, :4]; tw = np.take_along_axis(K, top, 1); tw[tw.sum(1) == 0, 0] = 1; tw /= tw.sum(1, keepdims=True)
j = {'joints': [(M @ (J(n) - wrist)).round(4).tolist() for n in names], 'tips': [(M @ (J(f'finger{i}-3.L', 'tail') - wrist)).round(4).tolist() for i in range(1, 6)], 'vertices': len(P), 'indices': int(T.size)}
b = json.dumps(j).encode(); b += b' ' * (-len(b) % 4); pad = lambda x: x + b'\0' * (-len(x) % 4)
open(OUT, 'wb').write(struct.pack('<I', len(b)) + b + P.astype('<f4').tobytes() + T.astype('<u2').tobytes() + (b'' if T.size % 2 == 0 else b'\0\0') + pad(top.astype('u1').tobytes()) + (tw * 255).round().astype('u1').tobytes())
print(len(P), len(T), 'det', np.linalg.det(M), P.min(0).round(1), P.max(0).round(1), j['joints'][1], j['joints'][7], j['tips'][2])
