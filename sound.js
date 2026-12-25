/* Sound: recorded instruments from the first game, played live. If a file cannot be read, a plain synth note stands in.
   Places inside the mp3 files: [start s, length s, recorded note, loop start, loop end]; every file starts with a click at 0.05 s. */
const KITS = {
  lantern: { kick: [0.3, 0.45], snare: [0.87, 0.45], stick: [1.44, 0.25], hat: [1.81, 0.16], crash: [2.66, 2.2], shaker: [6.0, 0.16],
    bass36: [6.28, 1.5, 36], bass40: [7.9, 1.5, 40], bass44: [9.52, 1.5, 44], bass48: [11.14, 1.5, 48],
    chord48: [14.38, 2.2, 48], chord53: [16.7, 2.2, 53], chord58: [19.02, 2.2, 58], chord63: [21.34, 2.2, 63],
    pad48: [30.86, 2.65, 48, 1.0, 2.6], pad54: [33.63, 2.65, 54, 1.0, 2.6], pad60: [36.4, 2.65, 60, 1.0, 2.6], pad66: [39.17, 2.65, 66, 1.0, 2.6] },
  keys: { key54: [24.94, 3.4, 54], key60: [31.98, 3.4, 60], key66: [39.02, 3.4, 66], key72: [46.06, 3.4, 72] },
  fx: { clean: [0.94642, 1.1024], level: [2.16884, 1.1074], soft: [5.36968, 1.9224] },
  crowd: { clapfew: [0.3, 2.9364], clapmany: [3.35637, 7.0], cheer1: [10.47637, 5.6], cheer2: [16.19637, 7.0], cheer3: [23.31637, 8.4] },
  voices: { bark: [0.3, 0.84], meow: [1.26, 0.5021], mew: [1.88206, 0.8695], purr: [2.87152, 5.45, 60, 0.6, 5.4] }
};
const Sound = {
  ctx: null, bus: null, kits: {}, failed: [],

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
      c.threshold.value = -10; c.ratio.value = 6; c.connect(this.ctx.destination); this.out = this.ctx.createGain(); this.out.gain.value = 0.7; this.out.connect(c); this.master = c;
    }
    if (this.ctx.state !== 'running') await Promise.race([this.ctx.resume(), new Promise(r => setTimeout(r, 1500))]);
    return this.ctx.state === 'running';
  },
  newBus() { this.stop(); this.bus = this.ctx.createGain(); this.bus.connect(this.out); },
  stop() {
    const b = this.bus; this.bus = null; if (!b) return;
    b.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03); setTimeout(() => b.disconnect(), 250);
  },
  now() { return this.ctx.currentTime; },
  /* when a moment of the audio clock reaches the ear, on performance.now()'s clock, in ms */
  heardMs(t) {
    const c = this.ctx, plain = performance.now() + (t - c.currentTime + (c.outputLatency || c.baseLatency || 0)) * 1000;
    const o = c.getOutputTimestamp && c.getOutputTimestamp();
    if (!o || !(o.contextTime > 0) || !(o.performanceTime > 0)) return plain;
    const exact = o.performanceTime + (t - o.contextTime) * 1000;
    return Math.abs(exact - plain) < 400 ? exact : plain;
  },
  sample(kit, name, t, amp, { semi = 0, dur = 0, attack = 0, release = 0.09 } = {}) {
    const k = this.kits[kit], v = KITS[kit][name]; if (!k || !this.bus) return null;
    const c = this.ctx, src = c.createBufferSource(), g = c.createGain(), rate = 2 ** (semi / 12), from = v[0] + k.shift;
    t = Math.max(t, c.currentTime);
    src.buffer = k.buf; src.playbackRate.value = rate; src.connect(g).connect(this.bus);
    if (attack) { g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + attack); } else g.gain.value = amp;
    if (v[4]) { src.loop = true; src.loopStart = from + v[3]; src.loopEnd = from + v[4]; src.start(t, from); } else src.start(t, from, v[1]);
    const stop = at => { g.gain.setTargetAtTime(0, at, release / 3); src.stop(at + release + 0.05); };
    if (dur) stop(t + dur);
    return { stop: () => stop(c.currentTime) };
  },
  note(part, midi, t, dur, amp) {
    const kit = part === 'key' ? 'keys' : 'lantern';
    if (!this.kits[kit]) return this.synth(midi, t, dur, amp * 0.4);
    const near = Object.entries(KITS[kit]).filter(([n]) => n.startsWith(part)).reduce((a, b) => Math.abs(b[1][2] - midi) < Math.abs(a[1][2] - midi) ? b : a);
    return this.sample(kit, near[0], t, amp, { semi: midi - near[1][2], dur, attack: part === 'pad' ? 0.12 : 0, release: part === 'pad' ? 0.3 : 0.12 });
  },
  synth(midi, t, dur, amp) {
    if (!this.bus) return null;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); t = Math.max(t, c.currentTime);
    o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((midi - 69) / 12); g.gain.setValueAtTime(amp, t);
    o.connect(g).connect(this.bus); o.start(t);
    const stop = at => { g.gain.setTargetAtTime(0, at, 0.04); o.stop(at + 0.2); };
    if (dur) stop(t + dur);
    return { stop: () => stop(c.currentTime) };
  },
  hit(name, t, amp) { if (!this.kits.lantern) return this.synth(name === 'kick' ? 36 : name === 'snare' ? 55 : 90, t, 0.05, amp * 0.5); return this.sample('lantern', name, t, amp); }
};
