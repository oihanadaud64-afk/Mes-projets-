"""Épisode 2 — « Bâiller est interdit » (version longue ≈ 90 s).
`mot` = (phrase, mot) : la coupe tombe sur ce mot (cf. phrases.txt, une ligne = une phrase, comptée depuis 0)."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from lib import *
from PIL import ImageDraw

DUREE = 89.5
INES = dict(shirt=(250, 195, 50), pants=(40, 150, 150), hair=(60, 35, 20), hairstyle='long')
PAPI = dict(shirt=(180, 140, 100), pants=(90, 80, 70), hair=(235, 235, 240), hairstyle='bald', extras=('glasses', 'moustache'))
BRUTUS = dict(shirt=(50, 90, 60), pants=(35, 55, 40), hair=(30, 25, 25), hat='guard', extras=('shades', 'badge'))
MAIRE = dict(shirt=(45, 50, 70), pants=(45, 50, 70), hair=(110, 110, 115), hairstyle='bald', extras=('sash', 'moustache'))
BOULANGER = dict(shirt=(250, 250, 250), pants=(90, 90, 100), hair=(90, 55, 30), hat='chef', extras=('apron',))
MAITRESSE = dict(shirt=(220, 60, 70), pants=(60, 60, 90), hair=(240, 200, 90), hairstyle='long', extras=('glasses',))
MONSIEUR = dict(shirt=(120, 190, 230), pants=(60, 60, 80), hair=(40, 30, 25))
YAWN = dict(eyes='closed', brows='worried', mouth='yawn')
GP_U, GP_Y = 540, 0.34


def gp(bg, who, expr, mood=INDOOR, blur_r=10, u=GP_U, **kw):
    """Gros plan visage : tête au tiers haut, sous-titres sur le torse."""
    def f():
        img = blur(bg(), blur_r)
        person(img, RW * 0.5, RH * GP_Y + 2.79 * u, u, expr=expr, **{**who, **kw})
        return light(img, mood)
    return f


def medium(bg, who, expr, mood=GOLD, x=0.5, feet=0.8, u=300, blur_r=8, after=None, **kw):
    def f():
        img = blur(bg(), blur_r)
        person(img, RW * x, RH * feet, u, expr=expr, **{**who, **kw})
        if after:
            after(img)
        return light(img, mood)
    return f


# ---------------------------------------------------------------- décors
def ville():
    return town(GOLD, 0.62)


def ville_nuit():
    return town(NIGHT, 0.62)


def chambre_nuit():
    img = indoor(wall=(60, 70, 120), floor=(70, 60, 90))
    d = ImageDraw.Draw(img)
    d.rectangle([RW * 0.6, RH * 0.15, RW * 0.9, RH * 0.35], fill=(25, 35, 90))
    d.ellipse([RW * 0.72, RH * 0.19, RW * 0.8, RH * 0.24], fill=(255, 248, 215))
    return img


def boulangerie():
    img = indoor(wall=(240, 205, 150), floor=(160, 110, 70))
    d = ImageDraw.Draw(img)
    for k in range(4):  # étagères de pain
        y = RH * (0.15 + k * 0.1)
        d.rectangle([0, y, RW, y + 18], fill=(140, 90, 50))
        for j in range(7):
            x = 40 + j * 170
            d.ellipse([x, y - 60, x + 140, y + 5], fill=(215, 150, 70), outline=(160, 100, 40), width=4)
    return img


def classe():
    img = indoor(wall=(200, 225, 200), floor=(170, 130, 90))
    blackboard(ImageDraw.Draw(img), RW * 0.08, RH * 0.12, RW * 0.84, RH * 0.3, ['Dictée :', 'Le chat dort.', 'Le chat ronfle.'])
    return img


def place():
    img = town(GOLD, 0.6)
    stage(img, RW * 0.1, RH * 0.6, RW * 0.8)
    return img


def tribune():  # le maire sur l'estrade, vu en plan moyen
    img = town(GOLD, 0.66)
    stage(img, -RW * 0.1, RH * 0.66, RW * 1.2)
    return img


def cellule():
    return cell_bg()


def cellule_nuit():
    return cell_bg(True)


# ---------------------------------------------------------------- dessins d'habillage (sur l'image finale)
def citron_pop(img, x, y, sc):
    lemon(ImageDraw.Draw(img), x, y, 120 * sc)


def menottes(img, x, y, sc):
    d = ImageDraw.Draw(img)
    r = 70 * sc; w = max(6, int(18 * sc))
    for k in (-1, 1):
        d.ellipse([x + k * r * 1.1 - r, y - r, x + k * r * 1.1 + r, y + r], outline=(40, 40, 50), width=w + 8)
        d.ellipse([x + k * r * 1.1 - r, y - r, x + k * r * 1.1 + r, y + r], outline=(200, 205, 215), width=w)


def bulle_pensee_citron(img, x, y, sc):
    d = ImageDraw.Draw(img)
    for k, (dx, dy, r) in enumerate(((-150, 170, 18), (-110, 120, 28))):
        d.ellipse([x + dx - r * sc, y + dy - r * sc, x + dx + r * sc, y + dy + r * sc], fill=(255, 255, 255), outline=(0, 0, 0), width=5)
    d.ellipse([x - 150 * sc, y - 110 * sc, x + 150 * sc, y + 100 * sc], fill=(255, 255, 255), outline=(0, 0, 0), width=7)
    lemon(d, x, y, 80 * sc)


def ondes(img, x, y, sc):
    d = ImageDraw.Draw(img)
    for k in range(3):
        r = (90 + k * 70) * sc
        for s in (-1, 1):
            d.arc([x - r, y - r, x + r, y + r], 135 if s < 0 else -45, 225 if s < 0 else 45, fill=(255, 255, 255), width=14)
            d.arc([x - r, y - r, x + r, y + r], 135 if s < 0 else -45, 225 if s < 0 else 45, fill=(0, 0, 0), width=5)


# ---------------------------------------------------------------- plans spéciaux
def p_panneau(mood):
    def f():
        img = blur(town(mood, 0.6), 3)

        def bouche(d, cx, cy, r):
            face(d, cx - r * 0.55, cy - r * 0.5, r * 1.1, r * 1.0, YAWN)
        d = ImageDraw.Draw(img)
        no_sign(img, RW * 0.5, RH * 0.36, 300, lambda d, cx, cy, r: (d.rounded_rectangle([cx - r * 0.5, cy - r * 0.48, cx + r * 0.5, cy + r * 0.48], int(r * 0.12), fill=SKIN), bouche(d, cx, cy, r)))
        return light(img, mood)
    return f


def p_niche():
    img = blur(ville(), 8)
    niche(ImageDraw.Draw(img), RW * 0.25, RH * 0.8, RW * 0.5)
    return light(img, GOLD)


def p_chien():
    img = blur(ville(), 9)
    dog(img, RW * 0.6, RH * 0.75, 260, expr=YAWN)
    return light(img, GOLD)


def p_lit_ines(expr, mood=NIGHT):
    def f():
        img = blur(chambre_nuit(), 6)

        def tete(d, x, y, s):
            box(d, x - s * 0.55, y - s * 0.6, s * 1.1, s * 1.0, s * 0.3, SKIN, radius=int(s * 0.2))
            box(d, x - s * 0.6, y - s * 0.7, s * 1.2, s * 0.3, s * 0.3, INES['hair'], radius=int(s * 0.1))
            face(d, x - s * 0.55, y - s * 0.6, s * 1.1, s * 1.0, expr)
        bed(img, RW * 0.05, RH * 0.75, RW * 0.9, col=(250, 170, 60), sleeper=tete)
        return light(img, mood, 0.65)
    return f


def p_bebe():
    img = blur(chambre_nuit(), 6)
    d = ImageDraw.Draw(img)
    box(d, RW * 0.15, RH * 0.45, RW * 0.7, RH * 0.3, 80, (240, 240, 250), radius=14)
    for k in range(9):
        x = RW * 0.18 + k * RW * 0.08
        d.rectangle([x, RH * 0.3, x + 14, RH * 0.45], fill=(240, 240, 250))
    d.rectangle([RW * 0.15, RH * 0.29, RW * 0.85, RH * 0.31], fill=(240, 240, 250))
    baby(d, RW * 0.5, RH * 0.4, 170)
    return light(img, NIGHT, 0.6)


def p_anniv():
    img = blur(indoor(wall=(250, 220, 190)), 8)
    person(img, RW * 0.38, RH * 0.8, 290, expr=YAWN, hat='party', **{k: v for k, v in PAPI.items() if k != 'hat'})
    d = ImageDraw.Draw(img)
    box(d, RW * 0.52, RH * 0.62, RW * 0.45, RH * 0.2, 60, (230, 230, 240), radius=10)
    cake(d, RW * 0.75, RH * 0.62, 130)
    return light(img, INDOOR)


def p_papi_prison():
    img = blur(cellule(), 6)
    person(img, RW * 0.5, RH * 0.8, 300, expr=dict(eyes='open', brows='worried', mouth='frown'), hat='party', **PAPI)
    bars(img, -40, RW + 40, RH * 0.08, RH * 0.99, n=6)
    return light(img, INDOOR)


def p_derriere_barreaux(who, mood=INDOOR, night=False, expr=None, **kw):
    def f():
        img = blur(cell_bg(night), 6)
        person(img, RW * 0.5, RH * 0.8, 300, expr=expr or dict(eyes='open', brows='worried', mouth='frown'), **{**who, **kw})
        bars(img, -40, RW + 40, RH * 0.08, RH * 0.99, n=6, col=(90, 95, 120) if night else (110, 115, 130))
        return light(img, mood)
    return f


def p_place_large(turn=False):
    def f():
        img = place()
        person(img, RW * 0.5, RH * 0.6, 120, expr=dict(eyes='open', mouth='smile'), **MAIRE)
        podium(ImageDraw.Draw(img), RW * 0.5, RH * 0.6, 180)
        img = blur(img, 3)
        crowd(img, RH * 0.72, rows=3, seed=4, heads_turn=turn)
        return light(img, GOLD)
    return f


def p_maire_pupitre(expr, u=330):
    def f():
        img = blur(tribune(), 8)
        person(img, RW * 0.5, RH * 0.72, u, expr=expr, **MAIRE)
        podium(ImageDraw.Draw(img), RW * 0.5, RH * 0.86, 520)
        return light(img, GOLD)
    return f


def p_maire_gp_micro(expr):
    def f():
        img = blur(tribune(), 10)
        person(img, RW * 0.5, RH * GP_Y + 2.79 * GP_U, GP_U, expr=expr, **MAIRE)
        d = ImageDraw.Draw(img)
        d.line([RW * 0.5, RH, RW * 0.5, RH * 0.55], fill=(40, 40, 45), width=30)
        d.rounded_rectangle([RW * 0.45, RH * 0.47, RW * 0.55, RH * 0.57], 40, fill=(30, 30, 35))
        for k in range(4):
            d.line([RW * 0.455, RH * (0.49 + k * 0.02), RW * 0.545, RH * (0.49 + k * 0.02)], fill=(70, 70, 75), width=4)
        return light(img, GOLD)
    return f


def p_foule_ines(expr):
    def f():
        img = blur(place(), 8)
        crowd(img, RH * 0.62, rows=1, seed=9)
        person(img, RW * 0.5, RH * GP_Y + 2.79 * GP_U, GP_U, expr=expr, **INES)
        return light(img, GOLD)
    return f


def p_monsieur():
    img = blur(place(), 8)
    crowd(img, RH * 0.62, rows=1, seed=2)
    person(img, RW * 0.5, RH * 0.82, 320, expr=YAWN, **MONSIEUR)
    return light(img, GOLD)


def p_plaquage():
    img = blur(place(), 8)
    person(img, RW * 0.68, RH * 0.85, 280, expr=dict(eyes='wide', brows='worried', mouth='bigo', sweat=True), **MONSIEUR)
    person(img, RW * 0.3, RH * 0.8, 330, expr=dict(brows='angry', mouth='teeth'), arms='up', legs='run', **BRUTUS)
    return light(img, GOLD)


def p_joues():
    img = blur(place(), 8)
    crowd(img, RH * 0.6, rows=1, seed=5)
    for x, who in ((0.28, dict(shirt=(200, 150, 230), pants=(60, 60, 80), hair=(150, 80, 40), hairstyle='long')),
                   (0.72, dict(shirt=(140, 205, 140), pants=(60, 60, 80), hair=(30, 25, 25)))):
        person(img, RW * x, RH * 0.82, 270, expr=dict(eyes='closed', brows='worried', mouth='flat', blush=True), arms='up', **who)
    return light(img, GOLD)


def p_haut_parleurs():
    img = blur(town(GOLD, 0.7), 6)
    d = ImageDraw.Draw(img)
    for sx in (RW * 0.1, RW * 0.55):
        box(d, sx, RH * 0.18, 380, 640, 120, (40, 40, 45), radius=20)
        for k in range(2):
            d.ellipse([sx + 70, RH * 0.18 + 50 + k * 310, sx + 310, RH * 0.18 + 290 + k * 310], fill=(80, 80, 90), outline=(15, 15, 15), width=14)
            d.ellipse([sx + 160, RH * 0.18 + 140 + k * 310, sx + 220, RH * 0.18 + 200 + k * 310], fill=(25, 25, 30))
    return light(img, GOLD)


def p_arrestation():
    img = blur(tribune(), 8)
    person(img, RW * 0.3, RH * 0.82, 320, expr=dict(brows='angry', mouth='grin'), **BRUTUS)
    person(img, RW * 0.72, RH * 0.84, 300, expr=dict(eyes='wide', brows='worried', mouth='o', sweat=True), arms='back', **MAIRE)
    return light(img, GOLD)


def p_sortie_papi():
    img = blur(ville(), 8)
    d = ImageDraw.Draw(img)
    box(d, RW * 0.02, RH * 0.2, RW * 0.4, RH * 0.6, 80, (150, 150, 165), radius=8)
    d.rectangle([RW * 0.1, RH * 0.5, RW * 0.32, RH * 0.8], fill=(70, 70, 80))
    outlined_text(d, (RW * 0.22, RH * 0.27), 'PRISON', font(70), sw=6, shadow_off=0)
    person(img, RW * 0.5, RH * 0.82, 290, expr=dict(eyes='happy', mouth='grin'), arms='up', **PAPI)
    person(img, RW * 0.8, RH * 0.85, 240, expr=dict(eyes='happy', mouth='grin'), arms='up', **INES)
    return light(img, GOLD)


def p_lit_citron(close=False):
    def f():
        img = blur(cellule(), 6)
        d = ImageDraw.Draw(img)
        if close:
            box(d, -40, RH * 0.42, RW + 80, RH * 0.3, 0, (250, 250, 250), radius=30)
            box(d, -40, RH * 0.64, RW + 80, RH * 0.2, 0, (120, 140, 180), radius=30)
            lemon(d, RW * 0.5, RH * 0.5, 230)
        else:
            bed(img, RW * 0.05, RH * 0.78, RW * 0.9, col=(120, 140, 180))
            lemon(d, RW * 0.35, RH * 0.6, 70)
            bars(img, -40, RW + 40, RH * 0.08, RH * 0.99, n=6)
        return light(img, INDOOR)
    return f


def p_fin():
    img = blur(cellule_nuit(), 10)
    person(img, RW * 0.5, RH * GP_Y + 2.79 * GP_U, GP_U, expr=dict(eyes='side', brows='worried', mouth='frown', blush=True), **MAIRE)
    lemon(ImageDraw.Draw(img), RW * 0.78, RH * 0.62, 110)
    bars(img, -60, RW + 60, 0, RH, n=4, col=(90, 95, 120))
    return light(img, NIGHT)


def cpt(txt, size=200, y=520):
    return ('compteur', txt, 540, y, size)


def heures(dt):
    return f'{min(3, 1 + int(dt * 4))} H'


def arrest(dt):
    return str(min(42, int(dt * 40) + 1))


PLANS = [
    dict(mot=(0, 0), bg=p_panneau(GOLD), label='DORMONT', focus=(0.5, 0.4), sfx=[((0, 3), 'ding', -12)]),
    dict(mot=(1, 0), bg=gp(ville, MONSIEUR, YAWN, GOLD), pops=[((1, 3), *cpt('1 AN'))], sfx=[((1, 3), 'cellule', -10)]),
    dict(mot=(2, 0), bg=p_maire_pupitre(dict(mouth='smile', brows='up')), label='IL Y A 10 ANS', label_yellow=False),
    dict(mot=(3, 0), bg=gp(tribune, MAIRE, dict(brows='angry', mouth='frown'), GOLD), focus=(0.5, 0.42)),
    dict(mot=(4, 0), bg=medium(boulangerie, BOULANGER, YAWN, INDOOR), label='4 H 00'),
    dict(mot=(5, 0), bg=p_derriere_barreaux(BOULANGER), sfx=[((5, 0), 'cellule', -8)]),
    dict(mot=(6, 0), bg=medium(classe, MAITRESSE, YAWN, INDOOR, feet=0.84)),
    dict(mot=(7, 0), bg=p_derriere_barreaux(MAITRESSE), sfx=[((7, 0), 'cellule', -8)]),
    dict(mot=(8, 0), bg=p_chien, focus=(0.4, 0.45)),
    dict(mot=(9, 0), bg=p_niche, pops=[((9, 1), *cpt('1 AN'))], sfx=[((9, 0), 'cellule', -8)]),
    dict(mot=(10, 0), bg=gp(ville, INES, dict(mouth='grin', brows='up'), GOLD), label='INÈS · 9 ANS', focus=(0.5, 0.42)),
    dict(mot=(11, 0), bg=p_lit_ines(dict(eyes='wide', brows='worried', mouth='flat')), pops=[((11, 2), *cpt('4 H'))]),
    dict(mot=(12, 0), bg=p_bebe, pops=[((12, 3), 'bulle', 'OUIIIN !', 600, 380)]),
    dict(mot=(13, 0), bg=gp(lambda: indoor(wall=(250, 220, 190)), PAPI, dict(eyes='happy', mouth='smile')), label='PAPI', focus=(0.5, 0.42)),
    dict(mot=(14, 0), bg=medium(lambda: indoor(wall=(250, 220, 190)), PAPI, dict(brows='up', mouth='o'), INDOOR, arms=('down', 'up')),
         pops=[((14, 7), 'dessin', citron_pop, 760, 520)], sfx=[((14, 7), 'ding', -12)]),
    dict(mot=(15, 0), bg=gp(lambda: indoor(wall=(250, 220, 190)), INES, dict(eyes='closed', brows='angry', mouth='flat', blush=True))),
    dict(mot=(16, 0), bg=p_anniv, label='SES 80 ANS'),
    dict(mot=(17, 0), bg=p_papi_prison, pops=[((17, 0), *cpt('3 ANS'))], sfx=[((17, 0), 'cellule', -8)]),
    dict(mot=(18, 0), bg=p_maire_pupitre(dict(mouth='grin', brows='up')), label='LUNDI', pops=[((18, 7), 'compteur', heures, 540, 470, 200)]),
    dict(mot=(19, 0), bg=p_place_large(), focus=(0.5, 0.5), pops=[((19, 3), *cpt('2 000'))]),
    dict(mot=(20, 0), bg=medium(place, BRUTUS, dict(brows='angry', mouth='flat'), u=360, feet=0.86), label='BRUTUS',
         sfx=[((20, 4), 'impact', -8)], zoom=0.12),
    dict(mot=(21, 0), bg=gp(place, BRUTUS, dict(brows='angry', mouth='flat'), GOLD), focus=(0.5, 0.42)),
    dict(mot=(21, 4), bg=gp(place, BRUTUS, dict(brows='up', mouth='grin'), GOLD), focus=(0.5, 0.42)),
    dict(mot=(22, 0), bg=medium(place, BRUTUS, dict(brows='up', mouth='grin'), u=330, arms=('down', 'up')),
         pops=[((22, 5), 'compteur', arrest, 540, 470, 260), ((22, 7), 'bulle', 'RECORD !', 700, 760)]),
    dict(mot=(23, 0), bg=p_foule_ines(dict(eyes='closed', brows='angry', mouth='flat')), label='1RE HEURE',
         pops=[((23, 4), 'dessin', bulle_pensee_citron, 760, 330)]),
    dict(mot=(24, 0), bg=p_foule_ines(dict(eyes='happy', mouth='grin'))),
    dict(mot=(25, 0), bg=p_monsieur, label='2E HEURE'),
    dict(mot=(26, 0), bg=p_plaquage, shake=(26, 2), sfx=[((26, 2), 'impact', -5)]),
    dict(mot=(27, 0), bg=p_place_large(), focus=(0.5, 0.55), pops=[((27, 1), *cpt('7', 320, 560))], sfx=[((27, 1), 'cellule', -10)]),
    dict(mot=(28, 0), bg=p_joues),
    dict(mot=(29, 0), bg=p_foule_ines(dict(eyes='closed', brows='worried', mouth='flat')), label='3E HEURE'),
    dict(mot=(30, 0), bg=p_maire_pupitre(dict(eyes='closed', mouth='o', brows='up')), pops=[((30, 5), 'bulle', 'TAXE OREILLERS', 540, 380)]),
    dict(mot=(31, 0), bg=p_foule_ines(dict(eyes='closed', brows='worried', mouth='flat', sweat=True)), pops=[((31, 1), *cpt('10 MIN'))]),
    dict(mot=(31, 4), bg=p_foule_ines(dict(eyes='closed', brows='worried', mouth='o', sweat=True)), zoom=0.12),
    dict(mot=(32, 0), bg=p_foule_ines(dict(eyes='closed', brows='worried', mouth='bigo', sweat=True)), zoom=0.14,
         pops=[((32, 3), 'dessin', citron_pop, 230, 420), ((32, 4), 'dessin', citron_pop, 850, 420), ((32, 5), 'dessin', citron_pop, 540, 300)]),
    dict(mot=(33, 0), bg=gp(place, BRUTUS, dict(brows='angry', mouth='flat'), GOLD), focus=(0.5, 0.42), zoom=0.12,
         pops=[((33, 3), 'dessin', menottes, 540, 1400)], sfx=[((33, 3), 'cellule', -12)]),
    dict(mot=(34, 0), bg=p_foule_ines(dict(eyes='wide', brows='worried', mouth='flat', sweat=True))),
    dict(mot=(34, 4), bg=p_haut_parleurs, shake=(34, 4), sfx=[((34, 4), 'impact', -6)],
         pops=[((34, 4), 'dessin', ondes, 300, 700), ((34, 5), 'bulle', 'HAAAAAA…', 540, 330)]),
    dict(mot=(35, 0), bg=p_place_large(turn=True), focus=(0.5, 0.65), sfx=[((35, 0), 'whoosh', -8)]),
    dict(mot=(36, 0), bg=p_foule_ines(dict(eyes='side', brows='up', mouth='flat'))),
    dict(mot=(37, 0), bg=p_maire_gp_micro(YAWN), focus=(0.5, 0.42), zoom=0.12, sfx=[((37, 0), 'poof', -8)]),
    dict(mot=(38, 0), bg=p_maire_pupitre(dict(eyes='closed', mouth='o')), pops=[((38, 3), 'bulle', 'Z Z Z', 640, 380)]),
    dict(mot=(39, 0), bg=p_maire_gp_micro(dict(eyes='closed', mouth='o', blush=True)), focus=(0.5, 0.42), pops=[((39, 1), 'bulle', 'RRRZZZ…', 700, 330)]),
    dict(mot=(40, 0), bg=gp(place, BRUTUS, dict(eyes='side', brows='up', mouth='flat'), GOLD), pops=[((40, 0), 'dessin', menottes, 540, 1400)]),
    dict(mot=(40, 4), bg=p_maire_gp_micro(dict(eyes='wide', brows='worried', mouth='o', sweat=True)), focus=(0.5, 0.42)),
    dict(mot=(41, 0), bg=gp(place, BRUTUS, dict(eyes='side', brows='angry', mouth='grin'), GOLD), pops=[((41, 0), 'dessin', menottes, 540, 1400)]),
    dict(mot=(42, 0), bg=p_arrestation, sfx=[((42, 0), 'cellule', -6)], shake=(42, 0), pops=[((42, 1), *cpt('1 AN'))]),
    dict(mot=(43, 0), bg=gp(place, BRUTUS, dict(brows='up', mouth='grin'), GOLD), focus=(0.5, 0.42), pops=[((43, 3), *cpt('43', 280))]),
    dict(mot=(44, 0), bg=p_sortie_papi, label='LE LENDEMAIN', sfx=[((44, 4), 'ding', -12)]),
    dict(mot=(45, 0), bg=p_derriere_barreaux(MAIRE), sfx=[((45, 0), 'cellule', -8)]),
    dict(mot=(46, 0), bg=p_lit_citron()),
    dict(mot=(47, 0), bg=p_lit_citron(True), zoom=0.12, sfx=[((47, 1), 'ding', -10)]),
    dict(mot=(48, 0), bg=p_lit_ines(dict(eyes='closed', mouth='smile')), label='CE SOIR-LÀ', label_yellow=False,
         pops=[((48, 4), *cpt('12 H'))]),
    dict(mot=(49, 0), bg=p_panneau(NIGHT), focus=(0.5, 0.4)),
    dict(mot=(50, 0), bg=p_fin, focus=(0.5, 0.42), sfx=[((50, 0), 'swell', -10)]),
]
