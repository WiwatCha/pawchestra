#!/usr/bin/env python3
"""Turns the raw paintings into the real pixels of the game: assets/place-*.png (lamps on), assets/place-*-dusk.png (lamps off) and plates.js.
   python3 art/cut.py RAW FORGE [name=take ...]
RAW: folder with lantern-1.png ... · FORGE: a checkout of github.com/0x0funky/agent-sprite-forge (MIT), whose hi-bit recipe makes
the pixels: one palette, every dot takes the colour that covers most of it, lone dots go. Needs numpy, Pillow and scipy."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = Path(__file__).resolve().parent.parent
RAW, FORGE = Path(sys.argv[1]), Path(sys.argv[2]); sys.path.insert(0, str(FORGE / "skills/generate2dmap/scripts"))
import forge_hibit as hb
OUT_W, COLORS = 400, 40
# key: the flat colour of the sky · lamps: the tones that only lamps have · near: how far a tone may be off (OKLab) · big: more dots than this is a gilded thing and no lamp · dusk: what the light of the night leaves of red, green and blue
# lit: how much of it is left with the lamps on
PLACES = {
    "lantern": dict(key="00FF00", lamps=["FFE08A", "FFB454"], dusk=(0.5, 0.38, 0.62)),
    "aurora": dict(key="FF00FF", lamps=["FFE9A0", "FFB454"], dusk=(0.36, 0.46, 0.66)),
    "sakura": dict(key="00FF00", lamps=["FFF0C0", "FFC08A"], dusk=(0.5, 0.4, 0.66)),
    "forest": dict(key="FF00FF", lamps=["B4FFD8", "D8FF8A", "FFE08A"], dusk=(0.4, 0.5, 0.62)),
    "fair": dict(key="00FF00", lamps=["FFF3A0", "FF9AD0", "FFC04A"], dusk=(0.46, 0.36, 0.68), near=.038, big=70, lit=(.52, .4)),
    "hall": dict(key=None, lamps=["FFF0B0", "FFD070"], dusk=(0.44, 0.34, 0.46)),
}
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
takes = dict(a.split("=") for a in sys.argv[3:])
plates = {}
for name, P in PLACES.items():
    src = RAW / f"{name}-{takes.get(name, 1)}.png"
    if not src.exists(): print(name, "no painting"); continue
    a = np.asarray(Image.open(src).convert("RGB")).astype(float); H, W = a.shape[:2]; out_h = round(H / W * OUT_W)
    sky = np.zeros((H, W), bool)
    if P["key"]:
        k = rgb(P["key"]); lead = (a[..., 1] - np.maximum(a[..., 0], a[..., 2])) if P["key"] == "00FF00" else (np.minimum(a[..., 0], a[..., 2]) - a[..., 1])
        sky = lead > 105                       # the key colour, and an edge that is mostly key
        fringe = (lead > 28) & nd.binary_dilation(sky, iterations=5) & ~sky      # an edge that is mixed with it takes the colour beside it
        good = ~sky & ~fringe; idx = nd.distance_transform_edt(~good, return_distances=False, return_indices=True); a = np.where(good[..., None], a, a[tuple(idx)])
    lab = hb.to_oklab(a); lamp = np.zeros((H, W), bool)
    for t in P["lamps"]: lamp |= np.sqrt(((lab - hb.to_oklab(rgb(t)[None])[0]) ** 2).sum(-1)) < P.get("near", .055)
    lamp &= ~sky
    rest = a[~sky & ~lamp]; pal = np.vstack([hb.kmeans_palette(rest.astype(np.uint8), COLORS), [rgb(t) for t in P["lamps"]]]).astype(np.uint8); n = len(pal)
    ix = hb.index_rgb(a.astype(np.uint8), pal).astype(int); only = hb.index_rgb(a.astype(np.uint8), pal[:COLORS]).astype(int)
    ix = np.where(lamp, COLORS + hb.index_rgb(a.astype(np.uint8), pal[COLORS:]), only); ix[sky] = n
    # majority vote: how much of every dot each colour covers. A lamp wins with less, or the small ones would go out
    yy = np.minimum((np.arange(H) * out_h // H), out_h - 1); xx = np.minimum(np.arange(W) * OUT_W // W, OUT_W - 1); cell = (yy[:, None] * OUT_W + xx[None]).ravel()
    votes = np.zeros((out_h * OUT_W, n + 1)); np.add.at(votes, (cell, ix.ravel()), 1); votes[:, COLORS:n] *= 1.5
    dots = votes.argmax(1).reshape(out_h, OUT_W)
    for y, x in np.argwhere(dots < COLORS):   # lone dots take what is around them
        around = dots[max(0, y - 1):y + 2, max(0, x - 1):x + 2].ravel()
        if (around == dots[y, x]).sum() == 1: v, c = np.unique(around, return_counts=True); dots[y, x] = v[c.argmax()] if c.max() >= 4 else dots[y, x]
    solid, m = nd.label(dots != n); size = nd.sum_labels(np.ones_like(dots), solid, range(1, m + 1)); dots[np.isin(solid, [i + 1 for i, s in enumerate(size) if s < 12])] = n     # crumbs in the sky
    dots[out_h - 2:][dots[out_h - 2:] == n] = 0
    # lamps: one box for each, joined when they touch or nearly do
    on = (dots >= COLORS) & (dots < n); group, m = nd.label(nd.binary_dilation(on, np.ones((3, 3)))); lamps = []
    for i, (sy, sx) in enumerate(nd.find_objects(group)):
        mine = on & (group == i + 1); c = int(mine.sum())
        if c < 2 or c > P.get("big", 999): continue
        ys, xs = np.nonzero(mine); tone = np.bincount(dots[mine] - COLORS).argmax(); lamps.append([int(xs.min()), int(ys.min()), int(np.ptp(xs)) + 1, int(np.ptp(ys)) + 1, int(tone)])
    top = int(np.nonzero((dots != n).any(1))[0][0]) if P["key"] else 0; dots = dots[top:]; lamps = [[x, y - top, w, h, t] for x, y, w, h, t in lamps]; out_h -= top
    night = np.array(P["dusk"]); of, base = P.get("lit", (.55, .52)); lit = pal.astype(float); dusk = lit.copy()        # with the lamps on it is still evening: a little less of everything but the lamps
    lit[:COLORS] *= of * night + base; dusk[:COLORS] = dusk[:COLORS] * night + 8; dusk[COLORS:] = dusk[COLORS:] * night * .42 + 16
    for tag, p in (("", lit), ("-dusk", dusk)):
        im = Image.fromarray(dots.astype(np.uint8), "P"); im.putpalette(np.vstack([p.clip(0, 255), [[0, 0, 0]]]).astype(np.uint8).tobytes()); im.save(ROOT / f"assets/place-{name}{tag}.png", optimize=True, **({"transparency": n} if P["key"] else {}))
    plates[name] = dict(w=OUT_W, h=out_h, tones=["#" + t.lower() for t in P["lamps"]], lamps=lamps); print(name, src.name, (W, H), "->", (OUT_W, out_h), len(lamps), "lamps", [(ROOT / f"assets/place-{name}{t}.png").stat().st_size for t in ("", "-dusk")])
(ROOT / "plates.js").write_text("/* Made by art/cut.py: how large each painted place is, and where its lamps are: [x, y, wide, high, which tone]. */\n'use strict';\nconst PLATES = {\n" + ",\n".join(f"  {k}: {json.dumps(v, separators=(',', ':'))}" for k, v in plates.items()) + "\n};\nif (typeof module !== 'undefined') module.exports = { PLATES };\n")
