/* Renders songs without a player in front of them, and measures the mix: does it clip, does the band cover the player's own notes,
   does every musician who joins make it fuller?   node tests/mix_test.js [folder for wav files] [song ...] */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.resolve(__dirname, '..'), OUT = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null, only = process.argv.slice(3);
const PAGE = '<!DOCTYPE html><meta charset=utf-8>' + ['chart', 'songs', 'orch', 'sound', 'band', 'solo'].map(f => `<script src="${f}.js"></script>`).join('');
const server = http.createServer((q, r) => { if (q.url === '/') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(PAGE); } const f = path.join(ROOT, q.url); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'audio/mpeg' }); fs.createReadStream(f).pipe(r); });
/* what is measured: a guest who asks, alone; the bars of the first solo with a player who throws and catches on every beat; or the bars after it, where only the song is */
const render = async ([id, level, who, sec, keep, guest, solo]) => {
  if (!Sound.kits.keys) await Sound.load();
  const song = songOf(id), chart = buildChart(id, 1), look = WORLDS[song.world].look, nap = chart.barAt[chart.naps[1]], o = chart.solos[0], from = guest != null ? nap : solo ? o.start : o.to, n = Math.round(44100 * sec), c = new OfflineAudioContext(1, n, 44100);
  Sound.ctx = c; Sound.out = c.createGain(); Sound.out.gain.value = 0.58; const comp = c.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 6; Sound.out.connect(comp); const top = c.createGain(); top.gain.value = 0.87; comp.connect(top).connect(c.destination);
  Sound.room = c.createConvolver(); Sound.room.buffer = Sound.echo(1.5); Sound.send = c.createGain(); Sound.send.gain.value = COLOURS[look].wet; Sound.out.connect(Sound.send).connect(Sound.room).connect(comp);
  Sound.bus = c.createGain(); Sound.bus.connect(Sound.out); Sound.band = c.createGain(); Sound.band.connect(Sound.out);
  const at = us => 0.1 + (us - from) / 1e6, inside = us => at(us) >= 0 && at(us) < sec;
  if (who !== 'tap') Sound.asBand(() => { for (const p of bandParts(chart, look, { who: () => guest || 0 })) if ((!p.level || chart.order.indexOf(p.level - 1) < level) && inside(p.us) && !!p.ask === (guest != null)) p.f(at(p.us)); });
  if (who !== 'band') for (const x of chart.notes) if (!x.grey && inside(x.at)) { const t = at(x.at); if (x.lane === 0) { Sound.hit('kick', t, 0.75); Sound.hit('stick', t, 0.25); if (x.tone) Sound.note('key', x.tone, t, 0.7, 0.7); } else if (x.lane === 3) { Sound.note('key', x.tune || x.tone + 24, t, x.len / 1e6, 0.7); Sound.note('bass', x.tone + 12, t, x.len / 1e6, 0.6); } else Sound.note('key', x.tone, t, 0.7, 0.7); }
  if (solo) for (let k = 0; k < chart.beats; k++) { const lane = [1, 2, 0, 3][k], up = chart.us(o.bar * chart.beats + k), copy = chart.us((o.bar + 1) * chart.beats + k), down = chart.us((o.bar + 2) * chart.beats + k), tone = chart.voice(lane, down);
    if (who !== 'band') { Sound.note('key', chart.voice(lane, up), at(up), 0.8, 0.75); Sound.note('key', tone, at(down), 0.7, 0.7); if (lane === 0) Sound.hit('kick', at(down), 0.75); }
    if (who !== 'tap') soloVoice(solo === true ? 4 : solo, chart.voice(lane, copy), at(copy), chart.beatUs / 2e6, 1); }
  const d = (await c.startRendering()).getChannelData(0); let peak = 0, sum = 0; for (const v of d) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
  /* `on`: only the quarter second after each note of the player, because that is where the band could cover it; bars in which the player rests say nothing */
  let on = 0, many = 0; for (const x of chart.notes) if (!x.grey && inside(x.at)) { const a = Math.round(at(x.at) * 44100); for (let i = a; i < Math.min(d.length, a + 11025); i++) { on += d[i] * d[i]; many++; } }
  let wav = null; if (keep) { const q = new Int16Array(d.length); for (let i = 0; i < d.length; i++) q[i] = Math.max(-1, Math.min(1, d[i])) * 32767; const u = new Uint8Array(q.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); wav = btoa(s); }
  return { peak, on: 10 * Math.log10(on / many + 1e-12), db: 10 * Math.log10(sum / d.length + 1e-12), wav, failed: Sound.failed };
};
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const browser = await chromium.launch(), url = `http://127.0.0.1:${server.address().port}/`; let bad = 0;
  const { SONGS, buildChart } = require('../songs.js'), list = SONGS.map(s => s.id).filter(id => !only.length || only.includes(id));
  const work = async () => {
    const page = await browser.newPage(); page.on('pageerror', e => { bad++; console.log(e.message); }); await page.goto(url);
    const go = a => page.evaluate(`(${render})(${JSON.stringify(a)})`);
    for (let id; (id = list.shift());) {
      const tap = await go([id, 0, 'tap', 14]), bands = []; for (const l of [0, 1, 2, 3, 4]) bands.push(await go([id, l, 'band', 14])); const all = await go([id, 4, 'both', 14, !!OUT]);
      const own = await go([id, 4, 'tap', 9, false, null, true]), under = await go([id, 4, 'band', 9, false, null, 2]), loud = await go([id, 4, 'both', 9, false, null, true]);
      /* a guest asking, alone, against the player's own piano: about as loud */
      const bar = buildChart(id, 1).barUs / 1e6, ask = []; for (const w of [0, 1, 2, 3, 4]) ask.push((await go([id, 0, 'band', bar, false, w])).db - tap.on);
      if (OUT) { const pcm = Buffer.from(all.wav, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(88200, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); fs.writeFileSync(`${OUT}/${id}.wav`, Buffer.concat([h, pcm])); }
      const ok = all.peak <= 1 && loud.peak <= 1 && own.db - under.db > -4.5 && tap.on - bands[4].on > -1.5 && bands[4].on - bands[0].on > 3 && bands[1].on - bands[0].on > 1 && ask.every(x => x > -9 && x < 2) && !all.failed.length; if (!ok) bad++;
      console.log(`${ok ? 'ok  ' : 'BAD '} ${id.padEnd(12)} taps ${tap.on.toFixed(1)} dB · band ${bands.map(b => b.on.toFixed(1)).join(' ')} · all ${all.db.toFixed(1)} peak ${all.peak.toFixed(2)} · solo ${own.db.toFixed(1)} against ${under.db.toFixed(1)} peak ${loud.peak.toFixed(2)} · asks ${ask.map(x => (x > 0 ? '+' : '') + x.toFixed(1)).join(' ')}`);
    }
    await page.close();
  };
  await Promise.all([work(), work(), work(), work()]); await browser.close(); server.close(); assert.equal(bad, 0);
})();
