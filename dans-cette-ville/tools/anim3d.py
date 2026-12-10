"""Animation des personnages 3D.
Le décor d'un plan est rendu une fois (avec sa carte de profondeur) ; les personnages animés sont rendus seuls,
à FPS_A images/s, puis incrustés par-dessus selon la profondeur, avec une ombre de contact au sol."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import lib
import moteur3d as m3
import monde3d as w3

FPS_A = 12
TAU = 2 * math.pi


# ------------------------------------------------------------------ mouvements
def _blink(t, expr, seed=0.0):
    e = dict(expr)
    if e.get('eyes', 'open') in ('open', 'side', 'wide'):
        ph = (t + seed * 1.7) % 3.1
        if ph < 0.13:
            e['eyes'] = 'closed'
    return e


def _talk(t, expr, speed=7.0):
    e = dict(expr)
    m = e.get('mouth', 'smile')
    seq = [m, 'o', m, 'bigo' if m in ('grin', 'bigo', 'teeth') else 'o', 'flat']
    e['mouth'] = seq[int(t * speed) % len(seq)]
    return e


def pose(motion, t, expr, seed=0.0, s=0.4):
    """Renvoie (kwargs pour monde3d.character, décalage dx, dz)."""
    sn = lambda f, ph=0.0: math.sin(TAU * f * t + ph + seed)
    kw = dict(bob=0.05 * sn(0.4), head=(0.07 * sn(0.23), 0.03 * sn(0.31), 0.03 * sn(0.17)),
              arms=(('pr', 0.04 * sn(0.4), 0.07), ('pr', 0.04 * sn(0.4, 1), 0.07)))
    e = _blink(t, expr, seed)
    dx = dz = 0.0
    if motion in ('idle', None):
        pass
    elif motion == 'talk':
        e = _talk(t, e)
        kw['head'] = (0.12 * sn(0.5), 0.07 * sn(1.3), 0.05 * sn(0.7))
        kw['arms'] = (('pr', 0.25 + 0.2 * sn(0.9), 0.15), ('pr', 0.1 + 0.15 * sn(0.7, 2), 0.1))
    elif motion in ('walk', 'run', 'walk_x'):
        f = 1.5 if motion != 'run' else 2.4; a = 0.55 if motion != 'run' else 0.85
        ph = math.sin(TAU * f * t)
        kw['legs'] = (a * ph, -a * ph)
        kw['arms'] = (('pr', -a * 0.9 * ph, 0.1), ('pr', a * 0.9 * ph, 0.1))
        kw['bob'] = 0.12 * abs(math.cos(TAU * f * t))
        kw['head'] = (0.0, 0.05, 0.04 * ph)
        v = (1.3 if motion != 'run' else 2.6) * s / 0.4
        if motion == 'walk_x':
            dx = v * t
        else:
            dz = v * t
    elif motion == 'wave':
        kw['arms'] = (('pr', 0.05 * sn(0.4), 0.07), ('pr', 0.0, 2.5 + 0.35 * sn(2.2)))
        kw['head'] = (0.1 * sn(0.4), 0.05, 0.1 * sn(1.1))
    elif motion == 'cheer':
        kw['arms'] = (('pr', 0.0, 2.6 + 0.3 * sn(2.5)), ('pr', 0.0, 2.6 + 0.3 * sn(2.5, 2)))
        kw['bob'] = 0.25 * max(0.0, sn(2.5))
    elif motion == 'jump':
        h = max(0.0, math.sin(TAU * 1.3 * t))
        kw['bob'] = 1.3 * h
        kw['arms'] = (('pr', 0.0, 2.6 * h), ('pr', 0.0, 2.6 * h))
        kw['legs'] = (-0.3 * h, 0.3 * h)
    elif motion == 'shiver':
        dx = 0.05 * s * math.sin(t * 55)
        kw['arms'] = (('pr', 1.0, -0.35), ('pr', 1.0, -0.35))
        kw['head'] = (0.0, 0.05, 0.06 * math.sin(t * 40))
    elif motion == 'shout':
        e = dict(e); e['mouth'] = 'bigo'
        kw['arms'] = (('pr', 0.0, 2.5 + 0.2 * sn(3)), ('pr', 0.0, 2.5 + 0.2 * sn(3, 1)))
        kw['head'] = (0.0, -0.25, 0.08 * sn(2))
        kw['bob'] = 0.08 * sn(4)
    elif motion == 'look_up':
        k = min(t / 0.6, 1.0)
        kw['head'] = (0.05 * sn(0.3), -0.55 * k, 0.0)
    elif motion == 'sniff':
        kw['head'] = (0.25 * sn(0.6), 0.25 + 0.12 * sn(3.0), 0.0)
        kw['arms'] = (('pr', 0.0, 0.5), ('pr', 0.0, 0.5))
    elif motion == 'blow':
        e = dict(e); e['mouth'] = 'o' if (t * 2.2) % 1 < 0.75 else 'bigo'
        kw['head'] = (0.0, 0.15 + 0.1 * sn(2.2), 0.0)
        kw['bob'] = -0.05 + 0.05 * sn(2.2)
    elif motion == 'point':
        kw['arms'] = (('pr', 0.05 * sn(0.4), 0.07), ('pr', 1.45 + 0.08 * sn(1.5), 0.15))
        kw['head'] = (0.15 * sn(0.5), 0.0, 0.0)
    elif motion == 'shrug':
        u = 0.5 + 0.5 * sn(1.0)
        kw['arms'] = (('pr', 0.6, 0.9 * u), ('pr', 0.6, 0.9 * u))
        kw['head'] = (0.0, 0.0, 0.15 * sn(1.0))
    elif motion == 'climb':
        ph = math.sin(TAU * 1.4 * t)
        kw['arms'] = (('pr', 2.6 + 0.4 * ph, 0.1), ('pr', 2.6 - 0.4 * ph, 0.1))
        kw['legs'] = (0.6 * ph, -0.6 * ph)
        kw['bob'] = 0.7 * t
    elif motion == 'kick':
        k = (t * 1.6) % 1
        kw['legs'] = (0.0, 1.1 * math.sin(math.pi * min(k / 0.4, 1)))
        kw['arms'] = (('pr', 0.4, 0.6), ('pr', 0.4, 0.6))
    elif motion == 'slip':  # pieds collés : tire sur une jambe
        u = 0.5 + 0.5 * sn(1.2)
        kw['legs'] = (0.0, 0.7 * u)
        kw['arms'] = (('pr', 0.3, 1.1 + 0.3 * u), ('pr', 0.3, 1.1 + 0.3 * u))
        kw['head'] = (0.0, 0.2 * u, 0.1 * sn(1.2))
    elif motion == 'hold_up':  # bras levés (porter quelque chose)
        kw['arms'] = (('pr', 0.0, 2.7), ('pr', 0.0, 2.7))
        kw['bob'] = 0.06 * sn(1.0)
    elif motion == 'nod':
        kw['head'] = (0.0, 0.18 * max(0, sn(1.6)), 0.0)
        kw['arms'] = ('hip', 'hip')
    return kw, e, dx, dz


# ------------------------------------------------------------------ plan animé
class Actor:
    def __init__(self, x, z, who, expr, motion='idle', yaw=0.0, s=0.4, y=0.0, seed=None, **kw):
        self.x, self.z, self.who, self.expr, self.motion = x, z, who, expr, motion
        self.yaw, self.s, self.y, self.kw = yaw, s, y, kw
        self.seed = seed if seed is not None else (x * 3.1 + z * 1.7) % 6.28

    def prims(self, t):
        kw, e, dx, dz = pose(self.motion, t, self.expr, self.seed, self.s)
        args = {**self.who, **kw, **self.kw}
        if 'arms' in self.kw and self.motion not in ('idle', 'talk', 'blow', 'look_up'):
            args['arms'] = kw['arms']
        c, sn_ = math.cos(self.yaw), math.sin(self.yaw)
        x = self.x + dx * c + dz * sn_; z = self.z - dx * sn_ + dz * c
        return w3.character(x, z, self.yaw, self.s, y=self.y, expr=e, **args), (x, self.y, z)


class AShot:
    """Plan animé : décor fixe + acteurs animés, même caméra."""

    def __init__(self, static, actors, cam, night=False, aperture=0.55, focus=None, sky=None, res=(540, 960),
                 res_a=(450, 800)):
        self.static, self.actors, self.cam = static, actors, cam
        self.night, self.aperture, self.focus, self.sky = night, aperture, focus, sky
        self.res, self.res_a = res, res_a

    def _light(self):
        return w3.sun_for(self.night)

    def bg(self):
        prims = self.static()
        skyimg = self.sky() if self.sky else lib.sky(lib.NIGHT if self.night else w3.DAY)
        img, dep = m3.render(prims, self.cam, self.res[0], self.res[1], skyimg, **self._light())
        out = m3.finish(img, dep, self.focus or self.cam.dist, aperture=self.aperture, out_size=(lib.RW, lib.RH),
                        exposure=0.55 if self.night else 1.0)
        return out, dep

    def layer(self, t, bg_depth):
        W, H = self.res_a
        prims, feet = [], []
        for a in self.actors:
            p, f = a.prims(t); prims += p; feet.append((f, a.s, a.motion))
        black = Image.new('RGB', (8, 8), (0, 0, 0))
        light = {k: v for k, v in self._light().items() if k not in ('haze', 'haze_col')}
        if not hasattr(self, '_occ'):
            self._occ = self.static()
        img, dep = m3.render(prims, self.cam, W, H, black, haze=0.0, occluders=self._occ, **light)
        bd = np.asarray(Image.fromarray(bg_depth.astype(np.float32), 'F').resize((W, H), Image.NEAREST))
        vis = (dep < 590) & (dep < bd + 0.05)
        rgb = m3.finish(img, dep, self.focus or self.cam.dist, aperture=0.0, bloom=0.0,
                        exposure=0.55 if self.night else 1.0)
        # ombre de contact au sol
        sha = np.zeros((H, W))
        for (fx, fy, fz), s, mot in feet:
            if mot == 'climb':
                continue
            sh = Image.new('L', (W, H), 0); d = ImageDraw.Draw(sh)
            cx, cy, z = self.cam.project(np.array([fx, fy, fz]), W, H)
            if z <= 0:
                continue
            ex, _, _ = self.cam.project(np.array([fx + 1.3 * s, fy, fz]), W, H)
            _, ey, _ = self.cam.project(np.array([fx, fy, fz + 1.0 * s]), W, H)
            rx = abs(ex - cx); ry = max(abs(ey - cy), rx * 0.18)
            d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=120)
            sh = np.asarray(sh.filter(ImageFilter.GaussianBlur(max(W / 150, 2))), float) / 255
            dfoot = float(np.linalg.norm(np.array([fx, fy, fz]) - self.cam.pos))
            sha = np.maximum(sha, sh * (bd > dfoot - 1.2 * s / 0.4))   # pas d'ombre sur ce qui est devant
        a = vis.astype(float)
        alpha = np.maximum(a, sha * (1 - a))
        col = np.asarray(rgb, float) * a[..., None]
        out = np.dstack([col, alpha * 255]).astype(np.uint8)
        im = Image.fromarray(out, 'RGBA')
        # bords doux : léger flou de l'alpha seulement
        r, g, b, al = im.split()
        al = al.filter(ImageFilter.GaussianBlur(0.6))
        return Image.merge('RGBA', (r, g, b, al))
