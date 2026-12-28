/* Who is on stage: the guest musicians beside the lanes (or in a row above them on a narrow screen), the hats,
   and the three tricks of the guests: the ducks' crossing, the frog that rides a note over to another lane, the owl that puts the lights out.
   Everything is worked out from the song time, like the rest of the picture. */
'use strict';
/* ---------- hats, earned with stars ---------- */
const HATS = [
  { id: '', name: 'ไม่ใส่', need: 0 },
  { id: 'party', name: 'หมวกปาร์ตี้', need: 3 },
  { id: 'ngob', name: 'งอบ', need: 8 },
  { id: 'beanie', name: 'หมวกไหมพรม', need: 14 },
  { id: 'flowers', name: 'มงกุฎดอกไม้', need: 20 },
  { id: 'mushroom', name: 'หมวกเห็ด', need: 28 },
  { id: 'phones', name: 'หูฟัง', need: 38 },
  { id: 'tophat', name: 'หมวกวาทยกร', need: 50 },
  { id: 'crown', name: 'มงกุฎทอง', need: 70 }
];
let worn = store.get('worn', ['', '', '']);
/* 22 dots wide; the middle of the bottom edge sits on the head */
const hatPic = id => sculpt('hat-' + id, 22, 18, o => {
  const rows = (list, y0, paint) => list.forEach((w, i) => { for (let x = 0; x < w; x++) o.r(paint(x / Math.max(1, w - 1), i, x), Math.round(11 - w / 2) + x, y0 + i); });
  if (id === 'party') { rows([2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 5, (u, i, x) => (x + i * 2) % 7 < 3 ? '#ffe27a' : u < 0.35 ? '#ff93c4' : u > 0.75 ? '#c23a78' : '#f0609c'); o.e('brass', 11, 4, 2.6, 2.6); }
  if (id === 'ngob') { rows([5, 7, 9, 11, 13, 15, 17, 19, 21], 7, (u, i, x) => (x + (i % 2)) % 3 === 0 ? '#c99a4c' : u < 0.4 ? '#ffeeb8' : u > 0.8 ? '#b9823a' : '#f0cf86'); o.r('#8a5a24', 1, 16, 20, 1); }
  if (id === 'beanie') { rows([7, 10, 12, 13, 14, 14], 6, (u, i) => i % 3 === 2 ? '#ffffff' : u < 0.35 ? '#ff7a6a' : u > 0.78 ? '#9a2434' : '#d8404a'); for (let x = 3; x < 19; x++) { o.r(x % 2 ? '#ffffff' : '#dfe6f4', x, 12, 1, 4); } o.e('skin', 11, 4, 2.8, 2.6); }
  if (id === 'flowers') { for (let i = 0; i < 9; i++) o.r(i % 2 ? '#4f9a4a' : '#7cc45a', 2 + i * 2, 14 - Math.round(Math.sin(i / 8 * Math.PI) * 2), 3, 3); [[4, 12, '#ff93c4'], [8.5, 10, '#fff1a8'], [13, 10, '#9fd0ff'], [17.5, 12, '#ffb0a0']].forEach(([x, y, c]) => { for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) o.r(c, x + a - 0.5, y + b - 0.5, 2, 2); o.r('#f4a52e', x - 0.5, y - 0.5, 2, 2); }); }
  if (id === 'mushroom') { rows([8, 12, 15, 17, 19, 20, 20, 18], 5, (u, i) => u < 0.3 ? '#ff8a7a' : u > 0.82 ? '#8e1f30' : '#d8404a'); [[6, 8, 3], [12, 6, 3], [16, 10, 2], [10, 10, 2]].forEach(([x, y, n]) => o.r('#fff3df', x, y, n, n - 1)); rows([12, 10], 13, () => '#f3dfbf'); }
  if (id === 'phones') { for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; o.r(i < 9 ? '#c6d0e4' : '#5b6480', 11 - Math.cos(a) * 8.4, 13 - Math.sin(a) * 8, 2, 2); } o.e('teal', 3, 14, 2.6, 3.6); o.e('teal', 19, 14, 2.6, 3.6); }
  if (id === 'tophat') { rows([12, 12, 12, 12, 12, 12, 12, 12], 4, (u, i) => i > 4 && i < 7 ? (u < 0.4 ? '#ff7f78' : '#b83440') : u < 0.25 ? '#5b5296' : u > 0.8 ? '#1c1838' : '#322a5c'); rows([20, 20, 16], 12, u => u < 0.3 ? '#5b5296' : '#2a2450'); }
  if (id === 'crown') { for (let x = 0; x < 16; x++) { const top = [0, 2, 4, 5, 4, 2, 0, 0][x % 8] ; o.r(x < 5 ? '#fff1a0' : x > 12 ? '#c98f22' : '#f4c542', 3 + x, 6 + top, 1, 9 - top); } o.r('#a8701c', 3, 14, 16, 2); o.r('#e4565a', 5, 14, 2, 1); o.r('#7fd0ff', 10, 14, 2, 1); o.r('#8ff2a0', 15, 14, 2, 1); o.r('#fff1a0', 3, 5, 1, 2); o.r('#fff1a0', 10, 5, 2, 2); o.r('#fff1a0', 18, 5, 1, 2); }
});
/* where the head is: the ear's tip and the right edge of the face are found in the picture, the rest is measured by eye, by row */
const HEAD = [[8.5, 6], [10, 5.5], [8.5, 6], [8, 5.5], [10, 3.5], [10, 5.5], [8, 5.5]], heads = new Map();
function headAt(row, col) {
  const key = row * 8 + col; if (heads.has(key)) return heads.get(key);
  const c = document.createElement('canvas'); c.width = 48; c.height = 44; const p = c.getContext('2d', { willReadFrequently: true }); p.drawImage(pets, col * 48, row * 44, 48, 44, 0, 0, 48, 44);
  let ear = 44, right = 0; try { const d = p.getImageData(0, 0, 48, 44).data, on = (x, y) => d[(y * 48 + x) * 4 + 3] > 99; for (let y = 0; y < 44 && ear === 44; y++) for (let x = 24; x < 48; x++) if (on(x, y)) { ear = y; break; } for (let y = ear; y < Math.min(44, ear + 14); y++) for (let x = 24; x < 48; x++) if (on(x, y)) right = Math.max(right, x); } catch { ear = 8; right = 40; }
  const h = [right + 1 - HEAD[row][0], ear + HEAD[row][1]]; heads.set(key, h); return h;
}
/* one animal with the hat it wears; x, y: the corner of its picture */
function drawPet(p, row, col, x, y, z, hat = worn[row > 5 ? (col === 4 ? 0 : 1) : row >> 1]) {
  if (!pets.complete || !pets.naturalWidth) return;
  p.drawImage(pets, col * 48, row * 44, 48, 44, x, y, 48 * z, 44 * z); if (!hat) return;
  const [hx, hy] = headAt(row, col); p.drawImage(hatPic(hat), x + (hx - 11) * z, y + (hy - 16) * z, 22 * z, 18 * z);
}

/* ---------- the guests ---------- */
const shadowPic = id => { const key = 'shadow-' + id; if (bigPix.has(key)) return bigPix.get(key); const a = guestPic(id, 0), c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const p = c.getContext('2d'); p.drawImage(a, 0, 0); p.globalCompositeOperation = 'source-in'; const l = p.createLinearGradient(0, 0, 0, 44); l.addColorStop(0, '#6a5a94'); l.addColorStop(1, '#2c2150'); p.fillStyle = l; p.fillRect(0, 0, 48, 44); bigPix.set(key, c); return c; };
const riserPic = lit => pix('riser' + lit, 46, 12, r => { r('#2a1420', 0, 0, 46, 12); for (let y = 0; y < 4; y++) r(['#ffcf8a', '#d8925a', '#c17c48', '#a8683c'][y], 1, 1 + y, 44, 1); r('#5a2c34', 1, 5, 44, 6); for (let i = 0; i < 6; i++) { r(lit ? '#ffe27a' : '#7a4a48', 4 + i * 7, 7, 3, 2); if (lit) r('#fff8d8', 4 + i * 7, 7, 1, 1); } });
/* how a guest moves while it plays: which picture, how high, how flat */
function playing(id, beat) {
  if (calm.matches) return { f: 0, up: 0, flat: 0, tilt: 0 };
  const b = ((beat % 4) + 4) % 4, half = Math.floor(b * 2) % 2, q = b % 1;
  if (id === 'frog') return { f: half, up: Math.abs(Math.sin(b * Math.PI)) * 2, flat: 0.05 * Math.cos(b * Math.PI * 2), tilt: 0 };
  if (id === 'duck') return { f: b % 2 < 1 ? 0 : 1, up: 0, flat: 0.03 * Math.cos(b * Math.PI * 2), tilt: Math.sin(b * Math.PI / 2) * 0.09 };
  if (id === 'owl') return { f: Math.floor(b) % 2, up: 0, flat: 0.03 * Math.cos(b * Math.PI * 2), tilt: Math.sin(b * Math.PI) * 0.05 };
  return { f: q < 0.45 ? 1 : 0, up: 0, flat: 0.08 * Math.max(0, 1 - q * 3), tilt: Math.sin(b * Math.PI / 2) * 0.04 };
}
/* i: which guest · foot: where it stands · z: dots · on: 0 silhouette to 1 there · fill: how close it is to joining · hop: 0 to 1, the jump when it arrives */
function drawGuest(i, x, foot, z, beat, on, fill, hop = 1) {
  const id = CAST[i].id, m = on > 0 ? playing(id, beat) : { f: 0, up: 0, flat: 0, tilt: 0 }, w = 48 * z, h = 44 * z, snap = v => Math.round(v * V.d) / V.d, up = (m.up + (hop < 1 && !calm.matches ? Math.sin(Math.PI * hop) * 16 : 0)) * z;
  g.save(); g.translate(snap(x), snap(foot - up)); g.rotate(m.tilt); g.scale(1 + m.flat, 1 - m.flat);
  if (on < 1) {
    g.globalAlpha = 0.75 * (1 - on); g.drawImage(shadowPic(id), -w / 2, -h, w, h);
    if (fill > 0) { const n = Math.round(44 * Math.min(1, fill)); g.globalAlpha = 0.95 * (1 - on); g.drawImage(guestPic(id, 0), 0, 44 - n, 48, n, -w / 2, -n * z, w, n * z); }
  }
  if (on > 0) { g.globalAlpha = on; g.drawImage(guestPic(id, m.f), -w / 2, -h, w, h); }
  g.globalAlpha = 1; g.restore();
}
/* what the stage is doing for guest i at this moment */
function guestNow(i, now, S) {
  const on = R.on[i], u = on ? smooth((now - R.joined[i]) / 220000) : 1 - smooth((now - R.left[i]) / 420000), fill = i === S.level ? S.energy * RULES.SECTIONS - S.level : 0;
  return { on: u, fill, hop: on ? clamp01((now - R.joined[i]) / 480000) : 1, fresh: on ? Math.max(0, 1 - (now - R.joined[i]) / 900000) : 0 };
}
/* beside the lanes: two on each side, on risers. The next one to come fills up with colour */
const SEATS = [[-1, 0.7], [1, 0.3], [-1, 0.27], [1, 0.73]];
function stageZoom() { return Math.max(1, Math.floor(Math.min(SC.px * 1.3, V.x / 2 / 45, V.sh * 0.27 / 44) * V.d) / V.d); }
function drawStage(now, S) {
  if (!V.wide) return; const z = stageZoom(), beat = chart.beat(now), foot = V.sh * 0.955;
  [3, 2, 1, 0].forEach(i => {
    const [side, u] = SEATS[i], back = i > 1, x = side < 0 ? V.x * u : V.W - V.x + V.x * u, y = foot - 9 * z - (back ? 9 * z : 0), a = guestNow(i, now, S);
    if (back) { g.fillStyle = '#2a1420'; g.fillRect(x - 21 * z, y + 8 * z, 42 * z, 12 * z); }
    g.drawImage(riserPic(a.on > 0.5 ? 1 : 0), x - 23 * z, y - 3 * z, 46 * z, 12 * z);
    if (a.on > 0) { g.globalAlpha = a.on * (0.5 + 0.5 * a.fresh); g.drawImage(glow(COLOR[0]), x - 38 * z, y - 52 * z, 76 * z, 62 * z); g.globalAlpha = 1; }
    drawGuest(i, x, y, z, beat, a.on, a.fill, a.hop);
    if (a.fresh > 0 && !calm.matches) for (let j = 0; j < 12; j++) { const e = 1 - a.fresh ** 2, an = j / 12 * 6.283; pixelStar(x + Math.cos(an) * 30 * z * e, y - 24 * z + Math.sin(an) * 24 * z * e, a.fresh > 0.5 ? 2 : 1, Math.max(2, z), j % 2 ? FX.GOLD : INK); }
  });
}
/* a narrow screen: the four sit in a row above the lanes */
function drawFaces(now, S) {
  const z = Math.max(1, Math.floor((V.top - 50) / 45)), beat = chart.beat(now), foot = V.top - 1;
  g.fillStyle = '#0b0614'; g.globalAlpha = 0.45; g.fillRect(0, 0, V.W, V.top); g.globalAlpha = 1;
  for (let i = 0; i < 4; i++) { const a = guestNow(i, now, S), x = mid(i); if (a.on > 0) { g.globalAlpha = a.on * (0.4 + 0.6 * a.fresh); g.drawImage(glow(COLOR[0]), x - 32 * z, foot - 44 * z, 64 * z, 48 * z); g.globalAlpha = 1; } drawGuest(i, x, foot, z, beat, a.on, a.fill, a.hop); }
  const l = g.createLinearGradient(0, 0, V.W, 0); l.addColorStop(0, '#a8683c'); l.addColorStop(0.5, '#ffcf8a'); l.addColorStop(1, '#a8683c'); g.fillStyle = l; g.fillRect(0, V.top - 2, V.W, 3);
}
/* the edges of the lanes glow more with every guest, and breathe with the beat */
function drawEdges(now, S) {
  if (!S.level) return; const q = ((chart.beat(now) % 1) + 1) % 1, a = (0.16 + 0.14 * S.level) * (calm.matches ? 0.7 : 1 - 0.45 * q), w = 5 + S.level * 4;
  for (const side of [0, 1]) { const x = V.x + side * V.w, l = g.createLinearGradient(side ? x - w : x, 0, side ? x : x + w, 0); l.addColorStop(side, '#ffd76a'); l.addColorStop(1 - side, '#ffb45400'); g.globalAlpha = a; g.fillStyle = l; g.fillRect(side ? x - w : x, V.top, w, V.line - V.top); }
  g.globalAlpha = 1;
}
/* what the rules say about guests and ducks. true: it was one of these */
function stageEvent(e, now) {
  if (e.type === 'level') {
    for (let i = 0; i < 4; i++) { const on = i < e.level; if (on !== R.on[i]) { R.on[i] = on; (on ? R.joined : R.left)[i] = now; } }
    if (chart.clip) Sound.opened(e.level);
    R.most = Math.max(R.most || 0, e.level); R.fullAt = e.level === 4 ? Math.ceil(chart.beat(now)) : null;
    if (e.level > e.from) { tell(CAST[e.level - 1].join, 'join', 5); Sound.asBand(() => bandJoin(e.level, chart, now, Sound.now() + 0.02)); if (e.level === 4) { Sound.asBand(() => Sound.sample('crowd', 'cheer1', Sound.now() + 0.1, 0.16)); for (let i = 0; i < 4; i++) show('party', i, now); } }
    return true;
  }
  if (e.type === 'duck') { if (!e.over) R.runners.push({ at: now, k: e.roll.count, lane: e.lane }); jump(1, now, 0.45); return true; }
  if (e.type === 'flock') { word(e.lane, 'ครบฝูง!', 'perfect', now); show('party', 1, now); show('party', 2, now); [0, 1, 2, 3].forEach(i => Sound.note('bell', e.roll.tones[i % e.roll.tones.length] + 12, Sound.now() + i * 0.06, 0.5, 0.3)); return true; }
  if (e.type === 'crossed') { if (e.got < e.roll.need) word(1, `ข้ามไป ${e.got}/${e.roll.need}`, 'small', now, INK); return true; }
  return false;
}

/* ---------- the frog: it carries a note over to the lane where it will be tapped ---------- */
const HOP = { from: 1000000, to: 560000 };   // before the tap: when it leaps and when it lands
function hopOf(n, now) {
  const left = n.at - now, slow = Math.min(1, LOOK / 1900000), from = HOP.from * slow, to = HOP.to * slow, u = clamp01((from - left) / (from - to)), a = mid(n.hop), b = mid(n.lane);
  return { x: a + (b - a) * smooth(u), up: calm.matches ? 0 : Math.sin(Math.PI * u) * V.lane * 0.42, air: u > 0, u, gone: clamp01((to - left) / 170000) };
}
/* a lily pad waits where it will land; once there the frog is off, so it never hides the next note */
function drawLily(n, now, z) {
  const h = hopOf(n, now), p = padPic(), y = yAt(n.at, now); if (h.u >= 1) return;
  g.globalAlpha = 0.9 * clamp01((n.at - now) / LOOK < 0.97 ? 1 : 0); g.drawImage(p, mid(n.lane) - p.width * z / 2, y - p.height * z * 0.7, p.width * z, p.height * z); g.globalAlpha = 1;
}

/* ---------- the owl: notes in its bars go out on the way down ---------- */
const darkFor = us => chart.dark.find(d => us >= d.start - 1000 && us < d.end - 1000);
function seenOf(n, now) { if (!darkFor(n.at)) return 1; const u = (n.at - now) / LOOK, low = diff ? 0.05 : 0.3; return low + (1 - low) * smooth((u - 0.36) / 0.2); }
function drawOwlDark(now) {
  for (const d of chart.dark) {
    const a = Math.min(smooth((now - d.start + LOOK * 0.5) / 400000), smooth((d.end - now) / 300000)); if (a <= 0) continue;
    const y0 = V.top + (V.line - V.top) * 0.34, l = g.createLinearGradient(0, y0, 0, V.line); l.addColorStop(0, '#02030a00'); l.addColorStop(0.35, '#02030add'); l.addColorStop(1, '#02030aee');
    g.globalAlpha = a; g.fillStyle = l; g.fillRect(V.x, y0, V.w, V.line - y0);
    /* two eyes in the dark, that shut for a moment on every other beat */
    const s = Math.max(2, Math.round(V.lane / 34)), cx = V.x + V.w / 2, cy = Math.round(V.top + (V.line - V.top) * 0.66), q = ((chart.beat(now) % 2) + 2) % 2, shut = !calm.matches && q > 1.72 ? 0.15 : 1; g.globalAlpha = a * 0.34;
    for (const k of [-1, 1]) { const x = cx + k * 9 * s; g.drawImage(glow('#ffd76a'), x - 12 * s, cy - 12 * s, 24 * s, 24 * s); g.fillStyle = '#ffe27a'; for (let j = -5; j <= 5; j++) { const w = Math.round(Math.sqrt(30 - j * j)) * 2; if (Math.abs(j) <= 5 * shut) g.fillRect(x - w / 2 * s, cy + j * s, w * s, s); } if (shut === 1) { g.fillStyle = '#1c1838'; g.fillRect(x - 2 * s, cy - 2 * s, 4 * s, 5 * s); } }
    g.globalAlpha = 1;
  }
}

/* ---------- the ducks' crossing: tap the two middle lanes as fast as you can ---------- */
function drawCrossing(x, now) {
  const left = V.x + V.lane + 4, w = V.lane * 2 - 8, y0 = Math.max(V.top - 20, yAt(x.at + x.len, now)), y1 = Math.min(V.line, yAt(x.at, now)); if (y1 <= y0) return;
  g.save(); g.beginPath(); g.roundRect(left, y0, w, y1 - y0, 14); g.clip();
  g.fillStyle = '#4a4660'; g.fillRect(left, y0, w, y1 - y0);
  const bars = 7, each = w / bars, top = yAt(x.at + x.len, now), foot = yAt(x.at, now);
  for (let i = 0; i < bars; i++) { g.fillStyle = i % 2 ? '#4a4660' : '#d9d6e6'; g.globalAlpha = 0.85; g.fillRect(left + i * each + each * 0.12, top, each * 0.76, foot - top); }
  g.globalAlpha = 1; const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, '#1b102400'); l.addColorStop(1, '#1b1024aa'); g.fillStyle = l; g.fillRect(left, y0, w, y1 - y0); g.restore();
  /* mother goes first; the ones still to cross wait behind her */
  const z = Math.max(1, Math.round(Math.min(V.lane * 0.4 / 18, 4) * V.d) / V.d), beat = chart.beat(now), rest = Math.max(0, x.need - x.count), cx = V.x + V.w / 2, on = now >= x.at - RULES.ROLL_EARLY, base = Math.min(foot, V.line) - 6;
  g.save(); g.beginPath(); g.rect(left, V.top, w, V.line - V.top); g.clip();
  const m = guestPic('duck', Math.floor(beat * 2) % 2 ? 1 : 0), mz = z * 1.15, step = calm.matches ? 0 : Math.abs(Math.sin(beat * Math.PI * 2)) * 3 * z; g.drawImage(m, cx - m.width * mz / 2, base - m.height * mz - step, m.width * mz, m.height * mz);
  for (let i = 0; i < Math.min(rest, 9); i++) { const p = ducklingPic((Math.floor(beat * 4) + i) % 2 ? 1 : 0), col = i % 3, row = Math.floor(i / 3), bx = cx + (col - 1) * 20 * z + (row % 2 ? 6 * z : 0), by = base - (52 + row * 16) * z - (calm.matches ? 0 : Math.abs(Math.sin((beat + i * 0.2) * Math.PI)) * 3 * z); g.drawImage(p, bx - 9 * z, by - 17 * z, 18 * z, 17 * z); }
  g.restore();
  if (on || x.at - now < BEAT * 2) {   // how many are left, on the zebra itself
    const text = !on ? 'เตรียมรัว' : rest ? String(rest) : 'ครบ!', size = Math.min(V.lane * (on && rest ? 0.62 : 0.36), 90), y = V.top + (V.line - V.top) * 0.44; g.font = `700 ${size}px Bai,sans-serif`; g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = '#1b1024'; g.strokeText(text, cx, y); g.fillStyle = rest ? '#fff3b0' : FX.MINT; g.fillText(text, cx, y);
  }
}
/* for every tap one duckling hops over the line */
function drawRunners(now) {
  R.runners = R.runners.filter(d => now - d.at < 620000); const z = Math.max(1, Math.round(Math.min(V.lane * 0.45 / 18, 4) * V.d) / V.d);
  for (const d of R.runners) { const u = (now - d.at) / 620000, x = V.x + V.lane * (1.1 + 1.8 * u), y = V.line + 12 - Math.abs(Math.sin(u * Math.PI * 2)) * V.lane * 0.2, p = ducklingPic(Math.floor(u * 10) % 2); g.globalAlpha = Math.min(1, u * 8, (1 - u) * 5); g.drawImage(p, x - 9 * z, y - 17 * z, 18 * z, 17 * z); }
  g.globalAlpha = 1;
}
