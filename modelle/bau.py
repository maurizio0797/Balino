"""Baut die ANIMORA-Starter als GLB (Netz, Skelett, Animationen).
Aufruf: python3 bau.py [moosel glimmko tropfli]   Braucht: numpy scikit-image fast-simplification"""
import sys, os, json, struct
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
A = lambda *v: np.array(v, float)
PI, sin, cos = np.pi, np.sin, np.cos

# ---------- Farben ----------
def col(h):
    c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)])/255
    return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
def mix(a, b, t):
    t = np.asarray(t)[..., None] if np.ndim(t) else t
    return a*(1-t)+b*t
def step(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def wob(p, f, s=0.):
    x, y, z = (p*f).T
    return (sin(x+1.7*sin(y*.7+s)+s)*sin(y*1.1+1.3*sin(z*.8)+s*2)*sin(z+1.5*sin(x*.6)+s*3))

# ---------- Formen (Abstandsfelder) ----------
def rot(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = cos(rx), sin(rx), cos(ry), sin(ry), cos(rz), sin(rz)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]]) @ np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]) @ np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
def dell(p, c, r, R=None):
    q = p-A(*c)
    if R is not None: q = q@R
    r = A(*r); k0 = np.linalg.norm(q/r, axis=1); k1 = np.linalg.norm(q/r**2, axis=1)
    return k0*(k0-1)/np.maximum(k1, 1e-6)
def dcone(p, a, b, ra, rb):
    a, b = A(*a), A(*b); d = b-a
    h = np.clip((p-a)@d/(d@d), 0, 1)
    return np.linalg.norm(p-a-h[:, None]*d, axis=1)-(ra+(rb-ra)*h)
def smin(a, b, k):
    h = np.clip(.5+.5*(b-a)/k, 0, 1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a, b, k): return -smin(-a, -b, k)
def sm(k, *ds):
    r = ds[0]
    for d in ds[1:]: r = smin(r, d, k)
    return r
def spline(P, n):
    P = np.array(P, float); Q = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); out = []
    for u in np.linspace(0, len(P)-1-1e-9, n):
        i = int(u); t = u-i; a, b, c, d = Q[i:i+4]
        out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(out)
def grad(f, p, e=.004):
    g = np.stack([f(p+e*np.eye(3)[i])-f(p-e*np.eye(3)[i]) for i in range(3)], 1)
    return g/np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
def orient(V, F, N):
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    s = (np.cross(b-a, c-a)*N[F].sum(1)).sum(1) < 0
    F = F.copy(); F[s] = F[s][:, ::-1]; return F

class Modell:
    def __init__(s, name, bones):
        s.name = name; s.bones = bones; s.ix = {b[0]: i for i, b in enumerate(bones)}
        s.pos = A(*[b[2] for b in bones]); s.parts = {}; s.hull = []; s.f = None
    def add(s, V, N, F, C, W, mat='matt', hull=0):
        """W: Knochenname oder (N,Knochen)-Matrix"""
        if isinstance(W, str): w = np.zeros((len(V), len(s.bones))); w[:, s.ix[W]] = 1; W = w
        C = np.broadcast_to(C, V.shape); C = np.clip(C, 0, 1)
        s.parts.setdefault(mat, []).append((V, N, F, C, W))
        if hull: s.hull.append((V+N*hull, -N, F[:, ::-1], np.broadcast_to(s.ol, V.shape), W))
    def sdf(s, f, lo, hi, tris, color, W, h=.014, cuts=(), mat='matt', hull=.008, ao=None):
        lo, hi = A(*lo), A(*hi); n = np.ceil((hi-lo)/h).astype(int)+1
        ax = [lo[i]+h*np.arange(n[i]) for i in range(3)]
        G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
        V, F, _, _ = marching_cubes(f(G).reshape(n), 0, spacing=(h,)*3); V = V+lo
        if len(F) > tris: V, F = fs.simplify(V.astype(np.float32), F.astype(np.int32), target_reduction=1-tris/len(F), agg=3)
        V = V.astype(float)
        for _ in range(2): V = V-grad(f, V)*np.clip(f(V), -.02, .02)[:, None]
        F = orient(V, F, grad(f, V)); reg = np.zeros(len(F), int)
        for k, cut in enumerate(cuts): V, F, reg = split(V, F, reg, cut, k)
        # Farbgrenzen: Punkte je Bereich verdoppeln
        key = np.stack([F.ravel(), np.repeat(reg, 3)], 1); u, inv = np.unique(key, axis=0, return_inverse=True)
        V = V[u[:, 0]]; F = inv.reshape(-1, 3); rg = u[:, 1]; N = grad(f, V)
        C = color(V, N, rg); fa = ao or f; o = np.zeros(len(V))
        for d in (.04, .09, .16): o += np.clip(d-fa(V+N*d), 0, d)/d/3
        C = C*(1-.6*o)[:, None]*(.8+.2*step(-.6, .5, N[:, 1]))[:, None]
        s.add(V, N, F, C, W(V) if callable(W) else W, mat, hull)
    def skin(s, names, segs, k):
        """Weiche Gewichte nach Abstand zu Knochen-Strecken"""
        def w(V):
            D = np.stack([dcone(V, a, b, r, r2) for a, b, r, r2 in segs], 1); D = np.exp(-(D-D.min(1, keepdims=True))/k)
            top = np.sort(D, 1)[:, [-min(4, D.shape[1])]]; D = np.where(D < top, 0, D); W = np.zeros((len(V), len(s.bones)))
            for j, n in enumerate(names): W[:, s.ix[n]] += D[:, j]
            return W/W.sum(1, keepdims=True)
        return w
    # ---- einfache Teile ----
    def ball(s, c, r, color, W, R=None, seg=16, fn=None, **k):
        rg = max(6, seg*2//3); th = np.linspace(0, PI, rg+1); ph = np.arange(seg)/seg*2*PI
        U = [A(0, 1, 0)]+[A(sin(t)*cos(p), cos(t), sin(t)*sin(p)) for t in th[1:-1] for p in ph]+[A(0, -1, 0)]
        U = np.array(U); F = []
        for j in range(seg): F.append((0, 1+j, 1+(j+1) % seg))
        for i in range(rg-2):
            for j in range(seg):
                a, b = 1+i*seg+j, 1+i*seg+(j+1) % seg; F += [(a, a+seg, b), (b, a+seg, b+seg)]
        L = len(U)-1; o = 1+(rg-2)*seg
        for j in range(seg): F.append((L, o+(j+1) % seg, o+j))
        F = np.array(F); r = A(*r) if np.ndim(r) else A(r, r, r)
        V = fn(U) if fn else U*r
        if R is not None: V = V@R.T
        V = V+A(*c); a, b, d = V[F].transpose(1, 0, 2); fn_ = np.cross(b-a, d-a); N = np.zeros_like(V)
        for i in range(3): np.add.at(N, F[:, i], fn_)
        if (fn_*(V[F].mean(1)-V.mean(0))).sum() < 0: F = F[:, ::-1]; N = -N
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
        s.add(V, N, F, color(U) if callable(color) else color, W, **k)
    def blatt(s, c, L, B, bend, R, c1, c2, W, dick=.12, spitz=1.3, seg=16, **k):
        def fn(U):
            t = (U[:, 1]+1)/2; w = B*np.maximum(1-t, 0)**(.12*spitz)*(1.15-.35*t); y = t*L; z = U[:, 2]*B*dick+bend*t*t*L-abs(U[:, 0])**1.5*B*-.25*(1-t)
            return np.stack([U[:, 0]*w, y, z], 1)
        s.ball(c, 1, lambda U: mix(c1, c2, step(.12, .0, abs(U[:, 0]))*.8+.25*(U[:, 1] < -.5)), W, R, seg, fn, **k)
    def rohr(s, P, r, color, W, seg=8, **k):
        P = np.array(P); n = len(P); r = np.broadcast_to(r, n); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
        V, N = [], []
        for i in range(n):
            h = A(0, 0, 1) if abs(T[i][2]) < .8 else A(0, 1, 0); x = np.cross(T[i], h); x /= np.linalg.norm(x); y = np.cross(T[i], x)
            for j in range(seg): d = cos(j/seg*2*PI)*x+sin(j/seg*2*PI)*y; V.append(P[i]+d*r[i]); N.append(d)
        F = [t for i in range(n-1) for j in range(seg) for a, b in [(i*seg+j, i*seg+(j+1) % seg)] for t in [(a, b, a+seg), (b, b+seg, a+seg)]]
        for e, i in ((-1, 0), (1, n-1)):
            V.append(P[i]+T[i]*e*r[i]*.8); N.append(T[i]*e); m = len(V)-1; F += [(m, i*seg+j, i*seg+(j+1) % seg) for j in range(seg)]
        V, N = np.array(V), np.array(N); s.add(V, N, orient(V, np.array(F), N), color, W, **k)
    def auf(s, x, y, off=0., z0=1.2):
        """Punkt auf der Vorderseite des Körpers + Normale"""
        p = A([x, y, z0]).reshape(1, 3)
        for _ in range(80): p[:, 2] -= s.f(p)*.7
        n = grad(s.f, p)[0]; return p[0]+n*off, n
    def auge(s, x, y, r, iris, W, blick=(0, 0), hoch=1.12):
        p, n = s.auf(x, y); n = n+A(0, 0, .9); n /= np.linalg.norm(n)   # Blick leicht nach vorn
        ex = np.cross(A(0, 1, 0), n); ex /= np.linalg.norm(ex); ey = np.cross(n, ex); M = np.stack([ex, ey, n], 1); seg = 28
        wh, ir, dk = col('#ffffff'), col(iris), col('#120e1c')
        def ring(a, b, ca, cb, cx, cy, lift, sub=2):
            V, N, C, F = [], [], [], []
            for i in range(sub+1):
                q = a+(b-a)*i/sub
                for j in range(seg):
                    t = j/seg*2*PI; u, v = cx+q*cos(t), cy+q*sin(t)*1.; z = np.sqrt(max(0, 1-u*u-v*v)); V.append((u*r, v*r*hoch, (z*.38+lift)*r)); N.append((u, v, z*1.6+.05)); C.append(mix(ca, cb, (sin(t)*.5+.5)))
            for i in range(sub):
                for j in range(seg): e, f = i*seg+j, i*seg+(j+1) % seg; F += [(e, e+seg, f), (f, e+seg, f+seg)]
            V = np.array(V)@M.T+p-n*r*.1; N = np.array(N)@M.T; N /= np.linalg.norm(N, axis=1, keepdims=True)
            s.add(V, N, orient(V, np.array(F), N), np.array(C), W, 'glanz')
        bx, by = blick
        ring(.88, 1., dk, dk, 0, 0, .0); ring(0, .885, wh*.93, wh*.8, 0, 0, .0, 5)
        ring(0, .64, dk, dk, bx, by, .012, 3); ring(0, .585, ir*1.5, ir*.5, bx, by, .024, 3); ring(0, .36, dk, dk, bx, by, .036, 2)
        ring(0, .17, wh, wh, bx+.2, by+.25, .05, 1); ring(0, .08, wh, wh, bx-.2, by-.24, .05, 1)
    # ---- Ausgabe ----
    def save(s, path, anims, mats):
        buf = bytearray(); views, accs = [], []
        def acc(a, ct, ty, target=None, mm=False, norm=False):
            while len(buf) % 4: buf.append(0)
            b = a.tobytes(); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(b), **({'target': target} if target else {}))); buf.extend(b)
            d = dict(bufferView=len(views)-1, componentType=ct, count=len(a), type=ty)
            if norm: d['normalized'] = True
            if mm: d['min'] = np.atleast_1d(a.min(0)).tolist(); d['max'] = np.atleast_1d(a.max(0)).tolist()
            accs.append(d); return len(accs)-1
        def prim(ps, m):
            o = 0; X = [[], [], [], [], []]
            for V, N, F, C, W in ps:
                for l, a in zip(X, (V, N, F+o, C, W)): l.append(a)
                o += len(V)
            V, N, F, C, W = map(np.concatenate, X); J = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, J, 1); w /= w.sum(1, keepdims=True); J = np.where(w > 0, J, 0)
            C = np.concatenate([C, np.ones((len(C), 1))], 1); s.n += len(F)
            return dict(attributes=dict(POSITION=acc(V.astype('<f4'), 5126, 'VEC3', 34962, True), NORMAL=acc(N.astype('<f4'), 5126, 'VEC3', 34962),
                COLOR_0=acc((C*65535).round().astype('<u2'), 5123, 'VEC4', 34962, norm=True), JOINTS_0=acc(J.astype('u1'), 5121, 'VEC4', 34962), WEIGHTS_0=acc(w.astype('<f4'), 5126, 'VEC4', 34962)),
                indices=acc(F.astype('<u4').ravel(), 5125, 'SCALAR', 34963), material=m)
        s.n = 0; ms = []
        P = [prim(ps, i) for i, (m, ps) in enumerate(s.parts.items())]
        for m in s.parts:
            r = mats.get(m, .8); d = dict(name=m, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=r if r else 1))
            if not r: d['extensions'] = {'KHR_materials_unlit': {}}
            ms.append(d)
        s.main = s.n; H = [prim(s.hull, len(ms))]; ms.append(dict(name='kontur', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=1), extensions={'KHR_materials_unlit': {}}))
        nb = len(s.bones); nodes = []
        for i, (n, par, pos) in enumerate(s.bones):
            d = dict(name=n, translation=(A(*pos)-(s.pos[s.ix[par]] if par else 0)).tolist()); ch = [j for j, b in enumerate(s.bones) if b[1] == n]
            if ch: d['children'] = ch
            nodes.append(d)
        ib = np.tile(np.eye(4), (nb, 1, 1)); ib[:, 3, :3] = -s.pos      # spaltenweise
        nodes += [dict(name=s.name, mesh=0, skin=0), dict(name=s.name+'_Kontur', mesh=1, skin=0), dict(name=s.name+'_Modell', children=[0, nb, nb+1])]
        an = []
        for name, (dur, fn) in anims.items():
            k = int(round(dur*24))+1; T = np.linspace(0, dur, k); tr = {}
            for i, t in enumerate(T):
                for b, ch in fn(t/dur).items():
                    for c, v in ch.items(): tr.setdefault((b, c), {})[i] = v
            ti = acc(T.astype('<f4'), 5126, 'SCALAR', mm=True); S, Ch = [], []
            for (b, c), v in tr.items():
                base = {'r': (0, 0, 0), 't': (0, 0, 0), 's': (1, 1, 1)}[c]; a = np.array([v.get(i, base) for i in range(k)], float)
                if c == 'r':
                    q = []
                    for x, y, z in a/2:
                        cx, sx, cy, sy, cz, sz = cos(x), sin(x), cos(y), sin(y), cos(z), sin(z)
                        q.append((sx*cy*cz-cx*sy*sz, cx*sy*cz+sx*cy*sz, cx*cy*sz-sx*sy*cz, cx*cy*cz+sx*sy*sz))
                    a = np.array(q)
                if c == 't': a = a+np.array(nodes[s.ix[b]]['translation'])
                S.append(dict(input=ti, output=acc(a.astype('<f4'), 5126, 'VEC4' if c == 'r' else 'VEC3'), interpolation='LINEAR'))
                Ch.append(dict(sampler=len(S)-1, target=dict(node=s.ix[b], path={'r': 'rotation', 't': 'translation', 's': 'scale'}[c])))
            an.append(dict(name=name, samplers=S, channels=Ch))
        g = dict(asset=dict(version='2.0', generator='ANIMORA bau.py'), extensionsUsed=['KHR_materials_unlit'], scene=0, scenes=[dict(nodes=[nb+2])], nodes=nodes,
                 meshes=[dict(name=s.name, primitives=P), dict(name='Kontur', primitives=H)], materials=ms, animations=an)
        g['skins'] = [dict(joints=list(range(nb)), skeleton=0, inverseBindMatrices=acc(ib.astype('<f4').reshape(nb, 16), 5126, 'MAT4'))]
        g.update(accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(buf)+(-len(buf) % 4))])
        j = json.dumps(g, separators=(',', ':')).encode(); j += b' '*(-len(j) % 4); buf.extend(b'\0'*(-len(buf) % 4))
        open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(j)+len(buf))+struct.pack('<II', len(j), 0x4E4F534A)+j+struct.pack('<II', len(buf), 0x004E4942)+buf)
        print(f'{s.name}: {s.main} Dreiecke + {s.n-s.main} Kontur, {nb} Knochen, {os.path.getsize(path)//1024} KB, {list(anims)}')

def split(V, F, reg, cut, k):
    """Schneidet das Netz exakt an der Linie cut=0 -> scharfe Farbkanten"""
    d = cut(V); d = np.where(abs(d) < 1e-5, 1e-5, d); V = list(V); ed = {}; NF, NR = [], []
    def m(a, b):
        e = (min(a, b), max(a, b))
        if e not in ed: t = d[a]/(d[a]-d[b]); V.append(V[a]+(V[b]-V[a])*t); ed[e] = len(V)-1
        return ed[e]
    for f, r in zip(F, reg):
        i = [d[x] < 0 for x in f]; n = sum(i); b = 1 << k
        if n in (0, 3): NF.append(tuple(f)); NR.append(r | (b if n else 0)); continue
        o = i.index(n == 1); a, p, q = f[o], f[(o+1) % 3], f[(o+2) % 3]; x, y = m(a, p), m(a, q); one = b if n == 1 else 0
        NF += [(a, x, y), (x, p, q), (x, q, y)]; NR += [r | one, r | (b-one), r | (b-one)]
    return np.array(V), np.array(NF), np.array(NR)

# ---------- gemeinsame Bewegungen ----------
W2 = 2*PI
def blink(t, a=.62, d=.035): return 1-.92*max(0, 1-abs(t-a)/d)
def eyes(v): return {'augeL': {'s': (1, v, 1)}, 'augeR': {'s': (1, v, 1)}}
def keys(t, *kv):
    for (a, x), (b, y) in zip(kv, kv[1:]):
        if t <= b: u = np.clip((t-a)/(b-a), 0, 1); u = u*u*(3-2*u); return np.array(x)*(1-u)+np.array(y)*u
    return np.array(kv[-1][1])
def blob_anims(extra):
    def sq(v): return (1-v*.5, 1+v, 1-v*.5)
    def idle(t):
        b = sin(W2*2*t); return {'koerper': {'s': sq(.025*b)}, 'oben': {'r': (0, 0, .035*sin(W2*t))}, **eyes(blink(t)), **extra(t, 1)}
    def walk(t):                       # hüpfen
        u = t*2 % 1; h = max(0, sin(PI*np.clip((u-.15)/.7, 0, 1))); s = keys(u, (0, -.13), (.18, .1), (.5, .02), (.8, .09), (1, -.13)); sd = 1 if t < .5 else -1
        return {'root': {'t': (0, .26*h, 0), 'r': (.1*cos(PI*u)*h, 0, sd*.07*h)}, 'koerper': {'s': sq(s)}, 'fussL': {'r': (.7*h, 0, 0)}, 'fussR': {'r': (.7*h, 0, 0)}, **eyes(1), **extra(t, 2)}
    def attack(t):
        z = keys(t, (0, 0), (.3, -.16), (.45, .62), (.55, .58), (1, 0)); r = keys(t, (0, 0), (.3, -.3), (.45, .42), (.6, .25), (1, 0)); s = keys(t, (0, 0), (.3, -.16), (.42, .14), (.52, -.12), (.7, .05), (1, 0))
        return {'root': {'t': (0, .22*max(0, sin(PI*np.clip((t-.3)/.25, 0, 1))), z), 'r': (r, 0, 0)}, 'koerper': {'s': sq(s)}, **eyes(keys(t, (0, 1), (.25, .6), (.6, .6), (1, 1))), **extra(t, 2)}
    def faint(t):
        s = keys(t, (0, 0), (.15, .08), (.45, -.3), (.6, -.24), (1, -.3)); z = keys(t, (0, 0), (.2, -.12), (.55, .16), (1, .12))
        return {'koerper': {'s': sq(s)}, 'oben': {'r': (keys(t, (0, 0), (.5, .22), (1, .2)), 0, z)}, **eyes(keys(t, (0, 1), (.2, 1), (.45, .08), (1, .08)))}
    return {'Idle': (3, idle), 'Walk': (1.2, walk), 'Attack': (1., attack), 'Faint': (1.4, faint)}

# ==================== MOOSEL ====================
def moosel(out):
    m = Modell('Moosel', [('root', None, (0, 0, 0)), ('koerper', 'root', (0, .04, 0)), ('oben', 'koerper', (0, .5, 0)), ('fussL', 'root', (.27, .1, .2)), ('fussR', 'root', (-.27, .1, .2)),
        ('augeL', 'oben', (.215, .5, .5)), ('augeR', 'oben', (-.215, .5, .5)), ('spross', 'oben', (0, .99, -.02)), ('blattL', 'spross', (.02, 1.07, -.02)), ('blattR', 'spross', (-.02, 1.07, -.02))])
    m.ol = col('#17351f'); c1, c2, c3 = col('#86d65c'), col('#3d9a45'), col('#ffd95e'); bell = col('#d6f5a4')
    def body(p):
        d = dell(p, (0, .5, 0), (.66, .52, .58)); return smax(smin(d, dell(p, (0, .3, .02), (.68, .3, .6)), .2), .07-p[:, 1], .12)
    feet = lambda p: np.minimum.reduce([dell(p, (x*.29, .075, z), (.17, .105, .2), rot(0, x*.3, 0)) for x in (1, -1) for z in (.33, -.3)])
    m.f = lambda p: smin(body(p), feet(p), .035)
    up = lambda V: np.stack([step(.2, .7, V[:, 1])], 1)[:, 0]
    def W(V):
        w = np.zeros((len(V), len(m.bones))); u = up(V); f = step(.03, -.03, feet(V)-body(V)*.6)*(V[:, 2] > 0)*step(.24, .12, V[:, 1])
        w[:, 2] = u*(1-f); w[:, 1] = (1-u)*(1-f); w[:, 3] = f*(V[:, 0] > 0); w[:, 4] = f*(V[:, 0] <= 0); return w
    def skin(V, N, r):
        C = mix(c1, bell, step(.5, .0, np.hypot(V[:, 0]/.42, (V[:, 1]-.24)/.3)-.55)*(V[:, 2] > 0)*.85); C = C*(1+.1*wob(V, 19)[:, None])
        C = mix(C, col('#4f9a3c'), step(.02, -.02, feet(V)-body(V)*.7)*.75)
        for x in (1, -1): C = mix(C, col('#f59a86'), step(.1, .02, np.linalg.norm((V-A(x*.41, .33, .43))*A(1, 1.5, 1), axis=1))*.75)
        return C
    m.sdf(m.f, (-.8, -.08, -.75), (.8, 1.1, .75), 6500, skin, W)
    def rand(p):                       # gezackter Moosrand
        a = np.arctan2(p[:, 0], p[:, 2]); k = a*14/W2; z = abs((k % 1)-.5)*2; f = step(1.5, .4, abs(a))
        return .36+.3*f+(.16+.03*sin(a*5))*(z-.5)
    def moos(p):
        d = body(p)-.05-.013*wob(p, 21)-.008*wob(p, 43, 2); return smax(d, (rand(p)-p[:, 1])*.62, .035)
    def mc(V, N, r):
        C = mix(c2*.75, c2*1.15, step(.35, 1., V[:, 1])); C = mix(C, col('#8fdc58'), np.clip(wob(V, 21)*.9+.12, 0, 1)*.75); return mix(C, col('#1f6a35'), step(.07, .0, V[:, 1]-rand(V))*.6)
    m.sdf(moos, (-.85, .05, -.8), (.85, 1.2, .8), 9000, mc, lambda V: W(np.maximum(V, A(-9, .3, -9))), h=.013, ao=lambda p: moos(p))
    for x, n in ((1, 'augeL'), (-1, 'augeR')): m.auge(x*.215, .475, .15, '#4fa32e', n, (-x*.07, .02))
    # Nase + Lächeln
    p, _ = m.auf(0, .4); m.ball(p, (.045, .032, .035), col('#4c8a35'), 'oben', seg=12, mat='glanz')
    u = np.linspace(-1, 1, 13); m.rohr([m.auf(x*.1, .305+.045*x*x, .002)[0] for x in u], .0115*(1-.5*abs(u)**3), col('#1f3d1c'), 'oben', 6)
    # Spross
    st = spline([(0, .98, -.02), (.012, 1.05, -.02), (0, 1.1, -.02)], 7); m.rohr(st, np.linspace(.034, .022, 7), col('#5aa53c'), 'spross', hull=.007)
    m.blatt((.0, 1.07, -.02), .4, .155, -.18, rot(.25, .35, -.95), col('#8fe35c'), col('#d2f79c'), 'blattL', hull=.008); m.blatt((0, 1.07, -.02), .34, .135, -.18, rot(.25, -.35, .85), col('#6fce4e'), col('#bdf08a'), 'blattR', hull=.008)
    m.ball((.21, 1.255, .045), .035, col('#c8f4ff'), 'blattL', seg=14, mat='glanz')
    # Blüten
    for (x, y, z), r in (((-.36, .86, .3), .075), ((.33, .9, .22), .06), ((.52, .72, .2), .055), ((-.1, .98, .3), .05), ((-.5, .68, -.2), .065), ((.25, .85, -.38), .07)):
        p = A([x, y, z]).reshape(1, 3)
        for _ in range(9): p = p-grad(moos, p)*moos(p)[:, None]
        n = grad(moos, p)[0]; e = np.cross(n, A(.3, 1, .2)); e /= np.linalg.norm(e); M = np.stack([e, n, np.cross(e, n)], 1); w = W(p)
        for i in range(5):
            a = i/5*W2; q = M@rot(0, -a, 0); m.ball(p[0]+q@A(r*.8, .012, 0), (r*.58, r*.2, r*.47), lambda U: mix(col('#ffb930'), c3, step(-.8, .3, U[:, 0])), 'oben', q@rot(0, 0, .3), 10, hull=.005)
        m.ball(p[0]+n*.02, (r*.36, r*.3, r*.36), col('#f07f2c'), 'oben', M, 10)
    ex = lambda t, k: {'spross': {'r': (.06*sin(W2*k*t+1), 0, .09*sin(W2*k*t))}, 'blattL': {'r': (0, 0, .13*k*sin(W2*2*t+.6))}, 'blattR': {'r': (0, 0, -.13*k*sin(W2*2*t+.6))}}
    m.save(out, blob_anims(ex), dict(matt=.85, glanz=.12))

# ==================== TROPFLI ====================
def tropfli(out):
    m = Modell('Tropfli', [('root', None, (0, 0, 0)), ('koerper', 'root', (0, .04, 0)), ('oben', 'koerper', (0, .5, 0)), ('fussL', 'root', (.2, .08, .12)), ('fussR', 'root', (-.2, .08, .12)),
        ('augeL', 'oben', (.2, .6, .47)), ('augeR', 'oben', (-.2, .6, .47)), ('spitze', 'oben', (0, .95, -.03)), ('flosse', 'koerper', (0, .52, -.42)), ('armL', 'koerper', (.5, .42, .08)), ('armR', 'koerper', (-.5, .42, .08)),
        ('blase1', 'root', (.3, 1.24, .02)), ('blase2', 'root', (.42, 1.42, -.04)), ('blase3', 'root', (-.44, 1.14, .05))])
    m.ol = col('#122a5c'); c1, c2 = col('#5cb2ff'), col('#2f78d8'); hell = col('#d4f6ff')
    P = spline([(0, .62, 0), (0, .9, -.01), (.0, 1.1, -.06), (.02, 1.28, -.18)], 9); R_ = np.array([.4, .33, .25, .185, .14, .1, .068, .042, .02])
    def body(p):
        d = dell(p, (0, .47, 0), (.54, .45, .5))
        for i in range(8): d = smin(d, dcone(p, P[i], P[i+1], R_[i], R_[i+1]), .1 if i < 3 else .03)
        return smax(d, .06-p[:, 1], .1)
    feet = lambda p: np.minimum(*[dell(p, (x*.22, .065, .16), (.155, .09, .23), rot(0, x*.35, 0)) for x in (1, -1)])
    mund = lambda p: smax(dell(p, (0, .4, .52), (.115, .105, .14)), (p[:, 1]-.425), .03)
    m.f = lambda p: smin(body(p), feet(p), .035)
    full = lambda p: smax(m.f(p), -mund(p), .018)
    def W(V):
        w = np.zeros((len(V), len(m.bones))); u = step(.2, .7, V[:, 1]); s = step(.92, 1.15, V[:, 1]); f = step(.03, -.03, feet(V)-body(V)*.6)*step(.24, .12, V[:, 1])
        w[:, 7] = s; w[:, 2] = u*(1-f)*(1-s); w[:, 1] = (1-u)*(1-f); w[:, 3] = f*(V[:, 0] > 0); w[:, 4] = f*(V[:, 0] <= 0); return w
    pts = [((.42, .72, .18), .075), ((.5, .52, .12), .05), ((.33, .86, .1), .042), ((-.4, .78, .1), .06), ((-.51, .55, -.05), .08), ((.44, .5, -.27), .09), ((-.3, .75, -.3), .07)]
    fleck = lambda p: np.min([np.linalg.norm(p-A(*c), axis=1)-r for c, r in pts], 0)
    bauch = lambda p: np.where(p[:, 2] > 0, (np.hypot(p[:, 0]/.34, (p[:, 1]-.24)/.27)-1)*.3, .3)+np.maximum(0, .03-feet(p))*9
    def skin(V, N, r):
        C = mix(c2, c1, step(.02, .55, V[:, 1])); C = mix(C, col('#a4dcff'), step(.85, 1.25, V[:, 1])*.8); C = mix(C, hell, ((r & 1) > 0)*.8); C = mix(C, hell, ((r & 2) > 0)*.62)
        C = mix(C, c2*.8, step(.02, -.02, feet(V)-body(V)*.7)*.8)
        for x in (1, -1): C = mix(C, col('#ff8fb0'), step(.1, .02, np.linalg.norm((V-A(x*.36, .42, .38))*A(1, 1.5, 1), axis=1))*.7)
        return mix(C, col('#5a1030'), ((r & 4) > 0)*1.)
    m.sdf(full, (-.7, -.08, -.65), (.7, 1.4, .65), 9500, skin, W, h=.012, cuts=(bauch, fleck, lambda p: mund(p)-.007), mat='nass', ao=m.f)
    m.ball((0, .335, .435), (.075, .045, .06), col('#ff7a90'), 'oben', seg=14, mat='nass')
    for x, n in ((1, 'augeL'), (-1, 'augeR')): m.auge(x*.195, .585, .148, '#2f7be0', n, (-x*.06, .03))
    # Flossen: Rücken + Arme, mit Strahlen
    def flosse(c, L, B, M, W, zack=3):
        def fn(U):
            t = (U[:, 1]+1)/2; x = U[:, 0]; w = B*(.28+.85*t**.8); y = t*L*(1+.12*cos(x*PI*zack)*t-.22*(1-abs(x))*t); return np.stack([x*w, y, U[:, 2]*.028*(1.3-t)+.012*cos(x*PI*zack)*t], 1)
        m.ball(c, 1, lambda U: mix(mix(c2*.75, col('#74c4ff'), (U[:, 1]+1)/2), hell, step(.3, 1., cos(U[:, 0]*PI*zack))*.55), W, M, 26, fn, mat='nass', hull=.008)
    flosse((0, .55, -.42), .46, .3, rot(-1.05, 0, 0)@rot(0, PI/2, 0), 'flosse', 4)
    for x, n in ((1, 'armL'), (-1, 'armR')): flosse((x*.49, .42, .1), .26, .12, rot(0, 0, -x*1.95)@rot(0, x*.5, 0), n)
    for i, (c, r) in enumerate((((.3, 1.24, .02), .062), ((.42, 1.42, -.04), .04), ((-.44, 1.14, .05), .045))): m.ball(c, r, lambda U: mix(col('#8fd4ff'), col('#f2fcff'), step(-.6, .7, U[:, 1])), f'blase{i+1}', seg=16, mat='nass', hull=.005)
    def ex(t, k):
        d = {'spitze': {'r': (.12*sin(W2*k*t+.5), 0, .14*sin(W2*k*t))}, 'flosse': {'r': (0, .22*sin(W2*2*t), 0)}, 'armL': {'r': (0, 0, .28*sin(W2*2*t))}, 'armR': {'r': (0, 0, -.28*sin(W2*2*t))}}
        for i in range(3): d[f'blase{i+1}'] = {'t': (.03*sin(W2*t+i*2), .06*sin(W2*t+i*2.1), 0)}
        return d
    m.save(out, blob_anims(ex), dict(matt=.6, nass=.2, glanz=.1))

# ==================== GLIMMKO ====================
def glimmko(out):
    B = [('root', None, (0, 0, 0)), ('huefte', 'root', (0, .4, -.24)), ('brust', 'huefte', (0, .42, .1)), ('kopf', 'brust', (0, .62, .22)), ('ohrL', 'kopf', (.17, 1.03, .22)), ('ohrR', 'kopf', (-.17, 1.03, .22)), ('augeL', 'kopf', (.145, .8, .5)), ('augeR', 'kopf', (-.145, .8, .5)), ('tolle', 'kopf', (0, 1.08, .3))]
    for n, x, z, p in (('vL', .13, .18, 'brust'), ('vR', -.13, .18, 'brust'), ('hL', .15, -.27, 'huefte'), ('hR', -.15, -.27, 'huefte')): B += [(n+'1', p, (x, .34, z)), (n+'2', n+'1', (x, .17, z-(.03 if n[0] == 'h' else 0)))]
    T = [(0, .44, -.36), (0, .4, -.56), (0, .5, -.76), (0, .72, -.85), (0, .93, -.8)]
    for i in range(4): B.append((f'schweif{i+1}', f'schweif{i}' if i else 'huefte', T[i]))
    B.append(('flamme', 'schweif4', T[4])); m = Modell('Glimmko', B); m.ol = col('#4a1c10')
    c1, dk, cr = col('#ff8a42'), col('#a8381f'), col('#fff0d4'); TS = spline(T, 17); TR = np.interp(np.linspace(0, 1, 17), [0, .3, .65, .9, 1], [.065, .1, .125, .1, .075])
    legs = [(n, x, z) for n, x, z in (('vL', .13, .18), ('vR', -.13, .18), ('hL', .15, -.27), ('hR', -.15, -.27))]
    def pfote(p): return np.min([dell(p, (x, .055, z+.035), (.082, .062, .108)) for _, x, z in legs], 0)
    schw = lambda p: np.min([dcone(p, TS[i], TS[i+1], TR[i], TR[i+1]) for i in range(16)], 0)
    def body(p):
        d = sm(.09, dell(p, (0, .42, .1), (.2, .2, .22)), dell(p, (0, .41, -.2), (.195, .185, .24)), dcone(p, (0, .48, .14), (0, .66, .2), .15, .12))
        for n, x, z in legs:
            b = n[0] == 'h'; k = z-.03 if b else z
            if b: d = smin(d, dell(p, (x*1.02, .32, z), (.095, .15, .135)), .05)
            d = smin(d, sm(.03, dcone(p, (x, .32, z), (x, .17, k), .088, .062), dcone(p, (x, .17, k), (x, .06, z), .062, .06)), .05)
        return smax(sm(.045, d, pfote(p), schw(p)), .006-p[:, 1], .02)
    seg = [((0, .4, -.3), (0, .42, -.08), .17, .17), ((0, .42, .06), (0, .62, .2), .17, .13)]; nm = ['huefte', 'brust']
    for n, x, z in legs: k = z-.03 if n[0] == 'h' else z; seg += [((x, .26, z), (x, .17, k), .07, .062), ((x, .14, k), (x, .05, z+.03), .06, .075)]; nm += [n+'1', n+'2']
    for i in range(4): seg.append((T[i] if i else (0, .43, -.44), T[i+1], (.06, .09, .12, .11)[i], (.09, .12, .11, .08)[i])); nm.append(f'schweif{i+1}')
    tip = lambda p: np.where(p[:, 2] < -.6, .755+.035*sin(np.arctan2(p[:, 0], p[:, 2]+.84)*5)-p[:, 1], .3)
    sock = lambda p: np.where(p[:, 2] > -.5, p[:, 1]-.115-.018*sin(np.arctan2(p[:, 0]-np.sign(p[:, 0])*.14, p[:, 2]-np.where(p[:, 2] > -.04, .18, -.27))*4), .3)
    bau = lambda p: np.where((p[:, 2] < .5) & (p[:, 1] > .2), np.hypot(p[:, 0]/.105, np.minimum(0, p[:, 2]-.24)/.1)*.1-.1, .3)
    def fell(V, N, r):
        C = mix(c1, col('#ffa95c'), step(.1, -.8, N[:, 1])*.6); C = mix(C, col('#e25f2a'), step(.45, 1, N[:, 1])*.55); C = C*(1+.07*wob(V*A(1, 1, .5), 30)[:, None])
        C = mix(C, col('#ffd873'), (r & 1) > 0); C = mix(C, dk, (r & 2) > 0); return mix(C, cr, (r & 4) > 0)
    m.sdf(body, (-.35, -.05, -1.05), (.35, 1.1, .45), 9000, fell, m.skin(nm, seg, .022), h=.01, cuts=(tip, sock, bau), hull=.007)
    # Kopf
    def kopf(p):
        d = sm(.09, dell(p, (0, .82, .25), (.31, .265, .27)), dell(p, (0, .73, .33), (.27, .16, .2)))
        return sm(.07, d, dcone(p, (0, .725, .46), (0, .73, .63), .115, .05))
    ohr = lambda p: np.minimum(*[smax(sm(.04, *[dcone(p, (x*.17, .98, .22), (x*.29, 1.36, .19), .125, .018)]), -dell(p, (x*.235, 1.13, .33), (.07, .19, .1), rot(0, 0, -x*.3)), .02) for x in (1, -1)])
    m.f = lambda p: smin(kopf(p), ohr(p), .035)
    maske = lambda p: smax(np.where(p[:, 2] > .1, p[:, 1]-(.735+.32*np.maximum(abs(p[:, 0])-.09, 0)-.035*np.maximum(0, p[:, 2]-.45)), .3), .22-p[:, 2]+.02*sin(p[:, 1]*70), .02)
    innen = lambda p: np.min([dell(p, (x*.235, 1.125, .33), (.078, .185, .11), rot(0, 0, -x*.3)) for x in (1, -1)], 0)
    osp = lambda p: 1.255+.02*sin(p[:, 0]*90)-p[:, 1]
    def kf(V, N, r):
        C = mix(c1, col('#ec6a2e'), step(.4, 1, N[:, 1])*.5)*(1+.06*wob(V, 30)[:, None]); C = mix(C, cr, (r & 1) > 0); C = mix(C, dk, (r & 4) > 0); C = mix(C, mix(col('#ffcf9c'), col('#f58a78'), step(1.2, 1., V[:, 1])), (r & 2) > 0)
        for x in (1, -1): C = mix(C, col('#ff7a5c'), step(.08, .01, np.linalg.norm((V-A(x*.235, .7, .44))*A(1, 1.4, 1), axis=1))*.55)
        return C
    def kw(V):
        w = np.zeros((len(V), len(B))); u = step(1.0, 1.1, V[:, 1])*step(.03, .1, abs(V[:, 0])); w[:, 3] = 1-u; w[:, 4] = u*(V[:, 0] > 0); w[:, 5] = u*(V[:, 0] <= 0); return w
    m.sdf(m.f, (-.42, .5, -.1), (.42, 1.42, .75), 9000, kf, kw, h=.01, cuts=(maske, innen, osp), hull=.007)
    for x, n in ((1, 'augeL'), (-1, 'augeR')): m.auge(x*.15, .835, .108, '#3f9ae0', n, (-x*.05, .02), 1.2)
    m.ball((0, .757, .668), (.04, .03, .032), col('#1c1420'), 'kopf', seg=14, mat='glanz')
    def unten(x, y):                   # Mundlinie an der Schnauze
        return m.auf(x, y, .001)[0]
    for x in (1, -1):
        u = np.linspace(0, 1, 9); m.rohr([unten(x*(.002+.082*t), .69-.026*sin(PI*min(1, t*1.15))+.012*t) for t in u], .0085*(1-.5*u**3), col('#4a1c10'), 'kopf', 6)
        m.rohr([unten(x*.045, .672)+A(0, .004, -.004), unten(x*.045, .672)+A(0, -.018, .004), unten(x*.045, .672)+A(0, -.036, 0)], [.012, .008, .001], col('#ffffff'), 'kopf', 6, mat='glanz')
    # Zotteln: Brustfell und Wangen
    def zottel(a, b, r, c, w): a, b = A(*a), A(*b); mi = (a+b)/2+A(0, -.012, .025); m.rohr(spline([a, mi, b], 7), r*np.array([.8, 1, .95, .8, .55, .3, .04]), c, w, 8, hull=.006)
    for x, y, l, r in ((0, .53, .2, .07), (.085, .55, .17, .06), (-.085, .55, .17, .06), (.15, .58, .13, .05), (-.15, .58, .13, .05)): zottel((x, y+.02, .27-abs(x)*.35), (x*1.55, y-l, .37-abs(x)*.5), r, cr, 'brust')
    for x in (1, -1):
        for i in range(2): zottel((x*.24, .74-i*.06, .24), (x*(.395-i*.03), .69-i*.085, .16), .055, cr, 'kopf')
    # Flammen
    def flamme(c, H, r, lean, W, tief, cs=('#fff7b8', '#ffc02e', '#f4501e')):
        a, b, d = map(col, cs)
        def fn(U):
            t = (U[:, 1]+1)/2; w = r*1.45*np.clip(1-t, 0, 1)**.42*(.75+.6*t*(1-t)); return np.stack([U[:, 0]*w+lean[0]*t**1.6*H+.05*H*sin(t*6), t*H, U[:, 2]*w+lean[1]*t**1.6*H], 1)
        m.ball(c, 1, lambda U: mix(mix(a, b, step(.02, .4, (U[:, 1]+1)/2)), d, step(.35, .95, (U[:, 1]+1)/2)), W, None, 14, fn, mat=tief)
    x, y, z = T[4]; flamme((x, y-.03, z), .46, .125, (.05, -.12), 'flamme', 'feuer')
    for i in range(5): a = i/5*W2+.4; flamme((x+.06*cos(a), y-.02, z+.06*sin(a)), .24+.05*(i % 2), .068, (.4*cos(a), .4*sin(a)), 'flamme', 'feuer')
    for (dx, dz, h) in ((.13, .02, .035), (-.1, -.08, .028), (.02, .1, .022)): m.ball((x+dx, y+.4+h*3, z+dz), h*.7, col('#ffd24a'), 'flamme', rot(.6, .5, .3), 6, mat='feuer')
    for dx, h, l in ((0, .2, 0), (.06, .14, .5), (-.06, .14, -.5)): flamme((dx, 1.045, .3), h, .042, (l, .25), 'tolle', 'feuer', ('#e2431c', '#ff7a24', '#ffd04a'))
    # Bewegungen
    fl = lambda t, k: {'flamme': {'s': (1+.07*sin(W2*k*t), 1+.14*sin(W2*k*t+1)+.06*sin(W2*2*k*t), 1+.07*sin(W2*k*t+2)), 'r': (.1*sin(W2*k*t+.5), 0, .1*sin(W2*k*t))}, 'tolle': {'s': (1, 1+.12*sin(W2*k*t+2), 1)}}
    tail = lambda t, k, a: {f'schweif{i+1}': {'r': (.04*sin(W2*k*2*t-i*.6), a*sin(W2*k*t-i*.7), 0)} for i in range(4)}
    def idle(t):
        b = sin(W2*2*t); tw = max(0, 1-abs(t-.35)/.04)
        return {'brust': {'r': (.02*b, 0, 0), 's': (1+.012*b, 1+.018*b, 1)}, 'kopf': {'r': (-.03*b, .16*sin(W2*t), .07*sin(W2*t+.8))}, 'ohrL': {'r': (0, 0, -.35*tw)}, 'ohrR': {'r': (0, 0, .06*b)}, **tail(t, 1, .16), **fl(t, 6), **eyes(blink(t))}
    def walk(t):
        d = {'root': {'t': (0, .022*abs(sin(W2*t))+.0, 0)}, 'huefte': {'r': (0, .06*sin(W2*t), .04*sin(W2*t))}, 'brust': {'r': (0, -.09*sin(W2*t), -.05*sin(W2*t))}, 'kopf': {'r': (.05*sin(W2*2*t), .04*sin(W2*t), 0)}}
        for n, ph in (('vL', 0), ('hR', .08), ('vR', .5), ('hL', .58)): a = W2*(t+ph); d[n+'1'] = {'r': (.55*sin(a), 0, 0)}; d[n+'2'] = {'r': (.75*max(0, cos(a)), 0, 0)}
        return {**d, **tail(t, 1, .14), **fl(t, 2), **eyes(1), 'ohrL': {'r': (-.1*sin(W2*2*t), 0, 0)}, 'ohrR': {'r': (-.1*sin(W2*2*t), 0, 0)}}
    def attack(t):
        z = keys(t, (0, 0), (.3, -.14), (.46, .6), (.56, .58), (1, 0)); r = keys(t, (0, 0), (.3, .16), (.44, -.3), (.56, .12), (1, 0)); h = .24*max(0, sin(PI*np.clip((t-.3)/.24, 0, 1))); v = keys(t, (0, 0), (.3, .3), (.44, -1.1), (.56, .15), (1, 0)); hi = keys(t, (0, 0), (.3, -.25), (.44, .9), (.56, -.1), (1, 0))
        d = {'root': {'t': (0, h, z), 'r': (r, 0, 0)}, 'kopf': {'r': (keys(t, (0, 0), (.3, -.22), (.46, .4), (.6, .1), (1, 0)), 0, 0)}, 'ohrL': {'r': (keys(t, (0, 0), (.3, -.5), (.6, -.5), (1, 0)), 0, 0)}, 'ohrR': {'r': (keys(t, (0, 0), (.3, -.5), (.6, -.5), (1, 0)), 0, 0)}}
        for n in ('vL', 'vR'): d[n+'1'] = {'r': (v, 0, 0)}
        for n in ('hL', 'hR'): d[n+'1'] = {'r': (hi, 0, 0)}
        f = fl(t, 4); g = keys(t, (0, 1), (.3, 1.2), (.46, 1.9), (.65, 1.5), (1, 1)); f['flamme']['s'] = tuple(np.array(f['flamme']['s'])*g); return {**d, **tail(t, 1, .1), **f, **eyes(keys(t, (0, 1), (.25, .6), (.6, .6), (1, 1)))}
    def faint(t):
        k = keys(t, (0, 0), (.15, 0), (.6, 1), (1, 1)); d = {'root': {'t': (0, -.17*k, 0)}, 'huefte': {'r': (0, 0, .06*k)}, 'kopf': {'r': (.42*k, .1*k, .24*k), 't': (0, -.07*k, .05*k)}, 'ohrL': {'r': (-.2*k, 0, -.6*k)}, 'ohrR': {'r': (-.2*k, 0, .6*k)}}
        for n in ('vL', 'vR'): d[n+'1'] = {'r': (-1.3*k, 0, 0)}
        for n in ('hL', 'hR'): d[n+'1'] = {'r': (1.25*k, 0, 0)}
        for i in range(4): d[f'schweif{i+1}'] = {'r': (-.28*k, 0, 0)}
        g = 1-.62*k; return {**d, 'flamme': {'s': (g, g, g)}, **eyes(keys(t, (0, 1), (.2, 1), (.5, .08), (1, .08)))}
    m.save(out, {'Idle': (3, idle), 'Walk': (.8, walk), 'Attack': (1., attack), 'Faint': (1.4, faint)}, dict(matt=.8, glanz=.12, feuer=0))

if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    for n in sys.argv[1:] or ['moosel', 'glimmko', 'tropfli']: globals()[n](n+'.glb')
