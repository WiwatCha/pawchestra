/* Throw and catch, seen and heard. The rules are in rules.js (toss), where it happens is decided in songs.js (solosOf).
   The lanes are empty, every tap throws a note up to the guest, the guest plays it after us, and two bars later it comes down again to be caught.
   Whoever is caught well keeps the player's phrase: it comes back softly in every fourth bar until the end of the song. */
'use strict';
const SOLO_MS = 620;                     // how long a thrown note is seen on its way up
const soloNow = () => R && R.round.state.calls.find(c => c.solo && c.state === 'calling');
/* one note of the player's phrase in the voice of a guest. 4: everybody a little */
function soloVoice(who, midi, t, dur, amp = 1) {
  const S = Sound; if (who === 0 || who > 3) S.note('mar', midi, t, Math.max(0.4, dur), 0.4 * amp); if (who === 1 || who > 3) S.note('flute', midi, t, Math.max(0.2, dur), (who > 3 ? 0.16 : 0.32) * amp);
  if (who === 2) { S.note('pizz', midi, t, 0.4, 0.36 * amp); S.note('str', midi, t, Math.max(0.25, dur), 0.3 * amp); } if (who === 3) { S.note('brass', midi - 12, t, Math.max(0.2, dur), 0.26 * amp); S.note('tuba', midi - 24, t, Math.max(0.2, dur), 0.26 * amp); }
}
/* the guest plays one note at this moment: heard, and seen as a small note that leaves its instrument */
function soloLater(us, who, lane, amp) {
  const x = { us, level: 0, f: t => soloVoice(who, chart.voice(lane, us), t, BEAT / 2e6, amp) }, i = R.todo.findIndex(y => y.us > us); i < 0 ? R.todo.push(x) : R.todo.splice(i, 0, x);
  R.pops.push({ at: us, who, lane });
}
/* what the rules say about it. true: it was one of these */
function soloEvent(e, now) {
  if (e.type === 'solo') { const who = castAt(e.call.who); tell('ตาเรา! แตะช่องไหนก็ได้|โยนโน้ตขึ้นไป', '', 8); Sound.hit('cym', Sound.now(), 0.16); if (who < 4) hopGuest(who, now, 0.8); else bandCheers(now, 0.6); R.tossAt = now; return true; }
  if (e.type === 'throw') {
    const { call, note } = e, who = castAt(call.who); R.tossAt = now; note.thrown = now; const i = R.mine.findIndex(n => n.at > note.at); i < 0 ? R.mine.push(note) : R.mine.splice(i, 0, note);
    if (e.by === 'guest') soloVoice(who, chart.voice(note.lane, now), Sound.now(), 0.3); else { learn('solo'); jump(animalOf(note.lane), now, 0.9); }
    if (who < 4) hopGuest(who, now, 0.4); show('good', note.lane, now);
    if (call.solo.len === 1) soloLater(Math.max(now + 60000, chart.us(note.beat - chart.beats)), who, note.lane, 1); return true;
  }
  if (e.type === 'copied') { const who = castAt(e.call.who); tell(e.call.solo.len > 1 ? 'มันตกลงมาแล้ว รับให้ได้!' : `${whoAsks(e.call.who)}เล่นตามเราแล้ว|เตรียมรับโน้ต!`, who, 6); return true; }
  return false;
}
/* the guest liked it: the phrase belongs to the song from now on, wherever nothing else is going on */
function soloKeep(call, now) {
  R.riffs.push({ who: castAt(call.who), slots: call.solo.slots, notes: call.notes.map(n => ({ lane: n.lane, slot: n.slot, by: n.by })), step: call.solo.step, bar: call.bar, kept: true });
  const who = castAt(call.who); if (who > 3) return; const busy = b => chart.naps.includes(b) || chart.solos.some(o => b >= o.bar && b < o.end) || chart.rolls.some(r => r.bar === b);
  for (let b = call.bar + 4; b + call.solo.len <= chart.bars; b += 4) { if (chart.barAt[b] < now + 500000) continue; if (Array.from({ length: call.solo.len }, (_, i) => busy(b + i)).some(Boolean)) continue; for (const n of call.notes) soloLater(chart.us(b * chart.beats + n.slot * call.solo.step), who, n.lane, 0.5); }
}

/* ---------- the picture ---------- */
const soloPic = () => pix('solostar', 11, 11, r => { inked(r, '#ffe27a', [[5, 1, 1, 9], [1, 5, 9, 1], [4, 3, 3, 5], [3, 4, 5, 3]]); r('#ffffff', 5, 4, 1, 3); r('#ffffff', 4, 5, 3, 1); });
/* the empty bars come down like everything else: a bright stage across all four lanes, with a mark for every moment a note can start */
function drawSolo(now, S) {
  for (const c of S.calls) {
    if (!c.solo || c.start > now + LOOK || c.stop < now) continue; const y0 = Math.max(V.top, yAt(c.stop, now)), y1 = Math.min(V.line, yAt(c.start, now)), live = now >= c.start - 100000; if (y1 <= y0) continue;
    for (let i = 0; i < 4; i++) { const l = g.createLinearGradient(0, y0, 0, y1), col = COLOR[animalOf(i)]; l.addColorStop(0, col + '30'); l.addColorStop(1, col + (live ? '70' : '4a')); g.fillStyle = l; g.fillRect(V.x + i * V.lane + 2, y0, V.lane - 4, y1 - y0); }
    for (let k = 0; k < c.solo.slots; k++) { const us = chart.us(c.bar * chart.beats + k * c.solo.step), y = yAt(us, now); if (y < V.top || y > V.line) continue; const whole = k * c.solo.step % 1 === 0; g.fillStyle = whole ? '#ffffff66' : '#ffffff2b'; for (let i = 0; i < 4; i++) { const w = V.lane * (whole ? 0.3 : 0.14); g.fillRect(mid(i) - w / 2, y - 1, w, whole ? 3 : 2); } }
    const size = Math.min(V.lane * 0.34, 44), ty = Math.max(y0 + size, Math.min(y1 - size, (y0 + y1) / 2)); if (y1 - y0 > size * 2.2) { g.globalAlpha = live ? 0.55 : 1; g.font = `700 ${size}px Bai,sans-serif`; g.lineJoin = 'round'; g.lineWidth = size * 0.24; g.strokeStyle = '#190c28'; const t = 'เล่นตามใจ!'; g.strokeText(t, V.x + V.w / 2, ty); g.fillStyle = FX.GOLD; g.fillText(t, V.x + V.w / 2, ty); g.globalAlpha = 1; }
    g.fillStyle = '#ffe9a0'; for (const y of [yAt(c.stop, now), yAt(c.start, now)]) if (y > V.top && y < V.line) g.fillRect(V.x, y - 2, V.w, 4);
  }
}
/* up it goes, a little smaller and faster than it will come down */
function drawTossed(now, S) {
  if (calm.matches) return;
  for (const n of S.notes) {
    if (!n.solo || n.thrown == null) continue; const u = (now - n.thrown) / 1000 / SOLO_MS; if (u < 0 || u >= 1) continue; const e = 1 - (1 - u) ** 2, pic = treat(animalOf(n.lane)), z = V.treatZoom * (1 - 0.35 * e), x = mid(n.lane), y = V.line + (V.top - V.line) * e, w = pic.width * z, h = pic.height * z;
    const l = g.createLinearGradient(0, y, 0, y + V.lane * 0.9); l.addColorStop(0, FX.GOLD + '99'); l.addColorStop(1, FX.GOLD + '00'); g.globalAlpha = 1 - u * 0.6; g.fillStyle = l; g.fillRect(x - w * 0.18, y, w * 0.36, Math.min(V.lane * 0.9, V.line - y)); g.globalAlpha = 1 - u ** 3; g.drawImage(pic, x - w / 2, y - h / 2, w, h); g.globalAlpha = 1;
  }
}
/* a note the player wrote comes down with two small stars, so everybody knows their own again */
function drawOwn(n, now, x, y, w) { const p = soloPic(), z = Math.max(1, Math.round(V.treatZoom * 0.62 * V.d)) / V.d, q = calm.matches ? 0 : Math.sin(now / 150000 + n.slot); for (const [side, a, b] of [[-1, 0.5, -0.34 - 0.07 * q], [1, 0.46, 0.3 + 0.07 * q]]) g.drawImage(p, x + side * w * a - p.width * z / 2, y + b * w * 0.7 - p.height * z / 2, p.width * z, p.height * z); }
/* where a guest is on the screen: above the lanes on a narrow one, on its riser on a wide one */
function guestSpot(i) { if (!V.wide) return [mid(i), V.top - 34 * V.face, V.face]; const z = stageZoom(), [side, u] = SEATS[i]; return [side < 0 ? V.x * u : V.W - V.x + V.x * u, V.sh * 0.955 - (i > 1 ? 18 : 9) * z - 36 * z, z]; }
function drawPops(now) {
  R.pops = R.pops.filter(p => now - p.at < 750000); if (calm.matches) return;
  for (const p of R.pops) { const u = (now - p.at) / 750000; if (u < 0) continue; for (const i of p.who > 3 ? [0, 1, 2, 3] : [p.who]) { const [x, y, z] = guestSpot(i), pic = askedPic(CAST[i].color), q = Math.max(1, Math.round(z * 0.8 * V.d)) / V.d; g.globalAlpha = Math.min(1, u * 8, (1 - u) * 2); g.drawImage(pic, x + ((p.lane - 1.5) * 9 + 5 * Math.sin(u * 5 + p.lane)) * z - pic.width * q / 2, Math.max(2, y - u * 20 * z) - pic.height * q / 2, pic.width * q, pic.height * q); } }
  g.globalAlpha = 1;
}

/* ---------- after the song: the player's own phrases, to look at, to hear again and to send along ---------- */
function riffPic(r, z = 4) {
  const w = r.slots * 6 + 28, c = document.createElement('canvas'), p = c.getContext('2d'); c.width = w * z; c.height = 26 * z; p.imageSmoothingEnabled = false; p.scale(z, z); if (r.who < 4) p.drawImage(guestPic(CAST[r.who].id, 1), 0, 1, 26, 24); else p.drawImage(soloPic(), 7, 7);
  for (let k = 0; k < r.slots; k++) for (let l = 0; l < 4; l++) { const n = r.notes.find(n => n.slot === k && n.lane === l); p.fillStyle = n ? COLOR[animalOf(l)] : k * r.step % 1 ? '#ffffff14' : '#ffffff26'; p.fillRect(27 + k * 6, 1 + l * 6, 5, 5); if (n) { p.fillStyle = '#ffffffb0'; p.fillRect(28 + k * 6, 2 + l * 6, 2, 1); } } return c;
}
function showRiffs() {
  const list = R.riffs.filter(r => r.notes.some(n => n.by === 'player')); $('riffs').hidden = !list.length; if (!list.length) return;
  $('riffs').replaceChildren(el('b', '', '▶ ท่อนที่เราแต่ง'), ...list.map(r => riffPic(r)));
}
let riffTimer = 0;
async function playRiffs() {
  const round = R; if (!round || !round.over || !round.riffs.length || !await Sound.unlock()) return; Sound.newBus(); const beat = Math.min(0.62, Math.max(0.42, chart.beatUs / 1e6)); let t = Sound.now() + 0.08;
  for (const r of round.riffs.filter(r => r.notes.some(n => n.by === 'player'))) { const at = chart.barAt[r.bar], h = chart.chords.filter(c => c.at <= at + 1).pop(), len = r.slots * r.step, third = h.kind === 'm' ? 3 : h.kind === '5' ? 7 : 4; for (let k = 0; k < len; k++) Sound.hit(k ? 'hat' : 'kick', t + k * beat, k ? 0.12 : 0.4); [0, third, 7].forEach(iv => Sound.note('chord', 48 + (h.root + iv) % 12, t, len * beat, 0.16)); for (const n of r.notes) { const s = t + n.slot * r.step * beat, m = chart.voice(n.lane, at); Sound.note('key', m, s, 0.7, 0.7); soloVoice(r.who, m, s, 0.3, 0.5); } t += len * beat; }
  clearTimeout(riffTimer); $('riffs').classList.add('on'); riffTimer = setTimeout(() => $('riffs').classList.remove('on'), (t - Sound.now()) * 1000);
}
