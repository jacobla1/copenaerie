#!/bin/sh
# Downloads the raw city data into tools/raw/. Run from the repo root: sh tools/fetch.sh
#
# Sources
#   Københavns Kommune, kbhkort WFS (https://wfs-kbhkort.kk.dk/k101/ows)
#     bygning          GeoDanmark building footprints joined with BBR (storeys, roof and wall
#                      material, year) and an estimated gutter height per building
#     vand_oversigtskort  harbour, canals and lakes
#     automatisk_detekterede_traeer_kk_beta  detected trees with height and crown area
#     trae_basis       the municipality's tree register: species, category (street, park, ...) and crown size
#     dp_haek, dp_bevoksninger, dp_pur_formkl_buske, dp_graes  the park maintenance plan (driftsplan): hedges, shrub
#                      beds and thickets, clipped shrubs, lawns and verges, on the municipality's own land
#   OpenStreetMap via the Overpass API (© OpenStreetMap contributors, ODbL)
#     tall building:parts, spires and domes, plus building/roof colour tags; bridge outlines and the roads across them;
#     hedges, scrub, grass, parks and gardens (for the state's gardens, courtyards and private hedges)
set -e
cd "$(dirname "$0")/raw"
BBOX_LL="12.555,55.662,12.615,55.698"
OSM_BBOX="55.662,12.555,55.698,12.615"
WFS="https://wfs-kbhkort.kk.dk/k101/ows?service=WFS&version=1.0.0&request=GetFeature&outputFormat=json&srsName=EPSG:25832&bbox=$BBOX_LL,EPSG:4326"

for L in vand_oversigtskort automatisk_detekterede_traeer_kk_beta dp_haek dp_bevoksninger dp_pur_formkl_buske dp_graes; do
  echo "kbhkort: $L"
  curl -sS -m 300 "$WFS&typeName=k101:$L" -o "$L.json"
done
echo "kbhkort: bygning"
echo "kbhkort: trae_basis"
curl -sS -m 300 "$WFS&typeName=k101:trae_basis&propertyName=wkb_geometry,kategori,traeart,slaegt,dansk_navn,slaegtsnavn,planteaar,kronediameter,stammeomfang,busk_trae,byrumstype" -o trae_basis.json
curl -sS -m 600 "$WFS&typeName=k101:bygning&propertyName=wkb_geometry,tagrendehoejde_estimat,antaletager,tagdaekningsmateriale,ydervaeggensmateriale,bygningensanvendelse,opfoerelselsaar,byg_kort_areal,bygningstype" -o bygning.json

UA="copenaerie/1.0 (https://github.com/jacobla1/copenaerie)"
echo "overpass: tall parts and spires"
curl -sS -m 180 -A "$UA" --data-urlencode "data=[out:json][timeout:120];(way[\"building:part\"]($OSM_BBOX);way[\"building\"][\"height\"]($OSM_BBOX);way[\"building\"][\"roof:shape\"~\"pyramidal|conical|spire|onion|dome|tented\"]($OSM_BBOX);way[\"man_made\"~\"tower|spire\"]($OSM_BBOX);relation[\"building\"][\"height\"]($OSM_BBOX););out tags geom;" https://overpass-api.de/api/interpreter -o osm_parts.json
echo "overpass: colour tags"
curl -sS -m 180 -A "$UA" --data-urlencode "data=[out:json][timeout:120];(way[\"building\"][\"building:colour\"]($OSM_BBOX);way[\"building\"][\"roof:colour\"]($OSM_BBOX);way[\"building\"][\"roof:material\"]($OSM_BBOX););out tags center;" https://overpass-api.de/api/interpreter -o osm_colours.json
echo "overpass: bridges"
curl -sS -m 180 -A "$UA" --data-urlencode "data=[out:json][timeout:120];(way[\"bridge\"][\"bridge\"!=\"no\"]($OSM_BBOX);way[\"man_made\"=\"bridge\"]($OSM_BBOX);relation[\"man_made\"=\"bridge\"]($OSM_BBOX););out body geom;" https://overpass-api.de/api/interpreter -o osm_bridges.json
echo "overpass: streets (for the lamps hung over them)"
curl -sS -m 180 -A "$UA" --data-urlencode "data=[out:json][timeout:120];way[\"highway\"~\"^(primary|secondary|tertiary|residential|unclassified|living_street|pedestrian)$\"]($OSM_BBOX);out tags geom;" https://overpass-api.de/api/interpreter -o osm_streets.json
echo "overpass: squares, pedestrian areas, parking and bicycle parking"
curl -sS -m 180 -A "$UA" --data-urlencode "data=[out:json][timeout:120];(way[\"place\"=\"square\"]($OSM_BBOX);relation[\"place\"=\"square\"]($OSM_BBOX);way[\"highway\"=\"pedestrian\"][\"area\"=\"yes\"]($OSM_BBOX);relation[\"highway\"=\"pedestrian\"]($OSM_BBOX);way[\"area:highway\"]($OSM_BBOX);way[\"amenity\"=\"parking\"]($OSM_BBOX);nwr[\"amenity\"=\"bicycle_parking\"]($OSM_BBOX);way[\"man_made\"=\"quay\"]($OSM_BBOX););out body geom;" https://overpass-api.de/api/interpreter -o osm_areas.json
echo "overpass: hedges, scrub, grass, parks and gardens"
curl -sS -m 240 -A "$UA" --data-urlencode "data=[out:json][timeout:200];(way[\"barrier\"=\"hedge\"]($OSM_BBOX);nwr[\"natural\"=\"scrub\"]($OSM_BBOX);nwr[\"landuse\"=\"grass\"]($OSM_BBOX);nwr[\"leisure\"~\"^(park|garden)$\"]($OSM_BBOX););out tags geom;" https://overpass-api.de/api/interpreter -o osm_green.json
echo done
