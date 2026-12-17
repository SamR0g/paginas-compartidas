"""
Renderiza (\"hornea\") el fondo de la sala navideña de la chimenea: pared, piso en perspectiva,
chimenea de ladrillo, hogar, repisa, guirnalda, corona, ventana, árbol, nochebuenas, alfombra y
mesa, con la luz del fuego, sombras suaves y oclusión ambiental ya calculadas.

Las partes vivas (calcetines del color de cada quien, fuego, foquitos, nieve, sobres) se dibujan
encima en SVG: ver src/features/letters/components/FireplaceScene.tsx. Las coordenadas usan el
mismo lienzo de 1000×760 que el SVG.

Uso:  python3 scripts/render-scene.py      (requiere numpy, opencv-python-headless y cairocffi)
Salida: public/scene/room.webp y texturas auxiliares; imprime posiciones para el SVG.
"""
import json
import math
import os

import cairocffi as cairo
import cv2
import numpy as np

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'scene')
os.makedirs(OUT, exist_ok=True)

S = 1.8                      # píxeles por unidad del lienzo
W, H = 1000, 800
PW, PH = int(W * S), int(H * S)
YH, F = 300.0, 1000.0        # horizonte y distancia focal (unidades del lienzo)
ZW = F / 196.0               # la pared está donde el piso llega a y=496
ZC, R = 4.54, 2.19           # disco del piso (centro en profundidad y radio)

rng = np.random.default_rng(20261231)
XS = (np.arange(PW, dtype=np.float32) + 0.5) / S
YS = (np.arange(PH, dtype=np.float32) + 0.5) / S
GX, GY = np.meshgrid(XS, YS)


def proj(X, Yw, Z):
    """Mundo -> lienzo. Yw = altura sobre el piso (el ojo está a 1)."""
    return 500 + F * X / Z, YH + F * (1 - Yw) / Z


# ------------------------------------------------------------------ lienzo y composición
P = np.zeros((PH, PW, 3), np.float32)   # color premultiplicado
A = np.zeros((PH, PW), np.float32)


def paint(color, mask):
    """Pinta `color` (rgb o mapa rgb) con opacidad `mask` encima de lo que hay."""
    global P, A
    m = np.clip(mask, 0, 1)[..., None]
    c = np.asarray(color, np.float32)
    P = P * (1 - m) + c * m
    A = A * (1 - m[..., 0]) + m[..., 0]


def shade(factor, mask=None):
    """Multiplica el color ya pintado (sombras, luz)."""
    global P
    f = np.asarray(factor, np.float32)
    if f.ndim == 2:
        f = f[..., None]
    if mask is not None:
        f = 1 + (f - 1) * np.clip(mask, 0, 1)[..., None]
    P = P * f


def add_light(rgb, intensity):
    """Luz aditiva (se aplica sobre el albedo ya pintado como multiplicador de color)."""
    global P
    P = P + P * np.asarray(rgb, np.float32) * intensity[..., None]


def comp_premult(src_rgb_premult, src_a):
    global P, A
    P = P * (1 - src_a[..., None]) + src_rgb_premult
    A = A * (1 - src_a) + src_a


def surface():
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, PW, PH)
    ctx = cairo.Context(surf)
    ctx.scale(S, S)
    return surf, ctx


def from_surface(surf):
    surf.flush()
    buf = np.frombuffer(surf.get_data(), np.uint8).reshape(PH, surf.get_stride() // 4, 4)[:, :PW]
    bgra = buf.astype(np.float32) / 255
    return bgra[..., 2::-1].copy(), bgra[..., 3].copy()


def mask_of(draw):
    surf, ctx = surface()
    ctx.set_source_rgba(1, 1, 1, 1)
    draw(ctx)
    return from_surface(surf)[1]


def draw_layer(draw):
    """Dibuja con cairo en una capa y la compone encima (premultiplicada)."""
    surf, ctx = surface()
    draw(ctx)
    rgb, a = from_surface(surf)
    comp_premult(rgb, a)


def blur(m, sigma):
    s = sigma * S
    return cv2.GaussianBlur(m, (0, 0), s, borderType=cv2.BORDER_REPLICATE)


def shift(m, dx, dy):
    M = np.float32([[1, 0, dx * S], [0, 1, dy * S]])
    return cv2.warpAffine(m, M, (PW, PH), borderValue=0)


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def poly(ctx, pts):
    ctx.move_to(*pts[0])
    for p in pts[1:]:
        ctx.line_to(*p)
    ctx.close_path()


# ------------------------------------------------------------------ ruido tileable (FFT)
def noise_tile(n=512, beta=2.0, seed=0):
    r = np.random.default_rng(seed)
    fx = np.fft.fftfreq(n)[:, None]
    fy = np.fft.fftfreq(n)[None, :]
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1
    spec = (r.normal(size=(n, n)) + 1j * r.normal(size=(n, n))) / f ** (beta / 2)
    spec[0, 0] = 0
    t = np.real(np.fft.ifft2(spec)).astype(np.float32)
    t -= t.min()
    t /= t.max()
    return t


N_SMOOTH = noise_tile(512, 2.6, 1)
N_MID = noise_tile(512, 1.8, 2)
N_FINE = noise_tile(512, 1.0, 3)


def sample(tex, u, v):
    """Muestrea un ruido tileable en coordenadas (u, v) en píxeles del ruido."""
    return cv2.remap(tex, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)


def h2(i, j, k=0):
    """Hash entero -> [0,1)."""
    x = (np.asarray(i, np.int64) * 73856093) ^ (np.asarray(j, np.int64) * 19349663) ^ (k * 83492791)
    x = (x ^ (x >> 13)) * 1274126177
    return ((x ^ (x >> 16)) & 0xFFFF).astype(np.float32) / 65536.0


def mix(a, b, t):
    t = np.asarray(t, np.float32)
    if t.ndim == 2:
        t = t[..., None]
    return np.asarray(a, np.float32) * (1 - t) + np.asarray(b, np.float32) * t


# ================================================================== GEOMETRÍA COMPARTIDA
WALL = (84, 28, 916, 496)
BREAST = (330, 262, 670, 490)
ARCH = dict(cx=500, cy=380, rx=96, ry=50, bottom=480.3)
ZB = ZW + 0.45
BACK = dict(x0=500 - F * 0.34 / ZB, x1=500 + F * 0.34 / ZB, spring=YH + F * 0.45 / ZB, top=YH + F * 0.30 / ZB, bottom=YH + F * 0.92 / ZB)
HEARTH_Z0 = ZW - 0.36
MANTEL = (288, 236, 712, 262)
WINDOW = dict(x0=126, y0=150, x1=254, y1=374)        # vano (por dentro del marco)
GLASS = dict(x0=140, y0=164, x1=240, y1=362)         # vidrio visible (lo pinta el SVG)

# Sombras proyectadas por la luz principal (arriba a la izquierda, al frente) sobre la pared.
wall_casters = np.zeros((PH, PW), np.float32)


def add_caster(mask, dx, dy, sigma, strength):
    global wall_casters
    wall_casters = np.maximum(wall_casters, blur(shift(mask, dx, dy), sigma) * strength)


# ================================================================== SOMBRA DEL DIORAMA
def disc_outline(yw=0.0, n=240):
    pts = []
    for k in range(n + 1):
        th = -math.pi + 2 * math.pi * k / n
        X, Z = R * math.sin(th), ZC - R * math.cos(th)
        if Z > ZW:
            continue
        pts.append(proj(X, yw, Z))
    return pts


under = mask_of(lambda c: (poly(c, disc_outline(-0.13)), c.fill()))
paint((0.16, 0.10, 0.06), blur(shift(under, 0, 16), 16) * 0.45)

# ================================================================== PARED
x0, y0, x1, y1 = WALL
wall_m = mask_of(lambda c: (c.rectangle(x0, y0, x1 - x0, y1 - y0), c.fill()))
bx = np.mod(GX - x0, 30.0)
paint_noise = sample(N_FINE, GX * 6, GY * 6) - 0.5
base = np.array([0.93, 0.885, 0.815], np.float32)
wall = np.broadcast_to(base, (PH, PW, 3)).copy()
# Tablas del lambrín: canal oscuro, filo con luz y tabla ligeramente abombada.
groove = smooth(1.9, 0.6, bx) * 0.24
edge_hi = np.exp(-((bx - 2.6) / 0.7) ** 2) * 0.07
board = 1 + 0.025 * np.cos((bx / 30 - 0.5) * math.pi * 2) * 0 + 0.03 * np.sin(bx / 30 * math.pi)
wall *= (board * (1 - groove) + edge_hi + paint_noise * 0.03)[..., None]
# Puntitos del papel
dots = np.exp(-(((bx - 15) ** 2 + (np.mod(GY - 40, 40.0) - 14) ** 2) / 1.6)) * 0.16
dots += np.exp(-(((bx - 15) ** 2 + (np.mod(GY - 40, 40.0) - 34) ** 2) / 0.9)) * 0.1
wall *= (1 - dots)[..., None]


def molding(y_a, y_b, stops):
    """Perfil de una moldura horizontal: lista de (t, brillo)."""
    t = np.clip((GY - y_a) / (y_b - y_a), 0, 1)
    ts = np.array([s[0] for s in stops], np.float32)
    vs = np.array([s[1] for s in stops], np.float32)
    val = np.interp(t.ravel(), ts, vs).reshape(t.shape).astype(np.float32)
    inside = (GY >= y_a) & (GY < y_b)
    return inside, val


trim = np.array([0.965, 0.945, 0.905], np.float32)
for (ya, yb, stops) in [
    (28, 50, [(0, 1.04), (0.12, 1.0), (0.18, 0.84), (0.45, 0.97), (0.62, 1.03), (0.7, 0.86), (0.78, 1.02), (1, 0.9)]),
    (402, 416, [(0, 0.86), (0.18, 1.04), (0.5, 1.0), (0.66, 0.88), (0.75, 1.03), (1, 0.84)]),
    (460, 496, [(0, 0.9), (0.08, 1.05), (0.16, 0.92), (0.22, 1.0), (0.9, 0.96), (0.94, 0.86), (1, 0.8)]),
]:
    inside, val = molding(ya, yb, stops)
    wall[inside] = trim * (val[inside] + paint_noise[inside] * 0.02)[:, None]
# Sombras suaves debajo de las molduras
wall *= (1 - 0.16 * np.exp(-np.clip(GY - 50, 0, None) / 3.0) * (GY >= 50))[..., None]
wall *= (1 - 0.12 * np.exp(-np.clip(GY - 416, 0, None) / 2.5) * (GY >= 416))[..., None]

# Iluminación de la pared: ambiente, viñeta, fuego y luz fría de la ventana
r_c = np.sqrt(((GX - 500) / 520) ** 2 + ((GY - 260) / 420) ** 2)
amb = 0.95 - 0.34 * smooth(0.3, 1.25, r_c)
fire_w = np.exp(-(((GX - 500) / 260) ** 2 + ((GY - 470) / 190) ** 2))
win_c = np.exp(-(((GX - 190) / 120) ** 2 + ((GY - 262) / 150) ** 2))
wall = wall * amb[..., None]
wall += wall * np.array([0.6, 0.32, 0.1], np.float32) * fire_w[..., None] * 0.7
wall = wall * (1 + np.array([-0.04, 0.0, 0.07], np.float32) * win_c[..., None])

# Sombras que caen sobre la pared (se calculan con las siluetas de los objetos)
breast_m = mask_of(lambda c: (c.rectangle(BREAST[0], BREAST[1], BREAST[2] - BREAST[0], BREAST[3] - BREAST[1]), c.fill()))
mantel_m = mask_of(lambda c: (c.rectangle(MANTEL[0], MANTEL[1], MANTEL[2] - MANTEL[0], MANTEL[3] - MANTEL[1] + 6), c.fill()))
add_caster(breast_m, 13, 5, 10, 0.42)
add_caster(mantel_m, 9, 10, 7, 0.5)
add_caster(breast_m, 0, 0, 26, 0.22)   # oclusión ambiental alrededor de la chimenea

WALL_RGB = wall  # se termina de sombrear al final, con todos los objetos

# ================================================================== PISO
fl = GY > YH + 1
Zf = np.where(fl, F / np.maximum(GY - YH, 1e-3), 99).astype(np.float32)
Xf = (GX - 500) * Zf / F
rr = np.sqrt(Xf ** 2 + (Zf - ZC) ** 2)
px_world = Zf / (F * S)
floor_a = np.clip((R - rr) / px_world + 0.5, 0, 1) * np.clip((ZW - Zf) / px_world + 0.5, 0, 1) * fl

PLANK = 0.095
pi_ = np.floor(Xf / PLANK).astype(np.int64)
s_ = Xf / PLANK - pi_
off = h2(pi_, 7) * 1.3
L = 0.95
seg = np.floor((Zf + off) / L).astype(np.int64)
t_ = (Zf + off) / L - seg
bfac = 0.84 + 0.3 * h2(pi_, seg, 3)
btone = h2(pi_, seg, 5)
g1 = sample(N_MID, Xf * 900 + btone * 300, Zf * 34)
g2 = sample(N_FINE, Xf * 2600, Zf * 70)
rings = 0.5 + 0.5 * np.sin((s_ * 3.0 + g1 * 9.0 + btone * 6) * math.pi)
grain = 0.55 * rings + 0.3 * g2 + 0.15 * g1
light_w = np.array([0.86, 0.62, 0.38], np.float32)
dark_w = np.array([0.58, 0.36, 0.19], np.float32)
wood = mix(dark_w, light_w, 0.35 + 0.55 * grain) * bfac[..., None]
wood = mix(wood, wood * np.array([1.05, 0.97, 0.9], np.float32), btone)
gap_side = np.minimum(s_, 1 - s_) * PLANK
gap_end = np.minimum(t_, 1 - t_) * L
gap = np.clip(1 - (gap_side - 0.0012) / px_world, 0, 1) * 0.55 + np.clip(1 - (gap_end - 0.001) / px_world, 0, 1) * 0.5
wood *= (1 - np.clip(gap, 0, 0.8))[..., None]
wood *= (1 + 0.06 * np.exp(-((gap_side - 0.006) / 0.004) ** 2))[..., None]

# Luz del piso
d_fire = np.sqrt(Xf ** 2 + ((Zf - (ZW - 0.25)) * 1.25) ** 2)
fire_f = 1.0 / (1 + (d_fire / 0.75) ** 2)
amb_f = 0.68 + 0.12 * smooth(2.4, 4.8, Zf)
edge_v = 1 - 0.32 * smooth(0.55 * R, R, rr)
ao_wall = 1 - 0.38 * np.exp(-np.clip(ZW - Zf, 0, None) / 0.09)
floor_rgb = wood * (amb_f * edge_v * ao_wall)[..., None]
floor_rgb += wood * np.array([0.95, 0.52, 0.2], np.float32) * (fire_f * 0.95)[..., None]
# Brillo del barniz: reflejo del fuego estirado hacia la cámara
spec = np.exp(-(Xf / 0.24) ** 2) * np.exp(-((Zf - 4.15) / 0.55) ** 2) * (0.6 + 0.4 * g2)
floor_rgb += np.array([0.42, 0.24, 0.09], np.float32) * spec[..., None] * 0.55
# Luz de luna que entra por la ventana
mx_ = (WINDOW['x0'] + WINDOW['x1']) / 2
Xw = (mx_ - 500) * ZW / F
moon = np.exp(-(((Xf - Xw - (ZW - Zf) * 0.12) / 0.2) ** 4)) * smooth(ZW, ZW - 0.25, Zf) * smooth(ZW - 1.6, ZW - 0.6, Zf)
floor_rgb = floor_rgb * (1 + np.array([0.02, 0.1, 0.24], np.float32) * moon[..., None] * 0.9)

FLOOR_RGB, FLOOR_A = floor_rgb, floor_a
FLOOR_SHADOW = np.zeros((PH, PW), np.float32)   # sombras de contacto (se llenan con los objetos)

# ================================================================== CANTO DEL DISCO
thv = math.acos(R / ZC) + 0.25
top_pts, bot_pts = [], []
for k in range(201):
    th = -thv + 2 * thv * k / 200
    X, Z = R * math.sin(th), ZC - R * math.cos(th)
    top_pts.append(proj(X, 0, Z))
    bot_pts.append(proj(X, -0.12, Z))
rim_m = mask_of(lambda c: (poly(c, top_pts + bot_pts[::-1]), c.fill()))
tx = np.array([p[0] for p in top_pts])
ty = np.array([p[1] for p in top_pts])
by_ = np.array([p[1] for p in bot_pts])
o = np.argsort(tx)
top_y = np.interp(GX.ravel(), tx[o], ty[o]).reshape(GX.shape)
bot_y = np.interp(GX.ravel(), tx[o], by_[o]).reshape(GX.shape)
v = np.clip((GY - top_y) / np.maximum(bot_y - top_y, 1e-3), 0, 1)
side_g = sample(N_MID, GX * 9, v * 40 + GX * 0.3)
side = mix([0.30, 0.165, 0.085], [0.46, 0.27, 0.14], 0.4 + 0.6 * side_g)
side *= (1 - 0.45 * smooth(0.0, 1.0, np.abs(GX - 500) / 470) - 0.35 * v)[..., None]
side += np.array([0.5, 0.36, 0.22], np.float32) * np.exp(-(v / 0.06) ** 2)[..., None] * 0.35   # filo con luz
paint(side, rim_m)

# ================================================================== CHIMENEA: LADRILLO
BRICK_COLORS = np.array([
    [0.58, 0.22, 0.15], [0.50, 0.18, 0.13], [0.64, 0.28, 0.18], [0.44, 0.17, 0.13],
    [0.66, 0.32, 0.21], [0.40, 0.15, 0.12], [0.56, 0.26, 0.20], [0.52, 0.24, 0.17],
    [0.47, 0.22, 0.18], [0.60, 0.30, 0.24],
], np.float32)
MORTAR = np.array([0.70, 0.65, 0.58], np.float32)


def brick_field(gx, gy, ox, oy, bw, bh, joint, seed):
    """Aparejo a soga: devuelve color, máscara de ladrillo (vs. mortero) y bisel."""
    course = np.floor((gy - oy) / bh).astype(np.int64)
    shiftx = np.where(course % 2 == 1, bw / 2, 0)
    col = np.floor((gx - ox + shiftx) / bw).astype(np.int64)
    bxx = np.mod(gx - ox + shiftx, bw)
    byy = np.mod(gy - oy, bh)
    # Cada ladrillo con bordes un poco irregulares
    jx = joint * (0.8 + 0.5 * h2(course, col, seed))
    jy = joint * (0.8 + 0.4 * h2(course, col, seed + 1))
    dl, dr = bxx - jx, bw - bxx
    dt, db = byy - jy, bh - byy
    inner = np.minimum(np.minimum(dl, dr), np.minimum(dt, db))
    pxs = 1 / S
    bm = np.clip(inner / pxs + 0.5, 0, 1)
    idx = (h2(course, col, seed + 2) * len(BRICK_COLORS)).astype(np.int64) % len(BRICK_COLORS)
    c = BRICK_COLORS[idx]
    c = c * (0.9 + 0.2 * h2(course, col, seed + 3))[..., None]
    mott = sample(N_MID, gx * 14 + col * 37.0, gy * 14 + course * 53.0)
    speck = sample(N_FINE, gx * 40, gy * 40)
    c = c * (0.82 + 0.36 * mott)[..., None]
    c = c * (1 - 0.35 * (speck < 0.18))[..., None]
    c = mix(c, c * np.array([1.08, 1.12, 1.15], np.float32), (speck > 0.86) * 0.6)
    bevel = 1 + 0.22 * np.exp(-(np.maximum(dt, 0) / 1.1)) - 0.34 * np.exp(-(np.maximum(db, 0) / 1.4)) \
        - 0.16 * np.exp(-(np.maximum(dr, 0) / 1.2)) + 0.08 * np.exp(-(np.maximum(dl, 0) / 1.0))
    # Mortero hundido: sombra bajo el ladrillo de arriba
    mort = MORTAR * (0.78 + 0.3 * sample(N_FINE, gx * 30, gy * 30))[..., None]
    mshade = np.where(byy < jy + 0.3, 0.62 + 0.38 * np.clip(byy / np.maximum(jy, 1e-3), 0, 1), 1.0)
    mshade = mshade * np.where(bxx < jx, 0.82, 1.0)
    mort = mort * mshade[..., None]
    rgb = mix(mort, c * bevel[..., None], bm)
    return rgb, bm


bx0, by0, bx1, by1 = BREAST
bricks, _ = brick_field(GX, GY, bx0, by0, 50.0, 21.0, 2.1, 11)

# Dovelas del arco
cx, cy, rx, ry = ARCH['cx'], ARCH['cy'], ARCH['rx'], ARCH['ry']
RING = 24.0
en_in = np.sqrt(((GX - cx) / rx) ** 2 + ((GY - cy) / ry) ** 2)
en_out = np.sqrt(((GX - cx) / (rx + RING)) ** 2 + ((GY - cy) / (ry + RING)) ** 2)
ring_m = ((en_in >= 1) & (en_out <= 1) & (GY <= cy + 0.5)).astype(np.float32)
phi = np.arctan2(-(GY - cy) / (ry + RING / 2), (GX - cx) / (rx + RING / 2))
NV = 17
k_v = np.floor(np.clip(phi, 0, math.pi) / (math.pi / NV)).astype(np.int64)
frac = np.clip(phi, 0, math.pi) / (math.pi / NV) - k_v
arc_px = (math.pi / NV) * ((rx + ry) / 2 + RING / 2)
d_side = np.minimum(frac, 1 - frac) * arc_px
d_in = (en_in - 1) * ry
d_out = (1 - en_out) * (ry + RING)
inner_v = np.minimum(d_side - 1.3, np.minimum(d_in - 1.2, d_out - 1.2))
vm = np.clip(inner_v * S + 0.5, 0, 1)
vc = BRICK_COLORS[(h2(k_v, 3, 9) * 8).astype(np.int64) % 8] * (0.84 + 0.3 * sample(N_MID, GX * 14, GY * 14))[..., None]
vbev = 1 + 0.12 * np.exp(-np.maximum(d_out - 1.2, 0) / 1.2) - 0.2 * np.exp(-np.maximum(d_in - 1.2, 0) / 1.4)
vring = mix(MORTAR * 0.8, vc * vbev[..., None], vm)
bricks = mix(bricks, vring, ring_m)

# Luz sobre el ladrillo: sombra bajo la repisa, oclusión en las orillas, brillo del fuego
under_mantel = 1 - 0.45 * np.exp(-np.clip(GY - by0, 0, None) / 16)
edges = 1 - 0.25 * np.exp(-np.minimum(GX - bx0, bx1 - GX).clip(0) / 9)
fire_b = np.exp(-(((GX - 500) / 150) ** 2 + ((GY - 440) / 110) ** 2))
soot_arch = np.exp(-(((GX - 500) / 85) ** 2)) * smooth(cy - ry - RING - 40, cy - ry, GY) * (GY < cy) * 0.55
bricks = bricks * (under_mantel * edges * 0.9 * (1 - soot_arch))[..., None]
bricks += bricks * np.array([0.95, 0.5, 0.16], np.float32) * (fire_b * 1.0)[..., None]

opening_m = mask_of(lambda c: (
    c.save(), c.translate(cx, cy), c.scale(rx, ry), c.arc(0, 0, 1, math.pi, 2 * math.pi), c.restore(),
    c.line_to(cx + rx, ARCH['bottom']), c.line_to(cx - rx, ARCH['bottom']), c.close_path(), c.fill()))

# ================================================================== INTERIOR DEL HOGAR
B = BACK
fb_soot = lambda y, top, bot: np.clip((y - top) / (bot - top), 0, 1)
back_rgb, _ = brick_field(GX, GY, B['x0'], B['bottom'], 30.0, 13.0, 1.6, 21)
back_rgb = back_rgb * np.array([1.05, 1.15, 1.25], np.float32)   # ladrillo refractario más claro
soot = fb_soot(GY, B['top'], B['bottom'])
back_rgb = back_rgb * (0.12 + 0.48 * soot ** 1.6)[..., None]
glow_in = np.exp(-(((GX - 500) / 62) ** 2 + ((GY - 462) / 40) ** 2))
back_rgb += np.array([1.0, 0.55, 0.18], np.float32) * glow_in[..., None] * 0.55
back_m = mask_of(lambda c: (
    c.save(), c.translate(500, B['spring']), c.scale((B['x1'] - B['x0']) / 2, B['spring'] - B['top']),
    c.arc(0, 0, 1, math.pi, 2 * math.pi), c.restore(),
    c.line_to(B['x1'], B['bottom']), c.line_to(B['x0'], B['bottom']), c.close_path(), c.fill()))

fx0, fx1, fb = cx - rx, cx + rx, ARCH['bottom']
left_wall = [(fx0, cy), (fx0, fb), (B['x0'], B['bottom']), (B['x0'], B['spring'])]
right_wall = [(fx1, cy), (fx1, fb), (B['x1'], B['bottom']), (B['x1'], B['spring'])]
floor_fb = [(fx0, fb), (fx1, fb), (B['x1'], B['bottom']), (B['x0'], B['bottom'])]


def side_wall_rgb(left):
    xa, xb = (fx0, B['x0']) if left else (fx1, B['x1'])
    u = np.clip((GX - xa) / (xb - xa), 0, 1)
    bot = fb + u * (B['bottom'] - fb)
    top = cy + u * (B['spring'] - cy)
    vv = np.clip((bot - GY) / np.maximum(bot - top, 1e-3), 0, 1.4)
    course = vv * 8
    cfrac = np.mod(course, 1)
    jl = np.mod(u * 3 + np.floor(course) * 0.5, 1)
    mort = (np.minimum(cfrac, 1 - cfrac) < 0.07) | (np.minimum(jl, 1 - jl) < 0.04)
    c = np.array([0.55, 0.38, 0.27], np.float32) * (0.8 + 0.4 * sample(N_MID, GX * 20, GY * 20))[..., None]
    c = np.where(mort[..., None], c * 0.55, c)
    c = c * (0.1 + 0.42 * (1 - np.clip(vv, 0, 1)) ** 1.3)[..., None] * (0.7 + 0.3 * u)[..., None]
    c += np.array([1.0, 0.5, 0.15], np.float32) * (np.exp(-((vv - 0.05) / 0.35) ** 2) * (0.25 + 0.4 * u))[..., None] * 0.6
    return c


# Garganta (hollín) primero, luego fondo, paredes laterales y piso del hogar
interior = np.array([0.05, 0.03, 0.025], np.float32) + np.array([0.25, 0.1, 0.03], np.float32) * smooth(340, 400, GY)[..., None]
interior = mix(interior, back_rgb, back_m)
interior = mix(interior, side_wall_rgb(True), mask_of(lambda c: (poly(c, left_wall), c.fill())))
interior = mix(interior, side_wall_rgb(False), mask_of(lambda c: (poly(c, right_wall), c.fill())))
ash_u = sample(N_FINE, GX * 25, GY * 60)
ash = mix([0.16, 0.13, 0.12], [0.42, 0.38, 0.35], ash_u)
embers = smooth(0.7, 0.9, sample(N_MID, GX * 30, GY * 70)) * np.exp(-((GX - 500) / 70) ** 2)
ash = mix(ash, [1.0, 0.45, 0.1], embers * 0.85)
ash += np.array([0.9, 0.45, 0.12], np.float32) * np.exp(-(((GX - 500) / 75) ** 2 + ((GY - 474) / 10) ** 2))[..., None] * 0.6
interior = mix(interior, ash, mask_of(lambda c: (poly(c, floor_fb), c.fill())))
# Oclusión justo dentro del borde del arco
ao_open = blur(1 - opening_m, 3.5) * opening_m
interior *= (1 - 0.75 * np.clip(ao_open * 2.2, 0, 1))[..., None]

# ================================================================== HOGAR DE PIEDRA
HX = 1.0
hz0, hz1, hh = HEARTH_Z0, ZW, 0.08
h_back = (proj(-HX, hh, hz1), proj(HX, hh, hz1))
h_front = (proj(-HX, hh, hz0), proj(HX, hh, hz0))
h_bottom = (proj(-HX, 0, hz0), proj(HX, 0, hz0))
hearth_top_pts = [h_back[0], h_back[1], h_front[1], h_front[0]]
hearth_front_pts = [h_front[0], h_front[1], h_bottom[1], h_bottom[0]]
stone_n = sample(N_MID, GX * 10, GY * 10)
veins = np.abs(np.sin(GX * 0.09 + sample(N_SMOOTH, GX * 3, GY * 3) * 14))
stone = mix([0.74, 0.70, 0.64], [0.90, 0.87, 0.82], stone_n) * (1 - 0.1 * smooth(0.06, 0.0, veins))[..., None]
stone *= (0.95 + 0.1 * sample(N_FINE, GX * 30, GY * 30))[..., None]
top_rgb = stone * 0.9
top_rgb += stone * np.array([1.0, 0.55, 0.2], np.float32) * np.exp(-(((GX - 500) / 120) ** 2 + ((GY - 484) / 14) ** 2))[..., None] * 0.9
for sx in (-0.34, 0.34):
    xb_, yb_ = proj(sx, hh, hz1)
    xf_, yf_ = proj(sx, hh, hz0)
    jm = mask_of(lambda c, a=(xb_, yb_, xf_, yf_): (c.set_line_width(0.9), c.move_to(a[0], a[1]), c.line_to(a[2], a[3]), c.stroke()))
    top_rgb *= (1 - 0.35 * jm)[..., None]
front_rgb = stone * 0.66 * (1 - 0.15 * smooth(h_front[0][1], h_bottom[0][1], GY))[..., None]
front_rgb += stone * np.array([0.6, 0.3, 0.1], np.float32) * np.exp(-((GX - 500) / 160) ** 2)[..., None] * 0.25
front_rgb *= (1 + 0.22 * np.exp(-np.clip(GY - h_front[0][1], 0, None) / 1.2))[..., None]   # filo con luz
HEARTH_TOP_M = mask_of(lambda c: (poly(c, hearth_top_pts), c.fill()))
HEARTH_FRONT_M = mask_of(lambda c: (poly(c, hearth_front_pts), c.fill()))

# ================================================================== REPISA
mx0, my0, mx1, my1 = MANTEL
mantel_g = sample(N_MID, GX * 3, GY * 70) * 0.6 + sample(N_FINE, GX * 6, GY * 160) * 0.4
mantel_rings = 0.5 + 0.5 * np.sin(GY * 1.7 + mantel_g * 12)
mantel_rgb = mix([0.24, 0.13, 0.07], [0.46, 0.27, 0.15], 0.3 + 0.5 * mantel_rings * mantel_g + 0.2 * mantel_g)
inside, prof = molding(my0, my1, [(0, 1.25), (0.1, 1.15), (0.16, 0.8), (0.3, 1.0), (0.85, 0.92), (0.9, 1.2), (1, 0.7)])
mantel_rgb *= np.where(inside, prof, 1)[..., None]
mantel_rgb *= (1 - 0.25 * smooth(200, 0, np.minimum(GX - mx0, mx1 - GX)) * 0)[..., None]
mantel_rgb += mantel_rgb * np.array([0.6, 0.3, 0.1], np.float32) * np.exp(-((GX - 500) / 260) ** 2)[..., None] * 0.18
under_pts = [(mx0, my1), (mx1, my1), (mx1 - 9, my1 + 6), (mx0 + 9, my1 + 6)]
under_rgb = np.array([0.16, 0.08, 0.04], np.float32) + np.array([0.5, 0.2, 0.05], np.float32) * np.exp(-((GX - 500) / 120) ** 2)[..., None]
MANTEL_M = mask_of(lambda c: (c.rectangle(mx0, my0, mx1 - mx0, my1 - my0), c.fill()))
UNDER_M = mask_of(lambda c: (poly(c, under_pts), c.fill()))


def corbel(c, x, flip):
    s_ = -1 if flip else 1
    c.move_to(x, my1)
    c.line_to(x + s_ * 22, my1)
    c.curve_to(x + s_ * 22, my1 + 14, x + s_ * 6, my1 + 12, x + s_ * 8, my1 + 26)
    c.curve_to(x + s_ * 9, my1 + 34, x + s_ * 2, my1 + 40, x, my1 + 40)
    c.close_path()


CORBEL_M = mask_of(lambda c: (corbel(c, mx0 + 8, False), c.fill(), corbel(c, mx1 - 8, True), c.fill()))
corbel_rgb = mantel_rgb * (0.85 + 0.25 * smooth(mx0 + 8, mx0 + 30, GX))[..., None]

# ================================================================== VENTANA (marco; el vidrio lo pinta el SVG)
WX0, WY0, WX1, WY1 = WINDOW['x0'], WINDOW['y0'], WINDOW['x1'], WINDOW['y1']
GLASS['x1'] = WX1   # la jamba derecha no se ve desde la cámara


def window_layer(c):
    # Sombra interior y jambas
    poly(c, [(WX0, WY0), (WX1, WY0), (WX1, GLASS['y0']), (GLASS['x0'], GLASS['y0'])])
    g = cairo.LinearGradient(0, WY0, 0, GLASS['y0']); g.add_color_stop_rgb(0, 0.62, 0.6, 0.58); g.add_color_stop_rgb(1, 0.78, 0.76, 0.72)
    c.set_source(g); c.fill()
    poly(c, [(WX0, WY0), (GLASS['x0'], GLASS['y0']), (GLASS['x0'], GLASS['y1']), (WX0, WY1)])
    g = cairo.LinearGradient(WX0, 0, GLASS['x0'], 0); g.add_color_stop_rgb(0, 0.92, 0.9, 0.86); g.add_color_stop_rgb(1, 0.8, 0.8, 0.82)
    c.set_source(g); c.fill()
    poly(c, [(WX0, WY1), (GLASS['x0'], GLASS['y1']), (WX1, GLASS['y1']), (WX1, WY1)])
    c.set_source_rgb(0.9, 0.9, 0.92); c.fill()
    # Moldura exterior con perfil
    for (ox, oy, ow, oh) in [(WX0 - 13, WY0 - 13, 13, WY1 - WY0 + 13), (WX1, WY0 - 13, 13, WY1 - WY0 + 13), (WX0 - 13, WY0 - 13, WX1 - WX0 + 26, 13)]:
        vertical = oh > ow
        g = cairo.LinearGradient(ox, oy, ox + (ow if vertical else 0), oy + (0 if vertical else oh))
        for t, v in [(0, 0.86), (0.2, 1.0), (0.55, 0.95), (0.75, 0.84), (0.85, 0.97), (1, 0.82)]:
            g.add_color_stop_rgb(t, 0.96 * v, 0.945 * v, 0.91 * v)
        c.rectangle(ox, oy, ow, oh); c.set_source(g); c.fill()
    # Repisa de la ventana (antepecho) y faldón
    poly(c, [(WX0 - 20, WY1), (WX1 + 20, WY1), (WX1 + 24, WY1 + 6), (WX0 - 24, WY1 + 6)])
    c.set_source_rgb(0.99, 0.98, 0.95); c.fill()
    g = cairo.LinearGradient(0, WY1 + 6, 0, WY1 + 13); g.add_color_stop_rgb(0, 0.9, 0.88, 0.84); g.add_color_stop_rgb(1, 0.74, 0.72, 0.68)
    c.rectangle(WX0 - 24, WY1 + 6, WX1 - WX0 + 48, 7); c.set_source(g); c.fill()
    g = cairo.LinearGradient(0, WY1 + 13, 0, WY1 + 26); g.add_color_stop_rgb(0, 0.8, 0.78, 0.74); g.add_color_stop_rgb(1, 0.93, 0.91, 0.87)
    c.rectangle(WX0 - 8, WY1 + 13, WX1 - WX0 + 16, 13); c.set_source(g); c.fill()


WIN_RGB, WIN_A = (lambda s_: from_surface(s_))(None) if False else (None, None)
surf, ctx = surface(); window_layer(ctx); WIN_RGB, WIN_A = from_surface(surf)
add_caster(WIN_A, 6, 7, 5, 0.28)

# ================================================================== CORONA Y LETRERO
WREATH = dict(cx=500, cy=102, r=44)
GREENS = [(0.07, 0.2, 0.11), (0.1, 0.27, 0.14), (0.14, 0.34, 0.17), (0.19, 0.42, 0.21), (0.26, 0.5, 0.27)]


def needle(c, x, y, ang, ln, col, w=1.7):
    c.set_source_rgba(col[0], col[1], col[2], 1)
    c.set_line_width(w)
    c.move_to(x, y)
    c.line_to(x + math.cos(ang) * ln, y + math.sin(ang) * ln)
    c.stroke()


def sphere(c, x, y, r, col, spec=0.85):
    g = cairo.RadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
    g.add_color_stop_rgb(0, min(1, col[0] * 1.6 + 0.25), min(1, col[1] * 1.6 + 0.2), min(1, col[2] * 1.6 + 0.2))
    g.add_color_stop_rgb(0.55, *col)
    g.add_color_stop_rgb(1, col[0] * 0.4, col[1] * 0.4, col[2] * 0.4)
    c.arc(x, y, r, 0, 2 * math.pi); c.set_source(g); c.fill()
    c.arc(x - r * 0.35, y - r * 0.38, r * 0.22, 0, 2 * math.pi); c.set_source_rgba(1, 1, 1, spec); c.fill()


def pinecone(c, x, y, ang, sc=1.0):
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(sc, sc)
    c.save(); c.scale(5.2, 8.5); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
    c.set_source_rgb(0.2, 0.11, 0.06); c.fill()
    for row in range(7):
        yy = -7 + row * 2.4
        wrow = 5.0 * math.sin(math.pi * (row + 0.7) / 7.4)
        n_ = 3 if row % 2 else 2
        for k in range(n_):
            xx = (k - (n_ - 1) / 2) * (wrow * 2 / max(n_, 2))
            c.save(); c.translate(xx, yy); c.scale(1.9, 1.5); c.arc(0, 0, 1, 0.1, math.pi - 0.1); c.restore()
            g = cairo.LinearGradient(0, yy - 1, 0, yy + 1.5)
            g.add_color_stop_rgb(0, 0.62, 0.4, 0.22); g.add_color_stop_rgb(1, 0.3, 0.17, 0.08)
            c.set_source(g); c.fill()
    c.restore()


def bow(c, x, y, s_=1.0):
    c.save(); c.translate(x, y); c.scale(s_, s_)
    red_hi, red, red_lo = (0.9, 0.18, 0.2), (0.72, 0.07, 0.11), (0.42, 0.02, 0.05)
    for sgn in (-1, 1):
        # cola
        c.move_to(sgn * 3, 2); c.curve_to(sgn * 7, 9, sgn * 10, 16, sgn * 14, 24); c.line_to(sgn * 8, 22); c.line_to(sgn * 6, 28)
        c.curve_to(sgn * 4, 18, sgn * 1, 10, 0, 4); c.close_path()
        g = cairo.LinearGradient(0, 0, sgn * 12, 26); g.add_color_stop_rgb(0, *red); g.add_color_stop_rgb(1, *red_lo)
        c.set_source(g); c.fill()
        # lazo
        c.move_to(0, 0); c.curve_to(sgn * 10, -20, sgn * 36, -16, sgn * 32, 0); c.curve_to(sgn * 30, 12, sgn * 12, 10, 0, 0); c.close_path()
        g = cairo.LinearGradient(0, -16, 0, 10); g.add_color_stop_rgb(0, *red_hi); g.add_color_stop_rgb(0.5, *red); g.add_color_stop_rgb(1, *red_lo)
        c.set_source(g); c.fill()
        c.move_to(sgn * 6, -2); c.curve_to(sgn * 14, -12, sgn * 26, -10, sgn * 28, -2); c.set_source_rgba(1, 0.6, 0.6, 0.35); c.set_line_width(1.2); c.stroke()
    c.save(); c.scale(1.2, 1.0); c.arc(0, 0, 6.5, 0, 2 * math.pi); c.restore()
    g = cairo.RadialGradient(-2, -2, 1, 0, 0, 7); g.add_color_stop_rgb(0, *red_hi); g.add_color_stop_rgb(1, *red_lo)
    c.set_source(g); c.fill()
    c.restore()


def wreath_layer(c):
    cx_, cy_, r_ = WREATH['cx'], WREATH['cy'], WREATH['r']
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.arc(cx_, cy_, r_, 0, 2 * math.pi); c.set_source_rgb(0.05, 0.15, 0.08); c.set_line_width(24); c.stroke()
    rr_ = np.random.default_rng(4)
    items = []
    for _ in range(3400):
        a = rr_.uniform(0, 2 * math.pi)
        d = rr_.normal(0, 6.5)
        rad = r_ + np.clip(d, -15, 15)
        x, y = cx_ + math.cos(a) * rad, cy_ + math.sin(a) * rad
        ang = a + math.pi / 2 + rr_.normal(0, 0.9) + (0 if rr_.random() < 0.5 else math.pi)
        lit = 0.5 - 0.35 * math.sin(a + 0.7) + (d / 15) * 0.15 + rr_.normal(0, 0.18)
        depth = -abs(d) + rr_.normal(0, 3)
        items.append((depth, x, y, ang, rr_.uniform(5, 10), lit))
    items.sort()
    for depth, x, y, ang, ln, lit in items:
        k = int(np.clip(lit * 5, 0, 4))
        needle(c, x, y, ang, ln, GREENS[k], 1.6)
    for a in [0.6, 1.5, 2.35, 3.3, 4.25, 5.2]:
        pinecone(c, cx_ + math.cos(a) * (r_ + 4), cy_ + math.sin(a) * (r_ + 4), a + 1.2, 0.9)
    for a in [0.15, 0.95, 1.95, 2.8, 3.75, 4.7, 5.6]:
        for j in range(3):
            sphere(c, cx_ + math.cos(a) * (r_ - 3) + (j - 1) * 4.2, cy_ + math.sin(a) * (r_ - 3) + (j % 2) * 3.5, 3.4, (0.72, 0.05, 0.09))
    bow(c, cx_, cy_ + r_ + 2, 0.95)


surf, ctx = surface(); wreath_layer(ctx); WREATH_RGB, WREATH_A = from_surface(surf)
add_caster(WREATH_A, 6, 9, 5, 0.4)

PLAQUE = (447, 168, 553, 210)


def plaque_layer(c):
    x0_, y0_, x1_, y1_ = PLAQUE
    g = cairo.LinearGradient(0, y0_, 0, y1_); g.add_color_stop_rgb(0, 0.42, 0.24, 0.13); g.add_color_stop_rgb(1, 0.22, 0.12, 0.06)
    c.rectangle(x0_, y0_, x1_ - x0_, y1_ - y0_); c.set_source(g); c.fill()
    c.rectangle(x0_ + 1, y0_ + 1, x1_ - x0_ - 2, 2); c.set_source_rgba(1, 0.8, 0.6, 0.25); c.fill()
    g = cairo.LinearGradient(0, y0_ + 6, 0, y1_ - 6); g.add_color_stop_rgb(0, 0.98, 0.96, 0.91); g.add_color_stop_rgb(1, 0.9, 0.87, 0.8)
    c.rectangle(x0_ + 6, y0_ + 6, x1_ - x0_ - 12, y1_ - y0_ - 12); c.set_source(g); c.fill()
    c.rectangle(x0_ + 6, y0_ + 6, x1_ - x0_ - 12, 2); c.set_source_rgba(0, 0, 0, 0.18); c.fill()


surf, ctx = surface(); plaque_layer(ctx); PLAQUE_RGB, PLAQUE_A = from_surface(surf)
add_caster(PLAQUE_A, 5, 7, 4, 0.38)

# ================================================================== GUIRNALDA
garland_bulbs = []


def garland_path_pts():
    pts = []
    for k in range(0, 121):
        t = k / 120
        x = mx0 - 8 + t * (mx1 - mx0 + 16)
        y = my0 - 2 + math.sin(t * math.pi * 3) * 1.5
        pts.append((x, y, 0))
    for side in (-1, 1):
        for k in range(0, 61):
            t = k / 60
            x = (mx0 + 2 if side < 0 else mx1 - 2) + side * (math.sin(t * math.pi) * 10 + t * 4)
            y = my0 + 4 + t * 150
            pts.append((x, y, 1 - t * 0.55))
    return pts


def garland_layer(c):
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    rr_ = np.random.default_rng(8)
    pts = garland_path_pts()
    items = []
    for (x, y, thin) in pts:
        thick = 13 if thin == 0 else 10 * max(thin, 0.5)
        for _ in range(48 if thin == 0 else 30):
            ox, oy = np.clip(rr_.normal(0, thick * 0.42), -thick, thick), np.clip(rr_.normal(0, thick * 0.38), -thick, thick)
            ang = math.atan2(oy, ox) + rr_.normal(0, 0.7)
            lit = 0.55 - oy / thick * 0.55 + rr_.normal(0, 0.18) - 0.15 * (1 - math.hypot(ox, oy) / thick)
            items.append((math.hypot(ox, oy) * -1 + rr_.normal(0, 3), x + ox, y + oy - (4 if thin == 0 else 0), ang, rr_.uniform(4.5, 8), lit))
    # base oscura para dar volumen
    c.set_source_rgb(0.04, 0.13, 0.07)
    for (x, y, thin) in pts:
        c.arc(x, y - (4 if thin == 0 else 0), 11 if thin == 0 else 7.5, 0, 2 * math.pi); c.fill()
    items.sort()
    for depth, x, y, ang, ln, lit in items:
        needle(c, x, y, ang, ln, GREENS[int(np.clip(lit * 5, 0, 4))], 1.6)
    for x in [302, 352, 418, 470, 534, 590, 648, 700]:
        pinecone(c, x + rr_.normal(0, 4), my0 - 4 + rr_.normal(0, 2), rr_.uniform(-0.6, 0.6), 0.85)
    for x in [326, 392, 446, 512, 566, 622, 676]:
        for j in range(3):
            sphere(c, x + (j - 1) * 4 + rr_.normal(0, 1), my0 - 1 + (j % 2) * 3 + rr_.normal(0, 1), 3.2, (0.72, 0.05, 0.09))
    for side in (-1, 1):
        sphere(c, (mx0 - 4 if side < 0 else mx1 + 4), my0 + 70, 6, (0.78, 0.58, 0.16), 0.9)
        sphere(c, (mx0 + 4 if side < 0 else mx1 - 4), my0 + 118, 5, (0.7, 0.06, 0.1), 0.9)
    # Foquitos: posiciones para el SVG (encima de la guirnalda)
    for k in range(24):
        t = k / 23
        x = mx0 + 4 + t * (mx1 - mx0 - 8)
        y = my0 - 4 + math.sin(t * math.pi * 3) * 1.5 + (3 if k % 2 else -1)
        garland_bulbs.append((round(x, 1), round(y, 1)))
    for side in (-1, 1):
        for k in range(1, 6):
            t = k / 6
            x = (mx0 + 2 if side < 0 else mx1 - 2) + side * (math.sin(t * math.pi) * 10 + t * 4)
            garland_bulbs.append((round(x, 1), round(my0 + 4 + t * 150, 1)))


surf, ctx = surface(); garland_layer(ctx); GARL_RGB, GARL_A = from_surface(surf)
add_caster(GARL_A, 4, 8, 5, 0.36)

# ================================================================== ÁRBOL, REGALOS Y NOCHEBUENAS
TREE = dict(X=1.62, Z=5.0, h=1.62, r=0.44, base=0.16)
tree_lights = []


def tree_layer(c):
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    rr_ = np.random.default_rng(12)
    X0, Z0 = TREE['X'], TREE['Z']
    # tronco
    xa, ya = proj(X0, 0.0, Z0); xb, yb = proj(X0, 0.3, Z0)
    c.rectangle(xa - 7, yb, 14, ya - yb); c.set_source_rgb(0.3, 0.18, 0.1); c.fill()
    Lx, Ly, Lz = -0.55, 0.55, -0.62
    nl = math.sqrt(Lx * Lx + Ly * Ly + Lz * Lz)
    TIERS = 10
    hb, ht = TREE['base'], TREE['h'] - 0.08
    # Silueta oscura (relleno de fondo para que no se vea a través)
    for k in range(TIERS):
        top_h = hb + (ht - hb) * (1 - k / TIERS) ** 1.0
        bot_h = top_h - (ht - hb) / TIERS * 1.7
        rad = TREE['r'] * (k + 1) / TIERS + 0.02
        xa, ya = proj(X0, top_h - 0.03, Z0)
        xl, yl = proj(X0 - rad, bot_h, Z0)
        xr, yr = proj(X0 + rad, bot_h, Z0)
        poly(c, [(xa, ya), (xr, yr), (xa, yl + 4), (xl, yl)])
        c.set_source_rgb(0.03, 0.1, 0.05); c.fill()
    items = []
    for _ in range(6200):
        k = int(min(TIERS - 1, (rr_.random() ** 0.72) * TIERS))
        top_h = hb + (ht - hb) * (1 - k / TIERS)
        rad_t = TREE['r'] * (k + 1) / TIERS + 0.02
        q = 0.25 + 0.75 * rr_.random() ** 0.6            # 0 tronco -> 1 punta de la rama
        th = rr_.uniform(-math.pi, math.pi)
        droop = (ht - hb) / TIERS * 1.55 * q ** 1.6
        rad = rad_t * q
        X = X0 + rad * math.sin(th)
        Z = Z0 - rad * math.cos(th)
        y_ = top_h - droop + rr_.normal(0, 0.01)
        x, y = proj(X, y_, Z)
        nx, ny, nz = math.sin(th) * 0.8, 0.55, -math.cos(th) * 0.8
        diff = max(0.0, (nx * Lx + ny * Ly + nz * Lz) / nl)
        lit = 0.08 + 0.8 * diff * q ** 1.4 + rr_.normal(0, 0.07) + 0.08 * (k / TIERS)
        if math.cos(th) < 0:
            lit *= 0.55
        out = math.atan2(0.45 + 0.4 * q, math.sin(th) * 1.2 + rr_.normal(0, 0.2))
        items.append((-Z, x, y, out, lit, q))
    items.sort()
    for negz, x, y, out, lit, q in items:
        col = GREENS[int(np.clip(lit * 5, 0, 4))]
        for j in range(6):
            ang = out + rr_.normal(0, 0.5)
            needle(c, x + rr_.normal(0, 1.1), y + rr_.normal(0, 1.1), ang, rr_.uniform(4.5, 8.5) * (0.75 + 0.25 * q), col, 1.45)
    # Guirnalda de cuentas doradas (espiral, solo el frente)
    for turn in np.linspace(0, 1, 600):
        hgt = TREE['base'] + 0.1 + turn * (TREE['h'] - 0.4)
        frac = (hgt - TREE['base']) / (TREE['h'] - TREE['base'])
        rad = TREE['r'] * (1 - frac) ** 0.95 + 0.03
        th = turn * math.pi * 2 * 4.2
        if math.cos(th) < 0.15:
            continue
        x, y = proj(X0 + rad * math.sin(th), hgt - 0.05 * math.cos(th * 0.5), Z0 - rad * math.cos(th))
        c.arc(x, y, 1.05, 0, 2 * math.pi); c.set_source_rgba(0.92, 0.76, 0.36, 0.85); c.fill()
    # Esferas
    cols = [(0.78, 0.6, 0.15), (0.72, 0.06, 0.1), (0.15, 0.32, 0.72), (0.75, 0.75, 0.78), (0.72, 0.06, 0.1), (0.78, 0.6, 0.15)]
    orn = []
    for k in range(22):
        hgt = TREE['base'] + 0.12 + (TREE['h'] - 0.5) * ((k * 0.618) % 1)
        frac = (hgt - TREE['base']) / (TREE['h'] - TREE['base'])
        rad = TREE['r'] * (1 - frac) ** 0.95
        th = ((k * 2.39996) % (math.pi * 1.4)) - math.pi * 0.7
        orn.append((-(Z0 - rad * math.cos(th)), *proj(X0 + rad * math.sin(th), hgt - 0.05, Z0 - rad * math.cos(th)), cols[k % len(cols)]))
    for _, x, y, col in sorted(orn):
        c.move_to(x, y - 5); c.line_to(x, y - 9); c.set_source_rgba(0.8, 0.7, 0.4, 0.8); c.set_line_width(0.8); c.stroke()
        sphere(c, x, y, 5.6, col)
    # Luces (las pinta el SVG)
    for k in range(34):
        hgt = TREE['base'] + 0.08 + (TREE['h'] - 0.35) * ((k * 0.381966) % 1)
        frac = (hgt - TREE['base']) / (TREE['h'] - TREE['base'])
        rad = TREE['r'] * (1 - frac) ** 0.95
        th = ((k * 1.7) % (math.pi * 1.5)) - math.pi * 0.75
        x, y = proj(X0 + rad * 0.95 * math.sin(th), hgt - 0.03, Z0 - rad * math.cos(th))
        tree_lights.append((round(x, 1), round(y, 1)))
    # Estrella facetada
    sx, sy = proj(X0, TREE['h'] + 0.05, Z0)
    for i in range(5):
        a0 = -math.pi / 2 + i * 2 * math.pi / 5
        a1 = a0 + math.pi / 5
        a_1 = a0 - math.pi / 5
        tip = (sx + math.cos(a0) * 17, sy + math.sin(a0) * 17)
        for (an, shade_) in [(a1, 1.0), (a_1, 0.72)]:
            poly(c, [(sx, sy), tip, (sx + math.cos(an) * 7, sy + math.sin(an) * 7)])
            c.set_source_rgb(0.98 * shade_, 0.8 * shade_, 0.28 * shade_); c.fill()
    return (round(sx, 1), round(sy, 1))


def gift(c, X, Z, w, d, h, col, ribbon, pattern=None):
    corners = lambda yy: [proj(X - w / 2, yy, Z - d / 2), proj(X + w / 2, yy, Z - d / 2), proj(X + w / 2, yy, Z + d / 2), proj(X - w / 2, yy, Z + d / 2)]
    top, bot = corners(h), corners(0)
    face_front = [top[0], top[1], bot[1], bot[0]]
    side_vis = (X > 0)
    face_side = [top[0], top[3], bot[3], bot[0]] if side_vis else [top[1], top[2], bot[2], bot[1]]
    for pts_, k in [(face_side, 0.62), (face_front, 0.85), (top, 1.08)]:
        poly(c, pts_); c.set_source_rgb(*(min(1, v * k) for v in col)); c.fill()
        if pattern == 'dots':
            c.save(); poly(c, pts_); c.clip()
            xs_ = [p[0] for p in pts_]; ys_ = [p[1] for p in pts_]
            for yy in np.arange(min(ys_), max(ys_), 7):
                for xx in np.arange(min(xs_), max(xs_), 7):
                    c.arc(xx + (3.5 if int(yy) % 14 < 7 else 0), yy, 1.3, 0, 2 * math.pi)
            c.set_source_rgba(1, 1, 1, 0.75 * k); c.fill(); c.restore()
        if pattern == 'stripes':
            c.save(); poly(c, pts_); c.clip()
            xs_ = [p[0] for p in pts_]; ys_ = [p[1] for p in pts_]
            for xx in np.arange(min(xs_) - 40, max(xs_) + 40, 8):
                c.move_to(xx, min(ys_)); c.line_to(xx + 30, max(ys_))
            c.set_source_rgba(1, 1, 1, 0.55 * k); c.set_line_width(2.5); c.stroke(); c.restore()
    # listón
    rc = ribbon
    for (pa, pb, k) in [((top[0], top[1]), (bot[0], bot[1]), 0.85)]:
        mxa = ((pa[0][0] + pa[1][0]) / 2, (pa[0][1] + pa[1][1]) / 2)
        mxb = ((pb[0][0] + pb[1][0]) / 2, (pb[0][1] + pb[1][1]) / 2)
        c.move_to(*mxa); c.line_to(*mxb); c.set_source_rgb(*(v * k for v in rc)); c.set_line_width(4); c.stroke()
    m01 = ((top[0][0] + top[1][0]) / 2, (top[0][1] + top[1][1]) / 2); m23 = ((top[2][0] + top[3][0]) / 2, (top[2][1] + top[3][1]) / 2)
    m03 = ((top[0][0] + top[3][0]) / 2, (top[0][1] + top[3][1]) / 2); m12 = ((top[1][0] + top[2][0]) / 2, (top[1][1] + top[2][1]) / 2)
    c.set_line_width(4); c.set_source_rgb(*(min(1, v * 1.08) for v in rc))
    c.move_to(*m01); c.line_to(*m23); c.stroke(); c.move_to(*m03); c.line_to(*m12); c.stroke()
    cxx = (m01[0] + m23[0]) / 2; cyy = (m01[1] + m23[1]) / 2
    for sgn in (-1, 1):
        c.move_to(cxx, cyy); c.curve_to(cxx + sgn * 6, cyy - 12, cxx + sgn * 16, cyy - 8, cxx + sgn * 12, cyy); c.close_path()
        c.set_source_rgb(*(v * 0.95 for v in rc)); c.fill()
    c.arc(cxx, cyy - 1, 2.6, 0, 2 * math.pi); c.set_source_rgb(*rc); c.fill()


PLANTS = [dict(X=-1.30, Z=4.80), dict(X=1.27, Z=4.80)]


def plant(c, X, Z):
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    rt, rb, ph = 0.165, 0.12, 0.25
    xt, yt = proj(X, ph, Z); xb_, yb_ = proj(X, 0, Z)
    rxt = F * rt / Z; rxb = F * rb / Z
    ryt = abs(proj(X, ph, Z - rt)[1] - proj(X, ph, Z + rt)[1]) / 2
    ryb = abs(proj(X, 0, Z - rb)[1] - proj(X, 0, Z + rb)[1]) / 2
    # cuerpo de la maceta
    c.move_to(xt - rxt, yt); c.line_to(xb_ - rxb, yb_)
    c.save(); c.translate(xb_, yb_); c.scale(rxb, ryb); c.arc_negative(0, 0, 1, math.pi, 0); c.restore()
    c.line_to(xt + rxt, yt); c.close_path()
    g = cairo.LinearGradient(xt - rxt, 0, xt + rxt, 0)
    for t, k in [(0, 0.45), (0.25, 0.85), (0.45, 1.0), (0.7, 0.88), (0.92, 0.7), (1, 0.58)]:
        warm = 1.08 if (X < 0 and t > 0.6) or (X > 0 and t < 0.4) else 1.0
        g.add_color_stop_rgb(t, min(1, 0.76 * k * warm), 0.4 * k, 0.24 * k)
    c.set_source(g); c.fill()
    # banda del borde
    bh_ = F * 0.05 / Z
    c.save(); c.translate(xt, yt + bh_); c.scale(rxt * 1.06, ryt); c.arc(0, 0, 1, 0, math.pi); c.restore()
    c.line_to(xt - rxt * 1.06, yt); c.save(); c.translate(xt, yt); c.scale(rxt * 1.06, ryt); c.arc(0, 0, 1, math.pi, 0); c.restore(); c.close_path()
    g = cairo.LinearGradient(xt - rxt, 0, xt + rxt, 0)
    for t, k in [(0, 0.5), (0.3, 0.95), (0.5, 1.08), (0.75, 0.9), (1, 0.6)]:
        g.add_color_stop_rgb(t, min(1, 0.82 * k), 0.45 * k, 0.27 * k)
    c.set_source(g); c.fill()
    c.save(); c.translate(xt, yt); c.scale(rxt * 1.06, ryt * 1.05); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
    c.set_source_rgb(0.62, 0.34, 0.2); c.fill()
    c.save(); c.translate(xt, yt + 0.5); c.scale(rxt * 0.9, ryt * 0.85); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
    c.set_source_rgb(0.16, 0.1, 0.06); c.fill()
    # follaje: hojas verdes atrás, brácteas rojas, centro amarillo
    fx_, fy_ = proj(X, ph + 0.11, Z)
    sc = F / Z
    rr_ = np.random.default_rng(abs(int(X * 100)) + 99)

    def leaf(a, ln, wd, col_a, col_b, tilt, vein=True):
        dx, dy = math.cos(a), math.sin(a) * tilt
        n_ = math.hypot(dx, dy); dx, dy = dx / n_, dy / n_
        tx_, ty_ = fx_ + dx * ln, fy_ + dy * ln
        px_, py_ = -dy, dx
        c.move_to(fx_, fy_)
        c.curve_to(fx_ + dx * ln * 0.3 + px_ * wd, fy_ + dy * ln * 0.3 + py_ * wd, tx_ - dx * ln * 0.25 + px_ * wd * 0.6, ty_ - dy * ln * 0.25 + py_ * wd * 0.6, tx_, ty_)
        c.curve_to(tx_ - dx * ln * 0.25 - px_ * wd * 0.6, ty_ - dy * ln * 0.25 - py_ * wd * 0.6, fx_ + dx * ln * 0.3 - px_ * wd, fy_ + dy * ln * 0.3 - py_ * wd, fx_, fy_)
        g = cairo.LinearGradient(fx_, fy_, tx_, ty_); g.add_color_stop_rgb(0, *col_a); g.add_color_stop_rgb(1, *col_b)
        c.set_source(g); c.fill()
        if vein:
            c.move_to(fx_ + dx * 2, fy_ + dy * 2); c.line_to(tx_ - dx * 3, ty_ - dy * 3)
            c.set_source_rgba(1, 0.85, 0.8, 0.28); c.set_line_width(0.7); c.stroke()

    leaves = []
    for i in range(9):
        a = i / 9 * 2 * math.pi + rr_.normal(0, 0.15)
        leaves.append((math.sin(a), 'g', a))
    for tier, (n_, ln) in enumerate([(9, 0.2), (8, 0.15), (7, 0.1)]):
        for i in range(n_):
            a = i / n_ * 2 * math.pi + tier * 0.35 + rr_.normal(0, 0.1)
            leaves.append((math.sin(a) + tier * 0.6, 'r' + str(tier), a, ln))
    leaves.sort(key=lambda t: t[0])
    for item in leaves:
        a = item[2]
        front = math.sin(a)
        if item[1] == 'g':
            k = 0.65 + 0.35 * (front + 1) / 2
            leaf(a, sc * 0.23, sc * 0.055, (0.08 * k, 0.24 * k, 0.1 * k), (0.2 * k, 0.45 * k, 0.22 * k), 0.55)
        else:
            tier = int(item[1][1])
            k = 0.62 + 0.38 * (front + 1) / 2 + tier * 0.06
            ln = item[3]
            leaf(a, sc * ln, sc * ln * 0.3, (0.5 * k, 0.02, 0.05), (min(1, 0.92 * k), 0.12 * k, 0.14 * k), 0.6 - tier * 0.08)
    for i in range(7):
        a = i / 7 * 2 * math.pi
        sphere(c, fx_ + math.cos(a) * 3.2, fy_ + math.sin(a) * 2.2, 1.7, (0.85, 0.72, 0.15), 0.6)


surf, ctx = surface()
star_pos = tree_layer(ctx)
TREE_RGB, TREE_A = from_surface(surf)
add_caster(TREE_A, 16, -4, 12, 0.3)
surf, ctx = surface()
gift(ctx, 1.56, 4.66, 0.2, 0.18, 0.15, (0.2, 0.36, 0.7), (0.95, 0.78, 0.3))
gift(ctx, 1.86, 4.72, 0.2, 0.2, 0.21, (0.72, 0.1, 0.13), (0.97, 0.94, 0.88), 'dots')
gift(ctx, 1.68, 4.5, 0.15, 0.14, 0.1, (0.14, 0.46, 0.36), (0.82, 0.18, 0.18), 'stripes')
GIFTS_RGB, GIFTS_A = from_surface(surf)
plants_layers = []
for pl in PLANTS:
    surf, ctx = surface(); plant(ctx, pl['X'], pl['Z']); prgb, pa = from_surface(surf)
    plants_layers.append((prgb, pa))
    add_caster(pa, 10 if pl['X'] < 0 else 14, -5, 10, 0.3)

# ================================================================== ALFOMBRA (en el plano del piso)
RUG = dict(x0=-0.95, x1=0.95, z0=2.68, z1=4.05)
ru = Xf - RUG['x0']
rv = Zf - RUG['z0']
in_rug = np.clip(np.minimum(np.minimum(ru, RUG['x1'] - Xf), np.minimum(rv, RUG['z1'] - Zf)) / px_world + 0.5, 0, 1) * fl
PER = 0.27
pu = np.mod(Xf + 0.0, PER) / PER
pv = np.mod(Zf + 0.07, PER) / PER


def band(p, c0, w):
    d = np.abs(np.mod(p - c0 + 0.5, 1) - 0.5) * PER
    return np.clip((w / 2 - d) / px_world + 0.5, 0, 1)


plaid = np.broadcast_to(np.array([0.68, 0.09, 0.12], np.float32), (PH, PW, 3)).copy()
dark_band = np.maximum(band(pu, 0.5, 0.09), band(pv, 0.5, 0.09))
plaid = mix(plaid, [0.42, 0.04, 0.07], dark_band * 0.75)
cross = band(pu, 0.5, 0.09) * band(pv, 0.5, 0.09)
plaid = mix(plaid, [0.3, 0.03, 0.05], cross * 0.5)
for pos, wdt, col, a_ in [(0.5, 0.018, [0.07, 0.25, 0.14], 0.95), (0.12, 0.006, [0.9, 0.74, 0.28], 0.85), (0.88, 0.006, [0.95, 0.92, 0.85], 0.7)]:
    plaid = mix(plaid, col, np.maximum(band(pu, pos, wdt), band(pv, pos, wdt)) * a_)
twill = 0.5 + 0.5 * np.sin((Xf + Zf) / 0.006)
fuzz = sample(N_FINE, GX * 40, GY * 40)
plaid *= (0.9 + 0.08 * twill + 0.08 * fuzz)[..., None]
bd = np.minimum(np.minimum(ru, RUG['x1'] - Xf), np.minimum(rv, RUG['z1'] - Zf))
border = np.clip((0.075 - bd) / px_world + 0.5, 0, 1)
plaid = mix(plaid, np.array([0.1, 0.27, 0.16], np.float32) * (0.9 + 0.15 * fuzz)[..., None], border)
stitch = np.exp(-((bd - 0.05) / 0.0035) ** 2) * (np.mod((Xf + Zf * 1.0) / 0.03, 1) < 0.55)
plaid = mix(plaid, [0.93, 0.86, 0.66], stitch * 0.8)
RUG_RGB = plaid * (amb_f * edge_v)[..., None] + plaid * np.array([0.95, 0.52, 0.2], np.float32) * (fire_f * 0.85)[..., None]
RUG_A = in_rug


def fringe_layer(c):
    rr_ = np.random.default_rng(3)
    for zedge, dz in [(RUG['z0'], -0.06), (RUG['z1'], 0.05)]:
        for X in np.arange(RUG['x0'] + 0.02, RUG['x1'] - 0.01, 0.022):
            a = proj(X, 0.002, zedge)
            b = proj(X + rr_.normal(0, 0.006), 0.0, zedge + dz * rr_.uniform(0.7, 1.1))
            c.move_to(*a); c.line_to(*b)
            c.set_source_rgba(0.93, 0.88, 0.76, 0.95); c.set_line_width(1.1); c.stroke()


surf, ctx = surface(); fringe_layer(ctx); FRINGE_RGB, FRINGE_A = from_surface(surf)

# ================================================================== MESA DE CENTRO
TABLE = dict(X=0.0, Z=3.25, r=0.36, h=0.27, t=0.035)
eye = 1 - TABLE['h']
tz = np.where(GY > YH + 1, F * eye / np.maximum(GY - YH, 1e-3), 99).astype(np.float32)
tx_ = (GX - 500) * tz / F
tr = np.sqrt((tx_ - TABLE['X']) ** 2 + (tz - TABLE['Z']) ** 2)
tpx = tz / (F * S)
TOP_A = np.clip((TABLE['r'] - tr) / tpx + 0.5, 0, 1) * (GY > YH + 1)
tg = sample(N_MID, tx_ * 60, tz * 900) * 0.5 + sample(N_FINE, tx_ * 120, tz * 2400) * 0.5
trings = 0.5 + 0.5 * np.sin(tz * 260 + tg * 9)
top_wood = mix([0.33, 0.18, 0.09], [0.58, 0.35, 0.19], 0.35 + 0.45 * trings * 0.6 + 0.3 * tg)
top_light = 0.82 + 0.2 * (1 - tr / TABLE['r'])
spec_t = np.exp(-(((tx_ + 0.02) / 0.09) ** 2 + ((tz - 3.38) / 0.16) ** 2))
TOP_RGB = top_wood * top_light[..., None] + top_wood * np.array([0.8, 0.45, 0.18], np.float32) * 0.35 \
    + np.array([0.55, 0.36, 0.2], np.float32) * spec_t[..., None] * 0.45
TOP_RGB *= (1 - 0.35 * np.exp(-np.clip(TABLE['r'] - tr, 0, None) / 0.012))[..., None]   # canto redondeado


def table_layer(c):
    X0, Z0, r_, h_, t_ = TABLE['X'], TABLE['Z'], TABLE['r'], TABLE['h'], TABLE['t']
    legs = []
    for a in [math.pi / 4 + k * math.pi / 2 for k in range(4)]:
        lx, lz = X0 + 0.26 * math.sin(a), Z0 - 0.26 * math.cos(a)
        legs.append((-lz, lx, lz))
    for _, lx, lz in sorted(legs):
        xa, ya = proj(lx, h_ - t_, lz); xb, yb = proj(lx, 0, lz)
        wa, wb = F * 0.022 / lz, F * 0.014 / lz
        poly(c, [(xa - wa, ya), (xa + wa, ya), (xb + wb, yb), (xb - wb, yb)])
        g = cairo.LinearGradient(xa - wa, 0, xa + wa, 0)
        for t, k in [(0, 0.35), (0.35, 0.85), (0.6, 0.7), (1, 0.3)]:
            g.add_color_stop_rgb(t, 0.45 * k, 0.26 * k, 0.14 * k)
        c.set_source(g); c.fill()
    # canto de la cubierta (frente)
    top_pts_, bot_pts_ = [], []
    for k in range(121):
        th = -1.45 + 2.9 * k / 120
        top_pts_.append(proj(X0 + r_ * math.sin(th), h_, Z0 - r_ * math.cos(th)))
        bot_pts_.append(proj(X0 + r_ * math.sin(th) * 0.985, h_ - t_, Z0 - r_ * 0.985 * math.cos(th)))
    poly(c, top_pts_ + bot_pts_[::-1])
    g = cairo.LinearGradient(top_pts_[0][0], 0, top_pts_[-1][0], 0)
    for t, k in [(0, 0.35), (0.3, 0.75), (0.5, 0.9), (0.75, 0.7), (1, 0.35)]:
        g.add_color_stop_rgb(t, 0.42 * k, 0.23 * k, 0.12 * k)
    c.set_source(g); c.fill()


surf, ctx = surface(); table_layer(ctx); TABLE_RGB, TABLE_A = from_surface(surf)
table_center = proj(TABLE['X'], TABLE['h'], TABLE['Z'])
table_front = proj(TABLE['X'], TABLE['h'], TABLE['Z'] - TABLE['r'])

# ================================================================== SOMBRAS EN EL PISO Y HUELLAS
fshadow = np.zeros((PH, PW), np.float32)


def floor_blob(Xc, Zc_, rx_, rz_, strength):
    global fshadow
    d = ((Xf - Xc) / rx_) ** 2 + ((Zf - Zc_) / rz_) ** 2
    fshadow = np.maximum(fshadow, np.exp(-d * 2.2) * strength * fl)


floor_blob(0.02, 3.3, 0.42, 0.4, 0.5)                              # mesa
for pl in PLANTS:
    floor_blob(pl['X'] + 0.03, pl['Z'] + 0.03, 0.22, 0.2, 0.55)
floor_blob(TREE['X'] + 0.05, TREE['Z'] + 0.02, 0.55, 0.3, 0.5)
floor_blob(1.72, 4.62, 0.35, 0.22, 0.45)                            # regalos
floor_blob(0.0, HEARTH_Z0 - 0.02, 1.15, 0.09, 0.55)                 # frente del hogar
for (lx, lz) in [(0.18, 3.07), (-0.18, 3.07), (0.18, 3.43), (-0.18, 3.43)]:
    floor_blob(lx, lz, 0.05, 0.05, 0.4)

prints = np.zeros((PH, PW), np.float32)


def boot(px_, pz_, ang, fade):
    global prints
    ca, sa = math.cos(ang), math.sin(ang)
    lx = (Xf - px_) * ca + (Zf - pz_) * sa
    lz = -(Xf - px_) * sa + (Zf - pz_) * ca
    sole = ((lx / 0.034) ** 2 + ((lz - 0.025) / 0.055) ** 2)
    heel = ((lx / 0.029) ** 2 + ((lz + 0.055) / 0.03) ** 2)
    m = np.clip(1.2 - np.minimum(sole, heel), 0, 1) * fade
    prints = np.maximum(prints, m)


for path, sign in [([(-1.95, 2.95), (-1.1, 4.45)], -1), ([(1.95, 3.0), (1.05, 4.4)], 1)]:
    (ax_, az_), (bx_, bz_) = path
    n_ = 9
    ang = math.atan2(bx_ - ax_, bz_ - az_)
    for k in range(n_):
        t = k / (n_ - 1)
        px_ = ax_ + (bx_ - ax_) * t + math.cos(ang) * 0.06 * (1 if k % 2 else -1)
        pz_ = az_ + (bz_ - az_) * t - math.sin(ang) * 0.06 * (1 if k % 2 else -1)
        boot(px_, pz_, -ang, 0.4 + 0.5 * t)
snow_tex = 0.85 + 0.15 * sample(N_FINE, GX * 25, GY * 25)

# ================================================================== COMPOSICIÓN FINAL
P[:] = 0
A[:] = 0
paint((0.16, 0.10, 0.06), blur(shift(under, 0, 16), 16) * 0.45)
paint(WALL_RGB * (1 - np.clip(wall_casters, 0, 0.75))[..., None], wall_m)
comp_premult(WIN_RGB, WIN_A)
paint(mix(bricks, interior, opening_m), breast_m)
paint(mantel_rgb, MANTEL_M)
paint(under_rgb, UNDER_M)
paint(corbel_rgb, CORBEL_M)
comp_premult(PLAQUE_RGB, PLAQUE_A)
comp_premult(WREATH_RGB, WREATH_A)
# sombra de la guirnalda sobre la repisa y el ladrillo
shade(1 - blur(shift(GARL_A, 1, 6), 3) * 0.5, breast_m + MANTEL_M)
comp_premult(GARL_RGB, GARL_A)
floor_final = FLOOR_RGB * (1 - fshadow)[..., None]
floor_final = mix(floor_final, np.array([0.95, 0.96, 1.0], np.float32) * snow_tex[..., None], prints * 0.9)
paint(floor_final, FLOOR_A)
paint(side, rim_m)
paint(RUG_RGB * (1 - fshadow)[..., None], RUG_A)
comp_premult(FRINGE_RGB * 0.95, FRINGE_A)
paint(top_rgb, HEARTH_TOP_M)
paint(front_rgb, HEARTH_FRONT_M)
comp_premult(TREE_RGB, TREE_A)
comp_premult(GIFTS_RGB, GIFTS_A)
for prgb, pa in plants_layers:
    comp_premult(prgb, pa)
comp_premult(TABLE_RGB, TABLE_A)
paint(TOP_RGB, TOP_A)

# Gradación final: luz cálida general y viñeta suave
vig = 1 - 0.18 * smooth(0.45, 1.15, np.sqrt(((GX - 500) / 560) ** 2 + ((GY - 380) / 430) ** 2))
P *= vig[..., None]
P *= np.array([1.02, 1.0, 0.96], np.float32)


def save_rgba(path, rgbp, a, size=None, quality=86):
    rgb = np.where(a[..., None] > 1e-4, rgbp / np.maximum(a[..., None], 1e-4), 0)
    out = np.dstack([np.clip(rgb, 0, 1) * 255, np.clip(a, 0, 1) * 255]).astype(np.uint8)
    if size:
        out = cv2.resize(out, size, interpolation=cv2.INTER_AREA)
    bgra = out[..., [2, 1, 0, 3]]
    if path.endswith('.webp'):
        cv2.imwrite(path, bgra, [cv2.IMWRITE_WEBP_QUALITY, quality])
    else:
        cv2.imwrite(path, bgra)
    return out


room = save_rgba(os.path.join(OUT, 'room.webp'), P, A)
bg = np.full_like(room[..., :3], (236, 226, 208))
prev = (room[..., :3].astype(np.float32) * (room[..., 3:] / 255) + bg * (1 - room[..., 3:] / 255)).astype(np.uint8)
cv2.imwrite('/home/claude/scratch/bake.png', cv2.resize(prev, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)[..., ::-1])
cv2.imwrite('/home/claude/scratch/bake_full.png', prev[..., ::-1])

layout = dict(
    garlandBulbs=garland_bulbs, treeLights=tree_lights, star=star_pos,
    glass=GLASS, plaque=dict(x=500, y=(PLAQUE[1] + PLAQUE[3]) / 2 + 1),
    tableCenter=[round(v, 1) for v in table_center], tableFront=[round(v, 1) for v in table_front],
    firebox=dict(back=BACK, arch=ARCH),
)
with open('/home/claude/scratch/layout.json', 'w') as fh:
    json.dump(layout, fh, indent=1)
print('room.webp listo', os.path.getsize(os.path.join(OUT, 'room.webp')) // 1024, 'KB')


# ================================================================== MÁSCARAS PARA PERSONALIZAR (pared y alfombra)
def save_mask(name, m):
    m = np.clip(m, 0, 1)
    out = np.dstack([np.full_like(m, 255), np.full_like(m, 255), np.full_like(m, 255), m * 255]).astype(np.uint8)
    cv2.imwrite(os.path.join(OUT, name), out, [cv2.IMWRITE_WEBP_QUALITY, 92])


covered = np.zeros((PH, PW), np.float32)
for m_ in [WIN_A, breast_m, MANTEL_M, UNDER_M, CORBEL_M, PLAQUE_A, WREATH_A, GARL_A, TREE_A, GIFTS_A, HEARTH_TOP_M, HEARTH_FRONT_M, FLOOR_A, rim_m] + [pa for _, pa in plants_layers]:
    covered = 1 - (1 - covered) * (1 - np.clip(m_, 0, 1))
trim_rows = np.zeros((PH, PW), np.float32)
for ya, yb in [(28, 50), (402, 416), (460, 496)]:
    trim_rows = np.maximum(trim_rows, smooth(ya - 0.6, ya + 0.6, GY) * (1 - smooth(yb - 0.6, yb + 0.6, GY)))
save_mask('mask-wall.webp', wall_m * (1 - covered) * (1 - trim_rows))
redness = np.clip((plaid[..., 0] - np.maximum(plaid[..., 1], plaid[..., 2]) * 1.6) * 7, 0, 1)
rug_cover = 1 - (1 - np.clip(FRINGE_A, 0, 1)) * (1 - np.clip(TABLE_A, 0, 1)) * (1 - np.clip(TOP_A, 0, 1))
save_mask('mask-rug.webp', RUG_A * redness * (1 - rug_cover))
print('máscaras listas')

# ================================================================== TEXTURAS PARA LA CAPA SVG
def small_surface(w, h, scale):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, int(w * scale), int(h * scale))
    ctx = cairo.Context(surf)
    ctx.scale(scale, scale)
    return surf, ctx


def write_png(surf, name):
    surf.write_to_png(os.path.join(OUT, name))


def write_webp(surf, name, quality=90):
    surf.flush()
    w_, h_ = surf.get_width(), surf.get_height()
    buf = np.frombuffer(surf.get_data(), np.uint8).reshape(h_, surf.get_stride() // 4, 4)[:, :w_].astype(np.float32)
    a_ = buf[..., 3:4]
    rgb = np.where(a_ > 0, buf[..., :3] * 255 / np.maximum(a_, 1), 0)
    out = np.dstack([np.clip(rgb, 0, 255), a_]).astype(np.uint8)
    cv2.imwrite(os.path.join(OUT, name), out, [cv2.IMWRITE_WEBP_QUALITY, quality])


# --- Tejido de los calcetines (mosaico 8x8 unidades, se repite) ---
surf, c = small_surface(8, 8, 12)
for row in range(2):
    for col in range(2):
        cx_, cy_ = col * 4 + 2, row * 4 + 2
        for sgn in (-1, 1):
            c.save(); c.translate(cx_ + sgn * 0.95, cy_); c.rotate(sgn * -0.5); c.scale(0.9, 1.95)
            c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
            g = cairo.RadialGradient(cx_ + sgn * 0.8, cy_ - 0.4, 0.1, cx_ + sgn * 0.95, cy_, 1.9)
            g.add_color_stop_rgba(0, 1, 1, 1, 0.28); g.add_color_stop_rgba(0.6, 1, 1, 1, 0.06); g.add_color_stop_rgba(1, 0, 0, 0, 0.32)
            c.set_source(g); c.fill()
        c.move_to(cx_, cy_ - 2); c.line_to(cx_, cy_ + 2); c.set_source_rgba(0, 0, 0, 0.3); c.set_line_width(0.35); c.stroke()
write_png(surf, 'knit.png')

# --- Puño de peluche del calcetín (coordenadas locales -27..27, 4..36) ---
surf, c = small_surface(56, 34, 6)
c.translate(28, -4)
rr_ = np.random.default_rng(31)
c.rectangle(-25, 8, 50, 20); c.set_source_rgb(0.86, 0.84, 0.8); c.fill()
for cx_ in [-20, -10, 0, 10, 20]:
    c.arc(cx_, 28, 5.2, 0, 2 * math.pi); c.fill()
for _ in range(2600):
    x = rr_.uniform(-26, 26)
    y = rr_.uniform(7, 33)
    bump = min(5.4, abs(((x + 25) % 10) - 5))
    if y > 28 + math.sqrt(max(0, 27 - (((x + 25) % 10) - 5) ** 2)) or abs(x) > 26:
        continue
    ang = rr_.uniform(0, 2 * math.pi)
    ln = rr_.uniform(0.8, 2.2)
    light = 0.82 + 0.18 * (1 - (y - 7) / 26) + rr_.normal(0, 0.06)
    light = float(np.clip(light, 0.6, 1.0))
    c.move_to(x, y); c.curve_to(x + math.cos(ang) * ln * 0.5, y + math.sin(ang) * ln * 0.5 - 0.3, x + math.cos(ang) * ln, y + math.sin(ang) * ln, x + math.cos(ang) * ln, y + math.sin(ang) * ln)
    c.set_source_rgba(light, light * 0.985, light * 0.96, 0.9); c.set_line_width(0.55); c.stroke()
g = cairo.LinearGradient(0, 7, 0, 34)
g.add_color_stop_rgba(0, 1, 1, 1, 0.35); g.add_color_stop_rgba(0.35, 1, 1, 1, 0); g.add_color_stop_rgba(0.8, 0, 0, 0, 0.0); g.add_color_stop_rgba(1, 0, 0, 0, 0.22)
c.set_operator(cairo.OPERATOR_ATOP); c.rectangle(-28, 4, 56, 34); c.set_source(g); c.fill()
write_webp(surf, 'cuff.webp')

# --- Sombra del calcetín (silueta difuminada, coordenadas -30..70, 0..160) ---
STOCK_BODY = 'M-20 26 L 20 26 L 20 92 C 20 102 28 108 40 110 C 54 112 58 128 46 136 C 36 142 14 140 -4 132 C -18 126 -22 114 -20 100 Z'
sw, sh, ss = 110, 165, 4
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, sw * ss, sh * ss)
c = cairo.Context(surf); c.scale(ss, ss); c.translate(35, 0)
c.rectangle(-25, 8, 50, 22); c.set_source_rgba(0, 0, 0, 1); c.fill()
c.move_to(-20, 26); c.line_to(20, 26); c.line_to(20, 92); c.curve_to(20, 102, 28, 108, 40, 110); c.curve_to(54, 112, 58, 128, 46, 136)
c.curve_to(36, 142, 14, 140, -4, 132); c.curve_to(-18, 126, -22, 114, -20, 100); c.close_path(); c.fill()
surf.flush()
a = np.frombuffer(surf.get_data(), np.uint8).reshape(sh * ss, surf.get_stride() // 4, 4)[:, :sw * ss, 3].astype(np.float32) / 255
a = cv2.GaussianBlur(a, (0, 0), 4.5 * ss)
sh_img = np.zeros((sh * ss, sw * ss, 4), np.uint8)
sh_img[..., 0:3] = (18, 10, 6)
sh_img[..., 3] = np.clip(a * 0.55 * 255, 0, 255).astype(np.uint8)
cv2.imwrite(os.path.join(OUT, 'stocking-shadow.webp'), cv2.resize(sh_img, (sw * 2, sh * 2), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 90])


# --- Troncos (dos capas: atrás del fuego y enfrente), lienzo x 400..600, y 430..500 ---
LX0, LY0, LW, LH, LS = 400, 430, 200, 70, 4


def log(c, xa, ya, xb, yb, r, end_vis, seed):
    rr_ = np.random.default_rng(seed)
    ang = math.atan2(yb - ya, xb - xa)
    ln = math.hypot(xb - xa, yb - ya)
    c.save(); c.translate(xa, ya); c.rotate(ang)
    # cuerpo
    c.rectangle(0, -r, ln, 2 * r)
    g = cairo.LinearGradient(0, -r, 0, r)
    for t, col in [(0, (0.32, 0.2, 0.12)), (0.3, (0.24, 0.14, 0.08)), (0.65, (0.13, 0.07, 0.04)), (0.86, (0.5, 0.15, 0.03)), (1, (0.95, 0.42, 0.08))]:
        g.add_color_stop_rgb(t, *col)
    c.set_source(g); c.fill()
    # corteza
    for _ in range(int(ln * 1.6)):
        yy = rr_.uniform(-r * 0.9, r * 0.6)
        x0_ = rr_.uniform(0, ln - 6)
        c.move_to(x0_, yy); c.line_to(x0_ + rr_.uniform(4, 14), yy + rr_.normal(0, 0.4))
        k = rr_.uniform(0.05, 0.45)
        c.set_source_rgba(k, k * 0.6, k * 0.35, 0.8); c.set_line_width(rr_.uniform(0.5, 1.3)); c.stroke()
    # grietas encendidas abajo
    for _ in range(int(ln / 5)):
        x0_ = rr_.uniform(2, ln - 4)
        yy = rr_.uniform(r * 0.35, r * 0.95)
        c.move_to(x0_, yy); c.line_to(x0_ + rr_.uniform(2, 6), yy + rr_.normal(0, 0.6))
        c.set_source_rgba(1, rr_.uniform(0.45, 0.75), 0.1, 0.9); c.set_line_width(0.7); c.stroke()
    # tizne arriba
    c.rectangle(0, -r, ln, r * 0.5); g = cairo.LinearGradient(0, -r, 0, -r * 0.4)
    g.add_color_stop_rgba(0, 0.02, 0.01, 0.01, 0.55); g.add_color_stop_rgba(1, 0, 0, 0, 0); c.set_source(g); c.fill()
    # extremo cortado (anillos)
    if end_vis is not None:
        ex = 0 if end_vis == 'a' else ln
        c.save(); c.translate(ex, 0); c.scale(r * 0.55, r)
        c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
        g = cairo.RadialGradient(ex, 0, 0.5, ex, 0, r)
        g.add_color_stop_rgb(0, 0.78, 0.6, 0.38); g.add_color_stop_rgb(0.75, 0.6, 0.42, 0.24); g.add_color_stop_rgb(0.9, 0.25, 0.13, 0.06); g.add_color_stop_rgb(1, 0.1, 0.05, 0.02)
        c.set_source(g); c.fill()
        for rk in (0.3, 0.5, 0.7):
            c.save(); c.translate(ex, 0); c.scale(r * 0.55 * rk, r * rk); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
            c.set_source_rgba(0.42, 0.27, 0.14, 0.7); c.set_line_width(0.35); c.stroke()
    c.restore()


def coals(c):
    rr_ = np.random.default_rng(77)
    for _ in range(70):
        x = 500 + float(np.clip(rr_.normal(0, 30), -58, 58))
        y = 478 + rr_.normal(0, 3.2)
        rx_, ry_ = rr_.uniform(2, 5), rr_.uniform(1.4, 2.6)
        c.save(); c.translate(x, y); c.scale(rx_, ry_); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
        hot = rr_.random()
        g = cairo.RadialGradient(x, y - 0.5, 0.2, x, y, max(rx_, ry_))
        g.add_color_stop_rgb(0, 1, 0.75 + 0.2 * hot, 0.3); g.add_color_stop_rgb(0.6, 0.95, 0.35 + 0.2 * hot, 0.05); g.add_color_stop_rgb(1, 0.2, 0.05, 0.02)
        c.set_source(g); c.fill()


for name, draw in [
    ('logs-back.webp', lambda c: (log(c, 448, 462, 552, 459, 8.5, None, 1),)),
    ('logs-front.webp', lambda c: (coals(c), log(c, 430, 484, 556, 468, 8.5, 'a', 2), log(c, 570, 486, 446, 469, 8.0, 'a', 3))),
]:
    surf, c = small_surface(LW, LH, LS)
    c.translate(-LX0, -LY0)
    draw(c)
    write_webp(surf, name)

print('texturas listas')
