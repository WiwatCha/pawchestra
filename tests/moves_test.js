const test = require('node:test'), assert = require('node:assert');
const { MOVES, poseOf, dance, guestAct, noteAt } = require('../moves.js'), { SONGS, buildChart } = require('../songs.js'), { CAST, strokesOf } = require('../band.js');
const each = f => { for (let k = 0; k < 3; k++) for (let b = -4; b < 12; b += 0.01) f(k, b); };
test('the head stays under the line and the feet stay out of the ground', () => {
  for (const room of [55, 65, 90]) each((k, b) => { for (const big of [0.62, 1, 1.25]) { const p = poseOf(k, b, { t: ((b % 2) + 2) % 2, big, from: 5 }, room);
    assert.ok(p.y >= 0); assert.ok(p.y + MOVES.pets[k].tall * (1 - p.squash) <= room + 1e-9); } });
});
test('all three are lowest and flattest exactly on the beat', () => {
  for (let k = 0; k < 3; k++) for (let b = 0; b < 8; b += 2) { const p = poseOf(k, b, null, 90); assert.equal(p.y, 0); assert.ok(p.squash > poseOf(k, b + 0.02, null, 90).squash && p.squash > poseOf(k, b - 0.02, null, 90).squash); }
});
test('nothing jerks: height and shape change smoothly, also through a jump and a landing', () => {
  for (let k = 0; k < 3; k++) { let last = null; for (let t = 0; t < 4; t += 0.005) { const p = poseOf(k, t + 0.3, { t, big: 1.25, from: 3 }, 200);
    if (last) { assert.ok(Math.abs(p.y - last.y) < 2, `y ${k} ${t}`); assert.ok(Math.abs(p.squash - last.squash) < 0.04, `squash ${k} ${t}`); assert.ok(Math.abs(p.tilt - last.tilt) < 0.08, `tilt ${k} ${t}`); } last = p; } }
});
test('a tap right on jumps higher than an early or late one, and a jump starts where the last one was', () => {
  for (let k = 0; k < 3; k++) { const h = big => poseOf(k, 0, { t: 0.25, big, from: 0 }, 200).y; assert.ok(h(1) > h(MOVES.LEAN) && h(MOVES.LEAN) > MOVES.pets[k].tall * MOVES.pets[k].hop);
    assert.equal(poseOf(k, 0, { t: 0, big: 1, from: 7 }, 200).y, 7); }
});
test('a cheer turns once around and ends facing forward', () => {
  const s = u => poseOf(0, 0, { t: MOVES.JUMP * u, big: 1, spin: true }, 200).spin;
  assert.ok(s(0) > 0.99 && s(0.5) < -0.99 && s(0.999) > 0.99); assert.equal(poseOf(0, 0, { t: 2, big: 1, spin: true }, 200).spin, 1);
});
/* the four guests */
const four = f => CAST.forEach(({ id }) => f(id, MOVES.guests[id]));
test('the guests dance too: lowest exactly on the beat, never into the ground, never above their room, and nothing jerks but the take-off', () => four((id, P) => {
  for (const room of [50, 62]) { let last = null; for (let t = 0; t < 8; t += 0.005) { const p = dance(P, t, t >= 3 ? { t: t - 3, big: 1.2, from: dance(P, 3, null, room).y } : null, room); assert.ok(p.y >= 0 && p.y + P.tall * (1 - p.squash) <= room + 1e-9, id);
    if (last) assert.ok(Math.abs(p.y - last.y) < 1.2 && (Math.abs(t - 3) < 0.006 || Math.abs(p.squash - last.squash) < 0.03 && Math.abs(p.tilt - last.tilt) < 0.08), `${id} ${t}`); last = p; } }
  for (let b = 0; b < 8; b += 2) assert.equal(dance(P, b, null, 62).y, 0);
}));
test('every guest has many poses and changes them at least three times a beat while it plays, and never stands still while it waits', () => four(id => {
  for (const [act, least] of [['play', 3], ['watch', 1], ['walk', 2], ['cheer', 2]]) { const all = new Set(); let last = '', changes = 0;
    for (let i = 0; i < 64 * 16; i++) { const beat = i / 64, p = JSON.stringify(guestAct(id, beat, act, { k: Math.floor(beat), since: beat % 1, until: 1 - beat % 1, high: Math.floor(beat) % 3 })); all.add(p); if (p !== last) changes++; last = p; }
    assert.ok(changes / 16 >= least, `${id} ${act}: ${changes / 16} a beat`); assert.ok(all.size >= (act === 'play' ? 12 : 4) && all.size < 90, `${id} ${act}: ${all.size} poses`); }
}));
test('a pose is whole numbers only: each picture is drawn once', () => four(id => { for (const act of ['play', 'watch', 'cheer', 'walk', 'fear']) for (let b = -3; b < 9; b += 0.07) for (const n of [undefined, { k: -1, since: 99, until: 0.3, high: 1 }, { k: 5, since: 0.1, until: 0.2, high: 2 }]) for (const v of Object.values(guestAct(id, b, act, n))) assert.ok(Number.isInteger(v), `${id} ${act} ${v}`); }));
test('the frog strikes exactly on the note, one hand after the other, and has the next hand up before it comes', () => {
  const at = (k, since, until) => guestAct('frog', k + since, 'play', { k, since, until, high: 1 });
  for (let k = 0; k < 4; k++) { const p = at(k, 0, 1), mine = k % 2 ? 'r' : 'l', other = k % 2 ? 'l' : 'r'; assert.equal(p[mine], 0); assert.notEqual(p[other], 0); assert.equal(at(k, 0.8, 0.2)[other], 2); }
  assert.equal(at(0, 0, 0.25).l, 0); assert.notEqual(at(0, 0.2, 0.05).l, 0);   // also in a fast roll the stick leaves the drum again
});
test('what the guests are seen to play is in the song: in order, inside it, and the duck plays the melody', () => { for (const s of SONGS) { const c = buildChart(s.id, 1), all = strokesOf(c); assert.equal(all.length, 4);
  all.forEach((list, i) => { assert.ok(list.length > 10, `${s.id} ${CAST[i].id}`); list.forEach((n, k) => assert.ok(n.at >= 0 && n.at <= c.endUs && (!k || n.at > list[k - 1].at), `${s.id} ${CAST[i].id} ${k}`)); });
  assert.deepEqual(all[1].map(n => n.at), c.tune.map(n => n.at)); assert.ok(all[1].some(n => n.high === 0) && all[1].some(n => n.high === 2)); } });
test('noteAt finds the note that sounds and how far the next one is', () => { const l = [{ at: 100 }, { at: 200, high: 2 }]; assert.deepEqual(noteAt(l, 50, 100), { k: -1, since: 99, until: 0.5, high: 1 }); assert.deepEqual(noteAt(l, 100, 100), { k: 0, since: 0, until: 1, high: 1 }); assert.deepEqual(noteAt(l, 250, 100), { k: 1, since: 0.5, until: 99, high: 2 }); assert.equal(noteAt([], 5, 100).since, 99); });
