# Bakes a lifelike female figure from the MakeHuman base mesh and targets
# (both released CC0 by the MakeHuman project, Sept 2020) into src/body-data.js.
#   python3 tools/mh_bake.py /path/base.obj /path/targets.npz
# Output: quantised positions (u16), normals (i8), a per-vertex material id (u8)
# and triangle indices (u16), base64 in a JS module (artifacts refuse .bin).
import sys, base64, json
import numpy as np

OBJ, NPZ = sys.argv[1], sys.argv[2]
OUT = sys.argv[3] if len(sys.argv) > 3 else 'src/body-data.js'

V, F, G = [], [], []
grp = None
for line in open(OBJ):
    if line.startswith('v '):
        V.append([float(t) for t in line.split()[1:4]])
    elif line.startswith('g '):
        grp = line.split()[1]
    elif line.startswith('f '):
        F.append([int(t.split('/')[0]) - 1 for t in line.split()[1:]])
        G.append(grp)
V = np.array(V, dtype=np.float64)

z = np.load(NPZ)
def add(name, w):
    global V
    if w == 0: return
    i = z['targets/' + name + '.index']; v = z['targets/' + name + '.vector'] * 1e-3
    V[i] += v * w

# 25-year-old woman, balanced ethnicity, a little more muscle and a little leaner than average
for eth in ('african', 'asian', 'caucasian'):
    add(f'macrodetails/{eth}-female-young', 1 / 3)
mus, wei = 0.25, 0.22   # share of max-muscle, share of min-weight
add('macrodetails/universal-female-young-maxmuscle-averageweight', mus * (1 - wei))
add('macrodetails/universal-female-young-averagemuscle-minweight', (1 - mus) * wei)
add('macrodetails/universal-female-young-maxmuscle-minweight', mus * wei)
add('macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions', 1.0)
add('breast/female-young-averagemuscle-averageweight-averagecup-maxfirmness', 0.35)

JG = {}
for f, g in zip(F, G):
    if g and g.startswith('joint-'): JG.setdefault(g[6:], set()).update(f)
J = {k: V[list(v)].mean(0) for k, v in JG.items()}

KEEP = {'body': 0, 'helper-l-eye': 4, 'helper-r-eye': 4}
faces, fmat = [], []
for f, g in zip(F, G):
    if g in KEEP:
        faces.append(f); fmat.append(KEEP[g])

used = sorted({i for f in faces for i in f})
remap = {o: n for n, o in enumerate(used)}
P = V[used] * 0.1  # decimetres -> metres
Jm = {k: v * 0.1 for k, v in J.items()}
P0 = P.copy()
mat = np.zeros(len(used), dtype=np.uint8)
for f, m in zip(faces, fmat):
    for i in f: mat[remap[i]] = max(mat[remap[i]], m)

# stand on the floor, centred, 1.68 m tall
body = mat == 0
off = np.array([-(P[body, 0].min() + P[body, 0].max()) / 2, -P[body, 1].min(), -(P[body, 2].min() + P[body, 2].max()) / 2])
P += off
sc = 1.68 / P[body, 1].max()
P *= sc
Jm = {k: (v + off) * sc for k, v in Jm.items()}

def smooth(e0, e1, t):
    t = np.clip((t - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

def seg_dist(P, A, B):
    ab = B - A; t = np.clip(((P - A) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - (A + t[:, None] * ab), axis=1)

def rotate_limb(P, pivot, axis, ang, w):
    axis = axis / np.linalg.norm(axis); c, s_ = np.cos(ang), np.sin(ang)
    K = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
    R = np.eye(3) + s_ * K + (1 - c) * K @ K
    rot = (P - pivot) @ R.T + pivot
    return P * (1 - w[:, None]) + rot * w[:, None], R

# relaxed standing pose: arms down from MakeHuman's A-pose, feet a little closer
ARM_TARGET = np.radians(float(sys.argv[4]) if len(sys.argv) > 4 else 13)
LEG_IN = np.radians(float(sys.argv[5]) if len(sys.argv) > 5 else 3.6)
for side, pre in ((1, 'l'), (-1, 'r')):
    S, E, Hd = Jm[pre + '-shoulder'], Jm[pre + '-elbow'], Jm[pre + '-hand']
    d = E - S
    cur = np.arctan2(abs(d[0]), -d[1])
    pivot = S + np.array([-side * 0.012, -0.01, 0])
    n = np.array([side * 0.94, -0.34, 0]); n /= np.linalg.norm(n)
    near = np.minimum(seg_dist(P, S, E) / 0.09, seg_dist(P, E, Hd + (Hd - E) * 1.3) / np.where(P[:, 1] < Hd[1] + 0.05, 0.14, 0.09))
    w = smooth(-0.03, 0.04, (P - pivot) @ n) * (near < 1) * (np.sign(P[:, 0]) == side)
    P, R = rotate_limb(P, pivot, np.array([0, 0, 1.0]), -side * (cur - ARM_TARGET), w)
    for k in ('elbow', 'hand', 'hand-2', 'hand-3'):
        if pre + '-' + k in Jm: Jm[pre + '-' + k] = (Jm[pre + '-' + k] - pivot) @ R.T + pivot
    # legs: rotate in about the hip joint
    Hp, K_, A_ = Jm[pre + '-upper-leg'], Jm[pre + '-knee'], Jm[pre + '-ankle']
    near = np.minimum.reduce([seg_dist(P, Hp, K_), seg_dist(P, K_, A_ + np.array([0, -0.08, 0.15])), seg_dist(P, K_, A_ + np.array([0, -0.08, -0.08]))])
    wl = smooth(0.0, 0.12, Hp[1] - P[:, 1]) * (near < 0.16) * smooth(-0.02, 0.03, side * P[:, 0])
    P, R = rotate_limb(P, Hp, np.array([0, 0, 1.0]), -side * LEG_IN, wl)
    for k in ('knee', 'ankle', 'foot-1', 'foot-2'):
        if pre + '-' + k in Jm: Jm[pre + '-' + k] = (Jm[pre + '-' + k] - Hp) @ R.T + Hp


# put the skeleton's depth where the anatomy layer expects it (pelvis at z = -0.01)
dz = -0.035 - Jm['pelvis'][2]
P[:, 2] += dz
for k in Jm: Jm[k] = Jm[k] + np.array([0, 0, dz])
P[:, 1] -= P[body, 1].min()
print('height', P[body, 1].max(), 'width', np.ptp(P[body, 0]), 'depth', np.ptp(P[body, 2]))
print({k: np.round(Jm[k], 3).tolist() for k in ('l-shoulder', 'l-elbow', 'l-hand', 'l-upper-leg', 'l-knee', 'l-ankle', 'neck', 'head', 'head-2', 'pelvis', 'l-clavicle')})

tris = []
for f in faces:
    g = [remap[i] for i in f]
    for k in range(1, len(g) - 1):
        tris.append([g[0], g[k], g[k + 1]])
T = np.array(tris, dtype=np.int64)

def normals(P, T):
    N = np.zeros_like(P)
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(N, T[:, k], fn)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)

N = normals(P, T)
# hair: the scalp of the body mesh, pushed out for a little volume
H = (Jm['head'] + Jm['head-2']) / 2 if 'head-2' in Jm else Jm['head']
dv = P - H; r = np.linalg.norm(dv, axis=1); du = dv / np.maximum(r[:, None], 1e-9)
scalp = body & (P[:, 1] > Jm['neck'][1] + 0.02) & (
    (du[:, 1] > 0.38) |
    ((du[:, 2] < -0.05) & (P[:, 1] > Jm['head'][1] - 0.035)) |
    ((du[:, 2] < 0.32) & (du[:, 1] > -0.06) & (np.abs(du[:, 0]) > 0.55))
)
scalp &= ~((du[:, 2] > 0.55) & (du[:, 1] < 0.45))
# a softer, lower front hairline
scalp |= body & (du[:, 2] > 0.2) & (P[:, 1] > Jm['head-2'][1] - 0.052) & (np.abs(P[:, 0]) < 0.075)
mat[scalp] = 3
# taper the volume to nothing at the hairline
edge = np.zeros(len(P), bool)
for k in range(3):
    a_, b_ = T[:, k], T[:, (k + 1) % 3]
    m_ = scalp[a_] != scalp[b_]; edge[a_[m_]] = True; edge[b_[m_]] = True
inner = scalp & ~edge
P[inner] += N[inner] * 0.004
N = normals(P, T)
hair_info = {'head': H.round(4).tolist()}
# clothing masks on the body (y up, +z front, metres)
x, y, zc = P[:, 0], P[:, 1], P[:, 2]
ax = np.abs(x)
# where the arms leave the torso: torso half-width by height
def torso_half(yy):
    return 0.115 + 0.04 * np.clip((yy - 1.05) / 0.3, 0, 1)
on_body = body
legs = on_body & (y < 0.985) & (y > 0.075)
# keep leggings off the hands hanging at hip level
legs &= ~((y > 0.62) & (ax > 0.19))
# sports bra: band under the bust to just over it, with straps
bra_band = on_body & (y > 1.13) & (y < 1.305) & (ax < torso_half(y) + 0.02)
straps = on_body & (y >= 1.305) & (y < 1.42) & (np.abs(ax - 0.075) < 0.017)
# scoop neckline at the front
front = zc > 0.02
bra = bra_band | straps
bra &= ~(front & (y > 1.27) & (ax < 0.055 + (1.305 - y).clip(0) * 0))
bra &= ~(front & (y > 1.255) & (ax < 0.03))
# eyes: dark iris on the front of each eyeball, sclera elsewhere
for side in (1, -1):
    e = (mat == 4) & (np.sign(x) == side)
    c = P[e].mean(0); d = P[e] - c; d /= np.linalg.norm(d, axis=1, keepdims=True)
    idx = np.where(e)[0]
    mat[idx[d[:, 2] > 0.80]] = 6
# lips
lip = on_body & (zc > 0.05) & (ax < 0.024) & (np.abs(y - 1.535) < 0.012)
print('verts', len(P), 'tris', len(T), 'legs', legs.sum(), 'scalp', scalp.sum())

lo, hi = P.min(0), P.max(0)
q = np.round((P - lo) / (hi - lo) * 65535).astype(np.uint16)
n8 = np.round(N * 127).astype(np.int8)
assert len(P) < 65536
buf = q.tobytes() + n8.tobytes() + mat.tobytes()
pad = (-len(buf)) % 2
buf += b'\0' * pad + T.astype(np.uint16).tobytes()
with open(OUT, 'w') as fh:
    fh.write('// Generated by tools/mh_bake.py from the CC0 MakeHuman base mesh. Do not edit.\n')
    fh.write(f'export const box = {json.dumps({"min": lo.round(5).tolist(), "max": hi.round(5).tolist()})};\n')
    fh.write(f'export const marks = ' + json.dumps({k: np.round(Jm[k], 4).tolist() for k in ('l-eye', 'r-eye', 'mouth', 'head', 'head-2')}) + f';\nexport const counts = {json.dumps({"verts": len(P), "tris": len(T), "pad": pad})};\n')
    fh.write('export const data = "' + base64.b64encode(buf).decode() + '";\n')
print('wrote', OUT)
