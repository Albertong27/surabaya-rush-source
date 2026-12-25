# Surabaya Rush

A driving game for phones on the real streets of central Surabaya, Indonesia. Motorbike, car, bus or bicycle; three modes; works offline once installed.

Play: https://albertong27.github.io/surabaya-rush/

This repository holds the source. The built game is in `game/`, a submodule pointing at [surabaya-rush](https://github.com/Albertong27/surabaya-rush), which GitHub Pages serves.

## Build

```
git clone --recurse-submodules https://github.com/Albertong27/surabaya-rush-source
cd surabaya-rush-source
npm install
npm run build
python -m http.server 8123 --directory game
```

To publish a new version, commit and push inside `game/`.

## Where things are

- `src/sim.js`: game rules, vehicles, traffic levels
- `src/world.js`: 3D city. `src/vehicles.js`: vehicles as seen close by. `src/models.js`: simple vehicles for far away, and people. `src/parked.js`: motorbikes at the kerb
- `src/mapview.js`: mini map, full map and choosing a start
- `src/track.js`, `fork.js`, `turns.js`, `branch.js`: the loop and its side roads
- `src/gubeng.js`, `tugu.js`, `kota.js`: the districts around Stasiun Gubeng, Tugu Pahlawan and Kota Lama. `node tools/build-station.mjs`, then `node tools/build-drive.mjs tugu` and `node tools/build-drive.mjs kota`, rebuild their map data
- `src/street.js`: draws the road, kerbs, pavements and trees of a side drive
- `mapdata/`: OpenStreetMap extracts with contact details removed. `npm run map` rebuilds `src/map.json`

## Checks

- `node tools/same-driving.mjs`: basic driving still matches the first version
- `node tools/law-test.mjs`: law mode is fair
- `node tools/route-test.mjs car rush`: every route choice. Set `TRAFFIC=crowded` for other traffic levels
- `node tools/start-test.mjs car rush`: starting anywhere on the map, at every traffic level
- `node tools/menu-test.mjs <url> 9391 shot-`: real taps through the menu and map (needs Chrome)

## Credits

Map data © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). 3D rendering by [three.js](https://threejs.org) (MIT).
