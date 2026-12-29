/* The painted places: every place has both pictures, of the size plates.js says, and its lamps are inside. node --test tests/plates_test.js */
const test = require('node:test'), assert = require('assert'), fs = require('fs'), path = require('path');
const { PLATES } = require('../plates.js'), file = f => path.join(__dirname, '..', 'assets', f);
const sizeOf = f => { const b = fs.readFileSync(file(f)); assert.equal(b.toString('latin1', 1, 4), 'PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
for (const look of ['lantern', 'aurora', 'sakura', 'forest', 'fair', 'hall']) test(look, () => {
  const P = PLATES[look]; assert.ok(P); for (const tag of ['', '-dusk']) assert.deepEqual(sizeOf(`place-${look}${tag}.png`), [P.w, P.h]);
  assert.ok(P.lamps.length >= 10, 'enough lamps to come on one by one');
  for (const [x, y, w, h, tone] of P.lamps) assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= P.w && y + h <= P.h && P.tones[tone]);
});
test('six poses', () => assert.deepEqual(sizeOf('pets-poses.png'), [48 * 6, 44]));
