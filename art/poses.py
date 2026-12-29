#!/usr/bin/env python3
"""Puts the six poses (cheer and sad, for the dog, the cat and the pig) on one sheet: assets/pets-poses.png, cells of 48 x 44 like assets/pets.png.
   python3 art/poses.py POSES
POSES: what `pixel_look.py master` of agent-sprite-forge read out of the paintings, one picture out-NAME/NAME.png for each. Needs numpy and Pillow."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
FOOT = 43      # the row their feet stand on, as in pets.png
sheet = np.zeros((44, 48 * 6, 4), np.uint8)
for i, name in enumerate(f"{a}-{p}" for a in ("dog", "cat", "pig") for p in ("up", "sad")):
    a = np.asarray(Image.open(Path(sys.argv[1]) / f"out-{name}/{name}.png").convert("RGBA")).copy()
    ys, xs = np.nonzero(a[..., 3] > 99); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; a[..., 3] = (a[..., 3] > 99) * 255
    if not name.startswith("dog"):      # a rest of the green behind it goes to the outline's colour; the dog's scarf is green by right
        c = a.astype(int); green = (c[..., 1] > np.maximum(c[..., 0], c[..., 2]) + 12) & (a[..., 3] > 0); print(name, a.shape[:2], int(green.sum()), "green dots"); a[green, :3] = (58, 26, 42)
    h, w = a.shape[:2]; y, x = FOOT - h, i * 48 + (48 - w) // 2; sheet[max(0, y):FOOT, x:x + w] = a[max(0, -y):]
Image.fromarray(sheet).save(ROOT / "assets/pets-poses.png", optimize=True)
