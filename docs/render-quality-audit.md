# Rendering and flag artwork audit

The production build uses the same high-resolution renderer as the source game. The previous renderer could permanently drop to DPR 1 and disable shadows after loading or shader compilation caused a short slowdown. That downgrade has been removed. Native DPR is retained up to 3, within the GPU's texture/renderbuffer limits; antialiasing, shadows and anisotropic filtering remain enabled.

Worldwide flags now use their original SVGs for complete flags and jigsaw textures at 1536px. The 181 newer flags' 632 interactive colour masks were regenerated losslessly at 1280px. Paint and Build outlines follow the masks' alpha contours rather than bounding boxes. Paint borders are drawn above opaque masks. Hint targets land on opaque artwork, including emblems with holes. Paint hint animation uses a separate opacity layer without repainting or reuploading the full flag every frame. Texture, contour and alpha caches are bounded, and replaced Build hint meshes are disposed.

Animation and drag updates run before the render pass. Cloth normals update with the cloth each frame. New scenes compile shaders and perform their first upload/draw beneath the transition. Empty HUD render passes and hidden-tab rendering are skipped. Voice-over, recording downloads, speech synthesis and speaking mouth motion are disabled; music and effects remain available.

Validation:

- Source and S3 package: eight principal screens audited at DPR 2 / 2560 × 1440, with shadows retained and 1536px flag textures; no runtime errors or missing resources.
- Phone viewport at DPR 3 / 2532 × 1170: real pointer paint hit on Albania’s emblem passed; pulsing hint produced zero full-flag repaints. Dark paint jars retain the original PNG gloss instead of becoming flat black silhouettes.
- Frame pacing sample on this machine's Chrome/Apple M2: approximately 60 fps, 16.7ms median and 16.8ms p95, with no sampled frame above 50ms. These measurements describe this test device, not a guarantee for every device.
- One complete packaged Armenia/Azerbaijan/Georgia set: opening, map, sorting, all twelve flag activities, three identification rounds and final celebration passed. No transparent backing gaps; raw geography unchanged.
- All 181 newer flags: closed paint borders, original SVG-backed complete textures, 384,087 alpha samples with zero mismatches, and every hint anchor on opaque artwork.
- Voice regression: no recording downloads, synthesis calls or speech callbacks; dialogue resolves and effects still play.
- Deployment verification: all 1003 image files match their current source bytes, 1060 flat ASCII assets, all deployment hashes correct, and gzip sidecars decompress byte-for-byte.

Reproduce with the scripts in `scripts/`: `playtest-quality.cjs`, `playtest-flag-quality.cjs` (`FF_ALL_FLAGS=1`), `playtest-set.cjs`, `playtest-voice-off.cjs`, and `playtest-assets-ready.cjs`. Browser tests require an isolated Chrome CDP session on port 9805. `FF_GAME_URL=http://127.0.0.1:8081/` targets the packaged build for the quality and set tests.

## Mobile follow-up

Removed forced continent-wide matrix updates from point conversions and stopped recalculating target centres when the map view has not changed. Both SVG and 3D dragging now consume the latest pointer move once per animation frame, flushing the final release position before drop handling. Identical board PNG textures and panel rasters are reused through bounded caches; source artwork, render DPR and texture resolution are preserved.

`playtest-mobile-performance.cjs` exercises all six activities in an 844 × 390 viewport at DPR 3, with Chrome CPU throttling at 4×. The source run measured median intervals near 16.7ms and p95 near 16.8ms, with no sampled interval above 50ms. Its 100-event drag burst produced one move and retained the exact release coordinates. The Bhutan, Nepal, Fiji and Kiribati real-pointer zoom/drop regression also passed without changing geographic outlines. CPU-throttled desktop Chrome does not emulate a physical phone's GPU, thermals or browser extensions, so these results do not guarantee identical pacing on every phone.

Catch now unregisters each removed flag's updater and disposes its owned geometry/materials; flags blown out of the basket use the same cleanup. The packaged regression removed 30 flags and retained exactly two baseline world updaters, with all 30 geometries disposed. The final packaged 4× CPU run retained DPR 3 across every activity, reported no runtime errors, and had no sampled interval above 50ms. This remains a desktop-throttling test rather than physical-phone certification.
