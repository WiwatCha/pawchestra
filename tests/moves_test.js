const test = require('node:test'), assert = require('node:assert');
const { MOVES, poseOf } = require('../moves.js');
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
