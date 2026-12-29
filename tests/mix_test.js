/* Renders songs without a player in front of them, and measures the mix: does it clip, does the band cover the player's own notes,
   does every musician who joins make it fuller?   node tests/mix_test.js [folder for wav files] [song ...] */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.resolve(__dirname, '..'), OUT = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null, only = process.argv.slice(3);
const PAGE = '<!DOCTYPE html><meta charset=utf-8>' + ['chart', 'songs', 'orch', 'sound', 'band'].map(f => `<script src="${f}.js"></script>`).join('');
const server = http.createServer((q, r) => { if (q.url === '/') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(PAGE); } const f = path.join(ROOT, q.url); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'audio/mpeg' }); fs.createReadStream(f).pipe(r); });
const render = async ([id, level, who, sec, keep, guest]) => {
  if (!Sound.kits.keys) await Sound.load();
  const song = songOf(id), chart = buildChart(id, 1), look = WORLDS[song.world].look, nap = chart.barAt[chart.naps[1]], from = guest == null ? Math.max(0, chart.us(chart.beats * 4)) : nap, n = Math.round(44100 * sec), c = new OfflineAudioContext(1, n, 44100);
  Sound.ctx = c; Sound.out = c.createGain(); Sound.out.gain.value = 0.58; const comp = c.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 6; Sound.out.connect(comp); const top = c.createGain(); top.gain.value = 0.87; comp.connect(top).connect(c.destination);
  Sound.room = c.createConvolver(); Sound.room.buffer = Sound.echo(1.5); Sound.send = c.createGain(); Sound.send.gain.value = COLOURS[look].wet; Sound.out.connect(Sound.send).connect(Sound.room).connect(comp);
  Sound.bus = c.createGain(); Sound.bus.connect(Sound.out); Sound.band = c.createGain(); Sound.band.connect(Sound.out);
  const at = us => 0.1 + (us - from) / 1e6, inside = us => at(us) >= 0 && at(us) < sec;
  if (who !== 'tap') Sound.asBand(() => { for (const p of bandParts(chart, look, { who: () => guest || 0 })) if ((!p.level || chart.order.indexOf(p.level - 1) < level) && inside(p.us) && !!p.ask === (guest != null)) p.f(at(p.us)); });
  if (who !== 'band') for (const x of chart.notes) if (!x.grey && inside(x.at)) { const t = at(x.at); if (x.lane === 0) { Sound.hit('kick', t, 0.75); Sound.hit('stick', t, 0.25); if (x.tone) Sound.note('key', x.tone, t, 0.7, 0.7); } else if (x.lane === 3) { Sound.note('key', x.tune || x.tone + 24, t, x.len / 1e6, 0.7); Sound.note('bass', x.tone + 12, t, x.len / 1e6, 0.6); } else Sound.note('key', x.tone, t, 0.7, 0.7); }
  const d = (await c.startRendering()).getChannelData(0); let peak = 0, sum = 0; for (const v of d) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
  let wav = null; if (keep) { const q = new Int16Array(d.length); for (let i = 0; i < d.length; i++) q[i] = Math.max(-1, Math.min(1, d[i])) * 32767; const u = new Uint8Array(q.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); wav = btoa(s); }
  return { peak, db: 10 * Math.log10(sum / d.length + 1e-12), wav, failed: Sound.failed };
};
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const browser = await chromium.launch(), url = `http://127.0.0.1:${server.address().port}/`; let bad = 0;
  const { SONGS, buildChart } = require('../songs.js'), list = SONGS.map(s => s.id).filter(id => !only.length || only.includes(id));
  const work = async () => {
    const page = await browser.newPage(); page.on('pageerror', e => { bad++; console.log(e.message); }); await page.goto(url);
    const go = a => page.evaluate(`(${render})(${JSON.stringify(a)})`);
    for (let id; (id = list.shift());) {
      const tap = await go([id, 0, 'tap', 14]), bands = []; for (const l of [0, 1, 2, 3, 4]) bands.push(await go([id, l, 'band', 14])); const all = await go([id, 4, 'both', 14, !!OUT]);
      /* a guest asking, alone, against the player's own piano: about as loud */
      const bar = buildChart(id, 1).barUs / 1e6, ask = []; for (const w of [0, 1, 2, 3, 4]) ask.push((await go([id, 0, 'band', bar, false, w])).db - tap.db);
      if (OUT) { const pcm = Buffer.from(all.wav, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(88200, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); fs.writeFileSync(`${OUT}/${id}.wav`, Buffer.concat([h, pcm])); }
      const ok = all.peak <= 1 && tap.db - bands[4].db > -3.5 && bands[4].db - bands[0].db > 3 && bands[1].db - bands[0].db > 1 && ask.every(x => x > -4.5 && x < 5) && !all.failed.length; if (!ok) bad++;
      console.log(`${ok ? 'ok  ' : 'BAD '} ${id.padEnd(12)} taps ${tap.db.toFixed(1)} dB · band ${bands.map(b => b.db.toFixed(1)).join(' ')} · all ${all.db.toFixed(1)} peak ${all.peak.toFixed(2)} · asks ${ask.map(x => (x > 0 ? '+' : '') + x.toFixed(1)).join(' ')}`);
    }
    await page.close();
  };
  await Promise.all([work(), work(), work(), work()]); await browser.close(); server.close(); assert.equal(bad, 0);
})();
