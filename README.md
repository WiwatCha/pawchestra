# Pawchestra

A four-lane rhythm game with a dog, a cat and a pig on tour. Eighteen songs in six places, and an animal orchestra that joins in as you play well. Plays in the browser on a phone or a computer.

**Play: https://wiwatcha.github.io/pawchestra/**

Keys `D` `F` `J` `K`, touch, or a piano on a MIDI cable. `Esc` pauses, `Space` starts.

One rule for the eyes: **what falls is yours to tap, what rises is not.**

- Throw and catch: twice in a song the lanes go empty and a guest listens. Tap any lane, as often as you like: every tap throws a note up, in tune with the song, and the guest plays it after you. Two bars later the same notes fall back in the same lanes and in the same rhythm, and you catch them. There is no wrong tap while throwing. Whoever throws less than three gets the rest from the guest. A caught note pays three times over, and the caught phrase stays in the music to the end of the song. The page with the result plays it again, and it is on the picture to share. `#riffs`, `solo.js`, and `solosOf` in `songs.js`.
- The dog fetches: tap spot on and it plays the next note for you.
- The cat naps: when its notes turn grey, do not tap the middle lanes. A tap together with a note the dog brings there is playing along, and does not wake it.
- The pig chews slowly: tap and hold.
- Call and answer: while the cat naps, a guest musician plays the melody, and its notes rise from the line: a frog (drums), a duck (flute), an owl (violin) or a bear (tuba). Who comes first depends on the place. The golden bars after it are the answer, most of them in the rhythm that was just heard. Every right tap lights a lamp; with all lamps lit the guest joins the orchestra to the end, plays along, and makes every note worth one time more. If not, it leaves and asks again at the next nap. When all four are in, the whole band asks and wants every note.
- A tap that no note was waiting for costs 50 points and one lamp, so tapping everything does not pay.
- The first page: the dog, the cat and the pig look over the edge of the stage and follow the finger with their eyes; a pat on the nose gets an answer, and every 26 seconds the cat has to sneeze. The story is six small scenes. Everybody sees it once after pressing start, also with old stars, and can skip it; after that it has its own button. A new game begins with it again.
- How to play (button on the page with the songs): ten short lessons, one for each way to play. Two hands show it on the real lanes, then the player tries the same notes. The lesson for a new trick opens before the first song that has it; one button skips it.
- The very first song begins right after the story, without a page of songs and without lessons. The player learns while playing: the first note of the dog, the cat and the pig, and the first empty bar, wait on the line until a lane is tapped.
- The four guests are seen to play what is heard: the frog strikes with the drums, the duck plays the melody, the owl's bow goes with the beat, the bear blows the notes of the tuba. They cheer with the dog, the cat and the pig, and the one who waits for an answer hopes along: a hop for every right tap, a fright for a wrong one.
- Guests with tricks: ducks cross the road (drum on the middle lanes), a frog rides a fish to the lily pad in the other lane, an owl puts out the light half way.
- Two notes at once, tied by a gold bar, from the second place on. Several keys at once count one by one, each in its own lane.
- The game learns by itself how steadily early or late you tap, within limits, and the timing page sets it by hand.
- One star for getting home (8 of 10 notes) or for having all four guests in the band, two and three for good timing. The crown is for three stars without one slip, with every apple held to its end.
- After a song one button goes on to the next.
- Three difficulties, hats, a song of the day (with a best score for that day, and now and then in a sad minor key), a timing page, a picture to share.
- MIDI piano (in the settings): the keyboard is cut in four parts, from left to right the dog, the cat, the cat and the pig, and any key in a part counts. The range can be set for a small keyboard. Chrome and Edge only; Safari has no Web MIDI.
- Your own songs: open a `.lyrichord` file or a MIDI file. It stays in the browser and is sent nowhere.

## Files

| File | What it does |
|---|---|
| `rules.js` | Judging, points, call and answer, throw and catch, the ducks. No drawing, no sound |
| `songs.js`, `chart.js` | The songs as text, where the guests ask, the places, and how a melody becomes notes for four lanes |
| `band.js`, `sound.js`, `orch.js` | Who plays what in the orchestra, the sounds |
| `game.js`, `stage.js`, `guests.js`, `world.js`, `way.js`, `board.js`, `fx.js` | The round and all pictures |
| `solo.js` | Throw and catch: the thrown notes, the guest who copies them, and the phrase that stays |
| `plates.js` | How large the painted places are and where their lamps are. Written by `art/cut.py`, not by hand |
| `lessons.js` | How to play: the ten lessons, on the real rules and pictures |
| `title.js`, `tale.js` | The first page with the three big faces, and the story. All drawn in code, no picture files of their own |
| `bgm.js` | The music of the first page and the story (an original tune in seven moods, played by the game's own instruments), and the small sounds of buttons and jokes. Silent on the song page and in rounds |
| `save.js` | Three save slots, starting over with one step back, and a code to carry a game to another device. The game still saves by itself after every song; timing, volume and own-file songs stay with the device |
| `sync.js` | Learns a player's steady offset |
| `midi.js` | A piano as the four lanes |
| `menu.js`, `import.js` | Everything outside a round, songs from files |
| `moves.js`, `trip.js` | How the animals and the guests move (every pose is worked out from the song, `guests.js` draws it), the way home |

## The painted places and poses

The town of every place is a picture (`assets/place-*.png`), once with its lamps on and once at dusk. `world.js` draws the sky behind it and switches the lamps on one by one as the band gets better. To paint one again:

1. `art/prompts/*.txt` are the orders, one for each picture. `python3 art/paint.py` gives them to the Codex command line tool.
2. `python3 art/cut.py RAW FORGE` turns the paintings of the places into real pixels and finds the lamps. FORGE is a copy of [agent-sprite-forge](https://github.com/0x0funky/agent-sprite-forge) (MIT).
3. `python3 art/poses.py POSES` does the same for the six poses, after `pixel_look.py master` of that project has read them.

The raw paintings (23 MB) are on the branch `sprite-forge-raw`, not here.

## Run and test

No build step. When a script or the style changes, raise `?v=` in `index.html`, so nobody plays with a half-old copy. `python3 -m http.server`, then open http://localhost:8000 (http://localhost:8000/#songs skips the first page).

- `node --test tests/{rules,moves,trip,fx,sync,songs,import,midi,plates}_test.js`: the rules, every song on every difficulty, files from outside. About a second.
- `node tests/play_test.js [folder for pictures, or -] [1/3 | song,song]`: a pretend player plays all eighteen songs in a browser on six screens (needs Playwright). Without a part it takes about five minutes.
- `node tests/lesson_test.js [folder for pictures, or -] [part of a name]`: the lessons, played by the hands and by a pretend player, and a pretend piano. About a minute.
- `node tests/title_test.js [folder for pictures, or -]`: the first page and the story on six screens. About two minutes.
- `node tests/save_test.js [folder for pictures and sound files, or -]`: save slots, codes (also broken ones), when the music plays, and how loud each mood is. About half a minute.
- `node tests/keys_test.js`: several keys at once, through the browser's real keyboard input. About a minute.
- `node tests/mix_test.js`: renders every song and measures that nothing clips and the orchestra does not cover the player's own notes. About a minute.

## Credits

- Piano: Salamander Grand Piano V3 by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), shortened
- Crowd cheering: Gregor Quendel, www.gregorquendel.com, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), edited
- Other instruments: Fluid (R3) General MIDI, Frank Wen, MIT
- Font: Bai Jamjuree, SIL Open Font License 1.1
- Everything else in `assets/`: see [assets/LICENSE.txt](assets/LICENSE.txt)
- Songs: public domain melodies, arranged for this game, and one of its own

The game's own code has no open licence: all rights reserved. The assets above keep their own licences.
