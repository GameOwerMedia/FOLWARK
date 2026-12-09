# Provenance and licences

## Code

- Base code: GameOwerMedia/FOLWARK, branch `rts-rebuild`, built on the commit 7fba7303757cf2e9cc5a37dd3dcc424e9b768f0a ("feat(rts): connect hunger and unequal rations to refusal and protest"). Licence: MIT, as in this repository.

## Artwork

- 18 source sheets: generated with OpenAI image generation and preserved byte for byte in `public/assets`. The generation provenance is as stated by the project author; the additional elements were not independently verified. See [ASSETS.md](ASSETS.md) for the file list.
- `terrain-higgsfield.png`: generated with Higgsfield.
- `meadow-fine.png` and the fallback `terrain-materials.png`: generated with OpenAI image generation.
- `menu-keyart.png` and `menu-keyart-portrait.png`: generated with the built-in OpenAI image tool; see [MENU-ART.md](MENU-ART.md).
- `menu-cover-loop.mp4`: generated with Higgsfield; see [docs/MENU-COVER.md](docs/MENU-COVER.md).
- Objects are extracted into the additional atlas by alpha channel. The source sheets are never cropped or overwritten.

## Libraries and fonts

- Phaser: MIT, https://github.com/phaserjs/phaser
- EasyStar.js: MIT, https://github.com/prettymuchbryce/easystarjs
- Lucide: ISC, https://github.com/lucide-icons/lucide
- Manrope: SIL Open Font License 1.1, provided by @fontsource/manrope.
- Cormorant Garamond: SIL Open Font License 1.1, provided by @fontsource/cormorant-garamond.

## Development tools

- TypeScript, Vite, esbuild and tsx: development tools; licences are included in the installed packages.
- Sharp (Apache-2.0): development tool used to prepare the atlas; it is not shipped as a browser library.
