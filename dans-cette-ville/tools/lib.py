"""Moteur visuel « Dans cette ville… » : décors en blocs, personnages façon blocs arrondis,
habillage (étiquettes, bulles, compteurs) et sous-titres mot à mot. Rendu PIL en faux 3D."""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1920
OVER = 1.12                       # marge pour le zoom avant continu
RW, RH = int(W * OVER), int(H * OVER)
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
FONT_B = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'


def font(size, black=True):
    try:
        return ImageFont.truetype(FONT if black else FONT_B, size)
    except OSError:
        return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', size)


def shade(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c[:3])


def mixc(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


# ---------------------------------------------------------------- ambiances
GOLD = dict(sky=[(255, 196, 120), (255, 150, 96), (120, 170, 230)], light=(255, 200, 140), sun=True, night=False)
NIGHT = dict(sky=[(20, 30, 80), (40, 60, 130), (70, 90, 160)], light=(120, 150, 255), sun=False, night=True)
INDOOR = dict(sky=[(235, 210, 170), (215, 185, 145), (200, 170, 130)], light=(255, 215, 160), sun=False, night=False)


def gradient(size, cols):
    w, h = size
    img = Image.new('RGB', (1, h))
    for y in range(h):
        t = y / (h - 1) * (len(cols) - 1)
        i = min(int(t), len(cols) - 2)
        img.putpixel((0, y), mixc(cols[i], cols[i + 1], t - i))
    return img.resize((w, h))


def sky(mood, horizon=0.55):
    img = gradient((RW, RH), [mood['sky'][2], mood['sky'][1], mood['sky'][0]])
    d = ImageDraw.Draw(img, 'RGBA')
    if mood['night']:
        import random
        r = random.Random(3)
        for _ in range(90):
            x, y = r.randrange(RW), r.randrange(int(RH * horizon))
            s = r.choice([2, 3, 3, 4])
            d.ellipse([x, y, x + s, y + s], fill=(255, 255, 230, 200))
        d.ellipse([RW * 0.68, RH * 0.08, RW * 0.68 + 170, RH * 0.08 + 170], fill=(255, 248, 215))
        d.ellipse([RW * 0.68 + 45, RH * 0.08 - 10, RW * 0.68 + 215, RH * 0.08 + 150], fill=mood['sky'][0] + (255,))
    elif mood['sun']:
        glow = Image.new('RGBA', (RW, RH), (0, 0, 0, 0))
        g = ImageDraw.Draw(glow)
        g.ellipse([RW * 0.15, RH * 0.30, RW * 0.15 + 300, RH * 0.30 + 300], fill=(255, 240, 190, 255))
        glow = glow.filter(ImageFilter.GaussianBlur(60))
        img.paste(glow, (0, 0), glow)
    # nuages mous
    cl = Image.new('RGBA', (RW, RH), (0, 0, 0, 0))
    c = ImageDraw.Draw(cl)
    col = (255, 235, 220, 230) if not mood['night'] else (90, 105, 170, 160)
    for cx, cy, s in ((0.2, 0.12, 1.0), (0.75, 0.2, 0.8), (0.45, 0.3, 0.6)):
        x, y = RW * cx, RH * cy
        for dx, dy, r in ((0, 0, 90), (80, -30, 110), (170, 0, 85), (90, 30, 90)):
            c.ellipse([x + dx * s - r * s, y + dy * s - r * s, x + dx * s + r * s, y + dy * s + r * s], fill=col)
    cl = cl.filter(ImageFilter.GaussianBlur(8))
    img.paste(cl, (0, 0), cl)
    return img


def box(d, x, y, w, h, dep, col, radius=10, outline=None, side=1):
    """Bloc en faux 3D : face avant (x,y,w,h) + côté + dessus (profondeur dep)."""
    dx, dy = dep * 0.55 * side, -dep * 0.4
    top = [(x, y), (x + w, y), (x + w + dx, y + dy), (x + dx, y + dy)]
    if side > 0:
        sid = [(x + w, y), (x + w + dx, y + dy), (x + w + dx, y + h + dy), (x + w, y + h)]
    else:
        sid = [(x, y), (x + dx, y + dy), (x + dx, y + h + dy), (x, y + h)]
    d.polygon(sid, fill=shade(col, 0.68))
    d.polygon(top, fill=shade(col, 1.18))
    d.rounded_rectangle([x, y, x + w, y + h], radius=radius, fill=col, outline=outline)


def house(d, x, base, w, h, col, roof=(170, 70, 60), dep=60, night=False):
    box(d, x, base - h, w, h, dep, col, radius=6)
    # toit en blocs
    rh = w * 0.38
    pts = [(x - 12, base - h), (x + w / 2, base - h - rh), (x + w + 12, base - h)]
    d.polygon(pts, fill=roof)
    d.polygon([(x + w / 2, base - h - rh), (x + w + 12, base - h), (x + w + 12 + dep * 0.55, base - h - dep * 0.4),
               (x + w / 2 + dep * 0.55, base - h - rh - dep * 0.4)], fill=shade(roof, 0.75))
    win = (255, 220, 120) if night else (150, 200, 235)
    cols = max(1, int(w // 110))
    for r in range(max(1, int(h // 170))):
        for c in range(cols):
            wx = x + (c + 0.5) * w / cols - 28
            wy = base - h + 40 + r * 160
            if wy + 70 < base - 110:
                d.rounded_rectangle([wx, wy, wx + 56, wy + 70], 6, fill=win, outline=shade(col, 0.6), width=5)
    d.rounded_rectangle([x + w / 2 - 35, base - 110, x + w / 2 + 35, base], 8, fill=shade(col, 0.5))


def street(img, mood, horizon):
    d = ImageDraw.Draw(img)
    y0 = int(RH * horizon)
    base = (200, 160, 120) if not mood['night'] else (70, 75, 115)
    d.rectangle([0, y0, RW, RH], fill=base)
    # pavés en perspective
    for i in range(14):
        t = (i / 14) ** 1.7
        y = y0 + t * (RH - y0)
        d.line([0, y, RW, y], fill=shade(base, 0.85), width=max(2, int(2 + t * 6)))
    for k in range(-14, 15):
        d.line([RW / 2 + k * 40, y0, RW / 2 + k * 260, RH], fill=shade(base, 0.85), width=4)


def town(mood, horizon=0.58, houses=True):
    img = sky(mood, horizon)
    street(img, mood, horizon)
    d = ImageDraw.Draw(img)
    base = RH * horizon + 8
    if houses:
        palette = [(240, 120, 110), (120, 190, 230), (250, 205, 90), (140, 205, 140), (200, 150, 230), (245, 160, 80)]
        if mood['night']:
            palette = [shade(c, 0.45) for c in palette]
        x = -60; i = 0
        while x < RW:
            w = 210 + (i * 37) % 90; h = 330 + (i * 71) % 220
            house(d, x, base, w, h, palette[i % len(palette)], roof=shade((170, 70, 60), 0.5 if mood['night'] else 1),
                  night=mood['night'])
            x += w + 20; i += 1
    return img


def indoor(wall=(225, 200, 160), floor=(170, 120, 85), horizon=0.62):
    img = gradient((RW, RH), [shade(wall, 1.05), wall, shade(wall, 0.85)])
    d = ImageDraw.Draw(img)
    y0 = RH * horizon
    d.rectangle([0, y0, RW, RH], fill=floor)
    for i in range(10):
        y = y0 + ((i / 10) ** 1.6) * (RH - y0)
        d.line([0, y, RW, y], fill=shade(floor, 0.85), width=5)
    d.rectangle([0, y0 - 30, RW, y0], fill=shade(wall, 0.7))
    return img


def blur(img, r=7):
    return img.filter(ImageFilter.GaussianBlur(r))


def light(img, mood, vignette=0.55):
    """Lumière chaude/froide + vignette douce."""
    tint = Image.new('RGB', img.size, mood['light'])
    img = Image.blend(img, tint, 0.10)
    v = Image.new('L', (RW // 8, RH // 8), 0)
    dv = ImageDraw.Draw(v)
    dv.ellipse([-RW // 16, -RH // 32, RW // 8 + RW // 16, RH // 8 + RH // 32], fill=255)
    v = v.filter(ImageFilter.GaussianBlur(14)).resize(img.size)
    dark = Image.new('RGB', img.size, (20, 10, 30))
    return Image.composite(img, Image.blend(img, dark, vignette), v)


# ---------------------------------------------------------------- personnages
SKIN = (255, 205, 150)


def shadow(img, cx, y, w):
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([cx - w / 2, y - w * 0.12, cx + w / 2, y + w * 0.12], fill=(30, 15, 10, 110))
    sh = sh.filter(ImageFilter.GaussianBlur(12))
    img.paste(sh, (0, 0), sh)


def face(d, x, y, w, h, e):
    """e : dict(eyes='open|wide|closed|happy|side', brows='neutral|angry|worried|up', mouth='smile|o|flat|teeth|frown|grin|bigo')"""
    eyes, brows, mouth = e.get('eyes', 'open'), e.get('brows', 'neutral'), e.get('mouth', 'smile')
    ex = [x + w * 0.30, x + w * 0.70]; ey = y + h * 0.42
    er = w * (0.085 if eyes != 'wide' else 0.12)
    blk = (25, 20, 30)
    for i, cx in enumerate(ex):
        if eyes == 'closed':
            d.arc([cx - er, ey - er * 0.6, cx + er, ey + er * 0.9], 200, 340, fill=blk, width=max(4, int(w * 0.03)))
        elif eyes == 'happy':
            d.arc([cx - er, ey - er * 0.3, cx + er, ey + er * 1.4], 200, 340, fill=blk, width=max(4, int(w * 0.035)))
        else:
            if eyes == 'wide':
                d.ellipse([cx - er * 1.25, ey - er * 1.35, cx + er * 1.25, ey + er * 1.35], fill=(255, 255, 255))
            off = er * 0.45 if eyes == 'side' else 0
            d.ellipse([cx - er + off, ey - er * 1.15, cx + er + off, ey + er * 1.15], fill=blk)
            d.ellipse([cx - er * 0.45 + off, ey - er * 0.8, cx + er * 0.05 + off, ey - er * 0.3], fill=(255, 255, 255))
    # sourcils
    bw = w * 0.17; by = ey - er * 2.0 - (w * 0.03 if eyes == 'wide' or brows == 'up' else 0)
    bt = max(6, int(w * 0.05))
    for i, cx in enumerate(ex):
        s = -1 if i == 0 else 1
        if brows == 'angry':
            # sourcils en V
            p =[(cx - bw * 0.6, by - w * 0.04), (cx + bw * 0.6, by + w * 0.04)] if s < 0 else \
                [(cx - bw * 0.6, by + w * 0.04), (cx + bw * 0.6, by - w * 0.04)]
        elif brows == 'worried':
            p = [(cx - bw * 0.6, by + w * 0.035), (cx + bw * 0.6, by - w * 0.035)] if s < 0 else \
                [(cx - bw * 0.6, by - w * 0.035), (cx + bw * 0.6, by + w * 0.035)]
        elif brows == 'up':
            p = [(cx - bw * 0.6, by - w * 0.02), (cx, by - w * 0.05), (cx + bw * 0.6, by - w * 0.02)]
        else:
            p = [(cx - bw * 0.6, by), (cx + bw * 0.6, by)]
        d.line(p, fill=blk, width=bt, joint='curve')
        for q in (p[0], p[-1]):
            d.ellipse([q[0] - bt / 2, q[1] - bt / 2, q[0] + bt / 2, q[1] + bt / 2], fill=blk)
    # bouche
    mx, my = x + w * 0.5, y + h * 0.72; mw = w * 0.28; lw = max(5, int(w * 0.035))
    red = (170, 50, 60)
    if mouth == 'smile':
        d.arc([mx - mw / 2, my - mw * 0.45, mx + mw / 2, my + mw * 0.3], 20, 160, fill=blk, width=lw)
    elif mouth == 'grin':
        d.chord([mx - mw / 2, my - mw * 0.35, mx + mw / 2, my + mw * 0.45], 0, 180, fill=blk)
        d.chord([mx - mw * 0.4, my - mw * 0.25, mx + mw * 0.4, my + mw * 0.1], 0, 180, fill=(255, 255, 255))
    elif mouth == 'teeth':
        d.rounded_rectangle([mx - mw * 0.55, my - mw * 0.18, mx + mw * 0.55, my + mw * 0.22], int(mw * 0.12), fill=(255, 255, 255), outline=blk, width=lw)
        d.line([mx - mw * 0.55, my + mw * 0.02, mx + mw * 0.55, my + mw * 0.02], fill=blk, width=max(3, lw // 2))
    elif mouth in ('o', 'bigo'):
        r = mw * (0.22 if mouth == 'o' else 0.36)
        d.ellipse([mx - r, my - r * 1.2, mx + r, my + r * 1.2], fill=blk)
        d.ellipse([mx - r * 0.6, my + r * 0.2, mx + r * 0.6, my + r * 1.0], fill=red)
    elif mouth == 'yawn':
        d.ellipse([mx - mw * 0.42, my - mw * 0.75, mx + mw * 0.42, my + mw * 0.7], fill=blk)
        d.ellipse([mx - mw * 0.28, my + mw * 0.05, mx + mw * 0.28, my + mw * 0.6], fill=red)
        d.rounded_rectangle([mx - mw * 0.25, my - mw * 0.72, mx + mw * 0.25, my - mw * 0.55], int(mw * 0.05), fill=(255, 255, 255))
    elif mouth == 'frown':
        d.arc([mx - mw / 2, my, mx + mw / 2, my + mw * 0.6], 200, 340, fill=blk, width=lw)
    else:
        d.line([mx - mw * 0.4, my, mx + mw * 0.4, my], fill=blk, width=lw)
    if e.get('blush'):
        for cx in ex:
            d.ellipse([cx - w * 0.08, ey + h * 0.15, cx + w * 0.08, ey + h * 0.22], fill=(255, 140, 150))
    if e.get('sweat'):
        sx, sy = x + w * 0.9, y + h * 0.2
        d.polygon([(sx, sy), (sx - w * 0.05, sy + w * 0.1), (sx + w * 0.05, sy + w * 0.1)], fill=(140, 200, 255))
        d.ellipse([sx - w * 0.05, sy + w * 0.05, sx + w * 0.05, sy + w * 0.15], fill=(140, 200, 255))


def person(img, cx, feet, u, shirt=(60, 140, 230), pants=(50, 60, 90), skin=SKIN, hair=(90, 55, 30),
           expr=None, hat=None, hairstyle='short', arms='down', extras=(), legs='stand', pants_down=False,
           underwear=None, side=1):
    """Personnage en blocs arrondis. u = taille d'unité (tête ≈ 1,15u). feet = y du sol."""
    d = ImageDraw.Draw(img, 'RGBA')
    expr = expr or {}
    shadow(img, cx, feet, u * 2.0)
    dep = u * 0.35
    lw, lh = u * 0.52, u * 1.05
    tw, th = u * 1.3, u * 1.15
    hw, hh = u * 1.15, u * 1.05
    ty = feet - lh - th
    # jambes
    for i, s in enumerate((-1, 1)):
        lx = cx + s * u * 0.02 - (lw if s < 0 else 0)
        off = 0
        if legs == 'run':
            off = u * 0.18 * s
        if pants_down:
            box(d, lx + off, feet - lh, lw, lh, dep, skin, radius=int(u * 0.1), side=side)
            box(d, lx + off - u * 0.04, feet - u * 0.3, lw + u * 0.08, u * 0.22, dep, pants, radius=int(u * 0.08), side=side)
        else:
            box(d, lx + off, feet - lh, lw, lh, dep, pants, radius=int(u * 0.1), side=side)
        box(d, lx + off - u * 0.02, feet - u * 0.14, lw + u * 0.06, u * 0.14, dep, (40, 35, 40), radius=int(u * 0.05), side=side)
    # torse
    box(d, cx - tw / 2, ty, tw, th, dep, shirt, radius=int(u * 0.14), side=side)
    if underwear is not None:  # slip
        uc = underwear
        box(d, cx - tw / 2 + u * 0.02, ty + th - u * 0.05, tw - u * 0.04, u * 0.42, dep, uc, radius=int(u * 0.12), side=side)
        for k in range(4):
            hx = cx - tw / 2 + u * (0.2 + k * 0.3); hy = ty + th + u * 0.12
            heart(d, hx, hy, u * 0.14, (220, 30, 80))
    if 'sash' in extras:  # écharpe tricolore du maire
        for k, c in enumerate([(30, 70, 200), (255, 255, 255), (220, 40, 50)]):
            o = k * u * 0.12
            d.polygon([(cx - tw / 2 + o, ty), (cx - tw / 2 + u * 0.12 + o, ty), (cx + tw / 2, ty + th * 0.85 - u * 0.24 + o + u * 0.12),
                       (cx + tw / 2, ty + th * 0.85 - u * 0.24 + o)], fill=c)
    if 'badge' in extras:
        star(d, cx + tw * 0.25, ty + th * 0.3, u * 0.14, (255, 210, 60))
    if 'robe' in extras:  # robe de juge
        d.polygon([(cx - tw / 2, ty), (cx - u * 0.08, ty), (cx - tw / 2, ty + th)], fill=(255, 255, 255))
        d.rounded_rectangle([cx - u * 0.12, ty + u * 0.02, cx + u * 0.12, ty + u * 0.35], 6, fill=(255, 255, 255))
    if 'apron' in extras:
        d.rounded_rectangle([cx - tw * 0.38, ty + th * 0.2, cx + tw * 0.38, ty + th + u * 0.5], int(u * 0.08), fill=(250, 250, 250))
    if 'tie' in extras:
        d.polygon([(cx - u * 0.1, ty), (cx + u * 0.1, ty), (cx + u * 0.06, ty + th * 0.7), (cx, ty + th * 0.8),
                   (cx - u * 0.06, ty + th * 0.7)], fill=(200, 30, 50))
    # bras
    aw, ah = u * 0.45, u * 1.1
    for s in (-1, 1):
        ax = cx + s * (tw / 2 + u * 0.03) - (aw if s < 0 else 0)
        mode = arms if isinstance(arms, str) else arms[0 if s < 0 else 1]
        if mode == 'up':
            box(d, ax, ty - ah * 0.85, aw, ah, dep, shirt, radius=int(u * 0.12), side=side)
            box(d, ax, ty - ah * 0.85 - u * 0.02, aw, u * 0.35, dep, skin, radius=int(u * 0.12), side=side)
        elif mode == 'back':
            box(d, ax + (-s) * u * 0.2, ty + u * 0.1, aw, ah * 0.9, dep, shade(shirt, 0.8), radius=int(u * 0.12), side=side)
        else:
            box(d, ax, ty + u * 0.02, aw, ah, dep, shirt, radius=int(u * 0.12), side=side)
            box(d, ax, ty + ah - u * 0.25, aw, u * 0.32, dep, skin, radius=int(u * 0.12), side=side)
    if arms == 'back' or 'cuffs' in extras:
        d.rounded_rectangle([cx - u * 0.4, ty + th * 0.75, cx + u * 0.4, ty + th * 0.92], int(u * 0.06), fill=(190, 195, 205), outline=(90, 95, 110), width=int(max(3, u * 0.04)))
    # tête
    hx, hy = cx - hw / 2, ty - hh - u * 0.06
    box(d, hx, hy, hw, hh, dep, skin, radius=int(u * 0.22), side=side)
    if hairstyle == 'short':
        box(d, hx - u * 0.03, hy - u * 0.12, hw + u * 0.06, u * 0.36, dep, hair, radius=int(u * 0.12), side=side)
    elif hairstyle == 'bun':  # mamie
        box(d, hx - u * 0.04, hy - u * 0.1, hw + u * 0.08, u * 0.3, dep, hair, radius=int(u * 0.14), side=side)
        d.ellipse([cx - u * 0.28, hy - u * 0.5, cx + u * 0.28, hy - u * 0.02], fill=hair)
    elif hairstyle == 'long':
        box(d, hx - u * 0.08, hy - u * 0.12, hw + u * 0.16, u * 0.35, dep, hair, radius=int(u * 0.12), side=side)
        box(d, hx - u * 0.12, hy, u * 0.22, hh * 1.05, dep * 0.5, hair, radius=int(u * 0.08), side=side)
        box(d, hx + hw - u * 0.1, hy, u * 0.22, hh * 1.05, dep * 0.5, hair, radius=int(u * 0.08), side=side)
    elif hairstyle == 'bald':
        box(d, hx - u * 0.05, hy + hh * 0.2, u * 0.12, hh * 0.35, dep * 0.4, hair, radius=int(u * 0.05), side=side)
        box(d, hx + hw - u * 0.07, hy + hh * 0.2, u * 0.12, hh * 0.35, dep * 0.4, hair, radius=int(u * 0.05), side=side)
    if 'moustache' in extras:
        d.rounded_rectangle([cx - u * 0.3, hy + hh * 0.58, cx + u * 0.3, hy + hh * 0.66], int(u * 0.05), fill=hair)
    if 'glasses' in extras:
        for s in (-1, 1):
            gx = cx + s * hw * 0.2
            d.ellipse([gx - u * 0.15, hy + hh * 0.3, gx + u * 0.15, hy + hh * 0.56], outline=(30, 30, 30), width=max(3, int(u * 0.04)))
    face(d, hx, hy, hw, hh, expr)
    if 'shades' in extras:
        d.rounded_rectangle([hx + hw * 0.1, hy + hh * 0.3, hx + hw * 0.47, hy + hh * 0.52], int(u * 0.06), fill=(15, 15, 20))
        d.rounded_rectangle([hx + hw * 0.53, hy + hh * 0.3, hx + hw * 0.9, hy + hh * 0.52], int(u * 0.06), fill=(15, 15, 20))
        d.rectangle([hx + hw * 0.45, hy + hh * 0.34, hx + hw * 0.55, hy + hh * 0.38], fill=(15, 15, 20))
        d.line([hx + hw * 0.16, hy + hh * 0.34, hx + hw * 0.26, hy + hh * 0.34], fill=(255, 255, 255), width=max(3, int(u * 0.03)))
    if 'moustache' in extras:
        d.rounded_rectangle([cx - u * 0.3, hy + hh * 0.6, cx + u * 0.3, hy + hh * 0.68], int(u * 0.05), fill=hair)
    if hat == 'police':
        box(d, hx - u * 0.06, hy - u * 0.28, hw + u * 0.12, u * 0.32, dep, (30, 45, 110), radius=int(u * 0.08), side=side)
        d.rounded_rectangle([hx - u * 0.1, hy + u * 0.0, hx + hw + u * 0.15, hy + u * 0.1], int(u * 0.04), fill=(20, 25, 50))
        star(d, cx, hy - u * 0.12, u * 0.1, (255, 210, 60))
    elif hat == 'guard':
        box(d, hx - u * 0.06, hy - u * 0.22, hw + u * 0.12, u * 0.3, dep, (40, 70, 50), radius=int(u * 0.08), side=side)
        d.rounded_rectangle([hx + hw * 0.1, hy + u * 0.02, hx + hw + u * 0.25, hy + u * 0.12], int(u * 0.04), fill=(25, 45, 30))
    elif hat == 'chef':
        box(d, hx + hw * 0.08, hy - u * 0.55, hw * 0.84, u * 0.6, dep, (250, 250, 250), radius=int(u * 0.2), side=side)
    elif hat == 'party':
        d.polygon([(cx - u * 0.3, hy + u * 0.02), (cx + u * 0.3, hy + u * 0.02), (cx, hy - u * 0.7)], fill=(240, 80, 160))
        d.ellipse([cx - u * 0.1, hy - u * 0.8, cx + u * 0.1, hy - u * 0.6], fill=(255, 220, 60))
    elif hat == 'judge':
        box(d, hx - u * 0.1, hy - u * 0.18, hw + u * 0.2, u * 0.4, dep, (245, 245, 240), radius=int(u * 0.18), side=side)
    return (hx, hy, hw, hh)


def heart(d, x, y, s, col):
    d.ellipse([x - s, y - s * 0.6, x, y + s * 0.3], fill=col)
    d.ellipse([x, y - s * 0.6, x + s, y + s * 0.3], fill=col)
    d.polygon([(x - s * 0.95, y), (x + s * 0.95, y), (x, y + s)], fill=col)


def star(d, x, y, r, col):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
    d.polygon(pts, fill=col)


# ---------------------------------------------------------------- accessoires
def no_sign(img, cx, cy, r, inner):
    """Panneau d'interdiction : cercle rouge barré + pictogramme dessiné par `inner(d,cx,cy,r)`."""
    d = ImageDraw.Draw(img)
    box(d, cx - r * 0.06, cy + r * 0.9, r * 0.12, r * 2.2, r * 0.1, (160, 165, 175), radius=4)
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([cx - r + 20, cy - r + 25, cx + r + 20, cy + r + 25], fill=(0, 0, 0, 90))
    sh = sh.filter(ImageFilter.GaussianBlur(14)); img.paste(sh, (0, 0), sh)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(215, 30, 40))
    d.ellipse([cx - r * 0.8, cy - r * 0.8, cx + r * 0.8, cy + r * 0.8], fill=(255, 255, 255))
    inner(d, cx, cy, r)
    a = math.radians(45); w = r * 0.18
    dx, dy = math.cos(a) * r * 0.8, math.sin(a) * r * 0.8
    nx, ny = -math.sin(a) * w / 2, math.cos(a) * w / 2
    d.polygon([(cx - dx + nx, cy - dy + ny), (cx + dx + nx, cy + dy + ny), (cx + dx - nx, cy + dy - ny), (cx - dx - nx, cy - dy - ny)],
              fill=(215, 30, 40))


def tshirt(d, cx, cy, s, col, outline=(40, 30, 40)):
    pts = [(-0.5, -0.45), (-0.2, -0.55), (0, -0.45), (0.2, -0.55), (0.5, -0.45), (0.72, -0.15), (0.48, -0.02),
           (0.42, 0.55), (-0.42, 0.55), (-0.48, -0.02), (-0.72, -0.15)]
    d.polygon([(cx + x * s, cy + y * s) for x, y in pts], fill=col, outline=outline, width=max(3, int(s * 0.03)))


def sock(d, cx, cy, s, col, outline=(40, 30, 40)):
    d.rounded_rectangle([cx - s * 0.18, cy - s * 0.55, cx + s * 0.18, cy + s * 0.2], int(s * 0.08), fill=col, outline=outline, width=4)
    d.rounded_rectangle([cx - s * 0.18, cy + s * 0.02, cx + s * 0.5, cy + s * 0.32], int(s * 0.14), fill=col, outline=outline, width=4)
    d.rectangle([cx - s * 0.16, cy - s * 0.52, cx + s * 0.16, cy - s * 0.42], fill=shade(col, 0.8))


def bars(img, x0, x1, y0, y1, n=7, col=(110, 115, 130)):
    d = ImageDraw.Draw(img)
    bw = (x1 - x0) / n * 0.22
    for i in range(n + 1):
        x = x0 + i * (x1 - x0) / n
        box(d, x - bw / 2, y0, bw, y1 - y0, bw * 0.9, col, radius=int(bw / 2))
    box(d, x0 - 20, y0 - 40, x1 - x0 + 40, 50, 30, shade(col, 0.9), radius=6)


def cell_bg(mood_night=False):
    img = indoor(wall=(150, 150, 165) if not mood_night else (70, 75, 110), floor=(110, 110, 120) if not mood_night else (50, 52, 80))
    d = ImageDraw.Draw(img)
    for r in range(14):
        for c in range(8):
            x = c * 150 + (75 if r % 2 else 0); y = r * 80
            d.rectangle([x, y, x + 146, y + 76], outline=shade((150, 150, 165) if not mood_night else (70, 75, 110), 0.85), width=4)
    # petite fenêtre à barreaux
    wx, wy = RW * 0.62, RH * 0.18
    d.rectangle([wx, wy, wx + 220, wy + 180], fill=(255, 210, 140) if not mood_night else (30, 45, 110))
    if mood_night:
        d.ellipse([wx + 120, wy + 30, wx + 180, wy + 90], fill=(255, 248, 215))
    for k in range(5):
        d.rectangle([wx + k * 50, wy, wx + k * 50 + 12, wy + 180], fill=(70, 70, 80))
    return img


def police_car(d, x, y, s, night=False):
    box(d, x, y - s * 0.45, s * 2.2, s * 0.45, s * 0.5, (245, 245, 250), radius=int(s * 0.1))
    box(d, x + s * 0.45, y - s * 0.85, s * 1.2, s * 0.42, s * 0.45, (245, 245, 250), radius=int(s * 0.12))
    d.rectangle([x, y - s * 0.32, x + s * 2.2, y - s * 0.2], fill=(30, 60, 170))
    d.rounded_rectangle([x + s * 0.55, y - s * 0.78, x + s * 1.0, y - s * 0.5], 6, fill=(140, 190, 230))
    d.rounded_rectangle([x + s * 1.1, y - s * 0.78, x + s * 1.55, y - s * 0.5], 6, fill=(140, 190, 230))
    box(d, x + s * 0.8, y - s * 1.0, s * 0.25, s * 0.15, s * 0.1, (40, 90, 255), radius=4)
    box(d, x + s * 1.05, y - s * 1.0, s * 0.25, s * 0.15, s * 0.1, (255, 40, 50), radius=4)
    for wx in (x + s * 0.45, x + s * 1.75):
        d.ellipse([wx - s * 0.22, y - s * 0.22, wx + s * 0.22, y + s * 0.22], fill=(30, 30, 35))
        d.ellipse([wx - s * 0.09, y - s * 0.09, wx + s * 0.09, y + s * 0.09], fill=(170, 170, 180))


def washer(d, cx, cy, s, drum_items):
    box(d, cx - s / 2, cy - s / 2, s, s * 1.1, s * 0.35, (240, 242, 245), radius=int(s * 0.06))
    d.rounded_rectangle([cx - s * 0.42, cy - s * 0.45, cx + s * 0.42, cy - s * 0.32], 6, fill=(200, 205, 215))
    for k in range(3):
        d.ellipse([cx + s * (0.1 + k * 0.1), cy - s * 0.43, cx + s * (0.16 + k * 0.1), cy - s * 0.35], fill=(90, 100, 120))
    r = s * 0.34; c = (cx, cy + s * 0.13)
    d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=(130, 135, 150))
    d.ellipse([c[0] - r * 0.82, c[1] - r * 0.82, c[0] + r * 0.82, c[1] + r * 0.82], fill=(150, 200, 235))
    drum_items(d, c[0], c[1], r * 0.8)
    d.ellipse([c[0] - r * 0.6, c[1] - r * 0.7, c[0] - r * 0.1, c[1] - r * 0.4], fill=(230, 245, 255))


# ---------------------------------------------------------------- habillage
def outlined_text(d, xy, txt, f, fill=(255, 255, 255), stroke=(0, 0, 0), sw=10, anchor='mm', shadow_off=6):
    x, y = xy
    if shadow_off:
        d.text((x + shadow_off, y + shadow_off), txt, font=f, fill=(0, 0, 0, 150), anchor=anchor, stroke_width=sw, stroke_fill=(0, 0, 0, 150))
    d.text((x, y), txt, font=f, fill=fill, anchor=anchor, stroke_width=sw, stroke_fill=stroke)


def label(img, txt, yellow=True):
    """Étiquette en haut à gauche, sous la zone de sécurité des 250 px."""
    d = ImageDraw.Draw(img, 'RGBA')
    f = font(46)
    l, t, r, b = d.textbbox((0, 0), txt, font=f)
    x, y = 60, 270
    bg = (255, 210, 40) if yellow else (25, 25, 35)
    fg = (20, 20, 25) if yellow else (255, 255, 255)
    d.rounded_rectangle([x + 6, y + 8, x + (r - l) + 56, y + 92], 18, fill=(0, 0, 0, 90))
    d.rounded_rectangle([x, y, x + (r - l) + 50, y + 84], 18, fill=bg, outline=(0, 0, 0), width=5)
    d.text((x + 25, y + 42), txt, font=f, fill=fg, anchor='lm')


def bubble(img, txt, cx, cy, scale=1.0, tail=(0, 1)):
    """Bulle blanche à contour noir. scale anime le pop."""
    if scale <= 0.01:
        return
    d = ImageDraw.Draw(img, 'RGBA')
    f = font(int(84 * scale))
    l, t, r, b = d.textbbox((0, 0), txt, font=f, anchor='mm')
    pw, ph = (r - l) / 2 + 45 * scale, (b - t) / 2 + 35 * scale
    lw = max(3, int(7 * scale))
    tx, ty = cx + tail[0] * pw * 0.5, cy + ph
    tri = [(tx - 30 * scale, ty - lw * 2), (tx + 25 * scale, ty - lw * 2), (tx + tail[0] * 40 * scale - 10 * scale, ty + 55 * scale)]
    d.polygon(tri, fill=(255, 255, 255), outline=(0, 0, 0))
    d.line([tri[0], tri[2], tri[1]], fill=(0, 0, 0), width=lw)
    d.rounded_rectangle([cx - pw, cy - ph, cx + pw, cy + ph], int(40 * scale), fill=(255, 255, 255), outline=(0, 0, 0), width=lw)
    d.polygon([(tri[0][0] + lw, tri[0][1] - lw), (tri[1][0] - lw, tri[1][1] - lw), (tri[2][0], tri[2][1] - lw * 2.5)], fill=(255, 255, 255))
    d.text((cx, cy), txt, font=f, fill=(15, 15, 20), anchor='mm')


def counter(img, txt, cx, cy, scale=1.0, size=200):
    if scale <= 0.01:
        return
    d = ImageDraw.Draw(img, 'RGBA')
    outlined_text(d, (cx, cy), txt, font(int(size * scale)), sw=int(14 * scale), shadow_off=int(10 * scale))


def pop(t, start, dur=6 / 30):
    """Facteur d'échelle d'un « pop » (overshoot) en 6 images."""
    if t < start:
        return 0.0
    x = (t - start) / dur
    if x >= 1:
        return 1.0
    return 0.6 + 0.4 * x + 0.35 * math.sin(math.pi * x)


def subtitle(img, word, scale):
    d = ImageDraw.Draw(img, 'RGBA')
    f = font(int(95 * scale))
    # largeur max : on réduit si le mot est trop long
    size = 95
    while d.textlength(word, font=font(size)) > W - 140 and size > 50:
        size -= 5
    f = font(int(size * scale))
    outlined_text(d, (W / 2, 1170), word, f, sw=max(4, int(13 * scale)), shadow_off=max(2, int(8 * scale)))


# ---------------------------------------------------------------- épisode 2 : accessoires
def lemon(d, x, y, s):
    d.ellipse([x - s, y - s * 0.72, x + s, y + s * 0.72], fill=(255, 225, 40), outline=(190, 150, 0), width=max(3, int(s * 0.06)))
    d.ellipse([x - s * 1.15, y - s * 0.15, x - s * 0.8, y + s * 0.15], fill=(255, 225, 40))
    d.ellipse([x + s * 0.8, y - s * 0.15, x + s * 1.15, y + s * 0.15], fill=(255, 225, 40))
    d.ellipse([x - s * 0.5, y - s * 0.45, x - s * 0.1, y - s * 0.2], fill=(255, 250, 190))
    d.polygon([(x + s * 0.2, y - s * 0.7), (x + s * 0.7, y - s * 1.05), (x + s * 0.45, y - s * 0.62)], fill=(80, 170, 60))


def cake(d, x, y, s):
    box(d, x - s, y - s * 0.6, s * 2, s * 0.6, s * 0.6, (240, 170, 200), radius=int(s * 0.1))
    box(d, x - s * 0.7, y - s * 1.05, s * 1.4, s * 0.45, s * 0.45, (250, 240, 230), radius=int(s * 0.1))
    for k in range(5):
        cx = x - s * 0.5 + k * s * 0.25
        d.rectangle([cx - s * 0.03, y - s * 1.35, cx + s * 0.03, y - s * 1.05], fill=(120, 180, 255))
        d.ellipse([cx - s * 0.06, y - s * 1.5, cx + s * 0.06, y - s * 1.33], fill=(255, 190, 40))


def bed(img, x, y, w, col=(110, 160, 230), sleeper=None):
    """Lit vu de face ; sleeper = fonction(d, x_oreiller, y_oreiller, taille) qui dessine la tête."""
    d = ImageDraw.Draw(img)
    box(d, x, y - w * 0.12, w, w * 0.22, w * 0.25, (150, 100, 60), radius=10)
    box(d, x, y - w * 0.45, w * 0.1, w * 0.45, w * 0.1, (130, 85, 50), radius=8)
    box(d, x + w * 0.2, y - w * 0.22, w * 0.25, w * 0.1, w * 0.12, (250, 250, 250), radius=14)
    if sleeper:
        sleeper(d, x + w * 0.32, y - w * 0.3, w * 0.22)
    box(d, x + w * 0.38, y - w * 0.2, w * 0.6, w * 0.12, w * 0.25, col, radius=14)


def crowd(img, y, rows=3, mood=None, start_scale=1.0, seed=1, heads_turn=False):
    """Foule simplifiée : têtes-blocs vues de dos (ou de face si heads_turn)."""
    import random
    r = random.Random(seed)
    d = ImageDraw.Draw(img)
    cols = [(240, 120, 110), (120, 190, 230), (250, 205, 90), (140, 205, 140), (200, 150, 230), (245, 160, 80), (90, 90, 120)]
    hairs = [(70, 45, 25), (30, 25, 25), (200, 160, 90), (150, 80, 40), (220, 220, 225)]
    for row in range(rows):
        sc = start_scale * (0.55 + 0.25 * row)
        yy = y + row * 160 * sc
        x = -60 + r.randint(0, 60)
        while x < RW + 60:
            u = 120 * sc
            col = cols[r.randrange(len(cols))]
            if mood and mood.get('night'):
                col = shade(col, 0.5)
            box(d, x - u * 0.65, yy, u * 1.3, u * 1.4, u * 0.3, col, radius=int(u * 0.15))
            box(d, x - u * 0.55, yy - u * 1.1, u * 1.1, u * 1.0, u * 0.3, SKIN if not (mood and mood.get('night')) else shade(SKIN, 0.6), radius=int(u * 0.2))
            hc = hairs[r.randrange(len(hairs))]
            if heads_turn:
                box(d, x - u * 0.57, yy - u * 1.2, u * 1.14, u * 0.3, u * 0.3, hc, radius=int(u * 0.1))
                face(d, x - u * 0.55, yy - u * 1.1, u * 1.1, u * 1.0, dict(eyes='wide', mouth='o'))
            else:
                box(d, x - u * 0.57, yy - u * 1.2, u * 1.14, u * 0.75, u * 0.3, hc, radius=int(u * 0.15))
            x += u * 1.55 + r.randint(0, 30)


def stage(img, x, y, w, mood=GOLD):
    """Estrade + pupitre + micro + 2 haut-parleurs + drapeaux."""
    d = ImageDraw.Draw(img)
    box(d, x, y, w, 120, 80, (170, 40, 50), radius=8)
    for k in range(6):
        d.polygon([(x + k * w / 6, y), (x + (k + 0.5) * w / 6, y + 60), (x + (k + 1) * w / 6, y)], fill=(250, 250, 250))
    for sx in (x + 20, x + w - 170):
        box(d, sx, y - 420, 150, 260, 60, (40, 40, 45), radius=12)
        for k in range(2):
            d.ellipse([sx + 30, y - 400 + k * 125, sx + 120, y - 310 + k * 125], fill=(80, 80, 90), outline=(20, 20, 20), width=6)
        box(d, sx + 65, y - 160, 20, 160, 10, (60, 60, 65), radius=4)


def podium(d, cx, y, s):
    box(d, cx - s * 0.5, y - s * 0.9, s, s * 0.9, s * 0.4, (120, 80, 50), radius=int(s * 0.05))
    star(d, cx, y - s * 0.5, s * 0.16, (240, 200, 90))
    d.line([cx + s * 0.1, y - s * 0.9, cx + s * 0.05, y - s * 1.3], fill=(40, 40, 45), width=max(6, int(s * 0.03)))
    d.ellipse([cx - s * 0.03, y - s * 1.42, cx + s * 0.13, y - s * 1.24], fill=(30, 30, 35))


def blackboard(d, x, y, w, h, lines):
    box(d, x, y, w, h, 30, (40, 80, 60), radius=8)
    d.rectangle([x, y + h, x + w, y + h + 20], fill=(150, 100, 60))
    f = font(int(h * 0.13), black=False)
    for i, t in enumerate(lines):
        d.text((x + 40, y + 40 + i * h * 0.2), t, font=f, fill=(240, 240, 235))


def dog(img, cx, feet, u, col=(200, 140, 80), expr=None, cuffs=False):
    d = ImageDraw.Draw(img)
    shadow(img, cx, feet, u * 2.4)
    for k in (-0.9, -0.5, 0.5, 0.9):
        box(d, cx + k * u - u * 0.15, feet - u * 0.6, u * 0.3, u * 0.6, u * 0.2, shade(col, 0.9), radius=int(u * 0.08))
    box(d, cx - u * 1.1, feet - u * 1.25, u * 2.2, u * 0.75, u * 0.5, col, radius=int(u * 0.2))
    box(d, cx + u * 1.0, feet - u * 1.15, u * 0.35, u * 0.18, u * 0.2, col, radius=int(u * 0.08))
    hx, hy = cx - u * 1.6, feet - u * 2.1
    box(d, hx, hy, u * 1.1, u * 1.0, u * 0.45, col, radius=int(u * 0.25))
    box(d, hx - u * 0.05, hy - u * 0.05, u * 0.3, u * 0.55, u * 0.15, shade(col, 0.7), radius=int(u * 0.1))
    box(d, hx + u * 0.85, hy - u * 0.05, u * 0.3, u * 0.55, u * 0.15, shade(col, 0.7), radius=int(u * 0.1))
    face(d, hx, hy, u * 1.1, u * 1.0, expr or dict(eyes='open', mouth='smile'))
    d.ellipse([hx + u * 0.45, hy + u * 0.52, hx + u * 0.65, hy + u * 0.66], fill=(30, 20, 20))


def niche(d, x, base, w, closed=True):
    box(d, x, base - w * 0.7, w, w * 0.7, w * 0.4, (200, 70, 60), radius=10)
    d.polygon([(x - 20, base - w * 0.7), (x + w / 2, base - w * 1.1), (x + w + 20, base - w * 0.7)], fill=(120, 60, 40))
    d.rounded_rectangle([x + w * 0.3, base - w * 0.45, x + w * 0.7, base], int(w * 0.1), fill=(40, 25, 25))
    if closed:
        for k in range(4):
            bx = x + w * (0.33 + k * 0.11)
            d.rectangle([bx, base - w * 0.45, bx + w * 0.04, base], fill=(150, 155, 170))
        d.rounded_rectangle([x + w * 0.42, base - w * 0.25, x + w * 0.58, base - w * 0.12], 6, fill=(230, 190, 40))


def baby(d, x, y, s):
    d.rounded_rectangle([x - s, y - s * 0.9, x + s, y + s * 0.9], int(s * 0.35), fill=SKIN)
    face(d, x - s, y - s * 0.9, s * 2, s * 1.8, dict(eyes='closed', brows='worried', mouth='bigo'))
    for k in (-1, 1):
        d.polygon([(x + k * s * 0.45, y - s * 0.05), (x + k * s * 0.55, y + s * 0.4), (x + k * s * 0.35, y + s * 0.4)], fill=(120, 190, 255))
