"""Makes assets/orch.mp3 and its table orch.js: the instruments of the guest musicians.
Rendered from the Fluid (R3) General MIDI SoundFont (Frank Wen, MIT; Ubuntu package fluid-soundfont-gm).
Needs: fluidsynth, ffmpeg, numpy.   python3 tools/orchestra_sounds.py"""
import json, os, struct, subprocess, tempfile, wave
import numpy as np

SR, SF = 44100, '/usr/share/sounds/sf2/FluidR3_GM.sf2'
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# name: program, recorded notes, seconds kept, sustained (loops)
PITCHED = {
    'str': (48, [43, 50, 57, 64, 71, 78], 2.8, True), 'choir': (52, [55, 62, 69, 76], 2.8, True),
    'pizz': (45, [48, 57, 66, 75], 0.9, False), 'tuba': (58, [34, 41, 48], 1.2, False), 'brass': (61, [55, 62, 69, 76], 1.3, False),
    'flute': (73, [67, 74, 81, 88], 1.5, False), 'bell': (9, [76, 84, 92], 1.5, False), 'harp': (46, [48, 60, 72, 84], 1.4, False),
    'koto': (107, [57, 66, 75], 1.2, False), 'acc': (21, [55, 64, 73], 1.4, False), 'mar': (12, [60, 72, 84], 0.6, False),
    'timp': (47, [36, 43], 1.3, False), 'taiko': (116, [45], 1.0, False),
}
DRUMS = {'tamb': (0, 54, .35), 'ride': (0, 51, .8), 'open': (0, 46, .5), 'clap': (0, 39, .35), 'tri': (0, 81, .9), 'wood': (0, 76, .2),
         'jing': (0, 83, .4), 'toml': (0, 45, .6), 'tomh': (0, 50, .5), 'march': (48, 38, .4), 'cym': (48, 57, 2.2)}
HOLD, STEP = 3.2, 5.0   # seconds a key is down, seconds between two notes


def vlq(n):
    out = [n & 127]
    while n > 127:
        n >>= 7
        out.append(n & 127 | 128)
    return bytes(reversed(out))


def main():
    jobs = [(n, p, k, s, loop, 0) for n, (p, ks, s, loop) in PITCHED.items() for k in ks]
    jobs += [(n, kit, k, s, False, 9) for n, (kit, k, s) in DRUMS.items()]
    tick = lambda s: round(s * 960)          # 480 a beat at 120 a minute
    ev, last = b'', 0
    for i, (_, prog, key, _, _, ch) in enumerate(jobs):
        for at, msg in ((i * STEP, bytes([0xC0 | ch, prog])), (i * STEP + .2, bytes([0x90 | ch, key, 104])), (i * STEP + .2 + HOLD, bytes([0x80 | ch, key, 0]))):
            ev += vlq(tick(at) - last) + msg
            last = tick(at)
    ev += vlq(tick(3)) + b'\xff\x2f\x00'
    with tempfile.TemporaryDirectory() as tmp:
        mid, wav = tmp + '/a.mid', tmp + '/a.wav'
        open(mid, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 480) + b'MTrk' + struct.pack('>I', len(ev)) + ev)
        subprocess.run(['fluidsynth', '-ni', '-R', '0', '-C', '0', '-g', '0.8', '-r', str(SR), '-F', wav, SF, mid], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        with wave.open(wav) as w:
            a = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()).astype(np.float32).mean(1) / 32768
        out, table, at = [np.zeros(int(.3 * SR), np.float32)], {}, .3
        out[0][int(.05 * SR)] = .99          # the click every file starts with, see sound.js
        for i, (name, _, key, keep, loop, ch) in enumerate(jobs):
            b = a[int((i * STEP + .19) * SR):int((i * STEP + .2 + keep + .6) * SR)].copy()
            on = int(np.argmax(np.abs(b) > np.abs(b).max() * .02))
            b = b[max(0, on - 60):][:int(keep * SR)]
            b /= np.abs(b).max() / .7
            row = [round(at, 4), round(len(b) / SR, 4)] + ([key] if ch == 0 else [])
            if loop:                         # the end of the loop is blended into what comes before its start
                s, e, x = int(1.1 * SR), int(2.6 * SR), int(.35 * SR)
                u = np.linspace(0, np.pi / 2, x)
                b[e - x:e] = b[e - x:e] * np.cos(u) + b[s - x:s] * np.sin(u)
                b[e:e + 400] = b[s:s + 400]
                row += [1.1, 2.6]
            else:
                f = int(min(.12, keep * .3) * SR)
                b[-f:] *= np.linspace(1, 0, f) ** 1.5
            table[name + (str(key) if ch == 0 else '')] = row
            gap = np.zeros(int(.06 * SR), np.float32)
            out += [b.astype(np.float32), gap]
            at += (len(b) + len(gap)) / SR
        x = np.concatenate(out)
        with wave.open(wav, 'wb') as w:
            w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
            w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '80k', HERE + '/assets/orch.mp3'], check=True)
    with open(HERE + '/orch.js', 'w') as f:
        f.write('/* Made by tools/orchestra_sounds.py: where each instrument is inside assets/orch.mp3. Same form as KITS in sound.js. */\n')
        f.write('const ORCH_KIT = ' + json.dumps(table).replace('"', '') + ';\n')
    print(f'{len(jobs)} sounds, {len(x) / SR:.0f} s, {os.path.getsize(HERE + "/assets/orch.mp3") // 1024} KB')


main()
