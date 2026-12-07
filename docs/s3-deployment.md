# S3 production build

Build with Python 3 (standard library only):

```sh
python3 scripts/build-s3.py
python3 scripts/serve-build.py --port 8081
```

Open `http://127.0.0.1:8081/`. Deploy the **contents of `dist/`** as the website root. The source directories remain organised for editing; the deployable site has one flat `assets/` directory with no subdirectories, spaces, percent-encoded names or non-ASCII filenames. Scripts and styles are bundled into versioned root files. All country data, character rig modules, animation atlases, fonts, images and audio resolve locally under that flat directory. There are no runtime Google Fonts or country API requests.

`dist/asset-manifest.json` records source paths, deployed paths, media types, sizes, SHA-256 values and original source hashes. The build asserts that every image byte matches the source: **no resize, re-encoding, palette reduction or quality compression** runs on images. Skeletons, fonts and audio are also copied unchanged. Original animation names inside the rig remain intact; only deployment filenames and file references change.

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

The loader waits for decoded UI textures, gameplay backgrounds, cloud animation frames, globe/mystery artwork, local fonts, Sparky's complete rig/painted atlases, and the next round's three flag pictures/textures. Voice-over is disabled for this release, including recorded invitation downloads and speech synthesis; music and sound effects remain available. Character atlases load concurrently. A round is selected and prepared while the loader is visible, rather than starting downloads when its map opens.

World data is loaded once. Bounded texture/contour caches reuse artwork between activities without retaining every full-resolution flag indefinitely. Starting a new round prepares its flags before the map appears. Debug scene changes use the same readiness barrier. The loading bar reports resource preparation and retains the selected three countries throughout the session. Downloads still require time on a first visit; this is spent behind the loader instead of showing missing artwork inside a scene. Actual timing depends on connection and hardware.

Validation commands:

```sh
node scripts/playtest-assets-ready.cjs
FF_GAME_URL=http://127.0.0.1:8081/ FF_REGION=europe FF_COUNTRIES=united-kingdom,france,germany node scripts/playtest-set.cjs
```

The readiness audit clears browser cache, simulates network latency, checks decoded resources, rejects missing/external/nested asset requests, and checks for image downloads starting after the loader. Both scripts use an isolated Chrome CDP session on port 9805. The full-set test traverses the opening, map, sorting, all twelve activities and three final flag rounds; voice-over is disabled in this release.

## Rendering quality

Source and production use the same renderer and artwork. Native display resolution is retained up to DPR 3, bounded by GPU dimensions, with MSAA, shadows and anisotropic texture filtering. Slow loading frames do not lower the resolution. Complete worldwide flags use their original SVGs at 1536px; interactive PNG colour masks are generated losslessly at 1280px. Paint and Build guides follow their actual alpha contours. Paint hint pulses use an opacity overlay instead of reuploading the full flag every frame. Shaders and first geometry uploads are prepared beneath the screen transition.

Run `node scripts/playtest-voice-off.cjs`, `node scripts/playtest-quality.cjs`, and `FF_ALL_FLAGS=1 node scripts/playtest-flag-quality.cjs` for voice, retina/activity, and worldwide outline/hit tests. Browser checks require the isolated CDP browser on port 9805. Set `FF_GAME_URL=http://127.0.0.1:8081/` to test the production artifact.
