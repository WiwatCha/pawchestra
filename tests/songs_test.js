const test = require('node:test'), assert = require('node:assert');
const { SONGS, buildChart } = require('../songs.js'), { createRound, RULES } = require('../rules.js');
const each = f => { for (const s of SONGS) f(s, buildChart(s.id)); };
test('every bar adds up, and every note is a whole microsecond inside the song', () => each((s, c) => { for (const n of [...c.notes, ...c.soft]) assert.ok(Number.isInteger(n.at) && n.at >= 0 && n.at < c.endUs, s.id); }));
test('no note of the melody is lost: it is tapped, grey, or played by the game', () => each((s, c) => {
  if (!s.notes) return; const want = (s.form || s.notes.split('|').map((_, i) => i)).reduce((n, b) => n + s.notes.split('|')[b].split(' ').filter(w => w[0] !== '-').length, 0);
  assert.equal(c.notes.filter(n => n.tune || (n.tone && n.lane < 3)).length + c.soft.length, want, s.id);
}));
test('two fingers are always enough, one lane is never too quick', () => each((s, c) => {
  const played = c.notes.filter(n => !n.grey);
  for (const n of played) { const busy = played.filter(m => m !== n && m.at <= n.at && m.at + m.len >= n.at).length; assert.ok(busy <= 1, `${s.id} bar ${n.bar}`); }
  for (let lane = 0; lane < 4; lane++) { const l = played.filter(n => n.lane === lane); l.forEach((n, i) => { if (i) assert.ok(n.at - l[i - 1].at - l[i - 1].len >= 250000, `${s.id} lane ${lane} bar ${n.bar}: ${n.at - l[i - 1].at}`); }); }
}));
test('nothing to tap for the cat while it sleeps, and the dog can fill every grey note', () => each((s, c) => {
  for (const b of c.naps) { assert.ok(!c.notes.some(n => n.bar === b && !n.grey && (n.lane === 1 || n.lane === 2)), s.id); const grey = c.notes.filter(n => n.bar === b && n.grey); assert.ok(grey.length > 0, s.id);
    for (const n of grey) assert.ok(c.notes.some(d => d.lane === 0 && Math.abs(d.at + c.beatUs - n.at) < 2), `${s.id} bar ${b}`); }
}));
test('a clean round of every song: all notes, all dreams, all apples; all three animals have work', () => each((s, c) => {
  const r = createRound(c), ev = []; for (const n of c.notes) if (!n.grey) { ev.push([n.at, 'press', n.lane]); if (n.hold) ev.push([n.at + n.len, 'release', n.lane]); }
  ev.sort((a, b) => a[0] - b[0]); for (const [t, k, l] of ev) { r.advance(t); r[k](l, t); } r.advance(c.endUs + 1e6);
  const x = r.result(); assert.equal(x.hit, x.notes, s.id); assert.equal(x.dreams, x.naps, s.id); assert.equal(x.eaten, x.pigNotes, s.id);
  assert.ok(x.dogNotes >= 8 && x.pigNotes >= 2 && c.notes.filter(n => !n.grey && (n.lane === 1 || n.lane === 2)).length >= 12, s.id);
  assert.ok(c.endUs > 26e6 && c.endUs < 60e6, s.id); console.log(s.id, (c.endUs / 1e6).toFixed(0) + 's', x.notes + ' notes', (x.notes / c.endUs * 1e6).toFixed(2) + '/s', 'dog', x.dogNotes, 'pig', x.pigNotes);
}));
