/* Sound: recorded instruments, played live. If a file cannot be read, a plain synth note stands in.
   Places inside the mp3 files: [start s, length s, recorded note, loop start, loop end]; every file starts with a click at 0.05 s. */
const KITS = {
  lantern: { kick: [0.3, 0.45], snare: [0.87, 0.45], stick: [1.44, 0.25], hat: [1.81, 0.16], crash: [2.66, 2.2], shaker: [6.0, 0.16],
    bass36: [6.28, 1.5, 36], bass40: [7.9, 1.5, 40], bass44: [9.52, 1.5, 44], bass48: [11.14, 1.5, 48],
    chord48: [14.38, 2.2, 48], chord53: [16.7, 2.2, 53], chord58: [19.02, 2.2, 58], chord63: [21.34, 2.2, 63],
    pad48: [30.86, 2.65, 48, 1.0, 2.6], pad54: [33.63, 2.65, 54, 1.0, 2.6], pad60: [36.4, 2.65, 60, 1.0, 2.6], pad66: [39.17, 2.65, 66, 1.0, 2.6] },
  keys: { key54: [24.94, 3.4, 54], key60: [31.98, 3.4, 60], key66: [39.02, 3.4, 66], key72: [46.06, 3.4, 72] },
  fx: { clean: [0.94642, 1.1024], level: [2.16884, 1.1074], soft: [5.36968, 1.9224] },
  crowd: { clapfew: [0.3, 2.9364], clapmany: [3.35637, 7.0], cheer1: [10.47637, 5.6], cheer2: [16.19637, 7.0], cheer3: [23.31637, 8.4] },
  orch: typeof ORCH_KIT === 'undefined' ? {} : ORCH_KIT,
  voices: { bark: [0.3, 0.84], meow: [1.26, 0.5021], mew: [1.88206, 0.8695], purr: [2.87152, 5.45, 60, 0.6, 5.4] }
};
const SLOW = { pad: 0.12, str: 0.07, choir: 0.14 };   // seconds these take to swell
const Sound = {
  ctx: null, bus: null, kits: {}, failed: [], volume: { band: 1, tap: 1 }, into: null,

  async load() {
    await Promise.all(Object.keys(KITS).map(async name => {
      try {
        const r = await fetch(`assets/${name}.mp3`);
        if (!r.ok) throw new Error(String(r.status));
        const buf = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await r.arrayBuffer()), d = buf.getChannelData(0);
        let click = 0;  // how much silence this decoder left in front
        for (let i = 0; i < buf.sampleRate * 0.25; i++) if (Math.abs(d[i]) > Math.abs(d[click])) click = i;
        this.kits[name] = { buf, shift: click / buf.sampleRate - 0.05 };
      } catch (e) { this.failed.push(name); console.warn('sound', name, e.message); }
    }));
  },
  /* only from a click or a key: the browser keeps sound locked until then */
  async unlock() {
    if (!this.ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const c = this.ctx.createDynamicsCompressor();
      c.threshold.value = -10; c.ratio.value = 6; /* room above the loudest chords of the hardest songs */ const top = this.ctx.createGain(); top.gain.value = 0.87; c.connect(top).connect(this.ctx.destination); this.out = this.ctx.createGain(); this.out.gain.value = 0.58; this.out.connect(c); this.master = top;
      this.room = this.ctx.createConvolver(); this.room.normalize = true; this.room.buffer = this.echo(1.5); this.send = this.ctx.createGain(); this.send.gain.value = 0.16; this.out.connect(this.send).connect(this.room).connect(c);
    }
    if (this.ctx.state !== 'running') await Promise.race([this.ctx.resume(), new Promise(r => setTimeout(r, 1500))]);
    return this.ctx.state === 'running';
  },
  /* the hall the band plays in: noise that dies away, darker as it goes */
  echo(sec) {
    const c = this.ctx, n = Math.round(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0, x = 7 + ch * 31; for (let i = 0; i < n; i++) { x = Math.imul(x ^ x >>> 15, 2246822519) + 0x9e3779b9 | 0; const u = i / n, k = 0.55 - 0.45 * u; low += ((x >>> 0) / 2147483648 - 1 - low) * k; d[i] = i < c.sampleRate * 0.012 ? 0 : low * (1 - u) ** 3.2; } }
    return b;
  },
  wet(v) { if (this.send) this.send.gain.setTargetAtTime(v, this.ctx.currentTime, 0.2); },
  /* taps go to `bus`, the band to `band`, so each has its own volume */
  newBus() { this.stop(); const make = v => { const x = this.ctx.createGain(); x.gain.value = v; x.connect(this.out); return x; }; this.bus = make(this.volume.tap); this.band = make(this.volume.band); },
  loud(what, v) { this.volume[what] = v; const x = what === 'band' ? this.band : this.bus; if (this.ctx && this.bus && x) x.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02); },
  /* everything f plays belongs to the band */
  asBand(f) { this.into = this.band; try { f(); } finally { this.into = null; } },
  stop(slow = 0.03) {
    const list = [this.bus, this.band]; this.bus = this.band = null;
    for (const b of list) if (b) { b.gain.cancelScheduledValues(this.ctx.currentTime); b.gain.setTargetAtTime(0, this.ctx.currentTime, slow); setTimeout(() => b.disconnect(), slow * 8000 + 50); }
  },
  now() { return this.ctx.currentTime; },
  /* a real recording (import.js): only the last two are kept decoded. It sounds as if from the next room until the band is full */
  tapes: new Map(),
  async tape(clip) {
    const kept = this.tapes.get(clip.own.id); if (kept) return kept;
    const b = await this.ctx.decodeAudioData(await clip.blob.arrayBuffer()); this.tapes.set(clip.own.id, b); while (this.tapes.size > 2) this.tapes.delete(this.tapes.keys().next().value); return b;
  },
  clip(clip, t0, level = 4) {
    const b = this.tapes.get(clip.own.id); if (!b || !this.band) return; const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), at = Math.max(t0, c.currentTime + 0.01);
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = this.OPEN[level]; g.gain.value = 0.62; s.connect(f).connect(g).connect(this.band); s.start(at, Math.max(0, clip.from + at - t0)); this.door = f;
  },
  OPEN: [900, 1700, 3200, 6500, 20000],
  opened(level) { if (this.door) this.door.frequency.setTargetAtTime(this.OPEN[level], this.ctx.currentTime, 0.12); },
  /* when a moment of the audio clock reaches the ear, on performance.now()'s clock, in ms */
  heardMs(t) {
    const c = this.ctx, plain = performance.now() + (t - c.currentTime + (c.outputLatency || c.baseLatency || 0)) * 1000;
    const o = c.getOutputTimestamp && c.getOutputTimestamp();
    if (!o || !(o.contextTime > 0) || !(o.performanceTime > 0)) return plain;
    const exact = o.performanceTime + (t - o.contextTime) * 1000;
    return Math.abs(exact - plain) < 400 ? exact : plain;
  },
  sample(kit, name, t, amp, { semi = 0, dur = 0, attack = 0, release = 0.09 } = {}) {
    const k = this.kits[kit], v = KITS[kit][name]; if (!k || !v || !(this.into || this.bus)) return null;
    const c = this.ctx, src = c.createBufferSource(), g = c.createGain(), rate = 2 ** (semi / 12), from = v[0] + k.shift;
    t = Math.max(t, c.currentTime);
    src.buffer = k.buf; src.playbackRate.value = rate; src.connect(g).connect(this.into || this.bus);
    if (attack) { g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + attack); } else g.gain.value = amp;
    if (v[4]) { src.loop = true; src.loopStart = from + v[3]; src.loopEnd = from + v[4]; src.start(t, from); } else src.start(t, from, v[1]);
    const stop = at => { g.gain.setTargetAtTime(0, at, release / 3); src.stop(at + release + 0.05); };
    if (dur) stop(t + dur);
    return { stop: () => stop(c.currentTime) };
  },
  note(part, midi, t, dur, amp) {
    const kit = part === 'key' ? 'keys' : /^(chord|pad|bass)$/.test(part) ? 'lantern' : 'orch';
    if (!this.kits[kit]) return this.synth(midi, t, dur, amp * 0.4);
    const near = Object.entries(KITS[kit]).filter(([n, v]) => v.length > 2 && n.replace(/\d+$/, '') === part).reduce((a, b) => Math.abs(b[1][2] - midi) < Math.abs(a[1][2] - midi) ? b : a);
    return this.sample(kit, near[0], t, amp, { semi: midi - near[1][2], dur, attack: SLOW[part] || 0, release: SLOW[part] ? 0.3 : 0.12 });
  },
  synth(midi, t, dur, amp) {
    if (!(this.into || this.bus)) return null;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); t = Math.max(t, c.currentTime);
    o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((midi - 69) / 12); g.gain.setValueAtTime(amp, t);
    o.connect(g).connect(this.into || this.bus); o.start(t);
    const stop = at => { g.gain.setTargetAtTime(0, at, 0.04); o.stop(at + 0.2); };
    if (dur) stop(t + dur);
    return { stop: () => stop(c.currentTime) };
  },
  hit(name, t, amp) { if (KITS.orch[name]) return this.sample('orch', name, t, amp); if (!this.kits.lantern) return this.synth(name === 'kick' ? 36 : name === 'snare' ? 55 : 90, t, 0.05, amp * 0.5); return this.sample('lantern', name, t, amp); }
};
