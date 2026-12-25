/* How the three animals hop and wiggle. No screen and no sound: a pose is worked out from the beat alone,
   so it is always in time with the song. tests/moves_test.js checks it.
   y: height above the ground · squash: + is flat and wide, - is tall and thin · tilt: radians · spin: 1 faces forward, -1 back */
'use strict';
const MOVES = {
  JUMP: 0.6,          // beats in the air after a tap, long enough to see the catch
  LEAN: 0.62,         // height of a jump that was early or late, next to one that was right on
  CHEER_EVERY: 10,    // notes in a row before all three jump together
  /* tall: pixels of the picture that are drawn. hop, high: share of tall. steps: idle hops in a beat */
  pets: [
    { tall: 40, hop: 0.13, steps: 1, soft: 0.09, high: 0.8, wobble: 0.16, sway: 0.05, swayBeats: 2 },    // dog: eager, hops on every beat
    { tall: 41, hop: 0.09, steps: 0.5, soft: 0.06, high: 0.75, wobble: 0.12, sway: 0.08, swayBeats: 4 },  // cat: slow sway, light feet
    { tall: 30, hop: 0.08, steps: 2, soft: 0.11, high: 0.5, wobble: 0.28, sway: 0.12, swayBeats: 1 }      // pig: quick little wiggles, wobbles most
  ]
};
/* k: which animal · beat: song time in beats · jump: { t: beats since it began, big, from, spin } or null
   room: space above the ground in picture pixels, which the head never leaves */
function poseOf(k, beat, jump, room) {
  const P = MOVES.pets[k], TAU = Math.PI * 2, t = jump ? jump.t : Infinity, air = t >= 0 && t < MOVES.JUMP;
  const rest = t < 0 ? 1 : Math.max(0, Math.min(1, (t - MOVES.JUMP - 0.25) / 0.5));   // idle dance comes back after a jump
  let y = 0, squash = 0, spin = 1, tilt = Math.sin(beat / P.swayBeats * TAU) * P.sway * (air ? 0.4 : 1);
  if (rest > 0) {
    const q = (((beat * P.steps + 0.15) % 1) + 1) % 1, u = (q - 0.3) / 0.7;    // lowest exactly on the beat
    if (q < 0.3) squash = Math.sin(Math.PI * q / 0.3) * P.soft * rest;
    else { y = 4 * u * (1 - u) * P.hop * P.tall * rest; squash = -Math.sin(Math.PI * u) * P.soft * 0.4 * rest; }
  }
  if (air) {
    const u = t / MOVES.JUMP;
    y = 4 * u * (1 - u) * Math.min(P.high * P.tall * jump.big, room - P.tall * 1.03) + (jump.from || 0) * (1 - u) ** 2;
    squash = -Math.sin(Math.PI * u) * (1 - u) * 0.24 * jump.big;
    if (jump.spin) { spin = Math.cos(TAU * u); if (Math.abs(spin) < 0.4) spin = spin < 0 ? -0.4 : 0.4; }   // never as thin as paper
  } else if (jump && t >= MOVES.JUMP) {
    const v = t - MOVES.JUMP;
    squash += Math.sin(TAU * v * 2.6) * Math.exp(-4.5 * v) * P.wobble * 1.5 * Math.min(1, jump.big);
  }
  return { y: Math.max(0, Math.min(y, room - P.tall * (1 - squash))), squash, tilt, spin };
}
if (typeof module !== 'undefined') module.exports = { MOVES, poseOf };
