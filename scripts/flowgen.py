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
    # Markdown still runs inside a raw <svg> block and turns `code`, *em*, __strong__ into HTML tags.
    # An HTML tag such as <code> inside an <svg> makes browsers end the SVG early, so the rest renders blank.
    # Numeric entities are untouched by Markdown and decode to the same characters in the browser.
    return (t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
             .replace("`", "&#96;").replace("*", "&#42;").replace("_", "&#95;"))


class Diagram:
    def __init__(self, w, h, D, label, maxw=None):
        self.w, self.h, self.D, self.label = w, h, D, label
        self.maxw = maxw or w
        self.back = []     # panels and backgrounds (below the lines)
        self.nodes = []    # node boxes and their titles (above the lines)
        self.texts = []    # static text (above the nodes)
        self.links = []    # flowing dashed lines
        self.rings = {}    # node key -> (x,y,w,h,rx,color,[windows])
        self.packets = []
        self.caps = []
        self.dyn = []      # misc animated elements
        self.capdefs = []  # captions, resolved at render time
        self.fring = []    # colored rings made by streams
        self.y0 = 0        # crop: top of the visible area
        self._infl = {}

    # ---------- static ----------
    def raw(self, s): self.back.append(s)

    def rect(self, x, y, w, h, fill, stroke, rx=8, extra="", layer=None):
        target = self.nodes if layer == "nodes" else self.back
        target.append(f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{rx}" fill="{fill}" stroke="{stroke}"{extra}/>')

    def text(self, x, y, t, size=12, bold=False, fill="#1a1a1a", anchor="middle", layer=None):
        b = ' font-weight="bold"' if bold else ""
        target = self.nodes if layer == "nodes" else self.texts
        target.append(f'<text x="{n(x)}" y="{n(y)}" text-anchor="{anchor}" font-size="{size}"{b} fill="{fill}">{esc(t)}</text>')

    def node(self, key, x, y, w, h, title, sub=(), fill="#e8f0fe", stroke="#4a6fa5", ring="#f5a623"):
        self.rect(x, y, w, h, fill, stroke, layer="nodes")
        lines = [(title, True, 13)] + [(s, False, 11) for s in sub]
        total = len(lines)
        y0 = y + h / 2 - (total - 1) * 8.5 + 4
        for i, (t, b, sz) in enumerate(lines):
            self.text(x + w / 2, y0 + i * 17, t, sz, b, layer="nodes")
        self.rings[key] = [x - 3, y - 3, w + 6, h + 6, 10, ring, []]

    def link(self, pts, color="#8a98ab"):
        self.links.append((pts, color))

    # ---------- animated ----------
    def opacity_anim(self, wins, e=0.25, period=None):
        D = period or self.D
        kt, vs = [0.0], [0]
        for t0, t1 in wins:
            t0 = max(0.0, t0); t1 = min(D, t1)
            a = t0; b = min(t0 + e, t1); c = max(t1 - e, b); d = t1
            for t, v in ((a, 0), (b, 1), (c, 1), (d, 0)):
                tt = max(t / D, kt[-1])
                kt.append(tt); vs.append(v)
        kt.append(1.0); vs.append(0)
        return (f'<animate attributeName="opacity" values="{";".join(str(v) for v in vs)}" '
                f'keyTimes="{";".join(n(k) for k in kt)}" dur="{n(D)}s" repeatCount="indefinite"/>')

    def caption(self, x, y, t0, t1, text, size=13, color="#1a1a1a"):
        # Stored now, resolved in render(): a caption never overlaps the next one at the same spot.
        self.capdefs.append((x, y, t0, t1, text, size, color))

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

    def bar(self, x, y, w, h, color, t0, t1, opacity=1.0, rx=3):
        D = self.D
        kt = [0, t0 / D, t1 / D, 0.985, 1.0]
        vs = [0, 0, w, w, 0]
        self.caps.append(f'<rect x="{n(x)}" y="{n(y)}" width="0" height="{n(h)}" rx="{rx}" fill="{color}" fill-opacity="{n(opacity)}">'
                         f'<animate attributeName="width" values="{";".join(n(v) for v in vs)}" keyTimes="{";".join(n(k) for k in kt)}" dur="{n(D)}s" repeatCount="indefinite"/></rect>')

    def stream(self, pts, speed, color, labels=None, count=3, gap=0.8, offset=0.0, marks=None, r=7, track=True):
        """A continuous flow: `count` packets travel the path, all looping at once.
        Use several streams with different colors to show everything moving together.
        labels: [(waypoint_index, text), ...] - the label changes when a packet passes that waypoint.
        marks:  {waypoint_index: node_key} - the node rings in this flow's color on each arrival."""
        if track:
            self.links.append((pts, color, 0.4))   # a faint dashed track, so packets never cross empty space
        cum = self.seglen(pts)
        total = cum[-1]
        move = total / speed
        T = move + gap
        Tc = T / count
        m = move / T
        f = min(0.25, move * 0.08) / T
        path = "M" + " L".join(f"{n(x)} {n(y)}" for x, y in pts)
        for i in range(count):
            begin = -(offset + i * Tc)
            g = [f'<g opacity="0"><animateMotion dur="{n(T)}s" begin="{n(begin)}s" repeatCount="indefinite" calcMode="linear" '
                 f'keyPoints="0;1;1" keyTimes="0;{n(m)};1" path="{path}"/>',
                 f'<animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;{n(f)};{n(m - f)};{n(m)};1" dur="{n(T)}s" begin="{n(begin)}s" repeatCount="indefinite"/>',
                 f'<circle r="{r}" fill="{color}" stroke="#ffffff" stroke-width="2"/>']
            if labels and i == 0:
                for k, (idx, text) in enumerate(labels):
                    a = 0.0 if k == 0 else cum[idx] / speed
                    b = move if k + 1 == len(labels) else cum[labels[k + 1][0]] / speed
                    g.append(f'<text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" '
                             f'paint-order="stroke" opacity="0">{self.opacity_anim([(a, b)], e=0.1, period=T).replace("<animate ", f"<animate begin=\"{n(begin)}s\" ", 1)}{esc(text)}</text>')
            g.append("</g>")
            self.packets.append("".join(g))
        if marks:
            for idx, key in marks.items():
                ta = cum[idx] / speed
                st = (ta - offset) % Tc
                w = [(st - 0.2, st + 0.8)]
                if w[0][0] < 0: w = [(0, st + 0.8), (Tc + st - 0.2, Tc)]
                elif w[0][1] > Tc: w = [(st - 0.2, Tc), (0, st + 0.8 - Tc)]
                x, y, wd, h, rx = self.rings[key][:5]
                k = self._infl.get(key, 0); self._infl[key] = k + 1
                self.fring.append((x - 2 * k, y - 2 * k, wd + 4 * k, h + 4 * k, rx + k, color, w, Tc))
        return T

    def crop(self, y0):
        """Hide the empty band above y0 (the viewBox starts there)."""
        self.y0 = y0

    def legend(self, cx, y, items, size=11):
        widths = [16 + len(t) * size * 0.56 + 18 for _, t in items]
        x = cx - sum(widths) / 2
        for (color, text), wd in zip(items, widths):
            self.back.append(f'<circle cx="{n(x + 6)}" cy="{n(y - 4)}" r="6" fill="{color}" stroke="#ffffff" stroke-width="1.5"/>')
            self.text(x + 16, y, text, size, anchor="start")
            x += wd

    def seglen_placeholder(self):
        return None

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
        out = [f'<svg viewBox="0 {self.y0} {self.w} {self.h - self.y0}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{esc(self.label)}" '
               f'style="width:100%;max-width:{self.maxw}px;height:auto;{FONT}">']
        out += self.back
        for link in self.links:
            pts, color = link[0], link[1]
            op = link[2] if len(link) > 2 else 1.0
            path = "M" + " L".join(f"{n(x)} {n(y)}" for x, y in pts)
            out.append(f'<path d="{path}" fill="none" stroke="{color}" stroke-width="2" stroke-opacity="{n(op)}" stroke-dasharray="6 6">'
                       f'<animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>')
        out += self.nodes
        out += self.texts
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
        for (x, y, w, h, rx, color, wins, per) in self.fring:
            out.append(f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{rx}" fill="none" stroke="{color}" stroke-width="4" opacity="0">'
                       f'{self.opacity_anim(wins, e=0.2, period=per)}</rect>')
        groups = {}
        for c in self.capdefs:
            groups.setdefault((c[0], c[1]), []).append(c)
        for (x, y), items in groups.items():
            items.sort(key=lambda c: c[2])
            for i, (cx, cy, t0, t1, text, size, color) in enumerate(items):
                if i + 1 < len(items):
                    t1 = min(t1, items[i + 1][2])
                out.append(f'<text x="{n(cx)}" y="{n(cy)}" text-anchor="middle" font-size="{size}" font-weight="bold" fill="{color}" opacity="0">'
                           f'{self.opacity_anim([(t0, t1)], e=0.2)}{esc(text)}</text>')
        out += self.caps
        out += self.packets
        out.append("</svg>")
        return "\n".join(out)
