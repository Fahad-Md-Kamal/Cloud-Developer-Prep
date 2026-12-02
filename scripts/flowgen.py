"""Generate animated "live traffic" SVG diagrams (SMIL only, no CSS or JS).

A packet travels along waypoints, nodes light up as it arrives, captions
change over time, and dashed links flow. Everything loops on one shared
cycle length, so the whole story restarts together.

Usage (see scripts/example_flow_diagram.py):

    d = Diagram(width, height, cycle_seconds, "accessible description")
    d.node("a", x, y, w, h, "Title", ("sub line",))   # box that can light up
    d.link([(x1, y1), (x2, y2)])                      # flowing dashed line
    end = d.packet(points, start_s, speed_px_s, color, "label", {0: "a", 1: "b"})
    d.caption(cx, cy, start_s, end_s, "what is happening")
    d.status(cx, cy, [(t0, t1, "text", color), ...])   # text that changes over time
    d.fill_overlay(...) / d.bar(...)                   # state colors and progress bars
    print(d.render())                                  # paste into a Markdown page

Output obeys the repo's raw-HTML rules (docs/README.md, CLAUDE.md section 7):
no <style> tag, no blank lines, no HTML comments inside the SVG.
"""
import math

FONT = "display:block;margin:0 auto;font-family:sans-serif"

def n(x):
    s = f"{x:.4f}".rstrip("0").rstrip(".")
    return s if s else "0"

def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

class Diagram:
    def __init__(self, w, h, D, label, maxw=None):
        self.w, self.h, self.D, self.label = w, h, D, label
        self.maxw = maxw or w
        self.back = []     # static shapes
        self.links = []    # flowing dashed lines
        self.rings = {}    # node key -> (x,y,w,h,rx,color,[windows])
        self.packets = []
        self.caps = []
        self.dyn = []      # misc animated elements

    # ---------- static ----------
    def raw(self, s): self.back.append(s)

    def rect(self, x, y, w, h, fill, stroke, rx=8, extra=""):
        self.back.append(f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{rx}" fill="{fill}" stroke="{stroke}"{extra}/>')

    def text(self, x, y, t, size=12, bold=False, fill="#1a1a1a", anchor="middle"):
        b = ' font-weight="bold"' if bold else ""
        self.back.append(f'<text x="{n(x)}" y="{n(y)}" text-anchor="{anchor}" font-size="{size}"{b} fill="{fill}">{esc(t)}</text>')

    def node(self, key, x, y, w, h, title, sub=(), fill="#e8f0fe", stroke="#4a6fa5", ring="#f5a623"):
        self.rect(x, y, w, h, fill, stroke)
        lines = [(title, True, 13)] + [(s, False, 11) for s in sub]
        total = len(lines)
        y0 = y + h / 2 - (total - 1) * 8.5 + 4
        for i, (t, b, sz) in enumerate(lines):
            self.text(x + w / 2, y0 + i * 17, t, sz, b)
        self.rings[key] = [x - 3, y - 3, w + 6, h + 6, 10, ring, []]

    def link(self, pts, color="#8a98ab"):
        self.links.append((pts, color))

    # ---------- animated ----------
    def opacity_anim(self, wins, e=0.25):
        D = self.D
        kt, vs = [0.0], [0]
        for t0, t1 in wins:
            t0 = max(0.0, t0); t1 = min(D, t1)
            a = t0; b = min(t0 + e, t1); c = max(t1 - e, b); d = t1
            for t, v in ((a, 0), (b, 1), (c, 1), (d, 0)):
                tt = max(t / D, kt[-1])
                kt.append(tt); vs.append(v)
        kt.append(1.0); vs.append(0)
        return (f'<animate attributeName="opacity" values="{";".join(str(v) for v in vs)}" '
                f'keyTimes="{";".join(n(k) for k in kt)}" dur="{n(self.D)}s" repeatCount="indefinite"/>')

    def caption(self, x, y, t0, t1, text, size=13, color="#1a1a1a"):
        self.caps.append(f'<text x="{n(x)}" y="{n(y)}" text-anchor="middle" font-size="{size}" font-weight="bold" fill="{color}" opacity="0">'
                         f'{self.opacity_anim([(t0, t1)], e=0.2)}{esc(text)}</text>')

    def status(self, x, y, segs, size=12):
        # segs: (t0, t1, text, color)
        for t0, t1, text, color in segs:
            self.caps.append(f'<text x="{n(x)}" y="{n(y)}" text-anchor="middle" font-size="{size}" font-weight="bold" fill="{color}" opacity="0">'
                             f'{self.opacity_anim([(t0, t1)], e=0.15)}{esc(text)}</text>')

    def fill_overlay(self, x, y, w, h, color, t0, t1=None, rx=8, stroke=None):
        t1 = t1 or self.D
        st = f' stroke="{stroke}" stroke-width="2"' if stroke else ""
        self.caps.append(f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{rx}" fill="{color}"{st} opacity="0">'
                         f'{self.opacity_anim([(t0, t1)], e=0.3)}</rect>')

    def bar(self, x, y, w, h, color, t0, t1):
        D = self.D
        kt = [0, t0 / D, t1 / D, 0.985, 1.0]
        vs = [0, 0, w, w, 0]
        self.caps.append(f'<rect x="{n(x)}" y="{n(y)}" width="0" height="{n(h)}" rx="3" fill="{color}">'
                         f'<animate attributeName="width" values="{";".join(n(v) for v in vs)}" keyTimes="{";".join(n(k) for k in kt)}" dur="{n(D)}s" repeatCount="indefinite"/></rect>')

    @staticmethod
    def seglen(pts):
        c = [0.0]
        for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
            c.append(c[-1] + math.hypot(x2 - x1, y2 - y1))
        return c

    def packet(self, pts, t0, speed, color, label="", marks=None, ringcolor=None):
        D = self.D
        cum = self.seglen(pts)
        total = cum[-1]
        dur = total / speed
        s, e = t0 / D, (t0 + dur) / D
        path = "M" + " L".join(f"{n(x)} {n(y)}" for x, y in pts)
        lbl = ""
        if label:
            lbl = (f'<text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" '
                   f'stroke="#ffffff" stroke-width="3" paint-order="stroke">{esc(label)}</text>')
        fade = 0.15 / D
        kt = [0, s, s + fade, e - fade, e, 1.0]
        kt = [min(max(k, 0), 1) for k in kt]
        for i in range(1, len(kt)):
            kt[i] = max(kt[i], kt[i - 1])
        vals = "0;0;1;1;0;0"
        self.packets.append(
            f'<g opacity="0"><animateMotion dur="{n(D)}s" repeatCount="indefinite" calcMode="linear" '
            f'keyPoints="0;0;1;1" keyTimes="0;{n(s)};{n(e)};1" path="{path}"/>'
            f'<animate attributeName="opacity" values="{vals}" keyTimes="{";".join(n(k) for k in kt)}" dur="{n(D)}s" repeatCount="indefinite"/>'
            f'<circle r="7" fill="{color}" stroke="#ffffff" stroke-width="2"/>{lbl}</g>')
        if marks:
            for idx, key in marks.items():
                ta = t0 + cum[idx] / speed
                self.rings[key][6].append((ta - 0.2, ta + 0.9))
        return t0 + dur

    def render(self):
        D = self.D
        out = [f'<svg viewBox="0 0 {self.w} {self.h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{esc(self.label)}" '
               f'style="width:100%;max-width:{self.maxw}px;height:auto;{FONT}">']
        out += self.back
        for pts, color in self.links:
            path = "M" + " L".join(f"{n(x)} {n(y)}" for x, y in pts)
            out.append(f'<path d="{path}" fill="none" stroke="{color}" stroke-width="2" stroke-dasharray="6 6">'
                       f'<animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>')
        for key, (x, y, w, h, rx, color, wins) in self.rings.items():
            if not wins:
                continue
            wins = sorted(wins)
            merged = []
            for a, b in wins:
                if merged and a <= merged[-1][1]:
                    merged[-1] = (merged[-1][0], max(b, merged[-1][1]))
                else:
                    merged.append((a, b))
            out.append(f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{rx}" fill="none" stroke="{color}" stroke-width="4" opacity="0">'
                       f'{self.opacity_anim(merged, e=0.2)}</rect>')
        out += self.caps
        out += self.packets
        out.append("</svg>")
        return "\n".join(out)
