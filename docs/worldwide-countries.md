# Worldwide expansion

195 playable countries across six game regions:

| Region | Countries |
| --- | ---: |
| Africa | 54 |
| Asia | 47 |
| Europe | 45 |
| North America | 23 |
| South America | 12 |
| Oceania | 14 |

A normal round selects a region, chooses an anchor country, then two nearby countries. This keeps the three-country board focused. All countries are selectable in the debug menu, including small island states. The same flag definitions feed sorting, jigsaw, Build, Catch, Paint and final identification.

Only the selected countries' PNG flag parts are preloaded for a round. All data and flag artwork ship with the game; country selection requires no third-party API. Loading waits for the worldwide catalog before opening the debug menu or starting a session.

The existing board styles, 3D map perspective, forgiving snapping, meadow gameplay background and opening act remain. Microstates have visible location markers and enlarged stand/drag pieces. Long country titles wrap or fit within their panels. The catalog has 195 countries (UN members plus the two observer states); dependent territories are context land rather than separate rounds.

## Validation

- All 195 country records have flag parts and valid focused map geometry.
- Each of the 181 added flags was rendered from its playable parts and compared with the source SVG; mean channel difference stayed below 1 out of 255.
- Map and Build scenes exercised on all six continents.
- One complete new European set (United Kingdom, France, Germany) completed opening, map, sorting, all twelve activities and all three final identification rounds. The automated run checked runtime errors, unchanged raw geography and opaque frame interiors. Speech was stubbed, so this does not validate recorded voice timing.
- Landscape phone previews checked Vatican City/Monaco/San Marino, Kiribati/Tuvalu/Nauru and long Caribbean names.

Re-run catalog/flag rendering checks with a local game tab open in a Chrome CDP session:

```sh
node scripts/playtest-world.cjs
```

Run a complete set (Chrome CDP defaults to port 9805, game server to port 8080):

```sh
FF_REGION=europe FF_COUNTRIES=united-kingdom,france,germany node scripts/playtest-set.cjs
```

See [asset sources and licenses](../assets/world/SOURCES.md). These automated checks do not replace classroom usability testing or a manual review of every country in every activity.

Armenia paint regression: `node scripts/playtest-armenia.cjs` uses actual pointer clicks on its three jars/stripes and waits for the celebration and level completion callback. The flag importer maps blended border pixels to declared SVG colours, preserving their artwork without requiring extra paint tasks.

## Small-country focus and loading flags

Picking up a small country smoothly enlarges and centres its true outline within the existing map frame. The background, frame, controls and piece stands stay fixed. The viewport clips zoomed geography to the board; outline textures redraw at the zoom resolution, and country colours use isolated materials so stand pieces cannot disappear. Hit testing uses the inverse map transform and refreshes projected borders throughout the animation. Correct placement and rejected/cancelled drags restore the overview; tap-to-select keeps the close-up until placement. Raw country coordinates remain unchanged.

`node scripts/playtest-map-focus.cjs` checks landscape phone pointer drags for Bhutan, Nepal, Fiji and Kiribati, forgiving drops, overview restoration, tap placement and retry. The map also respects reduced-motion preferences.

The loader shows three different local country flag assets each time it opens. Its next selection excludes the previous three countries, including after a refresh when local storage is available. The clean background asset and exact built-in image-generation prompt are in `assets/intro/loading-world-clean-v2.png` and `assets/intro/loading-world-clean-v2.prompt.txt`. Portrait mode uses the same artwork in its preview card. `node scripts/playtest-loading-flags.cjs` checks five title entries and a portrait preview.

The left tabletop and leaning puzzle board also use the changing flag artwork: four shaped pieces on the table, and an assembled flag jigsaw below. They are composited from local flag sources with shadows, highlights and the board perspective. The loading regression compares pixel signatures for both left displays between title entries, as well as checking the selected countries.
