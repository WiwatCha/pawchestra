/* The guest musicians, drawn in big pixels like the three friends. Each is a few round shapes with light from the upper left,
   a dark outline, and small details by hand. Head, ears, arms, belly and instrument move on their own: moves.js says how, and every pose is drawn here in whole pixels. */
'use strict';
const RAMP = {   // dark to light
  green: ['#2c6b3c', '#46994a', '#74c25a', '#b4e47e'], belly: ['#b9a06a', '#e0cd92', '#f6ebbd', '#fffbe2'], yellow: ['#c07a1c', '#eca92e', '#ffd257', '#fff0a4'],
  orange: ['#a8481a', '#dd6e24', '#ff9a40', '#ffc983'], owl: ['#4a3060', '#6d4c86', '#9371ac', '#c0a0d0'], cream: ['#a88a72', '#d9bd9a', '#f3dfbf', '#fff6e2'],
  bear: ['#5a3422', '#84502f', '#ad7443', '#d6a066'], snout: ['#a07450', '#cfa67a', '#ecd0a4', '#fbeed0'], wood: ['#6e2f18', '#a3502a', '#cf7c42', '#f0ac6c'],
  brass: ['#8a5a12', '#c98f22', '#f4c542', '#fff1a0'], red: ['#7c1f2c', '#b83440', '#e4565a', '#ff9a8c'], skin: ['#c9c2d6', '#e6e0ee', '#f8f5fb', '#ffffff'], steel: ['#5b6480', '#8f9ab8', '#c6d0e4', '#f3f7ff'],
  teal: ['#1d5a66', '#2c8791', '#4bb8b8', '#97e6da'], night: ['#1c1838', '#2a2450', '#3d3570', '#5b5296']
};
const EDGE = '#2a1420', inks = new Map(), inkOf = hex => { let v = inks.get(hex); if (!v) inks.set(hex, v = (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0); return v; };
/* draw(o): o.e(ramp, x, y, rx, ry, turn) a ball · o.r(color, x, y, w, h) dots · o.l(color, x0, y0, x1, y1, thick) a stick · o.s(color, x, y, w, h) sparks, without an outline
   o.move(dx, dy, turn, px, py, f): everything f draws is moved, and turned around (px, py). ox, oy: room left of and above the drawing */
function sculpt(name, w, h, draw, ox = 0, oy = 0) {
  if (bigPix.has(name)) return bigPix.get(name);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const own = new Uint32Array(w * h), sparks = [];
  const put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) own[y * w + x] = col; }, fill = (col, x, y, a, b) => { col = inkOf(col); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) put(x + i, y + j, col); };
  let M = [1, 0, ox, oy, 0]; const at = (x, y) => [M[0] * x - M[1] * y + M[2], M[1] * x + M[0] * y + M[3]];
  /* a few dots keep their shape when what they are on turns: only their middle moves */
  const spot = (x, y, a, b) => { if (!M[4]) return [x + M[2], y + M[3]]; const [u, v] = at(x + (a - 1) / 2, y + (b - 1) / 2); return [Math.round(u - (a - 1) / 2), Math.round(v - (b - 1) / 2)]; };
  const o = {
    move(dx, dy, turn, px, py, f) { const was = M, [x, y] = at(px + dx, py + dy), a = M[4] + turn, k = Math.cos(a), s = Math.sin(a); M = [k, s, x - (k * px - s * py), y - (s * px + k * py), a]; f(); M = was; },
    e(ramp, cx, cy, rx, ry, turn = 0, rim = true) {
      [cx, cy] = at(cx, cy); turn += M[4];
      const R = RAMP[ramp].map(inkOf), rimmed = inkOf(shade(RAMP[ramp][0], 0.72)), s = Math.sin(turn), k = Math.cos(turn), far = Math.max(rx, ry);
      const out = (x, y) => { const dx = x - cx, dy = y - cy, a = (dx * k + dy * s) / rx, b = (dy * k - dx * s) / ry; return a * a + b * b > 1; };
      for (let y = Math.max(0, Math.floor(cy - far) - 1); y <= Math.min(h - 1, cy + far + 1); y++) for (let x = Math.max(0, Math.floor(cx - far) - 1); x <= Math.min(w - 1, cx + far + 1); x++) {
        const dx = x - cx, dy = y - cy, a = (dx * k + dy * s) / rx, b = (dy * k - dx * s) / ry, d = a * a + b * b; if (d > 1) continue;
        if (rim && own[y * w + x] && (out(x + 1, y) || out(x - 1, y) || out(x, y + 1) || out(x, y - 1))) { own[y * w + x] = rimmed; continue; }   // a soft line where one shape lies on another
        const light = -0.45 * (a * k - b * s) - 0.75 * (a * s + b * k) + 0.5 * Math.sqrt(1 - d); own[y * w + x] = R[light < -0.12 ? 0 : light < 0.4 ? 1 : light < 0.8 ? 2 : 3];
      }
    },
    r(col, x, y, a = 1, b = 1) { fill(col, ...spot(x, y, a, b), a, b); },
    l(col, x0, y0, x1, y1, t = 1) { [x0, y0] = at(x0, y0); [x1, y1] = at(x1, y1); const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2; col = inkOf(col); for (let i = 0; i <= n; i++) for (let j = 0; j < t; j++) put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n + j, col); },
    s(col, x, y, a = 1, b = 1) { sparks.push([col, ...spot(x, y, a, b), a, b]); }
  };
  draw(o);
  const edge = inkOf(EDGE), was = own.slice(); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (!was[i] && (x + 1 < w && was[i + 1] || x && was[i - 1] || y + 1 < h && was[i + w] || y && was[i - w])) own[i] = edge;
  for (const x of sparks) fill(...x);
  const p = c.getContext('2d'), all = p.createImageData(w, h), d = all.data; for (let i = 0; i < own.length; i++) { const v = own[i]; if (v) { d[i * 4] = v >> 16 & 255; d[i * 4 + 1] = v >> 8 & 255; d[i * 4 + 2] = v & 255; d[i * 4 + 3] = 255; } }
  p.putImageData(all, 0, 0);
  bigPix.set(name, c); return c;
}
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const eye = (o, x, y, h = 3) => { o.r('#1c0f1e', x, y, 2, h); o.r('#ffffff', x, y); };
const cheek = (o, x, y) => o.r('#ff9a94', x, y, 2, 1);

/* two eyes, each `w` wide and `h` high at its left upper corner. look: 0 open · 1 a blink · 2 so happy that they are arcs · 3 to the left · 4 to the right · 5 wide with fright */
function eyes(o, at, look, w = 2, h = 4) {
  for (const [x, y] of at) {
    if (look === 1) o.r('#1c0f1e', x - 1, y + h - 2, w + 2, 1);
    else if (look === 2) { o.r('#1c0f1e', x - 1, y + 1, 1, 2); o.r('#1c0f1e', x, y, w, 1); o.r('#1c0f1e', x + w, y + 1, 1, 2); }
    else if (look === 5) { o.r('#ffffff', x - 1, y - 1, w + 2, h + 1); o.r('#1c0f1e', x, y, w, h - 1); }
    else { const s = look === 3 ? -1 : look === 4 ? 1 : 0; o.r('#1c0f1e', x + s, y, w, h); o.r('#ffffff', x + s, y); }
  }
}
/* Every guest is drawn from a pose: whole numbers that say where each part is, worked out by guestAct() in moves.js. No pose: it stands still.
   All: x, y the head to the side and down · tilt the head · look the eyes · up both arms in the air, 1 or 2 · foot -1 left or 1 right one lifted */
const GUEST = {
  /* a frog behind a red drum. l, r: its hands, 0 down on the drum, 1 half way, 2 up · puff: its throat, 0 to 2 · dip: bent knees · say: the mouth is open */
  frog(o, { x = 0, y = 0, tilt = 0, look = 0, l = 1, r = 1, puff = 0, dip = 0, up = 0, say = 0 }) {
    const hit = !up && (l === 0 || r === 0);
    o.e('green', 12 - dip, 35 + dip, 6, 5, 0.3 + dip * 0.2); o.e('green', 36 + dip, 35 + dip, 6, 5, -0.3 - dip * 0.2); o.e('green', 24, 30 + dip, 12, 11); o.e('belly', 24, 33 + dip, 8, 8);
    o.move(x, y + dip, tilt * 0.11, 24, 27, () => {
      o.e('green', 24, 18, 14, 9.5); o.e('green', 15, 9.5, 5, 5); o.e('green', 33, 9.5, 5, 5);
      if (look === 1 || look === 2) { for (const u of [15, 33]) if (look === 1) o.l('#245a34', u - 3, 10, u + 3, 10); else { o.l('#1c0f1e', u - 3, 11, u, 8); o.l('#1c0f1e', u, 8, u + 3, 11); } }
      else { o.e('skin', 15, 9.5, 3.3, 3.5); o.e('skin', 33, 9.5, 3.3, 3.5); const s = look === 3 ? -1 : look === 4 ? 1 : 0, big = look === 5 ? 2 : 4; for (const u of [14, 32]) { o.r('#1c0f1e', u + s, 8 + (look === 5), 2, big); if (look !== 5) o.r('#ffffff', u + s, 8); } }
      if (say) { o.e('red', 24, 22.5, 6, 2.6 + say, 0, false); o.r('#4a1020', 20, 21, 9, 1); o.l('#245a34', 16, 19, 18, 21); o.l('#245a34', 30, 21, 32, 19); }
      else { o.l('#245a34', 16, 20, 20, 22); o.l('#245a34', 20, 22, 28, 22); o.l('#245a34', 28, 22, 32, 20); }
      cheek(o, 12, 18); cheek(o, 34, 18);
      if (puff) o.e('belly', 24, 27.5, 5 + puff * 2, 1.8 + puff * 1.4);
    });
    const top = hit ? 1 : 0;
    o.r('#7c1f2c', 13, 32, 22, 11); for (let i = 0; i < 22; i++) o.r(['#b83440', '#e4565a', '#ff7f78', '#e4565a', '#b83440'][Math.min(4, Math.floor(i / 4.5))], 13 + i, 33, 1, 9);
    for (let i = 0; i < 3; i++) { o.l('#ffe3a0', 13 + i * 7.4, 34, 16.6 + i * 7.4, 41); o.l('#ffe3a0', 20.2 + i * 7.4, 34, 16.6 + i * 7.4, 41); }
    o.e('cream', 24, 31.5 + top * 0.5, 12, 2.6 - top * 0.4); o.r('#f4c542', 12, 33, 24, 1); o.r('#c98f22', 12, 42, 24, 1);
    /* arms: shoulder, elbow, hand, and the stick it holds */
    const arm = (at, side) => {
      const m = v => side < 0 ? v : 48 - v, [hx, hy, tx, ty] = up ? [[6, 15, 13, 3], [4, 19, 8, 6]][(up + (side > 0)) % 2] : [[8, 28, 19, 31], [6, 25, 17, 24], [6, 19, 14, 9]][at];
      o.l('#f3dfbf', m(hx), hy, m(tx), ty, 1); o.r('#fffbe2', m(tx) - (side > 0 ? 1 : 0), ty - 1, 2, 2); o.e('green', m((hx + 13) / 2 - 1), (hy + 28 + dip) / 2 + 1, 2.6, 2.8); o.e('green', m(hx), hy, 3, 3);
      if (!up && at === 0) for (const [a, b] of [[16, 28], [20, 27], [23, 29]]) o.s('#fff6d8', m(a), b);
    };
    arm(l, -1); arm(r, 1);
  },
  /* a mother duck with a silver flute. tail: -1 to 1 · lift: how high the flute is, 0 to 2 · keys: which finger is down · walk: no flute, the wings flap, 1 or 2 */
  duck(o, { x = 0, y = 0, tilt = 0, look = 0, tail = 0, lift = 0, keys = 0, foot = 0, up = 0, walk = 0, say = 0 }) {
    o.e('orange', 18, 42 - (foot < 0 ? 3 : 0), 4, 1.6, foot < 0 ? 0.3 : 0); o.e('orange', 28, 42 - (foot > 0 ? 3 : 0), 4, 1.6, foot > 0 ? -0.3 : 0);
    o.move(0, 0, tail * 0.28, 13, 31, () => { o.e('yellow', 8, 30, 5, 3.4, -0.6); o.e('yellow', 5, 27, 2.6, 1.8, -0.9); });
    o.e('yellow', 22, 32, 13, 9.6); o.e('cream', 25, 35, 8, 6, 0, false);
    const flute = () => { o.l('#8f9ab8', 24, 21, 45, 24, 2); o.l('#f3f7ff', 24, 20, 45, 23, 1); for (const u of [32, 36, 40]) o.r('#5b6480', u, 21 + Math.round((u - 24) / 8), 1, 1); };
    if (up) { const a = up === 1 ? 0 : 1; o.e('yellow', 9, 24 - a * 2, 3.2, 6, -0.7 - a * 0.3); o.l('#8f9ab8', 40, 21 - a * 2, 45, 4 - a, 2); o.l('#f3f7ff', 40, 20 - a * 2, 45, 3 - a, 1); }
    o.move(x, y, tilt * 0.13, 25, 24, () => {
      o.e('yellow', 25, 15, 10, 9.6); o.l('#ffd257', 22 - x * 1.5, 3 + Math.abs(x) * 0.5, 24, 7, 1); o.l('#fff0a4', 26 - x * 1.5, 2 + Math.abs(x) * 0.5, 25, 7, 1); eyes(o, [[21, 12], [30, 12]], look); cheek(o, 18, 17); cheek(o, 33, 17);
      if (say || up) { o.e('orange', 26, 17.4, 4.4, 2); o.e('orange', 26, 20.4, 3.4, 1.8); o.r('#8c2230', 23, 19, 6, 1); } else { o.e('orange', 26, 18, 4.4, 2.3); o.r('#a8481a', 23, 18, 7, 1); }
      if (!up && !walk) o.move(0, 0, 0.07 - lift * 0.13, 26, 20, () => { flute(); o.e('yellow', 33, 25 - (keys === 1), 4.6, 3, -0.7); o.e('yellow', 40, 26.6 - (keys === 2), 3.4, 2.6, -0.9); });
    });
    o.e('red', 25 + x * 0.5, 25, 8, 2.4); o.r('#ff9a8c', 20, 24, 6, 1);
    if (up) o.e('yellow', 38, 25 - (up === 1 ? 0 : 2), 3.2, 6, 0.6);
    if (walk) { const a = walk === 1 ? 0 : 1; o.e('yellow', 15 - a, 31 - a * 2, 6, 4, 0.4 + a * 0.5); }
  },
  /* an owl with a violin. bow: where the bow is, 0 to 4 · ears: tufts up, 1 · spin: the head turns right round, 0 to 3 · wing: its left wing opens, 0 or 1 */
  owl(o, { x = 0, y = 0, tilt = 0, look = 0, bow = 1, ears = 0, spin = 0, foot = 0, up = 0 }) {
    o.e('orange', 19, 42 - (foot < 0 ? 2 : 0), 3, 1.4); o.e('orange', 29, 42 - (foot > 0 ? 2 : 0), 3, 1.4);
    if (up) { const a = up === 1 ? 0 : 3; o.e('owl', 7, 22 - a, 4, 9, -0.75 - a * 0.08); o.e('owl', 41, 22 - a, 4, 9, 0.75 + a * 0.08); }
    o.e('owl', 24, 28, 14, 14); o.e('cream', 24, 32, 9, 9.4); for (const [u, v] of [[20, 29], [25, 29], [22, 32], [27, 32], [20, 35], [25, 35], [22, 38], [27, 38]]) o.r('#b48f74', u, v, 2, 1);
    o.move(spin ? 0 : x, y, tilt * 0.13, 24, 23, () => {
      const t = ears ? 0.35 : 0; o.e('owl', 24, 14, 14, 10.5); o.e('owl', 13, 6 - ears, 3, 4.6 + ears, -0.5 + t); o.e('owl', 35, 6 - ears, 3, 4.6 + ears, 0.5 - t);
      const f = spin ? 0 : x * 0.7;   // the face goes further to the side than the head: it looks round
      if (spin === 2) { for (const [u, v] of [[19, 11], [27, 11], [23, 14], [17, 16], [29, 16], [23, 18]]) o.r('#4a3060', u, v, 3, 1); return; }
      const face = spin === 1 ? [[33, 5]] : spin === 3 ? [[15, 5]] : [[18 + f, 6], [30 + f, 6]];
      for (const [u, r] of face) {
        o.e('cream', u, 14, r, 6.2); o.e('brass', u, 14, r * 0.66, 4.2);
        if (look === 1) { o.e('owl', u, 14, 4.2, 4.4, 0, false); o.l('#2a1420', u - 3, 15, u + 3, 15); }
        else if (look === 2) { o.e('owl', u, 14, 4.2, 4.4, 0, false); o.l('#2a1420', u - 3, 14, u - 1, 16); o.l('#2a1420', u - 1, 16, u + 1, 16); o.l('#2a1420', u + 1, 16, u + 3, 14); }
        else if (look === 5) { o.e('night', u, 14, 1.4, 1.6, 0, false); o.r('#ffffff', u - 1, 13); }
        else { const s = look === 3 ? -1 : look === 4 ? 1 : 0; o.e('night', u + s, 14, 2.4, 2.7, 0, false); o.r('#ffffff', u + s - 2, 12, 2, 1); }
      }
      o.e('orange', spin === 1 ? 38 : spin === 3 ? 10 : 24 + f * 1.5, 18.5, 2, 2.4);
    });
    o.e('wood', 15, 29, 5, 4.4, -0.5); o.e('wood', 21, 26.5, 4, 3.8, -0.5); o.l('#3a1a10', 22, 25, 33, 19, 2); o.r('#6e2f18', 33, 17, 3, 3); o.l('#fff1c8', 13, 30, 31, 20); o.r('#3a1a10', 16, 27, 1, 3);
    if (up) { o.l('#8a4b2a', 43, 16 - up, 34, 0, 1); o.l('#fff6e2', 44, 16 - up, 35, 0, 1); return; }
    const b = bow * 3 - 5; o.e('owl', 36 + b * 0.25, 27 + b * 0.15, 4, 7.4, 0.5 - b * 0.03);
    o.l('#8a4b2a', 6 + b, 20 + b * 0.4, 32 + b, 33 + b * 0.4, 1); o.l('#fff6e2', 6 + b, 21 + b * 0.4, 32 + b, 34 + b * 0.4, 1); o.e('owl', 33 + b * 0.8, 33.5 + b * 0.35, 3.4, 3); o.e('owl', 9, 30, 3.4, 5);
  },
  /* a bear inside a tuba. puff: cheeks and the bell of the tuba, 0 to 2 · ears -1 to 1 · keys: which paw presses · foot */
  bear(o, { x = 0, y = 0, tilt = 0, look = 0, puff = 0, ears = 0, keys = 0, foot = 0, up = 0, say = 0 }) {
    o.e('bear', 16, 40 - (foot < 0 ? 2 : 0), 5, 3, foot < 0 ? 0.3 : 0); o.e('bear', 32, 40 - (foot > 0 ? 2 : 0), 5, 3, foot > 0 ? -0.3 : 0); o.e('bear', 24, 31, 14, 11.6); o.e('snout', 24, 33, 9, 8);
    o.move(x, y, tilt * 0.1, 24, 25, () => {
      const w = Math.abs(ears); o.e('bear', 13 + ears, 7 - w * 0.5, 4.4, 4.4); o.e('bear', 33 + ears, 7 - w * 0.5, 4.4, 4.4); o.e('snout', 13 + ears, 7.4 - w * 0.5, 2.2, 2.2); o.e('snout', 33 + ears, 7.4 - w * 0.5, 2.2, 2.2); o.e('bear', 23, 15, 13, 11);
      if (say || up) { o.e('snout', 22, 19.4, 6, 4.8); o.e('red', 22, 21.4, 3, 2.2, 0, false); o.r('#4a1020', 20, 20, 5, 1); } else o.e('snout', 22, 19.4, 6, 4.4);
      if (puff) { o.e('bear', 14.5 - puff * 0.5, 20, 3 + puff * 0.8, 2.6 + puff * 0.7, 0, false); o.e('bear', 30 + puff * 0.5, 20, 3 + puff * 0.8, 2.6 + puff * 0.7, 0, false); }
      cheek(o, 12 - (puff > 1), 19); cheek(o, 31 + (puff > 1), 19); o.r('#2a1420', 20, 16, 4, 2); eyes(o, [[16, 12], [27, 12]], look, 2, 3);
    });
    o.e('teal', 24 + x * 0.5, 25.4, 9, 2);
    const lean = up ? 0.1 : puff ? 0.03 : 0;
    o.move(0, up ? -1 : 0, lean, 33, 36, () => {
      const b = puff * 0.9; o.e('brass', 38, 8 - b * 0.4, 8 + b, 4.6 + b * 0.5, 0.25); o.e('wood', 38, 7 - b * 0.4, 5.4 + b, 2.4 + b * 0.3, 0.25, false); for (let i = 0; i < 5; i++) o.l(RAMP.brass[[1, 3, 2, 2, 0][i]], 36 + i, 12, 36 + i, 33);
      o.e('brass', 33, 33, 9, 7.4); o.e('bear', 33, 33, 5, 3.6, 0, false); o.l('#f4c542', 23, 22, 30, 27, 2); o.r('#fff1a0', 22, 21, 2, 2); for (const v of [28, 31, 34]) o.r('#fff1a0', 31, v, 3, 2);
    });
    if (up) { const a = up === 1 ? 0 : 2; o.e('bear', 8 - a * 0.5, 22 - a, 3.6, 7, -0.6 - a * 0.12); o.e('snout', 5 - a, 17 - a, 1.8, 1.8, 0, false); } else o.e('bear', 24 + (keys === 1), 32 - (keys === 1), 5, 3.6, 0.6);
    o.e('bear', 40, 30 - (keys === 2), 4, 4.6);
  }
};
/* 48 wide and 44 high, standing on the lower edge: for icons and shadows. f: 1 is a picture of it playing */
const PLAYS = { frog: { l: 0, r: 2, say: 1, look: 0 }, duck: { lift: 1, look: 2, tilt: -1 }, owl: { bow: 3, look: 2, tilt: 1 }, bear: { puff: 2, tilt: -1 } };
const guestPic = (id, f = 0) => sculpt(`${id}-${f}`, 48, 44, o => GUEST[id](o, f ? PLAYS[id] : {}));
/* one moment of the dance, with room around it for arms and ears: 64 wide and 62 high, the feet in the middle at 60. Each pose is drawn once and kept */
const SHEET = { w: 64, h: 62, x: 32, foot: 60 };
const posePic = (id, p) => { let key = id; for (const k in p) if (p[k]) key += k + p[k]; return sculpt(key + '/', SHEET.w, SHEET.h, o => GUEST[id](o, p), 8, 16); };
const putGuest = (p, pic, x, foot, z) => p.drawImage(pic, x - SHEET.x * z, foot - SHEET.foot * z, SHEET.w * z, SHEET.h * z);
/* for the ducks' crossing, the frog that rides a fish, and the owl that looks over the lanes */
const ducklingPic = f => sculpt('duckling' + f, 18, 17, o => { o.r('#dd6e24', 6 + f, 15, 2, 1); o.r('#dd6e24', 10 - f, 15, 2, 1); o.e('yellow', 7.5, 11, 5.4, 3.8); o.e('yellow', 11, 6, 4.4, 4.2); eye(o, 12, 5, 2); o.r('#ff9a40', 15, 7, 2, 2); o.r('#eca92e', 5, 10, 4, 2); });
const riderPic = f => sculpt('rider' + f, 26, 18, o => { if (f) { o.l('#46994a', 4, 15, 9, 10, 2); o.l('#46994a', 22, 15, 17, 10, 2); } else { o.e('green', 5, 13, 4, 3); o.e('green', 21, 13, 4, 3); } o.e('green', 13, 11, 8, 5.4); o.e('green', 8, 5, 3.4, 3.4); o.e('green', 18, 5, 3.4, 3.4); o.e('skin', 8, 5, 2.2, 2.2); o.e('skin', 18, 5, 2.2, 2.2); o.r('#1c0f1e', 8, 4, 1, 2); o.r('#1c0f1e', 18, 4, 1, 2); o.r('#245a34', 9, 11, 9, 1); });
const padPic = () => sculpt('lily', 26, 8, o => { o.e('green', 13, 4, 11, 2.8); o.r('#2c6b3c', 13, 1, 1, 3); o.r('#ffb6d2', 18, 2, 3, 2); o.r('#ffffff', 19, 2); });
