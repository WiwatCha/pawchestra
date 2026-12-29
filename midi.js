/* A piano on a cable: its keys are the four lanes, from left to right the dog, the cat, the cat and the pig. Any key in a part counts for its lane.
   Web MIDI works in Chrome and Edge, not in Safari. The browser asks for permission, so nothing is asked before the player opens the page for it.
   midiRead and midiLane know no browser, so Node can test them. */
'use strict';
/* one message from the piano → { on, note } or null. Pedals, wheels and clocks are not for us */
function midiRead(d) {
  const kind = d && d[0] & 0xf0; if (d == null || d.length < 3 || (kind !== 0x90 && kind !== 0x80)) return null;
  return { on: kind === 0x90 && d[2] > 0, note: d[1] };
}
/* the keys from lo to hi in four equal parts; a key outside belongs to the part at that end */
const midiLane = (note, lo, hi) => Math.max(0, Math.min(3, Math.floor((note - lo) * 4 / (hi - lo + 1))));
const MIDI_KEYS = { lo: 36, hi: 83, least: 7 };   // four octaves around the middle: one for each lane

if (typeof document !== 'undefined') {
  const PIANO = { access: null, state: '', names: [], down: new Map(), range: { lo: MIDI_KEYS.lo, hi: MIDI_KEYS.hi, ...store.get('piano', {}) }, ask: null };
  const NOTE = n => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][n % 12] + (Math.floor(n / 12) - 1);
  window.PIANO = PIANO;
  const here = () => document.body.dataset.page === 'piano';
  function pianoSays() {
    const s = PIANO.ask === 'lo' ? 'กดคีย์ซ้ายสุดที่จะใช้' : PIANO.ask === 'hi' ? 'กดคีย์ขวาสุดที่จะใช้' : { no: 'เบราว์เซอร์นี้ต่อเปียโนไม่ได้ ใช้ Chrome หรือ Edge บนคอมพิวเตอร์', asking: 'กดอนุญาตที่เบราว์เซอร์ถาม', denied: 'เบราว์เซอร์ไม่ให้ใช้ MIDI ลองเปิดเกมในแท็บของตัวเอง หรืออนุญาต MIDI ในการตั้งค่าของเว็บนี้', busy: 'เครื่องนี้เปิดระบบ MIDI ไม่ได้ ปิดโปรแกรมอื่นที่ใช้เปียโนอยู่ แล้วลองใหม่', none: 'ยังไม่เจอเปียโน เสียบสาย USB แล้วเปิดเครื่อง', ready: `ต่อกับ ${PIANO.names[0]} แล้ว ลองกดดูได้เลย` }[PIANO.state] || '';
    phrases($('pianoSay'), s); $('pianoSet').hidden = PIANO.state !== 'ready'; $('pianoSet').textContent = PIANO.ask ? 'ไม่เปลี่ยน' : 'ตั้งช่วงคีย์'; $('pianoTry').hidden = !['denied', 'busy'].includes(PIANO.state); $('pianoKeys').parentNode.hidden = PIANO.state === 'no'; pianoDraw();
  }
  function plug() {
    const list = [...PIANO.access.inputs.values()].filter(x => x.state !== 'disconnected'); PIANO.names = list.map(x => x.name || 'เปียโน'); for (const x of list) x.onmidimessage = e => pianoKey(midiRead(e.data), e.timeStamp);
    if (!list.length) { for (const lane of new Set(PIANO.down.values())) { PIANO.down.clear(); letGo(lane, performance.now()); } PIANO.ask = null; } PIANO.state = list.length ? 'ready' : 'none'; pianoSays();
  }
  async function pianoOpen() {
    if (PIANO.access) return plug(); if (!navigator.requestMIDIAccess) { PIANO.state = 'no'; return pianoSays(); } PIANO.state = 'asking'; pianoSays();
    try { PIANO.access = await navigator.requestMIDIAccess(); } catch (e) { PIANO.state = e.name === 'InvalidStateError' ? 'busy' : 'denied'; return pianoSays(); }
    cfg.piano = true; store.set('cfg', cfg); PIANO.access.onstatechange = plug; plug();
  }
  function pianoKey(m, ms) {
    if (!m) return; const lane = midiLane(m.note, PIANO.range.lo, PIANO.range.hi), page = document.body.dataset.page;
    if (!m.on) { const was = PIANO.down.get(m.note); if (was == null) return; PIANO.down.delete(m.note); if (here()) pianoDraw(); return letGo(was, ms); }
    PIANO.down.set(m.note, lane); PIANO.used = true;
    if (here()) { if (PIANO.ask) pianoRange(m.note); else wake().then(ok => { if (!ok) return; if (!Sound.bus) Sound.newBus(); Sound.note('key', m.note, Sound.now(), 0.6, 0.6); }); return pianoDraw(); }
    if (page === 'tune') return tuneTap(ms); if (lessonWake() || !R || R.over || (R.paused && !R.wait && !R.going)) return;
    R.held[lane] = true; press(lane, ms);
  }
  /* the lowest and the highest key: for a small keyboard, or to keep the hands closer together */
  function pianoRange(note) {
    if (PIANO.ask === 'lo') { PIANO.low = note; PIANO.ask = 'hi'; return pianoSays(); }
    const lo = Math.min(PIANO.low, note), hi = Math.max(PIANO.low, note); if (hi - lo < MIDI_KEYS.least) return; PIANO.range = { lo, hi }; store.set('piano', PIANO.range); PIANO.ask = null; pianoSays();
  }
  /* the keyboard in the colours of the lanes, with the animal over each part */
  function pianoDraw() {
    const c = $('pianoKeys'), p = c.getContext('2d'), { lo, hi } = PIANO.range, black = n => [1, 3, 6, 8, 10].includes(n % 12), from = black(lo) ? lo - 1 : lo, to = black(hi) ? hi + 1 : hi, white = []; for (let n = from; n <= to; n++) if (!black(n)) white.push(n);
    const W = c.width = 960, H = c.height = 330, top = 118, w = W / white.length, mix = (hex, a) => hex + a, col = n => COLOR[animalOf(midiLane(n, lo, hi))], put = (n, x, y, a, b, on) => { p.fillStyle = '#1b0f26'; p.fillRect(x, y, a, b); p.fillStyle = on ? '#fffbe0' : black(n) ? '#2a1740' : '#fff4e6'; p.fillRect(x + 2, y + 2, a - 4, b - 4); p.fillStyle = mix(col(n), black(n) ? '66' : on ? 'cc' : '59'); p.fillRect(x + 2, y + 2, a - 4, b - 4); };
    white.forEach((n, i) => put(n, i * w, top, w, H - top, PIANO.down.has(n))); white.forEach((n, i) => { if (n + 1 <= to && black(n + 1)) put(n + 1, (i + 1) * w - w * 0.3, top, w * 0.6, (H - top) * 0.6, PIANO.down.has(n + 1)); });
    p.imageSmoothingEnabled = false; const at = n => { const i = white.findIndex(x => x >= n); return (i < 0 ? white.length : i) * w; }, edge = [0, 1, 2, 3, 4].map(k => k === 4 ? W : at(lo + Math.ceil(k * (hi - lo + 1) / 4)));
    for (let k = 0; k < 4; k++) { const x0 = edge[k], x1 = edge[k + 1], on = [...PIANO.down.values()].includes(k); p.fillStyle = COLOR[animalOf(k)] + (on ? 'ff' : '99'); p.fillRect(x0 + 4, top - 12, x1 - x0 - 8, 8); drawPet(p, animalOf(k) * 2, on ? 2 : 0, (x0 + x1) / 2 - 48, on ? 4 : 16, 2); }
    $('pianoFrom').textContent = NOTE(lo); $('pianoTo').textContent = NOTE(hi);
  }
  $('toPiano').addEventListener('click', () => { stopPreview(); PIANO.ask = null; page('piano'); pianoOpen(); });
  $('pianoTry').addEventListener('click', pianoOpen);
  $('pianoSet').addEventListener('click', e => { e.currentTarget.blur(); PIANO.ask = PIANO.ask ? null : 'lo'; pianoSays(); });
  /* whoever used a piano before does not have to open the page again, as long as the browser still allows it without asking */
  if (cfg.piano && navigator.requestMIDIAccess && navigator.permissions) navigator.permissions.query({ name: 'midi' }).then(x => x.state === 'granted' && pianoOpen()).catch(() => {});
}
if (typeof module !== 'undefined') module.exports = { midiRead, midiLane, MIDI_KEYS };
