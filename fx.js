/* What a tap looks like. Three answers that differ in colour, in shape and in the way they move:
   right on: gold stars leap from the line and a light runs along it · good: a few mint dots · missed: the pad goes dark, shakes, and crumbs fall.
   Nearly everything happens on the line or below it, behind the animals; above it nothing goes higher than `reach`,
   which stays under the next note even when notes are half a beat apart (tests/fx_test.js). */
'use strict';
const FX = {
  GOLD: '#ffd76a', MINT: '#8ff2c0', BAD: '#ff8474',
  MS: { perfect: 520, good: 380, miss: 560, glint: 420, party: 1100 },
  BITS: { perfect: 10, good: 6, miss: 9, glint: 6, party: 13 },
  MORE: 3,            // more stars for every step of a streak of right-on taps
  STREAK: 6, TOP: 3   // taps in a step, and how many steps
};
const fxStep = run => Math.min(FX.TOP, Math.floor(run / FX.STREAK));
const fxReach = (lane, high, lookAhead, beat) => Math.min(lane * 0.36, high * beat / 2 / lookAhead * 0.7);
const fxRoll = n => { const x = Math.imul(n + 11, 2654435761) >>> 0; return ((x ^ x >>> 15) >>> 0) % 10007 / 10007; };
/* one bit: x in lanes from the middle of its lane · up: above the line in reaches (below 0: under it) · size: 0 to 1 */
function bitAt(kind, i, seed, u) {
  const a = fxRoll(seed * 31 + i), b = fxRoll(seed * 17 + i * 5 + 3), c = fxRoll(seed * 7 + i * 13 + 1), out = 1 - (1 - u) ** 2;
  if (kind === 'miss') return { x: (a - 0.5) * 0.5 + (a - 0.5) * 0.24 * out, up: 0.3 * b * u - 2.6 * u * u * (0.5 + c * 0.5), size: (0.6 + 0.4 * b) * (1 - u * 0.5), shine: 1 - u * u };
  if (kind === 'party') return { x: (a - 0.5) * 0.86 + Math.sin(u * 7 + b * 6) * 0.03, down: b * 0.25 + u * (0.45 + c * 0.3), size: 0.5 + 0.5 * c, shine: Math.min(1, u * 8, (1 - u) * 3) };
  const n = kind === 'perfect' ? 1 : 0.62, side = i % 2 ? 1 : -1, k = (0.6 + 0.4 * b) * n;
  return { x: side * (0.1 + a * 0.36) * out, up: 3.5 * k * u - 3.2 * u * u, size: (0.55 + 0.45 * c) * (1 - u * u), shine: 1 - u ** 3 };
}
if (typeof module !== 'undefined') module.exports = { FX, fxStep, fxReach, bitAt };
