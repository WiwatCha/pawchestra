const test = require('node:test'), assert = require('node:assert');
const { FX, fxStep, fxReach, bitAt } = require('../fx.js');
const all = f => { for (const kind of ['perfect', 'good', 'glint', 'miss']) for (let seed = 0; seed < 60; seed++) for (let i = 0; i < 20; i++) for (let u = 0; u <= 1; u += 0.02) f(kind, bitAt(kind, i, seed, u)); };
test('no bit flies higher than the reach, and good stays lower than right on', () => {
  const top = {}; all((k, b) => { top[k] = Math.max(top[k] || 0, b.up); });
  for (const k in top) assert.ok(top[k] <= 1, k + top[k]); assert.ok(top.good < 0.6 * top.perfect); assert.ok(top.miss < 0.1);
});
test('the reach stays under a note half a beat behind, on every screen', () => {
  for (const [lane, high] of [[120, 238], [97, 460], [90, 333], [215, 740], [166, 470]]) assert.ok(fxReach(lane, high, 2100000, 625000) < high * 312500 / 2100000 * 0.75);
});
test('bits stay in their own lane', () => all((k, b) => assert.ok(Math.abs(b.x) <= 0.5)));
test('confetti stays inside the pads', () => { for (let s = 0; s < 60; s++) for (let i = 0; i < 13; i++) for (let u = 0; u <= 1; u += 0.05) { const b = bitAt('party', i, s, u); assert.ok(b.down >= 0 && b.down <= 1 && Math.abs(b.x) < 0.5); } });
test('a streak grows in steps and stops growing', () => { assert.deepEqual([0, 5, 6, 12, 18, 72].map(fxStep), [0, 0, 1, 2, 3, 3]); });
