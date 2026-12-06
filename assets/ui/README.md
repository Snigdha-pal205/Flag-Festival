# Glossy cartoon game artwork

Original transparent PNG assets generated for Flag Festival: mint boards, pearl cards, picture controls, basket, paint pot, question mark and reward star. Designed to match the river meadow background. No text is baked into these assets.

`art.json` stores native sizes and alpha bounds. `js/png-art.js` renders boards with nine-slice scaling to preserve rounded corners, and supplies textures for Three.js props. Flag designs and geographic outlines stay in their original accurate geometry.

Visible instructions are deliberately brief. Buttons retain accessible names and keyboard controls; longer guidance remains spoken.

Sorting uses its own hierarchy: `sort-mat.png` is the main cream/sage play surface; `sort-tray.png` is the smaller lavender destination. Source and sorted flags have no card backplates. Reference flags/counters occupy a separate left column, and the right well fits every supported 2–6 flag count.

Unused `maps/*.png` contains all 14 supported regional country silhouettes, rendered from the exact polygon paths in `js/geo.js` and `js/geo-asia.js`. A uniform fit preserves geographic proportions; layered shading adds a shallow raised edge. Transparent 512 × 512 canvases retain padding, so the maps are never stretched to fill the reference box.

Game-wide roles are centralized in `FF.pngArt.roles`: cream/sage primary surfaces, lavender secondary trays, pearl/powder-blue reference panels and pale apricot prompt labels. Both SVG HUD panels and Three.js trays use the same registry. No activity should default all board types to the old mint asset.
