/* The way home: a strip under the pads, never among the notes. The band walks from the left to its house on the right.
   Taken over from the first game (js_piano_way.js), now with all three animals. How far they get is decided in trip.js.
   The land is drawn once in big pixels, like the animals; only what moves is drawn for every frame. */
'use strict';
const WAY = { land: null, key: '', x: 0, last: null, gag: null, say: null, homeAt: null };
const GAG_MS = { hole: 1150, peel: 950, ufo: 1800 }, GAG_WORD = { hole: 'ตกหลุม!', peel: 'ลื่นเปลือกกล้วย!', ufo: 'UFO มาแล้ว!' };
const ORDER = [0, 1, 2];                // who walks first: dog, cat, pig
const roadOf = H => H < 420 ? 48 : Math.max(64, Math.min(120, Math.round(H * 0.13)));
let lastNote = 1;
function waySong() { lastNote = Math.max(1, ...chart.notes.map(n => n.at), ...chart.rolls.map(x => x.at + x.len), ...chart.solos.map(o => o.to - chart.beatUs)); WAY.key = ''; }   // another song, another road

function wayStart() { Object.assign(WAY, { x: 0, last: null, gag: null, say: null, homeAt: null }); }
/* who: the animal whose lane slipped; it is the one that falls */
function waySlip(what, who, us, quiet) {
  if (!what) return;
  const old = WAY.gag;
  if (old && us - old.at < GAG_MS[old.what] * 700 && !(what === 'ufo' && old.what !== 'ufo')) return;   // one thing at a time; a UFO may interrupt
  WAY.gag = { what, who, at: us, x: WAY.x };
  if (!quiet) WAY.say = { text: GAG_WORD[what], at: us, ms: GAG_MS[what] + 300 };
  gagSound(what);
}
/* short comic sounds, far softer than the piano */
function gagSound(what) {
  const c = Sound.ctx; if (!c || !Sound.bus || c.state !== 'running') return;
  const t = c.currentTime + 0.01, o = c.createOscillator(), v = c.createGain(), d = what === 'ufo' ? 1.1 : 0.32; o.type = what === 'ufo' ? 'sine' : 'triangle';
  if (what === 'ufo') { o.frequency.setValueAtTime(540, t); for (let i = 1; i <= 14; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 760 : 540, t + i * d / 14); }
  else { o.frequency.setValueAtTime(what === 'hole' ? 620 : 300, t); o.frequency.exponentialRampToValueAtTime(what === 'hole' ? 140 : 900, t + d); }
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.06, t + 0.03); v.gain.setValueAtTime(0.06, t + d - 0.12); v.gain.linearRampToValueAtTime(0, t + d);
  o.connect(v).connect(Sound.bus); o.start(t); o.stop(t + d + 0.02);
}
const paceAt = us => clamp01(us / lastNote);
/* walks on in song time, so a pause holds everybody still */
function wayStep(now) {
  const dt = WAY.last == null ? 0 : Math.max(0, Math.min(100000, now - WAY.last)) / 1e6; WAY.last = now;
  const gag = WAY.gag, k = gag ? (now - gag.at) / 1000 / GAG_MS[gag.what] : 1; if (gag && k >= 1) WAY.gag = null;
  const goal = now > lastNote + 200000 && R.trip.home() ? 1 : R.trip.at(paceAt(now)), d = goal - WAY.x;
  if (calm.matches) WAY.x = goal;
  else if (gag && k < 1) { if (gag.what === 'ufo') WAY.x = gag.x + Math.min(0, Math.max(0, Math.min(goal, gag.x - 0.1)) - gag.x) * smooth((k - 0.25) / 0.5); }
  else WAY.x += Math.max(-0.09 * dt, Math.min((now > lastNote ? 0.4 : 0.12) * dt, d * (1 - Math.exp(-dt / 0.24))));   // back slowly enough to be seen
  WAY.v = goal - WAY.x;
  if (WAY.homeAt == null && now > lastNote + 300000 && R.trip.home() && WAY.x > 0.985) { WAY.homeAt = now; WAY.say = { text: 'ถึงบ้านแล้ว!', at: now, ms: 1e9 }; }
}

/* ---------- pictures in big pixels ---------- */
const bigPix = new Map();
function pix(name, w, h, f) {
  if (bigPix.has(name)) return bigPix.get(name);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const p = c.getContext('2d');
  f((col, x, y, a = 1, b = 1) => { p.fillStyle = col; p.fillRect(x, y, a, b); }, (col, cx, y, ws) => { p.fillStyle = col; ws.forEach((n, i) => p.fillRect(Math.round(cx - n / 2), y + i, n, 1)); });
  bigPix.set(name, c); return c;
}
const ufoPic = on => pix('ufo' + on, 34, 17, (r, sym) => {
  sym('#2a5a78', 17, 0, [6, 10, 12, 14, 14, 14, 14]); sym('#8fe6ff', 17, 1, [6, 10, 12, 12, 12, 12]); sym('#7be07b', 17, 2, [4, 6, 6, 6, 4]); r('#12301c', 15, 4, 1, 2); r('#12301c', 18, 4, 1, 2); r('#ffffff', 12, 3, 1, 2);
  sym('#3d4a6b', 17, 7, [18, 26, 32, 34, 34, 30, 20, 10]); sym('#aab8dc', 17, 7, [16, 24, 30, 32]); sym('#6f7ea8', 17, 11, [32, 28, 18]);
  for (let i = 0; i < 5; i++) r((i + on) % 2 ? '#ffe45c' : '#ff7ac6', 4 + i * 6, 10, 3, 2); });
const housePic = lit => pix('house' + lit, 38, 36, (r, sym) => {
  r('#6b3a3a', 26, 3, 5, 10); r('#8a4b48', 27, 3, 3, 10); sym('#5a2430', 19, 1, [2, 6, 10, 14, 18, 22, 26, 30, 34, 38, 38]); sym('#c9524f', 19, 2, [2, 6, 10, 14, 18, 22, 26, 30, 34]); sym('#e47a6a', 16, 4, [2, 4, 5, 6, 7, 8]);
  r('#5b4334', 4, 12, 30, 24); r('#f4e3c1', 5, 12, 28, 23); r('#d9c39a', 5, 32, 28, 3); r('#5b4334', 15, 20, 9, 16); r(lit ? '#ffd98a' : '#9a6238', 16, 21, 7, 14); if (!lit) r('#ffd98a', 21, 28);
  for (const x of [7, 26]) { r('#5b4334', x, 17, 6, 7); r(lit ? '#fff0a8' : '#5f7fa8', x + 1, 18, 4, 5); r('#5b4334', x + 1, 20, 4, 1); } r('#ff8fa8', 18, 14, 1, 3); r('#ff8fa8', 20, 14, 1, 3); r('#ff8fa8', 18, 15, 3, 2); r('#ff8fa8', 19, 17); });
const peelPic = () => pix('peel', 13, 8, (r, sym) => { sym('#7a5a14', 6.5, 0, [3, 5, 7, 9, 13, 13, 11, 0]); sym('#ffe45c', 6.5, 1, [1, 3, 5, 7, 9]); r('#7a5a14', 6, 4, 1, 3); r('#ffe45c', 1, 5, 2, 1); r('#ffe45c', 10, 5, 2, 1); r('#fff7b8', 5, 2, 1, 3); });
const starPic = () => pix('star', 11, 11, (r, sym) => { sym('#fff3c9', 5.5, 0, [1, 1, 3, 11, 9, 7, 7, 9, 0]); r('#fff3c9', 1, 8, 3, 2); r('#fff3c9', 7, 8, 3, 2); r('#ffd98a', 3, 4, 5, 2); });
const lampPost = (r, k) => { const h = 14 + Math.floor(k * 6); r('#7a5443', 0, -h, 1, h); r('#7a5443', 0, -h, 5, 1); r('#ffb066', 3, -h + 2, 5, 5); r('#ffe9c4', 4, -h + 3, 3, 3); r('#8a3f2a', 3, -h + 1, 5, 1); r('#8a3f2a', 3, -h + 7, 5, 1); };

/* a snowy night, an evening with lanterns, cherry trees: each song has its own */
const pine = (r, k) => { const c = k > 0.5 ? '#1f6b62' : '#2a7f70', n = 3 + Math.floor(k * 2.9); r('#5b4334', -1, -4, 2, 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const w = 1 + 2 * j + 2 * (n - 1 - i); r(j ? c : '#d5ecf5', -(w >> 1), -4 - (n - i) * 3 + j - 1, w, 1); } };
const cherry = (r, k) => { r('#5b3a3a', -1, -8, 3, 8); const c = k > 0.5 ? '#b8658d' : '#cc7a9f'; [9, 13, 15, 15, 13, 9].forEach((w, i) => r(c, -(w >> 1), -18 + i * 2, w, 2)); r('#e6a4c0', -4, -17, 4, 2); r('#98507a', 1, -10, 5, 2); };
const shroom = (r, k) => { const h = 4 + Math.floor(k * 7), c = k > 0.6 ? '#7fe8c4' : k > 0.3 ? '#8fb4ff' : '#e49af0', w = 5 + Math.floor(k * 6); r('#d5ecd8', 0, -h, 2, h); [w - 4, w - 2, w, w].forEach((n, i) => r(i ? c : '#ffffff', 1 - (n >> 1), -h - 4 + i, n, 1)); };
const flagPole = (r, k) => { r('#6a3a5a', 0, -16, 1, 16); for (let i = 0; i < 5; i++) r(['#ff7ac0', '#ffe27a', '#7fe0ff', '#8ff2a0', '#ff8a5a'][(i + Math.floor(k * 5)) % 5], 1 + i * 3, -15 + (i > 2 ? 4 - i : i), 2, 3); };
const footLight = (r, k) => { r('#a8701c', -1, -3, 5, 3); r('#ffe9a0', 0, -5, 3, 2); if (k > 0.5) r('#fff6d8', 1, -7, 1, 1); };
const LANDS = {
  aurora: { sky: ['#0a1c33', '#1b5266'], far: '#17465a', top: '#e8f6fb', body: '#7da9c2', deep: '#41708d', grow: pine },
  lantern: { sky: ['#141331', '#5a2c46'], far: '#2c1c3f', top: '#e2a765', body: '#80503f', deep: '#533237', grow: lampPost },
  sakura: { sky: ['#1d1433', '#6b3560'], far: '#3a234e', top: '#a9dd8c', body: '#5c945c', deep: '#396546', grow: cherry },
  forest: { sky: ['#050f22', '#124a48'], far: '#0c2c34', top: '#57c08a', body: '#1f5a4a', deep: '#0f3336', grow: shroom },
  fair: { sky: ['#150b3a', '#6a2a78'], far: '#2a1248', top: '#ffb35c', body: '#8a4a6a', deep: '#4a2450', grow: flagPole },
  hall: { sky: ['#2a0c18', '#7a2430'], far: '#42101e', top: '#f4c542', body: '#9a2a34', deep: '#5a1422', grow: footLight }
};
function wayGeo() {
  const h = V.H - V.floor, s = Math.max(1, Math.round(h * 0.5 / 40 * 2) / 2), gap = V.W < 700 ? 27 : 33, x0 = (24 + gap * 2) * s, x1 = V.W - 58 * s;
  return { h, s, x0, gap, X: u => x0 + (x1 - x0) * u, u: x => (x - x0) / (x1 - x0) };
}
/* the hills are the melody of the song */
function wayLand(G) {
  const key = [V.W, V.H, V.d, song.id, song.look, diff].join(), L = LANDS[song.look]; if (WAY.key === key) return WAY.land; WAY.key = key;
  const cw = Math.ceil(V.W / G.s), ch = Math.ceil(G.h / G.s), c = WAY.land = document.createElement('canvas'); c.width = cw; c.height = ch; const p = c.getContext('2d');
  const rect = (col, x, y, a, b) => { p.fillStyle = col; p.fillRect(Math.round(x), Math.round(y), a, b); };
  const tune = chart.tune.length ? chart.tune.map(n => [n.at / lastNote, n.tone]) : [[0, 60], [1, 64]];
  const base = ch - Math.max(12, Math.round(ch * 0.2)), amp = Math.round(ch * 0.11), lo = Math.min(...tune.map(t => t[1])), hi = Math.max(lo + 1, ...tune.map(t => t[1])), raw = [], ground = WAY.ground = [];
  for (let x = 0; x < cw; x++) { const u = G.u(x * G.s), t = tune.filter(t => t[0] <= u).pop(); raw[x] = t && u < 1 ? (t[1] - lo) / (hi - lo) * Math.min(1, u * 12, (1 - u) * 12) : 0; }
  const wide = Math.max(4, Math.round(cw * 0.014)); for (let x = 0; x < cw; x++) { let sum = 0, n = 0; for (let j = -wide; j <= wide; j++) if (raw[x + j] != null) { sum += raw[x + j]; n++; } ground[x] = Math.round(base - amp * sum / n); }
  const sky = p.createLinearGradient(0, 0, 0, ch); sky.addColorStop(0, L.sky[0]); sky.addColorStop(1, L.sky[1]); p.fillStyle = sky; p.fillRect(0, 0, cw, ch);
  for (let i = 0; i < cw / 14; i++) rect(i % 3 ? '#ffffff40' : '#ffffff80', roll(i) * cw, roll(i + 500) * ch * 0.5, 1, 1);
  for (let x = 0; x < cw; x++) { const y = base - 6 - Math.round(ch * 0.1 * (1 + Math.sin(x / 37 + 1) * 0.6 + Math.sin(x / 13) * 0.25)); rect(L.far, x, y, 1, ch - y); }
  for (let i = 0, x = 6; x < cw - 60; i++, x += 26 + Math.floor(roll(i + 90) * 34)) L.grow((col, dx, dy, a, b) => rect(col, x + dx, ground[x] + dy, a, b), roll(i + 40));
  for (let x = 0; x < cw; x++) { const y = ground[x]; rect(L.top, x, y, 1, 2); rect(L.body, x, y + 2, 1, 5); rect(L.deep, x, y + 7, 1, ch); if (roll(x + 900) > 0.86) rect(L.body, x, y + 9 + Math.floor(roll(x) * 6), 2, 1); }
  rect('#0b0614', 0, 0, cw, 1);
  return c;
}

/* whoever joined the band goes home with it: the frog on the dog, the owl over the cat, the ducks on the pig, and the bear walks behind */
const RIDES = [0, 2, 1], BACK = [[-7, 25], [-4, 33], [-3, 20]];
function rider(i, s, now) {
  if (!R.on[i]) return; const z = Math.max(1, Math.round(s * 0.6 * V.d)) / V.d, [x, y] = BACK[RIDES.indexOf(i)], u = clamp01((now - R.joined[i]) / 420000), up = calm.matches ? 0 : (1 - u) * 14 * s + (i === 2 ? Math.sin(now / 260000) * 2 * s : 0);
  putGuest(g, posePic(CAST[i].id, danceOf(CAST[i].id, chart.beat(now), guestNow(i, now, R.round.state).how).pose), x * s, -(y * s) - up, z);
}
function drawWay(now) {
  const G = wayGeo(), { s, h } = G, land = wayLand(G), still = calm.matches, W = V.W, snap = v => Math.round(v * V.d) / V.d;
  const groundAt = x => WAY.ground[Math.max(0, Math.min(WAY.ground.length - 1, Math.round(x / s)))] * s;
  const at = (p, x, y, z = s, a = 1) => { g.globalAlpha = a; g.drawImage(p, snap(x), snap(y), p.width * z, p.height * z); g.globalAlpha = 1; };
  g.save(); g.beginPath(); g.rect(0, V.floor, W, h); g.clip(); g.translate(0, V.floor); g.drawImage(land, 0, 0, land.width * s, land.height * s);
  if (R && !R.paused) wayStep(now);
  const home = !!R && WAY.homeAt != null, gag = R && WAY.gag, k = gag ? clamp01((now - gag.at) / 1000 / GAG_MS[gag.what]) : 1, ms = now / 1000, hx = W - 42 * s, hy = groundAt(hx + 19 * s) - 35 * s;
  if (home) g.drawImage(glow(COLOR[0]), hx - 26 * s, hy - 14 * s, 90 * s, 70 * s);
  at(housePic(home ? 1 : 0), hx, hy);

  /* the song: a star over the road */
  if (R && !home) { const x = G.X(paceAt(now)), y = Math.max(3 * s, lampR() + 7) + (still ? 0 : Math.sin(ms / 420) * 1.5), low = groundAt(x); g.fillStyle = '#fff3c966'; for (let q = y + 13 * s; q < low - 2; q += 5 * s) g.fillRect(snap(x), snap(q), s, 2 * s); g.globalAlpha = 0.8; g.drawImage(glow(COLOR[0]), x - 16 * s, y - 10 * s, 32 * s, 32 * s); at(starPic(), x - 5 * s, y); }

  /* the band */
  const lead = G.X(R ? WAY.x : 0), spot = i => lead - i * G.gap * s, ufo = gag && gag.what === 'ufo' ? k : -1;
  const lift = ufo < 0 || still ? 0 : clamp01((ufo - 0.14) / 0.14) * (ufo > 0.78 ? Math.max(0, 1 - ((ufo - 0.78) / 0.1) ** 2) : 1);
  const back = R && !gag && !home && WAY.v < -0.004, walking = R && !gag && !home && now > 0 && (now < lastNote || Math.abs(WAY.v) > 0.004);
  const middle = spot(1);
  if (ufo > 0.12 && ufo < 0.82) { const y = 20 * s, b = g.createLinearGradient(0, y, 0, h); b.addColorStop(0, '#beffc89e'); b.addColorStop(1, '#beffc81a'); g.fillStyle = b; g.beginPath(); g.moveTo(middle - 12 * s, y); g.lineTo(middle + 12 * s, y); g.lineTo(middle + (G.gap + 23) * s, h); g.lineTo(middle - (G.gap + 23) * s, h); g.fill(); }
  if (R && R.on[3] && !lift) { const x = spot(3), y = groundAt(x), z = s * 0.9; g.save(); g.translate(snap(x), snap(y + s - (walking && !still ? Math.abs(Math.sin(now / BEAT * Math.PI + 1.5)) * 2 * s : 0))); const m = danceOf('bear', chart.beat(now), guestNow(3, now, R.round.state).how); g.rotate(m.tilt); g.scale(1 + m.squash, 1 - m.squash); putGuest(g, posePic('bear', m.pose), 0, 0, z); g.restore(); }
  for (let i = 2; i >= 0; i--) {
    const who = ORDER[i], hit = gag && gag.who === who && !still, x = spot(i), y = groundAt(x);
    let dy = home && !still ? -Math.abs(Math.sin(ms / 190 + i * 0.9)) * 7 * s : walking && !still ? -Math.abs(Math.sin(now / BEAT * Math.PI + i * 0.5)) * 2 * s : 0, turn = 0, cut = false, sy = 1;
    if (lift) { dy = -lift * (7 + Math.sin(ms / 160 + i * 2) * 2) * s; turn = Math.sin(ms / 110 + i * 2) * 0.24 * lift; }
    if (hit && gag.what === 'hole') {
      const o = Math.min(1, k / 0.1, (1 - k) / 0.12), f = k < 0.18 ? (k / 0.18) ** 2 : k < 0.68 ? 1 : k < 0.84 ? 1 - (k - 0.68) / 0.16 : 0;
      g.fillStyle = '#0b0614'; g.beginPath(); g.ellipse(x, y + 2.5 * s, 17 * s * o, 4.5 * s * o, 0, 0, 7); g.fill();
      cut = k < 0.84; dy = f * 23 * s + (f === 1 ? Math.sin(ms / 70) * 1.2 * s : 0) - (k > 0.76 ? Math.sin(Math.PI * Math.min(1, (k - 0.76) / 0.24)) * 9 * s : 0);
    } else if (hit && gag.what === 'peel') { const q = Math.min(1, k / 0.62); turn = -q * Math.PI * 2; dy = -Math.sin(Math.PI * q) * 14 * s; if (k > 0.62) sy = 1 - 0.24 * Math.sin(Math.PI * Math.min(1, (k - 0.62) / 0.2)); }
    else if (gag && !lift && !still && gag.what !== 'ufo') dy = -Math.max(0, Math.sin(Math.PI * k * 3)) * (k < 0.34 ? 5 : 0) * s;   // the others jump with fright
    if (!cut && !lift) { g.globalAlpha = 0.3; g.fillStyle = '#12081c'; g.beginPath(); g.ellipse(x, y + s, 13 * s * (1 + dy / (60 * s)), 2 * s, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    const beat = chart.beat(now) / 2, step = still || !(walking || lift || hit) ? 0 : (((Math.floor((back ? -beat : beat) * 8) + i * 3) % 8) + 8) % 8;   // steps run backwards while they are pushed back
    g.save(); if (cut) { g.beginPath(); g.rect(x - 30 * s, -9, 60 * s, y + 9 + 3 * s); g.clip(); }
    g.translate(snap(x), snap(y + s + dy)); if (turn) { g.translate(0, -16 * s); g.rotate(turn); g.translate(0, 16 * s); } g.scale(1, sy);
    if (home && !lift && !(R && R.on[RIDES[who]])) drawPet(g, 8 + who, 0, -24 * s, -44 * s, s); else drawPet(g, who * 2 + 1, step, -24 * s, -44 * s, s); if (R) rider(RIDES[who], s, now);
    g.restore();
    if (hit && gag.what === 'peel') at(peelPic(), x - 6 * s - k * 16 * s, y - 6 * s - Math.sin(Math.PI * Math.min(1, k * 1.6)) * 10 * s, s, 1 - Math.max(0, k - 0.8) * 5);
  }
  if (ufo >= 0) { const come = ufo < 0.14 && !still ? 1 - (1 - ufo / 0.14) ** 2 : 1, out = ufo > 0.86 && !still ? ((ufo - 0.86) / 0.14) ** 2 : 0, z = s * 1.25; at(ufoPic(Math.floor(ms / 110) % 2), middle - 17 * z + (1 - come) * W * 0.5 - out * W * 0.4, (still ? 1 : 1 + Math.sin(ms / 130)) * s - (1 - come) * 26 * s - out * 34 * s, z); }
  if (home && !still) for (let i = 0; i < 5; i++) { const q = (ms / 1700 + i * 0.21) % 1, x = middle + (i - 2) * 17 * s, y = h * 0.55 - 34 * s * q; g.globalAlpha = Math.sin(Math.PI * q); g.fillStyle = '#ff8fb0'; for (const [a, b, c, e] of [[0, 0, 2, 1], [3, 0, 2, 1], [0, 1, 5, 2], [1, 3, 3, 1], [2, 4, 1, 1]]) g.fillRect(snap(x + a * s), snap(y + b * s), c * s, e * s); g.globalAlpha = 1; }

  const say = R && WAY.say;
  if (say && now - say.at < say.ms * 1000) {
    const size = V.W < 700 ? 14 : 17; g.font = `700 ${size}px Bai,sans-serif`; g.textAlign = 'left'; const tw = g.measureText(say.text).width + 18, tall = size + 11, left = spot(2) - 24 * s - tw, x = left > 4 ? left : lead + 22 * s, y = Math.max(tall / 2 + 4, h * 0.3);
    g.fillStyle = INK; g.beginPath(); g.roundRect(x, y - tall / 2, tw, tall, 9); g.fill(); g.fillStyle = '#2a1206'; g.fillText(say.text, x + 9, y + 1); g.textAlign = 'center';
  }
  g.restore();
}
