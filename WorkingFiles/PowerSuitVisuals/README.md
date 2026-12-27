# Power suit visuals: Tier 1 biofuel suit (Rev 3 blockout)

A wearable 3D body for the power suit, which today is shown as recoloured base-game materials. This folder holds the approved direction, a working blockout and the tools that generate it. Nothing here is referenced by the mod yet.

| Front | Back | Exploded |
|---|---|---|
| ![Front three-quarter view](images/three-quarter.jpg) | ![Back view](images/back.jpg) | ![Exploded view](images/exploded.jpg) |

The draft game version, rendered from the exported FBX files and textures alone. In each pair, left is the detailed model (102,161 triangles) and right is the game meshes at LOD0 (28,069).

![Detailed model and game meshes side by side](images/suit-game.jpg)

The finished gauntlet, left to right: LOD0 (1,353 triangles), LOD1 (788), LOD2 (486).

![Gauntlet at three levels of detail](images/gauntlet-game.jpg)

## Start here

| If you want to | Open |
|---|---|
| Look at it | `viewer/index.html` in a browser (loads three.js from a CDN, so it needs internet) |
| Model on it | `blender/PowerSuit_T1_Rev3.blend` (saved from Blender 5.3) or the `.glb` for other versions |
| Know why it looks like this | [DESIGN.md](DESIGN.md) |
| Import the finished gauntlet | `game/GauntletController/` |
| See the whole game version in Blender | `game/PowerSuit_T1_Game.blend` (keep it next to the module folders, it reads their textures) |
| Put it in the game | [UNREAL_HANDOFF.md](UNREAL_HANDOFF.md) |

## Status

- **Decided:** this ships first as a standalone cosmetic mod.
- **Done:** silhouette, module split, materials and wear mask, four test poses, measured clearances, Blender file.
- **Game-ready:** the left gauntlet, in `game/GauntletController/` (three LODs, one material, 2K textures). It is the part for the first in-game test.
- **Draft:** the other 13 modules, in `game/`, with three LODs and 1K textures. They pass the same checks but are shaped for a generic mannequin, so expect to replace them after the refit.
- **Not done:** fit to the real Pioneer mesh, final 2K bakes, anything in Unreal.
- **Known draft flaw:** at LOD2 the chest panel pokes through one intake slat and clips a corner of the ID label. Tighten the LOD2 limit (`DRIFT` in `bake_game.py`) for the final bake.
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
python3 tools/check_shape.py     # detail the game mesh leaves out that is too big to fake
python3 tools/bake_game.py GauntletController   # -> game/GauntletController/ (--size 1024 --preview for a quick look)
python3 tools/check_game.py GauntletController
python3 tools/assemble_game.py   # all modules on the mannequin -> game/PowerSuit_T1_Game.blend (add --render FOLDER for pictures)
```

Once someone starts hand-modelling in the `.blend`, that file becomes the source of truth. `make_blend.py` overwrites it, so save hand-edited work under a new name.
