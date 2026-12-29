/* The scoreboard at the end: a small arcade show in big pixels, taken over from the first game (js_piano_board.js).
   Lamps run round the board, the score counts up, stars slam in, the band stands beside it, and an audience of ears looks on.
   256 x 112 dots, enlarged by whole screen dots. Everything it shows is also on the page as words. */
'use strict';
const ARC = { w: 256, h: 112, x: null, t0: 0, last: 0, RUN: 1500, STAR: 340 };
const BRD = { x: 73, y: 45, w: 110, h: 43 };
/* a word in arcade letters, made from the ordinary bold letters by keeping only whole dots */
function pixText(t, px, max, cols) {
  const key = 'txt' + [t, px, max, cols].join(); if (bigPix.has(key)) return bigPix.get(key);
  const c = document.createElement('canvas'), p = c.getContext('2d', { willReadFrequently: true }), font = s => `700 ${s}px Bai,sans-serif`;
  p.font = font(px); while (px > 9 && p.measureText(t).width > max - 4) p.font = font(--px);
  const w = Math.ceil(p.measureText(t).width) + 2, up = Math.round(px * 1.55), h = up + Math.round(px * 0.45); c.width = w; c.height = h; p.font = font(px); p.fillStyle = '#fff'; p.fillText(t, 1, up);
  const d = p.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 118, v = document.createElement('canvas'); v.width = w + 4; v.height = h + 5;
  const o = v.getContext('2d'), dot = (col, x, y) => { o.fillStyle = col; o.fillRect(x, y, 1, 1); };
  for (const pass of [0, 1, 2]) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) {
    if (!pass) for (let q = 1; q < 4; q++) for (const a of [-1, 0, 1]) dot('#3d1030', x + 2 + a, y + 1 + q);
    else if (pass === 1) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) dot('#5a1438', x + 2 + a, y + 1 + b);
    else dot(cols[Math.max(0, Math.min(3, Math.floor((y - up + px * 0.74) / (px * 0.76) * 4)))], x + 2, y + 1);
  }
  v.mid = up - px * 0.36; bigPix.set(key, v); return v;
}
const bigStar = on => pix('arcstar' + on, 17, 17, (r, sym) => { const S = [1, 1, 3, 3, 5, 15, 13, 11, 9, 9, 11, 11], O = [3, 3, 5, 5, 9, 17, 17, 15, 13, 11, 11, 13, 13, 13]; sym(on ? '#7a3a08' : '#0a1230', 8.5, 0, O); sym(on ? '#ffd23f' : '#26345f', 8.5, 1, S); if (on) { sym('#fff3b0', 8.5, 2, [1, 1, 3, 3]); r('#fff3b0', 3, 6, 6, 1); r('#ff9d2e', 5, 10, 8, 1); } r(on ? '#7a3a08' : '#0a1230', 6, 11, 5, 2); });
const CROWN = ['...o.....o.....o...', '..oao...oao...oao..', '.oaao..oaaao..oaao.', '.oaaao.oabao.oaaao.', '.oaaaaoaabaaoaaaao.', '.oabaaaaabaaaaabao.', '.ocaaaaaaaaaaaaaco.', '.occrccccbccccrcco.', '..ooooooooooooooo..'];
const crownPic = () => pix('crown', 19, 9, r => CROWN.forEach((q, y) => [...q].forEach((c, x) => { if (c !== '.') r({ o: '#7a3a08', a: '#ffd23f', b: '#fff3b0', c: '#f09a2a', r: '#ff5d73' }[c], x, y); })));
/* one head in the audience, seen from behind: a dog's ears hang, a cat's stand */
const headPic = (cat, c, rim) => pix('head' + cat + c, 13, 14, (r, sym) => { const ears = (col, d) => { if (cat) [[2, 0, 1], [1, 1, 3], [1, 2, 4], [1, 3, 4]].forEach(([x, y, n]) => { r(col, x, y + d, n); r(col, 13 - x - n, y + d, n); }); else { r(col, 0, 3 + d, 2, 6); r(col, 11, 3 + d, 2, 6); r(col, 1, 2 + d, 3, 2); r(col, 9, 2 + d, 3, 2); } }, W = [7, 9, 11, 11, 11, 11, 9]; ears(rim, 0); sym(rim, 6.5, 2, W); ears(c, 1); sym(c, 6.5, 3, W); r(c, 4, 9, 5, 5); });
function arcBack(look) {
  const L = LANDS[look], { w, h } = ARC;
  return pix('arc' + look, w, h, r => {
    for (let y = 0; y < h; y++) r(mix(L.sky[0], L.sky[1], y / h), 0, y, w, 1);
    for (let x = 0; x < w; x++) { const y = 74 - Math.round(7 * (1 + Math.sin(x / 26 + 2) * 0.7 + Math.sin(x / 9) * 0.25)); r(L.far, x, y, 1, h - y); }
    for (let i = 0, x = 3; x < w - 44; i++, x += 12 + Math.floor(roll(i + 7) * 14)) L.grow((c, dx, dy, a, b) => r(c, x + dx, 92 + dy, a, b), roll(i + 61));
    r(L.top, 0, 92, w, 2); r(L.body, 0, 94, w, 5); r(L.deep, 0, 99, w, h);
    for (const x of [BRD.x + 17, BRD.x + 89]) { r('#1a1236', x - 1, 84, 6, 14); r('#6a5aa8', x, 84, 4, 13); r('#9d8cdc', x, 84, 1, 13); }
  });
}
const mix = (a, b, u) => { const n = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = n(a), B = n(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(' ')})`; };

/* x: { score, stars, crown, home, pct, title, look } */
function boardOpen(x) { ARC.x = x; ARC.t0 = performance.now(); ARC.last = 0; boardFit(); boardSounds(x); boardDraw(ARC.t0); }
function boardFit() {
  const cv = $('arc'), W = innerWidth, H = innerHeight, d = devicePixelRatio || 1, side = H <= 520, box = side ? W * 0.52 : W - 12, room = side ? H * 0.62 : H * 0.4, z = Math.max(1, Math.floor(Math.min(box / ARC.w, room / ARC.h) * d) / d);
  cv.width = ARC.w; cv.height = ARC.h; cv.style.width = ARC.w * z + 'px'; cv.style.height = ARC.h * z + 'px'; cv.parentElement.style.setProperty('--z', z + 'px');
}
/* the audience: whoever finishes is clapped, a round that got home is cheered, more for every star */
function boardSounds(x) {
  Sound.newBus(); const t = Sound.now() + 0.05, run = calm.matches ? 0 : ARC.RUN / 1000;
  if (run) [60, 62, 64, 67, 69, 72, 74, 76].slice(0, 3 + Math.round(x.pct / 20)).forEach((m, i) => Sound.note('key', m, t + i * run / 9, 0.2, 0.22));
  for (let i = 0; i < x.stars; i++) { const at = t + run + i * ARC.STAR / 1000; Sound.note('key', [72, 76, 79, 84][i], at, 0.8, 0.5); Sound.note('key', [60, 64, 67][i], at, 0.8, 0.35); }
  const after = t + run + 0.25; if (!x.stars) Sound.note('key', 64, t + run, 0.8, 0.35);
  Sound.sample('crowd', x.stars ? 'clapmany' : 'clapfew', after, x.stars ? 0.5 : 0.45);
  if (x.stars) Sound.sample('crowd', 'cheer' + x.stars, after + 0.15, 0.34);
}
function boardDraw(now) {
  const { x, w, h } = ARC; if (!x || now - ARC.last < 30) return; ARC.last = now;
  const p = $('arc').getContext('2d'), still = calm.matches, t = still ? 1e6 : now - ARC.t0, run = t < ARC.RUN, k = run ? 1 - (1 - t / ARC.RUN) ** 2 : 1, beat = now / 1000, mood = run ? 'run' : x.home ? 'win' : x.pct >= 50 ? 'near' : 'low', starAt = i => t - ARC.RUN - (i - 1) * ARC.STAR;
  const shown = Math.round(x.score * k).toLocaleString('en'); if ($('endScore').textContent !== shown) $('endScore').textContent = shown;
  const slam = !still && [1, 2, 3].some(i => i <= x.stars && starAt(i) > 90 && starAt(i) < 200);
  p.setTransform(1, 0, 0, 1, 0, 0); p.imageSmoothingEnabled = false; if (slam) { const s = Math.floor(now / 30) % 2 ? 1 : -1; p.translate(s, s); }
  const r = (c, a, b, m = 1, q = 1) => { p.fillStyle = c; p.fillRect(a, b, m, q); }, put = (im, a, b, z = 1) => p.drawImage(im, Math.round(a + im.width / 2 * (1 - z)), Math.round(b + im.height / 2 * (1 - z)), im.width * z, im.height * z);
  p.drawImage(arcBack(x.look), 0, 0);
  for (let i = 0; i < 34; i++) if (still || (beat * 0.7 + roll(i + 3) * 9) % 3 > 0.7) r(i % 4 ? '#ffffff66' : '#ffffffcc', Math.floor(roll(i) * w), Math.floor(roll(i + 300) * 50));
  if (x.home && !still && !run && t < ARC.RUN + 9000) for (let i = 0; i < 24; i++) { const a = (t - ARC.RUN) / (2600 + roll(i + 5) * 1600) + roll(i + 80) - 1; if (a < 0 || a > 2) continue; const q = a % 1, im = treat(i % 3); put(im, roll(i + 31) * (w - 8) + Math.sin(q * 9 + i) * 4 - im.width * 0.25, q * (h + 20) - 14, 0.5); }
  put(housePic(x.home && !run ? 1 : 0), 214, 57);
  /* the board: lamps run round it, dark and empty behind the figures */
  const { x: bx, y: by, w: bw, h: bh } = BRD; r('#12082c', bx - 1, by - 1, bw + 2, bh + 2); r('#7a2450', bx, by, bw, bh); r('#c23a68', bx, by, bw, 1); r('#12082c', bx + 5, by + 5, bw - 10, bh - 10); r('#150b1c', bx + 6, by + 6, bw - 12, bh - 12);
  const lamps = []; for (let i = 0; i < 22; i++) lamps.push([bx + 2 + i * 5, by + 2]); for (let i = 1; i < 7; i++) lamps.push([bx + bw - 3, by + 2 + i * 6]); for (let i = 21; i >= 0; i--) lamps.push([bx + 2 + i * 5, by + bh - 3]); for (let i = 6; i > 0; i--) lamps.push([bx + 2, by + 2 + i * 6]);
  lamps.forEach(([a, b], i) => { const on = still ? i % 2 : x.home && !run ? (Math.floor(beat * 5) + i) % 2 : (i - Math.floor(beat * 14) % 400 + 400) % 4 < 2; r(on ? '#ffe27a' : '#6b2a3a', a, b, 2, 2); if (on) r('#ffffff', a, b); });
  const x0 = bx + 7, ty = by + bh - 10, full = Math.round(x.pct * k / 100 * 32); for (let a = 0; a < 32; a++) r(a < full ? (a < 15 ? '#ff7a4a' : a < 26 ? '#ffb347' : '#ffe27a') : '#3a2430', x0 + a * 3, ty, 2, 3);
  const cx = bx + bw / 2;
  for (const i of [1, 2, 3]) { const sx = cx + (i - 2) * 24 - 8, sy = i === 2 ? 26 : 29, a = i <= x.stars ? starAt(i) : -1; put(bigStar(0), sx, sy); if (a < 0) continue; put(bigStar(1), sx, sy, still || a > 170 ? 1 : 3 - 2 * a / 170);
    if (!still && a > 130 && a < 520) for (let q = 0; q < 10; q++) { const an = q / 10 * 6.283, e = 9 + (a - 130) / 22; r(q % 2 ? '#fff3b0' : '#ffb347', Math.round(sx + 8 + Math.cos(an) * e), Math.round(sy + 8 + Math.sin(an) * e)); } }
  if (!run) { const title = pixText(x.title, 18, w - 20, x.home ? ['#fff6c8', '#ffd84f', '#ff9d2e', '#f0622a'] : ['#ffffff', '#d8e8ff', '#9cc3ff', '#6f94e6']), a = still ? 1 : Math.min(1, (t - ARC.RUN) / 140); put(title, cx - title.width / 2, 17 - title.mid + (still || !x.home ? 0 : Math.round(Math.sin(beat * 3))), a < 1 ? 2.2 - 1.2 * a : 1); }
  /* the band */
  const pet = (who, px, mir) => {
    let row = who * 2, col = still ? 0 : Math.floor(beat * (mood === 'run' ? 14 : 8)) % 8, dy = 0;
    if (mood === 'win') { row = 8 + who; col = 0; dy = still ? 0 : Math.abs(Math.sin(beat * 5.2 + who * 1.2)) * 7; } else if (mood === 'near') dy = still ? 0 : Math.max(0, Math.sin(beat * 6 + who * 2)) * 2.4; else if (mood === 'low') { row = 8 + who; col = 1; dy = still ? 0 : -Math.max(0, Math.sin(beat * 1.6 + who)) * 0.9; }
    r('#12081c55', px - 12, 91, 24, 2); if (!pets.naturalWidth) return;
    p.save(); p.translate(px, 92 - Math.round(dy)); if (mir) p.scale(-1, 1); drawPet(p, row, col, -24, -44, 1, who === 0 && x.crown ? '' : undefined); p.restore();
    if (who === 0 && x.crown && !run) { const [a, b] = headAt(row, col), [c, d] = headAt(0, 0); put(crownPic(), px - 1 + a - c, 44 - Math.round(dy) + b - d); }
  };
  pet(2, 20); pet(0, 50); pet(1, 202, true);
  /* the audience, with its paws in the air when the band got home */
  for (const paws of [0, 1]) if (!paws || (mood === 'win' && !run)) for (let i = 0; i < 19; i++) {
    const [c, rim] = [['#1a1440', '#4a3f8a'], ['#231a35', '#5d4a72'], ['#101a3c', '#38508c']][i % 3], up = still ? 0 : mood === 'win' ? Math.abs(Math.sin(beat * 5 + roll(i + 9) * 6)) * 5 : mood === 'low' ? 0 : Math.max(0, Math.sin(beat * 2.6 + roll(i + 9) * 6)) * 1.6, X = i * 14 - 4, Y = 99 - up + (i % 2) * 2;
    if (!paws) { put(headPic(+(roll(i + 44) > 0.5), c, rim), X, Y); continue; }
    const open = still || Math.floor(beat * 7 + roll(i + 21) * 2) % 2; for (const s of [-1, 1]) { const q = X + 6 + s * (open ? 6 : 2), y = Math.round(Y) - (open ? 2 : 4); r(rim, q - 1 + s, y + 2, 2, 8); r('#12082c', q - 2, y - 1, 5, 4); r(['#e9d3b4', '#d9c6ea', '#c6d6f2'][i % 3], q - 1, y - 1, 3, 3); r('#e58fa6', q, y + 1); }
  }
}
