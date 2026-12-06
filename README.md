<p align="center">
  <img src="assets/icon-180.png" width="88" height="88" alt="Flag Festival icon">
</p>
<h1 align="center">Flag Festival</h1>
<p align="center"><strong>Help the animal friends win back their flags — and learn the flags of the world along the way.</strong></p>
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

## Why Flag Festival

Children piece together, build, catch and paint the same flag before trying to pick it out on their own.

Two animal friends have lost their flags. They march in carrying a big **"?"** and the name of their country. Each activity makes a friend livelier. After the activities, the child identifies each flag to give it back to its friend. The game ends with a parade.

## What children do

| Step | What the child does | What it builds |
| --- | --- | --- |
| **Opening parade** | Meets two friends carrying "?" flags with a country name. Pip the chick explains the mission. | A reason to care, and the country names. |
| **Map puzzle** | Fits both friends' countries into their slots on the 3D map. | Where the two countries are and what they look like. |
| **Flag jigsaw** | Sees the whole flag before Grumble splits it with lightning, then fits the four pieces into outlined slots. | The whole flag as one picture. |
| **Build the flag** | Builds the flag from felt parts — stripes first, then emblems — ignoring three extra pieces that don't belong. | The flag's parts and their order. |
| **Catch the flag** | Moves a basket to catch the right flag while Grumble drops look-alikes and wind gusts. | Telling a flag apart from similar ones. |
| **Paint the flag** | Watches Grumble wash the colours away and paints them back. The flag card offers a peek when needed. | Colours and layout of the flag. |
| **Choose the right flag** | After both friends finish their activities, identifies each friend's flag from the two choices and puts it in the box. | Remembering and recognising the flag. |
| **Final parade** | Watches both friends march with their real flags, with music and confetti. | A happy ending that rewards learning. |

Two country sets take turns on every PLAY.

| Set | Countries |
| --- | --- |
| **North Africa** | Algeria · Chad · Egypt · Libya · Niger · Sudan · Tunisia |
| **South Asia** | Afghanistan · Bangladesh · Bhutan · China · India · Nepal · Pakistan |

## Game tour

### A story to start

| Title screen on a phone | Opening parade |
| --- | --- |
| ![Title screen filling a phone held sideways](docs/screenshots/phone-title.jpg) | ![Two friends march on the path with question-mark flags naming Pakistan and Nepal](docs/screenshots/opening-parade.jpg) |
| **Fills any screen.** On phones it opens full screen after the first tap. | **Two friends, two mystery flags.** The country name is written on each "?" flag. |

### Find the countries

![South Asia map with India and Bangladesh missing and both pieces waiting on stands](docs/screenshots/map.jpg)

### Piece it together, then build it

| Build the flag | Flag jigsaw |
| --- | --- |
| ![India's flag to build, with real parts and three extra pieces on a big wooden board](docs/screenshots/build.jpg) | ![Nepal's flag jigsaw half completed in a wooden frame](docs/screenshots/jigsaw.jpg) |
| **Stripes first, then the emblem.** Three extra pieces give the child something to compare. | **Move pieces until they fit.** A piece stays where the child drops it on the board and can be picked up again. |

### Catch it, then paint it

| Catch the flag | Paint the flag |
| --- | --- |
| ![Basket catching Pakistan's flag while Grumble drops other flags](docs/screenshots/catch.jpg) | ![Nepal's flag painted in its own colours, matched against the flag card](docs/screenshots/colour.jpg) |
| **Catch the matching flag.** The target stays visible while the flags fall. | **Paint the colours back.** Grumble's rain washes the flag grey. The child can tap the flag card for a peek at the colours. |

### Identify the flags, then celebrate

![Andy the ant receives Pakistan's real flag and the screen says HOORAY](docs/screenshots/reveal.jpg)

<details>
<summary><strong>The final parade</strong></summary>

![Two friends march on the path with the real flags of Pakistan and Nepal, with confetti](docs/screenshots/final-parade.jpg)

</details>

## How a game flows

```mermaid
flowchart LR
    Play([PLAY]) --> Parade["Opening parade<br/>2 friends with '?' flags"]
    Parade --> Map["Map puzzle<br/>both friends' countries"]
    Map --> Activities["8 shuffled activities<br/>Jigsaw, Build, Catch and Paint for both flags"]
    Activities --> Reveal["Identify each flag<br/>'?' becomes the real flag"]
    Reveal --> Final(["Final parade<br/>real flags + confetti"])
```

Before each flag activity, a short intro shows **which friend** it is for. A strip at the top tracks each friend's progress as they finish their activities.

## Designed for young children

- **Children can try again.** They can move a misplaced jigsaw piece, repaint an area, and choose another flag.
- **Help arrives by itself.** If a child is stuck, Pip points, then glows the answer, then shows the move.
- **Voice for pre-readers.** Pip speaks every instruction aloud (with on-screen words), and the speaker button repeats it.
- **The same flag, many ways.** Each flag is met in five different activities, which is what makes it stick.
- **Calm, smooth motion.** Slow, soft animations; nothing flashes or overlaps the words a child is reading.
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
click **Debug**, or press **F2** locally. Choose South Asia or North Africa,
three countries, a scene/activity and difficulty, then **Play selected**.
The first country supplies the active flag for single-flag activities.
Jigsaw and painting can skip their cloud introduction. **Restart test** repeats
the same selection; full-story testing keeps the selected region and countries.
Tests use a temporary profile, separate from saved progress. On hosted copies,
add `?debug=1` to enable the menu.

The map retains its tilted 3D wooden board, raised countries and matching
pieces on round stands, with no country-name labels. Country polygons and
shared boundaries retain the existing geographic data. The map uses its original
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

<details>
<summary><strong>For grown-ups</strong></summary>

Press and hold **Grown-ups** on the title screen for two seconds to open settings: turn music on or off, or reset progress. Progress is saved only in that browser.

</details>

## Architecture

Flag Festival is a **static, single-page web app**. A 3D world (Three.js / WebGL) is drawn underneath a flat SVG layer that holds buttons, cards, the friends and Pip's speech bubbles. Both share one 1280 × 720 stage that stretches to fill any screen shape.

```mermaid
flowchart TB
    Content["content.js<br/>countries · flags · lines"] --> Flow
    Geo["geo.js · geo-asia.js<br/>map outlines"] --> Map3D
    Flow["main.js<br/>story flow · progress"] --> Story["story.js<br/>parades · intros · reveal"]
    Flow --> Games["games/<br/>map · colour · jigsaw · catch · build"]
    Story --> Friends["friends.js<br/>animal friends · flags · progress strip"]
    Games --> Three["three/<br/>renderer · flags · map board"]
    Map3D["three/map3d.js"] --> Three
    Games --> HUD["ui.js<br/>Pip · buttons · bubbles"]
    Three --> Screen[["WebGL canvas"]]
    HUD --> Screen2[["SVG overlay"]]
    Audio["audio.js<br/>music · sounds · voice"] -.-> Flow
```

| Module | Responsibility |
| --- | --- |
| `index.html`, `css/` | The page, the stage and the rotate-your-device prompt. |
| `js/content.js` | All content in one place: countries, flag parts and colours, look-alikes, Pip's lines. |
| `js/main.js` | Story and activity order, progress saved in the browser, full screen on phones. |
| `js/story.js` | Opening and final parades, step intros and the "choose the right flag" reveal. |
| `js/friends.js` | The six animal friends, their moods, their flags (name flag → real flag) and the progress strip. |
| `js/games/` | Activity scenes, including Jigsaw, Build, Catch, and Paint. |
| `js/three/` | Renderer and backgrounds, waving cloth flags, flag parts, the 3D map board and characters. |
| `js/flags.js`, `js/geo*.js` | Flag drawing from parts, and the map outlines for both regions. |
| `js/ui.js`, `js/audio.js` | Pip, buttons and speech bubbles; synthesised music, sound effects and spoken lines. |
| `assets/` | Artwork: backgrounds, characters, friend frames, flag art and icons. |

### Built to run smoothly

- **Loads only what it needs.** The title screen comes first; other pictures load in the background, and only the two friends in play are downloaded.
- **Light assets.** Animation frames use WebP and every picture is sized to how large it appears on screen.
- **Adapts to the device.** Phones use lighter rendering settings, and if a device falls below about 45 fps the game automatically lowers its drawing quality until it runs smoothly.
- **Never freezes.** Friend pictures are prepared in the background without blocking the screen.

## Privacy

There are no accounts, no ads, no analytics and no tracking. Progress is stored only in the browser's local storage on the child's own device. The only external request is for the Google Fonts used for lettering.

## Credits

- **Game design and artwork direction:** [Snigdha-pal205](https://github.com/Snigdha-pal205).
- **Map outlines** use [Natural Earth 1:10m Admin 0, India POV](https://www.naturalearthdata.com/blog/admin-0-countries-point-of-views/) (public domain). Shared borders are simplified together. The board, pieces, and slots use the same outlines, including larger coastal islands.
- **3D rendering:** [Three.js](https://threejs.org/) r158 (MIT licence), included in `js/vendor/`.
- **Fonts:** [Fredoka](https://fonts.google.com/specimen/Fredoka) and [Lilita One](https://fonts.google.com/specimen/Lilita+One) from Google Fonts.
