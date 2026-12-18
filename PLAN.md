# Plan: a more detailed city

Status: `[ ]` to do, `[x]` done. Update this file in the same commit as the work it describes.

| Step | Status | Commit |
|---|---|---|
| 0. Groundwork | in progress | |
| 1. Kongens Nytorv | in progress | |
| 2. Vehicles | in progress | |
| 3. Trees and greenery | to do | |
| 4. Rooftops | to do | |
| 5. Facades | done | |

## Open decisions

The suggestion applies unless decided otherwise.

- [x] **Moving traffic** on main streets only. Cars and city buses are scenery the glider can fly through.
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
- [x] Measure the page's graphics memory (see step 2)

## 1. Kongens Nytorv

Statue, square, Hotel d'Angleterre, Magasin du Nord and Charlottenborg built.

- [x] Measure the square from the aerial photo and the laser scan
- [x] Sculpt Christian V on horseback and the four figures round the plinth (same method as `tools/gefion.mjs`)
- [x] The raised oval garden, hedges and paving rings
- [x] The rings of young trees, placed from the aerial photo
- [x] Benches, lamps, the kiosk and the metro entrances
- [ ] Closer to the real statue, from the photographs on Wikimedia Commons (Category:Christian V (equestrian statue)): Envy should lie on his back with one leg raised to the horse's belly and his head over the front edge; the pedestal is round-ended sandstone with coats of arms on the ends; the fence stands on stone posts
- [x] The metro's other surface parts checked against photographs: stairwells and skylight rebuilt, plus the missing M1/M2 surface structures outside Magasin du Nord added
- [x] Hotel d'Angleterre's front
- [x] Magasin du Nord's front
- [x] Charlottenborg's front
- [x] Collisions, and the square as a landmark in the hunt

The Royal Theatre is already done.

## 2. Vehicles

Full mode draws 20,984 parked cars and 10,577 bicycles. Lite mode still omits both.

- [x] Draw parked cars and bicycles as instances of a few shared models and measure the memory saved
- [x] Hatchback, estate, van and taxi with round wheels, lights and windows
- [x] City bike and cargo tricycle
- [ ] Simpler versions for far away; try cars in lite mode
- [x] Cyclists with pedalling legs
- [x] More detailed harbour buses
- [x] Rigging and deck details on Nyhavn's ships
- [x] City buses and moving traffic on the main streets
- [x] Traffic lights where routes meet, with signal heads, cars that follow, queue and turn right, parked cars kept out of moving lanes
- [x] Faces for cyclists; Nyhavn's four BBR houseboats built as boats

### Moving traffic checks, 17 December 2026

Three alternating pairs against HEAD at 1400 × 900 in headless Chrome. Median milliseconds per frame, with the same camera for each pair.

| View | Full HEAD | Full new | Lite HEAD | Lite new |
|---|---:|---:|---:|---:|
| traffic | 9.0 | 9.0 | 7.8 | 7.8 |
| citybus | 5.6 | 5.5 | 4.5 | 4.5 |
| cyclist | 7.0 | 7.0 | 5.9 | 5.9 |
| cars_low | 7.5 | 7.5 | 6.6 | 6.6 |
| nyhavn | 10.1 | 10.2 | 9.4 | 9.3 |
| high | 8.9 | 8.8 | 7.9 | 7.8 |

Using the same buffer and texture count as below, geometry fell from 299.44 to 299.20 MB full and from 224.71 to 224.48 MB lite. Texture and render buffer sizes stayed at 571.07 and 282.29 MB respectively. Sharing the rider meshes more than paid for the traffic buffers. Keep moving vehicles in lite given the memory saving and unchanged frame times in desktop Chrome. Physical phones remain untested.

### Parked vehicle checks, 17 December 2026

At 1400 × 900 in headless Chrome with the photo cache full, in decimal MB.

| Mode | Geometry | Textures and render buffers | Total |
|---|---:|---:|---:|
| Full before | 428.94 | 571.07 | 1,000.01 |
| Full after | 299.01 | 571.07 | 870.08 |
| Lite before and after | 224.28 | 282.29 | 506.57 |

Sum each unique attribute and index buffer once across the main, shadow and postprocessing scenes, including hidden miniatures and instance capacity. Record byte lengths before the upload callbacks release the arrays. Count WebGL texture storage including all mip levels, 12 full or 6 lite photo tiles, shadow and reflection maps, colour and depth targets and 4× multisample render buffers. Count 4 bytes per texel for RGBA8 and depth, 8 for RGBA16F. These are storage estimates excluding driver overhead, CPU copies and the browser framebuffer.

Parked geometry fell from 131.51 to 1.58 MB, saving 129.93 MB. Cars alone take 1.06 MB. The position hash gave 11,886 hatchbacks, 6,763 estates, 1,820 vans, 515 taxis, 9,827 city bikes and 750 cargo bikes in Chrome. All 31,561 positions and directions matched the input. The 2 m collision grid approximates their footprints. Some parked rows already cross kerbs or walls. In particular 82 bike centres intersect building polygons in the input. Wheels sample kerb height at their centres but tyre edges and tight rows can still overlap.

The 32 miniature meshes had identical position, normal and colour checksums before and after. Their cutouts exclude near tiles. The Marble Church hunt advanced after flying through the miniature. Compare `cars`, `cars_low`, `hatchback`, `estate`, `van`, `taxi`, `citybike` and `cargo` in `tools/shots.py`.

Median ms per frame, alternating worktree and HEAD at 1400 × 900. Five pairs for the full car views after a 12.78 ms HEAD spike, three pairs elsewhere. The first lite series varied by nearly a factor of two, so all lite figures below are from three fresh pairs. The repeat still had spikes, particularly at the harbour. The large apparent lite gains are unreliable since lite skips the vehicle code in both versions.

| View | Full HEAD | Full new | Lite HEAD | Lite new |
|---|---:|---:|---:|---:|
| cars | 8.42 | 8.33 | 7.03 | 7.01 |
| cars_low | 7.77 | 7.56 | 6.62 | 6.60 |
| nyhavn | 10.50 | 10.39 | 9.68 | 9.44 |
| nytorv | 9.91 | 9.72 | 9.06 | 8.49 |
| high | 8.97 | 8.87 | 8.32 | 7.78 |
| roofs | 9.46 | 9.15 | 8.47 | 8.03 |
| park | 6.92 | 6.97 | 6.16 | 5.61 |
| harbour | 8.51 | 7.95 | 12.73 | 7.18 |
| down | 6.10 | 5.64 | 4.54 | 4.97 |

A temporary cars-only lite test in desktop Chrome, alternating drawing on and off three times, cost 0.31 ms at `cars` and 0.25 ms at `cars_low`. Phone performance is untested. No obvious vehicle pop in the 619 m and 621 m comparison. The distance transition flattens vehicles and the grid-based visibility check is approximate.

## 3. Trees and greenery

Today: 17,900 trees in five shapes from the municipality's tree register, detailed near the camera, swaying in the wind; 838 clipped hedges, 11,400 shrubs, and grass blades close up on the lawns.

- [x] 4–5 tree types with real branches and leafy crowns
- [x] Simpler versions for far away, without visible popping
- [x] Crowns that sway in the wind, and their shadows
- [x] Hedges and shrubs
- [x] Grass close up in the parks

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

- [x] Find out why some walls are blank, and fix them
- [x] More window styles by building age
- [x] Cornices, corner stones and string courses
- [x] More balconies
- [x] Varied doors and shopfronts, awnings and signs
- [x] Downpipes and light weathering

## Log

- **2026-12-19:** Hedges, shrubs and grass. Hedges: 838 lines, 21.6 km, from the municipality's park maintenance plan (`dp_haek`, 223) and OpenStreetMap's `barrier=hedge` (707 pieces, cut away where they double a municipal hedge, stand in a building or in Kongens Nytorv, which keeps its hand-built garden). Each is a clipped block with rounded top edges and a leafy shader of its own (kind 26), solid in `H2` (9,382 cells raised, median 1.2 m). Heights are the laser scan's 25th percentile along the line where that is 0.4–2.6 m, else OSM's tag, else 0.6 m for low box hedges and 1.2 m. 196 parked cars and 102 bikes that stood in a hedge are dropped. Shrubs: 11,369, as a leafy sixth tree shape without trunk, from the plan's thickets and beds (`dp_bevoksninger`, `dp_pur_formkl_buske`) and OSM `natural=scrub`, sized from the laser scan (6,979), as 1.6–2.6 m understorey under tall wood (4,217) or as 0.5 m ground cover (173). Grass: lawns from `dp_graes` and OSM `landuse=grass`, parks from OSM `leisure=park|garden`, painted into a mask that, with the photo's own green, puts blades, tufts and patches into the ground's shader, and within 34 m of a camera lower than 16 m, tufts of crossing blade cards (desktop only, about 1.6 ms when skimming a lawn). All added to `tools/fetch.sh`. Facades: balcony doors' panes each catch the sky a little differently, some with a curtain behind; railings seen edge-on close up into a solid panel instead of grey grain; modern blocks' balconies have glazed doors behind them. Still open: from straight above the grass tufts show as faint stars; blade heights and hedge colours are by eye.

- **2026-12-18:** Facade fixes. The iron balconies' railings are open now: their own meshes (railing tiles), in which the shader cuts the bars, a band of rings under the top rail and a post at each end (kind 23), in the shadows too; the bars become a screen-door of the same density once they are smaller than a pixel, and only these small meshes pay for `discard`. Behind each balcony the window becomes French doors (kind 24): two glazed leaves, panels at the foot, a bar across, lit at night in about 45 % of the rooms. Decorations were placed along the straight line between a wall run's ends while the shader lays its window columns out along the run's own length, so the two grids drifted apart; and the wall can stand decimetres in front of that line, which hid the doors. They now take the shader's columns and the wall's own offset. The street door's column comes from whole numbers only (seed and run length), so the JavaScript finds the same door and keeps awnings off it (the awnings that sat over a door are gone: 1,731 `H2` cells, nearly all 2–3 m lower where they were). Cornices, balcony slabs, awnings and signs were lit as roofs are (kind 19, matched to the aerial photo), about twice as bright as the walls in shade; they now have a matte kind lit as the walls are (25), and cornices on brick stay closer to the brick's colour. Frame time unchanged within noise (two alternating rounds against `HEAD`); signal heads 201; miniatures, night, dusk and lite checked. Still flawed: the door's glass looks flat in daylight; railings on the far side of a balcony seen edge-on read as a grey screen-door; the modern blocks' balconies still have windows behind them.
- **2026-12-18:** Facades. Blank walls had two causes: BBR's storeys and gutter height often stop well below the walls the laser scan found (a low wing's figures on a tall block), and buildings BBR calls sheds (gutter under 4.2 m) got the shed material even when their scanned walls stand 20 m. Storeys are now recounted at about 3.2 m up the scanned walls' median top when that is 1.6 m or more above BBR's, a wall part taller than the building carries on with rows of the same height, and scanned "sheds" of 6 m or more are houses. Wall area left blank above the last row of windows fell from 14.5 % to 3.6 %. Window style follows BBR's year: six panes before 1850, a transom and a pediment over the first floor, hoods above, a string course at every floor 1850–1900, small panes in the top light 1900–40, three lights under a top light 1940–65, glass nearly to the floor after 1990; corner stones on houses before 1900 (all by eye, not from the photos). Older street fronts get a moulded cornice in two steps under the eave, one piece for each level stretch of wall. About 60 % of the 1850–1940 blocks of four storeys or more get a stack of iron balconies (two on long fronts). Shops now have a street door between them; old houses have painted double doors in six colours, newer ones glass doors with a stair light at night; each shop has its own sign colour, and one in five an awning, one in ten a hanging sign (placement random, not from photos). A zinc downpipe stands near the start of most wall runs, with rain streaks under the sills, light staining and grime under the eaves. Cornices, balconies, awnings and signs are solid in `H2` (17,220 cells next to walls raised, none away from them; flights at balconies stop 0.4–1.5 m out; signal heads unchanged at 201). Tiles across the map's edge are clamped to it, so no photo tile outside the map is asked for. City triangles +109,000 always drawn (+4.7 %) and +250,000 within 620 m. Frame time +0.2 to +1.2 ms (Nyhavn 10.1 against 9.3, roofs 10.2 against 9.1), lite +0.3 to +1.1 ms. Still flawed: the iron railings read as solid dark boxes; a window behind a balcony stays a window, not a door; cornices on brick fronts are pale for some; awnings can fall over a door (all four fixed in the next entry).
- **2026-12-18:** Trees in five shapes from the genus in Københavns Kommune's tree register (`trae_basis`, added to `tools/fetch.sh`): 2,901 detected trees stand on a register tree, 5,112 take the commonest shape within 40 m, 9,850 are guessed. Near the camera (150 m, 70 m in lite) each is a trunk, limbs and leaf clumps with ragged edges and leaf flecks; further off the old crown, now indexed (56 corners instead of 276), dissolving into the near trees by a screen dither between 150 and 210 m. Wind sways both, and their shadows. Frame time is lower than before in most views (Nyhavn 11 against 12.5 ms, lite 9.6 against 11.5) and up to 1.1 ms higher over the dense park. Signal heads now stand on GeoDanmark's mapped posts where one is just past the stop line (32), and step back along the lane where the junction mouth has no kerb: 201 heads, up from 144; 3 stop lines still have none. The plain BBR box at (90, 116) outside Magasin is a third, lower glass pavilion (3.8 m from the laser scan, glass in full-resolution oblique crops). The small houseboat's hull is white again: the oblique photos were flown on another day, with a different red boat at that berth. Still open: hedges, shrubs and grass; autumn colours by eye; the 9,850 guessed shapes.
- **2026-12-18:** Moving traffic gets traffic lights wherever two routes cross or merge within a car's width (74 junctions; those closer than a bus can wait between are one), timed by Webster's method from the routes' traffic (cycles 40–120 s), with 144 signal heads on poles behind the mapped kerbs (`city.kerb`) whose lamps follow the phases and glow at night. Cars follow and queue, enter a junction only if there is room beyond it, and now and then take one of 103 right turns that cross no route on the same green. Routes through a junction loaded above 85% carry fewer cars. The two directions of a street are pushed 2.8 m apart where they came out closer (457 of 4,073 route points, median 0.21 m, at most 1.44 m), never to within 1 m of a kerb. Over two minutes, overlaps between cars fell from 127 to 0, and none in ten minutes; queues stay level. Parked cars that reach into a moving lane (about 195 of 21,000, mostly where OpenStreetMap parking areas cover the carriageway) are left out. Cyclists have eyes, brows, nose, mouth and hair under the cap. Nyhavn's four BBR houseboats, until now plain 2.5–3.9 m boxes, are boats: hull outline from BBR, cabin tops from the laser scan (2.8–6.4 m above the water), roofs and decks draped with the aerial photo, hull colours from the canal side in the oblique photos, window rows by eye and lit at night, solid in `H2`. Frame times unchanged, full and lite. Still flawed: 71 of 215 stop lines have no mapped kerb within 12 m to the right and get no signal head; no left turns; the laser scan caught only half of the small red-hulled houseboat, which seems to have moved between scan and photo; faces read only close up.

- **2026-12-17:** Electric Damen Ferry 2306 E3 harbour buses (23.3 × 6.0 m, Movia yellow with green electric stripe, stepped smoked glazing, forward-raked wheelhouse, open bow deck and Dannebrog) and 20 Nyhavn vessels (placed from the 10 cm 2025 aerial photo and 0.4 m laser scan, with tapered masts, spars, furled sails, deckhouses, bulwarks, fenders, matte standing rigging and solid masts in `H2`) built by Gemini in `index.html`, with no measurable frame-time regression.
- **2026-12-17:** Bridge cyclists pedal with their speed. Added instanced cars and yellow electric city buses on 80 directed OpenStreetMap routes in full and lite, with deck slopes and night lights. Moving traffic has no collisions or junction control.
- **2026-12-17:** Parked cars and bicycles drawn as instances of six shared models (hatchback, estate, van, taxi, city bike, cargo bike), built by Codex: 130 MB less graphics memory at the same speed. They are now solid to the glider, about as high as they look. Details under step 2.
- **2026-12-16:** Kongens Nytorv Metro surface parts checked against post-2019 photographs, the 10 cm 2025 orthophoto, 2025 oblique photos, BBR records and the 0.4 m laser scan, and rebuilt in `index.html` (leaving `NYT.lift`, the statue, garden, trees, kiosk, food stand and surrounding buildings untouched). Rebuilt the two 2019 Cityringen (M3/M4) sunken stairwells (`metro_w` at 79.5, 0.55 and `metro_se` moved 4.2 m east to its real site at 168.25, 28.25) with watertight granite steps in two flights and a mid-landing, grey granite parapets with raised stainless-steel rails on posts, twin/single central stainless handrails, recessed softly-lit underground concourse portals (kind 13/18, no white glowing surfaces), interior lintel M emblems, openings cut exactly in the `groundMat` shader, and cantilevered dark-grey M-totem poles at their real corners. Replaced the misidentified raised glowing "SE Metro glass skylight" at (168.9, -11.5) — shown by the laser scan (0.00 m height) and 2025 obliques to be a flush dark-metal ventilation grille — with flush non-glowing (`kind 19`) 7×2 steel grating, plus the two smaller matching SW flush ventilation grilles at (110.9, -4.4) and (103.5, 1.5). Added the missing 2002 M1/M2 Kongens Nytorv Metro surface ensemble outside Magasin du Nord (Kongens Nytorv 13) and Danske Bank: four KHR glass pyramid skylights with brushed-steel ribs, apex caps, hollow dark wells (softly amber-lit at night) and daylight-prism columns, two see-through M1/M2 glass lift pavilions, the frameless glass-balustrade sunken stairwell by Danske Bank, its adjacent ventilation grille and M-totem poles, sharing one `paneMat` mesh and updating `H2` collisions and night ground light pools. Built by Gemini, then checked and corrected (the street's cut-outs, the grille's place and angle). Still simplified: the stairs go down about 2 m, not the real 3.4–3.9 m, because the water plane is at y = 0; the pyramids' height is by eye; the plain box at (90, 116) outside Magasin is a real structure that still needs a model.
- **2026-12-15:** Charlottenborg Palace (Ewert Janssen & Lambert van Haven, 1672–83; Kongens Nytorv 1) built by hand in `buildCharlottenborg` (`index.html`), reusing the shared helpers (`blockRing`, `setBlockCol`, `ridgeRoof`, `archPts`); its old BBR 2-ring record and chimneys are hidden in `tools/build.mjs`, leaving neighbouring Harsdorffs Hus (Kongens Nytorv 3–5, 1780) and Kunsthal Charlottenborg (Nyhavn 2, 1883) untouched. Every footprint, courtyard wall, roof ridge, hip, chimney and height is measured from the 0.4 m laser scan and BBR outline: 49.3 × 59.3 m red-brick Dutch Baroque quadrangle enclosing an open 31.7 × 34.3 m courtyard (left open in `H2` so the glider can fly into it), two projecting corner pavilions under low-pitched green copper roofs and sandstone balustrades (14.65→15.45 m), steep dark charcoal pantile roofs (14.55→18.92 m) with front-to-back dormers and 10 plastered chimneys, and the lower east wing (10.55→13.10 m) with its 3-bay sandstone Tuscan arcade and curved green copper pavilion and octagonal cupola (17.1 m). Window rhythm, portal, balcony, pilasters and ornament are modelled by eye from the 2025 oblique photos. Against the 0.4 m laser scan, about 87% of the footprint is within 1 m and 93% within 2 m (median error 0.25 m). Built by Gemini; Claude then joined the cornices at the corners and added them along the south wall and above the east wing, where they were missing. All roofs (dark tile and green copper) use kind 12 (no night glow); the Kongens Nytorv front is floodlit (kind 13) while Nyhavn, south, east and courtyard wings use un-floodlit kind 4.
- **2026-12-15:** Hotel d'Angleterre (Kongens Nytorv 34) built by hand in `buildAngleterre` (`index.html`), reusing Magasin's hoisted helpers (`blockPrism`, `ridgeRoof`, `capLean`, `letters`); its old BBR record and chimneys are hidden in `tools/build.mjs`. Every footprint, roof deck and step is measured from the 0.4 m laser scan and BBR outline: the 15-bay white neoclassical Kongens Nytorv front with NE/SE chamfered corners and Østergade return, ground-floor portico (*D'ANGLETERRE*) and café veranda, central attic pediment (*HOTEL D'ANGLETERRE*) with three flagpoles, steep dark-slate mansard (19.5→27.1 m) with arched dormers, glazed Palm Court skylight pyramid (11.5→13.7 m) inside its 4-sided courtyard galleries, inner west wing (21.5 m), and the 82 m wing along Hovedvagtsgade to the chamfered NW corner at Ny Østergade (19.8→21.4 m mansard with 18 bays of windows and dormers, plus recessed rooftop penthouses to 24.5 m). Facade ornament, window proportions, portico details and awnings are modelled by eye against oblique photos. Against the 0.4 m laser scan, 68% of the building's footprint is within 1 m and 82% within 2 m (median error 0.42 m). Built by Gemini; Claude then closed the back of the front roof, which was open between 19.5 and 27 m, and turned the front dormers' roofs the right way. Slate mansards and the Palm Court glass pyramid use kind 12 (no night glow); the Kongens Nytorv palace front is floodlit (kind 13/14) while Hovedvagtsgade and Ny Østergade side wings use un-floodlit plaster (kind 4).
- **2026-12-15:** Magasin du Nord (Kongens Nytorv 13) built by hand in `buildMagasin` (`index.html`); its footprint, the canopy record and the chimneys on it are hidden in `tools/build.mjs`. The front on the square was made by Gemini from photographs and is modelled by eye: 21 bays, entrance canopy, balconies, mansards with *MAGASIN DU NORD*, corner pavilions, the dome with clock, figures, lantern and spire (46 m). Claude then rebuilt the rest of the block to Bremerholm from the laser scan, because the first version had placed it by the aerial photo, which leans tall roofs east (see step 4), and had left the upper block floating 18 m up over a hole to the street. Now 71% of the block's roof is within 1 m of the scan and 81% within 2 m; most of the rest is wall edges and courtyards. Also added: windows on the south end wall in Vingårdstræde, lettering in place of plain gold strips (*MAGASIN DU NORD* on the north pavilion and over the entrance, *HOTEL DU NORD*, *TH. WESSEL & VETT.*), the sign on posts above Lille Kongensgade, and seated figures on the dome in place of blocks. Slate and glass roofs are no longer floodlit at night; the lantern still is.
- **2026-12-14:** Kongens Nytorv corrected against photographs: the king resculpted (helmet, face, mantle, baton, saddlecloth), the kiosk rebuilt, and the metro lift moved to its real place as a glass tower. What had been taken for the lift is a food stand. `tools/christian5.mjs` had a wrong term in its triangle reduction (`q[8]*z`, now `2*q[8]*z`), which had roughened the whole sculpture.
- **2026-12-14:** Kongens Nytorv statue (`tools/christian5.mjs` → `data/christian5.bin.gz`), pedestal, Krinsen garden, double tree rings, benches, lamps, kiosk, metro entrances, collisions and hunt landmark built (building fronts still to do).
- **2026-12-14:** `CLAUDE.md` (also linked as `AGENTS.md` and `GEMINI.md` for other tools), `tools/shots.py` and `tools/sculpt_preview.py` added.
- **2026-12-14:** plan written. Before it: the Gefion Fountain in 3D (`2bba699`) and better water (`490525b`).
