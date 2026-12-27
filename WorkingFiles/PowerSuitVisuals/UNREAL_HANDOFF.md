# Unreal handoff

Written for whoever picks this up on a desktop with the game installed, including a Claude session that has none of the earlier conversation. Read [DESIGN.md](DESIGN.md) first.

## Who does what

| Work | Where | Why |
|---|---|---|
| Blender modelling, simplifying, UVs, texture baking, LODs, scripts | Cloud or desktop | Blender runs headless in the cloud; this blockout was built that way. Cloud baking is CPU only |
| Extracting the Pioneer mesh and skeleton | Desktop | Needs the installed game |
| Unreal Editor, Blueprints, C++, packaging | Desktop | Needs the custom engine, an Epic-linked GitHub account and the game to test against |
| Judging how it looks and feels in play | Desktop | Needs the game running on a GPU |

A Linux modding setup exists, so running Unreal in the cloud is not impossible. It was not attempted: the cloud machine had no GPU, no game, 15 GB of memory and storage that is wiped, so it could at best compile and never test.

## Step 1: decide what the suit attaches to (decided: standalone first)

The owner chose **option B, the standalone cosmetic mod**, on 27 December 2026. The reasoning is kept below. Continue at step 2.

**PowerSuit 1.4.0 and ArmorModules 4.3.0 are both marked "Broken by 1.0"** on ficsit.app. Their last releases are from 11 February 2024 and target SML `^3.7.0`. The current loader is SML 3.12.1 on Unreal 5.6.1. Neither public repo has a branch with a port. So there is no working suit in the current game to dress.

| Option | For | Against |
|---|---|---|
| A. Port PowerSuit, then ArmorModules | Keeps the full feature set | Needs C++ work across several engine versions before any art shows up. Unknown size |
| B. Standalone cosmetic mod that puts the meshes on the Pioneer | Small, testable soon, reusable by A later | No suit gameplay until A happens |

Build B so the visual actor can be spawned by PowerSuit later. Before starting A, ask the original authors (Discord link in the repo README) whether a port is already under way.

## Step 2: install the toolchain

Follow <https://docs.ficsit.app/satisfactory-modding/latest/Development/BeginnersGuide/dependencies.html>. As of 27 December 2026 those docs specify:

- Custom Unreal Engine 5.6.1 from the Satisfactory Modding GitHub. A normal Unreal install does not work. The GitHub account must be linked to Epic, then through <https://linker.ficsit.app/link>.
- Visual Studio 2022, not 2026.
- Wwise 2025.1.6.
- At least 30 GB free by their estimate; allow well over that.

**Done when:** an empty mod packages and shows as loaded in the game.

## Step 3: attach one part before making any more art

Use the finished gauntlet in `game/GauntletController/`. It is self-contained and visible in both first and third person.

1. Import `SM_PS1_GauntletController_LOD0.fbx`, then add `_LOD1` and `_LOD2` as its LODs in the Static Mesh Editor. Import settings:
   - **Normals:** use the ones in the file (Recompute Normals off) and keep MikkTSpace on. The normal map was baked against them.
   - **Collision:** none, and set the component to NoCollision in game, or the armor will push the player around.
   - **Lightmap UVs:** off.

    It should measure about 23 cm along its longest side.
2. Import the textures and build one opaque material:

   | Texture | Unreal setting | Goes to |
   |---|---|---|
   | `_BC` | sRGB on | Base Color |
   | `_N` | Compression: Normalmap. Already DirectX, so do not flip green | Normal |
   | `_ORM` | Compression: Masks, sRGB off | R = Ambient Occlusion, G = Roughness, B = Metallic |
   | `_E` | sRGB on | Emissive Color, through a strength multiplier |

3. Attach it to the left forearm of the third-person mesh.
4. Walk, crouch, climb a ladder, ride a vehicle, use a hypertube.

**Done when:** it stays on the arm, on the correct side, in multiplayer as well as single player. This one test answers scale, axes, mirroring, bone names and replication cheaply.

### If you use Blender on the desktop

- Use Blender 5.3, the version the files and tools were made with. The Blender Lab MCP add-on needs 5.1 or newer and a running Blender window; the tools here need neither.
- Units are metric, 1 unit = 1 m. Each mesh's origin is its joint. Names follow `SM_PS1_<Module>_LOD<n>` and `T_PS1_<Module>_<BC|N|ORM|E>`.
- Change parts in `source/src/suit.js` or a new script, one module at a time, and run `tools/check_game.py` before importing. It fails on inside-out faces, broken edges, overlapping UVs, wrong size, extra materials and triangle limits.

## Step 4: get the real body into Blender

Export the player skeletal mesh as glTF with FModel (<https://docs.ficsit.app/satisfactory-modding/latest/Development/ExtractGameFiles.html>). **Keep it out of this repository.** It belongs to Coffee Stain, and this fork is public.

Then:

1. Write down the real bone names and replace the planned ones in DESIGN.md.
2. Move each `SKT_*` empty onto its real bone, **including rotation**. Each mesh's origin sits on its joint, but its axes follow the blockout's own convention, not the game skeleton's. Skipping this makes every part arrive rotated.
3. Refit the plates to the body, then repeat the clearance checks with the game's real animations.

## Step 5: make it game-ready

**Progress:** the gauntlet is done, and the other 13 modules exist as drafts in `game/`: 28,069 triangles for the whole suit at LOD0, 16,848 at LOD1, 10,686 at LOD2. Use the drafts to test attachment and materials once the gauntlet works. After the refit in step 4, re-run the tools at 2K and replace them.

- Paired modules come as `_L` and `_R` files that share one set of textures.
- `SM_PS1_PowerPack` has a second material slot, `M_PS1_Glass`, for the amber sight glass. Give it a translucent material. Every other mesh has one opaque slot.

The blockout is not a game mesh. Proposed targets, to be checked against comparable base-game equipment once it can be inspected:

| Item | Now | Proposed |
|---|---|---|
| Triangles, whole suit | 102,161 detailed, 28,069 draft | 35,000 to 45,000 at LOD0, then two or three LODs |
| Materials | 22 | 3: one opaque atlas, one glass, one emissive |
| UVs | Tiling, overlapping | One non-overlapping layout for the atlas |
| Bolts, vents, panel lines | Modelled | Mostly baked to the normal map |

Merge meshes that share a bone where they are never swapped separately. The blockout has open undersides and interpenetrating shells by design, so bake from it but do not ship it. The `Wear` vertex attribute marks chipped edges and is a good mask to bake.

## Step 6: build the visual actor

Put all meshes on one actor and attach each to its bone. Two things need motion of their own:

**Pauldrons.** Rotate each about its yoke pin, taking the sensor pod with the left one:

`angle = clamp(0.5 × (arm elevation − 44°), 0°, 22°)`

Arm elevation is the angle between the upper arm and straight down. The pin, in the `SKT_clavicle_l` frame in Blender, is at (0.107, 0, 0.094) m and the rotation is about the local Y axis, raising the outer edge. Mirror X and the angle for the right side.

**Hose.** Use a cable component, 20 mm thick, instead of `FLEX_PS1_PackToArm`. Its ends in Blender metres are:

- Pack end, in the `SKT_spine_03` frame: (0.180, 0.181, 0.162)
- Arm end, in the `SKT_upperarm_l` frame: (0.024, 0.092, −0.058)

These numbers all need converting after the empties are realigned in step 4.

In first person, show only the forearm parts, `SM_PS1_GauntletController` and `SM_PS1_ToolBracer`.

## Facts from the existing mod

Read from C++ source and from names inside asset files. **The assets have not been opened in the Unreal Editor.**

- `APowerSuitModuleAttachment::AttachToSuit` calls `AttachToActor(EquipmentParent, SnapToTarget)`, so attachments follow the whole suit actor, not a bone. It is a `BlueprintNativeEvent`, so a child class can override it. Source: `Private/Attachment/PowerSuitModuleAttachment.cpp` in [Nogg-aholic/PowerSuit](https://github.com/Nogg-aholic/PowerSuit).
- `Equip_PowerSuit_Parent` shows the base-game hover pack through `Attach_HoverPack`, so our pack must replace it. The same asset contains the name `Hide3PHoverPack`; start there.
- Suit blueprints contain `HoverpackControllers1p`, which puts controllers on the first-person hands.
- Only three bone or socket names appear in the assets: `ArmBaseSocket`, `hand_l` and `hand_r`.
- The biofuel suit's equipment, recipe, unlock and icons are in `Content/Suits/BiofuelSuit/`.

## First message for a desktop session

> Read `WorkingFiles/PowerSuitVisuals/README.md`, `DESIGN.md` and `UNREAL_HANDOFF.md`. We are building the standalone cosmetic mod and are at step 2. Check whether the Satisfactory modding toolchain is installed on this machine, tell me what is missing, and do not commit any extracted game files.
