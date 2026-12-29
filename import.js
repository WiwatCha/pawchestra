/* "My songs": a song opened from a file becomes a song of the game.
   .lyrichord: what Lyrichord saves, with the beats, the chords, the melody and often the recording itself · .mid: a MIDI file.
   Everything stays on this device (IndexedDB); nothing is sent anywhere. parseLyrichord, parseMidi and ownChart know no screen, so Node can test them.
   A song is kept as { N: beats in a bar, beats: [seconds], phase: the beat of the first bar, tune: [{ b, len, tone }] in beats, chords: [{ root, kind }] by beat, hook: beat or null } */
'use strict';
const OWN = new Map(), OWN_LOOKS = ['lantern', 'aurora', 'sakura', 'forest', 'fair', 'hall'], OWN_SECONDS = 62;
const ownSongs = () => [...OWN.values()], ownSong = id => OWN.get(id) || null;

/* a bar of 2 is played as half a bar of 4, a bar of 6 as two of 3 */
const barOf = n => n === 2 ? 4 : n === 6 || n === 9 || n === 12 ? 3 : n >= 3 && n <= 5 ? n : 4;
const most = list => { const n = new Map(); let best = list[0]; for (const v of list) { n.set(v, (n.get(v) || 0) + 1); if (n.get(v) > n.get(best)) best = v; } return best; };
const beatAt = (beats, t) => { let a = 0, b = beats.length - 2; if (t <= beats[0]) return (t - beats[0]) / Math.max(0.05, beats[1] - beats[0]); while (a < b) { const m = (a + b + 1) >> 1; if (beats[m] <= t) a = m; else b = m - 1; } return a + (t - beats[a]) / Math.max(0.05, beats[a + 1] - beats[a]); };
const kindOf = q => /^(m(?!aj)|min|dim|o|hdim|ø)/.test(q || '') ? 'm' : /^(5|sus)/.test(q || '') ? '5' : '';

/* text of a .lyrichord file → [{ name, data, audio: Blob or null }] */
function parseLyrichord(text) {
  let d; try { d = JSON.parse(text); } catch { throw new Error('ไฟล์นี้อ่านไม่ได้'); }
  if (!d || !d.lyrichord || !Array.isArray(d.songs)) throw new Error('ไม่ใช่ไฟล์ชุดเพลงของ Lyrichord');
  const list = [];
  for (const e of d.songs) {
    const r = e && e.res; if (!r || !Array.isArray(r.beats) || r.beats.length < 16 || !Array.isArray(r.chords)) continue;
    const beats = r.beats.map(Number), raw = (r.meter && r.meter.bpb) || 4, N = barOf(raw), starts = Array.isArray(r.bar_starts) && r.bar_starts.length ? r.bar_starts : [r.phase || 0];
    const edits = (e.saved && e.saved.edits) || {}, chords = r.chords.map((c, i) => edits[i] || c).map(c => c && c.root >= 0 ? { root: c.root % 12, kind: kindOf(c.q) } : null);
    const secs = (e.saved && e.saved.secs) || r.sections || [], hook = secs.find(s => /hook|chorus|ฮุก/i.test(s.name || '') && !/pre/i.test(s.name || ''));
    const tune = (r.notes || []).filter(n => n.t1 > n.t0 && n.midi > 20).map(n => { const b = beatAt(beats, n.t0); return { b, len: beatAt(beats, n.t1) - b, tone: Math.round(n.midi) }; });
    let audio = null; if (e.audio && e.audio.b64 && typeof Blob !== 'undefined') { const bin = atob(e.audio.b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); audio = new Blob([u], { type: e.audio.type || 'audio/mpeg' }); }
    if (tune.length < 8) continue;
    list.push({ name: String(e.name || r.title || 'เพลงของฉัน').slice(0, 80), audio, data: { N, beats, starts, phase: most(starts.map(s => s % N)), tune, chords: whole(chords, beats.length), hook: hook ? hook.beat : null } });
  }
  if (!list.length) throw new Error('ในไฟล์นี้ไม่มีเพลงที่มีทำนองให้เล่น');
  return list;
}
/* where no chord was heard, the last one goes on */
function whole(chords, n) { let last = chords.find(Boolean) || { root: 0, kind: '5' }; return Array.from({ length: n }, (_, i) => last = chords[i] || last); }

/* bytes of a MIDI file → [{ name, data }] */
function parseMidi(buf, name = 'MIDI') {
  const v = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)), word = at => String.fromCharCode(v.getUint8(at), v.getUint8(at + 1), v.getUint8(at + 2), v.getUint8(at + 3));
  if (v.byteLength < 14 || word(0) !== 'MThd') throw new Error('ไม่ใช่ไฟล์ MIDI'); const ppq = v.getUint16(12); if (ppq & 0x8000 || !ppq) throw new Error('ไฟล์ MIDI แบบนี้ยังเปิดไม่ได้');
  const tempo = [], meter = [], tracks = []; let at = 8 + v.getUint32(4), end = 0;
  while (at + 8 <= v.byteLength) {
    const stop = Math.min(v.byteLength, at + 8 + v.getUint32(at + 4)); if (word(at) !== 'MTrk') { at = stop; continue; } at += 8;
    const T = { name: '', notes: [], drums: 0 }, on = new Map(); let t = 0, run = 0; const num = () => { let n = 0, c; do { c = v.getUint8(at++); n = n << 7 | c & 127; } while (c & 128 && at < stop); return n; };
    while (at < stop) {
      t += num(); if (at >= stop) break; let s = v.getUint8(at); if (s & 128) { at++; if (s < 0xf0) run = s; } else s = run;
      if (s === 0xff) { const k = v.getUint8(at++), n = num(); if (k === 0x51) tempo.push([t, v.getUint8(at) << 16 | v.getUint8(at + 1) << 8 | v.getUint8(at + 2)]); if (k === 0x58) meter.push([t, v.getUint8(at), 2 ** v.getUint8(at + 1)]); if (k === 3) T.name = new TextDecoder().decode(new Uint8Array(v.buffer, at, n)); at += n; continue; }
      if (s === 0xf0 || s === 0xf7) { const n = num(); at += n; continue; }
      const hi = s & 0xf0, ch = s & 15, a = v.getUint8(at++), b = hi === 0xc0 || hi === 0xd0 ? 0 : v.getUint8(at++), id = ch * 128 + a;
      if (hi === 0x90 && b) { if (!on.has(id)) on.set(id, t); } else if (hi === 0x80 || hi === 0x90) { const from = on.get(id); if (from != null) { on.delete(id); if (ch === 9) T.drums++; else if (t > from) { T.notes.push({ from, to: t, tone: a }); end = Math.max(end, t); } } }
    }
    tracks.push(T); at = stop;
  }
  const lots = tracks.filter(T => T.notes.length); if (!lots.length) throw new Error('ไฟล์นี้ไม่มีโน้ต');
  tempo.sort((a, b) => a[0] - b[0]); if (!tempo.length || tempo[0][0] > 0) tempo.unshift([0, 500000]);
  const sec = t => { let s = 0; for (let i = 0; i < tempo.length; i++) { const to = Math.min(t, i + 1 < tempo.length ? tempo[i + 1][0] : t); if (to > tempo[i][0]) s += (to - tempo[i][0]) * tempo[i][1] / ppq / 1e6; } return s; };
  const [, num, den] = meter[0] || [0, 4, 4], unit = ppq * 4 / den, N = barOf(num), total = Math.ceil(end / unit) + 1; if (total > 6000) throw new Error('ไฟล์นี้ยาวเกินไป');
  /* the melody: the part that says so, or the highest part that mostly plays one note at a time */
  const single = T => { const s = [...T.notes].sort((a, b) => a.from - b.from); let n = 0; for (let i = 1; i < s.length; i++) if (s[i].from >= s[i - 1].to - ppq / 8) n++; return n / Math.max(1, s.length - 1); }, high = T => T.notes.reduce((n, x) => n + x.tone, 0) / T.notes.length;
  const lead = lots.find(T => /melod|vocal|lead|voice|sing|ทำนอง|ร้อง/i.test(T.name)) || [...lots].filter(T => T.notes.length >= 8).sort((a, b) => (single(b) * 24 + high(b)) - (single(a) * 24 + high(a)))[0] || lots[0];
  const top = new Map(); for (const n of lead.notes) { const o = top.get(n.from); if (!o || n.tone > o.tone) top.set(n.from, n); }
  const tune = [...top.values()].sort((a, b) => a.from - b.from).map(n => ({ b: n.from / unit, len: (n.to - n.from) / unit, tone: n.tone }));
  if (tune.length < 8) throw new Error('ทำนองในไฟล์นี้สั้นเกินไป');
  /* chords: for every beat, the triad that covers most of what sounds */
  const rest = lots.filter(T => T !== lead), heard = (rest.length ? rest : lots).flatMap(T => T.notes), chords = [], sum = Array.from({ length: total }, () => new Float64Array(12)), low = new Array(total).fill(null);
  for (const n of heard) for (let b = Math.floor(n.from / unit); b < Math.min(total, n.to / unit); b++) { sum[b][n.tone % 12] += Math.max(0, Math.min(n.to, (b + 1) * unit) - Math.max(n.from, b * unit)) / unit; if (!low[b] || n.tone < low[b]) low[b] = n.tone; }
  for (let b = 0; b < total; b++) { let best = null, score = 0.2; for (let r = 0; r < 12; r++) for (const [kind, iv] of [['', [0, 4, 7]], ['m', [0, 3, 7]]]) { const all = sum[b].reduce((x, y) => x + y, 0), s = iv.reduce((x, k) => x + sum[b][(r + k) % 12], 0) * 1.5 - all + (low[b] != null && low[b] % 12 === r ? 0.3 : 0); if (s > score) { score = s; best = { root: r, kind }; } } chords.push(best); }
  return [{ name: name.replace(/\.midi?$/i, '').slice(0, 80), audio: null, data: { N, beats: Array.from({ length: total }, (_, b) => sec(b * unit)), starts: [0], phase: 0, tune, chords: whole(chords, total), hook: null } }];
}

/* the part that is played: the hook, about a minute; or everything */
function ownPart(data, full) {
  const { N, beats, tune } = data, first = Math.floor(tune[0].b); let from = data.phase; while (from + N <= first) from += N;
  let start = from;
  if (!full && data.hook != null) { const near = (data.starts || []).filter(s => s <= data.hook + 1 && s > data.hook - N * 2).pop(); start = Math.max(0, near != null ? near : data.hook); }
  const count = s => { let n = 0; while (s + (n + 1) * N < beats.length && (full || beats[s + (n + 1) * N] - beats[s] <= OWN_SECONDS)) n++; return n; };
  if (!full) while (start - N >= from && beats[beats.length - 1] - beats[start] < OWN_SECONDS * 0.7) start -= N;
  let bars = count(start); const last = tune[tune.length - 1].b; while (bars > 4 && start + (bars - 1) * N > last + 0.5) bars--;
  if (!full && bars > 8) bars -= bars % ((beats[start + bars * N - 1] - beats[start]) / bars > 2.9 ? 2 : 4); return { start, bars: Math.max(4, bars) };
}
/* where the guests ask, about every ten seconds (sixteen in a whole song): a bar in which the melody has notes on the beat, followed by bars with a melody.
   Ducks cross in the bar before every other question, from the third on */
function ownCalls(tune, N, bars, seconds, full) {
  const inBar = b => tune.filter(t => t.bar === b), want = Math.max(4, Math.round(seconds / (full ? 16 : 10))), near = seconds / bars > 2.9 ? 3 : 4, gap = Math.max(near, (bars - 1) / want), naps = [];
  const good = b => { const on = inBar(b).filter(t => t.beat % 1 === 0 && t.beat > b * N).length; return on && inBar(b + 1).length + inBar(b + 2).length > 2 ? Math.min(3, on) : 0; };
  for (let i = 0; i < want; i++) {
    const aim = Math.round(1 + i * gap), last = naps.length ? naps[naps.length - 1] + near : 1; let best = null, most = 0;
    for (const b of [aim, aim + 1, aim - 1, aim + 2]) if (b >= last && b + 3 < bars) { const v = good(b) - Math.abs(b - aim) * 0.4; if (good(b) && (best == null || v > most)) { best = b; most = v; } }
    if (best != null) naps.push(best);
  }
  if (naps.length < 4) { naps.length = 0; for (let b = 1; b + near < bars; b++) if (good(b) && (!naps.length || b - naps[naps.length - 1] >= near)) naps.push(b); }   // a slow song: wherever there is room
  return { naps, ducks: naps.filter((b, i) => i > 1 && i % 2 === 0 && b - naps[i - 1] > 3).map(b => b - 1) };
}
const ownCharts = new Map();
function ownChart(own, d) {
  const full = typeof cfg !== 'undefined' && !!cfg.full, key = [own.id, d, full].join(); if (ownCharts.has(key)) return ownCharts.get(key);
  const { data } = own, { N } = data, { start, bars } = ownPart(data, full), end = start + bars * N, t0 = data.beats[start], at = []; const pace = (data.beats[Math.min(end, data.beats.length - 1)] - t0) / (bars * N);
  for (let i = 0; i <= bars * N + N * 2; i++) at.push(start + i < data.beats.length ? Math.round((data.beats[start + i] - t0) * 1e6) : at[i - 1] + Math.round(pace * 1e6));
  for (let i = 1; i < at.length; i++) if (at[i] - at[i - 1] < 120000) at[i] = at[i - 1] + 120000;
  /* the melody on a grid of half beats, or quarter beats where the song is slow */
  const grid = pace > 0.72 ? 0.25 : 0.5, spots = new Map(); let low = 0, n = 0;
  for (const t of data.tune) { const beat = Math.round((t.b - start) / grid) * grid; if (beat < 0 || beat >= bars * N) continue; const o = spots.get(beat); if (!o || t.len > o.len) spots.set(beat, { beat, len: t.len, tone: t.tone }); low += t.tone; n++; }
  const up = n && low / n < 58 ? 12 : 0, line = [...spots.values()].sort((a, b) => a.beat - b.beat);
  const tune = line.map((t, i) => ({ beat: t.beat, bar: Math.floor(t.beat / N + 1e-9), tone: t.tone + up, beats: Math.max(grid, Math.min(4, i + 1 < line.length ? line[i + 1].beat - t.beat : 4, Math.max(grid, Math.round(t.len / grid) * grid))) }));
  const chords = []; for (let b = 0; b < bars * N; b++) { const c = data.chords[Math.min(data.chords.length - 1, start + b)], o = chords[chords.length - 1]; if (o && b % N && o.root === c.root && o.kind === c.kind) o.beats++; else chords.push({ root: c.root, kind: c.kind, beat: b, beats: 1 }); }
  const x = { N, bars, tune, chords, clock: clockFrom(at), ...ownCalls(tune, N, bars, at[bars * N] / 1e6, full), fill: DIFFS[d].fill, double: d === 2, lend: d === 0, rate: [3, 4.4, 5.6][d], gapOf: () => [540, 290, 185][d] };
  const c = invite(wrap(x, arrange(x), { id: own.id, diff: d, look: DIFFS[d].look, groove: N === 3 ? 'waltz' : 'pop', order: [[0, 1, 2, 3], [1, 0, 3, 2], [2, 1, 3, 0], [3, 0, 2, 1]][[...own.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 4], clip: own.audio ? { blob: own.audio, from: t0, own } : null }), d === 2 ? ['duck', 'frog', 'owl'] : d === 1 ? ['duck', 'frog'] : ['duck'], d);
  ownCharts.set(key, c); return c;
}

/* ---------- kept on this device ---------- */
const ownDb = () => new Promise((ok, no) => { const r = indexedDB.open('pawchestra', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const ownDo = (mode, f) => ownDb().then(db => new Promise((ok, no) => { const t = db.transaction('songs', mode), q = f(t.objectStore('songs')); t.oncomplete = () => { db.close(); ok(q && q.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }));
const ownAdd = x => OWN.set(x.id, { ...x, thai: x.audio ? 'มีเสียงเพลงจริง' : 'วงของเราเล่นให้', own: true });
async function ownLoad() { try { for (const x of (await ownDo('readonly', s => s.getAll())).sort((a, b) => a.at - b.at)) ownAdd(x); } catch (e) { console.warn('own songs', e && e.message); } }
async function ownOpen(files) {
  const errors = []; let last = null; problem('กำลังเปิดไฟล์');
  for (const f of files.slice(0, 20)) {
    try {
      const list = /\.midi?$/i.test(f.name) ? parseMidi(await f.arrayBuffer(), f.name) : parseLyrichord(await f.text());
      for (const s of list) { let h = 7; for (const c of s.name) h = (h * 31 + c.charCodeAt(0)) >>> 0; const x = { id: 'own-' + Date.now().toString(36) + '-' + OWN.size, at: Date.now() + OWN.size, look: OWN_LOOKS[h % 6], ...s }; ownChart({ ...x, id: 'try' }, 1); for (const k of [...ownCharts.keys()]) if (k.startsWith('try')) ownCharts.delete(k); ownAdd(x); last = x.id; try { await ownDo('readwrite', st => st.put(x)); } catch (e) { errors.push('เก็บเพลงไว้ในเครื่องไม่ได้ จะเล่นได้จนกว่าจะปิดหน้านี้'); } }
    } catch (e) { errors.push(`${f.name}: ${/[ก-๙]/.test(e.message) ? e.message : 'เปิดไม่ได้'}`); }
  }
  if (last) { world = OWN_WORLD; store.set('world', world); choose(last); } problem(errors.join(' · '));
}
async function ownDelete(id) { OWN.delete(id); for (const k of [...ownCharts.keys()]) if (k.startsWith(id + ',')) ownCharts.delete(k); for (const d of [0, 1, 2]) delete bests[id + ':' + d]; store.set('bests', bests); try { await ownDo('readwrite', s => s.delete(id)); } catch {} }
if (typeof module !== 'undefined') module.exports = { parseLyrichord, parseMidi, ownChart, ownPart, ownCalls };
