# CopenAerie

A small glider run through central Copenhagen at golden hour, built from Denmark's open map data: real building footprints, laser-scanned roofs and the 2025 aerial photo. It opens with a self-running cinematic flyby. Press **Enter** (or click **Fly the city**) for a landmark hunt: the game names six of 32 landmarks, one at a time, and you have to find them with no map, only a compass and the distance to the target, which turns amber while you close in and blue while you drift away. Close to the landmark a grey miniature of it grows in overhead, turning slowly: every triangle of the city within a set radius of the landmark, cut out of the map, shrunk to about 17 m across and set on a round plinth that shows land and water. Fly through it to find the landmark and get the next one. Easy shows the miniature from 150 m, Normal from 75 m and Hard from 40 m, and Hard names each landmark only in Danish. Stuck? **Reveal** (or **R**) shows the miniature from anywhere, for 30 s. Your time is the score, with 3 s added for each crash, and each difficulty keeps its own best. The results also show how direct your route was: the straight-line distance between targets divided by the distance you flew. Near the edge of the map a warning comes up, and then the glider turns itself back toward the middle.

This is the city sibling of [Aerie](https://github.com/jacobla1/aerie). The glider is scaled down to a 3.6 m model so it fits Copenhagen's streets and canals, and you can fly under the bridges: 39 of them, from the canal bridges of Christianshavn and Slotsholmen to Knippelsbro, Langebro and Inderhavnsbroen.

## Run

The page loads `data/city.json`, `data/traffic.json`, `data/roofs.bin.gz`, `data/gefion.bin.gz`, `data/christian5.bin.gz` and the aerial photo tiles in `data/ortho/`, so serve the folder over HTTP rather than opening the file directly:

```sh
python3 -m http.server 8765
# open http://localhost:8765
```

## Controls

- Mouse, arrow keys or WASD to steer
- On phones and tablets, tilt to steer: bank the phone like a steering wheel to turn, tip the top edge away to dive and back to climb. Level is however the phone is held when the run starts. The **Tilt** button switches back to dragging on the screen. Add `?tilt=1` to try it with a desktop browser's sensor emulation
- Hold **Space** (or the left **Shift** key, or the **Brake** button on a touch screen) for the airbrakes: they slow the glider from 120 to about 50 km/h. Climbing slows it too, to about 80
- **R** (or the **Reveal** button) shows where the current landmark is, for a 30 s penalty
- **Esc** returns to the flyby
- **M** toggles sound
- **N** switches between dusk and night

Phones and tablets get a lighter city so the browser doesn't run out of graphics memory: no kerbs, parked cars or bikes, half-resolution aerial photo tiles and smaller shadow maps. Moving traffic and pedalling cyclists remain visible. Add `?lite=1` or `?lite=0` to the URL to force either version.

Append `#debug` to the URL to expose `window.__step(seconds)`, `window.__dbg.look(position, target, fov)` and `window.__dbg.place(position, yaw)` for stepping the simulation, framing stills and dropping the glider anywhere (for example just short of a bridge). Set `window.__hold = true` to pause the normal frame loop.

## Where the city comes from

| What | Source |
| --- | --- |
| ~11,800 building footprints, gutter heights, storeys, roof and wall materials, construction year | Københavns Kommune's kbhkort WFS, layer `bygning` (GeoDanmark footprints joined with BBR) |
| Roof shapes: ridges, gables, dormers, towers and the height of every building | Danmarks Højdemodel surface and terrain models (0.4 m laser scan), Klimadatastyrelsen via Dataforsyningen |
| Streets, squares, quays, parks and every roof's colour and detail | GeoDanmark spring orthophoto 2025 (10 cm), Klimadatastyrelsen via Dataforsyningen |
| Harbour, canals and lakes | kbhkort layer `vand_oversigtskort` |
| ~17,900 trees with height and crown area | kbhkort layer `automatisk_detekterede_traeer_kk_beta` |
| Tree species (street and park trees), for the trees' shapes | kbhkort layer `trae_basis`, the municipality's tree register |
| Towers, spires and domes (Christiansborg, City Hall, Vor Frelsers Kirke, the Marble Church and others), plus building and roof colours where tagged | OpenStreetMap via the Overpass API |
| Bridge outlines and the roads across them, which set each deck's direction | OpenStreetMap (`man_made=bridge`, ways tagged `bridge`) |
| Moving cars and city buses | OpenStreetMap via Overpass, `osm_streets.json` (primary, secondary and tertiary ways, including direction, access and lane tags where available) |
| ~740 km of kerb lines and ~5,900 street posts (lamp, sign and signal masts) | GeoDanmark `VEJKANT` and `MAST`, read from Klimadatastyrelsen's GeoDanmark map service and traced back into lines and points |
| Squares and pedestrian areas (cobbles), parking areas and bicycle parking | OpenStreetMap (`place=square`, `highway=pedestrian`, `amenity=parking`, `amenity=bicycle_parking`) |

Each roof is meshed from the laser heights inside its footprint (`tools/roofs.mjs`): the eave line is sampled just inside every wall, then interior points are added wherever the surface misses the scan by more than 0.8 m, and the lot is joined by a constrained Delaunay triangulation. That gives about 670,000 roof triangles for 10,950 buildings. The other ~800 buildings, mostly newer than the scan, keep a generated roof. The aerial photo is draped over roofs and ground. It was flown near midday, so its hard shadows are lifted in preprocessing, and its haze is countered in the shader with extra contrast and saturation.

Facade colours come from Klimadatastyrelsen's 2025 oblique aerial photos (`tools/fetch_oblique.py`, `tools/facades_dk.py`). Every wall is projected into the north, east, south and west photos that face it, views blocked in the laser surface model are dropped, and the median colour of the clearest view is kept. About 54 % of wall segments get a real colour, and the rest (mostly courtyards) fall back to a palette chosen from BBR material and year. Windows, frames with glazing bars, sills, surrounds, doors, shopfronts with sign boards, brick courses, plinths, cornices and the shadow under the eaves are drawn in the shader. The windows sit back in the wall: the shader finds where the view ray meets the set-back glass, draws the opening's inner sides and lets the opening shade the glass. Behind the glass are curtains, blinds and lit rooms, and the panes reflect the sky or the street. A screen-space ambient occlusion pass darkens corners and the foot of each wall on desktop. Vor Frelsers Kirke's church body uses the laser-scanned roof instead of OpenStreetMap's boxes, and its gilded spiral spire and Børsen's dragon-tail spire are modelled by hand, and about 1,600 street lamps hang on wires between facing buildings along OpenStreetMap's streets. Nyhavn's 20 vessels (18 historic wooden sailing ships and two low open canal tour boats) are placed from the 10 cm 2025 aerial photo and 0.4 m laser scan along the canal — leaving the south fairway clear — with bulwarks, deckhouses, roof rails, fenders, bowsprits, tapered masts, spars, furled sails, matte standing rigging and solid masts in the collision grid. The four houseboats BBR records there are built as boats in `buildHouseboats`: hull outline from BBR, cabin heights from the laser scan, roofs and decks draped with the aerial photo, hull colours from the oblique photos; their windows are lit at night.

Roofs carry about 17,000 chimneys, found where the raw laser scan stands well above the filtered roof surface. Pitched roofs run 0.45 m past the wall and end in a dark gutter, except where the house next door shares the wall. Bay windows go on the apartment blocks built from 1885 to 1935, balconies on modern blocks, and a gabled frontispiece over the canal on Nyhavn's old houses, whose painted colours are pushed back from the haze of the oblique photos. The landmarks are modelled by hand around the laser scan's measurements and checked against Klimadatastyrelsen's oblique aerial photos (2025, and 2019 where the 2025 photos are pixelated or show scaffolding):

- **The Marble Church:** the rotunda with its statues and the portico toward Amalienborg, the drum of paired columns, the copper dome with 24 gilded ribs and two rows of lucarnes, and the lantern under a gilded ball and cross.
- **Christiansborg's tower:** the granite shaft, then the bell stage, lantern and onion in dark brown copper, a ring of gilded balls and the three crowns.
- **City Hall's tower:** a red brick shaft with an arcade, white stone bands and a clock on each face, then a copper hood with corner pinnacles, an open lantern and the spire.
- **The Round Tower:** windows climbing beside the ramp, the railed platform, the observatory and the flag.
- **The Opera:** its roof slab runs out over an open plaza, above the curved glass front of the foyer.
- **Knippelsbro:** its two control towers.
- **Amalienborg:** Frederik V on horseback.
- **Christiansborg:** the palace in grey granite under its steep roofs from the laser scan, with its own rows of windows (the rusticated ground floor and its small mezzanine windows, the tall windows of the main floor under their hoods, the second floor and the attic), the tower's granite shaft with its column of windows, Slotskirken's drum and low dome and its portico of four columns, and on Christiansborg Slotsplads the arc of granite bollards and Frederik VII on horseback.
- **Det Kongelige Teater:** the sandstone front on Kongens Nytorv with five arched doors, the loggia of three arches between paired columns, and Holberg and Oehlenschläger by the steps; behind it the ribbed grey dome over the auditorium, a horseshoe 31 m across with its flat crown at 34 m, measured from the laser scan.
- **Magasin du Nord:** the 21-bay sandstone front on Kongens Nytorv (1893–94), modelled by eye from photographs: the entrance canopy, the balcony rail, the arched windows, the loggia under its great arch with *MAGASIN DU NORD* over the door, the slate mansards and corner pavilions with their gilt lettering, and the dome with its clock, seated bronze figures, open lantern and spire at 46 m. Behind it the rest of the block to Bremerholm is fitted to the laser scan: the stepped offices along Bremerholm, the 31 m block in the middle, the glass pyramid, the terrace with its curved conservatory, the mansard wing and red-roofed house on Vingårdstræde, the glazed slope along Lille Kongensgade with the store's sign on posts, and the pale hipped skylight in the south-west. The aerial photo leans these roofs east by a fifth of their height, so the photo draped on them is shifted back to fit.
- **Hotel d'Angleterre:** the white neoclassical palace front on Kongens Nytorv (1872–75) between chamfered corners, with its six-column entrance portico (*D'ANGLETERRE*) and café veranda awnings, central pedimented attic (*HOTEL D'ANGLETERRE*) and three flagpoles, and steep dark-slate mansard (19.5–27.1 m) with arched dormers; behind it the rest of the block is fitted from the laser scan and BBR outline, including the gridded steel-teal glass skylight pyramid over the Palm Court (11.5–13.7 m), the inner west wing (21.5 m), and the 82 m wing along Hovedvagtsgade to the chamfered corner at Ny Østergade with its narrow slate mansard, 18 bays of windows and dormers, and recessed rooftop decks wearing the lean-corrected aerial photo.
- **Charlottenborg:** the four-wing Dutch Baroque red-brick palace on Kongens Nytorv and Nyhavn (1672–83), fitted from the laser scan and BBR outline: 15-bay west front with projecting copper-roofed corner pavilions and sandstone balustrades, arched Doric portal, balcony and giant pilasters, steep dark charcoal pantile roofs (14.55–18.92 m) with dormers and plastered chimneys along Kongens Nytorv, Nyhavn and the open courtyard (kept clear in the collision grid so the glider can fly into it), and the lower east wing (10.55–13.10 m) with its three-bay sandstone Tuscan arcade and curved green copper pavilion and octagonal cupola at 17.1 m.
- **Skuespilhuset:** plain dark brick over a glazed ground floor, with a ribbon of glass round the top floor and the stage tower as a plain block of banded brown brick, 32 m high.
- **Holmens Kirke:** red brick under slate, with one row of tall round-arched windows, a Dutch Renaissance gable at the end of each arm of the cross (the brick stepped in three stages with sandstone scrolls, cornices, pilasters, obelisks and a round window, rising to a round-topped crown at 21 m), and its copper flèche on the crossing, all fitted to the laser scan.
- **Amalienborg:** the four palaces in pale stone under their slate roofs from the laser scan (OpenStreetMap's blocks over them are dropped), with a rusticated ground floor, the tall windows of the main floor under their hoods, and the top floor.
- **The Gefion Fountain:** Gefion with her whip behind the plough and the four oxen in green bronze, on the rocks in their granite bowl; the water spills over two sills into the lower pool between two spouting serpents, with the ramp round it up to Gefionbroen. The basins and levels follow the 10 cm aerial photo and the laser scan. The oblique photos are pixelated there, so the sculpture is modelled by eye from photographs (`tools/gefion.mjs`) and is a likeness, not a scan.
- **Kongens Nytorv:** Christian V on horseback over Envy and the four allegorical plinth figures (Minerva, Hercules, Alexander the Great and Artemisia) in patinated bronze (`tools/christian5.mjs`: height and orientation from the laser scan, the king with his crested helmet, mantle, baton and saddlecloth by eye from photographs, the rest more freely), on a stepped Baroque pedestal inside its cruciform iron-fenced terrace; around it the raised oval lawn of Krinsen, clipped quatrefoil boxwood hedges, 18 Copenhagen benches, 16 promenade lamps, two concentric rings of 84 young linden trees, the 1913 telephone kiosk with its gilded gables and two-stage copper roof (after a photograph) beside its café parasols, a food stand, and Kongens Nytorv Metro's surface parts — the two 2019 granite-parapet sunken stairwells, see-through glass lift tower, cantilevered M-totem poles and flush dark-steel ventilation grilles on the square, plus the 2002 M1/M2 ensemble outside Magasin du Nord (four glass pyramid skylights with daylight prisms, two glass lift pavilions, a glass-balustrade stairwell and flush grating) — all placed from the 10 cm aerial photo, 2025 oblique photos and laser scan.
- **Rosenborg:** red brick under green copper roofs and spires.
- **Den Sorte Diamant:** the black block leaning 4 m out over the quay, in bands of black stone and dark glass, split by the glazed wedge of the atrium, with the bridges across Christians Brygge to the glazed 1968 wing, fitted to the laser scan and the oblique photos.
- **Nationalbanken:** the 20 m block of dark glass between marble ends, its two courtyards and the walled garden, measured from the laser scan.
- **Børsen:** shown as it stood before the fire of April 2024, since the 2025 laser scan and photos show only its restoration tent. It is fitted to the 2019 oblique photos instead: eight steep copper wings across the roof on each side, each fronted by an ornamented brick gable, a larger gable in the middle of each side, small dormers between, tiered end gables, and the dragon spire over its open lantern.

At street level, kerbs follow GeoDanmark's kerb lines, with the road side worked out from the nearest street centreline. The full game draws 20,984 parked cars and 10,577 bicycles from six shared meshes. Their centres and directions come from the street and parking layout in `data/city.json`. These are generated parking places, not surveyed vehicles. A hash of each position picks the paint and model. The same 400 m tiles as the kerbs group the instances. The renderer skips rows outside the view and uses the collision grid to skip distant vehicles behind blocks of buildings. Visible rows share one draw per model in the main view, reflections and shadow maps. They flatten into the ground over the last 75 m before the tile centre reaches 620 m. Lite leaves them out.

The models use approximate dimensions from the [hatchback](https://www.volkswagen.co.uk/en/new/golf/golf-dimensions.html), [estate](https://www.volkswagen.co.uk/en/new/golf-estate/golf-estate-dimensions.html), [short van](https://www.fordservicecontent.com/Ford_Content/Catalog/owner_information/2KF012720AG-202507-en_GBR.pdf#page=457), [saloon](https://www.mercedes-benz.co.uk/passengercars/models/saloon/c-class/overview.html), [Danish bicycle parking manual](https://www.celis.dk/Bicycle_Parking_Manual_Screenversion.pdf#page=32) and [three-wheel cargo bike](https://www.christianiabikes.com/en/classic/) specifications. The car bodies are 4.28, 4.63, 4.50 and 4.70 m long respectively. The city bike is 1.80 m long and the cargo bike about 2.06 m. Shapes, colours and proportions of the details are by eye from photographs of [parked cars on Strædet](https://www.magasinetkbh.dk/indhold/biler-ud-baenke-blomster-ind-middelalderbyen), [a Copenhagen taxi](https://www.getyourguide.com/explorer/copenhagen-ttd12/how-to-get-around-in-copenhagen/) and [a cargo bike in Copenhagen](https://www.hygglo.dk/i/184-rent-a-christiania-bike). Model frequencies are artistic choices.

Moving cars and city buses follow 80 directed routes covering 83.6 km, counting each direction separately. `tools/traffic.mjs` joins through streets, keeps traffic on the right and adjusts lane offsets for parked cars. The street extract contains primary and tertiary ways, with no secondary ways in this area. The renderer samples bridge height at both axles. Each car follows the one ahead and brakes for it. Wherever two routes cross or merge within a car's width, the game puts traffic lights, merging junctions too close for a bus to wait between. Routes that conflict get different phases, each phase's green is set by Webster's method from the traffic of the busiest route it serves (2.5 s amber and 2.5 s all red after each), and routes through a junction loaded above 85% carry fewer cars. Cars stop 6 m short of the meeting point and go in only if there is room beyond. Signal heads stand on the GeoDanmark post just past each stop line where there is one, else on a pole behind the mapped kerb, a few metres back where the junction mouth has none; their lamps follow the phases. Some cars turn right, on curves that cross no route with the same green. Where the two directions of a street come out closer than 2.8 m they are pushed apart at load, but not to within 1 m of a kerb. Parked cars that reach into a moving lane are left out. Speeds, spacing, turn rates and vehicle mix are illustrative; there are no left turns or timetables. Moving vehicles are scenery the glider can fly through.

The yellow single-decker uses [published electric bus dimensions](https://en.yutong.com/products/E12.shtml) of 12.17 × 2.55 × 3.30 m. The window band, doors, roof equipment, mirrors and amber display are modelled by eye from [a Copenhagen fleet photograph](https://www.busportal.cz/clanek/dalsi-elektricke-autobusy-man-pro-kodan-18806) and [the electric buses at Skovlunde](https://upload.wikimedia.org/wikipedia/commons/7/7c/Opening_of_electric_buses_at_Skovlunde_Station_12.jpg). The display is decorative. Cyclists on bridges share the city bike model, with arms reaching the bars and knees bending to follow the pedals. They travel 5.2 m per crank turn, an assumed fixed gear.

Trees take one of five shapes from the genus in the municipality's tree register: ovoid (lime, maple, elm, ash, oak), broad dome (horse chestnut, plane), small and spreading (cherry, apple, rowan, hawthorn), slender (birch, poplar and columnar cultivars) or open (robinia, willow, alder). 2,900 of the 17,900 detected trees stand on a register tree, 5,100 take the commonest shape among register trees within 40 m, and the other 9,900, mostly in courtyards the register leaves out, are a guess weighted like the register's mix. Within 150 m (70 m on phones) each tree is a tapered trunk, limbs and leaf clumps whose edges thin out into holes; further off a single crown, the two dissolving into each other pixel by pixel between 150 and 210 m so nothing pops. Crowns sway in the wind, and so do their shadows. Autumn colours are by eye.

Squares, pedestrian areas and the quays are cobbled close up. The quays have granite coping and iron bollards, and Nyhavn has café tables under market umbrellas. This street detail is drawn only within about 600 m of the camera. Three electric Copenhagen harbour buses (modelled after today's 23.3 × 6.0 m Damen Ferry 2306 E3 fleet in Movia yellow with the green electric stripe, black hull and fender, open bow boarding deck, stepped smoked glazing, forward-raked wheelhouse and stern Dannebrog) run down the inner harbour, cyclists cross the longer bridges, and gulls circle over the water. Press N, or the Dusk button, for the same lap at night: lit windows, floodlit landmarks, pools of lamplight and stars.

The water's waves come from one repeating texture, baked at start-up and laid over itself at five sizes. Canals lie calm between their quays and the open harbour is ruffled by gusts, going by how much water surrounds each point. The city is drawn mirrored below the surface, and the reflection's depth sets how far the waves throw it: a quay stays sharp at the waterline while houses behind it break into streaks. Waves too small to see still count as roughness, which widens the sun's path and keeps distant water from shimmering. Harbour buses trail foam and a V of waves. Beyond the map's north and south edges the harbour runs on between made-up coasts.

The municipal water layer stops at each bridge face, so the build puts the water back under every OpenStreetMap bridge outline and raises the deck in a hump from street level to its clearance. Harbour spans over 55 m get about 5.4 m of clearance and piers roughly every 40 m. The canal bridges really clear only about 2.2–2.5 m, which a glider can't thread when the quays sit 2 m above the water, so in the game they get 3.4 m. Bridges aren't in any open dataset with heights, so these are approximations.

**Google Earth** was not used. Its 3D tiles need an API key and per-visit billing, and Google's terms don't allow extracting or storing them. **bbr.dk** itself is a lookup site; its data is already included through the `bygning` layer above.

## Rebuilding the data

The aerial photo and height model need a free [Dataforsyningen](https://dataforsyningen.dk) token, saved in `tools/.dataforsyningen-token` (git-ignored). The Python steps need numpy, opencv and tifffile.

```sh
sh tools/fetch.sh               # municipal and OpenStreetMap layers into tools/raw/ (git-ignored)
python3 tools/fetch_dk.py       # aerial photo and height-model tiles into tools/raw/dk/ (about 600 MB)
python3 tools/mosaic_dk.py      # stitches the heights above terrain into one grid
python3 tools/ortho_dk.py       # writes data/ortho/: 90 photo tiles (about 36 MB) and an overview
(cd tools && npm install)       # cdt2d, for the roof triangulation
python3 tools/fetch_oblique.py  # 522 oblique photos at 1/8 size into tools/raw/dk/sk/ (about 1 GB)
python3 tools/fetch_geodk.py    # GeoDanmark kerb lines and masts into tools/raw/dk/ (needs scikit-image)
node tools/build.mjs            # first pass writes tools/raw/walls.json
python3 tools/facades_dk.py     # facade colours into tools/raw/facades.json
node tools/build.mjs            # writes data/city.json (3.8 MB, 1.3 MB gzipped) and data/roofs.bin.gz (4.1 MB)
node tools/traffic.mjs          # reads tools/raw/osm_streets.json and data/city.json, writes data/traffic.json (32 kB)
node tools/gefion.mjs           # sculpts the Gefion Fountain's bronze into data/gefion.bin.gz (0.4 MB); needs no downloads
node tools/christian5.mjs       # sculpts Christian V and the four plinth figures into data/christian5.bin.gz (0.4 MB); needs no downloads
node tools/course.mjs           # checks the race course against the roofs and draws tools/raw/course*.png
```

Pass the path to `osm_streets.json` as the first argument to `node tools/traffic.mjs` to use an external download. This step can run independently with the existing `data/city.json`.

Without the height model, `build.mjs` still runs and every roof stays generated.

The course control points live in `tools/course-points.mjs`. They are mirrored in the `COURSE` constant in `index.html`.

## Checking changes

`tools/shots.py` takes pictures of the game from fixed viewpoints in a headless Chrome and measures frame times; `tools/sculpt_preview.py` shows a sculpture on its own. Both need Google Chrome, numpy, opencv-python and websocket-client, and describe their options with `--help`. `PLAN.md` lists what is being worked on.

## Attribution

- Contains data from Klimadatastyrelsen: GeoDanmark ortofoto forår 2025, skråfoto 2025, GeoDanmark vector data (kerbs and masts) and Danmarks Højdemodel (DHM/Overflade and DHM/Terræn).
- Contains data from Københavns Kommune (kbhkort) and GeoDanmark, including BBR building data.
- Landmark, bridge, street, square and parking geometry © OpenStreetMap contributors, available under the Open Database License (ODbL).
- Three.js r149 is loaded from jsDelivr.
