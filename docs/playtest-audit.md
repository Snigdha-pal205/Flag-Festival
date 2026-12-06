# Frame and motion playtest

Completed one full South Asia set: India, Nepal and Bangladesh. The audit followed the normal opening, globe and map transition, ten-flag sort, every activity introduction, all twelve activities, three flag-identification rounds and the finish screen. Natural animation timing was retained; spoken audio was stubbed during automation and game actions were driven through the scene APIs.

Validation: no runtime errors; geographic data unchanged; no transparent samples within the continuous board backing (follow-up interior grid verified fully opaque); wrong/retry and correct actions exercised. Separate real pointer drags passed for sorting and building. Landscape phone screens checked for Jigsaw, Build, Paint and Identify. Opening invitation-before-button guard and complete PNG loading passed.

Fixes: shared continuous rim/backing surfaces for Jigsaw and both identification screens; integer-aligned raster slices; gentle board entrances; localized landing pulses and star impacts; basket squash/bounce; retry cues; one keyboard activation per finish button. Effects respect reduced-motion preferences and leave camera/pointer coordinates stable.

Run the integration audit with a local server on port 8080 and a separate Chrome debugging session on port 9805:

```sh
node scripts/playtest-set.cjs
```

Optional environment variables: `FF_CDP_URL`, `FF_GAME_URL`, `FF_TEST_OUTPUT`. Screenshots default to `/tmp/flag-festival-playtest`. This is an integration autoplay check, supplemented by pointer testing and visual inspection; it is not a substitute for classroom usability testing.

A follow-up focused check confirmed Enter activates replay once, the full interior sampling grid has alpha 255, and reduced-motion mode disables board movement and flying-star reactions.
