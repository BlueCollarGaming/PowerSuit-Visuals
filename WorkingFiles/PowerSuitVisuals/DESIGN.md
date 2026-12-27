# Design

## Intent

Clean industrial utilitarianism: NASA hardware crossed with heavy construction equipment, bolted onto an ordinary Pioneer. It should look issued by an employer, maintained with a wrench and slightly over-engineered.

It is not sleek superhero armour, gothic power armour, cyberpunk or organic sci-fi.

## Principles

1. **The Pioneer stays visible.** Helmet, torso and legs read underneath. This is a harness worn over a suit, not a replacement body.
2. **Follow the load.** One gunmetal frame carries the pack weight to the ground: pack, shoulder yoke, belt, hip pivot, thigh strut, knee hub, twin shin rails, ankle clevis, boot. If a new part does not hang from that path, it needs a reason to exist.
3. **Orange covers, gunmetal carries.** Plates are shaped covers bolted on. Structure is never orange and covers never hold weight.
4. **Every part shows how it is attached.** Bolts, clamps, hinges, straps. Nothing floats.
5. **Rigid parts, real joints.** Each mesh belongs to one bone. Bending happens at gaps, hinges and the waist bellows.
6. **Shaped, then bevelled.** Plate outlines taper and step around the body. Plain rectangles wrapped around a limb were tried in Rev 2 and read as tubes.
7. **Hazard stripes mean something.** Only at pinch points, exhausts and fuel.
8. **Asymmetry is functional.** Sensor pod, arm hose and gauntlet are on the wearer's left; the right side stays open for tools.

## Palette

| Use | Colour | Notes |
|---|---|---|
| Chassis paint | `#E57A25`, highlight `#FA9549` | Chips on edges only, driven by the `Wear` mask |
| Frame and brackets | `#2E3238` | Satin, not black |
| Ceramic panels | `#D9D9D6` | Knee caps, ID plate |
| Biofuel sight glass | `#FFA21A` | Fuel level only; do not reuse amber as trim |
| Undersuit | Neutral dark in the viewer | The mod's current biofuel icon is green, roughly `#65814A`; the viewer has a toggle to compare |

## Modules

14 modules, 19 meshes, 101,389 triangles in total. Sizes are width × height × depth in cm, measured from the meshes. Paired modules list the left side; the right is a baked mirror, not a negative scale.

| Mesh | Planned bone | Size | Triangles | Material slots |
|---|---|---|---|---|
| `SM_PS1_PowerPack` | `spine_03` | 36 × 64 × 23 | 12,710 | 14 |
| `SM_PS1_ChestCarapace` | `spine_03` | 45 × 32 × 34 | 9,095 | 13 |
| `SM_PS1_ShoulderYoke` | `spine_03` | 34 × 15 × 32 | 6,928 | 4 |
| `SM_PS1_Pauldron_L / _R` | `clavicle_l / _r` | 19 × 10 × 21 | 3,034 | 5 |
| `SM_PS1_SensorPod` | `clavicle_l` | 13 × 18 × 21 | 2,866 | 8 |
| `SM_PS1_UpperArmLame_L / _R` | `upperarm_l / _r` | 15 × 15 × 17 | 1,730 | 4 |
| `SM_PS1_WaistBellows` | `spine_02` | 35 × 10 × 27 | 2,384 | 3 |
| `SM_PS1_HipBelt` | `pelvis` | 45 × 14 × 26 | 2,142 | 5 |
| `SM_PS1_ThighBrace_L / _R` | `thigh_l / _r` | 24 × 51 × 24 | 8,134 | 5 |
| `SM_PS1_ShinGuard_L / _R` | `calf_l / _r` | 22 × 47 × 28 | 10,420 | 8 |
| `SM_PS1_BootRig_L / _R` | `foot_l / _r` | 14 × 12 × 29 | 2,566 | 5 |
| `SM_PS1_ArmConduit` | `upperarm_l` | 13 × 25 × 16 | 1,472 | 4 |
| `SM_PS1_GauntletController` | `lowerarm_l` | 16 × 23 × 16 | 6,768 | 13 |
| `SM_PS1_ToolBracer` | `lowerarm_r` | 14 × 16 × 14 | 5,256 | 5 |

One part is flexible: `FLEX_PS1_PackToArm`, the braided hose from the pack to the left arm.

Bone names are Unreal mannequin defaults. **They are unverified**; see the handoff.

## Movement limits

Measured by intersecting the meshes on a generic mannequin with `tools/clearance.py`. Re-run after the refit, because the real body will change them.

| Motion | Result |
|---|---|
| Left arm forward | Clear to 100°. At 110° the sensor pod grazes the helmet |
| Left arm sideways | Clear to 90°. At 100° the arm plate meets the pauldron |
| Stride | Right arm and its plate brush the chest plate |
| Deep crouch | Shin guard overlaps the boot on both sides and the thigh brace on the right; thighs press into the belt; arms brush the chest |

The arm figures depend on the pauldron swinging on its yoke pin. The right arm was not swept separately; it is a mirror without the pod.

## Upgrade path

The same frame serves every tier, and tiers swap what is bolted to it.

- **Biofuel power pack:** The fuel canister unlatches from its cradle, so Tier 2 fits a longer cell there and Tiers 3–4 replace the radiator and stacks with a sealed reactor cap on the same cassette frame.
- **Chest carapace:** The centre keel is a quick-release spine: Tier 2 swaps in a status display, and Tiers 3–4 hang extra lames from its lower latch and close the side bays.
- **Shoulder yoke:** Two bent load bars carry the pack weight over the shoulders to the chest; Tier 2 adds a cross-brace between them and Tiers 3–4 a raised neck guard.
- **Pauldron:** It swings up to 22° on its yoke pin as the arm lifts. The crown channel is a shared hardpoint: the left one carries the sensor pod, the right one stays open for a Tier 2–4 shoulder module.
- **Headlamp & sensor pod:** Bolts to the pauldron channel on one foot, so Tier 2 adds a second sensor head and Tiers 3–4 trade it for a larger scanner.
- **Upper-arm lame:** Mounted to the arm, so it slides under the pauldron cap as the arm lifts. Tier 2 adds a second overlapping lame and Tiers 3–4 run it down to a powered elbow.
- **Waist bellows:** Overlaps the chest and belt so bending never opens a gap; Tiers 3–4 replace it with articulated abdominal plates.
- **Load belt:** The hip blocks take the suit weight into the legs. Tier 2 hangs side packs from them and Tiers 3–4 replace the pivots with powered hip actuators.
- **Thigh brace:** Plates bolt to a central load strut. Tier 2 slots an actuator into the channel between them and Tiers 3–4 close the front into a full cuisse.
- **Knee cop, shin guard & spring strut:** Everything clamps to the twin rails. Tier 2 doubles the leaf spring, and Tiers 3–4 close the calf and drive the ankle.
- **Boot rig:** Rides on the foot bone so the toe cap moves with the boot. Tier 2 adds a cleated sole plate and Tiers 3–4 a heel thruster.
- **Arm conduit:** Ends in a swivel on the elbow axis, and a flexible hose links its top coupler to the pack, so nothing pulls apart when the arm moves; later tiers sleeve it in armour without moving the couplers.
- **Gauntlet controller:** Sits clear of the wrist so it does not fight the HoverPack hand controllers. Tier 2 swaps the gauge face for a full display; Tiers 3–4 add tool hardpoints.
- **Tool bracer:** The open rail is the mount point for a Tier 2–4 tool or emitter.

## Decisions so far

| Decision | Why |
|---|---|
| Standalone cosmetic mod first, PowerSuit port later | Neither PowerSuit nor ArmorModules runs in the current game, and a standalone mod can be tested soon |
| Heavy Utility Vest is the only base | Chosen over the Exoskeleton Rig and the Field Engineer Harness |
| Sensor pod and braided hose on the left | Carried over from the Field Engineer Harness |
| Pod has no whip antenna | The mod's icon shows a helmet that already has one on that side |
| Gauntlet stops 5 cm short of the wrist | The mod puts hover pack controllers on both first-person hands |
| Pauldron is a short cap; the arm plate fills the gap | The longer pauldron hit the arm at about 25° of sideways lift |
| Fuel canister lies across the pack base | Reads as swappable, and keeps the back profile clear |

## Copyright

The mannequin and its helmet are generic clearance shapes made for this project. Do not add extracted game meshes, textures or logos to this repository; it is a public fork and the mod's own `ASSET_NOTICE.md` already leaves such assets out.
