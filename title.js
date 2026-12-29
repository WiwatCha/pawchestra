/* The first page: the dog, the cat and the pig look over the edge of the stage, follow the finger with their eyes, and do not like to wait.
   Their big faces are drawn here from round shapes, like the guests in guests.js. Everything is worked out from the time since the page opened. */
'use strict';
Object.assign(RAMP, {
  shiba: ['#b4581f', '#dd8330', '#f4ab52', '#ffd08c'], milk: ['#d9b48e', '#f3dcb8', '#fff1d8', '#ffffff'], ginger: ['#a4521c', '#d0762a', '#ee9a40', '#ffbd6c'], bark: ['#3c2020', '#59302a', '#774236', '#946050'],
  piggy: ['#d9708c', '#f498ae', '#ffbccb', '#ffdde4'], snoot: ['#cc5f7e', '#ee859f', '#ff9fb4', '#ffc4d0'], leaf: ['#1c6a44', '#2c8f58', '#46b272', '#86dc9c'], sky: ['#3a7ea8', '#5aa8d0', '#8accec', '#c8ecff']
});
const FACE = { w: 72, h: 66, x: 36, foot: 64 };
/* a pointed ear: rows that grow wider downwards. side: -1 left, 1 right · flat: how far it is folded back, 0 to 1 */
function earOf(o, side, x, y, wide, tall, cols, inner, flat = 0) {
  tall = Math.round(tall * (1 - flat * 0.45)); for (let i = 0; i < tall; i++) { const u = i / (tall - 1), w = Math.max(2, Math.round(wide * u ** 0.8)), at = Math.round(x + side * (1 - u) * (wide * 0.12 + flat * 9) - w / 2), y0 = y - tall + i;
    o.r(cols[1], at, y0, w); o.r(side < 0 ? cols[2] : cols[0], at, y0, Math.max(1, Math.round(w * 0.22))); if (u > 0.35 && w > 6) o.r(inner, at + Math.round(w * 0.3), y0, Math.max(1, Math.round(w * 0.4))); }
}
/* the eyes: x, y their middle, half: how far apart. look: open · blink · happy · wide · sleepy · grumpy · cross (both look at the nose) */
function bigEyes(o, x, y, half, { look = 'open', ex = 0, ey = 0 }, iris) {
  const K = '#24121c'; for (const s of [-1, 1]) {
    const cx = x + s * half;
    if (look === 'blink') { o.r(K, cx - 4, y + 1, 8, 1); o.r(K, cx - 3, y + 2, 6, 1); continue; }
    if (look === 'happy') { o.r(K, cx - 2, y - 2, 4, 2); o.r(K, cx - 4, y - 1, 2, 2); o.r(K, cx + 2, y - 1, 2, 2); o.r(K, cx - 5, y + 1, 2, 2); o.r(K, cx + 3, y + 1, 2, 2); continue; }
    const wide = look === 'wide', dx = look === 'cross' ? -s * 3 : ex, dy = look === 'cross' ? 2 : ey, w = 9, h = 10;
    if (wide || look === 'cross' || iris) { o.r('#fffaf0', cx - 5, y - 5, 10, 11); o.r('#fffaf0', cx - 4, y - 6, 8, 13); }
    const px = cx + Math.max(-2, Math.min(2, dx)) - (wide ? 2 : 4), py = y + dy - (wide ? 2 : 5), a = wide ? 4 : w - 1, b = wide ? 5 : h;
    if (iris && !wide) { o.r(iris, px, py + 1, a, b - 2); o.r(iris, px + 1, py, a - 2, b); o.r(K, px + 2, py + 1, a - 4, b - 2); } else { o.r(K, px, py + 1, a, b - 2); o.r(K, px + 1, py, a - 2, b); }
    if (!wide) { o.r('#ffffff', px + 1, py + 1, 3, 3); o.r('#ffffff', px + a - 3, py + b - 4, 1, 2); } else o.r('#ffffff', px + 1, py + 1);
  }
}
/* the lids of sleepy and grumpy eyes, in the colour of the fur */
function lids(o, x, y, half, look, left, right) { if (look !== 'sleepy' && look !== 'grumpy') return; for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const deep = look === 'sleepy' ? 6 : 3 + Math.round((s < 0 ? i : 11 - i) * 0.45), cx = x + s * half - 6 + i; o.r(s < 0 ? left : right, cx, y - 7, 1, deep); o.r('#24121c', cx, y - 7 + deep, 1, 1); } }
const FACES = {
  dog(o, p) {
    const f = p.flat ? 1 : 0; earOf(o, -1, 18, 27, 18, 21, RAMP.shiba, '#ffd9b0', f); earOf(o, 1, 54, 27, 18, 21, RAMP.shiba, '#ffd9b0', f);
    o.e('leaf', 36, 62, 22, 7); o.e('shiba', 36, 38, 28, 22.5); o.e('milk', 19, 47, 11.5, 10, 0.3, false); o.e('milk', 53, 47, 11.5, 10, -0.3, false); o.e('milk', 36, 49, 14, 10.5, 0, false);
    o.r('#fff1d8', 21, 24, 6, 3); o.r('#fff1d8', 45, 24, 6, 3); o.r('#fff1d8', 22, 23, 4, 5); o.r('#fff1d8', 46, 23, 4, 5);
    bigEyes(o, 36, 36, 14, p); lids(o, 36, 36, 14, p.look, '#f4ab52', '#dd8330'); o.r('#ff9a7a', 12, 46, 6, 3); o.r('#ff9a7a', 54, 46, 6, 3);
    if (p.mouth === 'open') { o.r('#24121c', 29, 49, 14, 2); o.e('red', 36, 53, 6.5, 5, 0, false); o.r('#5a1626', 30, 50, 12, 2); o.e('piggy', 36, 56 + (p.pant || 0), 4, 4, 0, false); o.r('#d9708c', 36, 54, 1, 4 + (p.pant || 0)); }
    else if (p.mouth === 'o') o.e('bark', 36, 53, 3, 3.6); else { o.r('#24121c', 36, 48, 1, 3); o.r('#24121c', 31, 51, 5, 1); o.r('#24121c', 37, 51, 5, 1); o.r('#24121c', 30, 50); o.r('#24121c', 42, 50); }
    o.r('#24121c', 32, 42, 9, 4); o.r('#24121c', 33, 41, 7, 6); o.r('#8a7088', 34, 42, 3, 1);
  },
  cat(o, p) {
    const f = p.flat ? 1 : 0; earOf(o, -1, 17, 28, 19, 22, RAMP.ginger, '#ff9db0', f); earOf(o, 1, 55, 28, 19, 22, RAMP.bark, '#ff9db0', f);
    o.e('sky', 36, 62, 20, 6); o.e('milk', 36, 39, 28, 21.5); o.e('ginger', 20, 29, 13, 11, -0.5, false); o.e('bark', 53, 29, 12, 11, 0.5, false);
    for (const [x, y, w] of [[34, 19, 1], [31, 19, 1], [37, 19, 1]]) o.r('#d0762a', x, y, w + 1, 6);
    bigEyes(o, 36, 38, 14, p, '#f0b429'); lids(o, 36, 38, 14, p.look, '#ee9a40', '#774236'); o.r('#ffb0b8', 12, 48, 6, 3); o.r('#ffb0b8', 54, 48, 6, 3);
    for (const s of [-1, 1]) for (const k of [0, 1]) o.l('#fff8ea', 36 + s * 21, 47 + k * 4, 36 + s * 33, 45 + k * 6);
    if (p.mouth === 'open') { o.e('red', 36, 53, 5, 4.6, 0, false); o.r('#ffffff', 32, 50, 2, 2); o.r('#ffffff', 39, 50, 2, 2); } else if (p.mouth === 'o') o.e('red', 36, 53, 2.6, 3);
    else if (p.mouth === 'flat') o.r('#24121c', 32, 51, 9, 1); else { o.r('#24121c', 36, 48, 1, 2); o.r('#24121c', 32, 50, 4, 1); o.r('#24121c', 37, 50, 4, 1); o.r('#24121c', 31, 49); o.r('#24121c', 41, 49); }
    o.r('#f07890', 34, 45, 5, 2); o.r('#f07890', 35, 47, 3, 1);
  },
  pig(o, p) {
    const d = p.flat ? 3 : 0;
    for (const s of [-1, 1]) { earOf(o, s, 36 + s * 18, 29 + d, 20, 17, RAMP.piggy, '#ff9fb4', p.flat ? 0.9 : 0.35); }
    o.e('piggy', 36, 40, 27, 21.5); o.e('sky', 36, 62, 21, 6); o.e('brass', 36, 63, 4, 4); bigEyes(o, 36, 37, 15, p); lids(o, 36, 37, 15, p.look, '#ffbccb', '#f498ae'); o.e('snoot', 14, 48, 4, 2.4, 0, false); o.e('snoot', 58, 48, 4, 2.4, 0, false);
    if (p.mouth === 'open') { o.e('red', 36, 55, 7, 4.6, 0, false); o.r('#5a1626', 31, 53, 11, 2); } else if (p.mouth === 'o') o.e('red', 36, 56, 3, 3); else { o.r('#a8405e', 31, 55, 11, 1); o.r('#a8405e', 30, 54); o.r('#a8405e', 42, 54); }
    if (p.chew) { const s = p.chew > 1 ? 1 : -1; o.e('piggy', 36 + s * 17, 51, 9, 7, 0, false); }
    o.e('snoot', 36, 47, 9.5, 6.4); o.r('#a8405e', 31, 45, 3, 5); o.r('#a8405e', 39, 45, 3, 5);
  }
};
const facePic = (id, p) => { let key = 'face' + id; for (const k in p) if (p[k]) key += k + p[k]; return sculpt(key, FACE.w, FACE.h, o => FACES[id](o, p)); };
const pawOf = k => sculpt('bigpaw' + k, 18, 13, o => { const [a, c] = [['milk', '#b4581f'], ['milk', '#a88a72'], ['piggy', '#a8405e']][k]; o.e(a, 8.5, 6.5, 7.4, 5.4); if (k === 2) { o.r('#8a4a50', 3, 8, 12, 4); o.r('#5a2a34', 8, 8, 2, 4); } else { o.r(c, 6, 7, 1, 5); o.r(c, 11, 7, 1, 5); } });
const flyPic = f => pix('notefly' + f, 21, 15, r => { inked(r, '#ffd76a', [[10, 3, 2, 7], [7, 9, 4, 3], [12, 3, 3, 2]]); const c = '#a9e8ff'; if (f) inked(r, c, [[2, 1, 6, 5], [14, 6, 4, 4]]); else inked(r, c, [[4, 5, 4, 2], [13, 7, 4, 2]]); });

/* ---------- the page ---------- */
const PETNAMES = ['dog', 'cat', 'pig'], ROUND = 26, LOGO = 'Pawchestra';
const TTL = { t0: 0, poke: [-1e9, -1e9, -1e9], pokes: [0, 0, 0], eye: null, eyeAt: -1e9, spots: [], said: null, heard: -1, told: new Set() };
function openTitle(anew = true) { stopPreview(); if (R && !R.over) return; TTL.t0 = performance.now() - (anew ? 0 : 2200); TTL.told = new Set(); TTL.heard = -1; TTL.said = null; TTL.pokes = [0, 0, 0]; $('start').textContent = hasGame() ? 'เล่นต่อ' : 'เริ่มเกม'; page('title'); wake(); if (hasKeys) $('start').focus({ preventScroll: true }); }
/* whoever is new sees the story once, on the way to the songs */
function startGame() { sfx('start'); if (!store.get('story', false)) openTale(); else if (hasGame() || taught.length) toSongs(); else firstSong(); }
/* whoever has never played goes straight from the story into the first song */
function firstSong() {
  openMenu(); goWorldNow(0); setSong('twinkle', diff); store.set('song', 'twinkle'); showWorld(false); wake(); const go = () => { if (document.body.dataset.page !== 'menu' || R || P) return; if (!loaded) return setTimeout(go, 60); begin(); }; go();
}
const goWorldNow = i => { world = i; store.set('world', i); };
/* on to the songs: the one that is chosen begins to play */
function toSongs() { openMenu(); wake().then(ok => ok && document.body.dataset.page === 'menu' && !P && setTimeout(() => document.body.dataset.page === 'menu' && !P && startPreview(), 500)); }
/* plays a sound now, if the browser lets us */
function ring(f) { if (!Sound.ctx || Sound.ctx.state !== 'running') return; if (!Sound.bus) Sound.newBus(); f(Sound.now() + 0.01); }
const VOICES = [t => Sound.sample('voices', 'bark', t, 0.45), t => Sound.sample('voices', 'mew', t, 0.45), t => { Sound.note('tuba', 50, t, 0.12, 0.5); Sound.note('tuba', 57, t + 0.13, 0.16, 0.5); }];
const REPLY = [['โฮ่ง!', 'อีก! อีก!', 'รักเลย!'], ['เมี้ยว', 'อืม...', 'พอได้แล้ว'], ['อู๊ด!', 'มีขนมไหม', 'หิวแล้ว']];
function titleTouch(e) {
  TTL.eye = [e.clientX, e.clientY]; TTL.eyeAt = performance.now(); const hit = TTL.spots.findIndex(s => Math.abs(e.clientX - s.x) < s.w && e.clientY < s.y && e.clientY > s.y - s.h); if (hit < 0) return;
  TTL.poke[hit] = performance.now(); const n = TTL.pokes[hit]++; TTL.said = { k: hit, text: REPLY[hit][n % 3], at: performance.now() }; wake().then(ok => ok && ring(VOICES[hit]));
}
addEventListener('pointermove', e => { if (document.body.dataset.page === 'title') { TTL.eye = [e.clientX, e.clientY]; TTL.eyeAt = performance.now(); } });
/* a word in big pixels that pops up and fades. u: 0 to 1 of its life */
const SHOUT = ['#fffdf2', '#ffe9a0', '#ffd23f', '#ff9d2e'];
function shout(text, x, y, z, u, px = 20) { if (u < 0 || u >= 1 || !fontHere()) return; const m = pixText(text, px, 400, SHOUT), k = calm.matches ? z : z * (u < 0.12 ? 0.6 + u * 4.2 : 1.1 - Math.min(0.1, (u - 0.12))), w = m.width * k; x = Math.max(w / 2 + 4, Math.min(V.W - w / 2 - 4, x)); g.globalAlpha = Math.min(1, (1 - u) * 5); g.drawImage(m, x - w / 2, y - m.height * k - u * 8 * z, w, m.height * k); g.globalAlpha = 1; }
let fontOk = false; const fontHere = () => fontOk || (fontOk = !document.fonts || document.fonts.check('700 20px Bai', 'Pกเ')); document.fonts && document.fonts.load('700 20px Bai', 'Pกเ');
/* the edge of the stage, with a row of lamps */
function drawLedge(y, z, beat) {
  const s = Math.max(2, Math.round(z)), rows = ['#ffdfa6', '#ffcf8a', '#e0a066', '#c17c48', '#a8683c']; g.fillStyle = '#2a1420'; g.fillRect(0, y - s, V.W, s); rows.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, y + i * s, V.W, s); });
  g.fillStyle = '#2a1420'; g.fillRect(0, y + 5 * s, V.W, s); const l = g.createLinearGradient(0, y + 6 * s, 0, V.H); l.addColorStop(0, '#6a333c'); l.addColorStop(0.35, '#4a2234'); l.addColorStop(1, '#241022'); g.fillStyle = l; g.fillRect(0, y + 6 * s, V.W, V.H - y); g.fillStyle = '#2a142066'; const plank = 30 * s; for (let x = (V.W / 2) % plank - plank; x < V.W; x += plank) g.fillRect(Math.round(x), y + 6 * s, s, V.H - y);
  const n = Math.ceil(V.W / (14 * s)); for (let i = 0; i < n; i++) { const x = Math.round((i + 0.5) * V.W / n), on = calm.matches || (i + Math.floor(beat)) % 2 === 0; if (on) { g.globalAlpha = 0.6; g.drawImage(glow('#ffd76a'), x - 9 * s, y + s * 1.5, 18 * s, 18 * s); g.globalAlpha = 1; } g.fillStyle = on ? '#ffe27a' : '#9a5a44'; g.fillRect(x - 2 * s, y + 9 * s, 4 * s, 3 * s); if (on) { g.fillStyle = '#fff8d8'; g.fillRect(x - 2 * s, y + 9 * s, s, s); } }
}
function drawTitle() {
  const now = performance.now(), s = (now - TTL.t0) / 1000, { W, H, d } = V, still = calm.matches, song = bgmBeat(), beat = still || song == null ? s * 1.8 : song, wide = W > H, low = H < 520;
  const ledge = Math.round(low ? Math.max(84, H * 0.24) : wide ? Math.max(120, H * 0.21) : Math.max(186, H * 0.25)), y = H - ledge; if (TTL.ledge !== ledge) { TTL.ledge = ledge; $('title').style.setProperty('--ledge', ledge + 'px'); }
  const fit = v => Math.max(1, Math.floor(v * d) / d), logoZ = Math.max(low ? 1 : 2, fit(Math.min(W * 0.94 / 208, H * (low ? 0.24 : 0.2) / 40, 7))), logoPx = Math.min(34, Math.floor(34 * W * 0.95 / (208 * logoZ))), top = low ? 0 : H * (wide ? 0.035 : 0.08), free = y - top - 44 * logoZ, tower = !wide && free / 112 > W / 200, z = fit(tower ? Math.min(W / 128, free / 112, 6.5) : Math.min(W / 200, free / 62, 6.5)), u = s % ROUND, lap = Math.floor(s / ROUND);
  V.menu = true; V.sh = y + 8; V.lamps = Math.max(26, top + (low ? 20 : 0) - (wide ? 0 : 30)); drawPlace('lantern', smooth(s / 2) * 0.9, 0, now / 1000, beat);
  const veil = g.createLinearGradient(0, 0, 0, y); veil.addColorStop(0, '#12081c88'); veil.addColorStop(0.5, '#12081c22'); veil.addColorStop(1, '#12081c55'); g.fillStyle = veil; g.fillRect(0, 0, W, y);
  /* 1. a mother duck and her ducklings cross the edge; the last one is late · 2. a note flies in, sits down on the cat's nose, and the cat sneezes */
  const DUCK = 3.5, FLY = 14, LAND = 17, SNEEZE = 19.4, gap = 66 * z * (W / (200 * z) > 1.25 ? 1.12 : 1), cx = W / 2, faceX = k => cx + (k - 1) * (tower ? 31.5 * z : gap), footY = k => tower && k === 1 ? y - 45 * z : y,   /* on a narrow screen the cat stands behind the other two and leans on their heads */ walk = (u - DUCK) / 8, duckX = -30 * z + walk * (W + 150 * z), ducks = !still && walk > 0 && walk < 1, zed = Math.max(1, Math.floor(z * 0.62 * d) / d);
  const sneeze = still ? -9 : u - SNEEZE, flying = !still && u > FLY && u < SNEEZE + 1.2, noseY = footY(1) - 15 * z; let fly = null;
  if (flying) { const a = smooth((u - FLY) / (LAND - FLY)); fly = u < LAND ? [W * 1.05 + (cx - W * 1.05) * a + Math.sin(u * 5) * 12 * z * (1 - a), H * 0.3 + (noseY - H * 0.3) * a + Math.cos(u * 6.5) * 9 * z * (1 - a)] : sneeze < 0 ? [cx, noseY + Math.sin(u * 3) * z * 0.6] : [cx + sneeze * W * 0.7, noseY - sneeze * H * 0.7]; }
  /* what is heard of it: each once in a round */
  const once = (key, at, f, k) => { if (u >= at && !TTL.told.has(lap + key)) { TTL.told.add(lap + key); if (u - at < 0.25 && !still && document.body.dataset.page === 'title') sfx(f, k); } };
  if (!lap) { [...LOGO].forEach((c, i) => once('l' + i, 0.4 + i * 0.06, 'drop', i)); [0.8, 1.6, 1.15].forEach((at, k) => once('p' + k, at, 'pop', k)); }
  once('quack', DUCK + 0.6, 'quack'); [3.2, 3.9, 4.5, 5.1].forEach((at, i) => once('peep' + i, DUCK + at, 'peep')); once('fly', FLY + 0.5, 'flutter'); once('sit', LAND, 'pop', 3); once('sniff', SNEEZE - 0.75, 'sniff');
  /* the name: every letter hops on its own, and flies up when the cat sneezes */
  if (fontHere()) {
    const L = [...LOGO].map(c => pixText(c, logoPx, 99, c === 'P' ? ['#ffffff', '#fff3c8', '#ffd76a', '#ffb454'] : ['#ffffff', '#fff3e2', '#ffdcb8', '#ffb9a0'])), tight = 5, wAll = L.reduce((n, m) => n + m.width - tight, tight); let x = cx - wAll * logoZ / 2;
    L.forEach((m, i) => { const q = ((beat / 2 - i * 0.09) % 1 + 1) % 1, drop = still ? 1 : clamp01((s - i * 0.06) / 0.5), fall = drop < 1 ? -((1 - drop) ** 2) * H * 0.5 : 0, hop = still ? 0 : q < 0.25 ? Math.sin(q / 0.25 * Math.PI) * 4 : 0, blown = sneeze > 0 && sneeze < 1.3 ? Math.sin(Math.min(1, sneeze / 1.3) * Math.PI) * (12 + 10 * roll(i + 5)) : 0;
      g.save(); g.translate(x + m.width * logoZ / 2, top + fall + (m.height / 2 - hop - blown) * logoZ); if (blown) g.rotate(Math.sin(sneeze * 9 + i) * blown * 0.03); g.drawImage(m, -m.width * logoZ / 2, -m.height * logoZ / 2, m.width * logoZ, m.height * logoZ); g.restore(); x += (m.width - tight) * logoZ; });
  }
  if (tower && s > 1 && fontHere()) { const m = pixText('วงดนตรีหมา แมว หมู', 20, 300, SHOUT), k = Math.max(1, fit(logoZ * 0.75)); g.globalAlpha = smooth(s - 1); g.drawImage(m, cx - m.width * k / 2, top + 50 * logoZ, m.width * k, m.height * k); g.globalAlpha = 1; }
  /* what they look at: the finger, else whatever passes by */
  const mine = !still && now - TTL.eyeAt < 2500 && TTL.eye, eyeOn = mine || (fly && u < LAND ? fly : ducks ? [duckX - 40 * z, y] : null); TTL.spots = [];
  const paws = [];
  for (const k of [1, 0, 2]) {
    const x = faceX(k), base = footY(k), up = still ? 1 : clamp01((s - 0.7 - [0.1, 0.9, 0.45][k]) / 0.45), rise = up < 1 ? 1 - (1 - up) ** 2 * (1 + 2 * up) : 1, since = (now - TTL.poke[k]) / 1000, hit = since < 1.1, tired = k === 1 && TTL.pokes[1] % 3 === 0 && TTL.pokes[1] > 0;
    const dx = eyeOn ? Math.max(-2, Math.min(2, Math.round((eyeOn[0] - x) / (26 * z)))) : 0, dy = eyeOn ? Math.max(-2, Math.min(2, Math.round((eyeOn[1] - (base - 28 * z)) / (30 * z)))) : 0, p = { look: 'open', ex: dx, ey: dy }, b = (s + [0.4, 2.1, 1.2][k]) % [3.7, 4.9, 3.1][k];
    if (b < 0.13) { p.look = 'blink'; p.ex = p.ey = 0; }
    if (k === 0) { p.mouth = 'open'; p.pant = still ? 0 : Math.floor(s * 5) % 2; }
    if (k === 1 && !eyeOn && p.look === 'open') p.look = 'sleepy';
    if (k === 2 && !still && u > 21.5) p.chew = 1 + Math.floor(s * 4) % 2;
    if (fly && u >= LAND && sneeze < 0) { if (k === 1) { p.look = sneeze > -0.7 ? 'blink' : 'cross'; p.ex = p.ey = 0; p.mouth = sneeze > -0.7 ? 'o' : 'flat'; } else { p.look = 'open'; p.ex = k ? -2 : 2; p.ey = 0; if (!k) p.mouth = 'o', p.pant = 0; } }
    if (sneeze >= 0 && sneeze < 1.5) { p.ex = p.ey = 0; p.look = k === 1 ? (sneeze < 0.5 ? 'happy' : 'blink') : sneeze < 0.9 ? 'wide' : 'happy'; p.mouth = k === 1 ? (sneeze < 0.5 ? 'open' : 'flat') : sneeze < 0.9 ? 'o' : 'open'; p.flat = sneeze < 0.7 ? 1 : 0; p.pant = 0; }
    if (hit) { p.ex = p.ey = 0; p.look = tired ? 'grumpy' : 'happy'; p.mouth = tired ? 'flat' : 'open'; p.flat = tired ? 1 : 0; }
    const pic = facePic(PETNAMES[k], p), squash = still ? 0 : (hit ? Math.sin(since * 22) * Math.exp(-since * 5) * 0.2 : 0) + Math.sin(beat * Math.PI + k * 0.7) * 0.012 + (k === 1 && sneeze > -0.7 && sneeze < 0 ? -0.07 * (1 + sneeze / 0.7) : 0) + (k === 1 && sneeze >= 0 && sneeze < 0.4 ? 0.2 * (1 - sneeze / 0.4) : 0), tilt = still ? 0 : [0.05, 0, -0.05][k] * Math.sin(beat * Math.PI / 2) + (sneeze >= 0 && sneeze < 0.8 && k !== 1 ? (k - 1) * 0.16 * (1 - sneeze / 0.8) : 0);
    const down = (1 - rise) * 66 * z; g.save(); g.beginPath(); g.rect(0, 0, W, y); g.clip(); g.translate(x, base + down * (base < y ? 1.7 : 1) + 5 * z); if (base < y) { g.fillStyle = '#d9b48e'; g.fillRect(-15 * z, -8 * z, 30 * z, 60 * z); g.fillStyle = '#fff1d8'; g.fillRect(-11 * z, -8 * z, 22 * z, 60 * z); }; g.rotate(tilt); g.scale(1 + squash, 1 - squash); const hat = worn[k]; g.drawImage(pic, -FACE.x * z, -FACE.foot * z, FACE.w * z, FACE.h * z); if (hat) g.drawImage(hatPic(hat), -22 * z, -(k === 2 ? 76 : 75) * z, 44 * z, 36 * z); g.restore();
    if (rise > 0.6) paws.push(() => { for (const q of [-1, 1]) { const tap = !still && k === 0 && q > 0 ? Math.abs(Math.sin(beat * Math.PI)) * 3 : 0; g.drawImage(pawOf(k), Math.round((x + q * 24 * z - 9 * z) * d) / d, Math.round((base - (8 + tap) * z) * d) / d, 18 * z, 13 * z); } });
    TTL.spots[k] = ({ x, y: base, w: 32 * z, h: 58 * z });
  }
  paws.forEach(f => f());
  drawLedge(y + Math.round(3 * z), Math.min(z, 4), beat);
  if (ducks) {
    const foot = y + 6 * z; putGuest(g, posePic('duck', guestAct('duck', beat * 2, 'walk')), duckX, foot, zed);
    for (let i = 0; i < 5; i++) { const late = i === 4, lag = late ? 58 + 40 * Math.sin(clamp01((walk - 0.3) / 0.6) * Math.PI) : 34 + i * 17, hop = Math.abs(Math.sin((s * (late ? 6 : 3.4) + i * 0.3) * Math.PI)) * (late ? 5 : 2.5), m = ducklingPic(Math.floor(s * (late ? 12 : 7) + i) % 2), a = duckX - (lag + (late ? 46 : 0)) * zed; g.drawImage(m, a - 9 * zed, foot - (17 + hop) * zed, 18 * zed, 17 * zed); if (late && walk > 0.35 && walk < 0.85) shout('รอด้วย!', a, foot - 20 * zed, Math.max(1, zed * 0.6), ((s * 0.7) % 1), 18); }
  }
  if (fly) { const m = flyPic(Math.floor(s * (u < LAND || sneeze > 0 ? 12 : 3)) % 2), k = z * 0.9; g.drawImage(m, fly[0] - 10 * k, fly[1] - 12 * k, 21 * k, 15 * k); }
  if (sneeze > 0 && sneeze < 1.3) shout('ฮัดชิ้ว!', tower ? cx : cx + gap / 2, footY(1) - (tower ? 52 : 44) * z, z * (tower ? 0.8 : 0.5), sneeze / 1.3, 22);
  if (sneeze >= 0 && sneeze < 0.5 && TTL.heard !== lap && document.body.dataset.page === 'title') { TTL.heard = lap; ring(t => { Sound.sample('voices', 'mew', t, 0.4, { semi: 7 }); Sound.hit('crash', t, 0.12); }); }
  const w = TTL.said; if (w) shout(w.text, faceX(w.k), footY(w.k) - (tower ? 54 : 48) * z, z * (tower ? 0.75 : 0.5), (now - w.at) / 1300, 20);
}
