const test = require('node:test'), assert = require('node:assert');
const { TRIP, createTrip, starsOf } = require('../trip.js'), B = 625000;
const run = list => { const t = createTrip(B); list.forEach((ok, i) => ok ? t.right() : t.slip('miss', i % 4, i * B * 2)); return t; };
test('playing well stays under the star and gets home', () => { const t = run(Array(72).fill(1)); for (const p of [0, 0.3, 1]) assert.equal(t.at(p), p); assert.ok(t.home()); });
test('home exactly from 80% right taps', () => {
  assert.ok(run([...Array(20).fill(0), ...Array(80).fill(1)]).home());
  const t = run([...Array(21).fill(0), ...Array(79).fill(1)]); assert.ok(!t.home()); assert.ok(t.reach() < 0.93);
});
test('a slip goes back: hole, peel, and a UFO for two in a row', () => {
  const t = createTrip(B); for (let i = 0; i < 20; i++) t.right();
  const x = t.at(0.5); assert.equal(t.slip('miss', 0, 0), 'hole'); const y = t.at(0.5); assert.ok(y < x);
  assert.equal(t.slip('miss', 1, 5 * B), 'ufo'); assert.ok(t.at(0.5) < y - 0.1);
  t.right(); assert.equal(t.slip('miss', 1, 9 * B), 'peel');
});
test('a missed note and the late tap meant for it are one slip', () => {
  const t = createTrip(B); assert.ok(t.slip('miss', 1, 0)); assert.equal(t.slip('extra', 1, 100000), ''); assert.equal(t.state.slips, 1);
  assert.ok(t.slip('extra', 2, 200000)); assert.equal(t.state.slips, 2);
  /* the wrong lane at the time of a note: that note is missed, and that is all */
  const w = createTrip(B); assert.ok(w.slip('extra', 2, 1000000)); assert.equal(w.slip('miss', 1, 1050000), ''); assert.equal(w.state.slips, 1); assert.ok(w.slip('extra', 2, 3000000)); assert.ok(w.slip('miss', 1, 3300000)); assert.equal(w.state.slips, 3);
});
test('right taps win the road back, and nobody walks past the start or the star', () => {
  const t = createTrip(B); for (let i = 0; i < 50; i++) t.right(); t.slip('miss', 0, 0); const a = t.at(0.6); for (let i = 0; i < 4; i++) t.right(); assert.ok(t.at(0.6) > a); assert.ok(Math.abs(t.at(0.6) - 0.6) < 1e-9);
  const bad = run(Array(40).fill(0)); assert.equal(bad.at(0), 0); for (let p = 0; p <= 1; p += 0.1) assert.ok(bad.at(p) >= 0 && bad.at(p) <= p);
});
test('all four guests in the band: always a star, but only one until the band gets home', () => {
  assert.equal(TRIP.BAND, require('../rules.js').RULES.GUESTS);
  const far = run([...Array(60).fill(0), ...Array(40).fill(1)]), near = run(Array(100).fill(1)), of = (t, level, perfect) => starsOf(t, { notes: 100, hit: perfect, perfect, great: 0, fair: 0, level });
  assert.equal(of(far, 4, 40).stars, 1); assert.equal(of(far, 4, 40).home, false); assert.equal(of(far, 4, 40).crown, false); assert.equal(of(far, 3, 40).stars, 0);
  assert.equal(of(near, 0, 100).stars, 3); assert.equal(of(near, 4, 100).crown, true);
});
