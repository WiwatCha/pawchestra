/* How the three animals and the four guests hop and wiggle. No screen and no sound: a pose is worked out from the beat alone,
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
  ],
  guests: {
    frog: { tall: 44, hop: 0.09, steps: 1, soft: 0.1, high: 0.4, wobble: 0.2, sway: 0.03, swayBeats: 2 },     // springs in its knees on every beat
    duck: { tall: 44, hop: 0.08, steps: 1, soft: 0.08, high: 0.36, wobble: 0.14, sway: 0.1, swayBeats: 2 },   // waddles from foot to foot
    owl: { tall: 44, hop: 0.06, steps: 0.5, soft: 0.06, high: 0.32, wobble: 0.1, sway: 0.08, swayBeats: 4 },   // slow and grand
    bear: { tall: 44, hop: 0.04, steps: 1, soft: 0.09, high: 0.24, wobble: 0.24, sway: 0.07, swayBeats: 4 }   // heavy: hardly off the ground, and all of it shakes
  }
};
/* k: which animal · beat: song time in beats · jump: { t: beats since it began, big, from, spin } or null
   room: space above the ground in picture pixels, which the head never leaves */
const poseOf = (k, beat, jump, room) => dance(MOVES.pets[k], beat, jump, room);
function dance(P, beat, jump, room) {
  const TAU = Math.PI * 2, t = jump ? jump.t : Infinity, air = t >= 0 && t < MOVES.JUMP;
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
  squash = Math.max(squash, 1 - room / P.tall);   // never stretched higher than its room
  return { y: Math.max(0, Math.min(y, room - P.tall * (1 - squash))), squash, tilt, spin };
}

/* What the parts of a guest do: the pose that guests.js draws, whole numbers only, so each guest has some dozens of pictures and not one for every moment.
   act: 'play' its instrument with the song · 'watch' the player and hope · 'walk' · 'cheer' · 'fear' a slip · 'idle'
   note: the note it plays: { k: which one, since, until: beats since it began and until the next, high: 0 low to 2 } */
const SILENT = { k: 0, since: 99, until: 99, high: 1 };
function guestAct(id, beat, act, note = SILENT) {
  const cycle = (n, at = beat) => ((Math.floor(at) % n) + n) % n, q = beat - Math.floor(beat), down = q < 0.25, side = cycle(2) ? 1 : -1, wink = ((beat + { frog: 1.3, duck: 4.1, owl: 2.6, bear: 5.2 }[id]) % 7 + 7) % 7 < 0.22;
  const { k, since, until, high } = note, hit = since < Math.min(0.16, (since + until) * 0.45), soon = until < 0.4, busy = since + until < 3 && act === 'play', swing = k % 2 ? 1 : -1;
  if (act === 'cheer') return { up: 1 + cycle(2, beat * 2), look: 2, y: down ? 1 : 0, tilt: side, ...(id === 'owl' ? { spin: cycle(4, beat * 4), ears: 1 } : id === 'frog' ? { say: 1, dip: down ? 1 : 0 } : {}) };
  if (act === 'fear') return { look: 5, y: 1, ...(id === 'owl' ? { ears: 1 } : id === 'frog' ? { l: 2, r: 2 } : id === 'duck' ? { say: 1 } : { ears: -1 }) };
  /* the head is on its lowest point on the beat, and turns to the other side on the next one */
  const nod = { y: down ? 1 : 0, look: wink ? 1 : 0 }, foot = q > 0.5 && q < 0.9 ? side : 0;
  if (act === 'watch') {   // it looks at the lanes, taps its foot, and holds its instrument ready
    const at = cycle(8) < 5 ? 4 : 3, p = { ...nod, x: at === 4 ? 1 : -1, look: wink ? 1 : at, tilt: cycle(4) < 2 ? 1 : -1, foot };
    return id === 'frog' ? { ...p, foot: 0, puff: down ? 1 : 0 } : id === 'owl' ? { ...p, ears: down ? 1 : 0, bow: 1 } : id === 'duck' ? { ...p, tail: cycle(3, beat * 2) - 1 } : { ...p, ears: down ? side : 0 };
  }
  if (id === 'frog') {
    const hand = mine => !busy ? (act === 'play' && soon ? 2 : 1) : mine ? (hit ? 0 : since < 0.32 ? 1 : 2) : soon ? 2 : 1;   // the hand that strikes next is up in time
    return { ...nod, x: busy && since < 0.4 ? swing * 2 : 0, tilt: busy ? swing : side, dip: down ? 1 : 0, l: hand(swing < 0), r: hand(swing > 0), puff: q < 0.2 ? 2 : q < 0.45 ? 1 : 0 };
  }
  if (id === 'duck') {
    const p = { ...nod, x: q < 0.6 ? side * 2 : side, tilt: side, tail: cycle(2, beat * 4) ? 1 : -1, foot };
    if (act === 'walk') return { ...p, walk: 1 + cycle(2, beat * 2) };
    return { ...p, look: wink ? 1 : busy && high > 1 ? 2 : 0, lift: busy ? high : 0, keys: busy ? 1 + k % 2 : 0 };
  }
  if (id === 'owl') {   // the bow goes down on one note and up on the next, all the way however long the note is
    const u = Math.min(1, since / Math.max(0.3, Math.min(since + until, 2))), far = Math.round(4 * (1 - (1 - u) ** 1.6));
    return { ...nod, x: cycle(4) === 1 ? 2 : cycle(4) === 3 ? -2 : 0, tilt: cycle(4) < 2 ? -1 : 1, ears: down && cycle(2) ? 1 : 0, look: wink ? 1 : busy && cycle(8) > 4 ? 2 : 0, bow: busy ? (swing < 0 ? far : 4 - far) : 1, foot: cycle(2) ? foot : 0 };
  }
  const blow = busy ? (since < 0.3 ? 2 : since < 0.65 ? 1 : 0) : 0;
  return { ...nod, x: (cycle(4) < 2 ? -1 : 1) * (q < 0.6 ? 2 : 1), tilt: cycle(4) < 2 ? -1 : 1, ears: q < 0.12 ? -1 : q < 0.3 ? 1 : 0, puff: blow, keys: busy ? 1 + k % 2 : 0, foot };
}
/* the note a player of `list` (times in order) is at. BEAT: length of one */
function noteAt(list, now, BEAT) {
  let a = 0, b = list.length; while (a < b) { const m = (a + b) >> 1; if (list[m].at <= now) a = m + 1; else b = m; }
  const x = list[a - 1], y = list[a]; return { k: a - 1, since: x ? (now - x.at) / BEAT : 99, until: y ? (y.at - now) / BEAT : 99, high: x && x.high != null ? x.high : 1 };
}
if (typeof module !== 'undefined') module.exports = { MOVES, poseOf, dance, guestAct, noteAt };
