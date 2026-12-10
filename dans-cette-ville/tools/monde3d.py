"""Briques 3D de la série : personnages en blocs, maisons, décor « ville sur un gâteau »."""
import math
import numpy as np
from PIL import Image, ImageDraw
from moteur3d import P, rot_x, rot_y, rot_z
import lib

SKIN = (255, 206, 160)
_faces = {}


def face_tex(expr):
    key = tuple(sorted(expr.items()))
    if key not in _faces:
        img = Image.new('RGBA', (320, 300), (0, 0, 0, 0))
        lib.face(ImageDraw.Draw(img), 0, 0, 320, 300, expr)
        _faces[key] = np.asarray(img, float) / 255.0
    return {'img': _faces[key]}


def character(x, z, yaw=0.0, s=0.4, y=0.0, shirt=(60, 140, 230), pants=(50, 60, 90), skin=SKIN, hair=(90, 55, 30),
              hairstyle='short', hat=None, expr=None, arms=('down', 'down'), extras=(), shoes=(40, 35, 40), lean=0.0,
              legs=(0.0, 0.0), head=(0.0, 0.0, 0.0), bob=0.0):
    """Personnage façon blocs arrondis. Hauteur ≈ 6·s. Regarde vers +z quand yaw = 0.
    Animation : legs = (angle jambe gauche, droite) en radians (avant/arrière), head = (lacet, inclinaison, roulis),
    bob = décalage vertical du corps (en unités de personnage), arms = modes nommés ou ('pr', tangage, roulis)."""
    out = []
    Ry = rot_y(yaw) @ rot_x(lean)
    base = np.array([x, y, z], float)
    body_up = np.array([0, bob, 0.0])
    HEAD_PIV = np.array([0, 4.15, 0.0])
    Rh = rot_y(head[0]) @ rot_x(head[1]) @ rot_z(head[2])
    state = {'head': False, 'body': False}

    def add(t, c, h, col, r=0.0, R=np.eye(3), mat='flat', tex=None):
        c = np.array(c, float)
        if state['head']:
            c = HEAD_PIV + Rh @ (c - HEAD_PIV); R = Rh @ R
        if state['body']:
            c = c + body_up
        c = c * s
        out.append(P(t, base + Ry @ c, np.array(h, float) * s, col, r * s, Ry @ R, mat, tex))

    for sx, a in zip((-1, 1), legs):
        hip = np.array([sx * 0.48, 2.0, 0.0]); Rl = rot_x(-a)
        add('box', hip + Rl @ np.array([0, -0.95, 0]), (0.44, 0.98, 0.46), pants, 0.14, Rl)
        add('box', hip + Rl @ np.array([0, -1.84, 0.08]), (0.47, 0.16, 0.55), shoes, 0.12, Rl)
    state['body'] = True
    add('box', (0, 3.05, 0), (1.0, 1.05, 0.56), shirt, 0.2)
    if 'apron' in extras:
        add('box', (0, 2.7, 0.5), (0.75, 1.0, 0.08), (250, 250, 250), 0.06)
    if 'sash' in extras:
        for k, c in enumerate([(35, 70, 200), (255, 255, 255), (220, 40, 50)]):
            add('box', (0.05, 3.15 + (k - 1) * 0.2, 0.58), (1.3, 0.1, 0.03), c, 0.02, rot_z(0.75))
    if 'badge' in extras:
        add('box', (0.5, 3.6, 0.58), (0.18, 0.18, 0.03), (255, 205, 60), 0.05)
    if 'stripes' in extras:  # marinière
        for k in range(4):
            add('box', (0, 2.35 + k * 0.42, 0.57), (1.0, 0.08, 0.02), (25, 35, 90), 0.02)
    if 'scarf' in extras:
        add('box', (0, 4.15, 0.05), (0.95, 0.2, 0.66), extras_col(extras, 'scarf', (220, 40, 50)), 0.12)
    for side, mode in zip((-1, 1), arms):
        piv = np.array([side * 1.43, 3.95, 0.0])
        if mode == 'up':
            R = rot_z(side * 2.7)
        elif mode == 'forward':
            R = rot_x(-1.35)
        elif mode == 'wave':
            R = rot_z(side * 2.3) @ rot_x(-0.2)
        elif mode == 'hip':
            R = rot_z(-side * 0.45)
        elif mode == 'out':
            R = rot_z(side * 1.0)
        elif isinstance(mode, tuple):
            R = rot_z(side * mode[2]) @ rot_x(-mode[1])
        else:
            R = rot_z(side * 0.06)
        add('box', piv + R @ np.array([0, -0.95, 0]), (0.42, 0.95, 0.45), shirt, 0.14, R)
        add('box', piv + R @ np.array([0, -1.72, 0]), (0.43, 0.26, 0.46), skin, 0.14, R)
    state['head'] = True
    hx = (0, 4.98, 0)
    add('box', hx, (0.86, 0.8, 0.8), skin, 0.34, mat='face', tex=face_tex(expr or {}))
    if hairstyle == 'short':
        add('box', (0, 5.72, -0.05), (0.9, 0.24, 0.86), hair, 0.2)
        add('box', (0, 5.25, -0.68), (0.9, 0.6, 0.2), hair, 0.15)
    elif hairstyle == 'curly':
        for cx in (-0.55, 0, 0.55):
            for cz in (-0.45, 0.2):
                add('ell', (cx, 5.75, cz), (0.42, 0.3, 0.45), hair)
    elif hairstyle == 'long':
        add('box', (0, 5.72, -0.05), (0.95, 0.25, 0.9), hair, 0.2)
        add('box', (0, 4.6, -0.72), (0.95, 1.2, 0.22), hair, 0.15)
        for sx in (-1, 1):
            add('box', (sx * 0.92, 4.75, -0.1), (0.16, 1.0, 0.75), hair, 0.1)
    elif hairstyle == 'bun':
        add('box', (0, 5.7, -0.05), (0.9, 0.22, 0.86), hair, 0.2)
        add('ell', (0, 6.15, -0.3), (0.45, 0.38, 0.45), hair)
    elif hairstyle == 'bald':
        for sx in (-1, 1):
            add('box', (sx * 0.86, 5.0, -0.25), (0.08, 0.32, 0.45), hair, 0.06)
    if 'moustache' in extras:
        add('box', (0, 4.78, 0.82), (0.42, 0.09, 0.06), hair, 0.05)
    if 'glasses' in extras:
        for sx in (-1, 1):
            add('box', (sx * 0.27, 5.13, 0.82), (0.2, 0.15, 0.02), (40, 40, 45), 0.05)
    if hat == 'top':  # haut-de-forme du maire
        add('cyl', (0, 6.05, 0), (0.95, 0.06, 0), (25, 25, 30), 0.03)
        add('cyl', (0, 6.75, 0), (0.62, 0.7, 0), (25, 25, 30), 0.05)
        add('cyl', (0, 6.25, 0), (0.64, 0.12, 0), (200, 40, 50), 0.02)
    elif hat == 'party':
        add('cone', (0, 6.55, 0), (0.6, 0.75, 0.04), (240, 80, 160))
        add('ell', (0, 7.35, 0), (0.17, 0.17, 0.17), (255, 220, 60))
    elif hat == 'firefighter':
        add('ell', (0, 5.85, 0), (0.95, 0.5, 0.95), (215, 35, 35))
        add('cyl', (0, 5.72, 0.15), (1.15, 0.05, 0), (190, 25, 25), 0.03)
        add('box', (0, 6.0, 0.9), (0.25, 0.22, 0.05), (255, 205, 60), 0.05)
    elif hat == 'chef':
        add('cyl', (0, 6.25, 0), (0.75, 0.55, 0), (250, 250, 250), 0.15)
        add('ell', (0, 6.95, 0), (0.95, 0.35, 0.95), (250, 250, 250))
    elif hat == 'judge':
        add('ell', (0, 5.85, -0.05), (1.0, 0.45, 0.95), (245, 245, 240))
    return out


def extras_col(extras, name, default):
    for e in extras:
        if isinstance(e, tuple) and e[0] == name:
            return e[1]
    return default


def house(x, z, w, h, d, col, roof_col=(200, 70, 70), yaw=0.0, night=False, y=0.0, chimney=True, door=(120, 75, 50), tilt=0.0):
    R = rot_y(yaw) @ rot_z(tilt)
    out = [P('box', (x, y + h / 2, z), (w / 2, h / 2, d / 2), col, 0.15, R, 'house',
             {'night': night, 'door': door})]
    rh = w * 0.32
    out.append(P('roof', np.array([x, y, z]) + R @ np.array([0, h + rh / 2, 0]), (w / 2 + 0.35, rh / 2, d / 2 + 0.3),
                 roof_col, 0.12, R))
    if chimney:
        out.append(P('box', np.array([x, y, z]) + R @ np.array([w * 0.25, h + rh * 0.75, -d * 0.15]), (0.35, rh * 0.5, 0.35),
                     (150, 110, 95), 0.08, R))
    return out


PASTELS = [(255, 170, 190), (160, 215, 255), (255, 225, 140), (170, 235, 180), (215, 180, 255), (255, 190, 140),
           (150, 230, 225), (255, 245, 230)]
ROOFS = [(225, 80, 110), (90, 140, 220), (240, 150, 60), (120, 190, 110), (170, 110, 220), (250, 250, 250)]


def street_fn(x, z):
    """Rue principale (axe z) + rue transversale, en chocolat."""
    return (np.abs(x) < 3.2) | ((np.abs(z + 26) < 2.6) & (np.abs(x) < 40))


def cake_town(night=False, cherry_tilt=0.0, smoke=False, melt=0.0, cherry=True, houses=True, extra=()):
    """Ville sur un gâteau géant. Dessus du gâteau à y = 0, rayon 70. Rue principale le long de z.
    La cerise-maison du maire est au fond (z ≈ -52)."""
    prims = []
    prims.append(P('cyl', (0, -15, 0), (70, 15, 0), (255, 150, 190), 0.6, mat='cake',
                   tex={'street': street_fn, 'y0': -30, 'icing': (255, 150, 190)}))
    # coulures de glaçage sur le bord
    for k in range(36):
        a = k / 36 * 2 * math.pi
        ln = 2.5 + 2.5 * ((k * 7) % 5) / 4 + melt * 4
        prims.append(P('ell', (70.3 * math.cos(a), -ln * 0.6, 70.3 * math.sin(a)), (2.6, ln, 1.2), (255, 150, 190),
                       R=rot_y(-a + math.pi / 2), shadow=False))
    # assiette + nappe + collines
    prims.append(P('cyl', (0, -31.2, 0), (92, 1.2, 0), (250, 250, 252), 0.8))
    prims.append(P('box', (0, -34, 0), (600, 2, 600), (120, 190, 110), 0.0, shadow=False))
    if houses:
        i = 0
        for side in (-1, 1):
            zz = 18
            while zz > -40:
                w = 5.5 + (i * 37 % 3); h = 6 + (i * 53 % 5); d = 6
                if abs(zz + 26) < 4.5:
                    zz -= 6; continue
                prims += house(side * (3.6 + d / 2 + 0.3), zz, w, h, d, PASTELS[i % len(PASTELS)], ROOFS[i % len(ROOFS)],
                               yaw=side * math.pi / 2 * -1, night=night, y=-0.6 * melt,
                               tilt=((i * 37) % 7 - 3) / 3 * 0.07 * melt)
                zz -= w + 0.8; i += 1
        # deuxième rangée, plus haute (arrière-plan)
        for side in (-1, 1):
            zz = 14
            while zz > -40:
                w = 6 + (i * 29 % 3); h = 9 + (i * 41 % 7)
                prims += house(side * 18, zz, w, h, 6, PASTELS[(i + 3) % len(PASTELS)], ROOFS[(i + 2) % len(ROOFS)],
                               yaw=-side * math.pi / 2, night=night, chimney=False, y=-0.6 * melt,
                               tilt=((i * 23) % 7 - 3) / 3 * 0.07 * melt)
                zz -= w + 1.5; i += 1
    if cherry:
        cz = -56
        prims.append(P('ell', (0, 3.0, cz), (15, 6, 15), (255, 250, 245)))                # chantilly
        prims.append(P('ell', (0, 9.5, cz), (6, 3.5, 6), (255, 250, 245)))
        tilt = rot_z(cherry_tilt)
        c = np.array([0, 20.0, cz]) + tilt @ np.array([0, 0, 0.0])
        prims.append(P('ell', c, (11, 10.5, 11), (215, 25, 45), mat='cherry', R=tilt))
        prims.append(P('cyl', c + tilt @ np.array([2.5, 14.5, 0]), (0.6, 6, 0), (90, 160, 60), 0.3, R=tilt @ rot_z(-0.35)))
        if smoke:
            for k in range(8):
                prims.append(P('ell', c + np.array([1.5 + k * 1.6 + (k % 2) * 1.5, 10 + k * 3.6, (k % 3 - 1) * 1.5]),
                               (2.2 + k * 0.9, 1.8 + k * 0.7, 2.2 + k * 0.9), (95, 95, 105), shadow=False))
    prims += list(extra)
    return prims


DAY = dict(sky=[(235, 245, 255), (150, 205, 255), (55, 125, 235)], light=(255, 240, 220), sun=False, night=False)


def sun_for(night):
    if night:
        return dict(sun_dir=(0.4, 0.6, 0.3), sun_col=(0.35, 0.42, 0.75), amb_col=(0.35, 0.42, 0.75), night=True,
                    haze_col=(0.1, 0.12, 0.3), haze=0.0012)
    return dict(sun_dir=(-0.55, 0.62, 0.55), sun_col=(1.2, 1.05, 0.85), amb_col=(0.62, 0.74, 1.0),
                haze_col=(0.78, 0.87, 1.0), haze=0.0008)


# ------------------------------------------------------------------ accessoires de la partie 3
def fridge(x, z, yaw=0.0, s=1.0, open_door=False):
    R = rot_y(yaw); b = np.array([x, 0, z], float)
    out = [P('box', b + R @ np.array([0, 4.2, 0]) * s, np.array([2.4, 4.2, 2.0]) * s, (235, 245, 250), 0.35 * s, R)]
    out.append(P('box', b + R @ np.array([1.6, 5.2, 2.05]) * s, np.array([0.18, 1.2, 0.18]) * s, (180, 190, 200), 0.1 * s, R))
    out.append(P('box', b + R @ np.array([0, 2.9, 2.02]) * s, np.array([2.3, 0.06, 0.05]) * s, (190, 200, 210), 0.02 * s, R))
    return out


def ice_cube(x, y, z, s=1.0):
    return [P('box', (x, y, z), (s, s, s), (190, 230, 255), 0.25 * s)]


def match(x, y, z, s=1.0, lit=True, R=None):
    R = np.eye(3) if R is None else R; b = np.array([x, y, z], float)
    out = [P('box', b, np.array([0.12, 1.6, 0.12]) * s, (235, 205, 150), 0.04 * s, R),
           P('ell', b + R @ np.array([0, 1.75, 0]) * s, np.array([0.22, 0.3, 0.22]) * s, (200, 40, 40), R=R)]
    if lit:
        out.append(P('ell', b + R @ np.array([0, 2.4, 0]) * s, np.array([0.32, 0.6, 0.32]) * s, (255, 170, 50), mat='glow',
                     tex={'power': 2.5}, shadow=False, R=R))
        out.append(P('ell', b + R @ np.array([0, 2.25, 0]) * s, np.array([0.17, 0.33, 0.17]) * s, (255, 245, 180), mat='glow',
                     tex={'power': 3.0}, shadow=False, R=R))
    return out


def small_cake(x, y, z, s=1.0, candles=0, lit=True, col=(255, 160, 190)):
    b = np.array([x, y, z], float)
    out = [P('cyl', b + np.array([0, 0.7, 0]) * s, np.array([2.0, 0.7, 0]) * s, (245, 205, 140), 0.15 * s, mat='stripes',
             tex={'cols': [(245, 205, 140), (255, 250, 240)], 'band': 0.45 * s}),
           P('cyl', b + np.array([0, 1.5, 0]) * s, np.array([2.05, 0.18, 0]) * s, col, 0.15 * s)]
    import random
    r = random.Random(5)
    for k in range(candles):
        a = r.uniform(0, 2 * math.pi); rad = 1.7 * math.sqrt(r.uniform(0, 1))
        cx, cz = rad * math.cos(a), rad * math.sin(a)
        cc = r.choice([(120, 190, 255), (255, 120, 170), (255, 230, 90), (140, 230, 140)])
        out.append(P('cyl', b + np.array([cx, 2.15, cz]) * s, np.array([0.07, 0.5, 0]) * s, cc, 0.02 * s, shadow=False))
        if lit:
            out.append(P('ell', b + np.array([cx, 2.8, cz]) * s, np.array([0.09, 0.17, 0.09]) * s, (255, 190, 70),
                         mat='glow', tex={'power': 2.6}, shadow=False))
    return out


def cat(x, z, yaw=0.0, s=1.0, col=(240, 150, 60), expr=None):
    R = rot_y(yaw); b = np.array([x, 0, z], float)
    out = [P('box', b + R @ np.array([0, 0.9, 0]) * s, np.array([0.55, 0.45, 1.0]) * s, col, 0.25 * s, R)]
    for sx in (-1, 1):
        for sz in (-1, 1):
            out.append(P('box', b + R @ np.array([sx * 0.35, 0.3, sz * 0.7]) * s, np.array([0.16, 0.3, 0.16]) * s, col, 0.08 * s, R))
    out.append(P('box', b + R @ np.array([0, 1.65, 0.95]) * s, np.array([0.6, 0.5, 0.5]) * s, col, 0.22 * s, R, 'face',
                 face_tex(expr or dict(eyes='open', mouth='flat', blush=True))))
    for sx in (-1, 1):
        out.append(P('cone', b + R @ np.array([sx * 0.35, 2.3, 0.95]) * s, np.array([0.2, 0.2, 0.02]) * s, col, R=R))
    out.append(P('box', b + R @ np.array([0, 1.4, -1.1]) * s, np.array([0.1, 0.7, 0.1]) * s, col, 0.08 * s, R @ rot_x(0.5)))
    return out


def radiator(x, z, yaw=0.0, s=1.0):
    R = rot_y(yaw); b = np.array([x, 0, z], float)
    out = []
    for k in range(7):
        out.append(P('box', b + R @ np.array([(k - 3) * 0.42, 1.3, 0]) * s, np.array([0.17, 1.0, 0.3]) * s, (235, 235, 240), 0.1 * s, R))
    out.append(P('box', b + R @ np.array([0, 0.2, 0]) * s, np.array([1.5, 0.08, 0.15]) * s, (200, 200, 210), 0.05 * s, R))
    return out


def room(wall=(150, 95, 60), floor=(120, 75, 45), w=14, d=14, h=12, panels=True):
    out = [P('box', (0, -0.5, 0), (w, 0.5, d), floor),
           P('box', (0, h / 2, -d), (w, h / 2, 0.5), wall),
           P('box', (-w, h / 2, 0), (0.5, h / 2, d), wall), P('box', (w, h / 2, 0), (0.5, h / 2, d), wall)]
    if panels:
        for k in range(-3, 4):
            out.append(P('box', (k * 3.6, h * 0.45, -d + 0.6), (1.2, h * 0.3, 0.12), tuple(int(c * 1.12) for c in wall), 0.1))
    return out


def desk(x, y, z, w=6, h=2.4, d=1.6, col=(110, 65, 35)):
    return [P('box', (x, y + h / 2, z), (w, h / 2, d), col, 0.15),
            P('box', (x, y + h + 0.1, z), (w + 0.25, 0.12, d + 0.2), tuple(int(c * 1.2) for c in col), 0.05)]


def flag_fr(x, y, z, s=1.0):
    out = [P('cyl', (x, y + 3 * s, z), (0.08 * s, 3 * s, 0), (220, 190, 90), 0.02)]
    for k, c in enumerate([(35, 70, 200), (255, 255, 255), (220, 40, 50)]):
        out.append(P('box', (x + (0.4 + k * 0.8) * s, y + 5.2 * s, z), (0.4 * s, 0.8 * s, 0.04 * s), c, 0.02))
    return out


def hills():
    out = []
    for k, (x, z, r, hh) in enumerate([(-220, -260, 120, 45), (-60, -320, 140, 60), (120, -300, 130, 50),
                                         (260, -200, 110, 40), (-300, -80, 100, 35)]):
        out.append(P('ell', (x, -34, z), (r, hh, r * 0.8), (105 + k * 8, 185, 100), shadow=False))
    return out
