"""Partie 3 — « Le gâteau » (1 min 30, voix ElevenLabs, rendu 3D, sans sous-titres : ajoutés ensuite sur CapCut).
`mot` = (ligne de texte.txt, mot dans la ligne), comptés depuis 0."""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
import numpy as np
from PIL import ImageDraw
import lib
import moteur3d as m3
from moteur3d import P, rot_x, rot_y, rot_z
import monde3d as w3
import anim3d as a3

DUREE = 90.0
SOUS_TITRES = False
PRERENDU = True
RES = (int(os.environ.get('RES_W', 540)), int(os.environ.get('RES_W', 540)) * 16 // 9)

NOE = dict(shirt=(255, 150, 60), pants=(60, 90, 170), skin=(170, 110, 75), hair=(35, 25, 25), hairstyle='curly')
MAMIE = dict(shirt=(170, 120, 210), pants=(140, 95, 180), hair=(235, 235, 240), hairstyle='bun', extras=())
BRUTUS = dict(shirt=(215, 40, 40), pants=(45, 45, 55), hat='firefighter', extras=('badge',))
MAIRE = dict(shirt=(250, 248, 240), pants=(250, 248, 240), hairstyle='bald', hair=(200, 200, 200), hat='top',
             extras=('sash', 'moustache'))
MAIRE_FETE = dict(MAIRE, hat='party')
JUGE = dict(shirt=(30, 30, 35), pants=(30, 30, 35), hair=(200, 200, 200), hat='judge', extras=())
BOULANGER = dict(shirt=(250, 250, 250), pants=(90, 90, 100), hat='chef', extras=('apron', 'moustache'), hair=(90, 55, 30))
PAPI = dict(shirt=(150, 120, 90), pants=(90, 80, 70), hairstyle='bald', hair=(235, 235, 240), extras=('moustache',))
GENS = [dict(shirt=(120, 200, 255), pants=(60, 60, 80), hair=(70, 45, 25)),
        dict(shirt=(255, 210, 70), pants=(70, 70, 90), hair=(200, 120, 50), hairstyle='long'),
        dict(shirt=(150, 220, 150), pants=(60, 60, 80), hair=(30, 25, 25), skin=(170, 110, 75)),
        dict(shirt=(255, 140, 170), pants=(80, 70, 110), hair=(240, 200, 90), hairstyle='long'),
        dict(shirt=(200, 160, 255), pants=(60, 60, 80), hair=(60, 40, 30))]
S = 0.4                    # échelle des personnages (≈ 2,9 unités de haut)
HEAD = 4.98


# ------------------------------------------------------------------ caméras
def cam_gp(x, z, s=S, yaw=0.0, y=0.0, dist=8.4, side=0.0, fov=35, up=0.0):
    hy = y + HEAD * s
    a = yaw + side
    pos = (x + math.sin(a) * dist * s, hy - 0.25 * s + up * s, z + math.cos(a) * dist * s)
    return m3.Camera(pos, (x, hy - 0.95 * s, z), fov)


def cam_body(x, z, s=S, yaw=0.0, y=0.0, dist=17.0, side=0.0, fov=38, up=0.0):
    a = yaw + side
    pos = (x + math.sin(a) * dist * s, y + 3.4 * s + up * s, z + math.cos(a) * dist * s)
    return m3.Camera(pos, (x, y + 2.6 * s, z), fov)


# ------------------------------------------------------------------ rendu d'un plan
def shot(build, cam, night=False, aperture=0.55, focus=None, sky=None):
    actors = getattr(build, 'actors', [])
    if actors and os.environ.get('ANIM', '1') == '1':
        return AnimBG(a3.AShot(build, actors, cam, night, aperture, focus, sky, res=RES,
                               res_a=(RES[0] * 5 // 6, RES[0] * 5 // 6 * 16 // 9)))
    def f():
        prims = build()
        skyimg = sky() if sky else lib.sky(lib.NIGHT if night else w3.DAY)
        img, dep = m3.render(prims, cam, RES[0], RES[1], skyimg, **w3.sun_for(night))
        return m3.finish(img, dep, focus or cam.dist, aperture=aperture, out_size=(lib.RW, lib.RH),
                         exposure=0.55 if night else 1.0)
    return f


class AnimBG:
    """Plan avec personnages animés : render.py rend le décor une fois puis les personnages image par image."""
    def __init__(self, ashot):
        self.ashot = ashot

    def __call__(self):
        return self.ashot.bg()[0]


class ActorB:
    def __init__(self, actor):
        self.actor = actor


def town(**kw):
    return lambda: w3.cake_town(**kw) + w3.hills()


def plus(*builders):
    actors = [b.actor for b in builders if isinstance(b, ActorB)]
    statics = [b for b in builders if not isinstance(b, ActorB)]

    def f():
        out = []
        for b in statics:
            out += b() if callable(b) else b
        if os.environ.get('ANIM', '1') != '1':
            for a in actors:
                out += a.prims(0.0)[0]
        return out
    f.actors = actors
    return f


def ch(x, z, who, expr, yaw=0.0, s=S, motion='idle', **kw):
    """Personnage animé (motion : voir anim3d.pose)."""
    return ActorB(a3.Actor(x, z, who, expr, motion, yaw, s, **kw))


def fridge_open(x, z, s=1.0, night=False):
    ice = (205, 235, 255)
    b = np.array([x, 0, z])
    out = [P('box', b + np.array([0, 4.2, -2.0]) * s, np.array([2.6, 4.3, 0.2]) * s, ice, 0.1 * s),
           P('box', b + np.array([-2.5, 4.2, 0]) * s, np.array([0.2, 4.3, 2.1]) * s, (235, 245, 250), 0.1 * s),
           P('box', b + np.array([2.5, 4.2, 0]) * s, np.array([0.2, 4.3, 2.1]) * s, (235, 245, 250), 0.1 * s),
           P('box', b + np.array([0, 8.4, 0]) * s, np.array([2.7, 0.25, 2.1]) * s, (235, 245, 250), 0.15 * s),
           P('box', b + np.array([0, 0.1, 0]) * s, np.array([2.7, 0.15, 2.1]) * s, (235, 245, 250), 0.1 * s),
           P('box', b + np.array([0, 6.6, -0.6]) * s, np.array([2.3, 0.06, 1.4]) * s, (220, 240, 255), 0.03 * s),
           P('ell', b + np.array([0, 8.0, 0.5]) * s, np.array([0.8, 0.12, 0.4]) * s, (255, 255, 240), mat='glow',
             tex={'power': 1.5}, shadow=False),
           # porte ouverte
           P('box', b + np.array([3.2, 4.2, 2.6]) * s, np.array([0.25, 4.2, 2.3]) * s, (235, 245, 250), 0.3 * s, rot_y(-0.6))]
    out += w3.ice_cube(x - 1.6 * s, 0.6 * s, z + 0.5 * s, 0.45 * s) + w3.ice_cube(x + 1.7 * s, 0.5 * s, z + 0.9 * s, 0.4 * s)
    return out


def loupe(x, y, z, s=1.0):
    R = rot_x(math.pi / 2)
    return [P('cyl', (x, y, z), (0.55 * s, 0.05 * s, 0), (190, 230, 255), 0.03 * s, R),
            P('cyl', (x, y, z - 0.02), (0.62 * s, 0.04 * s, 0), (60, 60, 70), 0.02 * s, R),
            P('box', (x + 0.45 * s, y - 0.75 * s, z), (0.08 * s, 0.4 * s, 0.08 * s), (120, 80, 50), 0.04 * s, rot_z(0.6))]


def puddles():
    return [P('ell', (x, 0.0, z), (r, 0.12, r * 0.7), (100, 55, 35), shadow=False)
            for x, z, r in ((-4.5, 6, 1.6), (4.8, 2, 2.0), (-5.2, -6, 1.4), (5.0, -12, 1.8), (-4.6, -20, 1.5))]


def cherry_room():
    return w3.room(wall=(205, 35, 55), floor=(255, 190, 205), w=10, d=10, h=10, panels=False) + \
        [P('box', (k * 4.0, 6.5, -9.3), (1.0, 1.4, 0.1), (255, 220, 120), 0.2, mat='glow', tex={'power': 0.6})
         for k in (-1, 1)] + \
        [P('box', (0, 8.5, -9.4), (6.0, 0.35, 0.1), (255, 230, 90), 0.1)]


def tribunal():
    return w3.room() + [P('box', (0, 0.8, -6.5), (5.5, 0.8, 2.5), (100, 60, 35), 0.1)] + w3.desk(0, 0, -3.6, 5.5, 2.6, 1.4) + w3.flag_fr(-5.0, 0, -6.5, 1.0) + w3.flag_fr(4.0, 0, -6.5, 1.0) + \
        [P('box', (0, 9.6, -13.3), (1.2, 1.2, 0.1), (240, 200, 90), 0.4)]


# ------------------------------------------------------------------ habillage 2D
def panneau_feu(img, x, y, sc):
    def flamme(d, cx, cy, r):
        d.polygon([(cx, cy - r * 0.6), (cx + r * 0.38, cy + r * 0.1), (cx + r * 0.25, cy + r * 0.5),
                   (cx - r * 0.25, cy + r * 0.5), (cx - r * 0.38, cy + r * 0.1)], fill=(255, 140, 30))
        d.polygon([(cx, cy - r * 0.15), (cx + r * 0.18, cy + r * 0.25), (cx, cy + r * 0.45), (cx - r * 0.18, cy + r * 0.25)],
                  fill=(255, 230, 90))
    lib.no_sign(img, x, y, int(210 * sc), flamme)


def dessin_gateau(img, x, y, sc):
    d = ImageDraw.Draw(img)
    w, h = 520 * sc, 420 * sc
    d.rectangle([x - w / 2 + 10, y - h / 2 + 12, x + w / 2 + 10, y + h / 2 + 12], fill=(0, 0, 0))
    d.rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2], fill=(255, 253, 245), outline=(60, 60, 60), width=4)
    for k in range(6):
        yy = y - h / 2 + 40 * sc + k * 60 * sc
        d.line([x - w / 2 + 20, yy, x + w / 2 - 20, yy], fill=(190, 210, 240), width=2)
    # gâteau dessiné au feutre
    cx, cy = x, y + 50 * sc
    d.rectangle([cx - 150 * sc, cy - 40 * sc, cx + 150 * sc, cy + 90 * sc], outline=(230, 60, 120), width=int(8 * sc))
    d.line([cx - 150 * sc, cy + 20 * sc, cx + 150 * sc, cy + 20 * sc], fill=(120, 70, 40), width=int(7 * sc))
    d.line([cx, cy - 40 * sc, cx, cy - 120 * sc], fill=(60, 120, 230), width=int(10 * sc))
    d.polygon([(cx, cy - 175 * sc), (cx + 22 * sc, cy - 135 * sc), (cx, cy - 118 * sc), (cx - 22 * sc, cy - 135 * sc)],
              fill=(255, 150, 30))
    d.text((x - w / 2 + 25 * sc, y - h / 2 + 15 * sc), 'MON ANNIV !', font=lib.font(int(42 * sc), False), fill=(40, 90, 200))


def cpt(txt, size=210, y=520):
    return ('compteur', txt, 540, y, size)


def degres(a, b):
    return lambda dt: f'{min(b, a + int(dt * 12))}°'


# ------------------------------------------------------------------ décors réutilisés
STREET_CAM = m3.Camera((0.5, 5.5, 22), (0, 6, -40), 42)


def rue(night=False, **kw):
    return town(night=night, **kw)


PLANS = [
    # 0 — la ville sur le gâteau, vue d'avion
    dict(mot=(0, 0), bg=shot(town(), m3.Camera((115, 75, 140), (0, -8, -8), 38), aperture=0.08),
         label='GÂTEAUVILLE', sfx=[((0, 0), 'ding', -14)], zoom=0.06),
    dict(mot=(0, 6), bg=shot(town(), m3.Camera((-80, 6, 95), (0, -6, 0), 40), aperture=0.1), zoom=0.08),
    dict(mot=(0, 8), bg=shot(plus(town(), ch(-1.6, 6, GENS[1], dict(mouth='smile'), motion='walk'),
                                  ch(1.8, 0, GENS[3], dict(mouth='smile'), yaw=math.pi, motion='walk'),
                                  ch(-1.0, -8, GENS[4], dict(mouth='smile'), yaw=math.pi, motion='walk')),
                             STREET_CAM, aperture=0.35, focus=30), pops=[((0, 9), 'dessin', panneau_feu, 540, 560)],
         sfx=[((0, 9), 'impact', -10)]),
    # 1 — une seule flamme
    dict(mot=(1, 0), bg=shot(plus(town(), lambda: w3.match(0, 5.0, 14, 1.0)), m3.Camera((0, 7.2, 19), (0, 6.8, 13), 34),
                             aperture=0.9, focus=5.2), sfx=[((1, 2), 'poof', -12)]),
    dict(mot=(1, 4), bg=shot(town(melt=1.0), m3.Camera((30, 22, 40), (0, 2, -10), 42), aperture=0.15), shake=(1, 7),
         sfx=[((1, 7), 'impact', -8)]),
    # 2-4 — la ville
    dict(mot=(2, 0), bg=shot(town(), m3.Camera((-1.5, 3.2, 14), (6.5, 5.5, 4), 40), aperture=0.3)),
    dict(mot=(3, 0), bg=shot(plus(town(), ch(-1.9, 3, GENS[0], dict(mouth='smile'), motion='walk'),
                                  ch(2.0, -4, GENS[3], dict(mouth='grin'), yaw=math.pi, motion='walk')),
                             m3.Camera((1.2, 0.7, 16), (0, 1.2, -10), 40), aperture=0.5, focus=9), zoom=0.1),
    dict(mot=(4, 0), bg=shot(plus(town(), ch(0.5, 8, GENS[0], dict(eyes='wide', brows='worried', mouth='teeth', sweat=True),
                                            arms=('out', 'up'), lean=-0.12)), cam_body(0.5, 8, side=0.4))),
    # 5 — boulanger
    dict(mot=(5, 0), bg=shot(plus(town(), ch(-1.0, 8, BOULANGER, dict(eyes='happy', mouth='grin'), arms=('up', 'up')),
                                  lambda: [P('box', (-1.0, 7.5 * S + 0.0, 8), (2.2, 0.28, 0.28), (225, 165, 80), 0.25)]),
                             cam_body(-1.0, 8, dist=20, up=1.5)), label='LE BOULANGER'),
    dict(mot=(5, 7), bg=shot(plus(town(), ch(-1.0, 8, BOULANGER, dict(eyes='closed', mouth='flat'), arms=('up', 'up'))),
                             cam_gp(-1.0, 8, side=0.3)), pops=[((5, 7), *cpt('3 JOURS'))]),
    # 6 — allumette / exil dans un frigo
    dict(mot=(6, 0), bg=shot(plus(town(), ch(0, 8, GENS[2], dict(eyes='wide', brows='up', mouth='o'), arms=('down', 'forward')),
                                  lambda: w3.match(0.57, 3.3 * S + 0.6, 8 + 1.9 * S, 0.45)), cam_gp(0, 8, dist=10, side=-0.3)),
         sfx=[((6, 2), 'poof', -12)]),
    dict(mot=(6, 8), bg=shot(plus(lambda: w3.cake_town(houses=False) + w3.hills(), lambda: fridge_open(0, 6, 0.8),
                                  ch(0, 6, GENS[2], dict(eyes='closed', brows='worried', mouth='teeth', blush=True), arms=('hip', 'hip'))),
                             cam_body(0, 6, dist=20, up=0.5)), label='EXIL', sfx=[((6, 8), 'cellule', -10)]),
    # 7-11 — Noé
    dict(mot=(7, 0), bg=shot(plus(town(), ch(0, 8, NOE, dict(mouth='grin', brows='up'))), cam_gp(0, 8, side=0.15)),
         label='NOÉ · 11 ANS'),
    dict(mot=(8, 0), bg=shot(plus(town(), ch(0, 8, NOE, dict(eyes='happy', mouth='grin'), arms=('down', 'wave'))),
                             cam_body(0, 8, side=-0.3)), pops=[((8, 2), *cpt('J-1', y=1300))]),
    dict(mot=(9, 0), bg=shot(plus(town(), ch(0, 6.0, NOE, dict(brows='worried', mouth='frown')),
                                  lambda: w3.desk(0, 0, 7.6, 1.2, 1.0, 0.8, (200, 160, 120)) + w3.small_cake(0, 1.15, 7.6, 0.32)),
                             m3.Camera((0.5, 3.6, 11.0), (0, 1.7, 6.0), 36), aperture=0.5)),
    dict(mot=(10, 0), bg=shot(plus(town(), ch(0, 8, MAMIE, dict(eyes='happy', mouth='smile', blush=True))), cam_gp(0, 8, side=-0.2)),
         label='MAMIE'),
    dict(mot=(10, 6), bg=shot(plus(town(), ch(-1.3, 8, MAMIE, dict(eyes='happy', mouth='smile'), yaw=0.4, arms=('down', 'wave')),
                                   ch(1.3, 8, NOE, dict(brows='up', mouth='o'), yaw=-0.4, s=0.34)), cam_body(0, 8, dist=17))),
    dict(mot=(11, 0), bg=shot(plus(town(), ch(0, 8, NOE, dict(eyes='closed', brows='angry', mouth='bigo'), arms=('up', 'up'))),
                              cam_gp(0, 8, dist=10))),
    # 12-13 — la cerise du maire
    dict(mot=(12, 0), bg=shot(town(), m3.Camera((1.0, 2.5, 8), (0, 18, -56), 46), aperture=0.2), zoom=0.1),
    dict(mot=(12, 8), bg=shot(town(), m3.Camera((14, 14, -22), (0, 16, -56), 40), aperture=0.2), sfx=[((12, 9), 'ding', -12)]),
    dict(mot=(13, 0), bg=shot(plus(town(), ch(0, -43.5, MAIRE, dict(eyes='happy', mouth='grin'), y=12.4, arms=('down', 'wave'),
                                              s=0.45)), m3.Camera((4, 15.5, -33), (0, 14.4, -44), 38), aperture=0.4),
         label='LA MAIRIE'),
    dict(mot=(13, 5), bg=shot(plus(town(), ch(0, -35, BRUTUS, dict(brows='angry', mouth='flat'), arms=('hip', 'hip'), s=0.46)),
                              cam_body(0, -35, s=0.46, up=-0.5)), pops=[((13, 6), 'bulle', 'PRIVÉ !', 700, 420)]),
    # 14-15 — la chaleur monte
    dict(mot=(14, 0), bg=shot(town(), m3.Camera((-25, 30, 35), (0, 0, -15), 42), aperture=0.12), label='LUNDI',
         pops=[((14, 4), *cpt('30°', 260))]),
    dict(mot=(15, 0), bg=shot(town(melt=0.5), m3.Camera((25, 26, 32), (0, 0, -15), 42), aperture=0.12), label='MARDI',
         pops=[((15, 1), *cpt('35°', 260))]),
    dict(mot=(15, 2), bg=shot(plus(town(melt=0.5), puddles), m3.Camera((1.5, 1.2, 15), (2, 0.3, 0), 40), aperture=0.5, focus=10)),
    # 16-18 — Brutus et les suspects
    dict(mot=(16, 0), bg=shot(plus(town(), ch(0, 8, BRUTUS, dict(brows='angry', mouth='flat'), arms=('hip', 'hip'), s=0.48)),
                              cam_body(0, 8, s=0.48, up=-2.0, dist=15)), label='BRUTUS', sfx=[((16, 4), 'impact', -10)], zoom=0.1),
    dict(mot=(16, 5), bg=shot(plus(town(), ch(0, 8, BRUTUS, dict(eyes='side', brows='angry', mouth='flat'), s=0.48)),
                              cam_gp(0, 8, s=0.48, side=0.35))),
    dict(mot=(17, 0), bg=shot(plus(town(), ch(0, 8, BRUTUS, dict(eyes='closed', brows='up', mouth='o'), s=0.48, lean=0.15),
                                   lambda: [P('box', (1.25, 2.6, 8.8), (0.5, 1.0, 0.5), (150, 110, 95), 0.1),
                                            P('ell', (1.6, 4.2, 8.8), (0.6, 0.5, 0.6), (210, 210, 215), shadow=False)]),
                              cam_gp(0, 8, s=0.48, side=0.6))),
    dict(mot=(17, 4), bg=shot(plus(town(), *[ch(-4.2 + k * 2.1, 8 - (k % 2) * 0.6, GENS[k % 5],
                                                 dict(eyes='side', brows='worried', mouth='flat'), arms='back' if False else ('down', 'down'))
                                             for k in range(5)]), cam_body(0, 8, dist=26)), pops=[((17, 7), *cpt('12'))]),
    dict(mot=(18, 0), bg=shot(plus(town(), ch(0, 8, PAPI, dict(eyes='wide', brows='up', mouth='o'), arms=('down', 'forward')),
                                   lambda: loupe(0.55, 4.9 * S + 0.1, 8 + 1.6 * S, 0.5)), cam_gp(0, 8, dist=9.5)),
         sfx=[((18, 0), 'pop', -10)]),
    dict(mot=(18, 5), bg=shot(plus(town(), lambda: w3.cat(0, 9, 0.25, 0.75, expr=dict(eyes='open', brows='worried', mouth='flat',
                                                                                         sweat=True, blush=True))),
                              m3.Camera((0.8, 1.9, 13.5), (0, 1.2, 9), 36), aperture=0.7)),
    dict(mot=(18, 10), bg=shot(plus(town(), lambda: w3.radiator(0, 9, 0.2, 1.0)), m3.Camera((0.8, 1.8, 13), (0, 1.3, 9), 36),
                               aperture=0.7), sfx=[((18, 11), 'cellule', -12)]),
    # 19 — 40 degrés, l'école glisse
    dict(mot=(19, 0), bg=shot(town(melt=1.0), m3.Camera((0, 28, 45), (0, 0, -15), 42), aperture=0.12), label='MERCREDI',
         pops=[((19, 1), 'compteur', degres(35, 40), 540, 520, 260)]),
    dict(mot=(19, 3), bg=shot(plus(lambda: w3.cake_town(melt=1.0, houses=False) + w3.hills(),
                                   lambda: w3.house(-1.0, 2, 10, 8, 8, (255, 220, 90), (60, 140, 220), yaw=0.25, tilt=0.12),
                                   lambda: w3.house(-14, -10, 7, 9, 7, (160, 215, 255), (225, 80, 110), tilt=-0.08),
                                   lambda: w3.house(12, -12, 7, 7, 7, (255, 170, 190), (120, 190, 110), tilt=0.07)),
                              m3.Camera((12, 7, 24), (-1, 4, 2), 42), aperture=0.25), label='MON ÉCOLE',
         pops=[((19, 7), *cpt('2 M'))], sfx=[((19, 5), 'whoosh', -8)]),
    # 20-22 — Brutus chez Noé
    dict(mot=(20, 0), bg=shot(plus(town(), ch(1.5, 9, BRUTUS, dict(brows='angry', mouth='teeth'), s=0.48, yaw=math.pi - 0.3,
                                              arms=('hip', 'hip')),
                                   ch(-1.2, 6.5, NOE, dict(eyes='wide', brows='worried', mouth='o', sweat=True), yaw=0.4)),
                              m3.Camera((-3.5, 2.0, 2.0), (1.0, 2.2, 9), 40), aperture=0.4), sfx=[((20, 1), 'impact', -8)]),
    dict(mot=(21, 0), bg=shot(plus(town(), ch(0, 8, BRUTUS, dict(eyes='side', brows='up', mouth='flat'), s=0.48)),
                              cam_gp(0, 8, s=0.48)), pops=[((21, 3), 'dessin', dessin_gateau, 540, 1250)]),
    dict(mot=(21, 7), bg=shot(plus(town(), ch(0, 8, BRUTUS, dict(eyes='side', brows='angry', mouth='flat'), s=0.48)),
                              cam_gp(0, 8, s=0.48, side=0.3), aperture=1.2), pops=[((21, 7), 'dessin', lambda im, x, y, sc:
                                                                                      dessin_gateau(im, x, y, sc * 1.6), 540, 900)]),
    dict(mot=(22, 0), bg=shot(plus(town(), ch(0, 8, BRUTUS, dict(eyes='closed', brows='angry', mouth='flat'), s=0.48)),
                              cam_gp(0, 8, s=0.48, dist=7)), zoom=0.12, pops=[((22, 0), 'bulle', 'PRÉMÉDITATION.', 540, 330)]),
    # 23 — le procès
    dict(mot=(23, 0), bg=shot(plus(tribunal, ch(0, -5.8, JUGE, dict(brows='angry', mouth='flat'), y=1.6, s=0.5),
                                   ch(2.5, 5, NOE, dict(brows='worried', mouth='frown'), yaw=math.pi, arms=('back', 'back'))),
                              m3.Camera((1.0, 5.0, 6.5), (0, 3.9, -5.8), 40), sky=lambda: lib.indoor(), aperture=0.3), label='JEUDI'),
    dict(mot=(23, 3), bg=shot(plus(tribunal, ch(0, -5.8, JUGE, dict(eyes='wide', brows='worried', mouth='teeth', sweat=True), y=1.6, s=0.5),
                                   lambda: [P('ell', (0.95 + k * 0.2, 6.4 - k * 0.45, -5.2), (0.1, 0.16, 0.1), (150, 205, 255))
                                            for k in range(3)]),
                              cam_gp(0, -5.8, s=0.5, y=1.6, dist=7.5, up=0.8), sky=lambda: lib.indoor())),
    # 24-27 — la cerise penche, fumée, Brutus grimpe
    dict(mot=(24, 0), bg=shot(town(cherry_tilt=0.28), m3.Camera((0.5, 6, 12), (0, 17, -56), 44), aperture=0.2), zoom=0.1,
         sfx=[((24, 5), 'whoosh', -8)]),
    dict(mot=(25, 0), bg=shot(plus(town(cherry_tilt=0.28), *[ch(-3 + k * 1.5, 8 - abs(k - 2) * 0.8, GENS[k],
                                                                 dict(eyes='wide', brows='up', mouth='o'), yaw=math.pi, lean=-0.25)
                                                             for k in range(5)]),
                              m3.Camera((0, 0.8, -2), (0, 3.2, 8), 44), aperture=0.25)),
    dict(mot=(26, 0), bg=shot(town(cherry_tilt=0.28, smoke=True), m3.Camera((10, 12, -20), (0, 22, -56), 42), aperture=0.15),
         sfx=[((26, 2), 'poof', -10)]),
    dict(mot=(27, 0), bg=shot(plus(town(cherry_tilt=0.28, smoke=True), ch(5, -46, BRUTUS, dict(brows='angry', mouth='teeth'),
                                                                          y=6.0, s=0.5, yaw=math.pi + 0.3, lean=0.35, arms=('up', 'up'))),
                              m3.Camera((11, 8.5, -37), (4.5, 8.0, -47), 40), aperture=0.3)),
    dict(mot=(27, 5), bg=shot(plus(town(cherry_tilt=0.28, smoke=True), ch(0, -44.0, BRUTUS, dict(brows='angry', mouth='teeth'),
                                                                          y=12.4, s=0.5, yaw=math.pi, arms=('forward', 'down'))),
                              m3.Camera((5, 15.5, -36), (0, 15, -48), 40), aperture=0.35), shake=(27, 6),
         sfx=[((27, 6), 'impact', -4)]),
    # 28-33 — dans la cerise
    dict(mot=(28, 0), bg=shot(plus(cherry_room, ch(0, 0, MAIRE_FETE, dict(eyes='wide', brows='up', mouth='o', blush=True))),
                              cam_gp(0, 0, dist=9), sky=lambda: lib.indoor()), label='DANS LA CERISE'),
    dict(mot=(28, 5), bg=shot(plus(cherry_room, ch(0, -2.5, MAIRE_FETE, dict(eyes='happy', mouth='grin')),
                                   lambda: w3.desk(0, 0, 1.5, 3, 2.0, 1.4, (230, 220, 210)) + w3.small_cake(0, 2.15, 1.5, 0.9, candles=30)),
                              m3.Camera((0, 5.5, 11), (0, 2.8, 0), 40), sky=lambda: lib.indoor(), aperture=0.35)),
    dict(mot=(29, 0), bg=shot(plus(cherry_room, lambda: w3.small_cake(0, 0, 0, 1.6, candles=45)),
                              m3.Camera((0, 5.2, 6.5), (0, 3.6, 0), 40), sky=lambda: lib.indoor(), aperture=0.6),
         pops=[((29, 1), *cpt('70', 300))], sfx=[((29, 1), 'ding', -12)]),
    dict(mot=(30, 0), bg=shot(plus(cherry_room, ch(0, 0, MAIRE_FETE, dict(eyes='side', mouth='grin', blush=True))),
                              cam_gp(0, 0, side=0.3), sky=lambda: lib.indoor()), pops=[((30, 3), *cpt('7 JOURS'))]),
    dict(mot=(31, 0), bg=shot(plus(cherry_room, ch(0, -1.3, BRUTUS, dict(eyes='closed', mouth='bigo'), s=0.48),
                                   lambda: w3.desk(0, 0, 0.5, 2.0, 0.9, 1.1, (230, 220, 210)) + w3.small_cake(0, 1.05, 0.5, 0.32, candles=20)),
                              m3.Camera((1.0, 2.6, 6.5), (0, 2.0, -0.6), 40), sky=lambda: lib.indoor(), aperture=0.3)),
    dict(mot=(31, 4), bg=shot(plus(cherry_room, lambda: w3.small_cake(0, 0, 0, 1.6, candles=45, lit=False),
                                   lambda: [P('ell', (0.5 + k * 0.6, 4.6 + k * 0.5, 0.5), (0.3 + k * 0.15,) * 3, (220, 220, 225),
                                              shadow=False) for k in range(4)]),
                              m3.Camera((0, 5.2, 6.5), (0, 3.6, 0), 40), sky=lambda: lib.indoor(), aperture=0.6),
         sfx=[((31, 4), 'poof', -12), ((31, 6), 'poof', -12)]),
    dict(mot=(32, 0), bg=shot(plus(cherry_room, ch(0, 0, BRUTUS, dict(eyes='closed', brows='worried', mouth='o', sweat=True), s=0.48)),
                              cam_gp(0, 0, s=0.48), sky=lambda: lib.indoor()), pops=[((32, 4), *cpt('40 MIN'))]),
    dict(mot=(33, 0), bg=shot(plus(lambda: w3.cake_town(houses=False) + w3.hills(), lambda: fridge_open(0, 6, 0.8),
                                   ch(0, 6, MAIRE_FETE, dict(eyes='closed', brows='worried', mouth='teeth', blush=True),
                                      arms=('hip', 'hip'))), cam_body(0, 6, dist=20, up=0.5)),
         label='1 AN', sfx=[((33, 5), 'cellule', -8)]),
    # 34-35 — le vœu de Noé
    dict(mot=(34, 0), bg=shot(plus(town(), ch(0, 8, NOE, dict(eyes='closed', mouth='smile'))), cam_gp(0, 8, side=-0.25)),
         label='LE LENDEMAIN'),
    dict(mot=(34, 8), bg=shot(plus(town(), ch(0, 8, NOE, dict(eyes='closed', brows='angry', mouth='bigo'), arms=('up', 'up'))),
                              cam_gp(0, 8, dist=11, up=1.0)), zoom=0.12, shake=(34, 8)),
    dict(mot=(35, 0), bg=shot(town(smoke=True), m3.Camera((95, 55, 110), (0, -6, -10), 38), aperture=0.08)),
    # 36 — écho
    dict(mot=(36, 0), bg=shot(town(night=True), m3.Camera((115, 70, 140), (0, -8, -8), 38), night=True, aperture=0.08),
         pops=[((36, 4), 'dessin', panneau_feu, 540, 560)]),
    dict(mot=(36, 7), bg=shot(plus(lambda: w3.cake_town(houses=False, night=True) + w3.hills(), lambda: fridge_open(0, 6, 0.8),
                                   ch(0, 6, MAIRE_FETE, dict(eyes='side', brows='worried', mouth='frown', blush=True))),
                              cam_gp(0, 6, dist=9), night=True), sfx=[((36, 7), 'swell', -10)]),
]

# ------------------------------------------------------------------ mouvements des personnages, plan par plan
MOUVEMENTS = {7: ['slip'], 11: ['shiver'], 12: ['talk'], 13: ['wave'], 15: ['talk'], 16: ['talk', 'idle'],
              17: ['shout'], 20: ['wave'], 21: ['talk'], 26: ['talk'], 27: ['sniff'], 29: ['talk'],
              34: ['talk', 'shiver'], 37: ['talk'], 38: ['talk', 'idle'], 39: ['shiver'], 41: ['look_up'] * 5,
              43: ['climb'], 44: ['kick'], 45: ['shrug'], 46: ['talk'], 48: ['talk'], 49: ['blow'], 51: ['blow'],
              52: ['shiver'], 54: ['shout'], 57: ['shiver']}
for _i, _m in MOUVEMENTS.items():
    for _a, _mv in zip(PLANS[_i]['bg'].ashot.actors, _m):
        _a.motion = _mv
