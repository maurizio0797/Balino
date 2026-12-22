"""Baut die drei ANIMORA-Starterlinien (je 3 Stufen) als GLB (Netz, Skelett, Animationen).
Aufruf: python3 bau.py [moosel farnox sylvaron glimmko brandur pyrathos tropfli wogar maelstryx]   Braucht: numpy scikit-image fast-simplification"""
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
        s.pos = A(*[b[2] for b in bones]); s.parts = {}; s.hull = []; s.f = None; s.haltung = {}; s.tf = 1.
    def add(s, V, N, F, C, W, mat='matt', hull=0):
        """W: Knochenname oder (N,Knochen)-Matrix"""
        if isinstance(W, str): w = np.zeros((len(V), len(s.bones))); w[:, s.ix[W]] = 1; W = w
        if callable(W): W = W(V)
        W = np.broadcast_to(W, (len(V), len(s.bones))); C = np.clip(np.broadcast_to(C, V.shape), 0, 1)
        s.parts.setdefault(mat, []).append((V, N, F, C, W))
        if hull: s.hull.append((V+N*hull, -N, F[:, ::-1], np.broadcast_to(s.ol, V.shape), W))
    def sdf(s, f, lo, hi, tris, color, W, h=.014, cuts=(), mat='matt', hull=.008, ao=None):
        lo, hi = A(*lo), A(*hi); n = np.ceil((hi-lo)/h).astype(int)+1
        ax = [lo[i]+h*np.arange(n[i]) for i in range(3)]
        G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
        n4 = n//4+1; g4 = np.stack(np.meshgrid(*[lo[i]+h*(4*np.arange(n4[i])+1.5) for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
        fe = np.repeat(np.repeat(np.repeat(f(g4).reshape(n4), 4, 0), 4, 1), 4, 2)[:n[0], :n[1], :n[2]].ravel().copy(); nah = abs(fe) < 9*h; fe[nah] = f(G[nah])
        V, F, _, _ = marching_cubes(fe.reshape(n), 0, spacing=(h,)*3); V = V+lo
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
    def blatt(s, c, L, B, bend, R, c1, c2, W, dick=.12, spitz=1.3, seg=16, adern=0, **k):
        def fn(U):
            t = (U[:, 1]+1)/2; w = B*np.maximum(1-t, 0)**(.12*spitz)*(1.15-.35*t); y = t*L; z = U[:, 2]*B*dick+bend*t*t*L-abs(U[:, 0])**1.5*B*-.25*(1-t)
            return np.stack([U[:, 0]*w, y, z], 1)
        s.ball(c, 1, lambda U: mix(c1, c2, step(.12, .0, abs(U[:, 0]))*.8+.25*(U[:, 1] < -.5)+(.42*step(.55, 1, cos((U[:, 1]-abs(U[:, 0])*.9)*PI*adern))*step(1, .5, abs(U[:, 0])) if adern else 0)), W, R, seg, fn, **k)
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
    # ---- Zeichnungen liegen genau auf der Haut ----
    def bild(s, fr, O, color, lift, W, sub=4, mat='auge'):
        """Fläche mit Umriss O (n,2), auf die Haut projiziert"""
        p, M = fr; O = np.array(O, float); c = O.mean(0); k = len(O); U = [c]+[c+(o-c)*i/sub for i in range(1, sub+1) for o in O]; U = np.array(U)
        V = p+U@M[:, :2].T+M[:, 2]*.3
        for _ in range(60): V = V-np.clip(s.f(V), -.05, .08)[:, None]*.8*M[:, 2]
        G = p+U@M[:, :2].T                 # Strahl daneben? dann nächster Punkt auf der Haut
        for _ in range(14): G = G-grad(s.f, G)*np.clip(s.f(G), -.05, .05)[:, None]
        weg = (abs(s.f(V)) > .004) | (np.linalg.norm(V-p, axis=1) > 1.7*np.linalg.norm(U, axis=1)+.02); V = np.where(weg[:, None], G, V)
        N = grad(s.f, V); V = V+N*lift; F = [(0, 1+j, 1+(j+1) % k) for j in range(k)]
        for i in range(sub-1):
            for j in range(k): a, b = 1+i*k+j, 1+i*k+(j+1) % k; F += [(a, a+k, b), (b, a+k, b+k)]
        s.add(V, N, orient(V, np.array(F), N), color(U) if callable(color) else color, W, mat)
    def blick(s, p0, n, form, gr, iris, seite, sg, weiss='#f4f6ff', rand='#14101c', ir=.62, schlitz=.3, mitte=(0, .02), lid=.3):
        """Scharfes Auge. form: Vieleck (außen = +u), gr: Größe"""
        O = np.array(form, float)
        for _ in range(2): O = np.stack([O*.78+np.roll(O, -1, 0)*.22, O*.22+np.roll(O, -1, 0)*.78], 1).reshape(-1, 2)
        O = O*gr*A(sg, 1); fr = s.frei(p0, n); c = O.mean(0); W = 'auge'+seite; s.setz(W, fr[0]); s.setz('zu'+seite, fr[0]); dk = col(rand)
        def innen(P, k=.93):
            D = np.roll(O, -1, 0)-O; N = np.stack([D[:, 1], -D[:, 0]], 1); N *= np.sign(((O-c)*N).sum(1))[:, None]; d = P-c; q = (d@N.T)/((O-c)*N).sum(1); return c+d/np.maximum(q.max(1)/k, 1)[:, None]
        B = lambda P, cc, l, sub=3: s.bild(fr, P, cc, l, W, sub)
        ob = np.maximum(0, (O-c)[:, 1]/gr); B(c+(O-c)*1.16+np.stack([0*ob, ob*gr*lid], 1), dk, .0022, 4); B(c+(O-c)*.97, lambda U: mix(col(weiss), col(weiss)*.6, step(.0, .5, (U[:, 1]-c[1])/gr)), .004, 4)
        t = np.arange(32)/32*2*PI; m = c+A(mitte[0]*sg, mitte[1])*gr; kr = lambda a, b, dx=0, dy=0: innen(m+A(dx, dy)*gr+np.stack([a*gr*cos(t), b*gr*sin(t)], 1)); ic = col(iris)
        B(kr(ir*1.12, ir*1.12), dk, .0055); B(kr(ir, ir), lambda U: mix(np.minimum(ic*1.5+.05, 1), ic*.35, step(-.45, .5, (U[:, 1]-m[1])/gr)), .007, 4); B(kr(schlitz*ir, ir*.8), col('#08060c'), .0085); B(kr(.15, .15, -.2, .2), col('#ffffff'), .01, 2)
        L = O[np.argsort(O[:, 0]*sg)]; a, b = L[0], L[-1]; P = [s.haut(fr[0]+fr[1]@A(*(a*(1-k)+b*k-A(0, gr*.25*sin(PI*k))), 0)) for k in np.linspace(0, 1, 8)]; s.rohr(P, gr*.11*np.array([.5, .9, 1, 1, 1, 1, .8, .4]), dk, 'zu'+seite, 6)
    def haut(s, p):
        p = A(*p)[None]
        for _ in range(14): p = p-grad(s.f, p)*np.clip(s.f(p), -.05, .05)[:, None]
        return p[0]
    def setz(s, n, p): i = s.ix[n]; s.pos[i] = p; s.bones[i] = (n, s.bones[i][1], tuple(p))
    def segel(s, K, dip, c, W, dick=.008, mat='nass', sub=6, m=7, bieg=(0, 0, 0), **k):
        """Flosse: K = Strahlen [(Wurzel, Spitze)], Haut dazwischen eingezogen. c: Farben Wurzel, Mitte, Rand, Strahl"""
        K = np.array(K, float); n = (len(K)-1)*sub+1; u = np.linspace(0, len(K)-1, n); g0 = [np.stack([np.interp(u, np.arange(len(K)), K[:, e, i]) for i in range(3)], 1) for e in (0, 1)]; f = u % 1; d = np.where((f < 1e-6) | (f > 1-1e-6), 0, sin(PI*np.clip(f, 0, 1))**.75)*dip; v = np.linspace(0, 1, m)
        P = np.stack([g0[0]+(g0[1]-g0[0])*(q*(1-d*q))[:, None]+A(*bieg)*(q*q) for q in v], 1); Fl = np.array([t for i in range(n-1) for j in range(m-1) for a in [i*m+j] for t in [(a, a+m, a+1), (a+1, a+m, a+m+1)]]); V0 = P.reshape(-1, 3); a, b, e = V0[Fl].transpose(1, 0, 2); fn = np.cross(b-a, e-a); N = np.zeros_like(V0)
        for i in range(3): np.add.at(N, Fl[:, i], fn)
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); U, Q = np.repeat(d/dip, m), np.tile(v, n); th = dick*(1.05-Q)*(1+1.3*(1-U)**4); c = [col(x) for x in c]; C = mix(mix(c[0], c[1], step(0, .55, Q)), c[2], step(.5, 1, Q)); C = mix(C, c[3], (1-U)**5*.85)
        for sg in (1, -1): NN = N*sg; V = V0+NN*th[:, None]; s.add(V, NN, orient(V, Fl, NN), C, W, mat, **k)
    def flammen(s, Z, cs, W, tris, h=.0085, baender=(-1, .86), k=.014):
        """Z: Zungen (Punkte, Radius)"""
        Z = [(spline(P, 9), q*np.array([.7, 1, .97, .8, .58, .38, .22, .1, .008])) for P, q in Z]; a, b, d = map(col, cs); D = lambda p: np.stack([dcone(p, P[i], P[i+1], R[i], R[i+1]) for P, R in Z for i in range(8)], 1)
        def f(p):
            X = D(p); r_ = X[:, :8].min(1)
            for i in range(1, len(Z)): r_ = smin(r_, X[:, i*8:i*8+8].min(1), k)
            return r_
        def par(p):
            X = np.stack([np.clip(((p-P[i])@(P[i+1]-P[i]))/((P[i+1]-P[i])@(P[i+1]-P[i])), 0, 1)+i for P, _ in Z for i in range(8)], 1)/8; w = np.exp(-(D(p)-D(p).min(1, keepdims=True))/.012); return (X*w).sum(1)/w.sum(1)
        A_ = np.concatenate([P for P, _ in Z]); q = max(R.max() for _, R in Z)
        def fc(V, N, r_): t = par(V); C = mix(a, b, step(.1, .5, t)); C = mix(C, d, step(.42, .88, t)*.85); C = mix(C, mix(a, b, .15), (r_ & 1) > 0); return mix(C, d*.85, (r_ & 2) > 0)
        s.sdf(f, A_.min(0)-q-.02, A_.max(0)+q*.6+.02, tris, fc, W, h=h, cuts=(lambda p: par(p)-baender[0], lambda p: baender[1]-par(p)), mat='feuer', hull=0)
    def kralle(s, p, d, l, q, c, W, **k): p, d = A(*p), A(*d)/np.linalg.norm(d); s.rohr([p-d*l*.2, p+d*l*.4, p+d*l*.75+A(0, -l*.08, 0), p+d*l+A(0, -l*.22, 0)], [q, q*.85, q*.5, q*.06], c, W, 7, **k)
    # ---- kleine Details ----
    def frei(s, p, n=None):
        """Rahmen an beliebiger Stelle der Haut"""
        p = A(*p)[None]
        for _ in range(14): p = p-grad(s.f, p)*np.clip(s.f(p), -.05, .05)[:, None]
        n = grad(s.f, p)[0] if n is None else A(*n)/np.linalg.norm(n); h = A(0, 1, 0) if abs(n[1]) < .9 else A(0, 0, -1); ex = np.cross(h, n); ex /= np.linalg.norm(ex); return p[0], np.stack([ex, np.cross(n, ex), n], 1)
    def punkt(s, p, a, b, c, W, dreh=0, n=None, mat='matt', lift=.004, seg=20):
        t = np.arange(seg)/seg*2*PI; O = np.stack([a*cos(t), b*sin(t)], 1)@A([cos(dreh), sin(dreh)], [-sin(dreh), cos(dreh)]); s.bild(s.frei(p, n), O, c, lift, W, 2, mat)
    def strich(s, P, r, c, W, n=9, off=.001, mat='matt'):
        P = spline(P, n)
        for _ in range(12): P = P-grad(s.f, P)*np.clip(s.f(P), -.05, .05)[:, None]
        u = np.linspace(-1, 1, n); s.rohr(P+grad(s.f, P)*off, r*(1-.75*abs(u)**3), c, W, 5, mat=mat)
    def fell(s, V, d_, ab, l, b, c, W, seed=1, mat='matt'):
        """Fellstriche: kleine spitze Büschel, spiegelgleich verteilt"""
        g = np.random.default_rng(seed); V = V[V[:, 0] > .02]; V = V[g.permutation(len(V))]; P = []
        for v in V:
            if all(np.linalg.norm(v-q) > ab for q in P): P.append(v)
        for v in P:
            k = g.random(3)
            for x in (1, -1):
                v_ = v*A(x, 1, 1); fr = s.frei(v_); n = fr[1][:, 2]; d = d_(v_); d = d-n*(d@n); d /= max(np.linalg.norm(d), 1e-6); M = np.stack([np.cross(d, n), d, n], 1); L_ = l*(.7+.6*k[0]); O = [(0, 0), (b, L_*.3), (b*.3, L_*.75), (0, L_), (-b*.3, L_*.6), (-b*.8, L_*.25)]
                s.bild((fr[0], M), O, c(v_) if callable(c) else c, .003, W, 1, mat)
    def braue(s, x, y, l, neig, r, c, seite):
        sg = 1 if x > 0 else -1; u = np.linspace(-1, 1, 9); s.rohr([s.auf(x+t*l*sg, y+neig*t*l-.25*l*t*t, r*.45)[0] for t in u], r*(1-.72*(u*.5+.5)**2)*np.minimum(1, 1.55-abs(u)*.8), c, 'braue'+seite, 8)
    def mund(s, x, y, w, h, W='mundAuf', zahn=0):
        fr = s.rahmen(x, y); t = np.arange(32)/32*2*PI; ob = lambda u: h*.16*(u/w)**2; O = np.stack([w*cos(t), np.where(sin(t) > 0, 0, h*sin(t))], 1); O[:, 1] = np.where(sin(t) > 0, ob(O[:, 0])+h*.06*sin(t), O[:, 1]+ob(O[:, 0])*abs(cos(t)))
        s.bild(fr, O*1.12+A(0, h*.03), col('#3a0f22'), .003, W); s.bild(fr, O, lambda U: mix(col('#7a1a34'), col('#4a0c22'), step(-.4*h, 0, U[:, 1])), .0055, W)
        Z = np.stack([w*.6*cos(t), -h*.74+h*.36*sin(t)], 1); Z[:, 1] = np.maximum(Z[:, 1], -h*np.sqrt(np.maximum(0, 1-(Z[:, 0]/w)**2))*.95); s.bild(fr, Z, lambda U: mix(col('#ff6f86'), col('#ff9aa8'), step(-h, -.4*h, U[:, 1])), .008, W)
        for d in ((-1, 1) if zahn else ()): s.bild(fr, [(d*w*.62, h*.05), (d*w*.34, h*.02), (d*w*.47, -h*.4)][::d], col('#ffffff'), .0105, W, 2)
    def wuchs(s, g, spec):
        """Körperbau einer Stufe: spec = Größe je Knochen (sonst wie der Elternknochen), g = Gesamtgröße. Wird fest ins Netz gerechnet."""
        S = np.ones((len(s.bones), 3)); P = s.pos.copy(); alt = s.pos.copy()
        for i, (n, par, _) in enumerate(s.bones):
            j = s.ix[par] if par else None; S[i] = spec[n] if n in spec else spec[n[:-1]] if n[:-1] in spec else S[j] if par else 1
            if par: P[i] = P[j]+S[j]*(alt[i]-alt[j])
        def w(q):
            V, N, F, C, W = q; X = np.einsum('vb,vbk->vk', W, (V[:, None]-alt)*S+P); M = (W@(1/S))*N; return X, M/np.maximum(np.linalg.norm(M, axis=1, keepdims=True), 1e-12), F, C, W
        s.parts = {k: [w(q) for q in v] for k, v in s.parts.items()}; s.hull = [w(q) for q in s.hull]; u = A(0, min(q[0][:, 1].min() for q in s.parts.get('matt', [])+s.parts.get('nass', [])), 0)
        mv = lambda q: ((q[0]-u)*g, *q[1:]); s.parts = {k: [mv(q) for q in v] for k, v in s.parts.items()}; s.hull = [mv(q) for q in s.hull]; P[1:] -= u; s.pos = P*g; s.bones = [(n, p, tuple(s.pos[i])) for i, (n, p, _) in enumerate(s.bones)]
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
            h = s.haltung.get(n, {})
            if 's' in h: d['scale'] = [1+x for x in h['s']]
            nodes.append(d)
        ib = np.tile(np.eye(4), (nb, 1, 1)); ib[:, 3, :3] = -s.pos      # spaltenweise
        nodes += [dict(name=s.name, mesh=0, skin=0), dict(name=s.name+'_Kontur', mesh=1, skin=0), dict(name=s.name+'_Modell', children=[0, nb, nb+1])]
        an = []
        for name, (dur, fn) in anims.items():
            k = int(round(dur*24))+1; T = np.linspace(0, dur, k); tr = {}
            for i, t in enumerate(T):
                fr_ = fn(t/dur); hk = 1-.85*min(1, t/dur*2.2) if name == 'Faint' else 1
                for b, h in s.haltung.items():
                    ch = dict(fr_.get(b, {})); fr_[b] = ch
                    for c, v in h.items(): ch[c] = tuple(np.array(ch.get(c, (1, 1, 1) if c == 's' else (0, 0, 0)))+np.array(v)*(1 if c == 's' else hk))
                for b, ch in fr_.items():
                    for c, v in ch.items(): tr.setdefault((b, c), {})[i] = v
            ti = acc(T.astype('<f4'), 5126, 'SCALAR', mm=True); S, Ch = [], []
            for (b, c), v in tr.items():
                base = {'r': (0, 0, 0), 't': (0, 0, 0), 's': (1, 1, 1)}[c]; a = np.array([v.get(i, base) for i in range(k)], float)
                if c == 'r':
                    q = []
                    for x, y, z in a/2:
                        cx, sx, cy, sy, cz, sz = cos(x), sin(x), cos(y), sin(y), cos(z), sin(z)
                        q.append((sx*cy*cz-cx*sy*sz, cx*sy*cz+sx*cy*sz, cx*cy*sz-sx*sy*cz, cx*cy*cz+sx*sy*sz))
                    for w in range(1, len(q)):
                        if np.dot(q[w], q[w-1]) < 0: q[w] = tuple(-np.array(q[w]))
                    a = np.array(q)
                if c == 't': a = a*s.tf+np.array(nodes[s.ix[b]]['translation'])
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
def gesicht(zu=0, auf=0):
    a, z = (.001, 1) if zu else (1, .001); return {'augeL': {'s': (a,)*3}, 'augeR': {'s': (a,)*3}, 'zuL': {'s': (z,)*3}, 'zuR': {'s': (z,)*3}, 'kiefer': {'r': (.62*auf, 0, 0)}}
GN = [(n, 'kopf', (0, 0, 0)) for n in ('augeL', 'augeR', 'zuL', 'zuR')]
def keys(t, *kv):
    for (a, x), (b, y) in zip(kv, kv[1:]):
        if t <= b: u = np.clip((t-a)/(b-a), 0, 1); u = u*u*(3-2*u); return np.array(x)*(1-u)+np.array(y)*u
    return np.array(kv[-1][1])
VORN, HINTEN = ('vL', 'vR'), ('hL', 'hR')
def vier(extra, tief, schritt, typisch, td):
    def idle(t):
        b = sin(W2*2*t); tw = max(0, 1-abs(t-.35)/.03)
        return {'brust': {'r': (.012*b, 0, 0), 's': (1+.012*b, 1+.012*b, 1)}, 'hals': {'r': (-.02*b, .1*sin(W2*t), 0)}, 'kopf': {'r': (.02*b, .16*sin(W2*t+.3), .03*sin(W2*t))}, 'ohrL': {'r': (0, 0, -.35*tw)}, 'ohrR': {'r': (0, .1*b, 0)}, **gesicht(abs(t-.62) < .02), **extra(t, 1)}
    def walk(t):
        d = {'root': {'t': (0, .02*sin(W2*2*t), 0)}, 'huefte': {'r': (0, .05*sin(W2*t), .035*sin(W2*t))}, 'brust': {'r': (0, -.08*sin(W2*t), -.035*sin(W2*t))}, 'hals': {'r': (.05*sin(W2*2*t+.5), .03*sin(W2*t), 0)}, 'kopf': {'r': (-.04*sin(W2*2*t+.5), 0, 0)}}
        for n, ph in (('vL', 0), ('hR', .1), ('vR', .5), ('hL', .6)): a = W2*(t+ph); v = n[0] == 'v'; d[n+'1'] = {'r': (schritt*sin(a), 0, 0)}; d[n+'2'] = {'r': (schritt*(1.5 if v else 1.1)*max(0, cos(a))**1.3*(1 if v else .9), 0, 0)}
        return {**d, **gesicht(), **extra(t, 2)}
    def attack(t):
        z = keys(t, (0, 0), (.3, -.18), (.46, .62), (.58, .6), (1, 0)); q = keys(t, (0, 0), (.3, .1), (.43, -.3), (.56, .1), (1, 0)); h = .2*max(0, sin(PI*np.clip((t-.3)/.24, 0, 1))); v = keys(t, (0, 0), (.3, .35), (.43, -.95), (.56, -.1), (1, 0)); hi = keys(t, (0, 0), (.3, -.3), (.44, .75), (.58, -.1), (1, 0)); k = keys(t, (0, 0), (.3, .35), (.45, -.15), (1, 0))
        d = {'root': {'t': (0, h-.05*k, z), 'r': (q, 0, 0)}, 'hals': {'r': (keys(t, (0, 0), (.3, -.2), (.48, .35), (.6, .15), (1, 0)), 0, 0)}, 'kopf': {'r': (keys(t, (0, 0), (.3, .2), (.44, -.25), (.52, .1), (1, 0)), 0, 0)}}; o = keys(t, (0, 0), (.25, -.45), (.65, -.45), (1, 0)); d['ohrL'] = d['ohrR'] = {'r': (o, 0, 0)}
        for n in VORN: d[n+'1'] = {'r': (v, 0, 0)}; d[n+'2'] = {'r': (keys(t, (0, 0), (.36, 0), (.41, .9), (.5, 0), (1, 0)), 0, 0)}
        for n in HINTEN: d[n+'1'] = {'r': (hi, 0, 0)}
        return {**d, **gesicht(auf=keys(t, (0, 0), (.28, .15), (.42, 1), (.52, .9), (.58, .1), (1, 0))), **extra(t, 3)}
    def faint(t):
        k = keys(t, (0, 0), (.12, 0), (.6, 1), (.68, .96), (1, 1)); d = {'root': {'t': (0, -tief*k, 0)}, 'huefte': {'r': (0, 0, .08*k)}, 'hals': {'r': (.75*k, .15*k, .1*k)}, 'kopf': {'r': (-.2*k, 0, .2*k)}, 'ohrL': {'r': (-.3*k, 0, 0)}, 'ohrR': {'r': (-.3*k, 0, 0)}}
        for n in VORN: d[n+'1'] = {'r': (-1.35*k, 0, 0)}
        for n in HINTEN: d[n+'1'] = {'r': (1.3*k, 0, 0)}
        return {**d, **gesicht(t > .35), **extra(t, 0)}
    return {'Idle': (3.5, idle), 'Walk': (1., walk), 'Attack': (1., attack), 'Faint': (1.5, faint), 'Emote': (td, typisch)}
def beine(x, xh, vz, hz, y1, yk, vk, hk): return [b for n, sx, xx, z, k, p in (('vL', 1, x, vz, vk, 'brust'), ('vR', -1, x, vz, vk, 'brust'), ('hL', 1, xh, hz, hk, 'huefte'), ('hR', -1, xh, hz, hk, 'huefte')) for b in ((n+'1', p, (sx*xx, y1, z)), (n+'2', n+'1', (sx*xx, yk, k)))]
def spg(p): return np.stack([abs(p[:, 0]), p[:, 1], p[:, 2]], 1)      # spiegelgleich
MATS = dict(matt=.78, nass=.32, glanz=.15, auge=.45, feuer=0)
ZORN = [(-1, -.38), (-.72, -.62), (.1, -.62), (.75, -.2), (1.05, .5), (.2, .22)]

# ==================== GLIMMKO: Glutfuchs ====================
def glut(out, name, st):
    T = [(0, .64, -.4), (0, .6, -.58), (0, .68, -.76), (0, .86, -.88)]
    m = Modell(name, [('root', None, (0, 0, 0)), ('huefte', 'root', (0, .62, -.26)), ('brust', 'huefte', (0, .62, .06)), ('hals', 'brust', (0, .7, .28)), ('kopf', 'hals', (0, .97, .42)), ('kiefer', 'kopf', (0, .955, .5)), ('ohrL', 'kopf', (.075, 1.08, .42)), ('ohrR', 'kopf', (-.075, 1.08, .42))]+beine(.11, .115, .21, -.27, .55, .3, .19, -.4)+[(f'schweif{i+1}', f'schweif{i}' if i else 'huefte', T[i]) for i in range(3)]+[('flamme', 'schweif3', T[3]), ('maehne1', 'kopf', (0, 1.07, .38)), ('maehne2', 'hals', (0, .85, .26))]+GN)
    m.ol = col('#1a0c12'); rot_, or_, kohle, cr = col(('', '#f4702a', '#e64f20', '#d8391b')[st]), col(('', '#ff9a48', '#f97a34', '#f2662a')[st]), col('#2b2029'), col('#f7e4c0')
    TS = spline(T, 13); TR = np.linspace(.04, .062, 13); ym = .94
    def rumpf(p):
        q = spg(p); d = sm(.09, dell(q, (0, .6, .19), (.135, .18, .19)), dell(q, (0, .635, -.06), (.098, .11, .22)), dell(q, (0, .615, -.27), (.118, .135, .16)))
        d = sm(.06, d, dcone(q, (0, .68, .26), (0, .96, .41), .125, .082), dell(q, (.085, .6, .2), (.062, .15, .1)), dell(q, (.085, .55, -.27), (.068, .17, .125), rot(.25, 0, 0)))
        d = sm(.035, d, dcone(q, (.108, .52, .2), (.112, .31, .185), .062, .04), dcone(q, (.115, .46, -.22), (.118, .3, -.405), .07, .036)); d = sm(.025, d, dcone(q, (.112, .31, .185), (.112, .07, .225), .038, .03), dcone(q, (.118, .3, -.405), (.118, .07, -.33), .035, .03))
        d = sm(.02, d, dell(q, (.113, .042, .265), (.047, .042, .078)), dell(q, (.118, .042, -.29), (.047, .042, .078)))
        return smin(d, np.min([dcone(p, TS[i], TS[i+1], TR[i], TR[i+1]) for i in range(12)], 0), .05)
    def kopf(p):
        q = spg(p); d = sm(.045, dell(q, (0, 1.015, .45), (.108, .09, .125)), dcone(q, (0, .985, .52), (0, .962, .735), .066, .028)); d = sm(.02, d, dcone(q, (.028, 1.052, .56), (.1, 1.085, .47), .018, .012))   # Brauenwulst
        d = sm(.025, d, dcone(q, (.07, .975, .43), (.195, .93, .29), .058, .004), dcone(q, (.06, .94, .42), (.15, .845, .32), .052, .004))
        mund = smax(.5-p[:, 2], p[:, 1]-ym-.05*np.maximum(0, .62-p[:, 2]), .01); return smax(d, -mund, .008)
    def ohr(p):
        q = spg(p); d = sm(.03, dell(q, (.092, 1.13, .415), (.05, .1, .032), rot(-.12, 0, -.3)), dcone(q, (.1, 1.16, .41), (.155, 1.37, .35), .036, .003)); return smax(d, -dell(q, (.1, 1.155, .452), (.03, .11, .036), rot(-.15, .1, -.3)), .01)
    f = lambda p: smax(smin(smin(rumpf(p), kopf(p), .05), ohr(p), .025), .003-p[:, 1], .012); m.f = f
    seg = [((0, .62, -.34), (0, .63, -.1), .12, .1), ((0, .61, .08), (0, .64, .22), .13, .13), ((0, .74, .3), (0, .9, .38), .11, .09), ((0, 1.0, .42), (0, .97, .7), .1, .03)]; nm = ['huefte', 'brust', 'hals', 'kopf']
    for n, x in (('vL', .11), ('vR', -.11)): seg += [((x, .5, .2), (x, .34, .187), .055, .04), ((x, .28, .19), (x, .04, .25), .038, .045)]; nm += [n+'1', n+'2']
    for n, x in (('hL', .116), ('hR', -.116)): seg += [((x, .5, -.24), (x, .33, -.38), .09, .04), ((x, .28, -.4), (x, .04, -.3), .036, .045)]; nm += [n+'1', n+'2']
    for i in range(3): seg.append((A(*T[i])+A(0, 0, -.05 if not i else 0), T[i+1], .045+.005*i, .05+.005*i)); nm.append(f'schweif{i+1}')
    for S_, x in (('L', 1), ('R', -1)): seg.append(((x*.09, 1.15, .41), (x*.155, 1.37, .35), .045, .01)); nm.append('ohr'+S_)
    W = m.skin(nm, seg, .018)
    socke = lambda p: np.where(p[:, 2] < -.5, .3, p[:, 1]-np.where(p[:, 2] > -.02, .33+.5*(p[:, 2]-.19), .3-.35*(p[:, 2]+.36))+(0, .13, .05, 0)[st])
    brust = lambda p: np.where(p[:, 2] > .02, smax(abs(p[:, 0])-.078+.1*step(.9, .98, p[:, 1])*0, np.where(p[:, 1] < .95, (.2+.42*(p[:, 1]-.45))-p[:, 2]+.02*sin(p[:, 1]*55), .3), .01), .3)+.3*(p[:, 1] < .42)+.3*((p[:, 1] > .93))
    def maske(p):                      # dunkler Streifen durch das Auge bis zur Wange
        q = spg(p); return smax(abs(q[:, 1]-(1.022+.28*(.55-q[:, 2])))-(.022+.16*np.maximum(0, .55-q[:, 2])), smax(.36-q[:, 2], q[:, 2]-.66+.8*np.maximum(0, .045-q[:, 0]), .01), .01)
    lefze = lambda p: np.where(p[:, 2] > .33, p[:, 1]-(.962+.12*np.maximum(0, .6-p[:, 2])-.35*np.maximum(0, .42-p[:, 2])), .3)*(p[:, 1] > .86)+.3*(p[:, 1] <= .86)
    spitz = lambda p: 1.235+.25*(abs(p[:, 0])-.12)-p[:, 1]
    def fell(V, N, r):
        C = mix(rot_, or_, step(.4, -.6, N[:, 1])*.75); C = mix(C, col(('', '#dc4c1c', '#c03418', '#a82416')[st]), step(.35, .95, N[:, 1])*(V[:, 2] < .3)*.75); C = mix(C, cr, ((r & 2) > 0)); C = mix(C, kohle, ((r & 1) > 0) | ((r & 16) > 0)); C = mix(C, cr, ((r & 8) > 0)); C = mix(C, kohle, ((r & 4) > 0))
        q = spg(V); i = dell(q, (.1, 1.155, .452), (.034, .115, .042), rot(-.15, .1, -.3)); C = mix(C, col('#5a1a1e'), (i < 0)*(V[:, 1] > 1.06)*1.); return mix(C, col('#5c1020'), (N[:, 1] < -.6)*(V[:, 2] > .52)*(V[:, 1] > .9)*1.)
    m.sdf(f, (-.23, -.02, -1.0), (.23, 1.42, .8), (0, 12000, 15000, 19000)[st], fell, W, h=.0085, cuts=(socke, brust, maske, lefze, spitz), hull=.0045)
    kf = lambda p: smax(smin(dcone(p, (0, .925, .47), (0, .921, .69), .05, .021), dcone(p, (0, .9, .5), (0, .905, .6), .03, .02), .02), p[:, 1]-ym+.003-.05*np.maximum(0, .62-p[:, 2]), .006)
    m.sdf(kf, (-.08, .83, .4), (.08, .99, .74), 1500, lambda V, N, r: mix(cr, col('#5c1020'), (N[:, 1] > .7)*1.), 'kiefer', h=.006, hull=.004)
    m.ball((0, .942, .61), (.02, .008, .085), col('#e8506a'), 'kiefer', seg=12, mat='nass')
    for x in (1, -1):
        for z, l in ((.705, .036), (.672, .018), (.645, .016), (.615, .014)): m.rohr([(x*(.021+.13*(.705-z)), ym+.012, z), (x*(.022+.13*(.705-z)), ym-l*.5, z), (x*(.02+.13*(.705-z)), ym-l, z-.003)], [.0075, .006, .0005], col('#fffaf0'), 'kopf', 6, mat='glanz')
        m.rohr([(x*.017, ym-.01, .685), (x*.018, ym+.02, .686)], [.006, .0006], col('#fffaf0'), 'kiefer', 6, mat='glanz')
        for z, w in ((.265, 'v'), (-.29, 'h')):
            for d in (-.026, 0, .026): m.kralle((x*.115+d, .028, z+.066-abs(d)*.35), (d*4, -.12, 1), .042, .0105, col('#0f0b10'), w+('L' if x > 0 else 'R')+'2', mat='glanz')
        m.blick((x*.086, 1.028, .535), (x*.8, .12, .62), ZORN, .05, '#28c8ff', 'L' if x > 0 else 'R', x, rand='#0d090f', schlitz=.28)
    m.ball((0, .972, .757), (.021, .016, .018), lambda U: mix(col('#0d090f'), col('#4a3c48'), step(.3, .95, U[:, 1])), 'kopf', seg=14, mat='glanz')
    for x, y, l, q in ((0, .8, .17, .055), (.05, .78, .15, .045), (-.05, .78, .15, .045), (0, .7, .17, .055), (.06, .69, .14, .045), (-.06, .69, .14, .045), (0, .6, .15, .05))[:(0, 3, 4, 7)[st]]:
        p = m.haut((x, y, .5)); m.rohr(spline([p-A(0, -.02, .03), p+A(x*.2, -l*.45, .012), p+A(x*.35, -l, .035)], 7), q*np.array([.7, 1, .92, .7, .45, .22, .02]), cr, W(p[None]), 9, hull=.004)
    HE = ('#ffd84e', '#ff9a18', '#ec3410'); HM = ('#f4591c', '#ffb224', '#ec3410')
    # Feuermähne: lodert vom Kopf bis zu den Schultern nach hinten
    def zunge(p, yaw, hoch, l, q, w=1.):  # Wurzel, Seite, Steigung, Länge, Dicke, Schwung
        p = A(*p); d = A(sin(yaw)*cos(hoch), sin(hoch), -cos(yaw)*cos(hoch)); u = A(0, 1, 0)-d*d[1]; u /= np.linalg.norm(u); return [p-d*q*1.1, p+d*l*.3-u*l*.07*w, p+d*l*.62-u*l*.02*w, p+d*l*.85+u*l*.12*w, p+d*l+u*l*.3*w], q
    if st == 1: m.flammen([zunge((0, 1.07, .47), 0, .95, .25, .04)]+[zunge((x*.03, 1.065, .44), x*.5, .6, .17, .03) for x in (1, -1)], HM, 'maehne1', 1500, h=.007, k=.02)
    else: m.flammen([zunge((0, 1.07, .47), 0, .85, .36, .042)]+[zunge((x*.035, 1.06, .42), x*.35, .5, .33, .042) for x in (1, -1)]+[zunge((0, 1.05, .4), 0, .35, .4, .05)]+[zunge((x*.05, 1.01, .37), x*.45, .12, .3, .042) for x in (1, -1)], HM, 'maehne1', 5200, h=.007, k=.02)
    if st == 2: m.flammen([zunge((0, .97, .34), 0, .32, .32, .052), zunge((0, .88, .27), 0, .28, .28, .05)]+[zunge((x*.06, .94, .34), x*.4, .1, .24, .042) for x in (1, -1)], HM, 'maehne2', 3000, h=.0075, k=.022)
    if st == 3: m.flammen([zunge((0, .97, .34), 0, .3, .42, .058), zunge((0, .87, .27), 0, .25, .42, .06), zunge((0, .79, .17), 0, .22, .36, .05)]+[z for x in (1, -1) for z in (zunge((x*.06, .93, .34), x*.4, .05, .34, .048), zunge((x*.085, .84, .28), x*.4, -.05, .34, .05), zunge((x*.09, .75, .24), x*.35, -.12, .28, .042))], HM, 'maehne2', 6500, h=.0075, k=.022)
    # Flammenschweif: eine große, gedrehte Flamme mit vielen Spitzen
    e = A(*T[3]); Z = [([e+A(0, -.12, .06), e+A(0, .06, -.07), e+A(-.02, .25, -.13), e+A(.03, .45, -.07), e+A(-.01, .66, .02), e+A(.03, .8, .1)], .125)]
    for i, (a, h, l) in enumerate(((.2, .0, .42), (1.1, .06, .34), (2.0, -.02, .46), (2.9, .07, .33), (3.8, .0, .44), (4.7, .05, .36), (5.6, -.03, .4))[::(0, 2, 1, 1)[st]]):
        o = A(cos(a), 0, sin(a)); tw = A(-sin(a), 0, cos(a)); b = e+A(0, h, -.06); Z.append(([b+o*.04-A(0, .06, 0), b+o*.115+A(0, l*.25, 0), b+o*.13+tw*.03+A(0, l*.55, 0), b+o*.1+tw*.06+A(0, l*.8, 0), b+o*.13+tw*.07+A(0, l, 0)], .06))
    m.flammen(Z, HE, 'flamme', (0, 3200, 5200, 7500)[st], h=.0105, k=.03)
    def ex(t, k):
        if k == 0: q = keys(t, (0, 0), (.12, 0), (.6, 1), (1, 1)); g = 1-.65*q; return {**{f'schweif{i+1}': {'r': (-.18*q, 0, 0)} for i in range(3)}, 'flamme': {'s': (g,)*3}, 'maehne1': {'s': (g,)*3}, 'maehne2': {'s': (g,)*3}}
        n = {1: 6, 2: 2, 3: 4}[k]; g = keys(t, (0, 1), (.3, 1.1), (.46, 1.45), (.65, 1.25), (1, 1)) if k == 3 else 1; w = lambda o, a: g*(1+a*sin(W2*n*t+o)+a*.4*sin(W2*2*n*t+o))
        return {**{f'schweif{i+1}': {'r': (.05*sin(W2*2*t-i*.6), .16*sin(W2*t-i*.7), 0)} for i in range(3)}, 'flamme': {'s': (w(0, .04), w(1, .08), w(2, .04)), 'r': (.07*sin(W2*n*t+.5), 0, .07*sin(W2*n*t))}, 'maehne1': {'s': (1, w(2, .07), w(3, .06))}, 'maehne2': {'s': (1, w(4, .07), w(5, .06))}}
    def typisch(t):                     # duckt sich, heult, Mähne und Schweif lodern auf
        a = keys(t, (0, 0), (.18, 1), (.3, 0), (1, 0)); b = keys(t, (0, 0), (.22, 0), (.36, 1), (.7, 1), (.86, 0), (1, 0)); e = ex(t, 1); z = .03*sin(W2*24*t)*b; f = 1+.6*b
        for n in ('flamme', 'maehne1', 'maehne2'): e[n]['s'] = tuple(np.array(e[n]['s'])*f)
        e['schweif1'] = {'r': (.3*b, .1*sin(W2*2*t), 0)}
        return {**e, **gesicht(.4 < t < .68, auf=.75*b), 'root': {'t': (0, -.05*a, -.04*a)}, 'huefte': {'r': (.12*a-.1*b, 0, 0)}, 'hals': {'r': (.35*a-.45*b, 0, 0)}, 'kopf': {'r': (-.15*a-.55*b+z, 0, 0)}, 'ohrL': {'r': (-.5*b, 0, 0)}, 'ohrR': {'r': (-.5*b, 0, 0)}, **{n+'1': {'r': (-.25*a+.1*b, 0, 0)} for n in VORN}, **{n+'2': {'r': (.25*a, 0, 0)} for n in VORN}}
    m.haltung = {'hals': {'r': (.1, 0, 0)}, 'kopf': {'r': (.04, 0, 0), 's': (.2, .2, .2)}, 'vL1': {'r': (-.14, 0, 0)}, 'vR1': {'r': (.1, 0, 0)}, 'hL1': {'r': (.12, 0, 0)}, 'hR1': {'r': (-.1, 0, 0)}}
    if st == 1: m.wuchs(.66, dict(huefte=(1, .95, .8), brust=(1, .95, .8), hals=(.92, .66, .68), kopf=(1.3, 1.3, 1.08), ohr=(1.5, 1.45, 1.4), auge=(1.72, 1.72, 1.4), zu=(1.72, 1.72, 1.4), vL1=(1.2, .6, 1.12), vR1=(1.2, .6, 1.12), hL1=(1.12, .6, 1.0), hR1=(1.12, .6, 1.0), schweif1=(1.1, .8, .8), flamme=(.58, .5, .58))); m.tf = .66*.6
    if st == 2: m.wuchs(.84, dict(huefte=(.96, .96, .92), brust=(.96, .96, .92), hals=(.92, .86, .86), kopf=(1.1, 1.1, 1.04), ohr=(1.22, 1.22, 1.2), auge=(1.26, 1.26, 1.15), zu=(1.26, 1.26, 1.15), vL1=(1.04, .84, 1), vR1=(1.04, .84, 1), hL1=(1.02, .84, .98), hR1=(1.02, .84, .98), flamme=(.8, .78, .8))); m.tf = .84*.84
    m.save(out, vier(ex, .43, .48, typisch, 3.2), MATS)

# ==================== MOOSEL: Waldhirsch mit Blättermantel ====================
def wald(out, name, st):
    m = Modell(name, [('root', None, (0, 0, 0)), ('huefte', 'root', (0, .68, -.3)), ('brust', 'huefte', (0, .68, .04)), ('hals', 'brust', (0, .82, .3)), ('kopf', 'hals', (0, 1.03, .52)), ('kiefer', 'kopf', (0, .97, .58)), ('ohrL', 'kopf', (.1, 1.08, .5)), ('ohrR', 'kopf', (-.1, 1.08, .5)), ('schweif', 'huefte', (0, .76, -.5))]+beine(.155, .145, .2, -.33, .58, .32, .2, -.44)+GN)
    m.ol = col('#101c14'); fell_, hell, erde, horn = col(('', '#e8d09a', '#dfc58c', '#d9bf86')[st]), col('#f7efcf'), col('#3a2620'), col('#7a5532'); ym = .93
    def rumpf(p):
        q = spg(p); d = sm(.1, dell(q, (0, .68, .2), (.2, .235, .24)), dell(q, (0, .82, .1), (.12, .15, .22)), dell(q, (0, .67, -.08), (.17, .175, .26)), dell(q, (0, .7, -.32), (.16, .175, .18)))
        d = sm(.07, d, dcone(q, (0, .8, .28), (0, 1.02, .5), .165, .1), dell(q, (.13, .66, .2), (.085, .19, .13)), dell(q, (.105, .62, -.33), (.09, .2, .15), rot(.25, 0, 0)))
        d = sm(.045, d, dcone(q, (.152, .55, .2), (.158, .34, .2), .085, .056), dcone(q, (.145, .52, -.28), (.148, .33, -.45), .09, .05)); d = sm(.03, d, dcone(q, (.158, .34, .2), (.158, .1, .215), .054, .043), dcone(q, (.148, .33, -.45), (.15, .1, -.38), .048, .043))
        return sm(.018, d, *[smax(dcone(q, (x, .11, z), (x, -.02, z+.035), .045, .083), .003-p[:, 1], .01) for x, z in ((.158, .218), (.15, -.375))])
    def kopf(p):
        q = spg(p); d = sm(.05, dell(q, (0, 1.05, .54), (.098, .095, .125)), dcone(q, (0, 1.01, .62), (0, .955, .8), .072, .05), dell(q, (0, .95, .815), (.055, .045, .05))); d = sm(.02, d, dcone(q, (.035, 1.09, .64), (.09, 1.12, .55), .02, .014))
        mund = smax(.63-p[:, 2], p[:, 1]-ym-.18*np.maximum(0, .76-p[:, 2]), .01); return smax(smax(d, -mund, .008), -dell(q, (.026, .957, .865), (.011, .009, .018)), .006)
    f = lambda p: smax(smin(rumpf(p), kopf(p), .05), .003-p[:, 1], .01); m.f = f
    seg = [((0, .69, -.38), (0, .69, -.1), .17, .16), ((0, .7, .08), (0, .75, .22), .2, .18), ((0, .86, .33), (0, .97, .44), .14, .11), ((0, 1.05, .52), (0, .96, .8), .1, .05)]; nm = ['huefte', 'brust', 'hals', 'kopf']
    for n, x in (('vL', .155), ('vR', -.155)): seg += [((x, .54, .2), (x, .37, .2), .08, .056), ((x, .31, .2), (x, .04, .225), .053, .07)]; nm += [n+'1', n+'2']
    for n, x in (('hL', .147), ('hR', -.147)): seg += [((x, .56, -.3), (x, .36, -.43), .11, .05), ((x, .3, -.44), (x, .04, -.36), .048, .07)]; nm += [n+'1', n+'2']
    W = m.skin(nm, seg, .02)
    bein = lambda p: np.where(p[:, 2] > .5, .3, p[:, 1]-np.where(p[:, 2] > -.05, .37+.35*(p[:, 2]-.2), .36-.3*(p[:, 2]+.4)))
    huf = lambda p: np.where(p[:, 2] > .5, .3, p[:, 1]-.088); q_ = spg
    blesse = lambda p: np.where(p[:, 2] > .56, abs(p[:, 0])-(.02+.045*step(.7, .8, p[:, 2])+.03*step(.62, .56, p[:, 2])), .3)+.3*(p[:, 1] < .93+.0*p[:, 2])
    def mantel(v):                      # Hals, Schultern, Rückenkamm
        y, z, x = v[:, 1], v[:, 2], abs(v[:, 0]); un = .64-.12*step(.05, .28, z)*step(.16, .05, x); un = un+.17*step(.12, -.3, z); return (z > (0, .27, .08, -1)[st]) & (y > (0, .7, 0, 0)[st]) & (z < .47) & (y > un) & (z > -.46) & (y < 1.06) & ((z < .38) | (y < 1.02))
    def haut(V, N, r):
        C = mix(fell_, hell, step(.1, -.8, N[:, 1])*.8); C = mix(C, col('#a67a42'), step(.1, .95, N[:, 1])*.8); C = mix(C, col('#0f3a26'), mantel(V)*.95); C = mix(C, erde, (r & 1) > 0); C = mix(C, col('#8a6a44'), (r & 2) > 0); C = mix(C, hell, (r & 4) > 0); C = mix(C, col('#231a18'), step(.822, .835, V[:, 2])*(V[:, 1] > .935)); return mix(C, col('#5c1020'), (N[:, 1] < -.6)*(V[:, 2] > .66)*(V[:, 1] > .9)*1.)
    m.sdf(f, (-.28, -.02, -.62), (.28, 1.2, .9), (0, 9500, 12000, 14000)[st], haut, W, h=.0095, cuts=(bein, huf, blesse), hull=.0048)
    kf = lambda p: smax(dcone(p, (0, .955, .6), (0, .915, .8), .055, .036), p[:, 1]-ym+.003-.18*np.maximum(0, .76-p[:, 2]), .006)
    m.sdf(kf, (-.08, .85, .5), (.08, 1.03, .87), 1200, lambda V, N, r: mix(hell*.9, col('#5c1020'), (N[:, 1] > .7)*1.), 'kiefer', h=.0065, hull=.004)
    # Geweih: ein Stück Holz, Sprossen nach vorn
    kurz = {1: [([(.05, 1.13, .53), (.075, 1.18, .5), (.1, 1.25, .49)], .036, .018)], 2: [([(.05, 1.13, .53), (.13, 1.23, .44), (.24, 1.36, .38), (.27, 1.54, .44)], .048, .011), ([(.12, 1.22, .45), (.16, 1.3, .58), (.15, 1.42, .66)], .032, .009), ([(.23, 1.34, .385), (.33, 1.41, .33), (.36, 1.5, .33)], .027, .008)]}
    sp = kurz.get(st) or [([(.05, 1.13, .53), (.16, 1.24, .42), (.34, 1.37, .34), (.45, 1.57, .38), (.4, 1.78, .5)], .054, .014), ([(.12, 1.21, .45), (.17, 1.27, .6), (.16, 1.4, .72)], .037, .009), ([(.3, 1.34, .35), (.3, 1.48, .48), (.24, 1.6, .56)], .035, .009), ([(.42, 1.48, .35), (.54, 1.58, .32), (.62, 1.74, .36)], .027, .006), ([(.2, 1.27, .4), (.24, 1.36, .26), (.22, 1.48, .16)], .025, .006)]
    sp = [(spline(P, 9), np.linspace(1, 0, 9)**.8*(a-b)+b) for P, a, b in sp]; gew = lambda p: sm(.014, *[np.min([dcone(spg(p), P[i], P[i+1], R[i], R[i+1]) for i in range(8)], 0) for P, R in sp])+.0025*sin(p[:, 1]*70+9*sin(p[:, 0]*22))
    m.sdf(gew, (-.7, 1.05, .1), (.7, 1.85, .78), (0, 900, 3200, 6500)[st], lambda V, N, r: mix(mix(erde, horn, step(1.1, 1.45, V[:, 1])), col('#d2b98a'), step(1.45, 1.8, V[:, 1]+.1*sin(V[:, 0]*60)*.3))*(1+.18*sin(V[:, 1]*70+9*sin(V[:, 0]*22)))[:, None], 'kopf', h=.0095, hull=.0045)
    # Blätter: spitze Klingen
    d1, d2, d3 = col('#0f4a2c'), col('#239048'), col('#b4e84c')
    def klinge(p, d, n, l, b, W, bieg=.06, hell_=0., hull=.0042, seg=10):
        d = A(*d)/np.linalg.norm(d); n = A(*n)-d*(A(*n)@d); n /= np.linalg.norm(n); M = np.stack([np.cross(d, n), d, n], 1)
        def fn(U): t = (U[:, 1]+1)/2; w = b*1.75*np.maximum(t, 0)**.45*np.maximum(1-t, 0)**.75; return np.stack([U[:, 0]*w, t*l, U[:, 2]*.011+.35*b*(.4-abs(U[:, 0]))*(1-t)*2*t**.3+bieg*t*t], 1)
        m.ball(p, 1, lambda U: mix(mix(d1, d2, step(-.9, .3, U[:, 1])), d3, np.clip(step(.35, 1, U[:, 1])*.55+step(.2, .0, abs(U[:, 0]))*.45+hell_, 0, .85)), W, M, seg, fn, hull=hull)
    V = m.parts['matt'][0][0]; g = np.random.default_rng(4); ax = lambda v: np.clip((v[..., 2]+.42)/1.0, 0, 1)
    V = V[mantel(V) & (V[:, 0] >= -.002)]; V = V[g.permutation(len(V))]; P = []
    for v in V:
        if v[0] < .04: v = v*A(0, 1, 1)
        elif v[0] < .05: continue
        if all(np.linalg.norm(v-q) > .082 for q in P): P.append(v)
    P = np.array(P); N = grad(f, P)
    for v, n in zip(P, N):
        k = g.random(2); vorn = step(.18, .34, v[2])
        for x in ((1, -1) if v[0] > 0 else (1,)):
            S_ = A(x, 1, 1); nn = n*S_; d = A(x*v[0]*1.6, -.75-.2*vorn, -.75*(1-vorn)+.12*vorn) if n[1] < .75 else A(x*v[0]*2, -.15, -1); d = d-nn*(d@nn); klinge(v*S_-nn*.006, d, nn, .225+.05*k[0]+.04*vorn, .062+.01*k[1], W((v*S_)[None]), .045+.03*n[1], .12*k[1], hull=.0042, seg=8)
    for z, y, l in ((.36, 1.05, .2), (.24, 1.02, .22), (.1, .97, .22), (-.04, .9, .2), (-.18, .87, .18), (-.31, .87, .16))[:(0, 2, 4, 6)[st]]: klinge((0, y-.03, z), (0, .62, -.8), (0, .8, .6), l*1.35, .075, W(A([0, y-.05, z])), -.02, .1)      # Kamm
    for x in (1, -1):
        S_ = 'L' if x > 0 else 'R'
        klinge((x*.085, 1.09, .5), (x, .22, -.55), (x*.3, .3, 1), .2, .05, 'ohr'+S_, .02, .2, seg=16);
        # Schulterpanzer aus großen Blättern
        for (a, b, c), l, w, d in () if st < 3 else (((.15, .84, .1), .4, .1, (.35, -.62, -.75)), ((.17, .8, .2), .4, .1, (.3, -.95, -.32)), ((.165, .77, .3), .34, .085, (.22, -1, .1))): q = m.haut((x*a, b, c)); klinge(q+A(x*.02, .02, 0), (x*d[0], d[1], d[2]), (x, .35, .1), l, w, W(q[None]), .05, .22, seg=18, hull=.005)
        tips = {1: (((.1, 1.245, .49), (.35, 1, .1), .15), ((.09, 1.21, .5), (-.5, .8, .3), .09)), 2: (((.27, 1.54, .44), (.1, 1, .4), .15), ((.15, 1.42, .66), (0, 1, .4), .13), ((.36, 1.5, .33), (.4, 1, 0), .13), ((.25, 1.42, .39), (-.5, .6, .4), .1))}
        for (a, b, c), d, l in tips.get(st) or (((.4, 1.76, .5), (-.2, 1, .5), .15), ((.615, 1.72, .36), (.5, 1, .2), .13), ((.16, 1.4, .72), (.05, .9, .5), .13), ((.24, 1.6, .56), (-.2, 1, .3), .13), ((.22, 1.48, .16), (0, 1, -.5), .13), ((.45, 1.57, .36), (.7, .4, -.3), .15), ((.34, 1.37, .32), (.5, -.3, -.7), .15), ((.52, 1.56, .31), (.8, -.1, .3), .12)): klinge((x*a, b-.02, c), (x*d[0], d[1], d[2]), (x*.2, .3, 1), l, .036, 'kopf', .02, .25)
        for n, xx, z in (('v', .158, .2), ('h', .15, -.41)):                                                             # Blätter über den Hufen
            for a in () if st == 1 else (-.9, 0, .9): klinge((x*xx+.035*sin(a), .17, z-.035*cos(a)), (sin(a)*.5, -.75, -cos(a)*.6), (sin(a), .3, -cos(a)), .095, .03, n+S_+'2', .02, .1, seg=8)
        m.blick((x*.083, 1.062, .615), (x*.85, .1, .5), [(-1, -.3), (-.6, -.6), (.3, -.55), (.95, -.05), (.95, .32), (.1, .22)], .048, '#ffb61e', S_, x, rand='#120d0c', schlitz=.45, weiss='#fff2c8')
    if st == 1:                         # Kitz-Flecken
        for x in (1, -1):
            for a, b, c, q in ((.1, .84, -.3, .022), (.14, .77, -.36, .019), (.1, .82, -.14, .021), (.15, .74, -.22, .02), (.11, .82, .0, .019), (.16, .72, -.06, .018), (.15, .68, -.32, .016), (.17, .66, -.15, .015)): m.punkt((x*a, b, c), q, q*.8, hell, W, n=(x, .75, 0))
    if st == 2:                         # eingerollter Farnschweif
        th = np.linspace(-.5, 5.2, 44); ra = np.linspace(.2, .035, 44); mi = A(0, .98, -.7); FS = np.concatenate([spline([(0, .76, -.46), (0, .75, -.6)], 5), np.stack([0*th, mi[1]-ra*cos(th), mi[2]-ra*sin(th)], 1)]); n_ = len(FS); m.rohr(FS, np.linspace(.03, .009, n_), col('#2c7a3c'), 'schweif', 8, hull=.004); TF = np.gradient(FS, axis=0)
        for i in range(5, n_-6, 2):
            t_ = TF[i]/np.linalg.norm(TF[i]); aus = np.cross(t_, A(1, 0, 0)); aus *= np.sign((aus*(FS[i]-mi)).sum()); l = .125*(1-.72*i/n_)
            for x in (1, -1): klinge(FS[i], A(x, 0, 0)*.85+aus*.55+t_*.45, aus, l, l*.21, 'schweif', .01, .25, hull=.003, seg=8)
    for a, l in () if st == 2 else ((0, .24), (.55, .2), (-.55, .2)): klinge((0, .79, -.47), (sin(a), -.25, -1), (0, 1, -.3), l, .05, 'schweif', .03, .15)
    for a in () if st < 3 else (-.4, 0, .4): klinge((a*.05, .925, .68), (a, -1, -.25), (a, .2, 1), .14-abs(a)*.08, .03, 'kiefer', .01, .1, seg=8)                                  # Blattbart
    ex = lambda t, k: {'schweif': {'r': (.12*sin(W2*2*t), .2*sin(W2*2*t), 0)}}
    def typisch(t):                     # scharrt mit dem Huf, bäumt sich auf, stampft, röhrt
        s_ = step(.03, .06, t)*step(.27, .23, t); p_ = max(0, sin(W2*9*t))*s_; b = keys(t, (0, 0), (.28, 0), (.42, 1), (.5, 1), (.57, 0), (1, 0)); r_ = keys(t, (0, 0), (.6, 0), (.68, 1), (.86, 1), (.95, 0), (1, 0)); st = max(0, 1-abs(t-.59)/.03); d = {}
        for i, n in enumerate(VORN): d[n+'1'] = {'r': ((-.45*p_ if i else 0)-1.0*b+.0*r_, 0, 0)}; d[n+'2'] = {'r': ((.9*p_ if i else 0)+1.35*b, 0, 0)}
        for n in HINTEN: d[n+'1'] = {'r': (.52*b, 0, 0)}
        return {**ex(t, 2), **gesicht(auf=.7*r_), **d, 'root': {'t': (0, .1*b-.03*st, -.1*b)}, 'huefte': {'r': (-.52*b, 0, 0)}, 'hals': {'r': (.3*s_+.25*b-.1*r_, 0, 0)}, 'kopf': {'r': (.2*s_+.1*b-.3*r_, .06*sin(W2*8*t)*r_, 0)}}
    m.haltung = {'kopf': {'s': (.14, .14, .14)}, 'hals': {'r': (.06, 0, 0)}, 'vL1': {'r': (-.12, 0, 0)}, 'vR1': {'r': (.06, 0, 0)}, 'hL1': {'r': (.1, 0, 0)}, 'hR1': {'r': (-.08, 0, 0)}}
    if st == 1: m.wuchs(.72, dict(huefte=(.76, .76, .68), brust=(.76, .76, .68), hals=(.7, .74, .66), kopf=(1.08, 1.08, .86), ohr=(1.65, 1.5, 1.5), auge=(1.5, 1.5, 1.2), zu=(1.5, 1.5, 1.2), vL1=(.74, .84, .76), vR1=(.74, .84, .76), hL1=(.74, .84, .72), hR1=(.74, .84, .72), schweif=(.9, .9, .9))); m.tf = .72*.84
    if st == 2: m.wuchs(.88, dict(huefte=(.86, .86, .86), brust=(.86, .86, .86), hals=(.82, .9, .84), kopf=(1, 1, .93), ohr=(1.25, 1.2, 1.2), auge=(1.18, 1.18, 1.05), zu=(1.18, 1.18, 1.05), vL1=(.84, .95, .86), vR1=(.84, .95, .86), hL1=(.84, .95, .84), hR1=(.84, .95, .84), schweif=(1, 1, 1))); m.tf = .88*.95
    m.save(out, vier(ex, .42, .38, typisch, 3.8), MATS)

# ==================== TROPFLI: Seeschlange ====================
def meer(out, name, st):
    P0 = [(0, 1.16, .23), (0, 1.0, .1), (0, .76, .05), (0, .5, .13), (0, .25, .12), (.0, .135, -.12), (.08, .115, -.42), (.3, .09, -.62), (.56, .09, -.56), (.74, .15, -.32)]; R0 = [.08, .083, .112, .152, .158, .14, .112, .083, .055, .03]
    P = spline(P0, 46); R = np.interp(np.linspace(0, 9, 46), np.arange(10), R0); ym = 1.165
    m = Modell(name, [('root', None, (0, 0, 0)), ('k1', 'root', P0[4]), ('k2', 'k1', P0[3]), ('k3', 'k2', P0[2]), ('hals', 'k3', P0[1]), ('kopf', 'hals', (0, 1.17, .24)), ('kiefer', 'kopf', (0, 1.17, .36)), ('s1', 'root', P0[5]), ('s2', 's1', P0[6]), ('s3', 's2', P0[7]), ('s4', 's3', P0[8]), ('fluke', 's4', P0[9]), ('armL', 'k2', (.12, .56, .13)), ('armR', 'k2', (-.12, .56, .13)), ('ohrL', 'kopf', (.09, 1.2, .27)), ('ohrR', 'kopf', (-.09, 1.2, .27))]+GN)
    m.ol = col('#0b1434'); tief, blau, hell, tuerk = col(('', '#2a78c4', '#1f55a6', '#173a86')[st]), col(('', '#48bfe8', '#30a0e2', '#2388dc')[st]), col('#e4f4ee'), col('#3df0d8'); T_ = np.gradient(P, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True)
    def kopf(p):
        q = spg(p); d = sm(.04, dell(q, (0, 1.215, .3), (.098, .078, .13)), dell(q, (0, 1.19, .43), (.068, .045, .14)), dell(q, (0, 1.18, .53), (.046, .032, .07))); d = sm(.018, d, dcone(q, (.03, 1.225, .47), (.088, 1.268, .32), .016, .02)); mund = smax(.37-p[:, 2], p[:, 1]-ym-.0*p[:, 2], .01); return smax(smax(d, -mund, .008), -dell(q, (.02, 1.206, .565), (.007, .005, .012)), .004)
    leib = lambda p: np.min([dcone(p, P[i], P[i+1], R[i], R[i+1]) for i in range(45)], 0)
    f = lambda p: smax(smin(leib(p), kopf(p), .05), .003-p[:, 1], .02); m.f = f
    def lage(p):                        # Stelle entlang des Körpers und Winkel zum Bauch
        D = np.stack([np.linalg.norm(p-q, axis=1)-R[i] for i, q in enumerate(P)], 1); i = D.argmin(1); T1 = T_[i]; v = p-P[i]; b = np.where((np.arange(46)[i] < 24)[:, None], A(0, 0, 1), A(0, -1, 0)); b = b*1.; w = step(18, 27, i)[:, None]; b = A(0, 0, 1)*(1-w)+A(0, -1, 0)*w; b = b-T1*(b*T1).sum(1, keepdims=True); b /= np.maximum(np.linalg.norm(b, axis=1, keepdims=True), 1e-6); u = v-T1*(v*T1).sum(1, keepdims=True); a = (u*b).sum(1)/np.maximum(np.linalg.norm(u, axis=1), 1e-6); return i+np.clip((v*T1).sum(1)/.05, -.5, .5), a
    bauch = lambda p: np.where((p[:, 2] > .3) & (p[:, 1] > 1.1), p[:, 1]-1.178-.1*np.maximum(0, .42-p[:, 2]), (.62-lage(p)[1])*.12)
    ruck = lambda p: np.where((p[:, 2] > .26) & (p[:, 1] > 1.1), 1.246-p[:, 1]+.35*np.maximum(0, p[:, 2]-.42)+.2*np.maximum(0, abs(p[:, 0])-.06), (lage(p)[1]+.45+.16*sin(lage(p)[0]*1.15))*.12)
    def haut(V, N, r):
        i, a = lage(V); C = mix(blau, col(('', '#7bdcf2', '#4cbcee', '#36a8ea')[st]), step(-.2, .6, a)); C = mix(C, tief, (r & 2) > 0); ri = step(.35, .5, abs((i*.62) % 1-.5)); B = mix(hell, col('#8fc6d6'), ri*.8*((V[:, 1] < 1.08) | (V[:, 2] < .25))); C = mix(C, B, (r & 1) > 0); return mix(C, col('#5c1030'), (N[:, 1] < -.6)*(V[:, 2] > .4)*(V[:, 1] > 1.12)*1.)
    kn = ['kopf', 'hals', 'k3', 'k2', 'k1', 's1', 's2', 's3', 's4', 'fluke']; mitte = [.15, 1.4, 2.4, 3.4, 4.35, 5.4, 6.5, 7.5, 8.5, 9.3]
    def W(V):
        i = np.clip(np.interp(np.stack([np.linalg.norm(V-q, axis=1)-R[k] for k, q in enumerate(P)], 1).argmin(1), np.arange(46), np.linspace(0, 9, 46))+0, 0, 9); v = V-spline(P0, 46)[np.round(i*5).astype(int)]; i = i+np.clip((v*T_[np.round(i*5).astype(int)]).sum(1)/.25, -.2, .2); i = i*(1-step(1.03, 1.14, V[:, 1])*step(.12, .27, V[:, 2])); w = np.zeros((len(V), len(m.bones)))
        for k in range(10): w[:, m.ix[kn[k]]] = np.interp(i, mitte, np.eye(10)[k])
        return w
    m.sdf(f, (-.2, -.02, -.8), (.82, 1.34, .66), (0, 9000, 11500, 14000)[st], haut, W, h=.0085, cuts=(bauch, ruck), mat='nass', hull=.0046)
    kf = lambda p: smax(sm(.02, dell(p, (0, ym-.006, .42), (.058, .034, .125)), dell(p, (0, ym-.004, .53), (.038, .022, .06))), p[:, 1]-ym+.003, .006)
    m.sdf(kf, (-.09, 1.09, .27), (.09, 1.2, .62), 1300, lambda V, N, r: mix(hell, col('#5c1030'), (N[:, 1] > .7)*1.), 'kiefer', h=.006, mat='nass', hull=.004); m.ball((0, ym+.0, .45), (.022, .007, .085), col('#e8508a'), 'kiefer', seg=12, mat='nass')
    for x in (1, -1):
        S_ = 'L' if x > 0 else 'R'
        for z, xx, l in ((.565, .027, .034), (.535, .038, .016), (.505, .046, .015), (.475, .052, .013)): m.rohr([(x*xx, ym+.012, z), (x*xx*1.03, ym-l*.5, z), (x*xx*.98, ym-l, z-.004)], [.007, .0055, .0005], col('#fffdf5'), 'kopf', 6, mat='glanz')
        m.blick((x*.075, 1.226, .42), (x*.85, .22, .5), ZORN, .047, '#ff2f6e', S_, x, rand='#0a1030', schlitz=.26)
        F1 = ('#1f6fd0', '#35c8ee', '#b8fff2', '#123a8c'); F2 = ('#1a4aa8', '#2a9ae8', '#9ff6ff', '#0f2c70')
        m.segel([((x*.07, 1.27, .3), (x*.2, 1.52, .02)), ((x*.085, 1.24, .28), (x*.36, 1.38, -.02)), ((x*.092, 1.2, .27), (x*.4, 1.2, .0)), ((x*.088, 1.16, .27), (x*.3, 1.04, .06))], .42, F1, 'ohr'+S_, .007, bieg=(0, 0, -.03))                                                   # Kopfflossen
        m.segel([((x*.1, .66, .12), (x*.46, .86, -.16)), ((x*.13, .6, .12), (x*.66, .66, -.2)), ((x*.14, .54, .13), (x*.68, .42, -.16)), ((x*.14, .48, .12), (x*.55, .24, -.1)), ((x*.13, .42, .1), (x*.36, .16, -.04))], .3, F1, 'arm'+S_, .012, bieg=(0, -.04, -.04))          # Schwingen
        m.rohr([(x*.09, .64, .12), (x*.28, .74, .02), (x*.44, .84, -.12), (x*.5, .89, -.2)], [.04, .03, .018, .003], col('#1d55b4'), 'arm'+S_, 9, mat='nass', hull=.0045)
        for k in (12, 16, 20, 24, 28, 32, 36): t_ = T_[k]; b = A(0, 0, 1)*(k < 22)+A(0, -1, 0)*(k >= 22); b = b-t_*(b@t_); b /= np.linalg.norm(b); sd = np.cross(b, t_)*x; pk = P[k]+(sd*.97-b*.12)*R[k]; m.punkt(pk, .0125*(1.25-k/50), .021*(1.25-k/50), tuerk, W, n=sd-b*.12, mat='feuer', lift=.004)                                 # Leuchtstreifen
    # Stirnhorn: geschwungener Tropfen, Rückensegel, Schwanzflosse
    H_ = spline([(0, 1.255, .36), (0, 1.35, .26), (0, 1.44, .1), (0, 1.62, .02)] if st == 3 else [(0, 1.255, .36), (0, 1.32, .29), (0, 1.39, .18), (0, 1.5, .12)] if st == 2 else [(0, 1.25, .36), (0, 1.275, .32), (0, 1.3, .27), (0, 1.33, .24)], 14); HR = np.interp(np.linspace(0, 1, 14), [0, .3, 1], [.034, .036, .003]); hf = lambda p: np.min([dcone(p*A(1.5, 1, 1), H_[i], H_[i+1], HR[i], HR[i+1]) for i in range(13)], 0)/1.3
    m.sdf(hf, (-.06, 1.19, -.04), (.06, 1.68, .44), 1800, lambda V, N, r: mix(mix(col('#1d55b4'), tuerk, step(1.27, 1.25+(0, .1, .17, .25)[st], V[:, 1])), col('#e8fffb'), step((0, 1.32, 1.4, 1.48)[st], (0, 1.39, 1.51, 1.63)[st], V[:, 1])), 'kopf', h=.0075, mat='nass', hull=.004)
    def ruecken(k): t_ = T_[k]; b = -A(0, 0, 1)*(k < 20)+A(0, 1, 0)*(k >= 24)+(A(0, .5, -.85) if 20 <= k < 24 else 0); b = b-t_*(b@t_); return b/np.linalg.norm(b)
    for a, b, l in ((3, 9, .19), (9, 16, .24), (16, 22, .2), (24, 31, .13))[(0, 1, 0, 0)[st]:(0, 2, 3, 4)[st]]:
        K = [(P[k]+ruecken(k)*R[k]*.9, P[k]+ruecken(k)*(R[k]+l*(1-.45*q))-T_[k]*l*(-.55)) for q, k in zip(np.linspace(0, 1, 3), np.linspace(a, b, 3).astype(int))]; m.segel(K, .4, F2, W(P[[(a+b)//2]]), .008)
    e = A(*P0[9]); d = T_[-1]; o = A(0, 1, 0)-d*d[1]; o /= np.linalg.norm(o); m.segel([(e-d*.05+o*.02, e+d*.1+o*.3), (e+o*.015, e+d*.24+o*.2), (e+d*.02, e+d*.17), (e-o*.015, e+d*.22-o*.09), (e-d*.05-o*.02, e+d*.08-o*.12)], .3, F1, 'fluke', .009)
    KE = ['s1', 's2', 's3', 's4', 'fluke']
    def koerper(t, a, n=1): return {**{k: {'r': (0, a*sin(W2*n*t-i*.8), 0)} for i, k in enumerate(KE)}, 'k2': {'r': (0, 0, .3*a*sin(W2*n*t))}, 'k3': {'r': (0, 0, .3*a*sin(W2*n*t-.7))}, 'hals': {'r': (0, .35*a*sin(W2*n*t-1), .25*a*sin(W2*n*t-1.4))}}
    def fl(t, n, a): return {'armL': {'r': (0, a*sin(W2*n*t), a*sin(W2*n*t+.5))}, 'armR': {'r': (0, -a*sin(W2*n*t), -a*sin(W2*n*t+.5))}, 'ohrL': {'r': (0, .7*a*sin(W2*n*t-.5), 0)}, 'ohrR': {'r': (0, -.7*a*sin(W2*n*t-.5), 0)}}
    def bend(d, k, x): v = d.get(k, {}); d[k] = {**v, 'r': tuple(np.array(v.get('r', (0, 0, 0)))+np.array((x, 0, 0)))}
    def idle(t): d = {**koerper(t, .13), **fl(t, 1, .12), 'kopf': {'r': (.03*sin(W2*2*t), .12*sin(W2*t-1.8), 0)}, **gesicht(abs(t-.7) < .02)}; bend(d, 'k3', .03*sin(W2*2*t)); return d
    def walk(t): d = {**koerper(t, .34), **fl(t, 2, .2), 'k1': {'r': (.1, .14*sin(W2*t+.6), 0)}, 'root': {'t': (.05*sin(W2*t), 0, 0)}, 'kopf': {'r': (0, -.16*sin(W2*t-1), 0)}, **gesicht()}; bend(d, 'hals', -.08); return d
    def attack(t):
        a = keys(t, (0, 0), (.32, -1), (.45, 1), (.55, .9), (1, 0)); d = {**koerper(t, .1), **gesicht(auf=keys(t, (0, 0), (.3, .3), (.42, 1.15), (.5, 1), (.56, 0), (1, 0)))}; z = keys(t, (0, 0), (.32, -.1), (.46, .3), (.6, .25), (1, 0)); fz = keys(t, (0, 0), (.3, -.45), (.46, .5), (1, 0))
        for k, w in (('k1', .16), ('k2', .3), ('k3', .34), ('hals', .1)): bend(d, k, w*a)
        return {**d, 'kopf': {'r': (-.45*a, 0, 0)}, 'root': {'t': (0, 0, z)}, 'armL': {'r': (0, fz, -fz*.5)}, 'armR': {'r': (0, -fz, fz*.5)}, 'ohrL': {'r': (0, .4*max(a, 0), 0)}, 'ohrR': {'r': (0, -.4*max(a, 0), 0)}}
    def faint(t):
        q = keys(t, (0, 0), (.15, -.12), (.6, 1), (.68, .95), (1, 1)); d = {**koerper(0, 0), **gesicht(t > .35)}
        for k, w in (('k1', .5), ('k2', .5), ('k3', .42), ('hals', .0)): bend(d, k, w*q)
        return {**d, 'root': {'t': (0, -.03*max(q, 0), 0)}, 'kopf': {'r': (-1.05*q, 0, .15*q)}, 'armL': {'r': (0, .3*q, -.35*q)}, 'armR': {'r': (0, -.3*q, .35*q)}, 'ohrL': {'r': (0, .5*q, 0)}, 'ohrR': {'r': (0, -.5*q, 0)}}
    def typisch(t):                     # richtet sich auf, spreizt alle Flossen, faucht
        a = keys(t, (0, 0), (.15, 1), (.28, 0), (1, 0)); b = keys(t, (0, 0), (.2, 0), (.34, 1), (.74, 1), (.9, 0), (1, 0)); z = .05*sin(W2*22*t)*b; d = {**koerper(t, .16, 2), **gesicht(auf=1.1*b*(t > .24)), 'kopf': {'r': (-.2*a+.0*b, .3*sin(W2*2*t)*b, 0)}}
        for k, w in (('k1', -.05), ('k2', -.12), ('k3', -.1), ('hals', .22)): bend(d, k, w*b+.16*a)
        return {**d, 'root': {'t': (0, .03*b, 0), 's': (1+.05*b,)*3}, 'armL': {'r': (0, -.5*b+z, .3*b)}, 'armR': {'r': (0, .5*b+z, -.3*b)}, 'ohrL': {'r': (0, -.55*b+z, 0)}, 'ohrR': {'r': (0, .55*b+z, 0)}}
    m.haltung = {'kopf': {'s': (.16, .16, .16)}}
    kk = lambda q: dict(k1=q, k2=q, k3=q, hals=q)
    if st == 1: m.wuchs(.7, dict(**kk((1., .6, 1.)), kopf=(1.5, 1.5, 1.2), auge=(1.9, 1.9, 1.5), zu=(1.9, 1.9, 1.5), arm=(.4, .4, .4), ohr=(.72, .72, .72), s1=(.85, .85, .6), fluke=(1.15, 1.15, 1.15))); m.tf = .5
    if st == 2: m.wuchs(.88, dict(**kk((.96, .82, .96)), kopf=(1.18, 1.18, 1.08), auge=(1.36, 1.36, 1.2), zu=(1.36, 1.36, 1.2), arm=(.66, .66, .66), ohr=(.86, .86, .86), s1=(.92, .95, .9), fluke=(1.1, 1.1, 1.1))); m.tf = .75
    m.save(out, {'Idle': (3.5, idle), 'Walk': (1.4, walk), 'Attack': (1., attack), 'Faint': (1.5, faint), 'Emote': (3.4, typisch)}, MATS)

LINIEN = {wald: ('Moosel', 'Farnox', 'Sylvaron'), glut: ('Glimmko', 'Brandur', 'Pyrathos'), meer: ('Tropfli', 'Wogar', 'Maelstryx')}
if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__))); wahl = [a.lower() for a in sys.argv[1:]]
    for f, namen in LINIEN.items():
        for i, n in enumerate(namen):
            if not wahl or n.lower() in wahl: f(n.lower()+'.glb', n, i+1)
