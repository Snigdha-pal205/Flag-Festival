# Opening artwork

These are separate generated PNG assets, kept in their original resolution and
transparency. They are composited with the live Sparky rig; the character is
not baked into any screen.

- `loading-overview-v3.png`: map, flag-building, jigsaw, catching and painting vignettes.
- `badge.png`: the Flag Festival title badge.
- `loading-frame-v3.png`: the slim PNG frame and dark empty track.
- `loading-fill-v2.png`: clean gradient progress fill, revealed by a clipping mask.
- `space.png`: the dark mystery-stage background.
- `play-orb.png`: an icon-only indigo/violet play disc with an ivory triangle; no visible text.
- `globe-stand.png`: separate painted meridian, stem and pedestal source.

`art.json` records source dimensions and visible alpha bounds. `js/entrance.js`
uses these bounds at render time; transparent padding is not stretched into
visible UI. The globe stand is assembled from source-image regions to retain
a circular hoop with a compact stem/base. Its turning Earth uses the locally
bundled NASA PNG (`assets/bg/globe-blue-marble.png`); source credits are beside it.

The intro has its own responsive frame. Desktop uses a left character/right
button composition. Portrait places the question and button above the cropped
character, then gives the globe the main stage. The regular landscape game
coordinate system is restored before the map begins.

The active loader uses a 400-stage-pixel-wide bar (about 31% of the desktop
composition), a 590-pixel badge and restrained label text. Bunting, balloons and larger activity stations frame the background edges,
leaving a clear central loading area. The
bar progresses smoothly without exceeding actual resource readiness. Earlier
PNG versions remain available but are excluded from the runtime preload list.

The active play button uses only the PNG icon, plus a quiet blue halo, an
expanding echo ring and a slow orbital glint. Hover brightens/lifts the disc;
pressing compresses it. Keyboard focus is visible and the accessible name is
retained without adding a label to the screen. Reduced motion disables the loops.

On a fresh visit, the loader accepts a tap (or Enter/Space) to enable sound.
It waits for both actual resource readiness and sound unlock before entering
the act. The spoken invitation must finish before the play icon is created;
clicking that icon starts the globe, without replaying the voice. Lip timing
comes from analyzed phonetic cues on the audio output clock, including silent gaps.
