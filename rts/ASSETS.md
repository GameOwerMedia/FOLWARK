# Artwork and provenance

The 18 source sheets listed below are preserved unchanged in `public/assets/`. The game additionally uses a prepared sprite atlas and terrain materials derived from, or generated alongside, that artwork. Attribution for every generated asset is in [CREDITS.md](CREDITS.md).

## Source sheets (unchanged)

| File | Content |
| --- | --- |
| concept-original.png | Concept scene: farm view with interface |
| concept-farm.png | Concept scene: second farm view |
| ui-original.png | Interface kit: panels, buttons, minimap frame |
| ui-heraldry.png | Heraldry, banners, seals and interface elements |
| ui-portraits.png | Portraits, banners and slogan signs |
| ui-final.png | Final interface kit |
| resources.png | Resource and status icons, key buildings |
| animals-original.png | Animal sprites: pig, dog, horse, cow, sheep, hen |
| animals-work.png | Working poses and carts |
| animals-special.png | Special units: goat, ram, boar, cat, goose, duck, raven, donkey |
| animals-final.png | Final animal sprites |
| buildings-original.png | Buildings, fields, fences and props |
| buildings-civic.png | Civic buildings, notice boards, carts and tombs |
| buildings-village.png | Village buildings, market stalls and trees |
| buildings-final.png | Final building and prop sheet |
| cards-original.png | Unit cards |
| cards-special.png | Special unit cards |
| cards-final.png | Final unit cards |

## Derived and additional assets

- `sprites-prepared.png`: 80 complete objects extracted from the source sheets by alpha channel. Reproducible with `npm run assets`.
- `terrain-higgsfield.png`: the active 2K terrain atlas (grass, soil, water, forest floor), generated with Higgsfield.
- `terrain-materials.png`: the previous terrain atlas, kept as a fallback. Generated with OpenAI image generation on 2026-09-15.
- `meadow-fine.png`: a fine, muted, low-contrast pasture micro-texture without large leaves, generated with OpenAI image generation on 2026-09-15. It replaces the meadow tile of the Higgsfield atlas and keeps its soil, water and forest-floor tiles.
- `menu-keyart.png` and `menu-keyart-portrait.png`: title artwork generated with the built-in OpenAI image tool on 2026-09-15; the exact model version was not exposed. Details: [MENU-ART.md](MENU-ART.md).
- `menu-cover-loop.mp4`: a short animated loop of the title artwork, generated with Higgsfield. Details: [docs/MENU-COVER.md](docs/MENU-COVER.md).

All assets are included offline. The source sheets remain unchanged.
