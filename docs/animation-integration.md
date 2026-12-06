# Supplied character animation

The game uses the Sparky character supplied in `animation/`. The seven exports
share the same Spine 4.2 skeleton, painted parts and retargeting runtime; packs
1 and 7 contain the same Water Splash action. The game loads one shared runtime
from `animation/sparky-animations 3/`, without copying or changing the source packs.
Keep that directory structure and its bundled runtime license when serving the game.

`js/explorer.js` adapts the supplied player to the existing guide API. It loads
the skeleton and painted mesh profile before enabling Play, keeps the package's
fixed 432 × 540 camera, and crops the character at the waist. Lower body slots
are excluded from this bust view, including during moving poses. The guide is
paused while hidden, and uses the supplied player's animation mixing.

The opening uses `0Final/Idle/Lookaround_Wow`, followed by the supplied vocal
motion and rig mouth attachments for “Keya Khelaga Puzzle”. Water Splash supplies
the anticipation/body action for the globe gesture. A native shoulder/elbow
rotation solver brings the right wrist to the globe contact, retaining the
original limb lengths and painted sleeve/hand meshes. The wrist snap starts
the globe's spin, followed by a coasting stop and map transition. Thumbs Up 2
provides the celebration and tap response. Idle EB supplies breathing/blinks;
N Front Run is available through the existing hop response. The sleep clip is
retained in the supplied resources but is not part of this opening.

The supplied dialogue resources contain motion and mouth cues, not recorded
speech. The game's existing `puzzleOpening` audio remains the spoken line.

`js/story.js` owns the opening timings, world-space globe contacts, destination
and transition. The three-country map, shuffled flag activities, and final
flag selections retain their existing flow.

The loader uses separate PNG badge, frame and fill assets over an illustrated
preview of the map, build, catch, jigsaw and paint activities. `assets/intro/`
contains the original assets and their render-time alpha bounds. Progress
reflects skeleton, painted profile and artwork readiness. On a fresh visit the completed loader waits for one tap or Enter/Space to
unlock browser sound. A tap during loading is also accepted. Once resources
and sound are ready, it transitions into a dark, subtle space background.

Sparky enters slowly, plays the authored look-around, then asks
“Kya… khelega puzzle?” with an eyebrow lift and a two-beat mouth sequence.
The original recorded take is preserved as `assets/audio/puzzle-opening.mp3`.
`puzzle-invitation.wav` inserts .582 seconds at the measured .238-second word
break, with no pitch or playback-rate changes. Rhubarb Lip Sync 1.14.0's
language-independent phonetic recognizer analyzes this final recording;
`puzzle-invitation.json` contains the resulting mouth cues, including the pause.
The browser preloads audio and cues together, plays one source node and samples
cues from the Web Audio output timestamp (currentTime fallback). The painted
face explicitly receives the same cue, overriding the authored vocal mouth
track. No guessed per-syllable timer or frame-delta clock drives this line.
The invitation always plays as recorded speech before the response button is
created. The opening awaits audio completion, holds briefly, then exposes the
icon-only button. The play action does not replay the invitation. Orientation
changes only rebuild the visible bubble; they do not trigger speech or mouth
animation. An explicit `invitationFinished` guard protects the ordering.

The side button is an icon-only PNG disc (`play-orb.png`) with an ivory play
triangle, indigo/violet face and fine gold rim. No text is displayed on the
button. CSS adds a restrained blue halo, echo ring, orbital glint and press
response. It accepts pointer, Enter and Space, and never
auto-starts the globe. Reduced motion disables the button effects.

`FF.introFrame` allows the intro to fill portrait as well as landscape screens.
Desktop uses a left/right composition; portrait stacks the dialogue and Start
above the waist-cropped character, then shifts focus to the globe. The loading
screen shows a complete activity-preview inset on portrait. Layout reflows on
rotation while waiting for Start. Scene cleanup restores the regular game
coordinate system before the three-country map opens. The supplied skeleton's
fixed painted camera and native limb lengths remain unchanged.

The globe uses the locally bundled NASA Blue Marble image; see
`assets/bg/globe-credits.md` for the original source and credits. A separate painted PNG supplies the rear meridian, stem and navy/brass
pedestal. Its source regions are assembled with a compact base so the complete
globe fits the screen. A soft atmospheric rim surrounds the PNG-textured Earth.
The normal spin lasts 8.2 seconds and covers seven complete revolutions plus
the destination alignment. Quadratic easing gives constant angular drag and
zero final velocity. Forty-four angular thresholds trigger rounded synthesized
"toi" sounds through the existing effects bus. Their spacing grows with the
slowing rotation and their pitch falls; the stop plays a confirmation chord.
Sounds are generated from current rotation updates, so they cease on scene
exit rather than continuing on an independent interval. Music ducks for the
spin and restores on completion or cleanup.

Implementation references:
- NASA Earth imagery: https://svs.gsfc.nasa.gov/2915/
- Frame timing: https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame

The refined loader uses `loading-overview-v3.png`, `loading-frame-v3.png` and
`loading-fill-v2.png`. Bunting, balloons and larger activity stations occupy the outer edges;
the central sky/field is reserved for the badge and slim loader. The frame is
400 × approximately 34 stage units; portrait scales it to a maximum width of
270. Progress animation trails actual resource milestones and must reach 100%
before the transition. The portrait preview is clipped in its parent coordinate
system so its complete source image remains visible inside rounded corners.
