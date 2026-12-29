/* The six places of the tour. The land with its houses, trees and lamps is a painting in real pixels (assets/place-*.png, made by art/cut.py from
   the raw paintings), once with every lamp on and once at dusk. The sky behind it, the moon, the lantern string and all that moves is drawn here.
   The better the band plays, the more lamps of the town come on, one after another, and all of them breathe with the beat. */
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
const SC = { key: '', px: 3, w: 0, h: 0, pics: null, sky: null, town: null, shine: null, seen: [], step: -1, n: 0, fresh: [] };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hexOf = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), mixHex = (a, b, u) => { const A = hexOf(a), B = hexOf(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };

/* ---------- the paintings ---------- */
const TOWN = {};
function town(look) {
  const T = TOWN[look]; if (T) return T; const N = TOWN[look] = { lit: new Image(), dusk: new Image(), ok: false }; if (typeof PLATES === 'undefined' || !PLATES[look]) return N;
  Promise.all(['', '-dusk'].map((tag, i) => { const m = i ? N.dusk : N.lit; m.src = `assets/place-${look}${tag}.png`; return m.decode(); })).then(() => { N.ok = true; SC.key = ''; Object.keys(PLACE).forEach(town); }, () => 0);   // the one on the screen comes first, then the others
  return N;
}
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/* where the painting stands in a scene of w x h dots: in the middle, its ground a little below the edge, never narrower than the scene */
function standsAt(look, w, h) { const P = PLATES[look], z = Math.max(1, Math.ceil(w / P.w)), low = look === 'hall' ? Math.max(0, Math.round((P.h * z - h) * 0.45)) : Math.round(h * 0.05); return { z, x: Math.round((w - P.w * z) / 2), y: h - P.h * z + low }; }
/* the order in which the lamps come on: here and there, all over the town */
const lampOrder = look => PLATES[look].order || (PLATES[look].order = PLATES[look].lamps.map((l, i) => [roll(i * 7 + 3), l]).sort((a, b) => a[0] - b[0]).map(x => x[1]));
const lampsOn = (look, light) => Math.round(PLATES[look].lamps.length * clamp01((light - 0.02) / 0.94));
/* the town with so much light. shine: a second picture with nothing but the glow round its lamps */
function paintTown(p, shine, look, w, h, light) {
  const T = town(look), at = standsAt(look, w, h), P = PLATES[look], put = (m, a) => { p.globalAlpha = a; p.drawImage(m, at.x, at.y, P.w * at.z, P.h * at.z); p.globalAlpha = 1; };
  p.imageSmoothingEnabled = false; put(T.dusk, 1); if (light > 0) put(T.lit, 0.8 * light);
  lampOrder(look).forEach(([x, y, a, b, tone], i) => {
    const on = i < lampsOn(look, light), src = on ? T.lit : T.dusk; p.drawImage(src, x, y, a, b, at.x + x * at.z, at.y + y * at.z, a * at.z, b * at.z); if (!on || !shine) return;
    const r = Math.min(15, 3 + Math.sqrt(a * b) * 1.5) * at.z; shine.drawImage(glow(P.tones[tone]), at.x + (x + a / 2) * at.z - r, at.y + (y + b / 2) * at.z - r, r * 2, r * 2);
  });
}

/* ---------- the sky behind it ---------- */
function paintSky(look, w, h, kind, moon) {
  const c = canvasOf(w, h), p = c.getContext('2d'), lit = kind === 'lit', L = kind === 'dream' ? { ...PLACE[look], ...DREAM } : PLACE[look];
  const r = (col, x, y, a = 1, b = 1) => { p.fillStyle = col; p.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(a)), Math.max(1, Math.round(b))); };
  /* four colours, dots between them */
  const img = p.createImageData(w, h), sky = L.sky.map(hexOf), end = 0.86;
  for (let y = 0; y < h; y++) { const v = Math.min(2.999, y / h / end * 3), i = Math.floor(v), f = Math.round((v - i) * 6) / 6, fine = (v - i) * 6 % 1; for (let x = 0; x < w; x++) { const up = BAYER[(y & 3) * 4 + (x & 3)] / 16 < fine * 0.9 ? 1 / 12 : -1 / 12, u = Math.max(0, Math.min(1, f + up * 0.9)), o = (y * w + x) * 4; for (let q = 0; q < 3; q++) img.data[o + q] = (sky[i][q] + (sky[i + 1][q] - sky[i][q]) * u) * (lit ? 1.08 : kind === 'dream' ? 1 : 0.8); img.data[o + 3] = 255; } }
  p.putImageData(img, 0, 0); if (look === 'hall' && kind !== 'dream') return c;
  for (let i = 0; i < w * h / 900; i++) { p.globalAlpha = 0.25 + 0.6 * roll(i + 200); r('#ffffff', roll(i * 3) * w, roll(i * 5 + 1) * h * 0.55, roll(i) < 0.08 ? 2 : 1, 1); } p.globalAlpha = 1;
  if (L.moon && moon) { const m = Math.round(Math.min(w, h) * (look === 'forest' ? 0.13 : 0.085)), low = w > h * 2 && moon === 'play', tall = h > w && moon === 'menu', mx = Math.round(tall ? w * 0.78 : m * (low ? 2.1 : 1.4)), my = Math.round(h * (low ? 0.14 : tall ? 0.25 : 0.27)); for (let j = -m; j <= m; j++) { const q = Math.round(Math.sqrt(m * m - j * j)); r(L.moon, mx - q, my + j, q * 2 + 1); r(mixHex(L.moon, L.sky[1], 0.25), mx + q * 0.45, my + j, q * 0.55 + 1); } for (const [a, b, q] of [[-0.4, -0.2, 3], [0.1, 0.4, 4], [-0.1, -0.6, 2]]) r(mixHex(L.moon, L.sky[1], 0.2), mx + a * m, my + b * m, q, Math.max(1, q - 1)); }
  /* until the painting is there, or if it never comes: three rows of hills */
  if (!town(look).ok) L.hills.forEach((v, k) => { for (let x = 0; x < w; x++) { const y = h * (0.62 + k * 0.1) - Math.sin(x / (52 - k * 9) + k * 2.1 + 1) * h * 0.05 - Math.sin(x / 17 + k * 3) * h * 0.014; r(v, x, y, 1, h - y); } });
  return c;
}
const cloudPic = look => pix('cloud' + look, 70, 11, r => { const c = PLACE[look].sky[3]; for (let j = 0; j < 5; j++) r(c, j * 4 + (j % 2) * 5, 9 - j * 2, 66 - j * 11, 2); });
/* sky and town in one still picture, for the picture to share */
function paintPlace(look, w, h, kind, moon = 'menu') {
  const c = paintSky(look, w, h, kind, moon), p = c.getContext('2d'); if (!town(look).ok) return c;
  const s = canvasOf(w, h); paintTown(p, s.getContext('2d'), look, w, h, kind === 'dusk' ? 0 : 1); p.globalAlpha = 0.8; p.globalCompositeOperation = 'lighter'; p.drawImage(s, 0, 0); p.globalAlpha = 1; p.globalCompositeOperation = 'source-over'; return c;
}

/* sizes: one dot of the scene is a whole number of screen dots */
function placeFit(look) {
  const px = Math.max(2, Math.floor(V.sh / 190), Math.min(5, Math.ceil(V.W / 400))), moon = V.menu ? 'menu' : V.wide ? 'play' : false, key = [V.W, V.sh, look, moon].join();   // on a phone the lanes would cover the moon
  if (SC.key === key) return; Object.assign(SC, { key, moon, px, w: Math.ceil(V.W / px), h: Math.ceil(V.sh / px), look, sky: null, town: null, step: -1 });
  SC.pics = { dusk: paintSky(look, SC.w, SC.h, 'dusk', moon), lit: paintSky(look, SC.w, SC.h, 'lit', moon), dream: null };
  /* the lanes are almost solid: under them the town is not drawn at all, and on a wide screen (where paintLanes makes them quite solid) no sky either */
  const all = Math.ceil(V.W / px), high = SC.h, side = Math.ceil((V.x + 10) / px); SC.seen = V.menu ? [[0, 0, all, high]] : V.wide ? [[0, 0, side, high], [SC.w - side - 1, 0, side + 1, high]] : [[0, 0, all, Math.ceil(high * 0.4)]];
}
/* behind the guests it is darker, so the four stand out */
function dimTown(p, look, over) { if (V.menu || !V.wide) return; const { w, h } = SC, c = PLACE[look].lane, l = p.createLinearGradient(0, h * 0.5, 0, h); l.addColorStop(0, c + '00'); l.addColorStop(0.55, c + '80'); l.addColorStop(1, c + 'b0'); p.globalCompositeOperation = over; p.fillStyle = l; p.fillRect(0, h * 0.5, w, h * 0.5); p.globalCompositeOperation = 'source-over'; }
/* sky and town are painted anew only when the light has changed a step; the lamps that came on last flare up for a moment */
function townNow(look, light, t) {
  const { w, h, pics } = SC, step = Math.round(light * 60); if (SC.sky && SC.step === step) return;
  if (!SC.sky) SC.sky = canvasOf(w, h); { const k = SC.sky.getContext('2d'); k.globalAlpha = 1; k.drawImage(pics.dusk, 0, 0); k.globalAlpha = step / 60; k.drawImage(pics.lit, 0, 0); }
  if (!town(look).ok) { SC.step = step; return; }
  const n = lampsOn(look, light); if (!SC.town) { SC.town = canvasOf(w, h); SC.shine = canvasOf(w, h); SC.fresh = []; } else if (step > SC.step) lampOrder(look).slice(SC.n, n).forEach(l => SC.fresh.push([t, l]));
  if (!V.menu && !pics.dream) pics.dream = dreamTown(look);   // now, and not when the cat falls asleep
  SC.step = step; SC.n = n; const p = SC.town.getContext('2d'), s = SC.shine.getContext('2d'); p.clearRect(0, 0, w, h); s.clearRect(0, 0, w, h); paintTown(p, s, look, w, h, step / 60); dimTown(p, look, 'source-atop');
}
/* asleep and dreaming: the same town in one violet light */
function dreamTown(look) {
  const { w, h } = SC, c = paintSky(look, w, h, 'dream', SC.moon), p = c.getContext('2d'); if (!town(look).ok) return c;
  const m = canvasOf(w, h), q = m.getContext('2d'); paintTown(q, null, look, w, h, 1); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#4a2ca8'; q.globalAlpha = 0.55; q.fillRect(0, 0, w, h); q.fillStyle = '#c99aff'; q.globalAlpha = 0.16; q.fillRect(0, 0, w, h); p.drawImage(m, 0, 0); dimTown(p, look, 'source-over'); return c;
}
/* light: 0 to 1, how many lights are on · dream: 0 to 1 · t: seconds · beat: for what moves in time */
function drawPlace(look, light, dream, t, beat) {
  const T = town(look); placeFit(look); const { px, w, h, pics } = SC, L = PLACE[look], still = calm.matches, put = pic => g.drawImage(pic, 0, 0, w * px, h * px);
  townNow(look, light, t); if (dream < 1 || !T.ok) {   // in the middle of a dream nothing of this is seen
  const part = (pic, from, to) => SC.seen.forEach(([x, y, a, b]) => { const y0 = Math.max(y, from), tall = Math.min(y + b, to) - y0; if (tall > 0) g.drawImage(pic, x, y0, a, tall, x * px, y0 * px, a * px, tall * px); });
  if (V.wide && !V.menu) part(SC.sky, 0, h); else put(SC.sky);
  if (look !== 'hall') { const m = cloudPic(look); g.globalAlpha = 0.2; for (let i = 0; i < 5; i++) { const cw = (0.5 + roll(i + 81) * 0.6) * 70 * px, x = ((roll(i + 61) + (still ? 0 : t * (0.0016 + roll(i + 7) * 0.0016))) % 1) * (V.W + cw) - cw; g.drawImage(m, Math.round(x / px) * px, Math.round(V.sh * (0.12 + roll(i + 71) * 0.26) / px) * px, cw, m.height * px); } g.globalAlpha = 1; }
  if (look === 'aurora') drawAurora(t, light);
  if (look === 'fair') drawWheel(t, light);
  if (T.ok) {
    const at = standsAt(look, w, h), P = PLATES[look]; part(SC.town, Math.max(0, at.y), h); const q = ((beat % 1) + 1) % 1; g.globalCompositeOperation = 'lighter'; g.globalAlpha = still ? 0.5 : 0.34 + 0.34 * (1 - q) ** 2; const ys = P.lamps.map(l => l[1]); part(SC.shine, Math.max(0, at.y + (Math.min(...ys) - 14) * at.z), Math.min(h, at.y + (Math.max(...ys) + 24) * at.z));
    if (SC.fresh.length) { SC.fresh = SC.fresh.filter(([t0]) => t - t0 < 0.7 && t >= t0); for (const [t0, [x, y, a, b, tone]] of SC.fresh) { const u = (t - t0) / 0.7, r = Math.min(24, 8 + Math.sqrt(a * b) * 2.4) * at.z * px * (still ? 1 : 0.5 + u); g.globalAlpha = (1 - u) * (SC.fresh.length > 8 ? 0.35 : 0.9); g.drawImage(glow(P.tones[tone]), (at.x + (x + a / 2) * at.z) * px - r, (at.y + (y + b / 2) * at.z) * px - r, r * 2, r * 2); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  if (look === 'forest') drawSparks(t, light);
  }
  if (dream > 0) { if (!pics.dream) pics.dream = dreamTown(look); g.globalAlpha = dream; put(pics.dream); g.globalAlpha = 1; }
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
