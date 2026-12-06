# Activity board design

Boards are designed around their contents and interactions, rather than reusing a single ornamental frame.

| Role | Content | Visual priority | Reserved space |
| --- | --- | --- | --- |
| Continent puzzle | Accurate raised countries, navy missing shapes, gold outlines | Primary, broad quiet surface; thin rim | The geographic extent stays wholly inside the rim; no decoration over coastlines |
| Country piece staging | One enlarged country shape and its identifying flag | Secondary, shallow well | Shape and flag have separate bounds; the entire well can be picked up |
| Mixed flag sorting | Ten loose flags | Primary cream mat | Two rows of five, with a clear drag gap to the destinations |
| Sorting destination | Reference flag, counter, two to six flags | Secondary lavender tray | 114-unit reference column separate from the collection grid |
| Jigsaw | Flag silhouette, four piece outlines | Primary puzzle backing | Frame stays outside the flag perimeter |
| Build pieces | Loose flag elements | Secondary parts tray | Two rows and comfortable pickup margins |
| Flag reference | One accurate flag | Small reference | No decorative frame around each draggable flag |

Use PNG art for the presentation, while preserving the real map and flag geometry. Do not bake geographic boundaries into decorative board artwork. Maintain the existing tilted map camera, missing-slot contrast and forgiving drop behavior.

For every board, check its empty and completely filled states on desktop and a landscape phone. Include the smallest country pieces and the largest supported collection count. Never place labels, badges or rims across the content.

Sorting tray implementation: 330 × 150 stage units. The matching flag is fitted proportionally within 78 × 70 units and centered at (60,62), with its counter beneath. Sorted flags occupy a separate right well from x=114, with a 22-unit outer inset and 24-unit top/bottom insets. No maps appear in the sorting trays.

## Shared game-wide hierarchy

The single role registry is `FF.pngArt.roles` in `js/png-art.js`. `H.panel` accepts an explicit role, defaulting to a quiet reference panel. Three.js surfaces use the same PNG roles.

| Role | Asset | Where it is used |
| --- | --- | --- |
| Primary | `sort-mat.png` — cream/sage | Mixed flag mat, jigsaw target rim, continent map rim, identify drop box, settings surface |
| Secondary | `sort-tray.png` — lavender | Build parts, loose jigsaw pieces, sorting destinations; painting shelf uses the matching lavender material |
| Reference | `reference-panel.png` — pearl/powder blue | Model flag, catch target and counter, flip/reference cards, country question cards |
| Prompt | `prompt-panel.png` — pale apricot | Short spoken captions, country labels, progress strip |

PNG panels are composited as a single nine-slice raster to avoid visible seams. Foreground flags retain their colors and have no additional nested board. Existing map coordinates, cameras, touch targets and snapping tolerances stay intact.

The map board uses a single closed rounded underside and a continuous extruded rim with a true central opening. Its bevels share the same outer footprint, so the lower edge and corners finish cleanly. The base sits below the sea and country geometry; the rim cannot cover the map.

Frame continuity: upright target boards use `F3.boardSurface` for a single opaque rim-and-backing PNG plane. Separate inset backing rectangles are forbidden: camera perspective exposed a strip of the background along the lower/right edge. The horizontal geographic board retains its solid base and genuine open rim.
