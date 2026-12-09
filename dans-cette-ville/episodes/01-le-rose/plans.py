"""Épisode 1 — « Le rose est interdit » : plan par plan. `mot` = index du mot (timings.json) qui déclenche la coupe."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from lib import *
from PIL import ImageDraw

DUREE = 30.0
ROSE = (255, 120, 185)
BLANC = (245, 245, 250)
LEO = dict(hair=(70, 45, 25), pants=(60, 80, 140))
MAIRE = dict(shirt=(45, 50, 70), pants=(45, 50, 70), hair=(110, 110, 115), hairstyle='bald', extras=('sash', 'moustache'))
FLIC = dict(shirt=(40, 60, 140), pants=(30, 40, 90), hat='police', extras=('badge',))
MAMIE = dict(shirt=(150, 110, 190), pants=(120, 90, 160), hair=(225, 225, 230), hairstyle='bun', extras=('glasses',))


def fin(img, mood):
    return light(img, mood)


def tshirt_rose(d, cx, cy, r):
    tshirt(d, cx, cy, r * 1.0, ROSE)


def pink_socks(img, cx, feet, u):
    d = ImageDraw.Draw(img)
    for s in (-1, 1):
        x = cx + s * u * 0.02 - (u * 0.52 if s < 0 else 0)
        box(d, x - u * 0.02, feet - u * 0.42, u * 0.56, u * 0.3, u * 0.35, ROSE, radius=int(u * 0.06))


# ---------------------------------------------------------------- plans
def p_ville():
    img = blur(town(GOLD, 0.6), 3)
    no_sign(img, RW * 0.5, RH * 0.36, 300, tshirt_rose)
    return fin(img, GOLD)


def p_mamie():
    img = blur(town(GOLD, 0.62), 8)
    u = 300; cx, feet = RW * 0.5, RH * 0.8
    person(img, cx, feet, u, expr=dict(eyes='happy', mouth='smile', blush=True), **MAMIE)
    pink_socks(img, cx, feet, u)
    return fin(img, GOLD)


def p_menottes():
    img = blur(town(GOLD, 0.62), 8)
    person(img, RW * 0.3, RH * 0.81, 280, expr=dict(brows='angry', mouth='flat'), arms=('down', 'up'), **FLIC)
    person(img, RW * 0.72, RH * 0.82, 280, expr=dict(eyes='wide', brows='worried', mouth='o', sweat=True),
           arms='back', **MAMIE)
    pink_socks(img, RW * 0.72, RH * 0.82, 280)
    return fin(img, GOLD)


def p_mamie_cellule():
    img = blur(cell_bg(), 6)
    person(img, RW * 0.5, RH * 0.81, 300, expr=dict(eyes='open', brows='worried', mouth='frown'), **MAMIE)
    pink_socks(img, RW * 0.5, RH * 0.81, 300)
    bars(img, -40, RW + 40, RH * 0.08, RH * 0.99, n=6)
    return fin(img, INDOOR)


def p_leo_gp(shirt=BLANC, expr=None, mood=GOLD, inside=False):
    def f():
        img = blur(indoor() if inside else town(mood, 0.62), 10)
        person(img, RW * 0.5, RH * 0.34 + 2.79 * 540, 540, shirt=shirt,
               expr=expr or dict(mouth='grin', brows='up'), **LEO)
        return fin(img, INDOOR if inside else mood)
    return f


def p_maman():
    img = blur(indoor(wall=(190, 220, 230), floor=(200, 200, 205)), 8)
    d = ImageDraw.Draw(img)
    washer(d, RW * 0.78, RH * 0.6, 330, lambda d, x, y, r: None)
    person(img, RW * 0.38, RH * 0.81, 290, shirt=(240, 160, 60), pants=(80, 90, 120), hair=(150, 80, 40),
           hairstyle='long', expr=dict(eyes='happy', mouth='smile'), arms=('down', 'up'))
    return fin(img, INDOOR)


def p_machine():
    img = blur(indoor(wall=(190, 220, 230), floor=(200, 200, 205)), 10)
    d = ImageDraw.Draw(img)

    def drum(d, x, y, r):
        tshirt(d, x - r * 0.15, y + r * 0.05, r * 1.0, BLANC)
        sock(d, x + r * 0.42, y - r * 0.35, r * 0.7, (220, 30, 40))
        sock(d, x - r * 0.5, y + r * 0.45, r * 0.6, (220, 30, 40))
    washer(d, RW * 0.5, RH * 0.42, 860, drum)
    return fin(img, INDOOR)


def p_leo_rose():
    img = blur(indoor(wall=(200, 225, 200)), 10)
    person(img, RW * 0.5, RH * 0.34 + 2.79 * 520, 520, shirt=ROSE,
           expr=dict(eyes='wide', brows='worried', mouth='bigo', sweat=True), **LEO)
    return fin(img, INDOOR)


def p_dehors():
    img = blur(town(GOLD, 0.6), 7)
    person(img, RW * 0.5, RH * 0.81, 300, shirt=ROSE, expr=dict(eyes='side', brows='worried', mouth='flat', sweat=True), **LEO)
    return fin(img, GOLD)


def p_policiers():
    img = blur(town(GOLD, 0.58), 7)
    d = ImageDraw.Draw(img)
    police_car(d, RW * 0.05, RH * 0.66, 300)
    for x, f in ((0.22, 0.83), (0.52, 0.78), (0.8, 0.84)):
        person(img, RW * x, RH * f, 230, expr=dict(brows='angry', mouth='teeth'), arms=('up', 'down'), legs='run', **FLIC)
    return fin(img, GOLD)


def tribunal_bg():
    img = indoor(wall=(150, 95, 60), floor=(120, 75, 45), horizon=0.6)
    d = ImageDraw.Draw(img)
    for k in range(6):
        x = 60 + k * 200
        d.rectangle([x, RH * 0.1, x + 120, RH * 0.58], fill=(135, 82, 52))
    star(d, RW * 0.5, RH * 0.13, 70, (240, 200, 90))
    return img


def p_tribunal():
    img = blur(tribunal_bg(), 6)
    d = ImageDraw.Draw(img)
    person(img, RW * 0.5, RH * 0.5, 190, shirt=(25, 25, 30), pants=(25, 25, 30), hair=(200, 200, 200), hat='judge',
           extras=('robe',), expr=dict(brows='angry', mouth='flat'))
    box(d, RW * 0.18, RH * 0.4, RW * 0.64, RH * 0.14, 60, (110, 65, 35), radius=10)
    person(img, RW * 0.2, RH * 0.82, 230, expr=dict(brows='up', mouth='smile'), **MAIRE)
    person(img, RW * 0.78, RH * 0.83, 210, shirt=ROSE, expr=dict(brows='worried', mouth='frown'), extras=('cuffs',),
           arms='back', **{k: v for k, v in LEO.items()})
    return fin(img, INDOOR)


def p_juge():
    img = blur(tribunal_bg(), 10)
    person(img, RW * 0.5, RH * 0.34 + 2.79 * 540, 540, shirt=(25, 25, 30), pants=(25, 25, 30), hair=(200, 200, 200),
           hat='judge', extras=('robe',), expr=dict(brows='angry', mouth='teeth'))
    return fin(img, INDOOR)


def p_vent():
    img = blur(tribunal_bg(), 6)
    d = ImageDraw.Draw(img, 'RGBA')
    person(img, RW * 0.5, RH * 0.81, 310, expr=dict(eyes='wide', brows='up', mouth='o'), **MAIRE)
    for k in range(9):
        y = RH * (0.15 + k * 0.08); x = (k * 173) % 400
        d.arc([x - 200, y - 40, x + 700, y + 60], 190, 350, fill=(255, 255, 255, 200), width=12)
    for k in range(5):  # feuilles de papier qui volent
        x, y = RW * (0.15 + k * 0.17), RH * (0.2 + (k % 3) * 0.12)
        d.polygon([(x, y), (x + 90, y - 20), (x + 105, y + 90), (x + 15, y + 110)], fill=(250, 250, 245), outline=(80, 80, 80))
    return fin(img, INDOOR)


def p_maire_gp():
    img = blur(tribunal_bg(), 10)
    person(img, RW * 0.5, RH * 0.34 + 2.79 * 540, 540,
           expr=dict(eyes='wide', brows='worried', mouth='bigo', blush=True, sweat=True), **MAIRE)
    return fin(img, INDOOR)


def p_slip():
    img = blur(tribunal_bg(), 8)
    person(img, RW * 0.5, RH * 0.82, 330, expr=dict(eyes='closed', brows='worried', mouth='frown', blush=True),
           pants_down=True, underwear=ROSE, **MAIRE)
    return fin(img, INDOOR)


def p_leo_sourire():
    img = blur(tribunal_bg(), 10)
    person(img, RW * 0.5, RH * 0.34 + 2.79 * 540, 540, shirt=ROSE, extras=('cuffs',),
           expr=dict(eyes='side', brows='up', mouth='grin'), **LEO)
    return fin(img, INDOOR)


def p_arrestation_maire():
    img = blur(town(NIGHT, 0.6), 8)
    d = ImageDraw.Draw(img)
    police_car(d, RW * 0.45, RH * 0.7, 260, night=True)
    person(img, RW * 0.28, RH * 0.81, 270, expr=dict(brows='angry', mouth='flat'), **FLIC)
    person(img, RW * 0.7, RH * 0.83, 280, expr=dict(eyes='wide', brows='worried', mouth='o', sweat=True),
           arms='back', pants_down=True, underwear=ROSE, **MAIRE)
    return fin(img, NIGHT)


def p_maire_cellule():
    img = blur(cell_bg(True), 6)
    person(img, RW * 0.5, RH * 0.81, 300, expr=dict(eyes='closed', brows='worried', mouth='frown'),
           pants_down=True, underwear=ROSE, **MAIRE)
    bars(img, -40, RW + 40, RH * 0.08, RH * 0.99, n=6, col=(90, 95, 120))
    return fin(img, NIGHT)


def p_ville_nuit():
    img = blur(town(NIGHT, 0.6), 3)
    no_sign(img, RW * 0.5, RH * 0.36, 300, tshirt_rose)
    return fin(img, NIGHT)


def p_maire_fin():
    img = blur(cell_bg(True), 10)
    person(img, RW * 0.5, RH * 0.34 + 2.79 * 540, 540, expr=dict(eyes='side', brows='worried', mouth='frown', blush=True), **MAIRE)
    bars(img, -60, RW + 60, 0, RH, n=4, col=(90, 95, 120))
    return fin(img, NIGHT)


def compte12(dt):
    return f'{min(12, 1 + int(dt * 9))} S'


PLANS = [
    dict(mot=0, bg=p_ville, label='GRISVILLE', focus=(0.5, 0.4), sfx=[(5, 'ding', -12)]),
    dict(mot=8, bg=p_mamie, label='MARDI', focus=(0.5, 0.55)),
    dict(mot=15, bg=p_menottes, sfx=[(15, 'impact', -8)], focus=(0.55, 0.5)),
    dict(mot=17, bg=p_mamie_cellule, sfx=[(17, 'cellule', -8)], pops=[(19, 'compteur', '92 ANS', 540, 560)]),
    dict(mot=21, bg=p_leo_gp(), label='LÉO · 10 ANS', focus=(0.5, 0.42)),
    dict(mot=26, bg=p_maman, label='HIER'),
    dict(mot=32, bg=p_machine, focus=(0.5, 0.42), zoom=0.1),
    dict(mot=37, bg=p_leo_rose, label='CE MATIN', focus=(0.5, 0.42), pops=[(42, 'bulle', 'NOOON !', 700, 430)]),
    dict(mot=44, bg=p_dehors, pops=[(44, 'compteur', compte12, 540, 520)]),
    dict(mot=47, bg=p_policiers, shake=50, sfx=[(50, 'impact', -5)], pops=[(50, 'bulle', 'STOP !', 380, 420)]),
    dict(mot=51, bg=p_tribunal, label='TRIBUNAL', focus=(0.5, 0.45)),
    dict(mot=55, bg=p_juge, focus=(0.5, 0.42), pops=[(56, 'bulle', '10 ANS !', 720, 380)]),
    dict(mot=60, bg=p_vent, sfx=[(60, 'whoosh', -6)], focus=(0.5, 0.5)),
    dict(mot=65, bg=p_maire_gp, focus=(0.5, 0.42), sfx=[(69, 'poof', -8)]),
    dict(mot=70, bg=p_slip, focus=(0.5, 0.62), zoom=0.12, sfx=[(72, 'ding', -10)]),
    dict(mot=74, bg=p_leo_sourire, focus=(0.5, 0.42)),
    dict(mot=77, bg=p_arrestation_maire, label='CE SOIR-LÀ', label_yellow=False, sfx=[(77, 'impact', -8)]),
    dict(mot=82, bg=p_maire_cellule, sfx=[(82, 'cellule', -8)]),
    dict(mot=85, bg=p_ville_nuit, focus=(0.5, 0.4)),
    dict(mot=93, bg=p_maire_fin, focus=(0.5, 0.42), sfx=[(93, 'swell', -10)]),
]
