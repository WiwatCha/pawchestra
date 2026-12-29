/* Who is on stage: the guest musicians beside the lanes (or in a row above them on a narrow screen), the hats,
   the lamps along the front of the stage, and the three tricks of the guests: the ducks' crossing, the frog that rides a note over to another lane, the owl that puts the lights out.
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
/* the six poses of pets-poses.png, measured by eye: cheer and sad for dog, cat and pig (rows 8, 9 and 10) */
const POSED = [[[26, 11], [29, 20]], [[28, 15], [29, 21]], [[24, 19], [27, 25]]];
function headAt(row, col) {
  if (row > 7) return POSED[row - 8][col];
  const key = row * 8 + col; if (heads.has(key)) return heads.get(key);
  const c = document.createElement('canvas'); c.width = 48; c.height = 44; const p = c.getContext('2d', { willReadFrequently: true }); p.drawImage(pets, col * 48, row * 44, 48, 44, 0, 0, 48, 44);
  let ear = 44, right = 0; try { const d = p.getImageData(0, 0, 48, 44).data, on = (x, y) => d[(y * 48 + x) * 4 + 3] > 99; for (let y = 0; y < 44 && ear === 44; y++) for (let x = 24; x < 48; x++) if (on(x, y)) { ear = y; break; } for (let y = ear; y < Math.min(44, ear + 14); y++) for (let x = 24; x < 48; x++) if (on(x, y)) right = Math.max(right, x); } catch { ear = 8; right = 40; }
  const h = [right + 1 - HEAD[row][0], ear + HEAD[row][1]]; heads.set(key, h); return h;
}
/* one animal with the hat it wears; x, y: the corner of its picture */
function drawPet(p, row, col, x, y, z, hat = worn[row > 7 ? row - 8 : row > 5 ? (col === 4 ? 0 : 1) : row >> 1]) {
  if (!pets.complete || !pets.naturalWidth) return;
  if (row > 7 && !poses.naturalWidth) { row = (row - 8) * 2; col = 0; }
  if (row > 7) p.drawImage(poses, ((row - 8) * 2 + col) * 48, 0, 48, 44, x, y, 48 * z, 44 * z); else p.drawImage(pets, col * 48, row * 44, 48, 44, x, y, 48 * z, 44 * z);
  if (!hat) return;
  const [hx, hy] = headAt(row, col); p.drawImage(hatPic(hat), x + (hx - 11) * z, y + (hy - 16) * z, 22 * z, 18 * z);
}

/* ---------- the guests ---------- */
const shadowPic = id => { const key = 'shadow-' + id; if (bigPix.has(key)) return bigPix.get(key); const a = guestPic(id, 0), c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const p = c.getContext('2d'); p.drawImage(a, 0, 0); p.globalCompositeOperation = 'source-in'; const l = p.createLinearGradient(0, 0, 0, 44); l.addColorStop(0, '#6a5a94'); l.addColorStop(1, '#2c2150'); p.fillStyle = l; p.fillRect(0, 0, 48, 44); bigPix.set(key, c); return c; };
const riserPic = lit => pix('riser' + lit, 46, 12, r => { r('#2a1420', 0, 0, 46, 12); for (let y = 0; y < 4; y++) r(['#ffcf8a', '#d8925a', '#c17c48', '#a8683c'][y], 1, 1 + y, 44, 1); r('#5a2c34', 1, 5, 44, 6); for (let i = 0; i < 6; i++) { r(lit ? '#ffe27a' : '#7a4a48', 4 + i * 7, 7, 3, 2); if (lit) r('#fff8d8', 4 + i * 7, 7, 1, 1); } });
/* what guest i plays in this song, worked out once for every song */
const PLAYED = new WeakMap(), playedBy = (i, c = chart) => { if (!PLAYED.has(c)) PLAYED.set(c, strokesOf(c)); return PLAYED.get(c)[i]; };
/* how: { act, note } what it does, jump: { t: beats since, big, spin }, room: how high it may go, in dots */
function danceOf(id, beat, { act = 'play', note, jump, room = 62 } = {}) {
  return calm.matches ? { pose: {}, ...STILL } : { pose: guestAct(id, beat, act, note), ...dance(MOVES.guests[id], beat, jump, room) };
}
/* i: which guest · foot: where it stands · z: dots · on: 0 silhouette to 1 there */
function drawGuest(i, x, foot, z, beat, on, how) {
  const id = CAST[i].id, m = on > 0 ? danceOf(id, beat, how) : calm.matches ? STILL : { ...STILL, squash: Math.sin(beat * Math.PI / 2 + i) * 0.018 }, snap = v => Math.round(v * V.d) / V.d;   // who is not there yet only breathes
  g.save(); g.translate(snap(x), snap(foot - m.y * z)); g.rotate(m.tilt); g.scale(m.spin * (1 + m.squash), 1 - m.squash);
  if (on < 1) { g.globalAlpha = 0.75 * (1 - on); g.drawImage(shadowPic(id), -24 * z, -44 * z, 48 * z, 44 * z); }
  if (on > 0) { g.globalAlpha = on; putGuest(g, posePic(id, m.pose), 0, 0, z); }
  g.globalAlpha = 1; g.restore();
}
/* A guest leaps, from wherever it is. glad: with its arms up and once around, only the owl turns nothing but its head; that is seen to its end */
function hopGuest(i, at, big, glad = false) {
  const h = R.hops[i], since = h ? (at - h.at) / BEAT : 99; if (h && h.glad && since < MOVES.JUMP) return;
  R.hops[i] = { at, big, glad, spin: glad && CAST[i].id !== 'owl', from: dance(MOVES.guests[CAST[i].id], chart.beat(at), h && { ...h, t: since }, 62).y };
}
/* everybody who is in the band cheers, one after the other from left to right */
function bandCheers(now, big = 1) { let n = 0; for (const i of V.wide ? [2, 0, 1, 3] : [0, 1, 2, 3]) if (R.on[i]) hopGuest(i, now + n++ * BEAT * 0.15, big, true); }
const askedIn = bar => chart.asked.filter(n => n.bar === bar);
/* a hop on every note that is asked: down again when the next one comes */
const hopOn = (note, big) => ({ t: note.since * Math.max(1, MOVES.JUMP / Math.max(0.1, note.since + note.until)), big: big * Math.min(1, (note.since + note.until) / MOVES.JUMP) });
/* what the stage is doing for guest i at this moment */
function guestNow(i, now, S) {
  const on = R.on[i], c = R.round.asking(), here = !on && c && castAt(c.who) === i && (c.solo || c.state === 'answering'), h = R.hops[i], t = h ? (now - h.at) / BEAT : 99;   // here: it asked, and now it listens from its place
  if (here && c.solo && c.state === 'calling') {   // first it listens, then it plays what it heard
    const own = now < c.stop ? [] : c.notes.map(n => ({ at: chart.us(n.beat - chart.beats) })); return { on: smooth((now - c.start + 100000) / 260000), lit: 0, fresh: 0, how: { act: own.length && c.solo.len === 1 ? 'play' : 'watch', note: own.length ? noteAt(own, now, BEAT) : undefined, jump: h && { ...h, t } } };
  }
  if (here) {   // every right tap makes it hop with hope, a slip gives it a fright
    return { on: smooth((now - c.from) / 260000), lit: 0, fresh: 0, how: { act: R.lampBy < 0 && now - R.lamp < BEAT ? 'fear' : 'watch', jump: h && { ...h, t } } };
  }
  const u = on ? 1 : R.done && castAt(R.done.call.who) === i && R.done.call.state === 'left' ? 1 - smooth((now - R.done.at) / 420000) : 0, glad = h && h.glad && t >= 0 && t < 1.1 || now > chart.endUs, all = c && c.who > 3 && now < c.from;
  return { on: u, lit: on ? 1 : 0, fresh: on ? Math.max(0, 1 - (now - R.joined[i]) / 900000) : 0, how: { act: glad ? 'cheer' : on ? 'play' : 'watch', note: noteAt(all ? askedIn(c.bar) : playedBy(i), now, BEAT), jump: h && { ...h, t } } };
}
/* beside the lanes: two on each side, on risers */
const SEATS = [[-1, 0.7], [1, 0.3], [-1, 0.27], [1, 0.73]];
function stageZoom() { return Math.max(1, Math.floor(Math.min(SC.px * 1.3, V.x / 2 / 45, V.sh * 0.27 / 44) * V.d) / V.d); }
function drawStage(now, S) {
  if (!V.wide) return; const z = stageZoom(), beat = chart.beat(now), foot = V.sh * 0.955;
  [3, 2, 1, 0].forEach(i => {
    const [side, u] = SEATS[i], back = i > 1, x = side < 0 ? V.x * u : V.W - V.x + V.x * u, y = foot - 9 * z - (back ? 9 * z : 0), a = guestNow(i, now, S);
    if (back) { g.fillStyle = '#2a1420'; g.fillRect(x - 21 * z, y + 8 * z, 42 * z, 12 * z); }
    g.drawImage(riserPic(a.lit), x - 23 * z, y - 3 * z, 46 * z, 12 * z);
    if (a.lit) { g.globalAlpha = 0.5 + 0.5 * a.fresh; g.drawImage(glow(COLOR[0]), x - 38 * z, y - 52 * z, 76 * z, 62 * z); g.globalAlpha = 1; }
    drawGuest(i, x, y, z, beat, a.on, a.how);
    if (a.fresh > 0 && !calm.matches) for (let j = 0; j < 12; j++) { const e = 1 - a.fresh ** 2, an = j / 12 * 6.283; pixelStar(x + Math.cos(an) * 30 * z * e, y - 24 * z + Math.sin(an) * 24 * z * e, a.fresh > 0.5 ? 2 : 1, Math.max(2, z), j % 2 ? FX.GOLD : INK); }
  });
}
/* a narrow screen: the four sit in a row above the lanes */
function drawFaces(now, S) {
  const z = V.face, beat = chart.beat(now), foot = V.top - 1;
  g.fillStyle = '#0b0614'; g.globalAlpha = 0.45; g.fillRect(0, 0, V.W, V.top); g.globalAlpha = 1;
  for (let i = 0; i < 4; i++) { const a = guestNow(i, now, S), x = mid(i); if (a.lit) { g.globalAlpha = 0.4 + 0.6 * a.fresh; g.drawImage(glow(COLOR[0]), x - 32 * z, foot - 44 * z, 64 * z, 48 * z); g.globalAlpha = 1; } drawGuest(i, x, foot, z, beat, a.on, { ...a.how, room: 50 }); }   // a low jump: the score is right above
  const l = g.createLinearGradient(0, 0, V.W, 0); l.addColorStop(0, '#a8683c'); l.addColorStop(0.5, '#ffcf8a'); l.addColorStop(1, '#a8683c'); g.fillStyle = l; g.fillRect(0, V.top - 2, V.W, 3);
}
/* the edges of the lanes glow more with every guest, and breathe with the beat */
function drawEdges(now, S) {
  if (!S.level) return; const q = ((chart.beat(now) % 1) + 1) % 1, a = (0.16 + 0.14 * S.level) * (calm.matches ? 0.7 : 1 - 0.45 * q), w = 5 + S.level * 4;
  for (const side of [0, 1]) { const x = V.x + side * V.w, l = g.createLinearGradient(side ? x - w : x, 0, side ? x : x + w, 0); l.addColorStop(side, '#ffd76a'); l.addColorStop(1 - side, '#ffb45400'); g.globalAlpha = a; g.fillStyle = l; g.fillRect(side ? x - w : x, V.top, w, V.line - V.top); }
  g.globalAlpha = 1;
}
/* the lamps along the front of the stage: how many right taps the guest still waits for, or how many ducks are still to cross */
function lampsNow(now, S) {
  const x = S.rolls.find(x => now > x.at - BEAT * 2 && now < x.at + x.len + 400000); if (x) return { need: x.need, lit: Math.min(x.count, x.need), show: Math.min(smooth((now - x.at + BEAT * 2) / 250000), smooth((x.at + x.len + 400000 - now) / 250000)), pop: R.runners.length ? R.runners[R.runners.length - 1].at : -1e12, up: true, full: x.count >= x.need };
  const c = R.round.asking(); if (c && c.solo && c.need === 99) return { need: Math.max(1, c.notes.length), lit: c.notes.length, show: c.notes.length ? 1 : 0, pop: R.tossAt, up: true };   // one lamp for every note that was thrown: so many will come back
  if (c) return { need: c.need, lit: c.lit, show: smooth((now - (c.solo ? c.stop - 250000 : c.start)) / 250000), pop: R.lamp, up: R.lampBy > 0, wave: c.state === 'answering' ? (now - c.from) / 700000 : 2 };
  const d = R.done, t = d && now - d.at; if (!d || t > 1100000) return null; const won = d.call.state === 'joined'; return { need: d.call.need, lit: d.call.lit, show: 1 - smooth((t - (won ? 700000 : 200000)) / 300000), pop: d.at, up: won, full: won };
}
const lampR = () => Math.round(Math.max(6, Math.min(V.lane * 0.085, 13)));
function drawLamps(now, S) {
  const L = lampsNow(now, S); if (!L || L.show <= 0) return; const r = lampR(), step = Math.min(V.w * 0.9 / L.need, r * 3.4), y = V.floor + 1, u = clamp01((now - L.pop) / 260000), px = Math.max(1, Math.round(r / 5));
  g.globalAlpha = L.show; g.fillStyle = '#12081cee'; g.beginPath(); g.roundRect(V.x + V.w / 2 - step * L.need / 2 - r * 0.6, y - r - 4, step * L.need + r * 1.2, r * 2 + 8, r + 4); g.fill();
  for (let i = 0; i < L.need; i++) {
    const x = V.x + V.w / 2 + (i - (L.need - 1) / 2) * step, on = i < L.lit, fresh = !calm.matches && (L.full ? 1 : (L.up ? i === L.lit - 1 : i === L.lit) ? 1 : 0) * (1 - u), R0 = r * (1 + (on ? 0.5 : -0.3) * fresh);
    if (on) { g.globalAlpha = L.show * (0.75 + 0.25 * fresh); g.drawImage(glow(FX.GOLD), x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2); g.globalAlpha = L.show; }
    const l = g.createLinearGradient(0, y - R0, 0, y + R0); l.addColorStop(0, on ? '#fffbe0' : '#5a4a72'); l.addColorStop(1, on ? '#ffb93c' : '#2c2140'); g.fillStyle = l; g.beginPath(); g.arc(x, y, R0, 0, 7); g.fill();
    /* the answer begins: a wave of light runs over the lamps that are still to be lit */
    if (!on && L.wave < 1.3 && !calm.matches) { const a = 1 - Math.abs(L.wave * 1.3 - (i + 0.5) / L.need) * 4; if (a > 0) { g.globalAlpha = L.show * a; g.strokeStyle = FX.GOLD; g.lineWidth = Math.max(2, r / 4); g.beginPath(); g.arc(x, y, r * 1.1, 0, 7); g.stroke(); g.globalAlpha = L.show; } }
    g.fillStyle = on ? '#ffffff' : '#8c7ba8'; g.fillRect(Math.round(x - R0 * 0.45), Math.round(y - R0 * 0.55), px * 2, px);
  }
  g.globalAlpha = 1;
}
/* the bars of the answer: gold along both sides, so it is seen coming */
const answering = n => R.round.state.calls.some(c => c.bar === n.asked && c.state !== 'left');
function drawAnswer(now, S) {
  for (const c of S.calls) {
    if (c.state === 'left' || c.solo && c.need === 99 && c.solo.len === 1 && now < c.start || c.from > now + LOOK || c.to < now) continue; const y0 = Math.max(V.top, yAt(c.to, now)), y1 = Math.min(V.line, yAt(c.from, now)); if (y1 <= y0) continue;
    g.fillStyle = '#ffd76a14'; g.fillRect(V.x, y0, V.w, y1 - y0); g.fillStyle = '#ffd76acc'; const w = Math.max(3, Math.round(V.lane * 0.035)); g.fillRect(V.x, y0, w, y1 - y0); g.fillRect(V.x + V.w - w, y0, w, y1 - y0);
  }
}
/* What the guest plays: small notes in its own colour that fly up from the line when they are heard. Whatever comes down is there to be tapped, whatever goes up is not.
   The dog's paw is on the ones it brings */
const inked = (r, color, at) => { for (const [x, y, w, h] of at) r('#160c26', x - 1, y - 1, w + 2, h + 2); for (const [x, y, w, h] of at) r(color, x, y, w, h); };
const askedPic = color => pix('asked' + color, 14, 15, r => { inked(r, color, [[4, 1, 9, 3], [4, 4, 2, 7], [11, 4, 2, 6], [1, 10, 5, 4], [8, 9, 5, 4]]); r('#ffffffaa', 5, 2, 6, 1); r('#ffffffaa', 2, 11, 2, 1); r('#ffffffaa', 9, 10, 2, 1); });
const pawPic = () => pix('paw', 11, 10, r => inked(r, '#ffb454', [[1, 3, 2, 2], [3, 1, 2, 2], [6, 1, 2, 2], [8, 3, 2, 2], [3, 5, 5, 3], [4, 4, 3, 5]]));
function drawAsked(n, now) {
  if (n.at > now) return; const S = R.round.state, c = S.calls.find(c => c.bar === n.bar), who = c ? castAt(c.who < 0 ? S.level : c.who) : 9, nap = S.naps.find(x => x.bar === n.bar); if (nap && nap.state === 'woken' && !c) return;
  const p = askedPic(who < 4 ? CAST[who].color : c ? FX.GOLD : '#a7a0bd'), z = Math.max(1, Math.round(V.treatZoom * 0.8 * V.d)) / V.d, x = mid(n.lane), u = (now - n.at) / Math.min(LOOK * 0.5, 900000), y = V.line - (V.line - V.top) * 0.42 * (calm.matches ? 0.5 : 1 - (1 - u) ** 1.6), a = Math.min(1, u * 10, (1 - u) * 2.4); if (u >= 1) return; g.globalAlpha = a; g.drawImage(p, x - p.width * z / 2, y - p.height * z / 2, p.width * z, p.height * z);
  if (n.filled) { const q = pawPic(); g.globalAlpha = a; g.drawImage(q, x + p.width * z * 0.25, y - p.height * z * 0.75, q.width * z, q.height * z); } g.globalAlpha = 1;
}
/* a new player's first note stands on the line: its pad calls for the tap */
function drawWait() {
  const n = R.wait; if (n.any) { for (const lane of [0, 1, 2, 3]) { R.wait = { ...n, any: false, lane }; drawWait(); } R.wait = n; return; }
  const x = mid(n.lane), t = performance.now() / 1000, q = calm.matches ? 0.5 : Math.abs(Math.sin(t * 4)), col = COLOR[animalOf(n.lane)], h = V.pad - 16, size = Math.min(40, V.lane * 0.3);
  g.globalAlpha = 0.25 + 0.45 * q; g.fillStyle = col; g.beginPath(); g.roundRect(x - V.lane / 2 + 5, V.padTop, V.lane - 10, h, 18); g.fill(); g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 3 + 2 * q; g.stroke();
  const keys = byKeys(), text = keys ? 'DFJK'[n.lane] : 'แตะ!', y = V.padTop + 6 + size * 0.6 + q * 5; g.font = `700 ${size * (keys ? 1.3 : 1)}px Bai,sans-serif`; g.lineJoin = 'round'; g.lineWidth = size * 0.24; g.strokeStyle = '#190c28'; g.strokeText(text, x, y); g.fillStyle = INK; g.fillText(text, x, y);
}
/* what the rules say about guests and ducks. true: it was one of these */
function stageEvent(e, now) {
  if (e.type === 'level') {
    const k = e.level - 1, i = castAt(k), full = e.level === 4; R.on[i] = true; R.joined[i] = now; hopGuest(i, now, 1.2, true); bandCheers(now, 0.8); R.done = { call: e.call, at: now };
    if (chart.clip) Sound.opened(e.level); if (e.call.solo) soloKeep(e.call, now);
    R.most = e.level; R.fullAt = e.level === 4 ? Math.ceil(chart.beat(now)) : null;
    tell(full ? CAST[i].last : CAST[i].join, i, full ? 4 : 3); Sound.asBand(() => { bandJoin(i, full, chart, now, Sound.now() + 0.02); Sound.sample('crowd', ['clapfew', 'clapfew', 'clapmany', 'cheer1'][k], Sound.now() + 0.05, [0.14, 0.17, 0.17, 0.2][k]); });
    for (let l = 0; l < 4; l++) { show('party', l, now); if (l < 3) jump(l, now, 1.1, true); }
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
  g.globalAlpha = 0.9 * clamp01((n.at - now) / LOOK < 0.97 ? 1 : 0); g.drawImage(p, mid(n.lane) - p.width * z / 2, y - p.height * z * 0.2, p.width * z, p.height * z); g.globalAlpha = 1;
}

/* ---------- the owl: notes in its bars go out on the way down ---------- */
const darkFor = us => chart.dark.find(d => us >= d.start - 1000 && us < d.end - 1000);
function seenOf(n, now) { if (!darkFor(n.at)) return 1; const u = (n.at - now) / LOOK, low = diff ? 0.05 : 0.3; return low + (1 - low) * smooth((u - 0.36) / 0.2); }
function drawOwlDark(now) {
  for (const d of chart.dark) {
    const a = Math.min(smooth((now - d.start + LOOK * 0.5) / 400000), smooth((d.end - now) / 300000)); if (a <= 0) continue;
    const y0 = V.top + (V.line - V.top) * 0.34, l = g.createLinearGradient(0, y0, 0, V.line); l.addColorStop(0, '#02030a00'); l.addColorStop(0.35, '#02030add'); l.addColorStop(1, '#02030aee');
    g.globalAlpha = a; g.fillStyle = l; g.fillRect(V.x, y0, V.w, V.line - y0);
    /* two eyes where the dark begins, between the cat's lanes, that shut for a moment on every other beat */
    const s = Math.max(1, Math.round(V.lane / 60)), cx = V.x + V.w / 2, cy = Math.round(y0 + s * 9), q = ((chart.beat(now) % 2) + 2) % 2, shut = !calm.matches && q > 1.72 ? 0.15 : 1; g.globalAlpha = a * 0.34;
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
  const z = Math.max(1, Math.round(Math.min(V.lane * 0.4 / 18, 4) * V.d) / V.d), beat = chart.beat(now), rest = Math.max(0, x.need - x.count), cx = V.x + V.w / 2, base = Math.min(foot, V.line) - 6;
  g.save(); g.beginPath(); g.rect(left, V.top, w, V.line - V.top); g.clip();
  const step = calm.matches ? 0 : Math.abs(Math.sin(beat * Math.PI * 2)) * 3 * z; putGuest(g, posePic('duck', calm.matches ? {} : guestAct('duck', beat * 2, 'walk')), cx, base - step, z * 1.15);
  for (let i = 0; i < Math.min(rest, 9); i++) { const p = ducklingPic((Math.floor(beat * 4) + i) % 2 ? 1 : 0), col = i % 3, row = Math.floor(i / 3), bx = cx + (col - 1) * 20 * z + (row % 2 ? 6 * z : 0), by = base - (52 + row * 16) * z - (calm.matches ? 0 : Math.abs(Math.sin((beat + i * 0.2) * Math.PI)) * 3 * z); g.drawImage(p, bx - 9 * z, by - 17 * z, 18 * z, 17 * z); }
  g.restore();
}
/* for every tap one duckling hops over the line */
function drawRunners(now) {
  R.runners = R.runners.filter(d => now - d.at < 620000); const z = Math.max(1, Math.round(Math.min(V.lane * 0.45 / 18, 4) * V.d) / V.d);
  for (const d of R.runners) { const u = (now - d.at) / 620000, x = V.x + V.lane * (1.1 + 1.8 * u), y = V.padTop + 4 - Math.abs(Math.sin(u * Math.PI * 2)) * V.lane * 0.2, p = ducklingPic(Math.floor(u * 10) % 2); g.globalAlpha = Math.min(1, u * 8, (1 - u) * 5); g.drawImage(p, x - 9 * z, y - 17 * z, 18 * z, 17 * z); }
  g.globalAlpha = 1;
}
