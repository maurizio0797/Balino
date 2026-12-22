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
        W = np.broadcast_to(W, (len(V), len(s.bones))); C = np.clip(np.broadcast_to(C, V.shape), 0, 1)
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
        q = (.75*o+.22*step(.3, -.8, N[:, 1]))[:, None]; C = np.maximum(C, .004)**(1+.75*q)*(1-.42*q)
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
    # ---- Gesicht: liegt genau auf der Haut ----
    def rahmen(s, x, y, vorn=.7):
        p, n = s.auf(x, y); n = n+A(0, 0, vorn); n /= np.linalg.norm(n); ex = np.cross(A(0, 1, 0), n); ex /= np.linalg.norm(ex); return p, np.stack([ex, np.cross(n, ex), n], 1)
    def bild(s, fr, O, color, lift, W, sub=4, mat='auge'):
        """Fläche mit Umriss O (n,2), auf die Haut projiziert"""
        p, M = fr; O = np.array(O, float); c = O.mean(0); k = len(O); U = [c]+[c+(o-c)*i/sub for i in range(1, sub+1) for o in O]; U = np.array(U)
        V = p+U@M[:, :2].T+M[:, 2]*.3
        for _ in range(60): V = V-np.clip(s.f(V), -.05, .08)[:, None]*.8*M[:, 2]
        N = grad(s.f, V); V = V+N*lift; F = [(0, 1+j, 1+(j+1) % k) for j in range(k)]
        for i in range(sub-1):
            for j in range(k): a, b = 1+i*k+j, 1+i*k+(j+1) % k; F += [(a, a+k, b), (b, a+k, b+k)]
        s.add(V, N, orient(V, np.array(F), N), color(U) if callable(color) else color, W, mat)
    def auge(s, x, y, a, b, iris, seite, oben=1., schraeg=0., p=2.3, wimper=.25, blick=(0, 0), ri=.8, vorn=.7, rand='#1a1024', zu=1):
        """seite: L/R. oben: Lidhöhe, schraeg: Lidneigung (+ = frech)"""
        sg = 1 if x > 0 else -1; fr = s.rahmen(x, y, vorn); th = np.arange(64)/64*2*PI; W = 'auge'+seite
        def E(t, k=1.):
            c, d = cos(t), sin(t); u = a*np.sign(c)*abs(c)**(2/p); v = b*np.sign(d)*abs(d)**(2/p); lid = b*(oben+schraeg*u*sg/a)
            return np.stack([u, smin(v, lid, b*.12) if oben < 1 or schraeg else v], -1)*k
        def innen(P, k=.97):
            t = np.arctan2(P[:, 1]/b, P[:, 0]/a); tt = np.linspace(-PI, PI, 721); R = E(tt); q = np.arctan2(R[:, 1]/b, R[:, 0]/a); o = np.argsort(q); rr_ = np.interp(t, q[o], np.hypot(R[:, 0]/a, R[:, 1]/b)[o])*k
            m = np.hypot(P[:, 0]/a, P[:, 1]/b); return P*np.minimum(1, rr_/np.maximum(m, 1e-6))[:, None]
        e = E(th); ob = step(-.35, .75, sin(th)); aussen = np.arctan2(sin(th-(.5 if sg > 0 else PI-.5)), cos(th-(.5 if sg > 0 else PI-.5)))
        s.bild(fr, e*(1.045+.1*ob+wimper*np.exp(-abs(aussen/.21)**1.3))[:, None], col(rand), .0025, W, 5)
        w1, w2 = col('#ffffff'), col('#c9cfe8'); s.bild(fr, e*.96, lambda U: mix(w1, w2, step(.2, 1, U[:, 1]/b)), .005, W, 5)
        c = A(*blick)*A(a, b); kr = lambda q, dx=0, dy=0, h=1.: innen(np.stack([c[0]+dx*b+q*b*cos(th), c[1]+dy*b+q*b*h*sin(th)], 1))
        ob_ = lambda q: innen(np.stack([c[0]+q*ri*a*cos(th), c[1]+q*1.12*b*sin(th)], 1), .985)
        ic = col(iris); s.bild(fr, ob_(1), col(rand), .0072, W, 5)
        s.bild(fr, ob_(.915), lambda U: mix(ic**1.7*.28, np.minimum(ic*1.25+.06, 1), step(.45, -.75, (U[:, 1]-c[1])/b)), .0094, W, 6)
        s.bild(fr, kr(ri*.5, 0, .06, 1.15), col('#0d0914'), .0116, W, 4)
        s.bild(fr, kr(ri*.5, 0, -ri*.62, .36), lambda U: mix(ic, col('#ffffff'), .55), .0128, W, 3)
        s.bild(fr, kr(ri*.3, -ri*.3, ri*.42, 1.1), col('#ffffff'), .015, W, 3); s.bild(fr, kr(ri*.13, ri*.36, -ri*.3), col('#ffffff'), .015, W, 2)
        u = np.linspace(-1, 1, 13); L = [s.auf(x+t*a*.95, y-b*.3+(zu*b*.32*(t*t-.5)), .004)[0] for t in u]; s.rohr(L, .017*(1-.6*abs(u)**3)*(a/.12)**.5, col(rand), 'zu'+seite, 6)
    def braue(s, x, y, l, neig, r, c, seite):
        sg = 1 if x > 0 else -1; u = np.linspace(-1, 1, 9); s.rohr([s.auf(x+t*l*sg, y+neig*t*l-.25*l*t*t, r*.45)[0] for t in u], r*(1-.72*(u*.5+.5)**2)*np.minimum(1, 1.55-abs(u)*.8), c, 'braue'+seite, 8)
    def mund(s, x, y, w, h, W='mundAuf', zahn=0):
        fr = s.rahmen(x, y); t = np.arange(32)/32*2*PI; ob = lambda u: h*.16*(u/w)**2; O = np.stack([w*cos(t), np.where(sin(t) > 0, 0, h*sin(t))], 1); O[:, 1] = np.where(sin(t) > 0, ob(O[:, 0])+h*.06*sin(t), O[:, 1]+ob(O[:, 0])*abs(cos(t)))
        s.bild(fr, O*1.12+A(0, h*.03), col('#3a0f22'), .003, W); s.bild(fr, O, lambda U: mix(col('#7a1a34'), col('#4a0c22'), step(-.4*h, 0, U[:, 1])), .0055, W)
        Z = np.stack([w*.6*cos(t), -h*.74+h*.36*sin(t)], 1); Z[:, 1] = np.maximum(Z[:, 1], -h*np.sqrt(np.maximum(0, 1-(Z[:, 0]/w)**2))*.95); s.bild(fr, Z, lambda U: mix(col('#ff6f86'), col('#ff9aa8'), step(-h, -.4*h, U[:, 1])), .008, W)
        for d in ((-1, 1) if zahn else ()): s.bild(fr, [(d*w*.62, h*.05), (d*w*.34, h*.02), (d*w*.47, -h*.4)][::d], col('#ffffff'), .0105, W, 2)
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
def gesicht(zu=0, auf=0, wut=0, immer=0):
    """zu: Augen zu, auf: Mund offen, wut: Brauen"""
    a, z = (.001, 1) if zu else (1, .001); auf = max(auf, .001); m = {} if immer else {'mundZu': {'s': (1, 1, 1) if auf < .3 else (.001,)*3}, 'mundAuf': {'s': (auf,)*3}}
    if immer: m = {'mundAuf': {'s': (1, max(immer, auf), 1)}}
    return {'augeL': {'s': (a,)*3}, 'augeR': {'s': (a,)*3}, 'zuL': {'s': (z,)*3}, 'zuR': {'s': (z,)*3}, 'braueL': {'r': (0, 0, .42*wut), 't': (0, -.022*wut, 0)}, 'braueR': {'r': (0, 0, -.42*wut), 't': (0, -.022*wut, 0)}, **m}
blink = lambda t: abs(t-.4) < .022 or abs(t-.86) < .022 or abs(t-.92) < .02
def keys(t, *kv):
    for (a, x), (b, y) in zip(kv, kv[1:]):
        if t <= b: u = np.clip((t-a)/(b-a), 0, 1); u = u*u*(3-2*u); return np.array(x)*(1-u)+np.array(y)*u
    return np.array(kv[-1][1])
sq = lambda v: (1-v*.5, 1+v, 1-v*.5)
def hops(extra):                        # zwei Beine, hüpft
    def idle(t):
        b = sin(W2*2*t); return {'koerper': {'s': sq(.022*b)}, 'oben': {'r': (0, .08*sin(W2*t), .05*sin(W2*t+.7))}, **gesicht(blink(t), immer=.8), **extra(t, 1)}
    def walk(t):
        u = t*2 % 1; h = max(0, sin(PI*np.clip((u-.15)/.7, 0, 1))); v = keys(u, (0, -.12), (.18, .09), (.5, .02), (.8, .08), (1, -.12)); sd = 1 if t < .5 else -1
        return {'root': {'t': (0, .24*h, 0), 'r': (.1*cos(PI*u)*h, 0, sd*.07*h)}, 'koerper': {'s': sq(v)}, 'fussL': {'r': (.7*h, 0, 0)}, 'fussR': {'r': (.7*h, 0, 0)}, **gesicht(immer=1), **extra(t, 2)}
    def attack(t):
        z = keys(t, (0, 0), (.3, -.16), (.45, .6), (.55, .56), (1, 0)); q = keys(t, (0, 0), (.3, -.3), (.45, .38), (.6, .22), (1, 0)); v = keys(t, (0, 0), (.3, -.14), (.42, .12), (.52, -.1), (.7, .04), (1, 0))
        return {'root': {'t': (0, .22*max(0, sin(PI*np.clip((t-.3)/.25, 0, 1))), z), 'r': (q, 0, 0)}, 'koerper': {'s': sq(v)}, **gesicht(wut=keys(t, (0, 0), (.2, 1), (.65, 1), (1, 0)), immer=keys(t, (0, .8), (.3, .7), (.42, 1.45), (.6, 1.3), (1, .8))), **extra(t, 2)}
    def faint(t):
        v = keys(t, (0, 0), (.15, .08), (.45, -.3), (.6, -.22), (1, -.27)); z = keys(t, (0, 0), (.2, -.12), (.55, .2), (1, .17))
        return {'koerper': {'s': sq(v)}, 'oben': {'r': (keys(t, (0, 0), (.5, .22), (1, .2)), 0, z)}, **gesicht(t > .3, immer=keys(t, (0, .8), (.4, .35), (1, .35)), wut=-.7*min(1, t*3))}
    return {'Idle': (3, idle), 'Walk': (1.2, walk), 'Attack': (1., attack), 'Faint': (1.4, faint)}
VORN, HINTEN = ('vL', 'vR'), ('hL', 'hR')
def vier(extra, tief, schritt, stoss):  # vier Beine
    def idle(t):
        b = sin(W2*2*t); tw = max(0, 1-abs(t-.35)/.04)
        return {'brust': {'r': (.02*b, 0, 0), 's': (1+.01*b, 1+.015*b, 1)}, 'kopf': {'r': (-.03*b, .16*sin(W2*t), .08*sin(W2*t+.8))}, 'ohrL': {'r': (0, 0, -.3*tw+.04*b)}, 'ohrR': {'r': (0, 0, -.04*b)}, **gesicht(blink(t)), **extra(t, 1)}
    def walk(t):
        d = {'root': {'t': (0, .024*abs(sin(W2*t)), 0)}, 'huefte': {'r': (0, .06*sin(W2*t), .05*sin(W2*t))}, 'brust': {'r': (0, -.09*sin(W2*t), -.05*sin(W2*t))}, 'kopf': {'r': (.05*sin(W2*2*t), .04*sin(W2*t), -.03*sin(W2*t))}}
        for n, ph in (('vL', 0), ('hR', .08), ('vR', .5), ('hL', .58)): a = W2*(t+ph); d[n+'1'] = {'r': (schritt*sin(a), 0, 0)}; d[n+'2'] = {'r': (schritt*1.3*max(0, cos(a)), 0, 0)}
        o = .12*sin(W2*2*t+.6); return {**d, 'ohrL': {'r': (0, 0, o)}, 'ohrR': {'r': (0, 0, -o)}, **gesicht(), **extra(t, 2)}
    def attack(t):
        z = keys(t, (0, 0), (.3, -.14), (.46, .6), (.56, .58), (1, 0)); q = keys(t, (0, 0), (.3, .14), (.44, -.28), (.56, .12), (1, 0)); h = .24*max(0, sin(PI*np.clip((t-.3)/.24, 0, 1))); v = keys(t, (0, 0), (.3, .3), (.44, -1.), (.56, .15), (1, 0)); hi = keys(t, (0, 0), (.3, -.25), (.44, .85), (.56, -.1), (1, 0)); o = keys(t, (0, 0), (.3, -.45), (.6, -.45), (1, 0))
        d = {'root': {'t': (0, h, z), 'r': (q, 0, 0)}, 'kopf': {'r': (keys(t, (0, 0), (.3, -.2), (.46, stoss), (.6, .1), (1, 0)), 0, 0)}, 'ohrL': {'r': (o, 0, 0)}, 'ohrR': {'r': (o, 0, 0)}}
        for n in VORN: d[n+'1'] = {'r': (v, 0, 0)}
        for n in HINTEN: d[n+'1'] = {'r': (hi, 0, 0)}
        return {**d, **gesicht(wut=keys(t, (0, 0), (.2, 1), (.65, 1), (1, 0)), auf=keys(t, (0, 0), (.3, 0), (.38, 1), (.6, 1), (.72, 0), (1, 0))), **extra(t, 3)}
    def faint(t):
        k = keys(t, (0, 0), (.15, 0), (.6, 1), (1, 1)); d = {'root': {'t': (0, -tief*k, 0)}, 'huefte': {'r': (0, 0, .06*k)}, 'kopf': {'r': (.3*k, .1*k, .26*k), 't': (0, -.05*k, .03*k)}, 'ohrL': {'r': (0, 0, -.5*k)}, 'ohrR': {'r': (0, 0, .5*k)}}
        for n in VORN: d[n+'1'] = {'r': (-1.3*k, 0, 0)}
        for n in HINTEN: d[n+'1'] = {'r': (1.25*k, 0, 0)}
        return {**d, **gesicht(t > .3, wut=-.7*min(1, t*3)), **extra(t, 0)}
    return {'Idle': (3, idle), 'Walk': (.8, walk), 'Attack': (1., attack), 'Faint': (1.4, faint)}
def gknochen(m, k, ax, ay, by, mx, my):
    """Gesichtsknochen auf die Haut setzen"""
    for n, x, y in (('augeL', ax, ay), ('augeR', -ax, ay), ('zuL', ax, ay), ('zuR', -ax, ay), ('braueL', ax, by), ('braueR', -ax, by), ('mundAuf', mx, my), ('mundZu', mx, my)): m.pos[m.ix[n]] = m.auf(x, y)[0]; m.bones[m.ix[n]] = (n, k, tuple(m.pos[m.ix[n]]))
GN = lambda k: [(n, k, (0, 0, 0)) for n in ('augeL', 'augeR', 'zuL', 'zuR', 'braueL', 'braueR', 'mundAuf', 'mundZu')]
def beine(x, zv, zh, y1, y2): return [b for n, sx, z, p in (('vL', 1, zv, 'brust'), ('vR', -1, zv, 'brust'), ('hL', 1, zh, 'huefte'), ('hR', -1, zh, 'huefte')) for b in ((n+'1', p, (sx*x, y1, z)), (n+'2', n+'1', (sx*x, y2, z)))]
def wange(C, V, x, y, z, r, c, k=.75):
    for q in (1, -1): C = mix(C, col(c), step(r, r*.25, np.linalg.norm((V-A(q*x, y, z))*A(1, 1.45, 1), axis=1))*k)
    return C
MATS = dict(matt=.82, nass=.28, glanz=.15, auge=.55, feuer=0)

# ==================== MOOSEL: Waldkitz mit Moosfell ====================
def moosel(out):
    m = Modell('Moosel', [('root', None, (0, 0, 0)), ('huefte', 'root', (0, .34, -.24)), ('brust', 'huefte', (0, .36, .04)), ('kopf', 'brust', (0, .5, .1)), ('ohrL', 'kopf', (.37, .8, .06)), ('ohrR', 'kopf', (-.37, .8, .06)), ('hornL', 'kopf', (.15, 1.02, .12)), ('hornR', 'kopf', (-.15, 1.02, .12)), ('schweif', 'huefte', (0, .42, -.46))]+beine(.18, .13, -.3, .24, .13)+GN('kopf'))
    m.ol = col('#16351f'); c1, hell, erde = col('#a6e07a'), col('#eefbc8'), col('#7a5230'); L = [(x*.18, z) for z in (.13, -.3) for x in (1, -1)]
    def f(p):
        d = smin(dell(p, (0, .36, -.13), (.3, .25, .36)), smin(dell(p, (0, .755, .14), (.42, .34, .35)), dell(p, (0, .66, .2), (.41, .25, .32)), .08), .07)
        d = smin(d, dell(p, (0, .625, .49), (.125, .085, .085)), .07)
        for x, z in L: d = smin(d, smin(dcone(p, (x, .26, z), (x*1.03, .1, z), .115, .1), dell(p, (x*1.03, .065, z+.025), (.112, .075, .13)), .03), .045)
        return smax(d, .004-p[:, 1], .025)
    m.f = f; gknochen(m, 'kopf', .2, .735, .9, 0, .575)
    seg = [((0, .36, -.36), (0, .36, -.16), .24, .24), ((0, .36, .0), (0, .42, .05), .22, .2), ((0, .72, .1), (0, .72, .2), .33, .33)]; nm = ['huefte', 'brust', 'kopf']
    for n, (x, z) in zip(('vL', 'vR', 'hL', 'hR'), L): seg += [((x, .2, z), (x, .14, z), .1, .1), ((x, .08, z), (x, .05, z+.03), .1, .1)]; nm += [n+'1', n+'2']
    W = m.skin(nm, seg, .025)
    huf = lambda p: p[:, 1]-.1-.016*sin(np.arctan2(p[:, 0]-np.sign(p[:, 0])*.185, p[:, 2]-np.where(p[:, 2] > -.09, .15, -.28))*5)
    def haut(V, N, r):
        C = mix(c1, hell, step(1.05, .5, np.hypot(V[:, 0]/.3, (V[:, 1]-.6)/.2))*(V[:, 2] > .2)*.95); C = mix(C, hell, step(.2, -.7, N[:, 1])*(V[:, 1] < .5)*.7); C = mix(C, erde, (r & 1) > 0)
        return wange(C, V, .3, .63, .42, .095, '#ff9d86', .8)
    m.sdf(f, (-.55, -.05, -.6), (.55, 1.2, .65), 9500, haut, W, h=.0125, cuts=(huf,), hull=.0065)
    # Mooskappe + Moosfell aus einzelnen Büscheln
    def linie(p):
        a = abs(np.arctan2(p[:, 0], p[:, 2]-.02)); return .985-.5*step(.75, 1.75, a)-.14*step(1.8, 2.6, a)
    moos = lambda p: smax(f(p)-.022, (linie(p)+.0-p[:, 1])*.7, .03); g1, g2, g3 = col('#1f7a3f'), col('#46b04a'), col('#a4e052')
    m.sdf(moos, (-.6, .2, -.65), (.6, 1.25, .65), 2600, lambda V, N, r: np.broadcast_to(g1*.8, V.shape), W, h=.016, hull=0)
    V = m.parts['matt'][-1][0]; rng = np.random.default_rng(5); V = V[(V[:, 0] >= -.001) & (f(V) > .012) & (V[:, 1] > linie(V)-.01)]; V = V[np.argsort(V[:, 1]-linie(V)+rng.random(len(V))*.05)]; P = []
    for v in V:
        if v[0] < .045: v = v*A(0, 1, 1)
        elif v[0] < .055: continue
        if all(np.linalg.norm(v-q) > (.083 if v[1] > 1.02 else .098) for q in P): P.append(v)
    P = np.array(P); N = grad(f, P); w = W(P); mi = {b[0]: b[0][:-1]+'R' if b[0].endswith('L') else b[0] for b in m.bones}
    for v, n in zip(P, N):
        rand = np.clip((v[1]-linie(v[None])[0])/.12, 0, 1); q = rng.random(2)
        for sx in ((1, -1) if v[0] > 0 else (1,)):
            S_ = A(sx, 1, 1); vv, nn = v*S_, n*S_; d = A(vv[0]*1.1, -.75-.6*(1-nn[1]), (vv[2]-.12)*.9 if nn[1] > .6 else -.15 if vv[2] < .2 else .1); d -= nn*(d@nn); d /= max(np.linalg.norm(d), 1e-6); x = np.cross(d, nn); M = np.stack([x, d, nn], 1); t = .1*step(.4, 1.05, vv[1])
            le = .175+.025*q[0]; c_ = mix(g2, g3, .12+.5*q[1]*.6+t*2)
            m.ball(vv-nn*.004-d*.035, 1, lambda U: mix(g1*.9, c_, step(-1, .35, U[:, 1]))*(.88+.12*step(-.5, .8, U[:, 2]))[:, None], W(vv[None]), M, 8,
                   lambda U: np.stack([U[:, 0]*.074*np.maximum(1-((U[:, 1]+1)/2)**2.2, 0)**.35, (U[:, 1]+1)/2*le, U[:, 2]*.026+.035*((U[:, 1]+1)/2)**2], 1), hull=.0055 if rand < .5 else 0)
    # Gesicht
    for x, S_ in ((.2, 'L'), (-.2, 'R')):
        m.auge(x, .735, .1, .125, '#25c07c', S_, blick=(-.17*np.sign(x), 0), ri=.86, wimper=.2, rand='#142a20'); m.braue(x*1.0, .893, .052, -.12, .015, col('#2c6a35'), S_)
    m.ball(m.auf(0, .655, .002)[0], (.042, .03, .028), lambda U: mix(col('#5a3524'), col('#8f5a3c'), step(.2, .9, U[:, 1])), 'kopf', seg=16, mat='glanz')
    u = np.linspace(-1, 1, 17); m.rohr([m.auf(t*.075, .585+.02*(1-cos(t*PI*2))*.5*0+.026*abs(sin(t*PI))*-1+.02, .002)[0] for t in u], .0085*(1-.5*abs(u)**4), col('#3c2a1c'), 'mundZu', 6); m.mund(0, .59, .07, .075)
    # Blattohren, Knospengeweih, Blattschweif
    for x, S_ in ((1, 'L'), (-1, 'R')):
        m.blatt((x*.35, .8, .06), .34, .115, .1, rot(0, 0, -x*1.32)@rot(0, x*.15, 0), col('#58bd4c'), col('#e2f7a2'), 'ohr'+S_, hull=.0065, dick=.2)
        K = spline([(x*.13, .98, .12), (x*.17, 1.12, .11), (x*.27, 1.22, .08), (x*.285, 1.33, .07)], 12); m.rohr(K, np.linspace(.038, .022, 12), np.repeat(mix(col('#6b4426'), col('#b98350'), np.linspace(0, 1, 12)), 8, 0).tolist()+[col('#6b4426'), col('#b98350')], 'horn'+S_, hull=.006)
        m.rohr(spline([(x*.19, 1.14, .11), (x*.12, 1.2, .12), (x*.1, 1.27, .12)], 6), np.linspace(.024, .016, 6), col('#a87444'), 'horn'+S_, hull=.006)
        m.blatt((x*.285, 1.31, .07), .17, .06, .1, rot(.1, 0, -x*.45), col('#7fdc4e'), col('#e2f7a2'), 'horn'+S_, hull=.006, dick=.2); m.ball((x*.1, 1.285, .12), (.032, .04, .032), col('#ff9ec4'), 'horn'+S_, seg=12, hull=.005)
    for a, l in ((0, .32), (.6, .25), (-.6, .25)): m.blatt((0, .42, -.44), l, .09, .22, rot(-1.05, 0, 0)@rot(0, 0, a), col('#6fd04a'), col('#d8f59a'), 'schweif', hull=.006, dick=.2)
    def bluete(p, r):                  # Blüte am Ohr
        n = grad(f, A(*p)[None])[0]; e = np.cross(n, A(0, 1, 0)); e /= np.linalg.norm(e); M = np.stack([e, n, np.cross(e, n)], 1); p = A(*p)
        for _ in range(9): p = p-n*(f(p[None])[0]-.06)
        for i in range(5): R = M@rot(0, i/5*W2, 0); m.ball(p+R@A(r*.72, .01, 0), (r*.6, r*.2, r*.5), lambda U: mix(col('#ffb0d0'), col('#fff2f7'), step(-.6, .7, U[:, 0])), 'kopf', R@rot(0, 0, .3), 12, hull=.005)
        m.ball(p+n*.02, (r*.34, r*.3, r*.34), col('#ffc93c'), 'kopf', M, 12)
    bluete((.3, .97, .26), .085)
    ex = lambda t, k: {'schweif': {'r': (.1*sin(W2*2*k*t), .3*sin(W2*2*k*t), 0)}, 'hornL': {'r': (0, 0, .03*sin(W2*k*t))}, 'hornR': {'r': (0, 0, .03*sin(W2*k*t))}}
    m.save(out, vier(ex, .11, .5, .5), MATS)

# ==================== GLIMMKO: Glutfuchs-Welpe ====================
def glimmko(out):
    T = [(0, .36, -.3), (.03, .34, -.5), (.13, .46, -.68), (.27, .72, -.7), (.34, .98, -.6)]
    B = [('root', None, (0, 0, 0)), ('huefte', 'root', (0, .34, -.18)), ('brust', 'huefte', (0, .36, .06)), ('kopf', 'brust', (0, .52, .14)), ('ohrL', 'kopf', (.21, .97, .16)), ('ohrR', 'kopf', (-.21, .97, .16)), ('tolle', 'kopf', (0, 1.03, .22))]+beine(.12, .13, -.22, .27, .14)
    B += [(f'schweif{i+1}', f'schweif{i}' if i else 'huefte', T[i]) for i in range(4)]+[('flamme', 'schweif4', T[4])]+GN('kopf')
    m = Modell('Glimmko', B); m.ol = col('#4c1a12'); c1, c1h, dk, cr = col('#ff7a2e'), col('#ffa648'), col('#7a2a22'), col('#fff3da')
    TS = spline(T, 21); TR = np.interp(np.linspace(0, 1, 21), [0, .25, .55, .8, 1], [.05, .1, .165, .155, .07]); L = [(x*.12, z) for z in (.13, -.22) for x in (1, -1)]
    schw = lambda p: np.min([dcone(p, TS[i], TS[i+1], TR[i], TR[i+1]) for i in range(20)], 0)
    def body(p):
        d = sm(.08, dell(p, (0, .35, .07), (.18, .17, .19)), dell(p, (0, .34, -.17), (.175, .165, .2)), dcone(p, (0, .4, .1), (0, .58, .14), .14, .12))
        for i, (x, z) in enumerate(L):
            if i > 1: d = smin(d, dell(p, (x*1.05, .26, z), (.09, .135, .125)), .05)
            d = smin(d, smin(dcone(p, (x, .26, z), (x, .08, z), .08, .062), dell(p, (x, .06, z+.03), (.085, .066, .112)), .03), .045)
        return smax(sm(.045, d, schw(p)), .005-p[:, 1], .02)
    seg = [((0, .34, -.25), (0, .35, -.06), .16, .16), ((0, .35, .05), (0, .5, .12), .16, .12)]; nm = ['huefte', 'brust']
    for n, (x, z) in zip(('vL', 'vR', 'hL', 'hR'), L): seg += [((x, .22, z), (x, .15, z), .07, .065), ((x, .09, z), (x, .05, z+.03), .065, .075)]; nm += [n+'1', n+'2']
    for i in range(4): seg.append(((T[i] if i else (0, .35, -.36)), T[i+1], (.06, .1, .15, .15)[i], (.1, .14, .15, .08)[i])); nm.append(f'schweif{i+1}')
    zack = lambda p: np.arctan2(p[:, 0]-.27, p[:, 2]+.68); hint = lambda p: p[:, 2] < -.46
    t1 = lambda p: np.where(hint(p), .7+.045*sin(zack(p)*6)-p[:, 1], .3)
    sock = lambda p: np.where(hint(p), .3, p[:, 1]-.125-.02*sin(np.arctan2(p[:, 0]-np.sign(p[:, 0])*.12, p[:, 2]-np.where(p[:, 2] > -.05, .14, -.21))*4))
    def fell(V, N, r):
        C = mix(c1, c1h, step(.3, -.7, N[:, 1])*.7); C = mix(C, col('#ee5a22'), step(.4, 1, N[:, 1])*(V[:, 2] > -.5)*.5); C = mix(C, mix(col('#ffb52e'), col('#fff0a0'), step(.75, 1.02, V[:, 1])), (r & 1) > 0); return mix(C, dk, (r & 2) > 0)
    m.sdf(body, (-.32, -.05, -.95), (.55, 1.15, .4), 9000, fell, m.skin(nm, seg, .022), h=.0105, cuts=(t1, sock), hull=.0065)
    # Halskrause
    ZK = [((sin(a)*.09, .5, .1+cos(a)*.08), (sin(a)*l*.95, .5-dy, .1+cos(a)*l*.95), rr_) for a, l, dy, rr_ in ((0, .24, .25, .095), (.6, .25, .19, .085), (-.6, .25, .19, .085), (1.2, .25, .12, .08), (-1.2, .25, .12, .08), (1.9, .24, .08, .075), (-1.9, .24, .08, .075), (2.7, .24, .08, .075), (-2.7, .24, .08, .075))]
    kra = lambda p: sm(.03, dell(p, (0, .49, .11), (.17, .09, .16)), *[dcone(p, a, b, q, .008) for a, b, q in ZK])
    m.sdf(kra, (-.35, .15, -.25), (.35, .65, .45), 3200, lambda V, N, r: mix(cr, col('#ffd9a0'), step(.5, .28, V[:, 1])*.6), 'brust', h=.011, hull=.006)
    # Kopf
    def kopf(p):
        q = np.abs(p*A(1, 0, 0))+p*A(0, 1, 1)                                # spiegelgleich
        d = sm(.09, dell(q, (0, .8, .17), (.355, .27, .29)), dell(q, (0, .7, .22), (.34, .18, .25)))
        d = sm(.045, d, dcone(q, (.24, .7, .17), (.47, .63, .1), .12, .008), dcone(q, (.22, .64, .17), (.38, .52, .12), .1, .008))
        return sm(.06, d, dcone(q, (0, .675, .4), (0, .672, .545), .1, .05))
    def ohr(p):
        q = np.abs(p*A(1, 0, 0))+p*A(0, 1, 1); d = sm(.05, dell(q, (.225, 1.04, .15), (.135, .2, .085), rot(0, 0, -.28)), dcone(q, (.25, 1.1, .15), (.345, 1.4, .12), .095, .012)); return smax(d, -dell(q, (.25, 1.1, .245), (.082, .2, .1), rot(0, 0, -.3)), .02)
    m.f = lambda p: smin(kopf(p), ohr(p), .04); gknochen(m, 'kopf', .175, .785, .925, 0, .625)
    ax = lambda p: abs(p[:, 0])
    maske = lambda p: smax(p[:, 1]-(.705+.028*cos(np.minimum(ax(p)*13, PI))*-1+.25*np.maximum(ax(p)-.25, 0)-.012*step(.42, .55, p[:, 2])*(ax(p) < .12)), .06-p[:, 2]+.03*sin(p[:, 1]*60), .02)
    innen = lambda p: dell(np.abs(p*A(1, 0, 0))+p*A(0, 1, 1), (.25, 1.1, .245), (.09, .195, .112), rot(0, 0, -.3)); spitz = lambda p: 1.245+.025*sin(p[:, 0]*70)-p[:, 1]
    def kf(V, N, r):
        C = mix(c1, col('#ee5a22'), step(.3, 1, N[:, 1])*.5); C = mix(C, c1h, step(.86, .72, V[:, 1])*.5); C = mix(C, cr, (r & 1) > 0); C = mix(C, dk, (r & 4) > 0); C = mix(C, mix(col('#ff9a7a'), col('#ffd9b0'), step(1.02, 1.2, V[:, 1])), ((r & 2) > 0) & (V[:, 2] > .13)); return wange(C, V, .265, .685, .37, .075, '#ff6f50', .6)
    def kw(V):
        w = np.zeros((len(V), len(B))); u = step(.97, 1.08, V[:, 1])*step(.04, .12, abs(V[:, 0])); w[:, 3] = 1-u; w[:, 4] = u*(V[:, 0] > 0); w[:, 5] = u*(V[:, 0] <= 0); return w
    m.sdf(m.f, (-.55, .42, -.2), (.55, 1.46, .68), 11000, kf, kw, h=.0105, cuts=(maske, innen, spitz), hull=.0065)
    for x, S_ in ((.175, 'L'), (-.175, 'R')):
        m.auge(x, .785, .088, .108, '#ffab12', S_, oben=.86, schraeg=.16, blick=(-.18*np.sign(x), -.04), ri=.84, wimper=.3, rand='#2c0f12'); m.braue(x*1.02, .922, .05, .13, .0165, dk, S_)
    m.ball(m.auf(0, .7, .0)[0]+A(0, .004, 0), (.036, .026, .028), lambda U: mix(col('#1f1218'), col('#5c4450'), step(.3, .95, U[:, 1])), 'kopf', seg=16, mat='glanz')
    u = np.linspace(-1, 1, 21); m.rohr([m.auf(t*.082, .642-.024*abs(sin(t*PI))+.018*t*t, .002)[0] for t in u], .0075*(1-.5*abs(u)**4), col('#4c1a12'), 'mundZu', 6); m.mund(0, .638, .066, .072, zahn=1)
    m.bild(m.rahmen(.052, .612), [(-.014, .012), (.014, .012), (.001, -.022)], col('#ffffff'), .006, 'mundZu', 2)
    # Glutzeichen auf der Stirn
    fr = m.rahmen(0, .945); t = np.arange(40)/40*W2; fl = lambda k: np.stack([k*.036*cos(t)*(1-.45*np.maximum(sin(t), 0)), k*np.where(sin(t) > 0, .075*abs(sin(t))**2.2, .034*sin(t))], 1)
    m.bild(fr, fl(1.15), col('#c8321c'), .003, 'kopf', mat='matt'); m.bild(fr, fl(.68)-A(0, .006), col('#ffd23c'), .006, 'kopf', mat='matt')
    # Feuer
    def feuer(c, H, r, W, tris, cs, dx=0., n=4):
        c = A(*c); K = [spline([c+A(0, r*.8, 0), c+A(dx-.03*H, H*.45, 0), c+A(dx+.07*H, H*.75, 0), c+A(dx+.02*H, H, 0)], 9)]; Q = [np.array([.95, .9, .78, .62, .47, .33, .2, .1, .02])*r]
        for i in range(n): a = i/n*W2+.5; h = H*(.5+.12*(i % 2)); e = A(cos(a), 0, sin(a)); K.append(spline([c+e*r*.35+A(0, r*.6, 0), c+e*r*1.0+A(0, h*.6, 0), c+e*r*.95+A(0, h, 0)], 6)); Q.append(np.array([.7, .6, .45, .3, .15, .02])*r)
        f = lambda p: sm(.02, dell(p, c+A(0, r*.75, 0), (r, r*.95, r)), *[np.min([dcone(p, k[i], k[i+1], q[i], q[i+1]) for i in range(len(k)-1)], 0) for k, q in zip(K, Q)])
        a, b, d = map(col, cs); hh = lambda p: (p[:, 1]-c[1])/H; ang = lambda p: sin(np.arctan2(p[:, 0]-c[0], p[:, 2]-c[2])*n+1)
        def fc(V, N, r_): h = hh(V); C = mix(b, d, step(.35, .95, h)); return mix(C, mix(b, a, .62-.3*step(0, .3, h)), (r_ & 1) > 0)
        n0 = len(m.parts.get('feuer', [])); m.sdf(f, c-A(r*2.2, r*.6, r*2.2), c+A(r*2.2, H*1.08, r*2.2), tris, fc, W, h=max(.006, r*.075), cuts=(lambda p: hh(p)-.17-.07*ang(p),), mat='feuer', hull=0)
    feuer(A(*T[4])+A(0, -.05, 0), .52, .125, 'flamme', 2600, ('#ffe98a', '#ffb224', '#f2401c'))
    for (dx, dy, dz, h) in ((.15, .4, .03, .024), (-.12, .5, .02, .018), (.05, .6, -.03, .014)): m.ball(A(*T[4])+A(dx, dy, dz), (h*.8, h*1.4, h*.8), col('#ffc83a'), 'flamme', None, 8, mat='feuer')
    for x, h, r in ((0, .2, .05), (.062, .13, .038), (-.062, .13, .038)): feuer((x, 1.0-abs(x)*.2, .2), h, r, 'tolle', 700, ('#ff6a24', '#ff9a2a', '#ffe06a'), dx=x*.7, n=0)
    def ex(t, k):
        if k == 0:
            q = keys(t, (0, 0), (.15, 0), (.6, 1), (1, 1)); g = 1-.6*q; return {**{f'schweif{i+1}': {'r': (-.26*q, 0, 0)} for i in range(4)}, 'flamme': {'s': (g, g, g)}, 'tolle': {'s': (1, 1-.3*q, 1)}}
        f = {1: 6, 2: 2, 3: 4}[k]; g = keys(t, (0, 1), (.3, 1.15), (.46, 1.7), (.65, 1.4), (1, 1)) if k == 3 else 1; a = .15 if k < 3 else .1
        return {**{f'schweif{i+1}': {'r': (.04*sin(W2*2*t-i*.6), a*sin(W2*t-i*.7), 0)} for i in range(4)}, 'flamme': {'s': (g*(1+.06*sin(W2*f*t)), g*(1+.12*sin(W2*f*t+1)+.05*sin(W2*2*f*t)), g*(1+.06*sin(W2*f*t+2))), 'r': (.1*sin(W2*f*t+.5), 0, .1*sin(W2*f*t))}, 'tolle': {'s': (1, 1+.1*sin(W2*f*t+2), 1)}}
    m.save(out, vier(ex, .13, .55, .4), MATS)

# ==================== TROPFLI: Wassergeist mit Flossenohren ====================
def tropfli(out):
    SW = [(0, .24, -.2), (0, .17, -.42), (0, .24, -.62)]
    m = Modell('Tropfli', [('root', None, (0, 0, 0)), ('koerper', 'root', (0, .05, 0)), ('oben', 'koerper', (0, .46, 0)), ('fussL', 'root', (.15, .1, .05)), ('fussR', 'root', (-.15, .1, .05)), ('spitze', 'oben', (0, 1.0, -.01)), ('spitze2', 'spitze', (0, 1.26, -.07)),
        ('ohrL', 'oben', (.38, .8, .02)), ('ohrR', 'oben', (-.38, .8, .02)), ('armL', 'koerper', (.24, .38, .06)), ('armR', 'koerper', (-.24, .38, .06)), ('schweif1', 'koerper', SW[0]), ('schweif2', 'schweif1', SW[1]), ('fluke', 'schweif2', SW[2]), ('blase1', 'root', (.5, 1.2, .02)), ('blase2', 'root', (.6, 1.36, -.04)), ('blase3', 'root', (-.52, 1.24, .05))]+GN('oben'))
    m.ol = col('#13275e'); c1, c2, c3, hell = col('#4db4ff'), col('#2a6be0'), col('#9be4ff'), col('#f2fcff')
    P = spline([(0, .9, .02), (0, 1.1, 0), (0, 1.27, -.07), (0, 1.38, -.2), (0, 1.33, -.33), (0, 1.24, -.31)], 21); R_ = np.interp(np.linspace(0, 1, 21), [0, .2, .4, .6, .8, 1], [.27, .135, .085, .064, .05, .038]); Q = spline(SW, 7); QR = np.linspace(.15, .05, 7)
    feet = lambda p: dell(np.abs(p*A(1, 0, 0))+p*A(0, 1, 1), (.165, .06, .11), (.115, .07, .165), rot(0, .3, 0))
    arm = lambda p: dell(np.abs(p*A(1, 0, 0))+p*A(0, 1, 1), (.345, .33, .11), (.15, .05, .085), rot(0, -.35, -.55))
    def rumpf(p):
        d = smin(dell(p, (0, .7, .05), (.425, .35, .38)), dell(p, (0, .3, -.03), (.285, .27, .26)), .13)
        for i in range(20): d = smin(d, dcone(p, P[i], P[i+1], R_[i], R_[i+1]), .12 if i < 5 else .012)
        return sm(.05, d, np.min([dcone(p, Q[i], Q[i+1], QR[i], QR[i+1]) for i in range(6)], 0), arm(p))
    m.f = lambda p: smax(smin(rumpf(p), feet(p), .035), .004-p[:, 1], .02); gknochen(m, 'oben', .2, .735, .9, 0, .575)
    def W(V):
        w = np.zeros((len(V), len(m.bones))); y, z = V[:, 1], V[:, 2]; rest = np.ones(len(V))
        def nimm(n, u): nonlocal rest; w[:, m.ix[n]] += rest*u; rest = rest*(1-u)
        s_ = (y > .9); nimm('spitze2', step(1.18, 1.34, y)*s_+0); nimm('spitze', step(.98, 1.16, y)); a = step(.24, .31, abs(V[:, 0]))*step(.5, .42, y)*step(.03, -.01, arm(V)); nimm('armL', a*(V[:, 0] > 0)); nimm('armR', a*(V[:, 0] <= 0))
        nimm('oben', step(.38, .56, y)); f = step(.03, -.03, feet(V)-rumpf(V)*.6)*step(.2, .1, y)*(z > -.1); nimm('fussL', f*(V[:, 0] > 0)); nimm('fussR', f*(V[:, 0] <= 0)); nimm('schweif2', step(-.38, -.5, z)); nimm('schweif1', step(-.2, -.34, z)); nimm('koerper', 1.); return w
    bauch = lambda p: np.where(p[:, 2] > .0, smin((np.hypot(p[:, 0]/.265, (p[:, 1]-.56)/.115)-1)*.13, (np.hypot(p[:, 0]/.185, (p[:, 1]-.29)/.24)-1)*.18, .06), .3)+np.maximum(0, .03-feet(p))*9
    ruecken = lambda p: p[:, 2]+.13+.05*sin(p[:, 1]*17)+.5*step(.72, 1.12, p[:, 1])
    fuss = lambda p: np.where(p[:, 1] < .2, feet(p)-rumpf(p)*.8-.004, .3)
    def haut(V, N, r):
        C = mix(c2, c1, step(.1, .65, V[:, 1])*.6+.4); C = mix(C, c3, step(.95, 1.35, V[:, 1])*.85); C = mix(C, mix(c2, col('#3f86f0'), step(.2, .9, V[:, 1])), (r & 2) > 0); C = mix(C, c2*.85, ((r & 4) > 0)); C = mix(C, mix(col('#fffef4'), col('#d2f3ff'), step(.3, .05, V[:, 1])), (r & 1) > 0); return wange(C, V, .3, .625, .33, .085, '#ff86b4', .75)
    m.sdf(m.f, (-.62, -.05, -.8), (.62, 1.5, .6), 12000, haut, W, h=.0115, cuts=(bauch, ruecken, fuss), mat='nass', hull=.0065)
    for x, S_ in ((.2, 'L'), (-.2, 'R')):
        m.auge(x, .735, .1, .128, '#7a5cff', S_, blick=(-.17*np.sign(x), 0), ri=.87, wimper=.22, rand='#141a48'); m.braue(x, .9, .045, -.18, .014, col('#1d4fb8'), S_)
    m.mund(0, .608, .078, .092); fr = m.rahmen(0, .93); t = np.arange(36)/36*W2; m.bild(fr, np.stack([.036*cos(t)*(1-.5*np.maximum(sin(t), 0)), np.where(sin(t) > 0, .07*sin(t)**2, .034*sin(t))], 1), hell, .004, 'oben', mat='nass')
    # Flecken
    for x, y, q in ((.33, .93, .034), (.4, .86, .022), (-.36, .92, .028)): m.bild(m.rahmen(x, y, .1), np.stack([q*cos(t), q*.8*sin(t)], 1), c3, .004, 'oben', mat='nass')
    # Flossen: Ohren und Schwanz
    def flosse(c, L, B, M, W, zack=3, vio=col('#8b6cff')):
        def fn(U):
            t = (U[:, 1]+1)/2; x = U[:, 0]; w = B*(.22+.95*t**.75); y = t*L*(1+.13*cos(x*PI*zack)*t-.3*x*x*t); return np.stack([x*w, y, U[:, 2]*.03*(1.25-t)+.014*cos(x*PI*zack)*t], 1)
        m.ball(c, 1, lambda U: mix(mix(c1, vio, step(-.1, .9, U[:, 1])), col('#d9f4ff'), step(.45, 1., cos(U[:, 0]*PI*zack))*.75), W, M, 34, fn, mat='nass', hull=.006)
    for x, S_ in ((1, 'L'), (-1, 'R')): flosse((x*.37, .79, .02), .36, .16, rot(0, 0, -x*1.12)@rot(0, x*.35, 0), 'ohr'+S_, 3); flosse((x*.0, .235, -.6), .29, .12, rot(-1.15, 0, 0)@rot(0, 0, -x*.75), 'fluke', 3)
    for i, (c, q) in enumerate((((.5, 1.2, .02), .05), ((.6, 1.36, -.04), .032), ((-.52, 1.24, .05), .038))):
        m.ball(c, q, lambda U: mix(col('#7fd0ff'), col('#eafaff'), step(-.6, .7, U[:, 1])), f'blase{i+1}', seg=18, mat='nass', hull=.0045)
    def ex(t, k):
        d = {'spitze': {'r': (.08*sin(W2*k*t+.5), 0, .1*sin(W2*k*t))}, 'spitze2': {'r': (.14*sin(W2*k*t-.3), 0, .14*sin(W2*k*t-.8))}, 'ohrL': {'r': (0, .1*sin(W2*2*t), .16*sin(W2*2*t+.4))}, 'ohrR': {'r': (0, -.1*sin(W2*2*t), -.16*sin(W2*2*t+.4))}, 'armL': {'r': (0, 0, .25*sin(W2*2*t))}, 'armR': {'r': (0, 0, -.25*sin(W2*2*t))},
             'schweif1': {'r': (0, .16*sin(W2*k*t), 0)}, 'schweif2': {'r': (0, .26*sin(W2*k*t-.8), 0)}, 'fluke': {'r': (.2*sin(W2*k*t-1.4), 0, 0)}}
        for i in range(3): d[f'blase{i+1}'] = {'t': (.03*sin(W2*t+i*2), .06*sin(W2*t+i*2.1), 0)}
        return d
    m.save(out, hops(ex), MATS)

if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    for n in sys.argv[1:] or ['moosel', 'glimmko', 'tropfli']: globals()[n](n+'.glb')
