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

Statue, square, Hotel d'Angleterre, Magasin du Nord and Charlottenborg built.

- [x] Measure the square from the aerial photo and the laser scan
- [x] Sculpt Christian V on horseback and the four figures round the plinth (same method as `tools/gefion.mjs`)
- [x] The raised oval garden, hedges and paving rings
- [x] The rings of young trees, placed from the aerial photo
- [x] Benches, lamps, the kiosk and the metro entrances
- [ ] Closer to the real statue, from the photographs on Wikimedia Commons (Category:Christian V (equestrian statue)): Envy should lie on his back with one leg raised to the horse's belly and his head over the front edge; the pedestal is round-ended sandstone with coats of arms on the ends; the fence stands on stone posts
- [ ] The metro's other surface parts checked against photographs: stairwells and skylight are still simplified
- [x] Hotel d'Angleterre's front
- [x] Magasin du Nord's front
- [x] Charlottenborg's front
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
- [ ] The aerial photo is not a true orthophoto: at Magasin du Nord it leans roofs about 0.2 m east and 0.03 m north for every metre of height, so a 30 m roof sits 6 m off its walls in the photo. Measure this lean across the city and correct the photo draped on roofs (`buildMagasin` does it for its own roofs with `capLean`)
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

- **2026-12-15:** Charlottenborg Palace (Ewert Janssen & Lambert van Haven, 1672–83; Kongens Nytorv 1) built by hand in `buildCharlottenborg` (`index.html`), reusing the shared helpers (`blockRing`, `setBlockCol`, `ridgeRoof`, `archPts`); its old BBR 2-ring record and chimneys are hidden in `tools/build.mjs`, leaving neighbouring Harsdorffs Hus (Kongens Nytorv 3–5, 1780) and Kunsthal Charlottenborg (Nyhavn 2, 1883) untouched. Every footprint, courtyard wall, roof ridge, hip, chimney and height is measured from the 0.4 m laser scan and BBR outline: 49.3 × 59.3 m red-brick Dutch Baroque quadrangle enclosing an open 31.7 × 34.3 m courtyard (left open in `H2` so the glider can fly into it), two projecting corner pavilions under low-pitched green copper roofs and sandstone balustrades (14.65→15.45 m), steep dark charcoal pantile roofs (14.55→18.92 m) with front-to-back dormers and 10 plastered chimneys, and the lower east wing (10.55→13.10 m) with its 3-bay sandstone Tuscan arcade and curved green copper pavilion and octagonal cupola (17.1 m). Window rhythm, portal, balcony, pilasters and ornament are modelled by eye from the 2025 oblique photos. Against the 0.4 m laser scan, about 87% of the footprint is within 1 m and 93% within 2 m (median error 0.25 m). Built by Gemini; Claude then joined the cornices at the corners and added them along the south wall and above the east wing, where they were missing. All roofs (dark tile and green copper) use kind 12 (no night glow); the Kongens Nytorv front is floodlit (kind 13) while Nyhavn, south, east and courtyard wings use un-floodlit kind 4.
- **2026-12-15:** Hotel d'Angleterre (Kongens Nytorv 34) built by hand in `buildAngleterre` (`index.html`), reusing Magasin's hoisted helpers (`blockPrism`, `ridgeRoof`, `capLean`, `letters`); its old BBR record and chimneys are hidden in `tools/build.mjs`. Every footprint, roof deck and step is measured from the 0.4 m laser scan and BBR outline: the 15-bay white neoclassical Kongens Nytorv front with NE/SE chamfered corners and Østergade return, ground-floor portico (*D'ANGLETERRE*) and café veranda, central attic pediment (*HOTEL D'ANGLETERRE*) with three flagpoles, steep dark-slate mansard (19.5→27.1 m) with arched dormers, glazed Palm Court skylight pyramid (11.5→13.7 m) inside its 4-sided courtyard galleries, inner west wing (21.5 m), and the 82 m wing along Hovedvagtsgade to the chamfered NW corner at Ny Østergade (19.8→21.4 m mansard with 18 bays of windows and dormers, plus recessed rooftop penthouses to 24.5 m). Facade ornament, window proportions, portico details and awnings are modelled by eye against oblique photos. Against the 0.4 m laser scan, 68% of the building's footprint is within 1 m and 82% within 2 m (median error 0.42 m). Built by Gemini; Claude then closed the back of the front roof, which was open between 19.5 and 27 m, and turned the front dormers' roofs the right way. Slate mansards and the Palm Court glass pyramid use kind 12 (no night glow); the Kongens Nytorv palace front is floodlit (kind 13/14) while Hovedvagtsgade and Ny Østergade side wings use un-floodlit plaster (kind 4).
- **2026-12-15:** Magasin du Nord (Kongens Nytorv 13) built by hand in `buildMagasin` (`index.html`); its footprint, the canopy record and the chimneys on it are hidden in `tools/build.mjs`. The front on the square was made by Gemini from photographs and is modelled by eye: 21 bays, entrance canopy, balconies, mansards with *MAGASIN DU NORD*, corner pavilions, the dome with clock, figures, lantern and spire (46 m). Claude then rebuilt the rest of the block to Bremerholm from the laser scan, because the first version had placed it by the aerial photo, which leans tall roofs east (see step 4), and had left the upper block floating 18 m up over a hole to the street. Now 71% of the block's roof is within 1 m of the scan and 81% within 2 m; most of the rest is wall edges and courtyards. Also added: windows on the south end wall in Vingårdstræde, lettering in place of plain gold strips (*MAGASIN DU NORD* on the north pavilion and over the entrance, *HOTEL DU NORD*, *TH. WESSEL & VETT.*), the sign on posts above Lille Kongensgade, and seated figures on the dome in place of blocks. Slate and glass roofs are no longer floodlit at night; the lantern still is.
- **2026-12-14:** Kongens Nytorv corrected against photographs: the king resculpted (helmet, face, mantle, baton, saddlecloth), the kiosk rebuilt, and the metro lift moved to its real place as a glass tower. What had been taken for the lift is a food stand. `tools/christian5.mjs` had a wrong term in its triangle reduction (`q[8]*z`, now `2*q[8]*z`), which had roughened the whole sculpture.
- **2026-12-14:** Kongens Nytorv statue (`tools/christian5.mjs` → `data/christian5.bin.gz`), pedestal, Krinsen garden, double tree rings, benches, lamps, kiosk, metro entrances, collisions and hunt landmark built (building fronts still to do).
- **2026-12-14:** `CLAUDE.md` (also linked as `AGENTS.md` and `GEMINI.md` for other tools), `tools/shots.py` and `tools/sculpt_preview.py` added.
- **2026-12-14:** plan written. Before it: the Gefion Fountain in 3D (`2bba699`) and better water (`490525b`).
