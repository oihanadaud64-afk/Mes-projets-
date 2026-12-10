"""Petit moteur 3D en numpy (lancer de rayons sur champs de distance, « SDF »).
Formes arrondies (blocs façon Roblox), soleil + ciel, ombres douces, occlusion ambiante,
brume, flou de profondeur, matériaux procéduraux (fenêtres, pavés, glaçage, rayures, visages).

Une scène = liste de primitives (dict) :
  t : 'box' | 'ell' | 'cyl' | 'cone' | 'roof'
  c : centre (x, y, z) ; h : demi-tailles ; r : arrondi ; R : matrice 3×3 (local -> monde)
  col : couleur (0-255) ; mat : 'flat' | 'face' | 'house' | 'stripes' | 'cake' | 'cherry' | 'glow'
  tex : données du matériau (image du visage, couleurs…)
"""
import math
import numpy as np
from PIL import Image, ImageFilter

EPS = 1e-4


# ------------------------------------------------------------------ outils
def rot_y(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], float)


def rot_x(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], float)


def rot_z(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], float)


def P(t, c, h, col, r=0.0, R=None, mat='flat', tex=None, shadow=True):
    p = dict(t=t, c=np.array(c, float), h=np.array(h, float), r=float(r),
             R=np.eye(3) if R is None else np.array(R, float), col=np.array(col, float) / 255.0,
             mat=mat, tex=tex, shadow=shadow)
    p['bound'] = float(np.linalg.norm(p['h'])) + p['r'] + 0.05
    return p


def norm(v):
    return np.sqrt((v * v).sum(-1))


def local(p, pts):
    return (pts - p['c']) @ p['R']


def sdf_local(p, q):
    t, h, r = p['t'], p['h'], p['r']
    if t == 'box':
        d = np.abs(q) - (h - r)
        return norm(np.maximum(d, 0)) + np.minimum(d.max(-1), 0) - r
    if t == 'ell':
        k0 = norm(q / h); k1 = norm(q / (h * h))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    if t == 'cyl':  # axe y, rayon h0 (h2 ignoré), demi-hauteur h1
        dx = np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2) - h[0] + r
        dy = np.abs(q[:, 1]) - h[1] + r
        return np.minimum(np.maximum(dx, dy), 0) + np.sqrt(np.maximum(dx, 0) ** 2 + np.maximum(dy, 0) ** 2) - r
    if t == 'cone':  # cône tronqué axe y : rayon bas h0, rayon haut h2, demi-hauteur h1
        r1, hh, r2 = h[0], h[1], h[2]
        qx = np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2); qy = q[:, 1]
        k2x, k2y = r2 - r1, 2 * hh
        cax = qx - np.minimum(qx, np.where(qy < 0, r1, r2)); cay = np.abs(qy) - hh
        tt = np.clip(((r2 - qx) * k2x + (hh - qy) * k2y) / (k2x * k2x + k2y * k2y), 0, 1)
        cbx = qx - r2 + k2x * tt; cby = qy - hh + k2y * tt
        s = np.where((cbx < 0) & (cay < 0), -1.0, 1.0)
        return s * np.sqrt(np.minimum(cax * cax + cay * cay, cbx * cbx + cby * cby))
    if t == 'roof':  # toit à deux pans : triangle dans le plan xy (demi-largeur h0, hauteur 2·h1), long de 2·h2
        x = np.abs(q[:, 0]); y = q[:, 1] + h[1]; z = np.abs(q[:, 2])
        hw, hh = h[0], 2 * h[1]
        ln = math.hypot(hw, hh); nx, ny = hh / ln, hw / ln
        d_slope = (x * nx + (y - hh) * ny)
        d2 = np.maximum(np.maximum(d_slope, -y), z - h[2])
        return d2 - r
    raise ValueError(t)


def sdf(p, pts):
    return sdf_local(p, local(p, pts))


def scene_sdf(prims, pts):
    d = np.full(len(pts), 1e9); idx = np.full(len(pts), -1)
    for i, p in enumerate(prims):
        di = sdf(p, pts)
        m = di < d
        d = np.where(m, di, d); idx = np.where(m, i, idx)
    return d, idx


# ------------------------------------------------------------------ caméra
class Camera:
    def __init__(self, pos, target, fov=50, roll=0.0):
        self.pos = np.array(pos, float)
        f = np.array(target, float) - self.pos; f /= np.linalg.norm(f)
        up = np.array([0, 1, 0.0])
        r = np.cross(f, up); r /= np.linalg.norm(r)
        u = np.cross(r, f)
        if roll:
            c, s = math.cos(roll), math.sin(roll)
            r, u = r * c + u * s, -r * s + u * c
        self.f, self.r, self.u = f, r, u
        self.fov = fov
        self.dist = float(np.linalg.norm(np.array(target, float) - self.pos))

    def rays(self, W, H):
        k = math.tan(math.radians(self.fov) / 2)          # fov vertical
        ys, xs = np.mgrid[0:H, 0:W].astype(float)
        sx = (xs + 0.5 - W / 2) / (H / 2) * k
        sy = -(ys + 0.5 - H / 2) / (H / 2) * k
        d = self.f[None, None] + sx[..., None] * self.r + sy[..., None] * self.u
        return d / norm(d)[..., None]

    def project(self, pt, W, H):
        v = pt - self.pos; z = v @ self.f
        k = math.tan(math.radians(self.fov) / 2)
        return (v @ self.r) / z / k * (H / 2) + W / 2, -(v @ self.u) / z / k * (H / 2) + H / 2, z


# ------------------------------------------------------------------ matériaux
def hash2(ix, iz):
    v = np.sin(ix * 127.1 + iz * 311.7) * 43758.5453
    return v - np.floor(v)


def material(p, q, n_l, wp, t):
    """Couleur de base (N,3) pour les points q (repère local), normales locales n_l, points monde wp."""
    col = np.tile(p['col'], (len(q), 1)); emis = np.zeros(len(q)); mat = p['mat']; h = p['h']; tex = p['tex'] or {}
    if mat == 'face':
        img = tex['img']                                    # RGBA float (Ht, Wt, 4)
        front = n_l[:, 2] > 0.6
        u = (q[:, 0] / (h[0] * 0.92) + 1) / 2; v = (1 - q[:, 1] / (h[1] * 0.92)) / 2
        ok = front & (u >= 0) & (u < 1) & (v >= 0) & (v < 1)
        if ok.any():
            Ht, Wt = img.shape[:2]
            px = img[(v[ok] * Ht).astype(int).clip(0, Ht - 1), (u[ok] * Wt).astype(int).clip(0, Wt - 1)]
            a = px[:, 3:4]
            col[ok] = col[ok] * (1 - a) + px[:, :3] * a
    elif mat == 'house':
        win = np.array(tex.get('win', (175, 215, 245))) / 255; frame = np.array(tex.get('frame', (250, 248, 240))) / 255
        night = tex.get('night', False)
        side_x = np.abs(n_l[:, 0]) > 0.7; side_z = np.abs(n_l[:, 2]) > 0.7
        u = np.where(side_x, q[:, 2], q[:, 0]); span = np.where(side_x, h[2], h[0])
        y = q[:, 1] + h[1]
        fl = 2.2; cw = 1.8
        n_cols = np.maximum(np.floor(span * 2 / cw), 1)
        cell = span * 2 / n_cols
        uu = (u + span) % cell - cell / 2
        yy = y % fl - fl * 0.55
        floor = np.floor(y / fl)
        top_ok = y < (2 * h[1] - 0.6)
        door = (side_z & (n_l[:, 2] > 0) & (np.abs(q[:, 0]) < 0.55) & (y < 1.7))
        wmask = (side_x | side_z) & (np.abs(uu) < 0.42) & (np.abs(yy) < 0.55) & (floor >= 1) & top_ok
        fmask = (side_x | side_z) & (np.abs(uu) < 0.55) & (np.abs(yy) < 0.68) & (floor >= 1) & top_ok & ~wmask
        col[fmask] = frame
        wc = np.tile(win, (wmask.sum(), 1))
        if night:
            lit = hash2(np.floor((u[wmask] + span[wmask]) / cell[wmask]) + p['c'][0], floor[wmask] + p['c'][2]) > 0.35
            wc[lit] = np.array([1.0, 0.82, 0.45]); emis[np.nonzero(wmask)[0][lit]] = 0.9
        else:
            wc = wc * (0.85 + 0.25 * (yy[wmask] > 0.1))[:, None]          # reflet en haut de vitre
        col[wmask] = wc
        col[door] = np.array(tex.get('door', (120, 75, 50))) / 255
        sill = (side_x | side_z) & (np.abs(uu) < 0.6) & (np.abs(yy + 0.72) < 0.07) & (floor >= 1) & top_ok
        col[sill] = frame * 0.92
    elif mat == 'stripes':  # rayures horizontales (couches du gâteau)
        cols = np.array(tex['cols']) / 255; bh = tex.get('band', 2.0)
        k = (np.floor((q[:, 1] + h[1]) / bh).astype(int)) % len(cols)
        col = cols[k]
    elif mat == 'cake':  # dessus du gâteau : glaçage + rues en chocolat + vermicelles
        x, z = wp[:, 0], wp[:, 2]
        top = n_l[:, 1] > 0.5
        street = top & (tex['street'](x, z))
        base = np.array(tex.get('icing', (255, 182, 205))) / 255
        choc = np.array([110, 62, 38]) / 255
        c = np.tile(base, (len(q), 1))
        # pavés de chocolat
        gx, gz = x / 1.3, z / 1.0
        row = np.floor(gz); off = (row % 2) * 0.5
        fx = (gx + off) % 1 - 0.5; fz = gz % 1 - 0.5
        edge = np.maximum(np.abs(fx), np.abs(fz)) > 0.42
        sh = 0.85 + 0.3 * hash2(np.floor(gx + off), row)
        cs = choc * sh[:, None]; cs[edge] *= 0.55
        c[street] = cs[street]
        # vermicelles sur le glaçage
        sx, sz = np.floor(x / 0.7), np.floor(z / 0.7)
        hv = hash2(sx, sz)
        spr = top & ~street & (hv > 0.86) & (np.abs((x / 0.7) % 1 - 0.5) < 0.18) & (np.abs((z / 0.7) % 1 - 0.5) < 0.18)
        pal = np.array([[255, 240, 90], [120, 200, 255], [255, 255, 255], [140, 230, 140], [255, 120, 80]]) / 255
        c[spr] = pal[(hv[spr] * 37).astype(int) % 5]
        # tranche : couches génoise / crème
        side = ~top
        if side.any():
            cols = np.array([[245, 205, 140], [255, 250, 240], [240, 160, 180], [255, 250, 240]]) / 255
            k = (np.floor((wp[side, 1] - tex.get('y0', -30)) / 4.0).astype(int)) % 4
            c[side] = cols[k]
        col = c
    elif mat == 'cherry':
        # fenêtres rondes et porte sur la cerise-maison
        ang = np.arctan2(q[:, 0], q[:, 2]); y = q[:, 1] / h[1]
        for a0, y0 in ((-0.45, 0.15), (0.45, 0.15), (-0.25, 0.5), (0.25, 0.5), (-0.95, -0.15), (0.95, -0.15),
                       (-1.4, 0.2), (1.4, 0.2), (0.0, -0.2)):
            dd = (ang - a0) ** 2 * 3.0 + (y - y0) ** 2 * 7
            win = dd < 0.022
            col[win] = np.array([1.0, 0.9, 0.55]); emis[win] = 0.5
            ring = (dd >= 0.022) & (dd < 0.04); col[ring] = np.array([1.0, 0.97, 0.92])
            bar = win & ((np.abs(ang - a0) < 0.015) | (np.abs(y - y0) < 0.012)); col[bar] = np.array([1.0, 0.97, 0.92])
        door = (np.abs(ang) < 0.18) & (y < -0.45) & (y > -0.85)
        col[door] = np.array([0.45, 0.25, 0.15])
        hl = (q[:, 0] / h[0] + 0.35) ** 2 + (q[:, 1] / h[1] - 0.45) ** 2 < 0.03
        col[hl] = np.minimum(col[hl] + 0.5, 1)
    elif mat == 'glow':
        emis[:] = tex.get('power', 1.0)
    return col, emis


# ------------------------------------------------------------------ rendu
def render(prims, cam, W, H, sky, sun_dir=(-0.5, 0.75, 0.45), sun_col=(1.0, 0.86, 0.68), amb_col=(0.55, 0.65, 0.9),
           haze_col=None, haze=0.004, tile=48, steps=110, tmax=600.0, shadows=True, ao=True, night=False, occluders=()):
    """Renvoie (image float H×W×3, profondeur H×W).
    occluders : primitives invisibles à la caméra mais qui projettent ombres et occlusion (décor d'un plan animé)."""
    sun = np.array(sun_dir, float); sun /= np.linalg.norm(sun)
    sun_col = np.array(sun_col); amb_col = np.array(amb_col)
    D = cam.rays(W, H)
    skyarr = np.asarray(sky.resize((W, H), Image.BILINEAR), float) / 255.0
    haze_col = np.array(haze_col if haze_col is not None else skyarr[int(H * 0.55)].mean(0))
    out = skyarr.copy(); depth = np.full((H, W), tmax)
    # bornes projetées des primitives
    proj = []
    for p in prims:
        x, y, z = cam.project(p['c'], W, H)
        k = math.tan(math.radians(cam.fov) / 2)
        if z <= p['bound']:
            proj.append(None)                  # proche ou derrière : dans toutes les tuiles
        else:
            rad = p['bound'] / math.sqrt(max(z * z - p['bound'] ** 2, 1e-6)) / k * (H / 2) * 1.05
            proj.append((x, y, rad))
    for ty in range(0, H, tile):
        for tx in range(0, W, tile):
            x0, x1, y0, y1 = tx, min(tx + tile, W), ty, min(ty + tile, H)
            sel = []
            for i, pr in enumerate(proj):
                if pr is None:
                    sel.append(i); continue
                cx = min(max(pr[0], x0), x1); cy = min(max(pr[1], y0), y1)
                if (cx - pr[0]) ** 2 + (cy - pr[1]) ** 2 <= pr[2] ** 2:
                    sel.append(i)
            if not sel:
                continue
            sp = [prims[i] for i in sel]
            d = D[y0:y1, x0:x1].reshape(-1, 3)
            n = len(d); t = np.full(n, 0.05); hit = np.full(n, -1); alive = np.arange(n)
            for _ in range(steps):
                if not len(alive):
                    break
                pts = cam.pos + d[alive] * t[alive, None]
                dist, idx = scene_sdf(sp, pts)
                done = dist < 0.0015 * t[alive]
                hit[alive[done]] = idx[done]
                t[alive] += np.where(done, 0, dist * 0.9)
                alive = alive[~done & (t[alive] < tmax)]
            m = hit >= 0
            if not m.any():
                continue
            hi = np.nonzero(m)[0]; tt = t[hi]; pts = cam.pos + d[hi] * tt[:, None]
            # normales (tétraèdre)
            e = 0.002 * np.maximum(tt, 5)[:, None]
            ks = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], float)
            nrm = np.zeros_like(pts)
            for kv in ks:
                nrm += kv * scene_sdf(sp, pts + kv * e)[0][:, None]
            nrm /= np.maximum(norm(nrm), 1e-9)[:, None]
            # couleur de base
            base = np.zeros_like(pts); emis = np.zeros(len(pts))
            for j in np.unique(hit[hi]):
                mm = hit[hi] == j; p = sp[j]
                q = local(p, pts[mm]); nl = nrm[mm] @ p['R']
                c, em = material(p, q, nl, pts[mm], tt[mm])
                base[mm] = c; emis[mm] = em
            # ombre douce vers le soleil
            sh = np.ones(len(pts))
            if shadows:
                c0 = pts.mean(0); spread = norm(pts - c0).max()
                cand = []
                for p in list(prims) + list(occluders):
                    if not p['shadow']:
                        continue
                    v = p['c'] - c0; along = v @ sun
                    if along < -p['bound'] - spread:
                        continue
                    if norm(v - max(along, 0) * sun) < p['bound'] + spread:
                        cand.append(p)
                if cand:
                    st = np.full(len(pts), 0.08) + 0.004 * tt; res = np.ones(len(pts)); live = np.arange(len(pts))
                    for _ in range(40):
                        if not len(live):
                            break
                        dd, _i = scene_sdf(cand, pts[live] + nrm[live] * 0.03 + sun * st[live, None])
                        res[live] = np.minimum(res[live], 10 * dd / st[live])
                        st[live] += np.clip(dd, 0.05, 4.0)
                        keep = (res[live] > 0.02) & (st[live] < 120)
                        live = live[keep]
                    sh = np.clip(res, 0, 1); sh = sh * sh * (3 - 2 * sh)
            # occlusion ambiante
            occ = np.ones(len(pts))
            if ao:
                acc = np.zeros(len(pts))
                asp = sp
                if len(occluders):
                    c0 = pts.mean(0); spread = norm(pts - c0).max()
                    asp = sp + [p for p in occluders if norm(p['c'] - c0) < p['bound'] + spread + 1.7]
                for k, hstep in enumerate((0.15, 0.4, 0.9, 1.6)):
                    dd = scene_sdf(asp, pts + nrm * hstep)[0]
                    acc += (hstep - np.minimum(dd, hstep)) / (k + 1)
                occ = np.clip(1 - 0.55 * acc, 0.15, 1)
            ndl = np.clip(nrm @ sun, 0, 1)
            sky_l = (0.55 + 0.45 * nrm[:, 1])[:, None] * amb_col
            bounce = (np.clip(-nrm[:, 1], 0, 1) * 0.25)[:, None] * np.array([1.0, 0.8, 0.7])
            rim = (np.clip(1 + (nrm * d[hi]).sum(1), 0, 1) ** 3 * 0.25)[:, None] * sun_col
            lit = base * (sun_col * (ndl * sh)[:, None] * 1.15 + sky_l * occ[:, None] * (0.7 if not night else 0.75)
                          + bounce * occ[:, None]) + rim * occ[:, None] * sh[:, None]
            fill = (np.clip(-(nrm * d[hi]).sum(1), 0, 1) * 0.32)[:, None] * np.array([1.0, 0.95, 0.9])
            lit = lit + base * fill * occ[:, None] + base * emis[:, None] * 1.2
            fog = (1 - np.exp(-haze * tt))[:, None]
            lit = lit * (1 - fog) + haze_col * fog
            blk = out[y0:y1, x0:x1].reshape(-1, 3); blk[hi] = lit; out[y0:y1, x0:x1] = blk.reshape(y1 - y0, x1 - x0, 3)
            dep = depth[y0:y1, x0:x1].reshape(-1); dep[hi] = tt; depth[y0:y1, x0:x1] = dep.reshape(y1 - y0, x1 - x0)
    return out, depth


def finish(img, depth, focus, aperture=0.6, bloom=0.25, sat=1.25, out_size=None, exposure=1.0):
    """Tonemapping doux, flou de profondeur, halo lumineux, saturation. -> PIL RGB."""
    x = np.clip(img, 0, None) * 0.92 * exposure
    x = x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14)   # courbe filmique : hautes lumières douces
    x = np.clip(x, 0, 1) ** (1 / 1.12)
    im = Image.fromarray((x * 255).astype(np.uint8))
    W, H = im.size
    # flou de profondeur (2 niveaux)
    coc = np.clip(np.abs(1 / np.maximum(depth, 0.1) - 1 / focus) * focus * aperture, 0, 1)
    b1 = im.filter(ImageFilter.GaussianBlur(H / 380)); b2 = im.filter(ImageFilter.GaussianBlur(H / 150))
    a0 = np.asarray(im, float); a1 = np.asarray(b1, float); a2 = np.asarray(b2, float)
    w2 = np.clip(coc * 2 - 1, 0, 1)[..., None]; w1 = np.clip(coc * 2, 0, 1)[..., None]
    res = a0 * (1 - w1) + a1 * w1
    res = res * (1 - w2) + a2 * w2
    # halo
    if bloom:
        br = np.clip(res - 200, 0, None)
        bimg = Image.fromarray(np.clip(br * 4, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(H / 60))
        res = res + np.asarray(bimg, float) * bloom
    # saturation
    g = res.mean(-1, keepdims=True); res = g + (res - g) * sat
    im = Image.fromarray(np.clip(res, 0, 255).astype(np.uint8))
    if out_size:
        im = im.resize(out_size, Image.LANCZOS)
    return im
