/* The guest musicians, drawn in big pixels like the three friends. Each is a few round shapes with light from the upper left,
   a dark outline, and small details by hand. Two pictures each: 0 at rest, 1 playing. Everything else is moved in moves of the canvas. */
'use strict';
const RAMP = {   // dark to light
  green: ['#2c6b3c', '#46994a', '#74c25a', '#b4e47e'], belly: ['#b9a06a', '#e0cd92', '#f6ebbd', '#fffbe2'], yellow: ['#c07a1c', '#eca92e', '#ffd257', '#fff0a4'],
  orange: ['#a8481a', '#dd6e24', '#ff9a40', '#ffc983'], owl: ['#4a3060', '#6d4c86', '#9371ac', '#c0a0d0'], cream: ['#a88a72', '#d9bd9a', '#f3dfbf', '#fff6e2'],
  bear: ['#5a3422', '#84502f', '#ad7443', '#d6a066'], snout: ['#a07450', '#cfa67a', '#ecd0a4', '#fbeed0'], wood: ['#6e2f18', '#a3502a', '#cf7c42', '#f0ac6c'],
  brass: ['#8a5a12', '#c98f22', '#f4c542', '#fff1a0'], red: ['#7c1f2c', '#b83440', '#e4565a', '#ff9a8c'], skin: ['#c9c2d6', '#e6e0ee', '#f8f5fb', '#ffffff'], steel: ['#5b6480', '#8f9ab8', '#c6d0e4', '#f3f7ff'],
  teal: ['#1d5a66', '#2c8791', '#4bb8b8', '#97e6da'], night: ['#1c1838', '#2a2450', '#3d3570', '#5b5296']
};
const EDGE = '#2a1420';
/* draw(o): o.e(ramp, x, y, rx, ry, turn) a ball · o.r(color, x, y, w, h) dots · o.l(color, x0, y0, x1, y1, thick) a stick */
function sculpt(name, w, h, draw) {
  if (bigPix.has(name)) return bigPix.get(name);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const p = c.getContext('2d'), own = new Array(w * h).fill(null);
  const put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) own[y * w + x] = col; };
  const o = {
    e(ramp, cx, cy, rx, ry, turn = 0, rim = true) {
      const R = RAMP[ramp], s = Math.sin(turn), k = Math.cos(turn), inside = (x, y) => { const dx = x - cx, dy = y - cy, a = (dx * k + dy * s) / rx, b = (dy * k - dx * s) / ry; return [a, b, a * a + b * b]; };
      for (let y = Math.floor(cy - Math.max(rx, ry)) - 1; y <= cy + Math.max(rx, ry) + 1; y++) for (let x = Math.floor(cx - Math.max(rx, ry)) - 1; x <= cx + Math.max(rx, ry) + 1; x++) {
        const [a, b, d] = inside(x, y); if (d > 1) continue;
        const over = x >= 0 && y >= 0 && x < w && y < h && own[y * w + x];
        if (rim && over && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => inside(x + u, y + v)[2] > 1)) { put(x, y, shade(R[0], 0.72)); continue; }   // a soft line where one shape lies on another
        const nx = a * k - b * s, ny = a * s + b * k, light = -0.45 * nx - 0.75 * ny + 0.5 * Math.sqrt(1 - d); put(x, y, R[light < -0.12 ? 0 : light < 0.4 ? 1 : light < 0.8 ? 2 : 3]);
      }
    },
    r(col, x, y, a = 1, b = 1) { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) put(x + i, y + j, col); },
    l(col, x0, y0, x1, y1, t = 1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2; for (let i = 0; i <= n; i++) for (let j = 0; j < t; j++) put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n + j, col); }
  };
  draw(o);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let col = own[y * w + x]; if (!col && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => x + u >= 0 && x + u < w && y + v >= 0 && y + v < h && own[(y + v) * w + x + u])) col = EDGE;
    if (col) { p.fillStyle = col; p.fillRect(x, y, 1, 1); }
  }
  bigPix.set(name, c); return c;
}
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const eye = (o, x, y, h = 3) => { o.r('#1c0f1e', x, y, 2, h); o.r('#ffffff', x, y); };
const cheek = (o, x, y) => o.r('#ff9a94', x, y, 2, 1);

const GUEST = {
  /* a frog behind a red drum */
  frog(o, f) {
    o.e('green', 12, 35, 6, 5, 0.3); o.e('green', 36, 35, 6, 5, -0.3); o.e('green', 24, 30, 12, 11); o.e('belly', 24, 33, 8, 8);
    o.e('green', 24, 18, 14, 9.5); o.e('green', 15, 9.5, 5, 5); o.e('green', 33, 9.5, 5, 5);
    o.e('skin', 15, 9.5, 3.3, 3.5); o.e('skin', 33, 9.5, 3.3, 3.5); eye(o, 15, 8, 4); eye(o, 32, 8, 4);
    o.l('#245a34', 16, 20, 20, 22); o.l('#245a34', 20, 22, 28, 22); o.l('#245a34', 28, 22, 32, 20); if (f) o.r('#c23a4a', 21, 22, 6, 2); cheek(o, 12, 18); cheek(o, 34, 18);
    o.r('#7c1f2c', 13, 32, 22, 11); for (let i = 0; i < 22; i++) o.r(['#b83440', '#e4565a', '#ff7f78', '#e4565a', '#b83440'][Math.min(4, Math.floor(i / 4.5))], 13 + i, 33, 1, 9);
    for (let i = 0; i < 3; i++) { o.l('#ffe3a0', 13 + i * 7.4, 34, 16.6 + i * 7.4, 41); o.l('#ffe3a0', 20.2 + i * 7.4, 34, 16.6 + i * 7.4, 41); }
    o.e('cream', 24, 31.5, 12, 2.6); o.r('#f4c542', 12, 33, 24, 1); o.r('#c98f22', 12, 42, 24, 1);
    const up = f ? [30, 22] : [22, 30]; o.l('#f3dfbf', 9, up[0], 19, up[0] === 30 ? 31 : 27, 1); o.l('#f3dfbf', 39, up[1], 29, up[1] === 30 ? 31 : 27, 1); o.e('green', 9, up[0], 3, 3); o.e('green', 39, up[1], 3, 3);
  },
  /* a mother duck with a silver flute */
  duck(o, f) {
    o.e('orange', 18, 42, 4, 1.6); o.e('orange', 28, 42, 4, 1.6); o.e('yellow', 8, 30, 5, 3.4, -0.6); o.e('yellow', 22, 32, 13, 9.6); o.e('cream', 25, 35, 8, 6, 0, false);
    o.e('yellow', 25, 15 - f, 10, 9.6); o.l('#ffd257', 22, 4 - f, 24, 7 - f, 1); o.l('#fff0a4', 26, 3 - f, 25, 7 - f, 1); eye(o, 21, 12 - f, 4); eye(o, 30, 12 - f, 4); cheek(o, 18, 17 - f); cheek(o, 33, 17 - f);
    o.e('red', 25, 25, 8, 2.4); o.r('#ff9a8c', 20, 24, 6, 1); o.e('orange', 26, 18 - f, 4.4, 2.3); o.r('#a8481a', 23, 18 - f, 7, 1);
    const y = 20 - f * 2; o.l('#8f9ab8', 24, y + 1, 45, y + 4, 2); o.l('#f3f7ff', 24, y, 45, y + 3, 1); for (const x of [32, 36, 40]) o.r('#5b6480', x, y + 1 + Math.round((x - 24) / 8), 1, 1);
    o.e('yellow', 33, 25 - f, 4.6, 3, -0.7); o.e('yellow', 40 - f, 27 - f, 3.4, 2.6, -0.9);
  },
  /* an owl with a violin */
  owl(o, f) {
    o.e('orange', 19, 42, 3, 1.4); o.e('orange', 29, 42, 3, 1.4); o.e('owl', 24, 28, 14, 14); o.e('cream', 24, 32, 9, 9.4); for (const [x, y] of [[20, 29], [25, 29], [22, 32], [27, 32], [20, 35], [25, 35]]) o.r('#b48f74', x, y, 2, 1);
    o.e('owl', 24, 14, 14, 10.5); o.e('owl', 13, 6, 3, 4.6, -0.5); o.e('owl', 35, 6, 3, 4.6, 0.5); o.e('cream', 18, 14, 6, 6.2); o.e('cream', 30, 14, 6, 6.2); o.e('brass', 18, 14, 4, 4.2); o.e('brass', 30, 14, 4, 4.2);
if (f) for (const x of [18, 30]) { o.e('owl', x, 14, 4.2, 4.4, 0, false); o.l('#2a1420', x - 3, 14, x - 1, 16); o.l('#2a1420', x - 1, 16, x + 1, 16); o.l('#2a1420', x + 1, 16, x + 3, 14); } else { o.e('night', 18, 14, 2.4, 2.7, 0, false); o.e('night', 30, 14, 2.4, 2.7, 0, false); o.r('#ffffff', 16, 12, 2, 1); o.r('#ffffff', 28, 12, 2, 1); }
    o.e('orange', 24, 18.5, 2, 2.4);
    o.e('wood', 15, 29, 5, 4.4, -0.5); o.e('wood', 21, 26.5, 4, 3.8, -0.5); o.l('#3a1a10', 22, 25, 33, 19, 2); o.r('#6e2f18', 33, 17, 3, 3); o.l('#fff1c8', 13, 30, 31, 20); o.r('#3a1a10', 16, 27, 1, 3);
    o.e('owl', 36, 27, 4, 7.4, 0.5); const x = f ? 5 : 0; o.l('#8a4b2a', 6 + x, 20 + x * 0.4, 32 + x, 33 + x * 0.4, 1); o.l('#fff6e2', 6 + x, 21 + x * 0.4, 32 + x, 34 + x * 0.4, 1); o.e('owl', 33 + x * 0.6, 33, 3.4, 3); o.e('owl', 9, 30, 3.4, 5);
  },
  /* a bear inside a tuba */
  bear(o, f) {
    o.e('bear', 16, 41, 5, 3); o.e('bear', 32, 41, 5, 3); o.e('bear', 24, 31, 14, 11.6); o.e('snout', 24, 33, 9, 8);
    o.e('bear', 13, 7, 4.4, 4.4); o.e('bear', 33, 7, 4.4, 4.4); o.e('snout', 13, 7.4, 2.2, 2.2); o.e('snout', 33, 7.4, 2.2, 2.2); o.e('bear', 23, 15, 13, 11); o.e('snout', 22, 19.4, 6, 4.4); if (f) { o.e('bear', 15, 20, 4, 3.4, 0, false); o.e('bear', 30, 20, 4, 3.4, 0, false); cheek(o, 13, 19); cheek(o, 30, 19); }
    o.r('#2a1420', 20, 16, 4, 2); eye(o, 16, 12, 3); eye(o, 27, 12, 3);
    o.e('teal', 24, 25.4, 9, 2); const b = f ? 1.5 : 0;
    o.e('brass', 38, 8 - b * 0.4, 8 + b, 4.6 + b * 0.5, 0.25); o.e('wood', 38, 7 - b * 0.4, 5.4 + b, 2.4 + b * 0.3, 0.25, false); for (let i = 0; i < 5; i++) o.r(RAMP.brass[[1, 3, 2, 2, 0][i]], 36 + i, 12, 1, 22);
    o.e('brass', 33, 33, 9, 7.4); o.e('bear', 33, 33, 5, 3.6, 0, false); o.l('#f4c542', 23, 22, 30, 27, 2); o.r('#fff1a0', 22, 21, 2, 2); for (const y of [28, 31, 34]) o.r('#fff1a0', 31, y, 3, 2);
    o.e('bear', 24, 32, 5, 3.6, 0.6); o.e('bear', 40, 30, 4, 4.6);
  }
};
const guestPic = (id, f = 0) => sculpt(`${id}-${f}`, 48, 44, o => GUEST[id](o, f));
/* for the ducks' crossing, the frog that rides a fish, and the owl that looks over the lanes */
const ducklingPic = f => sculpt('duckling' + f, 18, 17, o => { o.r('#dd6e24', 6 + f, 15, 2, 1); o.r('#dd6e24', 10 - f, 15, 2, 1); o.e('yellow', 7.5, 11, 5.4, 3.8); o.e('yellow', 11, 6, 4.4, 4.2); eye(o, 12, 5, 2); o.r('#ff9a40', 15, 7, 2, 2); o.r('#eca92e', 5, 10, 4, 2); });
const riderPic = f => sculpt('rider' + f, 26, 18, o => { if (f) { o.l('#46994a', 4, 15, 9, 10, 2); o.l('#46994a', 22, 15, 17, 10, 2); } else { o.e('green', 5, 13, 4, 3); o.e('green', 21, 13, 4, 3); } o.e('green', 13, 11, 8, 5.4); o.e('green', 8, 5, 3.4, 3.4); o.e('green', 18, 5, 3.4, 3.4); o.e('skin', 8, 5, 2.2, 2.2); o.e('skin', 18, 5, 2.2, 2.2); o.r('#1c0f1e', 8, 4, 1, 2); o.r('#1c0f1e', 18, 4, 1, 2); o.r('#245a34', 9, 11, 9, 1); });
const padPic = () => sculpt('lily', 26, 8, o => { o.e('green', 13, 4, 11, 2.8); o.r('#2c6b3c', 13, 1, 1, 3); o.r('#ffb6d2', 18, 2, 3, 2); o.r('#ffffff', 19, 2); });
