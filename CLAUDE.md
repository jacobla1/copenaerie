# Working on Copenaerie

Read `README.md` (how it's built) and `PLAN.md` (what's next) first.

## How to work

- **Look before changing.** Render the area as it is now and keep the pictures.
- **Build from evidence.** The aerial photo, laser scan and open map data come first, reference photos second. Say what is measured and what is modelled by eye. Some military areas are pixelated in the open photos on purpose: don't try to get round it.
- **Look after every change.** Render the game and study the pictures, close up and from afar. Code that runs is not proof that it looks right.
- **Iterate.** List what looks wrong, fix it, and render again until it holds up.
- **Find the cause before fixing.** Switch parts off until the fault disappears, then fix that part.
- **Before calling it done**, check dusk, night, `?lite=1`, the landmark hunt and its miniature, collisions, and frame time.

## Tools for looking

```sh
python3 tools/shots.py nyhavn gefion          # pictures of fixed views, into tools/raw/shots/
python3 tools/shots.py nyhavn --night --lite  # at night, in the version phones get
python3 tools/shots.py --at 20,7,845 --to 150,2,948   # any camera
python3 tools/shots.py --time                 # ms per frame now ...
python3 tools/shots.py --time --rev HEAD      # ... and as committed
python3 tools/sculpt_preview.py data/gefion.bin.gz    # a sculpture on its own
```

- Frame times drift with whatever else the machine is doing. Only compare runs made back to back, and repeat them: differences under about 1 ms mean nothing in a single run.
- Add a view to `VIEWS` in `tools/shots.py` for each new thing built.
- For checks in motion, use `Game` from `tools/shots.py` with `window.__dbg` and `__step(seconds)`. `__dbg.place([x,y,z], yaw)` puts the glider in free flight.

## Code

- The game is the single `index.html`, with no build step. Generated data goes in `data/`, and the scripts that make it go in `tools/`.
- Units are metres: x east, y up, z south. Water is at y = 0, streets at `GROUND` = 2.
- Match the existing style: compact code, and comments that explain why.
- Reuse the existing helpers (`Tile`, `quad`, `box`, `lathe`, `walls`) and the shader's material kinds, listed in the comment above `cityMat`. Geometry added to a `Tile` gets shadows and shows up in the hunt's miniatures by itself.
- Solid things also need writing into the collision raster `H2`.
- For a sculpture, follow `tools/gefion.mjs` and `buildGefion`.
- In shaders, clamp before `pow()`: a negative base gives NaN, which bloom spreads into black blocks.
- If something looks hollow or see-through, check which way its faces point first.

## Safety

- Never commit or print `tools/.dataforsyningen-token`.
- Pushing to `main` publishes the site at https://jacobla1.github.io/copenaerie/, and the repository is public.

## Working with me

- Make ordinary choices yourself. Ask only when the answer changes the work.
- Report plainly: what changed, what you checked, and what is still flawed.
- Commit and push only when I ask.
- Update `PLAN.md` in the same commit as the work it describes.
