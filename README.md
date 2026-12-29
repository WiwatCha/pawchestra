# Pawchestra

A four-lane rhythm game with a dog, a cat and a pig. Seven songs, plays in the browser on a phone or a computer.

**Play: https://wiwatcha.github.io/pawchestra/**

Keys `D` `F` `J` `K`, or touch. `Esc` pauses, `Space` starts.

- The dog fetches: tap spot on and it plays the next note for you.
- The cat naps: when its notes turn grey, do not tap the middle lanes.
- The pig chews slowly: tap and hold.

## Run and test

No build step. `python3 -m http.server`, then open http://localhost:8000.

`node --test tests/{rules,moves,trip,fx,songs,sync}_test.js` for the rules, `node tests/play_test.js` for whole rounds in a browser (needs Playwright).

## Credits

- Piano: Salamander Grand Piano V3 by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), shortened
- Crowd cheering: Gregor Quendel, www.gregorquendel.com, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), edited
- Other instruments: Fluid (R3) General MIDI, Frank Wen, MIT
- Font: Bai Jamjuree, SIL Open Font License 1.1
- Everything else in `assets/`: see [assets/LICENSE.txt](assets/LICENSE.txt)
- Songs: public domain melodies, arranged for this game

The game's own code has no open licence: all rights reserved. The assets above keep their own licences.
