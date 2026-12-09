# Changelog

Newest entries first.

## English default and illustrated menu

- English is the default language; Polish is selectable in Options > Language and persisted per browser.
- Localized panels, tooltips, map labels, choices, notifications and existing chronicles. Saves and simulation identifiers remain unchanged.
- Widescreen and portrait title artwork with FOLWARK lettering; the interactive menu controls stay separate from the image.
- 66 unit tests; bilingual browser verification added in `scripts/language-browser.js`.

## Menu, living region and new terrain (2026-09-15)

- Start menu and pause menu with three scenarios, continue, and return to the game.
- Three save slots, quicksave, autosave, confirmations, JSON import and export. Validation and migration to save version 5.
- Persisted sound, camera, animation and autosave options; full screen.
- A finer meadow texture (`meadow-fine.png`) replaces the large leaves. The fence uses the wooden-fence texture from the supplied atlas, and gates are passable.
- Three autonomous economies with stocks, consumption, production, downtime and merchants. Aid has a real economic effect.
- A road leading off the map, four town offers, travel, and a full day away from the map before returning.
- Fixed canvas dimensions after the menu, and keyboard handling for sliders without the RTS capturing it.
- 62 logic and atlas tests; browser tests cover the menu, saves, options, economy and transport.

## Graphics and simulation fixes

### Survival and power: latest version

- The selection box now disappears when the mouse is released outside the board, when focus is lost, and when the mode is cancelled.
- Removed the lighting overlay rectangle; pause moved to the header and messages to the side panel.
- A separator between resources and time, with a fixed survival priority below it.
- Fewer trees inside the farmstead. A perimeter fence with two passable gates and real collisions.
- Three neighbouring farms connected by roads that avoid buildings. Trails cannot be built over.
- Trade and aid through physical caravans: payment on dispatch, delivery on return. A full warehouse no longer destroys cargo.
- Default scenario: 10 days. Frost of -12/-24 C, wood burning, insulated quarters, hunger and deaths.
- Victory conditions: at least 8 living residents and 40% warmth at dawn of day 11. The older modes remain available in Options.
- Propaganda, exposing lies, censorship, forced change and brutal action by the guards.
- A separate official bulletin and a real chronicle. Trust, fear and honesty have consequences.
- A contract to hand a named worker over to the humans: an irreversible loss with moral costs; payment returns by caravan.
- Confirmations for violent orders, dilemmas, and a moral assessment of the ending.
- Save version 4 with migration from versions 1 to 3. 52 automated tests and a test of the new panels on desktop and phone.
- Scope: a survival RTS scenario inspired by a given direction, not a full replica of Frostpunk.

### Graphics

- 80 complete objects extracted by alpha channel, with margins and spacing in the atlas (`public/assets/sprites-prepared.png`).
- The original 18 images remain unchanged.
- Roofs, silhouettes and field edges are no longer cut with approximate rectangles.
- Changed the draw order of fields and gardens so that workers stay visible while working.
- Removed decorations that contained static, painted-in animals.
- Separate grass, soil, water and forest-floor textures. Randomly rotated soft samples remove visible seams and mirrored repetition.
- Building accounts for the full height of the object. The camera no longer shows empty space beyond the map.

### Movement and logic

- Fixed simulation step of 50 ms: identical elapsed time, production and movement at different frame rates.
- EasyStar finds paths around buildings, the pond and decorations. Building recalculates active routes.
- Path smoothing, constant unit proportions, and the facing direction is kept after stopping.
- 12 frames of procedural gait per species, 180 frames in total. Lower limbs move relative to the torso instead of swapping between different illustrations.
- Clicking a field assigns that specific field rather than the nearest one.
- Residents interrupt work to eat and rest, then return to their task.
- Interrupted hauls keep the resource type and amount; surplus no longer vanishes when a warehouse is full.
- The windmill has a real milling cycle; the bakery consumes flour and wood. The global windmill harvest bonus is gone.
- Patrols visit successive points. The menu no longer clears a pause set by the player.
- Save version 4 also preserves roads, laws, research and production; saves from versions 1 to 3 are migrated.

### RTS expansion

- A 3600x2400 map: four times the area, with extra forest, a stone deposit, an orchard and open meadows.
- Dirt and paved roads, laying cost, demolition, speed bonuses and routing by travel time.
- Touch and hand panning, right and middle button dragging, minimap, WASD and edge scrolling.
- 17 building types. Building requires workers present; scaffolding, revealed construction, dust and work motion.
- Queue, priorities, cancellation with partial refund, crew assignment, pausing, and production and crop upgrades.
- Flour, bread, tools and knowledge; production cycles with real ingredient consumption and storage limits.
- Four economic laws, a commodity market, a library and three technologies.
- Shift-queued movement, building, unloading, patrol and guarding a position.
- Free mode with seasons and the former 7-day campaign remain in Options.
- Extended browser tests and save validation.

### Verification

- 52 automated tests: economy, a full week, needs, orders, collisions, building, saving and the atlas.
- Tested sizes: 1440x960, 1280x720, 390x844 and 360x740.
- The browser test checks clicking, movement, building, politics, events, saving and the gallery.
- An additional check covers the 180 frames, their margins, constant dimensions and direction of movement.
- Animation still uses single illustrations. A full, anatomically correct eight-direction gait would need separate animation sheets or 3D models.

## Terrain materials

- `public/assets/terrain-materials.png`: a 2x2 atlas of materials for a painterly, isometric game about an autumn farm: grass, fine-grained packed soil, natural pond water and a mossy forest floor with leaves. No buildings, animals, lettering or interface. Generated with OpenAI image generation on 2026-09-15.
- `public/assets/terrain-higgsfield.png`: the new active terrain atlas (grass, soil, water, forest litter), generated with Higgsfield.
- The original 18 files and the previous terrain material are kept.
- Fixed a Y-coordinate bug when drawing the initial roads: the drawn route now matches its navigation geometry.
- Soft contact shadows, animated water ripples, and movement of vegetation and the banner without a rectangular lighting overlay.
- Effects depend on simulation time, stop while paused and do not change the economy.
- `scripts/higgsfield-browser.js` checks the active atlas, water motion, pause and the absence of a rectangular overlay.
