<h1 align="center">Alley Pally 27</h1>

<p align="center"><a href="https://alley-pally-27-khpaaa-preview.freebuff.site/"><img src="docs/images/home.webp" alt="Alley Pally 27 home screen" width="100%"></a></p>

<p align="center"><b>A darts game where you throw every dart yourself.</b></p>

<p align="center"><a href="https://alley-pally-27-khpaaa-preview.freebuff.site/">▶ Play it now</a> &nbsp;·&nbsp; phone, computer and Xbox &nbsp;·&nbsp; unofficial fan project</p>

Twenty real pros, a 3-D board and a career that ends in a world final. Hold to focus, release when the rings meet. Every dart is scored against the real measurements of a board, down to the millimetre.

| | |
|---|---|
| <img src="docs/images/match.webp" alt="At the oche."> | <img src="docs/images/walk-on.webp" alt="The walk-on."> |
| **At the oche.** Live scores, checkout routes and a heart rate that shakes your aim. | **The walk-on.** Tunnel, lights and music made live in the browser. |
| <img src="docs/images/career.webp" alt="Your own pro."> | <img src="docs/images/dart-lab.webp" alt="The dart lab."> |
| **Your own pro.** Create a player and climb five rounds to world number one. | **The dart lab.** Barrels, shafts, flights and points, each with a trade-off. |
| <img src="docs/images/pub-games.webp" alt="Pub games."> | <img src="docs/images/practice.webp" alt="Practice."> |
| **Pub games.** Around the Clock, Bob’s 27 and 180 Hunt. | **Practice.** Scoring and checkout drills with a heat map. |

The computer players are tuned by simulating full legs until their averages sit close to the real player’s. [See how close they get](#how-the-ai-plays).

> **Unofficial fan project.** Not affiliated with, endorsed by or connected to the PDC, EA
> Sports, Alexandra Palace or any professional darts organisation. There are no official
> logos, photos, kit designs, broadcast footage or licensed recordings in this project:
> players are drawn as original stylised avatars, and every walk-on track is an original
> synth loop generated live in the browser (Web Audio). Real names and statistical records
> are used as public factual information. Game ratings (OVR and attribute bars) are this
> game’s own numbers, not official ratings.

---

## Play it now

- **Live link:** https://alley-pally-27-khpaaa-preview.freebuff.site/
- **Phone:** open the link and tap. Nothing to install, and the phone layout is unchanged.
- **Xbox:** open the link in Microsoft Edge on the console and press a button on your pad. If the pad only moves a cursor, hold the Xbox (Menu) button to switch Edge into gamepad mode. A web page in Edge sees the pad only after you press a button on it. The game recognises Xbox / a connected pad and turns on Xbox mode by itself.
- **Offline copy:** download the whole game as one file from the site footer, or from `/download/Alley-Pally-27-Offline.html` on the live site (about 4.5 MB, fonts and artwork inside). It plays from a USB stick or any browser with no internet.
- Edge on Xbox does not support downloads, so on the console use the live link, not the file.

### Run from source

```bash
npm install
npm run dev        # http://localhost:3000
```

Open the address, click anywhere once to start audio, then press **PLAY A MATCH** or pick a
mode from the header. The production build is made with `npm run build` and served with
`npm run preview`.

### Controls

| Action | Mouse / touch | Keyboard | Xbox controller |
| --- | --- | --- | --- |
| Move the aim | Move the pointer over the board | Arrow keys (hold **Shift** for fine control) | Left stick (push a little for fine aim) |
| Start the focus ring | Press and hold on the board | Hold **Space** | Hold **A** (or right trigger) |
| Throw | Release the button / finger | Release **Space** | Release **A** |
| Pause / resume a match | **MENU** button | — | **Start** or **B** |
| Menus | Click / tap | Arrow keys + Enter / Esc | D-pad or left stick to move, **A** select, **B** back, **LB / RB** switch tabs, **Start** pause |

The focus ring closes on the sweet ring once per 1.18 seconds (faster hardware shortens the
cycle, some barrels lengthen it). Release when the shrinking ring meets the sweet ring for a
near-perfect dart. The timing quality controls how far your dart can stray; a steady hand and
composure control how much the reticle sways. Every dart is resolved against real board
geometry: inner bull 6.35 mm, outer bull 15.9 mm, trebles 99–107 mm, doubles 162–170 mm from
the centre.

### Xbox mode (TV layout and controller)

Xbox mode is a separate console layout, not the phone page stretched to a TV:

- **Turns on automatically** when the browser reports Xbox, when a controller is connected, or with `?xbox=1` / `#xbox` in the address. The controller button in the top bar (and the controller icon on phones) switches it on or off; the choice is saved. `?xbox=0` forces the normal layout.
- **10-foot interface:** on TV-sized screens everything scales up (1.25× at 1080p, 1.6× at 4K), buttons and type get bigger, and the highlighted control gets a thick lime ring with a glow. The highlight jumps to the main action on every screen and into every dialog (pause, results, player picker, party cards).
- **Controller hints bar** along the bottom always shows what A, B, LB/RB, Start and the stick do right now — menu hints in menus, throw hints while you are at the oche.
- **Throwing:** left stick moves the aim across the real board, hold **A** to start the focus ring, release **A** when the rings meet. **B** or **Start** pauses, **B** in the pause card resumes.
- **Menus:** D-pad or left stick moves spatially (up/down/left/right by screen position, not tab order), auto-repeats when held, and scrolls the page to keep the highlight in view. **B** goes back (closes a dialog, leaves a screen, skips the walk-on). **LB / RB** switch tabs in Customize, Store and Practice.
- **Keyboard on TV:** arrow keys move the highlight, Enter selects, Esc goes back — the same focus engine, so a USB keyboard works on the console too.
- **Phone version stays the same:** phones get the original touch layout; the controller button is hidden there unless Xbox mode is on.

---

## What is in the game

### Modes
- **Quick match** — Littler vs van Veen, 2026 Final Rematch, best of 3 sets at Alexandra Palace.
- **Exhibition** — choose both pros, venue (Ally Pally, Winter Gardens, Crown pub), set length, start score (301/501/701), Pro or Elite difficulty, and throw for Player 1.
- **Road to Ally Pally (career)** — create a custom pro (name, nickname, nation, archetype, look) and climb five rounds: #15, #10, #5, #2 and world #1 in the final. Every win pays prize money, boosts your ratings and saves automatically.
- **Pub & Party Hub** — Around the Clock (fastest time), Bob’s 27 (highest score) and 180 Hunt (most T20s in 27 darts), each with a saved personal best.
- **Practice Lab** — Scoring Lab (10 visits, live average, heat map) and Checkout Lab (5 random finishes, 3 darts each, route hints).
- **Walk-ons** — a live tunnel ceremony with original synth entrances before every match.

### Customize Hub
- **Dart Lab** — 4 barrels, 3 shafts, 3 flights and 3 points, each with real trade-offs (sway, timing window, ring speed), plus primary, secondary and shaft colours on a live dart preview.
- **Player Apparel** — home colours, away white and blackout kits; your custom pro’s colours carry into the avatar.
- **Walk-On & Entrance** — five synth entrance themes with different moods, tempos and preview playback.
- **Player Identity** — profile card, live stats and career pro card.

### Store
Coins are earned by playing (win +160, loss +40, each 180 +25, nine-darter +500, career round
bonuses). Gear and cosmetics unlock permanently on this device. Everything is cosmetic or
trade-off based — no pay-to-win stat checks.

### Save data
All progress, loadouts, unlocks, records and an unfinished career live in `localStorage` on
this device. Nothing is sent to a server. There is no account and no online play.

---

## Real players, real data (snapshot: 23 Dec 2026)

The roster holds 20 real pros with 12-month 3-dart average, checkout %, T20 hit rate, 180s
per match, win rate and titles, compiled from LiveDarts 12-month performance figures (to
23 Dec 2026) with OcheData / PDC / Wikipedia for career context. Highlights:

| Player | Avg | Checkout % | T20 % | 180s / match |
| --- | --- | --- | --- | --- |
| Luke Littler | 101.60 | 45.4 | 49.8 | 5.7 |
| Luke Humphries | 100.29 | 42.1 | 46.3 | 4.1 |
| Gerwyn Price | 98.17 | 45.2 | 43.6 | 3.8 |
| Nathan Aspinall | 98.06 | 44.4 | 46.2 | 4.4 |
| Gary Anderson | 97.16 | 40.6 | 42.7 | 5.4 |
| Wessel Nijman | 96.96 | 44.9 | 39.1 | 3.0 |
| Kevin Doets | 96.92 | 42.7 | 43.2 | 4.2 |
| Gian van Veen | 96.57 | 46.8 | 40.5 | 3.3 |

The remaining roster (Clayton, van Gerwen, Ross Smith, Wade, Bunting, Schindler, Rock,
Searle, Noppert, Dobey, Woodhouse, Wattimena) follows in `src/data/players.ts`.

### How the AI plays
- The AI uses a double-out checkout solver (`bestRoute` in `src/game/rules.ts`): it follows
  the best route from 170 down, sets up preferred doubles, avoids D1/bogey leaves and
  handles bogeys (starting a visit on 1 cannot be finished, as in real darts).
- Each pro has two calibrated AI rates in `AI_CALIBRATION` (`src/data/players.ts`): an
  effective T20 hit rate and a base double hit rate. They were fitted by simulating full
  501 legs and matching each player’s real 12-month average and checkout %, so the AI plays
  like the real player’s numbers. **Pro** uses these rates; **Elite** adds roughly 4–5% to
  scoring and double accuracy.
- Sway: a miss at a treble usually drops into that number’s single bed (82%), doubles favour
  strong numbers (D20, D16, D18, D12…) and the bull is harder than any double.
- Sample calibration check (100 mirror legs per entry, seed fixed in `npm test`):

  | Player | Difficulty | Sim avg (real) | Sim checkout (real) |
  | --- | --- | --- | --- |
  | Luke Littler | Pro | 99.53 (101.60) | 41.7% (45.4%) |
  | Gian van Veen | Pro | 96.04 (96.57) | 44.7% (46.8%) |
  | Gerwyn Price | Pro | 99.62 (98.17) | 51.0% (45.2%) |
  | Stephen Bunting | Pro | 93.98 (95.11) | 39.2% (37.6%) |
  | Jermaine Wattimena | Pro | 93.45 (92.68) | 33.8% (37.2%) |
  | Luke Littler | Elite | 104.94 (101.60) | 48.5% (45.4%) |

  Longer runs sit closer to the real values (the calibration check uses 1,000–1,200 legs per
  player); single-leg results always vary, as they do in real darts.

---

## Under the hood

- **Stack:** Vite 6, React 19, TypeScript, Three.js, lucide-react, self-hosted Barlow
  Condensed + Inter fonts. No backend, no tracking, no external assets at runtime.
- **3D board:** `src/components/Dartboard3D.tsx` builds the board face from a canvas texture
  drawn from the same `RING` millimetre geometry used by the rules, adds a metal spider, a
  dart mesh with flight animation and impact marker, a contracting focus ring, reticle sway
  driven by composure, equipment, heart rate and match pressure. If WebGL is unavailable a
  plain fallback board is shown.
- **Engine:** `src/game/engine.ts` handles darts, busts (the whole visit scores nothing),
  visit totals (180s / 140+ / 100+), checkout attempts, highest checkout, nine-darters, legs,
  sets and AI visits. `src/game/rules.ts` holds board scoring, the checkout solver and target
  label helpers.
- **Rewards:** `src/App.tsx` adds coins, XP, level-ups, 180s, nine-darters and career round
  bonuses to the saved profile when a match result is recorded.
- **Audio:** `src/game/audio.ts` synthesises all sound with Web Audio — crowd ambience, cheers,
  busts, walk-on loops and UI clicks. No audio files are shipped.

### Project layout

```
public/images/          Generated original artwork (crowd, pub, lab, dart workbench)
public/manifest.webmanifest  Web app manifest (installable where supported)
scripts/make-offline.mjs     Packs the built game into one offline HTML file
site/                   Hosting manifest + Worker that serves dist/ (Freebuff Sites)
vercel.json             Vercel build settings (framework vite, output dist)
src/
  App.tsx               App shell, navigation, profile, rewards, routing between screens
  components/           Avatar, Graphics, PlayerCard, PlayerPicker, Dartboard3D,
                        boardTexture, ControllerBar (Xbox hint bar)
  data/                 players (roster + AI calibration), equipment, party games
  game/                 rules, engine, engine.test.ts, setup, storage, audio,
                        xbox.ts (controller + TV mode: detection, focus, button mapping)
  screens/              Home, Exhibition, WalkOn, Match, Career, Party, PartyGame,
                        Practice, Customize, Store
  styles.css + styles/  CSS partials (base, home, exhibition, match, career, party,
                        customize, xbox)
```

### Commands

```bash
npm install       # install dependencies
npm run dev       # dev server on http://localhost:3000 (host 0.0.0.0)
npm run build     # type-check + production build into dist/ + one-file offline game
npm run preview   # serve dist/ on http://localhost:3000
npm test          # engine, checkout solver, stats and AI calibration checks (tsx)
```

`npm run build` also writes `dist/download/Alley-Pally-27-Offline.html`, the self-contained
copy linked from the site footer.

`npm test` runs 449 checks: board geometry, dart scattering, the checkout solver, bust and
checkout rules, visit-stat counting, a nine-darter, career ladder and data sanity, plus AI
calibration against real averages and checkout rates.

---

## Hosting

- The live preview is hosted on Freebuff Sites (Cloudflare) at https://alley-pally-27-khpaaa-preview.freebuff.site/ — `site/manifest.json` and `site/worker.mjs` serve `dist/`.
- The repository has `vercel.json`, so importing `ZakEdwardsCode/pdc-27` at vercel.com builds with `npm run build` and publishes `dist/` with no extra settings. Deploying to Vercel needs the Vercel account login, so the link above is the hosted copy used for this build.

## Known limitations

- Xbox mode was built against the standard Gamepad API and tested with a simulated Xbox pad in a desktop browser; it has not been run on a physical Xbox. Edge on Xbox must be in gamepad mode (hold the Xbox / Menu button to switch).
- Edge on Xbox does not support downloads; the single-file offline copy is for phones, PCs, USB sticks and other browsers.
- Single-player only, and fully offline: no online multiplayer, leaderboards or cloud sync.
- Saves are tied to one browser/device (`localStorage`). Clearing site data resets progress.
- Elite difficulty is a modest accuracy step-up, not a separate AI brain.
- The 3D board needs WebGL. On very old devices the fallback board still lets you play, but
  3D dart flights are not drawn.
- Real walk-on tracks are not included; every entrance is an original synth loop. They are
  inspired by the mood of each player’s entrance, not the licensed song.
- Statistics are a 23 Dec 2026 snapshot and do not update live.

## Credits and disclaimer

Built as a fan-made, non-commercial tribute to darts and the Ally Pally atmosphere. Player
names, nicknames and career facts belong to their respective owners and are used for
identification and commentary. No PDC, EA Sports, Alexandra Palace or sponsor marks are used.
If you are a rights holder and want something changed or removed, please open an issue.
