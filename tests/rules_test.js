const assert = require('assert'), { test } = require('node:test');
const { RULES, createRound } = require('../rules.js'), { buildChart } = require('../songs.js');
const chart = buildChart(), BEAT = chart.beatUs, BAR = chart.barUs;
/* plays the whole song: off(note) = µs late, or null to leave it out; keep(note) = share of a held note */
function play(off = () => 0, { extra = [], keep = () => 1 } = {}) {
  const r = createRound(chart), acts = extra.map(([lane, us]) => ({ us, go: () => r.press(lane, us) }));
  for (const n of chart.notes) {
    if (n.grey) continue;
    const d = off(n); if (d == null) continue;
    acts.push({ us: n.at + d, go: () => r.press(n.lane, n.at + d) });
    if (n.hold && keep(n) < 1) { const t = n.at + Math.round(n.len * keep(n)); acts.push({ us: t, go: () => r.release(3, t) }); }
  }
  acts.sort((a, b) => a.us - b.us).forEach(a => { r.advance(a.us); a.go(); });
  r.advance(chart.endUs + 1e6);
  return { r, ...r.result(), events: r.drain() };
}
const dogBefore = grey => chart.notes.find(n => n.lane === 0 && n.at === grey.at - BEAT);

test('a clean round: every fetch, every dream, every apple', () => {
  const x = play();
  assert.equal(x.hit, x.notes); assert.equal(x.fetched, x.dogNotes);
  assert.equal(x.dreams, x.naps); assert.equal(x.naps, 4); assert.equal(x.eaten, x.pigNotes);
});
test('every grey note can be filled by the dog, and the beats are free', () => {
  for (const g of chart.notes.filter(n => n.grey)) assert.ok(dogBefore(g), 'bar ' + g.bar);
  for (const n of chart.notes.filter(n => n.lane === 1 || n.lane === 2)) if (chart.naps.includes(n.bar)) assert.ok(n.grey);
});
test('two fingers are always enough', () => {
  for (const n of chart.notes) { if (n.grey) continue;
    const down = chart.notes.filter(m => !m.grey && (m.at === n.at || (m.hold && m.at < n.at && m.at + m.len > n.at)));
    assert.ok(down.length <= 2, 'bar ' + n.bar); }
});
test('the windows, to the microsecond', () => {
  const first = chart.notes[0];
  for (const [d, want] of [[70000, 'perfect'], [70001, 'great'], [140000, 'great'], [140001, 'good'], [210000, 'good']])
    for (const s of [1, -1]) assert.equal(createRound(chart).press(0, first.at + s * d).grade, want);
  assert.equal(createRound(chart).press(0, first.at + 210001).kind, 'extra');
  const pig = chart.notes.find(n => n.hold);
  assert.equal(createRound(chart).press(3, pig.at + 300000).grade, 'good');
  assert.equal(createRound(chart).press(3, pig.at + 300001).kind, 'extra');
});
test('the dog fetches only a perfect tap, 50 points one beat later', () => {
  const r = createRound(chart), n = chart.notes[0];
  r.press(0, n.at); assert.equal(r.state.score, 100);
  r.advance(n.at + BEAT - 1); assert.equal(r.state.score, 100);
  r.advance(n.at + BEAT); assert.equal(r.state.score, 150);
  const q = createRound(chart); q.press(0, n.at + 80000); q.advance(n.at + BEAT); assert.equal(q.state.score, 80);
});
test('a nap: x2 when nobody taps, x3 when the dog filled it, nothing when woken', () => {
  const next = chart.notes.find(n => n.bar === 4 && n.lane === 2), at3 = 3 * BAR;
  const points = o => 100 * play(o.off, o).events.find(e => e.type === 'hit' && e.note.id === next.id).bonus;   // without the band
  assert.equal(points({}), 300);
  assert.equal(points({ off: n => n.lane === 0 && n.bar === 3 ? 100000 : 0 }), 200);
  assert.equal(points({ extra: [[1, at3 + BEAT]] }), 100);
  assert.equal(points({ extra: [[2, at3 - 140000]] }), 100);
  assert.equal(points({ extra: [[1, at3 - 140001]] }), 300);
});
test('waking the cat costs no points and no combo', () => {
  const a = play(), b = play(() => 0, { extra: [[1, 15 * BAR + BEAT]] });
  assert.equal(b.best, a.best);
  assert.equal(b.r.state.naps[3].state, 'woken');
});
test('an early tap on the first note after a nap is that note, not a noise', () => {
  const x = play(n => n.bar === 4 && n.lane === 2 && n.at === 4 * BAR ? -60000 : 0);
  assert.equal(x.dreams, 4);
  assert.equal(x.events.find(e => e.type === 'hit' && e.note.bar === 4).bonus, 3);
});
test('the bonus lasts two bars', () => {
  const x = play(), p = bar => x.events.find(e => e.type === 'hit' && e.note.bar === bar && (e.note.lane === 1 || e.note.lane === 2)).bonus;
  assert.deepEqual([4, 5, 6].map(p), [3, 3, 1]);
});
test('the pig: 80% is enough, less is half', () => {
  const pig = chart.notes.find(n => n.hold), pts = keep => play(() => 0, { keep: n => n.id === pig.id ? keep : 1 }).r.state.notes[pig.id];
  assert.equal(pts(0.8).points, 100); assert.equal(pts(0.8).state, 'eaten');
  assert.equal(pts(0.79).points, 50); assert.equal(pts(0.79).state, 'short');
});
test('one slip is one miss, and nothing played gives nothing', () => {
  const x = play(n => n.id === 5 ? null : 0);
  assert.equal(x.events.filter(e => e.type === 'miss').length, 1);
  const none = play(() => null); assert.equal(none.score, 0); assert.equal(none.slept, 4); assert.equal(none.dreams, 0);
});
test('tapping every lane all the time is worse than playing', () => {
  const r = createRound(chart);
  for (let t = -200000; t < chart.endUs; t += 60000) { r.advance(t); for (let l = 0; l < 4; l++) { r.press(l, t); r.release(l, t + 30000); } }
  assert.ok(r.result().score < play().score * 0.35, String(r.result().score));
  assert.equal(r.result().slept, 0);
});

/* ---------- the orchestra ---------- */
test('a clean round brings in one musician after another, all four by about half the song', () => {
  const x = play(), up = x.events.filter(e => e.type === 'level');
  assert.deepEqual(up.map(e => e.level), [1, 2, 3, 4]); assert.ok(x.full > 0.35 && x.full < 0.65, String(x.full));
});
test('every musician on stage makes a note worth one time more', () => {
  const x = play(), last = x.r.state.notes.filter(n => n.lane === 0 && n.grade).pop(); assert.equal(last.points, 500);
  const r = createRound(chart), n = chart.notes[0]; r.state.level = 2; r.press(0, n.at); assert.equal(r.state.score, 300);
});
test('a slip costs as much as a few right taps, never more than one musician, and the stage is never less than empty', () => {
  for (const diff of [0, 1, 2]) { const r = createRound({ ...chart, diff }); r.state.energy = 1; r.state.level = 4; r.slip(); assert.ok(r.state.level === 3 && r.state.energy >= 0.75 - 1e-9 && r.state.energy < 0.95, diff + ' ' + r.state.energy); for (let i = 0; i < 20; i++) r.slip(); assert.equal(r.state.energy, 0); assert.equal(r.state.level, 0); }
});
test('playing eight notes out of ten right still brings somebody on stage, on every difficulty', () => {
  for (const diff of [0, 1, 2]) for (const id of ['twinkle', 'joy', 'tell']) {
    const c = buildChart(id, diff), r = createRound(c); let top = 0, i = 0; for (const n of c.notes) { if (n.grey) continue; r.advance(n.at); if (++i % 10 < 8) r.press(n.lane, n.at); else r.slip(); top = Math.max(top, r.state.level); } assert.ok(top >= 1, `${id} ${diff}`);
  }
});
/* ---------- the ducks ---------- */
const duck = buildChart('jingle'), roll = duck.rolls[0];
test('ducks: either middle lane counts, a full flock pays once, more taps do no harm', () => {
  const r = createRound(duck); r.advance(roll.at - 1); r.drain(); const before = r.state.score;
  for (let i = 0; i < roll.need + 3; i++) assert.equal(r.press(1 + i % 2, roll.at + i * 90000).kind, 'duck');
  const ev = r.drain(); assert.equal(ev.filter(e => e.type === 'flock').length, 1); assert.equal(r.state.score - before, roll.need * RULES.DUCK_POINTS + RULES.FLOCK_POINTS);
  r.advance(roll.at + roll.len); assert.equal(r.drain().find(e => e.type === 'crossed').got, roll.need); assert.equal(r.result().flocks, 1);
});
test('ducks: the dog and the pig are not ducks, and doing nothing costs nothing', () => {
  const r = createRound(duck); assert.notEqual(r.press(0, roll.at + 1000).kind, 'duck'); assert.notEqual(r.press(3, roll.at + 1000).kind, 'duck');
  const q = createRound({ ...duck, notes: [], naps: [] }); q.advance(duck.endUs); assert.equal(q.state.score, 0); assert.equal(q.result().ducks, 0); assert.ok(!q.drain().some(e => e.type === 'miss'));
});
test('ducks: a note just before the crossing is still that note', () => {
  for (const s of ['jingle', 'birthday', 'cancan', 'tell']) for (const d of [0, 1, 2]) { const c = buildChart(s, d); for (const x of c.rolls) { const n = c.notes.filter(n => !n.grey && (n.lane === 1 || n.lane === 2) && n.at < x.at).pop(); if (!n || x.at - n.at > 350000) continue; const r = createRound(c), hit = r.press(n.lane, Math.max(n.at, x.at - 100000)); assert.ok(x.at - 100000 - n.at > RULES.WINDOW.good || hit.kind === 'hit', `${s} ${d}`); } }
});
