/* Learning how late or early this player, screen and speaker are. No screen and no sound, so Node can test it. */
const SYNC = { NEED: 10, MIN: 15, SPREAD: 45, PART: 0.7, MAX: 150 };
/* taps: ms from the beat, after the shift already in use. Answers how many ms more to shift, or 0.
   Only taps that agree with each other count: a player who is now early, now late is not a timing fault */
function learnSync(taps, now) {
  if (taps.length < SYNC.NEED) return 0;
  const s = taps.slice(-SYNC.NEED).sort((a, b) => a - b), at = q => s[Math.round((s.length - 1) * q)], mid = at(0.5);
  if (Math.abs(mid) < SYNC.MIN || at(0.75) - at(0.25) > SYNC.SPREAD) return 0;
  return Math.max(-SYNC.MAX, Math.min(SYNC.MAX, now + Math.round(mid * SYNC.PART))) - now;
}
if (typeof module !== 'undefined') module.exports = { SYNC, learnSync };
