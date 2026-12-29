/* The six places of the tour, painted once in big pixels, by day's end and with every light on. The better the band plays, the more
   of the lit picture shows, and the lanterns on the string light up one after another. What moves is drawn for every frame. */
'use strict';
const PLACE = {
  lantern: { sky: ['#1b1546', '#4b2460', '#a9465e', '#f2935c'], hills: ['#6b2c5a', '#4b1f4c', '#2c1238'], moon: '#ffdca0', lamp: '#ffb454', drift: ['#ffd98a', 1, -1], lane: '#190c28' },
  aurora: { sky: ['#071231', '#10305a', '#1f6680', '#6db4b4'], hills: ['#5c8fb0', '#3b6a8c', '#1f4262'], moon: '#f2fbff', lamp: '#ffd98a', drift: ['#ffffff', 1, 1], lane: '#0c1430' },
  sakura: { sky: ['#2b1848', '#7c3c78', '#d9738c', '#ffc3a6'], hills: ['#8a4a78', '#5e3264', '#37204a'], moon: '#ffe6ee', lamp: '#ffa3c4', drift: ['#ffc2d8', 2, 1], lane: '#1e0f2c' },
  forest: { sky: ['#050f22', '#0b2a3a', '#14524f', '#3b8f6c'], hills: ['#1a5450', '#0f3a40', '#08222e'], moon: '#dffbe6', lamp: '#8dffc2', drift: ['#c8ff8a', 1, -1], lane: '#08131f' },
  fair: { sky: ['#150b3a', '#3c1b6c', '#8a2f83', '#e8697e'], hills: ['#5a2470', '#3c1858', '#220e3c'], moon: '#ffe9b8', lamp: '#ff7ac0', drift: ['#ffe27a', 1, -1], lane: '#170b2c' },
  hall: { sky: ['#2a0c18', '#4a1424', '#6b1e2c', '#8f2f34'], hills: ['#5a1826', '#42101e', '#2a0914'], moon: '', lamp: '#ffd98a', drift: ['#ffe9b0', 1, -1], lane: '#16080f' }
};
const DREAM = { sky: ['#17104e', '#3a2690', '#7a4ac0', '#d98ad0'], hills: ['#5b3a9c', '#40277f', '#28195c'], moon: '#f6ecff' };
const SC = { key: '', px: 3, w: 0, h: 0, pics: null };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hexOf = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), mixHex = (a, b, u) => { const A = hexOf(a), B = hexOf(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };

/* ---------- things that stand in a place. r(color, x, y, w, h); x, y: where it touches the ground ---------- */
const THING = {
  pine(r, x, y, k, lit) { const n = 4 + Math.floor(k * 4), c = k > 0.5 ? '#1c5f63' : '#23746f', d = shade(c, 0.72); r('#4b3428', x - 1, y - 5, 3, 5); for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const w = 1 + 2 * j + 2 * (n - 1 - i), yy = y - 5 - (n - i) * 4 + j; r(j < 2 ? '#dff2f8' : c, x - (w >> 1), yy, w); r(j < 2 ? '#a9cfe0' : d, x + 1, yy, (w >> 1)); } if (lit && k > 0.35) for (let i = 0; i < n; i++) r(['#ffd76a', '#ff8a8a', '#8fe0ff'][i % 3], x - n + i + ((i * 5) % n), y - 7 - i * 4, 1, 1); },
  cherry(r, x, y, k) { const s = 0.8 + k * 0.6, h = Math.round(16 * s); r('#4a2b38', x - 1, y - h, 3, h); r('#6b4350', x - 1, y - h, 1, h); r('#4a2b38', x - 6, y - h - 2, 6, 2); r('#4a2b38', x + 1, y - h + 2, 7, 2); for (const [dx, dy, q] of [[0, -h - 7, 11], [-9, -h - 2, 8], [9, -h - 1, 8], [-4, -h - 12, 7], [6, -h - 10, 7]]) { const a = Math.round(q * s); for (let j = -a; j <= a * 0.7; j++) { const w = Math.round(Math.sqrt(1 - (j / a) ** 2) * a * 1.15) * 2; r(j < -a * 0.35 ? '#ffd3e0' : j < a * 0.25 ? '#f3a2bf' : '#c96f98', x + dx * s - w / 2, y + dy + j, w); } } for (let i = 0; i < 12; i++) r(i % 2 ? '#fff0f4' : '#e588ac', x + (roll(i + k * 90) - 0.5) * 30 * s, y - h - roll(i * 3 + k * 50) * 18 * s + 4, 2, 1); },
  house(r, x, y, k, lit) { const w = 20 + Math.floor(k * 10), h = 12 + Math.floor(k * 5), roof = ['#8a3a4a', '#3f4a86', '#7a4a2e'][Math.floor(k * 2.99)]; r('#2a1428', x, y - h, w, h); r('#e8cfa6', x + 1, y - h, w - 2, h); r('#b99a78', x + w - 5, y - h, 4, h); for (let j = 0; j < 8; j++) { r(shade(roof, 0.6), x - 4 + j - 1, y - h - j - 1, w + 8 - 2 * j + 2); r(j % 3 ? roof : mixHex(roof, '#ffffff', 0.18), x - 4 + j, y - h - j - 1, w + 8 - 2 * j); } const on = lit ? '#ffe08a' : '#4a4668'; for (let i = 0; i < Math.floor(w / 9); i++) { r('#5b3a30', x + 3 + i * 9, y - h + 3, 5, 6); r(on, x + 4 + i * 9, y - h + 4, 3, 4); r('#5b3a30', x + 5 + i * 9, y - h + 4, 1, 4); } },
  cabin(r, x, y, k, lit) { THING.house(r, x, y, k, lit); const w = 20 + Math.floor(k * 10), h = 12 + Math.floor(k * 5); for (let j = 0; j < 4; j++) r('#eef8fc', x + j, y - h - 5 - j, w - 2 * j); r('#eef8fc', x - 4, y - h - 1, w + 8, 1); },
  mushroom(r, x, y, k, lit) { const s = 4 + Math.floor(k * k * 15), c = (k * 7) % 1 > 0.6 ? ['#3fb8a0', '#8ff5d2'] : (k * 7) % 1 > 0.3 ? ['#5a7fd8', '#a9ccff'] : ['#b060c0', '#f0a8f0'], h = Math.round(s * 1.1); r('#a7c8b8', x - 1, y - h, 3, h); r('#e0f5e4', x - 1, y - h, 1, h); for (let j = 0; j < s * 0.7; j++) { const w = Math.round(Math.sqrt(1 - ((s * 0.7 - j) / (s * 0.75)) ** 2) * s) * 2 + 1; r(lit ? mixHex(c[0], c[1], 0.35) : shade(c[0], 0.6), x - (w >> 1), y - h - Math.floor(s * 0.7) + j, w); } if (lit) for (let i = 0; i < 4; i++) r(c[1], x - s * 0.6 + i * s * 0.36, y - h - 2 - (i % 2) * 2, 2, 1); },
  trunk(r, x, y, k) { const w = 8 + Math.floor(k * 9), c = '#10262c'; r(c, x, 0, w, y); r('#1b3a3c', x, 0, 2, y); r('#0a1a20', x + w - 3, 0, 3, y); for (let i = 0; i < 6; i++) r('#0a1a20', x + 2 + roll(i + k * 99) * (w - 5), roll(i * 7 + k * 40) * y, 1, 8); for (let j = 0; j < 6; j++) r(c, x - j - 1, y - 6 + j, w + 2 * j + 2, 1); r('#2f6b52', x, y * 0.3 + k * 40, w, 2); for (let i = 0; i < 4; i++) r('#2f6b52', x + i * (w / 4), y * 0.3 + k * 40 + 2, 1, 2 + (i * 7) % 5); },
  tent(r, x, y, k, lit) { const w = 24 + Math.floor(k * 8), c = [['#e4565a', '#fff1dc'], ['#3a8fd0', '#fff1dc'], ['#f0a52e', '#fff1dc']][Math.floor(k * 2.99)]; r('#4a2438', x + 1, y - 12, w - 2, 12); r(lit ? '#ffcf7a' : '#6a4450', x + 3, y - 10, w - 6, 7); for (let i = 0; i < 4; i++) r(['#e4565a', '#8fd06a', '#f4c542', '#ff9ac0'][i], x + 5 + i * 5, y - 6, 3, 3); r('#8a4a34', x + 1, y - 4, w - 2, 4); for (let i = 0; i < w; i++) { const col = c[Math.floor(i / 4) % 2], top = 6 - Math.round(Math.abs(i - w / 2) / w * 8); r(col, x + i, y - 14 - top, 1, top + 2 + (Math.floor(i / 4) % 2)); } },
  chedi(r, x, y, k, lit) { const c = lit ? ['#ffd76a', '#fff3b8', '#c98f22'] : ['#a3743c', '#c79a58', '#744c28']; [[30, 4], [26, 4], [22, 3]].reduce((h, [w, t]) => { r(c[2], x - w / 2, y - h - t, w, t); r(c[0], x - w / 2, y - h - t, w * 0.6, t); return h + t; }, 0); for (let j = 0; j < 16; j++) { const w = Math.round(20 * Math.cos(j / 16 * 1.25)); r(c[0], x - w / 2, y - 12 - j, w); r(c[1], x - w / 2 + 2, y - 12 - j, Math.max(1, w * 0.2)); r(c[2], x + w / 2 - w * 0.25, y - 12 - j, w * 0.25); } for (let j = 0; j < 26; j++) { const w = Math.max(1, Math.round((26 - j) / 5) * (j % 3 ? 1 : 1.3)); r(c[j % 3 ? 0 : 2], x - w / 2, y - 28 - j, w); } r('#fff3b8', x, y - 56, 1, 3); },
  arch(r, x, y, k, lit) { r('#d4574a', x, y - 26, 3, 26); r('#d4574a', x + 26, y - 26, 3, 26); r('#8e2f34', x + 2, y - 26, 1, 26); r('#8e2f34', x + 28, y - 26, 1, 26); r('#d4574a', x - 3, y - 22, 35, 3); r('#3a1c30', x - 6, y - 31, 41, 2); r('#e4675a', x - 5, y - 29, 39, 3); if (lit) r('#ffe08a', x + 13, y - 19, 3, 4); }
};
const GROWS = { lantern: [['house', 34], ['house', 44]], aurora: [['pine', 13], ['pine', 19], ['cabin', 64]], sakura: [['cherry', 34], ['arch', 70], ['cherry', 40]], forest: [['mushroom', 34], ['mushroom', 46]], fair: [['tent', 38], ['chedi', 60], ['tent', 42]], hall: [] };

function paintPlace(look, w, h, kind, moon = 'menu') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const p = c.getContext('2d'), lit = kind === 'lit', L = kind === 'dream' ? { ...PLACE[look], ...DREAM } : PLACE[look];
  const r = (col, x, y, a = 1, b = 1) => { p.fillStyle = col; p.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(a)), Math.max(1, Math.round(b))); };
  /* the sky: four colours, dots between them */
  const img = p.createImageData(w, h), sky = L.sky.map(hexOf), end = look === 'hall' ? 1 : 0.86;
  for (let y = 0; y < h; y++) { const v = Math.min(2.999, y / h / end * 3), i = Math.floor(v), f = Math.round((v - i) * 6) / 6, fine = (v - i) * 6 % 1; for (let x = 0; x < w; x++) { const up = BAYER[(y & 3) * 4 + (x & 3)] / 16 < fine * 0.9 ? 1 / 12 : -1 / 12, u = Math.max(0, Math.min(1, f + up * 0.9)), o = (y * w + x) * 4; for (let q = 0; q < 3; q++) img.data[o + q] = (sky[i][q] + (sky[i + 1][q] - sky[i][q]) * u) * (lit ? 1.08 : kind === 'dream' ? 1 : 0.8); img.data[o + 3] = 255; } }
  p.putImageData(img, 0, 0);
  if (look === 'hall' && kind !== 'dream') { paintHall(r, w, h, lit); return c; }
  for (let i = 0; i < w * h / 900; i++) { p.globalAlpha = 0.25 + 0.6 * roll(i + 200); r('#ffffff', roll(i * 3) * w, roll(i * 5 + 1) * h * 0.55, roll(i) < 0.08 ? 2 : 1, 1); } p.globalAlpha = 1;
  if (L.moon && moon) { const m = Math.round(Math.min(w, h) * (look === 'forest' ? 0.13 : 0.085)), low = w > h * 2 && moon === 'play', mx = Math.round(m * (low ? 2.1 : 1.4)), my = Math.round(h * (low ? 0.14 : w > h && w < h * 1.65 ? 0.47 : 0.37)); for (let j = -m; j <= m; j++) { const q = Math.round(Math.sqrt(m * m - j * j)); r(L.moon, mx - q, my + j, q * 2 + 1); r(mixHex(L.moon, L.sky[1], 0.25), mx + q * 0.45, my + j, q * 0.55 + 1); } for (const [a, b, q] of [[-0.4, -0.2, 3], [0.1, 0.4, 4], [-0.1, -0.6, 2]]) r(mixHex(L.moon, L.sky[1], 0.2), mx + a * m, my + b * m, q, Math.max(1, q - 1)); }
  for (let i = 0; i < 5; i++) { const cx = roll(i + 61) * w, cy = h * (0.18 + roll(i + 71) * 0.3), cw = 24 + roll(i + 81) * 40; p.globalAlpha = 0.2; for (let j = 0; j < 5; j++) r(L.sky[3], cx - cw / 2 + j * 3 + (j % 2) * 4, cy - j * 2, cw - j * 9, 2); } p.globalAlpha = 1;
  /* three rows of hills, each with a lighter edge */
  L.hills.forEach((v, k) => { const col = lit ? mixHex(v, L.sky[3], 0.1) : v; for (let x = 0; x < w; x++) { const y = h * (0.62 + k * 0.1) - Math.sin(x / (52 - k * 9) + k * 2.1 + 1) * h * 0.05 - Math.sin(x / 17 + k * 3) * h * 0.014 - Math.abs(Math.sin(x / 6 + k)) * (k < 2 ? 1 : 0); r(col, x, y, 1, h - y); r(mixHex(col, L.sky[3], 0.3), x, y, 1, 1); } });
  const ground = Math.round(h * 0.9), G = { lantern: ['#7a4a4a', '#4a2a3c'], aurora: ['#eaf7fc', '#8fb8ce'], sakura: ['#9fce86', '#4f8258'], forest: ['#2f6b52', '#123236'], fair: ['#8a5a6a', '#4a2850'] }[kind === 'dream' ? 'sakura' : look] || ['#7a4a4a', '#4a2a3c'], gc = kind === 'dream' ? ['#a98af0', '#5a3a9c'] : G;
  if (look === 'forest' && kind !== 'dream') for (let i = 0, x = 4; x < w; i++, x += 30 + roll(i + 5) * 46) THING.trunk(r, x, ground + 2, roll(i + 33) ** 0.6 * (i % 3 ? 0.5 : 1.7));
  for (let row = 0; row < 2; row++) (GROWS[look] || []).forEach(([what, gap], j) => { for (let i = 0, x = roll(j * 7 + row * 3) * gap; x < w; i++, x += gap * (1.1 + roll(i * 3 + j * 11 + row * 5) * 1.6)) if (row || what !== 'chedi') THING[what](r, Math.round(x), ground - (row ? 0 : Math.round(h * 0.045)) + (row ? 2 : 0), roll(i * 5 + j * 17 + row * 29), lit); if (!row && j === GROWS[look].length - 1) for (let x = 0; x < w; x++) r(shade(gc[1], 0.85), x, ground - Math.round(h * 0.045), 1, 40); });
  for (let x = 0; x < w; x++) { const y = ground + Math.round(Math.sin(x / 23) * 1.5); r(gc[0], x, y, 1, 2); r(gc[1], x, y + 2, 1, h); if (roll(x + 77) > 0.9) r(gc[0], x, y + 4 + roll(x) * 14, 2, 1); }
  return c;
}
/* the big theatre: curtains, golden boxes and rows of seats */
function paintHall(r, w, h, lit) {
  const gold = lit ? ['#ffe9a0', '#f4c542', '#a8701c'] : ['#b8904c', '#8a6428', '#4f3414'];
  for (let i = 0; i < 3; i++) { const y = h * (0.3 + i * 0.2); r('#1c0610', 0, y - 16, w, 16); for (let x = 2; x < w; x += 9) { const on = roll(x + i * 31) > 0.35; if (on) { r(lit ? '#6a4a7a' : '#2e1a30', x + 1, y - 7, 5, 5); r(lit ? '#a88ab8' : '#3c2440', x + 2, y - 10, 3, 3); } } r(gold[2], 0, y - 3, w, 9); r(gold[1], 0, y - 3, w, 2); for (let x = 0; x < w; x += 12) { r(gold[0], x + 3, y + 1, 5, 1); r(gold[1], x + 2, y + 2, 7, 2); } r('#1c0610', 0, y + 6, w, 1); }
  for (let x = 0; x < w; x += 58) { r(gold[2], x, 0, 7, h * 0.92); r(gold[1], x, 0, 4, h * 0.92); r(gold[0], x + 1, 0, 1, h * 0.92); r(gold[1], x - 2, h * 0.2, 11, 4); }
  const fold = (x0, x1) => { for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x++) { const q = (Math.sin(x / 3.4) + 1) / 2, far = Math.abs(x - x0) / Math.abs(x1 - x0), low = h * (0.95 - 0.5 * far * far); r(mixHex(lit ? '#8a1426' : '#560c1a', lit ? '#e8404a' : '#9a2030', q), x, 0, 1, low); r(gold[1], x, low - 3, 1, 3); } };
  fold(0, w * 0.13); fold(w, w * 0.87);
  for (let x = 0; x < w; x++) { const q = (Math.sin(x / 4.6) + 1) / 2, y = 12 + Math.abs(Math.sin(x / 29)) * 11; r(mixHex(lit ? '#8a1426' : '#560c1a', lit ? '#e8404a' : '#9a2030', q), x, 0, 1, y); r(gold[0], x, y, 1, 2); }
  r('#5a3020', 0, h * 0.92, w, h); r('#8a5034', 0, h * 0.92, w, 2); for (let x = 0; x < w; x += 22) r('#40200f', x, h * 0.92 + 2, 1, h);
}

/* sizes: one dot of the scene is a whole number of screen dots */
function placeFit(look) {
  const px = Math.max(2, Math.round(V.sh / 190)), moon = V.menu ? 'menu' : V.wide ? 'play' : false, key = [V.W, V.sh, look, moon].join();   // on a phone the lanes would cover the moon
  if (SC.key === key) return; Object.assign(SC, { key, moon, px, w: Math.ceil(V.W / px), h: Math.ceil(V.sh / px), look });
  SC.pics = { dusk: paintPlace(look, SC.w, SC.h, 'dusk', moon), lit: paintPlace(look, SC.w, SC.h, 'lit', moon), dream: null };
}
/* light: 0 to 1, how many lights are on · dream: 0 to 1 · t: seconds · beat: for what moves in time */
function drawPlace(look, light, dream, t, beat) {
  placeFit(look); const { px, w, h, pics } = SC, L = PLACE[look], still = calm.matches, put = pic => g.drawImage(pic, 0, 0, w * px, h * px);
  if (light < 1) put(pics.dusk); if (light > 0) { g.globalAlpha = light; put(pics.lit); g.globalAlpha = 1; }
  if (look === 'aurora') drawAurora(t, light);
  if (look === 'fair') drawWheel(t, light);
  if (look === 'forest') drawSparks(t, light);
  if (dream > 0) { if (!pics.dream) pics.dream = paintPlace(look, w, h, 'dream', SC.moon); g.globalAlpha = dream; put(pics.dream); g.globalAlpha = 1; }
  /* lanterns on a string: they light up from the middle outwards */
  const gap = Math.max(44, V.W / Math.max(6, Math.round(V.W / 88))), n = Math.ceil(V.W / gap), s = px;
  if (look !== 'hall') for (let i = 0; i < n; i++) {
    const swing = still ? 0 : Math.sin(t * 1.3 + i * 1.7) * 0.09, x = (i + 0.5) * gap, y = V.lamps + Math.sin(i * 1.9) * 7 + (i % 2) * 9, order = Math.abs(i + 0.5 - n / 2) / (n / 2), on = clamp01((light - order * 0.8) / 0.12), col = dream > 0.5 ? '#c9b2ff' : L.lamp;
    g.fillStyle = '#1a0d26aa'; g.fillRect(Math.round(x - gap / 2), Math.round(y - 6 * s - Math.abs(Math.sin(i * 1.9)) * 3), Math.ceil(gap), Math.max(1, s / 2)); g.save(); g.translate(x, y - 6 * s); g.rotate(swing); if (on > 0) { g.globalAlpha = on; g.drawImage(glow(col), -11 * s, -7 * s, 22 * s, 22 * s); g.globalAlpha = 1; } g.drawImage(lampPic(on > 0.5 ? col : '#5b4a63'), -3.5 * s, 0, 7 * s, 11 * s); g.restore();
  }
  if (!still) { const [col, size, way] = L.drift, m = V.wide || V.menu ? 42 : 16; g.fillStyle = col; for (let i = 0; i < m; i++) { const u = (t / (9 + roll(i) * 8) + roll(i + 40)) % 1, x = roll(i + 90) * V.W + Math.sin(u * 9 + i) * 16, y = (way > 0 ? u : 1 - u) * V.sh; g.globalAlpha = (look === 'hall' ? 0.35 : 0.75) * Math.min(1, u * 8, (1 - u) * 8); g.fillRect(Math.round(x), Math.round(y), size * px * (size > 1 ? 1 : 0.8), size * px * 0.8); } g.globalAlpha = 1; }
}
const lampPic = col => pix('lamp' + col, 7, 11, (r, sym) => { const d = mixHex(col, '#1a0d26', 0.35), l = mixHex(col, '#ffffff', 0.55); r('#2a1428', 2, 0, 3, 1); sym(col, 3.5, 1, [5, 7, 7, 7, 7, 7, 7, 5]); r(l, 1, 2, 2, 5); r(d, 5, 2, 1, 6); r(d, 0, 4, 7, 1); r(d, 0, 7, 7, 1); r('#2a1428', 2, 9, 3, 1); r(d, 3, 10, 1, 1); });
function drawAurora(t, light) {
  const { px } = SC, still = calm.matches ? 0 : t; g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 2; k++) { const col = k ? '#5a7cff' : '#4dffb8', step = px * 3; for (let x = 0; x < V.W; x += step) { const u = x / V.W * 7 + k * 2, y = V.sh * (0.2 + k * 0.08) + Math.sin(u + still * 0.25) * V.sh * 0.05 + Math.sin(u * 2.3 - still * 0.17) * V.sh * 0.03, tall = V.sh * (0.13 + 0.05 * Math.sin(u * 3.1 + still * 0.4)), a = (0.1 + 0.18 * light) * (0.6 + 0.4 * Math.sin(u * 1.7 + still * 0.5)); if (a <= 0.01) continue; g.fillStyle = col; for (let j = 0; j < 4; j++) { g.globalAlpha = a * (1 - j / 4); g.fillRect(x, Math.round((y - tall * (j + 1) / 4) / px) * px, step, Math.ceil(tall / 4 / px) * px); } } }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
/* the big wheel at the fair turns, and its lamps come on */
function drawWheel(t, light) {
  const { px } = SC, R0 = Math.min(V.sh * 0.24, V.W * 0.3), cx = V.wide || V.menu ? V.W * 0.86 : V.W * 0.72, cy = V.sh * 0.56, a0 = calm.matches ? 0 : t * 0.16, dot = (x, y, s, col) => { g.fillStyle = col; g.fillRect(Math.round(x / px) * px, Math.round(y / px) * px, s * px, s * px); };
  for (let i = 0; i < 40; i++) { const u = i / 40; dot(cx - R0 * 0.35 * u, cy + (V.sh * 0.9 - cy) * u, 2, '#3a1c50'); dot(cx + R0 * 0.35 * u, cy + (V.sh * 0.9 - cy) * u, 2, '#3a1c50'); }
  for (let k = 0; k < 8; k++) { const a = a0 + k / 8 * 6.283; for (let j = 1; j < 12; j++) dot(cx + Math.cos(a) * R0 * j / 12, cy + Math.sin(a) * R0 * j / 12, 1, j % 3 === 0 && light > 0.3 ? '#ffd76a' : '#6a4a8a'); }
  for (let k = 0; k < 48; k++) { const a = a0 + k / 48 * 6.283, on = light > (k * 7 % 48) / 60; dot(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0, on ? 2 : 1, on ? ['#ff7ac0', '#ffe27a', '#7fe0ff'][(k + Math.floor(t * 3)) % 3] : '#7a5a9a'); }
  for (let k = 0; k < 8; k++) { const a = a0 + (k + 0.5) / 8 * 6.283, x = cx + Math.cos(a) * R0, y = cy + Math.sin(a) * R0; dot(x - 3 * px, y, 1, '#2a1240'); g.fillStyle = ['#e4565a', '#3a8fd0', '#f0a52e', '#5fbf6a'][k % 4]; g.fillRect(Math.round((x - 3 * px) / px) * px, Math.round((y + 2 * px) / px) * px, 7 * px, 4 * px); g.fillStyle = light > 0.4 ? '#fff0b0' : '#4a3560'; g.fillRect(Math.round((x - 2 * px) / px) * px, Math.round((y + px) / px) * px, 5 * px, 2 * px); }
  dot(cx - px, cy - px, 3, '#ffd76a');
}
function drawSparks(t, light) {
  const { px } = SC, m = Math.round(10 + light * 40); for (let i = 0; i < m; i++) { const s = calm.matches ? 0 : t, x = (roll(i) + Math.sin(s * 0.2 + i) * 0.03) * V.W, y = V.sh * (0.35 + roll(i + 50) * 0.55 + Math.sin(s * 0.5 + i * 2) * 0.02), a = Math.max(0, Math.sin(s * 1.4 + i * 1.9)); if (a < 0.05) continue; g.globalAlpha = a * 0.8; g.drawImage(glow('#c8ff8a'), x - 4 * px, y - 4 * px, 8 * px, 8 * px); g.globalAlpha = a; g.fillStyle = '#f4ffd0'; g.fillRect(Math.round(x), Math.round(y), px, px); } g.globalAlpha = 1;
}
/* fireworks for a full orchestra: one a beat, in the sky beside the lanes */
function drawFireworks(beat, since, sides) {
  if (calm.matches) return; const { px } = SC;
  for (let i = Math.floor(beat); i > beat - 2.4; i--) {
    if (i < since) break; const u = (beat - i) / 2.4, k = i * 13 + 5, room = sides ? V.x : V.W, x = sides ? (i % 2 ? V.x * (0.15 + roll(k) * 0.7) : V.W - V.x * (0.15 + roll(k) * 0.7)) : room * (0.1 + roll(k) * 0.8), y = V.sh * (0.14 + roll(k + 1) * 0.26), col = ['#ffd76a', '#ff93ad', '#7fd0ff', '#8ff2c0', '#c9a0ff'][((i % 5) + 5) % 5], e = 1 - (1 - u) ** 3;
    for (let j = 0; j < 26; j++) { const a = j / 26 * 6.283 + roll(k + j) * 0.3, q = (j % 2 ? 1 : 0.6) * V.sh * 0.105 * e, s = Math.max(1, Math.round(2.2 * (1 - u))); g.globalAlpha = Math.max(0, 1 - u * 1.05) * (u > 0.5 && (j + Math.floor(beat * 12)) % 3 === 0 ? 0.25 : 1); g.fillStyle = u < 0.15 ? '#ffffff' : col; g.fillRect(Math.round((x + Math.cos(a) * q) / px) * px, Math.round((y + Math.sin(a) * q + u * u * V.sh * 0.05) / px) * px, s * px, s * px); }
  }
  g.globalAlpha = 1;
}
