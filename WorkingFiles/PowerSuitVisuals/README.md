# Power suit visuals: Tier 1 biofuel suit (Rev 3 blockout)

A wearable 3D body for the power suit, which today is shown as recoloured base-game materials. This folder holds the approved direction, a working blockout and the tools that generate it. Nothing here is referenced by the mod yet.

| Front | Back | Exploded |
|---|---|---|
| ![Front three-quarter view](images/three-quarter.jpg) | ![Back view](images/back.jpg) | ![Exploded view](images/exploded.jpg) |

The first game-ready part, rendered from the exported FBX files and textures. Left to right: LOD0 (1,353 triangles), LOD1 (788), LOD2 (486).

![Gauntlet at three levels of detail](images/gauntlet-game.jpg)

## Start here

| If you want to | Open |
|---|---|
| Look at it | `viewer/index.html` in a browser (loads three.js from a CDN, so it needs internet) |
| Model on it | `blender/PowerSuit_T1_Rev3.blend` (saved from Blender 5.3) or the `.glb` for other versions |
| Know why it looks like this | [DESIGN.md](DESIGN.md) |
| Import the finished gauntlet | `game/GauntletController/` |
| Put it in the game | [UNREAL_HANDOFF.md](UNREAL_HANDOFF.md) |

## Status

- **Decided:** this ships first as a standalone cosmetic mod.
- **Done:** silhouette, module split, materials and wear mask, four test poses, measured clearances, Blender file.
- **Game-ready:** the left gauntlet, in `game/GauntletController/` (three LODs, one material, 2K textures). It is the part for the first in-game test.
- **Not done:** fit to the real Pioneer mesh, game meshes for the other 13 modules, anything in Unreal.
- **Not blocking the standalone mod:** PowerSuit and ArmorModules are both listed as "Broken by 1.0" on ficsit.app (checked 27 December 2026).

## Rebuild it

`source/src/suit.js` is the model: every part is generated from code. Edit the files in `source/`, not `viewer/index.html`.

```bash
cd WorkingFiles/PowerSuitVisuals/source
npm install                      # three.js and Playwright, pinned
npx playwright install chromium  # skip if Chromium is already set up
pip install -r requirements.txt  # Blender 5.3.1 as a module, only for the Python tools

python3 build.py                 # src/ -> viewer/index.html
node tools/export_glb.js         # viewer -> blender/PowerSuit_T1_Rev3.glb
python3 tools/make_blend.py      # glb -> organised .blend (add --render for test renders)
node tools/dump_poses.js && python3 tools/clearance.py   # collision report
node tools/screenshots.js        # images/

# game meshes: export the pair, look for loose parts, bake (about 90 s at 2K on 4 cores), check the FBX files
node tools/export_game.js        # or name modules: node tools/export_game.js GauntletController
python3 tools/check_floating.py
python3 tools/bake_game.py GauntletController   # -> game/GauntletController/ (--size 1024 --preview for a quick look)
python3 tools/check_game.py GauntletController
```

Once someone starts hand-modelling in the `.blend`, that file becomes the source of truth. `make_blend.py` overwrites it, so save hand-edited work under a new name.
