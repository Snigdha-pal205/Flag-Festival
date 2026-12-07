<p align="center">
  <img src="assets/icon-180.png" width="88" height="88" alt="Flag Festival icon">
</p>
<h1 align="center">Flag Festival</h1>
<p align="center"><strong>Explore the world with Sparky — sort, build, catch and paint its flags.</strong></p>
<p align="center">A playful, story-driven flag-learning game for children aged 6–8. It runs in any modern browser on a phone, tablet or computer, with nothing to install.</p>
<p align="center">
  <a href="https://snigdha-pal205.github.io/Flag-Festival/"><img src="https://img.shields.io/badge/▶_Play_now-Live_demo-2ea44f?style=for-the-badge" alt="Play the live demo"></a>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/Ages-6–8-ff8a1f" alt="For ages 6 to 8">
  <img src="https://img.shields.io/badge/HTML5-JavaScript-f7df1e" alt="HTML5 and JavaScript">
  <img src="https://img.shields.io/badge/Three.js-r158-000000" alt="Three.js r158">
  <img src="https://img.shields.io/badge/Build_step-none-3d9bff" alt="No build step">
  <img src="https://img.shields.io/badge/Mobile-full_screen-8f3fe0" alt="Full screen on phones">
  <img src="https://img.shields.io/badge/Accounts_&_tracking-none-1fbf3f" alt="No accounts or tracking">
</p>
<p align="center">
  <a href="#game-tour">Game tour</a> · <a href="#how-a-game-flows">How a game flows</a> · <a href="#designed-for-young-children">Designed for children</a> · <a href="#run-locally">Run locally</a> · <a href="#architecture">Architecture</a>
</p>

![Flag Festival entrance with country-flag bunting, animal friends carrying mystery flags, and the Play button](docs/screenshots/title.jpg)

## What children do

Sparky invites the child to play, spins the globe and leads into a three-country map puzzle. The game now includes **195 countries across six continents**. Each round focuses on three nearby countries, keeping the map manageable.

| Step | What the child does |
| --- | --- |
| **Opening** | Meets Sparky, accepts the invitation and watches the globe choose a region. |
| **Map puzzle** | Fits three raised country pieces into highlighted slots on the tilted 3D map. |
| **Sort** | Moves ten shuffled flags into three matching trays. Counts vary each round. |
| **Jigsaw** | Sees a flag before Grumble splits it, then moves four pieces into outlined slots. |
| **Build** | Reassembles flag colours and emblems while ignoring distractors. |
| **Catch** | Catches the matching flag among falling look-alikes. |
| **Paint** | Restores the flag's colours after Grumble washes them away. |
| **Identify** | Finds each country's flag from three choices, then celebrates. |

Jigsaw, Build, Catch and Paint appear once per country in shuffled order: twelve activities per set. Country titles introduce each round. Sparky appears in the opening act, with picture-led instructions during gameplay.

| Region | Playable countries |
| --- | ---: |
| Africa | 54 |
| Asia | 47 |
| Europe | 45 |
| North America | 23 |
| South America | 12 |
| Oceania | 14 |

The catalog covers UN member states plus Vatican City (Holy See) and Palestine. Dependent territories are context land rather than separate rounds. See [worldwide content and validation](docs/worldwide-countries.md).

## How a game flows

```mermaid
flowchart LR
    Loading --> Sparky --> Globe --> Map["3-country map puzzle"]
    Map --> Sort["Sort ten flags"]
    Sort --> Activities["12 shuffled flag activities"]
    Activities --> Identify["Identify three flags"] --> Celebration
```

## Designed for young children

- **Children can try again.** They can move a misplaced jigsaw piece, repaint an area, and choose another flag.
- **Help arrives by itself.** If a child is stuck, hints highlight the answer and demonstrate a move.
- **Voice for pre-readers.** Spoken instructions guide each activity, and the speaker button repeats it.
- **The same flag, many ways.** Each flag appears in several activities for repeated recognition.
- **Calm, smooth motion.** Landing effects, gentle retries and celebrations respond to each action.
- **Big targets.** Pieces, paint jars and flags are large enough for small fingers on a phone.
- **Accurate content.** Flags use their own colours and proportions, including Nepal's two pennants. The map uses Natural Earth country outlines.

## Run locally

**Requirements:** a modern browser. Any simple web server will do; Python is shown here.

```bash
git clone https://github.com/Snigdha-pal205/Flag-Festival.git
cd Flag-Festival
python3 -m http.server 8080
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080) and press **PLAY**. There is no build step, no package install and no backend — the game is plain HTML, CSS and JavaScript.

To test flag sorting immediately, open [the sorting preview](http://127.0.0.1:8080/?game=sort).
It shuffles ten flag cards across three countries, with a random 2–6 copies per
country, and accepts dragging, tap-to-select then tap-board, or keyboard selection.
“Shuffle again” starts another preview round. In the normal story, sorting is
the first activity after the three-country map, before the shuffled flag activities.

For the playtest menu, open [the debug view](http://127.0.0.1:8080/?debug=1),
click **Debug**, or press **F2** locally. Choose any of the six continents,
three countries, a scene/activity and difficulty, then **Play selected**.
The first country supplies the active flag for single-flag activities.
Jigsaw and painting can skip their cloud introduction. **Restart test** repeats
the same selection; full-story testing keeps the selected region and countries.
Tests use a temporary profile, separate from saved progress. On hosted copies,
add `?debug=1` to enable the menu.

The map retains its tilted 3D board, raised countries and matching
pieces on round stands, with no country-name labels. Country polygons and
shared boundaries use a shared geographic data source. The map uses its original
soft ocean background; all empty slots stay dark blue with highlighted gold borders.
Drops anywhere inside or close to the correct country's outline snap into place,
with a generous screen-size-aware margin for children. Tap-to-place uses the
same margin; distant drops return gently to their stand.

The other activities use the supplied `assets/bg/river-meadow.png` artwork without a blur
or dark overlay. Sparky appears only in the opening act. Between activity rounds,
the country name appears in large glossy lettering with the activity underneath;
in-game guidance uses spoken instructions and brief picture-led prompts.

The gameplay skin uses original transparent PNG artwork in `assets/ui/`: cream main
boards, lavender parts trays, pearl reference cards, peach prompts, icon buttons, paint
pots, basket and rewards. Their shared roles are defined in `js/png-art.js`. Nine-slice rendering
keeps the rounded rims consistent on desktop and phone. Flag designs and geographic
outlines retain their original geometry. See `assets/ui/README.md`.

<details>
<summary><strong>Play on a phone</strong></summary>

- Open the [live demo](https://snigdha-pal205.github.io/Flag-Festival/) and hold the phone sideways. The first tap switches to full screen.
- **iPhone:** Safari cannot make a web page full screen. Use **Share → Add to Home Screen** — the game then opens full screen from its own icon.

</details>

## Architecture

Flag Festival is a **static, single-page web app**. A 3D world (Three.js / WebGL) is drawn underneath a flat SVG layer that holds buttons, cards and picture-led prompts. Both share one 1280 × 720 stage that stretches to fill any screen shape.

| Module | Responsibility |
| --- | --- |
| `js/world.js`, `assets/world/` | Worldwide catalog, six regions, focused map projections and added flag parts. |
| `js/content.js` | Original handcrafted flags, instruction lines and shared content. |
| `js/main.js` | Story flow, three-country selection, saved progress and fullscreen. |
| `js/story.js`, `js/scenes.js` | Loading, Sparky opening, globe spin, country intros and final identification. |
| `js/games/` | Map, sorting, jigsaw, Build, Catch and Paint scenes. |
| `js/three/` | WebGL renderer, waving flags, flag parts and raised map geometry. |
| `js/png-art.js`, `assets/ui/` | Hierarchical PNG boards, trays, prompts and icon controls. |
| `js/debug.js` | Scene and country selection for playtesting. |
| `js/ui.js`, `js/audio.js` | HUD, hints, buttons, sound effects and spoken instructions. |

Country data and shared artwork load behind the title screen. The next round is selected and its flag pictures/textures are prepared before gameplay begins. Rendering retains native display resolution up to DPR 3 (within GPU limits), with antialiasing and shadows. Brief loading slowdowns never permanently reduce image quality. Voice-over is paused; music and sound effects remain enabled.

## Privacy

There are no accounts, no ads, no analytics and no tracking. Progress is stored only in the browser's local storage on the child's own device. All runtime artwork, country data, animation files and fonts are hosted locally with the game.

## Credits

- **Game design and artwork direction:** [Snigdha-pal205](https://github.com/Snigdha-pal205).
- **Worldwide country catalog, flags and map outlines:** see [sources and licenses](assets/world/SOURCES.md). Natural Earth outlines are public domain; the adapted country catalog uses ODbL. The board slots and pieces share the same projected outlines.
- **3D rendering:** [Three.js](https://threejs.org/) r158 (MIT licence), included in `js/vendor/`.
- **Fonts:** [Fredoka](https://fonts.google.com/specimen/Fredoka) and [Lilita One](https://fonts.google.com/specimen/Lilita+One) from Google Fonts.

## Production / S3

Run `python3 scripts/build-s3.py` and upload the contents of `dist/`. Runtime assets are flat, ASCII-named and versioned; all 999 image files are copied byte-for-byte with SHA-256 verification. Fonts are local, and the loader waits for scene resources before starting. See [S3 deployment and readiness checks](docs/s3-deployment.md).
