/* The way home: how far the band has walked. No screen and no sound; tests/trip_test.js checks it.
   The star over the road is the song. Playing well keeps the band under it. A slip throws it back:
   a hole, then a banana peel, and a UFO when it is the second slip in a row. */
const TRIP = {
  PASS: 0.8,                               // this share of right taps brings the band home
  BACK: { hole: 0.08, peel: 0.08, ufo: 0.16 },   // share of the road
  BAND: 4,                                 // with all four guests in the band there is always a star
  MOST: 0.32, REGAIN: 0.02                 // never further behind than this; each right tap wins some back
};
function createTrip(beatUs) {
  const s = { right: 0, slips: 0, back: 0, row: 0, turn: 0, last: null };
  const rate = () => s.right + s.slips ? s.right / (s.right + s.slips) : 1;
  const reach = () => rate() + 1e-9 >= TRIP.PASS ? 1 : Math.max(0.04, rate() / TRIP.PASS * 0.86);
  return {
    state: s, rate, reach,
    right() { s.right++; s.row = 0; s.back = Math.max(0, s.back - TRIP.REGAIN); },
    /* a note missed and the tap that was meant for it are one slip: late or early in its own lane, or at its time in another lane. Returns what happens, or '' */
    slip(kind, lane, us) {
      const l = s.last;
      if (l && l.kind !== kind && kind !== 'woken' && l.kind !== 'woken' && Math.abs(us - l.us) <= (l.lane === lane ? beatUs : 210000)) { s.last = null; return ''; }
      s.last = { kind, lane, us }; s.slips++;
      const what = ++s.row % 2 === 0 ? 'ufo' : s.turn++ % 2 ? 'peel' : 'hole';
      s.back = Math.min(TRIP.MOST, s.back + TRIP.BACK[what]);
      return what;
    },
    /* pace: 0 to 1, how much of the song has gone by */
    at: pace => Math.max(0, Math.min(pace - s.back, pace * reach())),
    home: () => reach() === 1
  };
}
/* points out of 100 for timing, a wrong tap counts like a missed note; one star is getting home, or having all four guests in the band. The crown: not a single slip, and every apple eaten up */
function starsOf(trip, r) {
  const wrong = Math.max(0, trip.state.slips - (r.notes - r.hit)), pct = (100 * r.perfect + 80 * r.great + 50 * r.fair) / (r.notes + wrong), home = trip.home(), stars = !home ? +(r.level >= TRIP.BAND) : pct >= 90 ? 3 : pct >= 80 ? 2 : 1;
  return { pct, home, stars, crown: stars === 3 && trip.state.slips === 0 && (r.eaten == null || r.eaten === r.pigNotes), wrong };
}
if (typeof module !== 'undefined') module.exports = { TRIP, createTrip, starsOf };
