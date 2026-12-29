const test = require('node:test'), assert = require('node:assert');
const { SONGS, WORLDS, DIFFS, buildChart, levelOf } = require('../songs.js'), { createRound } = require('../rules.js'), { playAll } = require('./player.js');
const all = SONGS.flatMap(s => DIFFS.map((_, d) => [s, buildChart(s.id, d), d])), each = f => { for (const [s, c, d] of all) f(s, c, `${s.id} ${DIFFS[d].id}`, d); };
test('six places with three songs each, and every place can be reached with the stars of the places before it', () => {
  WORLDS.forEach((w, i) => { assert.equal(SONGS.filter(s => s.world === i).length, 3, w.id); assert.ok(w.need <= SONGS.filter(s => s.world < i).length * 3 * 0.7, `${w.id} needs ${w.need}`); });   // on one difficulty alone, without three stars everywhere
});
test('every note is a whole microsecond inside the song', () => each((s, c, id) => { for (const n of [...c.notes, ...c.soft]) assert.ok(Number.isInteger(n.at) && n.at >= 0 && n.at < c.endUs, id); }));
test('no note of the melody is lost: it is tapped, grey, or played by the game or by a guest', () => each((s, c, id) => {
  if (!s.notes) return; const want = (s.form || s.notes.split('|').map((_, i) => i)).reduce((n, b) => n + s.notes.split('|')[b].split(' ').filter(w => w[0] !== '-').length, 0);
  assert.equal(c.notes.filter(n => !n.extra && (n.tune || (n.tone && n.lane < 3))).length + c.soft.length, want, id); assert.equal(c.tune.length, want, id);
}));
test('two fingers are always enough, one lane is never too quick', () => each((s, c, id) => {
  const played = c.notes.filter(n => !n.grey);
  for (const n of played) { const busy = played.filter(m => m !== n && m.at <= n.at && m.at + m.len >= n.at).length; assert.ok(busy <= 1, `${id} bar ${n.bar}`); }
  for (let lane = 0; lane < 4; lane++) { const l = played.filter(n => n.lane === lane); l.forEach((n, i) => { if (i) assert.ok(n.at - l[i - 1].at - l[i - 1].len * 0.8 >= 250000, `${id} lane ${lane} bar ${n.bar}: ${n.at - l[i - 1].at}`); }); }
}));
test('nothing to tap for the cat while it sleeps, and the dog can fill every grey note', () => each((s, c, id) => {
  for (const b of c.naps) { assert.ok(!c.notes.some(n => n.bar === b && !n.grey && (n.lane === 1 || n.lane === 2)), id); const grey = c.notes.filter(n => n.bar === b && n.grey); assert.ok(grey.length > 0, id);
    for (const n of grey) assert.ok(c.notes.some(d => d.lane === 0 && Math.abs(d.next - n.at) < 2), `${id} bar ${b}`); }
}));
test('a clean round of every song: all notes, all dreams, all apples, all ducks; all three animals have work', () => each((s, c, id, d) => {
  const x = playAll(createRound, c); assert.equal(x.hit, x.notes, id); assert.equal(x.dreams, x.naps, id); assert.equal(x.eaten, x.pigNotes, id); assert.equal(x.flocks, x.rolls, id); assert.equal(x.level, 4, id);
  assert.ok(x.dogNotes >= 7 && x.pigNotes >= 3 && c.notes.filter(n => !n.grey && (n.lane === 1 || n.lane === 2)).length >= 4, `${id} dog ${x.dogNotes} pig ${x.pigNotes}`); assert.ok(c.endUs > 26e6 && c.endUs < 60e6, id);
}));
test('call and answer: at least four in a song, each asks with the melody, each answer is long enough and nothing else happens in it', () => each((s, c, id) => {
  const live = createRound(c).state.calls; assert.ok(live.length >= 4, id); assert.equal(live.length, c.naps.length + c.solos.length, id);
  for (const k of live) { if (k.solo) continue; assert.ok(c.asked.filter(n => n.bar === k.bar).length >= 1, `${id} bar ${k.bar} asks nothing`); assert.ok(k.to - k.from >= 2200000 && k.to - k.from <= 7000000, `${id} answer ${k.to - k.from}`); assert.ok(k.need < k.notes.length && k.notes.length >= 3, id);
    assert.ok(k.end < c.bars, `${id} answer in the last bar`); assert.ok(!c.naps.some(b => b > k.bar && b < k.end) && !c.rolls.some(r => r.at >= k.from && r.at < k.to), id); }
  assert.ok(live[3].to < c.endUs * 0.97 && live[0].from < c.endUs * 0.3, id);
}));
test('a harder difficulty is never easier, and never has fewer notes', () => { for (const s of SONGS) { const c = [0, 1, 2].map(d => buildChart(s.id, d)), l = c.map(levelOf), n = c.map(c => c.notes.filter(n => !n.grey).length); assert.ok(l[0] <= l[1] && l[1] <= l[2] && n[0] <= n[1] && n[1] <= n[2], `${s.id} ${l} ${n}`); console.log(s.id.padEnd(12), (c[1].endUs / 1e6).toFixed(0) + 's', 'levels', l.join('/'), 'notes', n.join('/')); } });
test('guests only where they are announced, one trick at a time', () => each((s, c, id) => {
  const g = WORLDS[s.world].guests; if (!g.includes('frog')) assert.ok(!c.notes.some(n => n.hop != null), id); if (!g.includes('owl')) assert.equal(c.dark.length, 0, id); if (!g.includes('duck')) assert.equal(c.rolls.length, 0, id);
  for (const n of c.notes) if (n.hop != null) assert.ok(n.hop === 3 - n.lane && !n.grey, id);
  for (const d of c.dark) assert.ok(c.calls.some(k => k.from === d.start && k.to === d.end) && !c.rolls.some(r => r.at >= d.start && r.at < d.end), id);   // the owl darkens an answer, nothing else
  for (const r of c.rolls) { assert.ok(!c.notes.some(n => (n.lane === 1 || n.lane === 2) && n.at >= r.at && n.at < r.at + r.len), `${id} notes under the ducks`); assert.ok(r.need / (r.len / 1e6) < 6, `${id} ${r.need} ducks in ${r.len}`); }
}));
test('a song that is played faster is shorter, with the same notes', () => { const a = buildChart('jingle', 1, { solos: false }), b = buildChart('jingle', 1, { rate: 1.15, solos: false }); assert.equal(a.notes.length, b.notes.length); assert.ok(Math.abs(a.endUs / b.endUs - 1.15) < 0.001); });
test('the clock of a song that speeds up: beats and microseconds agree both ways', () => { const c = buildChart('mountain'); for (let b = 0; b < c.bars * c.beats; b += 0.37) assert.ok(Math.abs(c.beat(c.us(b)) - b) < 1e-4, String(b)); assert.ok(c.beatLen(c.endUs - 1e5) < c.beatLen(0)); });

test('throw and catch: every song has it, never first, with room for it, nothing else in its bars, and only notes of the chord', () => each((s, c, id) => {
  assert.ok(c.solos.length >= 1 && c.solos.length <= 2, `${id} ${c.solos.length}`); assert.ok(c.naps[0] < c.solos[0].bar, id); if (s.id !== 'birthday') assert.equal(c.solos.length, 2, id);
  for (const o of c.solos) {
    assert.ok(o.stop - o.start >= 1900000, `${id} ${o.stop - o.start}`); assert.ok(o.end < c.bars, id); assert.equal(o.from, c.barAt[o.bar + 2]);
    assert.ok(!c.notes.some(n => n.at + n.len > o.start && n.at < o.to), `${id} a note in the solo`); assert.ok(!c.naps.some(b => b >= o.bar && b < o.end) && !c.rolls.some(r => r.at >= o.start && r.at < o.to), id);
    for (let k = 0; k < o.slots; k++) { const us = c.us(o.bar * c.beats + k * o.step), h = c.chords.filter(h => h.at <= us).pop(), up = h.kind === '5' ? [0, 7] : [0, h.kind === 'm' ? 3 : 4, 7], t = [0, 1, 2, 3].map(l => c.voice(l, us)); assert.ok(t.every((x, i) => up.includes((x - h.root + 120) % 12) && (!i || x > t[i - 1])), `${id} ${t}`); }
  }
}));
