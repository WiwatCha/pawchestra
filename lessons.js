/* How to play, shown and then tried: every way to play has a lesson of a few seconds. The picture is the game itself, played by two hands;
   after that it is the player's turn with the same notes, and the first one waits on the line until it is tapped.
   LES (in game.js): the lessons that are open, or null. Only the four lanes, a card with one sentence, and nothing that counts. */
'use strict';
/* notes: [beat, lane, { hold: beats, from: the lane a frog brings it from, skip: the hands miss this one }] · nap: a bar · call: does a guest ask in it, and with which tones
   roll: [beat, beats, ducklings] · dark: [beat, beat] · cues: [from, to, words, lane, how high over the line, 0 to 1] · road: show the way home · faces: show who is in the band */
const LESSONS = [
  { id: 'line', title: 'แตะตอนโน้ตถึงเส้น', say: hasKeys ? 'โน้ตลงช่องไหน กดปุ่มของช่องนั้น' : 'โน้ตลงช่องไหน แตะช่องนั้น', notes: [[0, 1], [2, 2], [4, 1], [5, 2]], cues: [[-3, -0.6, 'เส้นอยู่ตรงนี้', 1.5, 0]] },
  { id: 'dog', title: 'หมาคาบคะแนนมาให้', say: 'แตะตรงเส้นพอดี หมาจะวิ่งไปคาบ|คะแนนฟรีกลับมา', notes: [[0, 0], [2, 0], [4, 0]], cues: [[-2.5, -0.5, 'แตะตรงเส้นพอดี', 0.9, 0]] },
  { id: 'cat', title: 'แมวหลับ อย่าเพิ่งแตะ', say: 'เห็นผ้าห่มสีม่วง หยุดแตะสองช่องกลาง รอจนผ้าห่มหมด', notes: [[0, 1], [1, 2], [2, 1], [8, 2], [9, 1], [10, 2]], nap: 1, cues: [[4, 7.4, 'พักก่อน', 1.5, 0.5], [7.4, 8.3, 'แตะต่อ!', 1.5, 0.5]] },
  { id: 'pig', title: 'หมูกินช้า กดค้างไว้', say: 'แตะแอปเปิลแล้วอย่าเพิ่งปล่อย จนกว่าหมูจะกินหมด', notes: [[0, 3, { hold: 3 }], [5, 3, { hold: 2 }]], cues: [[0.3, 2.7, 'กดค้างไว้', 2, 0.12], [2.9, 3.9, 'ปล่อยได้', 2, 0.12], [5.3, 6.8, 'กดค้างไว้', 2, 0.12]] },
  { id: 'band', title: 'เพื่อนเล่นให้ฟัง แล้วเราตอบ', say: 'ช่วงแถบทอง แตะให้ไฟติดครบ เพื่อนจะเข้าวง และคะแนนคูณเพิ่ม', notes: [[4, 1], [5, 2], [6, 1], [8, 1], [9, 2]], nap: 0, call: [[0, 1, 60], [1, 2, 64], [2, 1, 67]], faces: true, cues: [[-0.4, 2.8, 'ฟังก่อน', 0, 0.34], [2.9, 4.2, 'ตาเราตอบ!', 1.5, 0.62]] },
  { id: 'solo', title: 'โยนโน้ตขึ้นไป แล้วรับคืน', say: 'ช่องว่างเมื่อไร แตะช่องไหนก็ได้ เพื่อนเล่นตาม แล้วโน้ตของเราจะตกลงมา', notes: [], toss: [[0, 1], [1, 2], [2, 0], [3, 3]], faces: true, cues: [[-1.6, -0.2, 'ช่องว่างแล้ว', 1.5, 0.5], [4.1, 7, 'เพื่อนเล่นตาม', 1.5, 0.75], [7.1, 8.4, 'รับ!', 1.5, 0.3]] },
  { id: 'duck', title: 'เป็ดข้ามถนน แตะรัวๆ', say: 'เห็นทางม้าลาย แตะสองช่องกลาง|ให้เร็วที่สุด จนลูกเป็ดข้ามครบ', notes: [[0, 1], [1, 2]], roll: [3, 4, 8], cues: [[2.2, 6.6, 'รัวเลย!', 1.5, 0.76]] },
  { id: 'frog', title: 'กบพาปลาย้ายช่อง', say: 'ปลาจะกระโดดไปลงช่องที่มีใบบัว แตะช่องนั้น', notes: [[0, 2, { from: 1 }], [2, 1, { from: 2 }], [4, 2, { from: 1 }], [6, 1, { from: 2 }]], cues: [[-2.4, -0.9, 'มองใบบัว', 2, 0.68]] },
  { id: 'owl', title: 'นกฮูกปิดไฟ', say: 'โน้ตหายไปกลางทาง ไม่ต้องตกใจ แตะตามจังหวะเดิม', notes: [[0, 1], [1, 2], [2, 1], [3, 2], [4, 1], [5, 2]], dark: [2, 6], cues: [[1.2, 5, 'นับในใจ แล้วแตะ', 1.5, 0.45]] },
  { id: 'home', title: 'พาทั้งวงกลับบ้าน', say: 'แตะถูก 8 ใน 10 ขึ้นไป ถึงบ้านและได้ดาว ถ้าพลาดจะถอยหลัง', notes: [[0, 1], [1, 2], [2, 0], [3, 1, { skip: true }], [5, 2], [6, 1], [7, 0], [8, 2]], road: true, cues: [] }
];
const LESSON_TONES = [67, 64, 65, 67, 72, 71, 67, 64];
function lessonChart(L) {
  const last = Math.max(...L.notes.map(([b, , o]) => b + (o && o.hold || 0)), ...(L.toss ? [11] : []), ...(L.roll ? [L.roll[0] + L.roll[1]] : [])), bars = Math.floor(last / 4) + 2, clock = clockOf(92, 4, bars), us = clock.us;
  const roots = [0, 5, 7, 0], chords = Array.from({ length: bars }, (_, i) => ({ root: roots[i % 4], kind: '', beat: i * 4, beats: 4 })), put = (beat, lane, more) => ({ bar: Math.floor(beat / 4), beat, at: us(beat), len: 0, lane, ...more });
  const notes = L.notes.map(([beat, lane, o = {}], i) => put(beat, lane, { tone: lane === 3 ? 36 + roots[Math.floor(beat / 4) % 4] : LESSON_TONES[i % 8], ...(o.hold ? { hold: true, len: us(beat + o.hold) - us(beat) } : {}), ...(o.from != null ? { hop: o.from } : {}), skip: !!o.skip }));
  const asked = L.call || [], solos = L.toss ? [{ bar: 0, len: 1, end: 3, step: 0.5, slots: 8, cap: 8, start: 0, stop: us(4), from: us(8), to: us(12) }] : [], x = { solos, clock, N: 4, bars, naps: L.nap == null ? [] : [L.nap], chords, tune: asked.map(([beat, , tone]) => ({ beat, bar: L.nap, tone, beats: 1 })) };
  return wrap(x, { notes: [...notes, ...asked.map(([beat, lane, tone]) => put(beat, lane, { tone, grey: true }))], soft: [], rolls: L.roll ? [{ at: us(L.roll[0]), len: us(L.roll[0] + L.roll[1]) - us(L.roll[0]), need: L.roll[2], tones: [72, 74, 76, 79, 84] }] : [] },
    { id: 'lesson', diff: 1, look: 2000000, groove: 'lullaby', order: [3, 0, 1, 2], dark: L.dark ? [{ start: us(L.dark[0]), end: us(L.dark[1]) }] : [], ...(L.call ? {} : { calls: [] }) });
}
/* what the two hands do: [{ at, to, lane }] */
function lessonActs(chart, L) {
  const taps = chart.notes.filter(n => !n.grey && !n.skip).map(n => ({ at: n.at, to: n.hold ? n.at + n.len : n.at + 90000, lane: n.lane, hold: !!n.hold }));
  for (const x of chart.rolls) for (let i = 0; i < x.need; i++) { const at = x.at + Math.round(x.len * 0.86 * i / x.need); taps.push({ at, to: at + 80000, lane: 1 + i % 2 }); }
  for (const [beat, lane] of L.toss || []) for (const b of [beat, beat + 8]) taps.push({ at: chart.us(b), to: chart.us(b) + 90000, lane });
  return taps.sort((a, b) => a.at - b.at);
}
/* did the player get it? A tap or two may go wrong */
function lessonWell(r, home, L) { return r.hit >= Math.ceil(r.notes * 0.7) && r.slept === r.naps && r.flocks === r.rolls && r.answered === r.calls && r.eaten >= Math.min(1, r.pigNotes) && (!L.road || home); }

/* ---------- opening, going on, leaving ---------- */
/* ids: which lessons · then: the song starts after them */
function openLessons(ids, then) {
  if (LES) return; stopPreview(); const back = { song, chart, diff };
  LES = { list: ids.map(id => LESSONS.find(l => l.id === id)), i: 0, then, back, turn: 0, fails: 0, state: 'watch', done: new Set(store.get('lessons', [])) };
  $('lessonTabs').replaceChildren(...LES.list.map((L, i) => { const b = el('button'), c = document.createElement('canvas'); c.width = 48; c.height = 44; lessonIcon(c.getContext('2d'), L.id); b.append(c); b.setAttribute('aria-label', L.title); b.addEventListener('click', () => { b.blur(); lessonGo(i); }); return b; }));
  $('lessonTabs').hidden = LES.list.length < 2; $('lessonOut').textContent = then ? 'เล่นเลย' : 'ออก'; page('lesson'); lessonGo(0);
}
function lessonIcon(p, id) {
  p.imageSmoothingEnabled = false; const mid = (pic, z = 1) => p.drawImage(pic, Math.round(24 - pic.width * z / 2), Math.round(24 - pic.height * z / 2), pic.width * z, pic.height * z);
  if (id === 'line') { p.fillStyle = COLOR[0]; p.fillRect(4, 32, 40, 4); const t = treat(1); p.drawImage(t, 24 - t.width, 32 - t.height * 2, t.width * 2, t.height * 2); }
  else if (id === 'dog') drawPet(p, 0, 0, 0, 2, 1, ''); else if (id === 'cat') drawPet(p, 6, 0, 0, -2, 1, ''); else if (id === 'pig') drawPet(p, 4, 0, 0, 1, 1, '');
  else if (id === 'duck') mid(ducklingPic(0), 2); else if (id === 'home') mid(housePic(1)); else if (id === 'solo') mid(soloPic(), 3); else mid(guestPic(id === 'band' ? 'bear' : id, 0));
}
function lessonGo(i) {
  if (!LES) return; if (i >= LES.list.length) return lessonOut(); const L = LES.list[LES.i = Math.max(0, i)]; LES.fails = 0;
  phrases($('lessonTitle'), L.title); phrases($('lessonSay'), L.say); $('lesson').dataset.id = L.id; lessonTabs();
  $('lessonNext').textContent = LES.i < LES.list.length - 1 ? 'ต่อไป' : LES.then ? 'เริ่มเล่น' : 'จบแล้ว'; $('lessonOut').hidden = LES.then && LES.i === LES.list.length - 1; /* the two would do the same */ lessonPlay('watch');
}
function lessonTabs() { [...$('lessonTabs').children].forEach((b, i) => { b.className = (i === LES.i ? 'on ' : '') + (LES.done.has(LES.list[i].id) ? 'done' : ''); b.setAttribute('aria-current', i === LES.i ? 'step' : 'false'); }); }
function lessonSays(state) { LES.state = state; $('lesson').dataset.state = state; $('lessonTurn').textContent = { watch: 'ดูก่อน', try: 'ตาเราแล้ว', ok: 'เก่งมาก!', again: 'เกือบแล้ว ลองอีกที', rest: 'แตะเพื่อดูต่อ' }[state]; }
async function lessonPlay(mode) {
  const mine = LES; mine.wasOk = false; const turn = ++mine.turn; clearTimeout(mine.timer); mine.mode = mode; mine.ended = false; if (R) R.over = true;
  const ready = await Sound.unlock(); if (LES !== mine || mine.turn !== turn) return; if (!ready) return lessonRest();
  const L = mine.list[mine.i]; fingers.clear(); keysDown.clear(); Sound.stop(0.05); Sound.newBus(); Sound.wet(0.14);
  useChart({ id: 'lesson-' + L.id, look: 'lantern' }, lessonChart(L), 1); lessonSays(mode); resize();
  const count = 2, t0 = Sound.now() + 0.45 + count * chart.beatUs / 1e6, played = chart.notes.filter(n => !n.grey); mine.L = L; mine.acts = lessonActs(chart, L); mine.taps = [...mine.acts]; mine.downs = []; mine.first = played[0];
  mine.last = Math.max(...chart.solos.map(o => o.to - chart.beatUs), ...played.map(n => n.at + n.len), ...chart.rolls.map(x => x.at + x.len), ...chart.calls.map(c => c.to - chart.beatUs)) + (L.road ? 1900000 : 750000);
  R = newRound(t0, 0); wayStart(); planBand(count, 0); planTaps();
}
/* the window lost the eye: the lesson begins again when the player is back */
function lessonRest() { if (!LES || LES.state === 'rest') return; LES.turn++; clearTimeout(LES.timer); if (R) R.over = true; LES.wasOk = LES.state === 'ok'; if (Sound.ctx) Sound.stop(0.05); lessonSays('rest'); }
function lessonWake() { if (!LES || LES.state !== 'rest') return false; if (LES.wasOk && LES.i < LES.list.length - 1) lessonGo(LES.i + 1); else lessonPlay(LES.mode); return true; }
function lessonClose() {
  if (!LES) return; const { back, list, then, timer } = LES; clearTimeout(timer); LES = null; if (R) R.over = true; R = null; Sound.ctx.resume(); Sound.stop(0.05);
  if (then) { taught = [...new Set([...taught, ...list.map(L => L.id === 'line' ? 'basics' : L.id).filter(k => !KINDS.includes(k))])]; store.set('taught', taught); }
  useChart(back.song, back.chart, back.diff); resize();
}
function lessonOut() { const then = LES && LES.then; lessonClose(); then ? startRound() : openMenu(); }

/* ---------- while it runs ---------- */
const watching = () => !!LES && LES.mode === 'watch';
const lessonWaits = n => LES.mode === 'try' && !!LES.first && n.id === LES.first.id;
/* called every frame, before the rules get to know the time */
function lessonStep(now) {
  if (!watching()) return;
  for (const a of LES.downs) if (now >= a.to) { a.up = true; R.held[a.lane] = false; if (a.hold) { R.round.release(a.lane, a.to); events(); } } LES.downs = LES.downs.filter(a => !a.up);
  while (LES.acts.length && LES.acts[0].at <= now) { const a = LES.acts.shift(); R.held[a.lane] = true; LES.downs.push(a); press(a.lane, 0, a.at); }
}
function lessonEnd(now) {
  if (LES.ended || now < LES.last) return; LES.ended = true; const mine = LES, turn = mine.turn, soon = (ms, f) => { mine.timer = setTimeout(() => { if (LES === mine && mine.turn === turn) f(); }, ms); };
  if (watching()) return soon(150, () => lessonPlay('try'));
  if (!lessonWell(R.round.result(), R.trip.home(), LES.L)) { lessonSays('again'); return soon(1100, () => lessonPlay(++mine.fails % 2 ? 'try' : 'watch')); }
  mine.done.add(LES.L.id); store.set('lessons', [...mine.done]); lessonTabs(); lessonSays('ok'); for (let k = 0; k < 3; k++) jump(k, now, 1.25, true); for (let i = 0; i < 4; i++) show('party', i, now);
  [0, 4, 7, 12].forEach((x, i) => Sound.note('bell', 72 + x, Sound.now() + i * 0.07, 0.5, 0.3)); if (mine.i < mine.list.length - 1) soon(1900, () => lessonGo(mine.i + 1));
}
/* a tap while the hands are playing: the player wants to try already */
function lessonEager() { if (songAt(performance.now()) > -900000) lessonPlay('try'); }
/* true: the key was for the lesson, not for a lane */
function lessonKey(e) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return KEYS[e.code] == null; if (e.code === 'Escape') { lessonOut(); return true; } if (lessonWake()) return true;
  if (e.code === 'ArrowLeft') { lessonGo(LES.i - 1); return true; } if (e.code === 'ArrowRight') { lessonGo(LES.i + 1); return true; }
  if (e.code === 'Space' || e.code === 'Enter') { if (e.target.closest && e.target.closest('button')) return true; e.preventDefault(); lessonGo(LES.i + 1); return true; }
  return KEYS[e.code] == null;
}

/* ---------- the picture ---------- */
/* the lanes stand under the card, or beside it when the screen is wider than high */
function lessonView(v) {
  const b = $('lesson').firstElementChild.getBoundingClientRect(), { W, H } = v, beside = W > H, L = LES.list[LES.i], x0 = beside ? b.right : 0, room = W - x0, w = Math.min(beside ? room - 28 : W, Math.max(380, Math.min(H * 0.86, 820))), road = L.road ? roadOf(H) : 24, floor = H - road;
  const face = L.faces ? Math.max(1, Math.floor((H >= 900 ? 2.5 : H >= 700 ? 1.5 : 1) * v.d) / v.d) : 0, top = (beside ? 0 : b.bottom + 6) + (face ? 45 * face + 6 : 0), pad = Math.round(Math.max(96, Math.min(H * 0.225, 220))), lane = w / 4, hit = hitBand(lane, pad, floor, v.d);
  Object.assign(v, { face, sh: floor, floor, w, x: x0 + (room - w) / 2, lane, top: Math.round(top), pad, ...hit, wide: false, lamps: beside ? H * 0.1 : 62, zoom: Math.max(1, Math.round(Math.min(pad * 0.62, lane * 0.85) / 44 * v.d)) / v.d });
}
const HAND = ['....##...........', '...#ii#..........', '...#io#..........', '...#io#..........', '...#io#..........', '...#io###........', '...#io#io###.....', '...#io#io#io##...', '.###io#io#io#o#..', '#ii#iooooooo#os#.', '#iooooooooooooos#', '.#ioooooooooooos#', '..#oooooooooooos#', '..#oooooooooooos#', '...#ooooooooooss#', '...#sooooooooss#.', '....#sssssssss#..', '....#yccccccce#..', '....#yccccccce#..', '....###########..'];
const handPic = () => pix('hand', 17, 20, r => HAND.forEach((row, y) => [...row].forEach((k, x) => k !== '.' && r({ '#': '#1b0f26', i: '#ffffff', o: '#fff1e2', s: '#e3bda6', y: '#ffca7d', c: '#ff9a42', e: '#d9702a' }[k], x, y))));
/* x, y: what the finger touches. The hand comes in from the side, so the animal stays in sight */
function drawHand(x, y, down, a, left) {
  const p = handPic(), z = Math.max(1, Math.round(V.lane * 0.52 / 17 * V.d)) / V.d, up = (1 - down) * V.pad * 0.15, k = 1 + (1 - down) * 0.1, w = left ? -1 : 1;
  g.globalAlpha = a; if (down > 0.8) g.drawImage(glow(INK), x - V.lane * 0.36, y - V.lane * 0.3, V.lane * 0.72, V.lane * 0.6);
  g.save(); g.translate(Math.round(x + w * up * 0.6), Math.round(y + up)); g.rotate(-0.5 * w); g.scale(w * k, k); g.drawImage(p, -5 * z, 0, p.width * z, p.height * z); g.restore(); g.globalAlpha = 1;
}
/* one hand for the two lanes on the left, one for the right */
function drawHands(now) {
  const y = V.padTop - 8 + V.pad * 0.3;
  if (R.wait) { const t = performance.now() / 520 % 1; if (R.wait.any) return drawHand(mid(1) + V.lane * -0.1, y + V.pad * 0.16, calm.matches ? 1 : t < 0.4 ? smooth(t / 0.16) : 1 - smooth((t - 0.4) / 0.3), 1, true); return drawHand(mid(R.wait.lane) + V.lane * (R.wait.lane < 2 ? -0.1 : 0.1), y + V.pad * 0.16, calm.matches ? 1 : t < 0.4 ? smooth(t / 0.16) : 1 - smooth((t - 0.4) / 0.3), 1, R.wait.lane < 2); }
  if (!watching()) return;
  for (const side of [0, 1]) {
    const list = LES.taps.filter(a => (a.lane > 1) === !!side), next = list.find(a => a.to > now), last = list.filter(a => a.to <= now).pop(); if (!next && !last) continue;
    const near = Math.max(next ? smooth((next.at - now < 0 ? 1 : 1 - (next.at - now - 1300000) / 400000)) : 0, last ? 1 - smooth((now - last.to - 350000) / 300000) : 0); if (near <= 0) continue;
    const from = last || next, to = next || last, u = last && next ? smooth((now - last.to - 60000) / Math.max(1, Math.min(320000, next.at - last.to - 120000))) : 1, x = mid(from.lane) + (mid(to.lane) - mid(from.lane)) * u + V.lane * (side ? 0.12 - 0.22 * smooth((mid(from.lane) + (mid(to.lane) - mid(from.lane)) * u - mid(2)) / V.lane) : -0.12);   // over the last lane it stays on the screen
    const press = next ? smooth(1 - (next.at - now) / 130000) : 0, lift = last ? 1 - smooth((now - last.to) / 130000) : 0; drawHand(x, y, Math.max(press, lift), near, !side);
  }
}
function bubble(text, x, y, size, point) {
  g.font = `700 ${size}px Bai,sans-serif`; const w = g.measureText(text).width + size * 1.1, h = size * 1.7; x = Math.max(V.x + w / 2 + 4, Math.min(V.x + V.w - w / 2 - 4, x));
  g.fillStyle = '#1b0f26'; g.beginPath(); g.roundRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, h * 0.42); g.fill(); g.fillStyle = '#fff4e6'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h * 0.36); g.fill();
  if (point) { g.beginPath(); g.moveTo(x - size * 0.5, y + h / 2 - 1); g.lineTo(x + size * 0.5, y + h / 2 - 1); g.lineTo(x, y + h / 2 + size * 0.55); g.fill(); } g.fillStyle = '#2a1206'; g.fillText(text, x, y + size * 0.06);
}
function drawLesson(now, S) {
  const { line } = V, beat = chart.beat(Math.max(0, now)) + Math.min(0, now) / BEAT, L = LES.L, size = Math.max(17, Math.min(V.lane * 0.24, 34)), tall = line - V.top;
  V.menu = false; drawPlace(song.look, 0.6, 0, now / 1e6, beat); if (L.road) drawWay(now);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lanes[0], 0, 0); g.setTransform(V.d, 0, 0, V.d, 0, 0);
  if (V.face) { g.save(); g.beginPath(); g.rect(V.x, V.top - 45 * V.face - 6, V.w, 45 * V.face + 8); g.clip(); drawFaces(now, S); g.restore(); }
  g.save(); g.beginPath(); g.rect(V.x, V.top, V.w, V.floor - V.top); g.clip();
  for (const nap of S.naps) if (nap.start < now + LOOK && nap.end > now && nap.state !== 'woken') drawBlanket(nap, now);
  drawAnswer(now, S); drawSolo(now, S); drawOwlDark(now); for (const x of S.rolls) if (x.at < now + LOOK && x.at + x.len > now) drawCrossing(x, now);
  drawLine(now, S); g.save(); g.beginPath(); g.rect(V.x, V.top, V.w, V.padTop - V.top + 14); g.clip(); for (const n of S.notes) if (n.at < now + LOOK * 1.1 && n.at + n.len > now - (n.grey ? 1400000 : 400000)) drawNote(n, now); drawTossed(now, S); g.restore();
  drawPads(now, S); drawFx(now); drawAnimals(now, S); drawRunners(now, S); if (R.wait) drawWait(); drawWords(now); g.restore();
  drawHands(now); drawLamps(now, S);
  const lead = watching() && L.cues.some(c => c[0] < -1);   // words that belong to the first note stand in for ดูก่อน
  for (const [a, b, text, lane, high] of L.cues) if (beat >= a && beat < b && (a > -1 || lead) && LES.state !== 'ok' && !R.wait) bubble(text, mid(lane), high ? line - tall * high : line - V.band - size * 1.6, size, !high);
  if (now < -350000 && !lead) { g.globalAlpha = clamp01((-now - 350000) / 250000); bubble(watching() ? 'ดูก่อน' : 'ตาเรา!', V.x + V.w / 2, V.top + tall * 0.3, size * 1.5); g.globalAlpha = 1; }
}
