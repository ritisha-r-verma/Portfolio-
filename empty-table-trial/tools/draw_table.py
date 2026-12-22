"""Draws the empty inked table. Run from the empty-table-trial folder:  python tools/draw_table.py
Writes art/table.svg. The table colour and the main sizes are just below.

Places are given on the table itself: u runs left to right along the front edge,
v runs front to back (0, 0 is the middle), h is the height above the floor.
"""
import math, random

BLACK = "#111"; PAPER = "#fff"; COLOUR = "#989DEE"   # COLOUR is the table top
W, D, TOP = 718, 371, 320                            # table width, depth, height

# How the scene is seen: focal length, eye level on the picture, middle of the view,
# the table's distance and sideways place, and how far it is turned.
F, EYE, CX, DIST, SIDE, TURN = 1031, 240, 480, 1381, -70, 32.7
CAM = TOP + 637

rnd = random.Random(8); out = []; seen = []
co, si = math.cos(math.radians(TURN)), math.sin(math.radians(TURN))

def T(u, v, h=TOP):
    k = F / (DIST - u * si + v * co)
    return (CX + (SIDE + u * co + v * si) * k, EYE + (CAM - h) * k)

# ---------- Ink ----------
def smooth(p, closed=False, n=10):
    """A flowing curve through the points."""
    q = [p[-1]] + p + p[:2] if closed else [p[0]] + p + [p[-1]]; r = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for j in range(n):
            t = j / n
            r.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return r if closed else r + [p[-1]]

def shape(pts): return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "Z"

def fill(pts, c):
    seen.extend(pts); out.append(f'<path fill="{c}" d="{shape(pts)}"/>')

def ink(pts, w=4.6, c=BLACK, closed=False):
    """A brush line: it wavers a little and changes thickness as it goes."""
    if closed: pts = pts + [pts[0]]
    s = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        n = max(1, round(math.dist(a, b) / 11)); s += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    f1, f2, f3 = rnd.uniform(.05, .11), rnd.uniform(.15, .3), rnd.uniform(0, 6); m = len(s); L, R = [], []
    for i, (x, y) in enumerate(s):
        a, b = s[max(0, i - 1)], s[min(m - 1, i + 1)]; l = math.dist(a, b) or 1
        nx, ny = (b[1] - a[1]) / l, (a[0] - b[0]) / l
        o = 0 if closed or i in (0, m - 1) else .7 * math.sin(i * f2 + f3)
        t = w / 2 * (.96 + .24 * math.sin(i * f1 * 2 + f3)) * (1 if closed else min(1, .72 + .14 * min(i, m - 1 - i)))
        L.append((x + nx * (o + t), y + ny * (o + t))); R.append((x + nx * (o - t), y + ny * (o - t)))
    def cap(p, q, r):   # round ends
        l = math.dist(p, r) or 1; e = w * .32
        return (p[0] + (p[0] - q[0]) / (math.dist(p, q) or 1) * e, p[1] + (p[1] - q[1]) / (math.dist(p, q) or 1) * e)
    if m > 1 and not closed: L.append(cap(s[-1], s[-2], s[0])); R.insert(0, cap(s[0], s[1], s[-1]))
    seen.extend(L); out.append(f'<path fill="{c}" d="{shape(L + R[::-1])}"/>')

def poly(pts, c=PAPER, w=4.6):
    """Flat shape with a separate brush line along each edge."""
    fill(pts, c)
    if w:
        for a, b in zip(pts, pts[1:] + pts[:1]): ink([a, b], w)

def blob(pts, c=PAPER, w=4.6): p = smooth(pts, True); fill(p, c); w and ink(p, w, closed=True)
def curve(pts, w=4.6, c=BLACK): ink(smooth(pts), w, c)

def hull(p):
    p = sorted(set(p)); r = []
    for seq in (p, p[::-1]):
        h = []
        for q in seq:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (q[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (q[0] - h[-2][0]) <= 0: h.pop()
            h.append(q)
        r += h[:-1]
    return r

class group:
    def __init__(s, n): s.n = n
    def __enter__(s): out.append(f'<g id="{s.n}">')
    def __exit__(s, *a): out.append("</g>")

# ---------- Solid shapes ----------
def ring(u, v, r, h, n=36): return [T(u + r * math.cos(i * math.tau / n), v + r * math.sin(i * math.tau / n), h) for i in range(n)]

def drum(u, v, r0, h0, r1, h1, c=PAPER, top=PAPER, w=4.6):
    a, b = ring(u, v, r0, h0), ring(u, v, r1, h1); p = hull(a + b)
    fill(p, c); ink(p, w, closed=True); fill(b, top); ink(b, w * .85, closed=True)

class Box:
    def __init__(s, u, v, w, dp, deg=0): s.u, s.v, s.w, s.d = u, v, w, dp; s.c, s.s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    def p(s, a, b, h):  # a, b from 0 to 1: left to right, front to back
        x, y = (a - .5) * s.w, (b - .5) * s.d
        return T(s.u + x * s.c - y * s.s, s.v + x * s.s + y * s.c, h)
    def quad(s, h, a0=0, b0=0, a1=1, b1=1): return [s.p(a0, b0, h), s.p(a1, b0, h), s.p(a1, b1, h), s.p(a0, b1, h)]
    def front(s, h0, h1, a0=0, a1=1): return [s.p(a0, 0, h0), s.p(a1, 0, h0), s.p(a1, 0, h1), s.p(a0, 0, h1)]
    def draw(s, h0, h1, top=PAPER, front=PAPER, side=PAPER, w=4.6):
        c = [(0, 0), (1, 0), (1, 1), (0, 1)]
        for i in range(4):
            a, b = c[i], c[(i + 1) % 4]
            if s.p(*b, h0)[0] > s.p(*a, h0)[0] + .5: poly([s.p(*a, h0), s.p(*b, h0), s.p(*b, h1), s.p(*a, h1)], front if i == 0 else side, w)
        poly(s.quad(h1), top, w)

def tube(p, w=15, line=3.9, bend=True):
    """A bent metal tube: a thick black line with a white one inside."""
    p = smooth(p) if bend else p
    ink(p, w); ink(p, w - line * 2, PAPER)

# ---------- Shelves ----------
WALL = D / 2 + 26

def shelves():
    with group("posts"):
        for u in (-W / 2 + 34, W / 2 - 4):
            Box(u, WALL, 34, 8).draw(0, 850, w=4)
            for h in (610, 634): blob([(x + 3 * math.cos(i), y + 4 * math.sin(i)) for x, y in [T(u, WALL - 4, h)] for i in range(6)], PAPER, 2.4)
    for name, h in (("lower-shelf", 712), ("upper-shelf", 850)):
        with group(name):
            for u in (-W / 2 + 34, W / 2 - 4):   # brackets
                poly([T(u, WALL - 6, h - 46), T(u, WALL - 6, h), T(u, WALL - 100, h)], BLACK, 2)
            Box(12, WALL - 60, W + 84, 124).draw(h, h + 17, w=4.2)

# ---------- Table ----------
def table():
    x, y = W / 2 - 74, D / 2 - 40
    def leg(u, v):
        s = 1 if v > 0 else -1
        tube([T(u, v - s * 34, TOP - 14), T(u, v - s * 30, TOP - 48), T(u, v - s * 6, TOP - 88), T(u, v, TOP - 130), T(u, v, TOP - 220), T(u, v, 0)], 16)
        a, b = T(u, v, 0), T(u, v, 12); ink([a, b], 17)
    with group("table"):
        for u in (-x, x):
            leg(u, y)
            tube([T(u, -y, 92), T(u, y, 92)], 12, 3.8, False)
            tube([T(u, 0, TOP - 100), T(u - (90 if u > 0 else -90), 0, TOP - 14)], 9, 3.2, False)
            tube([T(u, -y + 8, TOP - 100), T(u, y - 8, TOP - 100)], 12, 3.8, False)
            leg(u, -y)
        Box(0, 0, W, D).draw(TOP - 17, TOP, COLOUR, w=4.8)

# ---------- Folding chair ----------
def chair(u, v, deg=0):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); w = 92
    q = lambda x, y, h: T(u + x * c - y * s, v + x * s + y * c, h)   # y points where the chair faces
    side = lambda x, t: q(x, 112 - 212 * t, 338 * t)                 # along the long bent tube
    with group("folding-chair"):
        tube([side(-w, t) for t in (0, .3, .6, .8)], 15)
        tube([side(-w, .13), side(w, .13)], 12, 3.8, False)
        for x in (-w + 14, w - 14): tube([q(x, 62, 186), q(x, -118, 0)], 15, 3.8, False)
        for t in (.22, .62): tube([q(-w + 14, -118 + 180 * t, 186 * t), q(w - 14, -118 + 180 * t, 186 * t)], 12, 3.8, False)
        for x in (-w + 14, w - 14): ink([q(x, -118, 0), q(x, -110, 9)], 17)
        # seat
        edge = lambda h, g=0: smooth([q(x * (1 - g), y * (1 - g) + 12, h) for x, y in ((-70, -80), (0, -88), (74, -80), (80, 0), (74, 86), (0, 94), (-70, 86), (-76, 0))], True, 8)
        p = hull(edge(184) + edge(212)); fill(p, BLACK); ink(p, 5, closed=True)
        e = edge(212, .06); n = len(e); ink(e[2:n // 2 + 6], 3.6, PAPER)
        # back rest and the rest of the tube
        top = [side(-w, .66), side(-w, .82), side(-w * .93, .95), side(-w * .55, 1.02), side(0, 1.035), side(w * .55, 1.02), side(w * .93, .95), side(w, .82), side(w, .6)]
        low = [side(w, .74), side(w * .5, .715), side(0, .705), side(-w * .5, .715), side(-w, .74)]
        pad = smooth(top[1:-2]) + smooth(low); fill(pad, PAPER); curve(low, 5)
        tube(top + [side(w, .3), side(w, 0)], 15)
        curve([side(-w * .6, .93), side(0, .955), side(w * .5, .935)], 3)
        for x in (-w, w): ink([side(x, 0), side(x, .035)], 18)

def floor_marks():
    with group("floor"):
        for u, v, L in ((220, -262, 60), (W / 2 + 10, WALL - 30, 60)): ink([T(u, v, 0), T(u + L, v, 0)], 3.6)

# ---------- Where everything stands ----------
shelves(); floor_marks(); table(); chair(44, -276)

xs, ys = [p[0] for p in seen], [p[1] for p in seen]; m = 8
x0, y0, x1, y1 = min(xs) - m, min(ys) - m, max(xs) + m, max(ys) + m
open("art/table.svg", "w", encoding="utf-8").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.0f} {y0:.0f} {x1-x0:.0f} {y1-y0:.0f}">' + "\n".join(out) + "</svg>")

# The numbers table.css needs to lay the brochure on the table: change u, v or size here.
u, v, size = 40, -38, 90
k = F / (DIST - u * si + v * co); lean = math.acos((CAM - TOP) * k / F); bx, by = T(u, v)
print(f"--scene-w: {x1-x0:.0f}; --scene-h: {y1-y0:.0f}; --brochure-x: {bx-x0:.0f}; --brochure-y: {by-y0:.0f}; "
      f"--brochure-w: {size*k:.0f}; --tilt: {math.degrees(lean):.1f}deg; --depth: perspective(calc({F*math.sin(lean):.0f} * var(--s)))")
