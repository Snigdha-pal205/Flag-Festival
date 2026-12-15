# S3 production build

Build with Python 3 (standard library only):

```sh
python3 scripts/build-s3.py
python3 scripts/serve-build.py --port 8081
```

Open `http://127.0.0.1:8081/`. Deploy the **contents of `dist/`** as the website root. The source directories remain organised for editing; the deployable site has one flat `assets/` directory with no subdirectories, spaces, percent-encoded names or non-ASCII filenames. Scripts and styles are bundled into versioned root files. All country data, character rig modules, animation atlases, fonts, images and audio resolve locally under that flat directory. There are no runtime Google Fonts or country API requests.

`dist/asset-manifest.json` records source paths, deployed paths, media types, sizes, SHA-256 values and original source hashes. The build asserts that every image byte matches the source: **no resize, palette reduction or lossy compression** runs on images. The loading optimization adds full-resolution lossless WebP variants, verified against every decoded RGBA pixel of the original PNGs; both originals and variants remain available. The build itself copies their bytes unchanged. Skeletons, fonts and audio are also copied unchanged. Original animation names inside the rig remain intact; only deployment filenames and file references change.

## Upload

With AWS CLI installed and configured, preview an upload:

```sh
python3 scripts/deploy-s3.py --bucket YOUR_BUCKET
```

Upload when ready:

```sh
python3 scripts/deploy-s3.py --bucket YOUR_BUCKET --apply
```

Use `--prefix games/flag-festival` to host beneath a prefix. The uploader publishes HTML **last**, retains old hashed assets for already-open games, sets media Content-Type, and uses immutable caching for versioned files with `no-cache` on HTML. It uploads precompressed text under its normal filename with `Content-Encoding: gzip`. Gzip is lossless and applies only to code/data, never image pixels. Keep these headers when using another uploader; the large character mesh particularly benefits from gzip. Do not upload a `.gz` file as ordinary JSON without its encoding metadata.

For S3 website hosting, set the index document to exactly `index.html`. For HTTPS, a CloudFront distribution with the S3 origin can serve the same artifact. If CloudFront already caches the HTML, invalidate the entry document after publishing a release. This task does not change a bucket, access policy or CloudFront distribution.

AWS references: [index document](https://docs.aws.amazon.com/AmazonS3/latest/userguide/IndexDocumentSupport.html), [object metadata](https://docs.aws.amazon.com/AmazonS3/latest/userguide/UsingMetadata.html).

## Loading behaviour

The initial loader waits only for the complete opening: loading artwork, local fonts, globe, question panel, and Sparky's rig/painted atlases. Hidden gameplay controls and later-round boards, backgrounds, music and cloud frames preload during the opening act. Opening and UI artwork retry transient image failures automatically and reuse the successfully decoded URL. The map cannot appear until gameplay assets and the selected flags are ready. No artificial 2.5-second minimum is added. Because voice-over is off, the loader automatically advances when ready instead of waiting at 100% for an extra sound-unlock tap.

World JSON and the character mesh have explicitly compressed binary transport files, so compression does not depend on hosting headers. Character unpacking happens in a worker. Unused legacy character bindings are omitted from this transport; authored vertices, hand bindings and retained weights keep their original numeric precision. The original JSON remains as a fallback. Native rigs and all painted textures retain their original resolution. A 28-pose comparison verified 611,352 rendered vertex values with zero differences.

On the same local cold-cache test at 32 Mbps and 60 ms latency, source startup dropped from 24.3 seconds to 7.4 seconds. The production mobile-sized runs reached the opening in about 7 seconds, with no missing assets or late image requests when entering the map. These are desktop Chrome measurements, not measurements on a physical POCO phone.
World data is loaded once. Bounded texture/contour caches reuse artwork between activities without retaining every full-resolution flag indefinitely. Starting a new round prepares its flags before the map appears. Debug scene changes use the same readiness barrier. The loading bar reports resource preparation and retains the selected three countries throughout the session. Downloads still require time on a first visit; this is spent behind the loader instead of showing missing artwork inside a scene. Actual timing depends on connection and hardware.

Validation commands:

```sh
node scripts/playtest-fast-start.cjs
FF_GAME_URL=http://127.0.0.1:8081/ FF_REGION=europe FF_COUNTRIES=united-kingdom,france,germany node scripts/playtest-set.cjs
```

The readiness audit clears browser cache, simulates network latency, checks decoded resources, rejects missing/external/nested asset requests, and checks for image downloads starting after the loader. Both scripts use an isolated Chrome CDP session on port 9805. The full-set test traverses the opening, map, sorting, all twelve activities and three final flag rounds; voice-over is disabled in this release.

## Rendering quality

Source and production use the same renderer and artwork. Native display resolution is retained up to DPR 3, bounded by GPU dimensions, with MSAA, shadows and anisotropic texture filtering. Slow loading frames do not lower the resolution. Complete worldwide flags use their original SVGs at 1536px; interactive PNG colour masks are generated losslessly at 1280px. Paint and Build guides follow their actual alpha contours. Paint hint pulses use an opacity overlay instead of reuploading the full flag every frame. Shaders and first geometry uploads are prepared beneath the screen transition.

Run `node scripts/playtest-voice-off.cjs`, `node scripts/playtest-quality.cjs`, and `FF_ALL_FLAGS=1 node scripts/playtest-flag-quality.cjs` for voice, retina/activity, and worldwide outline/hit tests. Browser checks require the isolated CDP browser on port 9805. Set `FF_GAME_URL=http://127.0.0.1:8081/` to test the production artifact.

To regenerate optimized resources after changing original art/rig sources:

```sh
python3 scripts/pack-startup-assets.py
python3 scripts/lossless-startup-art.py
python3 scripts/build-s3.py
```

The lossless artwork step needs `cwebp` and Python Pillow. Building existing checked-in resources still needs only Python 3. Keep `.bin` files as ordinary `application/octet-stream` objects: their gzip content is decoded explicitly by the game, so do not add `Content-Encoding: gzip` to these files.

The HTML startup stage loads and decodes the logo, bar, background, and three randomized flag decorations before starting the game scripts. A lightweight CSS animation appears immediately while that artwork downloads. The same decoded images and composed canvas are handed to the game, preventing a second partial loading screen. Source hosting fetches game scripts in parallel with ordered execution; the S3 build retains one versioned bundle.
