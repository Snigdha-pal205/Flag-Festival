# Worldwide country content

Downloaded 6 December 2026. All runtime resources are hosted locally in this directory.

## Country catalog

`catalog-source.json` adapts [mledoze/countries](https://github.com/mledoze/countries): common names, ISO codes, regions and label coordinates. It includes 193 UN member states plus Vatican City (Holy See) and Palestine, for 195 playable countries. Territories are not additional playable countries. North and South America are separate game regions; Antarctica has no country round.

The adapted catalog database is available under the **Open Database License (ODbL)**. The full license is included in `ODbL-LICENSE.txt`. Changes include filtering to the 195-country set, assigning game IDs/regions and retaining the original fourteen game IDs. This license applies to the catalog database, independently of game code and the artwork below.

Source: https://raw.githubusercontent.com/mledoze/countries/master/countries.json

## Flag artwork

`flags/*.svg` contains the selected ISO flag files from [hampusborgos/country-flags](https://github.com/hampusborgos/country-flags). Its README identifies the flag designs as public domain and credits Wikimedia Commons as their source. Source archive: https://github.com/hampusborgos/country-flags/archive/refs/heads/main.tar.gz

`parts/*.png` and `generated-flags.json` derive 181 added flags from those SVGs. Each source pixel belongs to one complementary colour mask, retaining the original emblem details and flag proportions. Raster pixels are assigned to the nearest declared SVG colour before grouping, so blended antialiasing borders cannot create extra paint tasks. Basic colour categories are used as child-friendly movable/paintable groups; tiny incidental colours merge into a larger group without removing their original pixels. The original fourteen handcrafted flag definitions remain in `js/content.js`.

Rebuild the generated PNGs/definitions from the repository root with a local game server and a Chrome game tab exposing CDP port 9805:

```sh
node scripts/build-world-flags.cjs
```

The browser helper is `scripts/prepare-world-flags.js`. Set `FF_CDP_PORT` to use a different browser port. No generation or external flag service runs during gameplay.

## Geographic outlines

`geography.json` and `land.json` derive from [Natural Earth v5.1.2, 1:10m Admin 0 Countries](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/) (public domain):

https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_countries.geojson

The source was simplified as one topology with mapshaper (`-simplify 5% keep-shapes`), retaining shared borders, islands and tiny country polygons, then coordinates rounded to five decimal places. Where multiple features share an ISO code, the largest-area feature supplies the playable country; secondary territorial features remain context land. Country geometry is not invented or stretched to enlarge small countries. Natural Earth's generalised cartographic boundaries are used, rather than survey-level boundaries.

For each round, the same projection and clipping create both the board slot and matching piece. The view fits the selected three countries. France and the United States focus on their largest mainland polygon so distant overseas components do not shrink the playable area. Other intersecting components remain visible. Microstate location rings identify very small drop targets; their stand and drag pieces enlarge uniformly while their true board outline remains unchanged.
