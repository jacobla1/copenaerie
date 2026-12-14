# Plan: a more detailed city

Status: `[ ]` to do, `[x]` done. Update this file in the same commit as the work it describes.

| Step | Status | Commit |
|---|---|---|
| 0. Groundwork | in progress | |
| 1. Kongens Nytorv | in progress | |
| 2. Vehicles | to do | |
| 3. Trees and greenery | to do | |
| 4. Rooftops | to do | |
| 5. Facades | to do | |

## Open decisions

The suggestion applies unless decided otherwise.

- [ ] **Moving traffic?** Suggested: yes, cars and city buses on the main streets only, as scenery the glider can't crash into.
- [ ] **How much of Kongens Nytorv?** Suggested: the statue, the square and three building fronts (Hotel d'Angleterre, Magasin du Nord, Charlottenborg).
- [ ] **Order?** Suggested: as listed. If phones matter most, do vehicles first.

## Rules for every step

- **Speed:** no net slowdown. Time the new version and the last commit back to back (`python3 tools/shots.py --time`, then with `--rev HEAD`), more than once: the numbers drift with whatever else the machine is doing.
- **Check** at dusk, at night and with `?lite=1`, and that the hunt, its miniatures and collisions still work.
- **Show before publishing:** pushing to `main` puts it live on GitHub Pages.
- **README:** update it when data files, build steps or landmarks change.

For orientation, ms per frame on the development Mac on 14 December 2026 (1400 × 900, headless Chrome). Later sessions can differ by several ms with nothing changed, so don't judge a step against this table.

| View | Full | Lite |
|---|---|---|
| nyhavn | 10.1 | 9.2 |
| high | 9.5 | 8.3 |
| nytorv | 9.6 | 8.5 |
| roofs | 9.4 | 8.9 |
| cars | 8.6 | 6.9 |
| harbour | 8.0 | 6.9 |
| park | 7.1 | 5.9 |
| down | 5.8 | 4.4 |

## 0. Groundwork

- [x] Screenshot and timing script in `tools/` (`shots.py`, `sculpt_preview.py`), so every step is measured the same way
- [x] Fixed views for each step: the square, a street with parked cars, a park, rooftops, a facade close up
- [x] Frame times for those views
- [ ] Measure the page's graphics memory, which step 2 is meant to bring down

## 1. Kongens Nytorv

Statue and square built; building fronts still to do.

- [x] Measure the square from the aerial photo and the laser scan
- [x] Sculpt Christian V on horseback and the four figures round the plinth (same method as `tools/gefion.mjs`)
- [x] The raised oval garden, hedges and paving rings
- [x] The rings of young trees, placed from the aerial photo
- [x] Benches, lamps, the kiosk and the metro entrances
- [ ] Closer to the real statue, from the photographs on Wikimedia Commons (Category:Christian V (equestrian statue)): Envy should lie on his back with one leg raised to the horse's belly and his head over the front edge; the pedestal is round-ended sandstone with coats of arms on the ends; the fence stands on stone posts
- [ ] The metro's other surface parts checked against photographs: stairwells and skylight are still simplified
- [ ] Hotel d'Angleterre's front
- [ ] Magasin du Nord's front
- [ ] Charlottenborg's front
- [x] Collisions, and the square as a landmark in the hunt

The Royal Theatre is already done.

## 2. Vehicles

Today: about 21,000 parked cars and 10,600 bicycles, each stored as separate geometry (about 200 MB with the kerbs). Lite mode has none of them.

- [ ] Draw parked cars and bicycles as instances of a few shared models; measure the memory saved
- [ ] Car models: hatchback, estate, van and taxi, with round wheels, lights and windows
- [ ] Bicycle models, including a cargo bike
- [ ] Simpler versions for far away; try cars in lite mode
- [ ] Cyclists with pedalling legs
- [ ] More detailed harbour buses
- [ ] Rigging and deck details on Nyhavn's ships
- [ ] City buses and moving traffic on the main streets (see open decisions)

## 3. Trees and greenery

Today: 17,900 trees share one faceted ball shape.

- [ ] 4–5 tree types with real branches and leafy crowns
- [ ] Simpler versions for far away, without visible popping
- [ ] Crowns that sway in the wind, and their shadows
- [ ] Hedges and shrubs
- [ ] Grass close up in the parks

## 4. Rooftops

Today: many roofs look melted. The mesh follows every bump in the laser scan, and the photo smears down steep parts. This is the riskiest step: it changes the shape of nearly every building, and the collisions with it.

- [ ] Fit clean planes and sharp ridges to the laser scan, in one neighbourhood
- [ ] **Show that neighbourhood and decide whether to go on**
- [ ] The rest of the city; check collisions, chimneys and the size of `data/roofs.bin.gz`
- [ ] Tiles, slate and metal seams
- [ ] Dormers and skylights
- [ ] Vents, and plant on flat roofs

## 5. Facades

Today: the windows are good, but walls are plain and some are blank.

- [ ] Find out why some walls are blank, and fix them
- [ ] More window styles by building age
- [ ] Cornices, corner stones and string courses
- [ ] More balconies
- [ ] Varied doors and shopfronts, awnings and signs
- [ ] Downpipes and light weathering

## Log

- **2026-12-14:** Kongens Nytorv corrected against photographs: the king resculpted (helmet, face, mantle, baton, saddlecloth), the kiosk rebuilt, and the metro lift moved to its real place as a glass tower. What had been taken for the lift is a food stand. `tools/christian5.mjs` had a wrong term in its triangle reduction (`q[8]*z`, now `2*q[8]*z`), which had roughened the whole sculpture.
- **2026-12-14:** Kongens Nytorv statue (`tools/christian5.mjs` → `data/christian5.bin.gz`), pedestal, Krinsen garden, double tree rings, benches, lamps, kiosk, metro entrances, collisions and hunt landmark built (building fronts still to do).
- **2026-12-14:** `CLAUDE.md` (also linked as `AGENTS.md` and `GEMINI.md` for other tools), `tools/shots.py` and `tools/sculpt_preview.py` added.
- **2026-12-14:** plan written. Before it: the Gefion Fountain in 3D (`2bba699`) and better water (`490525b`).
