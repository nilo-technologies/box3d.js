---
name: vehicle-tuning
description: Build or tune a box3d.js vehicle (b3WheeledVehicleDef) to a brief such as "75% realistic FWD hot hatch" or "arcade RWD supercar", and prove it with the vehicle metrics script. Use when adding or changing a car preset in src/wheeled-vehicles.js (box3d.js/wheeled-vehicles), when a car drives wrong (spins, flips, understeers, won't shift, brakes long), or when asked how realistic or arcade a car feels.
---

# Vehicle tuning

A car is a `b3WheeledVehicleDef` built in three layers on top of `b3.b3DefaultWheeledVehicleDef()`:

1. **Car**: the body, wheels, suspension, real tires, engine, gearbox, brakes and aero, as the car would be with no driving aids beyond its own. Pick numbers from the archetype in [reference/archetypes.md](reference/archetypes.md).
2. **Drivetrain**: which wheels are driven, the differentials, and the weight and anti-roll changes that go with the layout. See [reference/drivetrains.md](reference/drivetrains.md).
3. **Realism level**: grip multiplier, arcade assists and stability aids, from 100% realistic to arcade. Use the table in [reference/realism.md](reference/realism.md) as is; it is shared by every car.

Every field and what the engine really does with it is in [reference/parameters.md](reference/parameters.md). Lessons from tuning the 75 car matrix, including engine quirks that will bite you, are in [reference/findings.md](reference/findings.md). Read findings.md before you start.

## Workflow

1. **Pin the brief.** Archetype (sports, rally, super, hatch, or the closest), realism level (100, 75, 50, 25, 0) and drivetrain (fwd, rwd, awd). If the brief is between levels, pick the nearer one and say so.
2. **Write the car layer** from the archetype ranges: mass, center of mass, wheel layout, tires, engine, gears, brakes, bars, steering, aero. Any field the archetype does not list stays at its `b3DefaultWheeledVehicleDef()` default; that is intended. Check the derived numbers before you run anything (see "Sanity math" below).
3. **Apply the drivetrain layer**, then **the realism row**, exactly as the reference tables say, in that order. The realism row comes last because it multiplies or offsets values the earlier layers set (tire friction, rear brakes, rear side grip, downforce, center of mass height). Front brake and handbrake torques are not scaled by the realism row; the rear brake is, by the tire grip, so size it in the car layer for 100% grip. For a single preset, size the front brake in the car layer for the grip of the level you are building (see "Sanity math"). In the matrix one car layer serves all five levels, so size them once and check every level with `--car`.
4. **Measure.** Save the car as a preset module (template below) and run
   `node examples/scripts/vehicle-metrics.mjs --file path/to/car.mjs`
   from the repo root. It needs the built `dist/` (already committed). One car takes about a second.
5. **Fix one symptom at a time** with the cheat sheet below. Change one knob, re-run, keep a note of what moved. Never widen a target range to make a car pass. If you believe a target is wrong, say so separately.
6. **Drive it with the keyboard**: `node examples/scripts/vehicle-wasd.mjs --preset <name>` or `--car <name>` (about 3 s a preset). A WASD driver laps a flat course through `createSteeringLimiter`, as a keyboard player does in the examples, sweeping the pace in g, and reports the highest clean pace (mean over three driver styles) and how the car fails above it (slide, plough or spin). Compare clean paces before and after a change; differences under 0.1 g are noise. Arcade levels should fail by sliding, not ploughing; see "Keyboard driving" below.
7. **Drive the mountain pass** when the brief is about how the car feels: `node examples/scripts/vehicle-feel.mjs --preset <name>` with a matrix preset such as `sports-50-rwd` (ten keyboard runs, about 15 s). It reports how hard the car pulls out of corners, how much it moves around, slides it recovered, spins and sudden stops (over 1.5 m/s lost in one step: on the pass nearly always a guardrail, but the count does not tell a rail from a bank). `--set engine.maxTorque=486` (repeatable) tries a field of that preset's car layer without editing the presets; it only works on matrix presets, and refuses a field the car does not have. See "Driving feel" below.
8. **Check robustness**: run again with `--perturb`, which repeats every test with the mass 3% off and the grip 2% off each way. A car that only passes at its exact values will flip on the next small change.
9. **Crash it and land it** when the body, the wheels, the ride height or the center of mass changed: `node examples/scripts/vehicle-crash.mjs --preset <name>` or `--car <name>` (about 15 s a preset). The car's collision body is built from its wheels, suspension and center of mass by `createWheeledVehicleChassis`, so all four move it. See "Crashes and landings" below.
10. **Done** when every check passes, perturbed runs included. For a set of cars (one car at several realism levels), also run them together so the realism ordering checks run: `--car <name>` for matrix cars, or check by hand that grip and braking improve and roll falls as realism drops.

A fifth, optional layer is the tire compound (`tireCompounds`: `sport`, `semiSlick`, `slick`), the same car with more grip and what is sized to it. Add `--compound <name>` to run the cars on one: the targets that follow the grip move with it. A change to a car's tire, brakes, bars or steering should still pass on `--compound slick`, apart from the 25% and 50% karts, which spin when braked into a turn on slicks (findings #86).

To work on the committed matrix instead, use `--preset rally-50-awd`, `--car rally` (all 15 rally presets; the cars are `sports` and `rally` with FWD, RWD and AWD, `super` with RWD and AWD, `gt86r` with RWD, `civik` with FWD, `imprezza` with AWD and `kart` with RWD, the `drives` on each car) or `--all` (60 presets, under a minute with the 120 mph lateral run). Add `--json` for machine readable output and `--quick` to skip the top speed run while iterating.

## Preset module for `--file`

```js
// my-car.mjs
const deg = (d) => (d * Math.PI) / 180;

export const target = { archetype: 'hatch', realism: 75, drive: 'fwd' };

export const preset = {
	title: 'Hot hatch, FWD, 75% realistic',
	halfExtents: [0.7, 0.32, 2.0], // chassis box (m): the painted body up to the bonnet line, sets the inertia
	apply(def) {
		def.chassis.mass = 1350;
		// ... car layer, drivetrain layer, realism row ...
		return def;
	},
};
```

Rules for `apply(def)`:

- `def` comes from `b3DefaultWheeledVehicleDef()`: 4 wheels in the order front left, front right, rear left, rear right, +z forward, +y up, left is +x.
- Fixed size arrays stay fixed size: `wheels` has 8 slots, `transmission.gearRatios` 8, `drivetrain.differentials` 4 and `antiRoll.bars` 4. Unused gear slots are 0. Set `def.transmission.gearRatios[i]` and `gearCount`, `def.drivetrain.differentials[i]` and `differentialCount`, `def.antiRoll.bars[i]` and `barCount`. Fill unused differentials with `{ leftWheel: -1, rightWheel: -1, torqueRatio: 0, leftRightSplit: 0.5, limitedSlipRatio: 1 }` and unused bars with `{ leftWheel: -1, rightWheel: -1, stiffness: 0 }`.
- Replace vector fields whole: `def.chassis.centerOfMassOffset = [0, -0.1, 0.05]`, not `[1] = ...`.
- Angles are radians.
- Plain object writes only: no imports from the repo and no globals, so the module runs anywhere.

## What the metrics measure

All on flat ground with the default shape friction (0.6, the tire reference, so grip is scaled by 1), and on tires at their best temperature: a car whose tire has `temperatureGrip` (the GT-86R) starts every test warm, as a road test is run, so its figures are not those of its first corner after a reset. The exact ranges for each realism level, and the fixed ranges below, are in [reference/realism.md](reference/realism.md) under "How the targets scale". `--json` prints every check with its range. A car gets 26 checks at 50% realism and below and 17 at 75% and 100% (the spin and righting rules differ); `--quick` drops the top speed check.

| Metric | Test | Realistic means |
| --- | --- | --- |
| `zeroTo100` | flat out from rest, launch control on | archetype range |
| `topSpeed` | flat out for up to 90 s | archetype range |
| `braking` | lift 0.25 s, full brake from 100 km/h | archetype range ÷ realism grip |
| `lateralG` | 60 mph held, the turn tightened until the tires are past their peak (steering ramped to half lock over 6 s, speed falloff off); see "Lateral g" below | archetype range × realism grip |
| `lateralGHigh` | the same at 120 mph, where downforce shows. Printed beside `lateralG`, not checked; n/a for a car that does not reach 120 mph in a minute, and with `--quick` | no range: read it against `lateralG` |
| `stepRoll`, `spun`, `flipped` | 120 km/h then full steer with the throttle held for 3 s | realistic cars roll and may spin; arcade cars barely roll and must not spin |
| `turnsAtSpeed` | the same step steer: lateral g averaged over 0.5-2.5 s | from 75% down, full lock must use a share of the level's grip (0.75-0.9 of the lateral g floor) |
| `forgiving brakeTurn`, `trailBrake`, `liftOff`, `slalom`, `flick` | keyboard moves through `createSteeringLimiter` (as a keyboard player drives): full brake and lock at 110 km/h, braking mid corner, lifting mid corner, lock to lock, opposite lock and let go | at 50% and below the peak sideslip stays under 25° |
| `shiftShare` | flat out through the gears | the engine upshifts at 87-93% of the limiter (median), as racing games do |
| `handbrakeYaw`, `handbrakeRate` | 60 km/h, full steer and a 0.8 s handbrake pull | at least 45° and 60°/s; less realism rotates faster |
| `sideRighted`, `roofRighted` | dropped on the side and on the roof, 6 s | 100% stays on its roof; 50% and below get back on their wheels |
| `rough*` | 15 s flat out over bumps, weaving, six runs from different starts and steering phases | finite state always; 50% and below go over in at most one of the six |
| `rideHeight`, `drivesStraight`, `brakesUpright` | settle, launch, braking | 0.3-1.2 m chassis height, under 2 m off line, no tipping |

## Lateral g

How hard the car corners at its limit, and the figure a brief usually names ("make it pull 1.3 g").

**How it is measured.** The way Forza Horizon rates a car, not the way a magazine does. A skidpad fixes the circle (200 or 300 ft) and raises the speed until the car will not hold the line; here the speed is fixed and the turn tightens until the tires are past their peak. A speed controller holds the speed while the steering ramps from straight to half lock over 6 s, with the speed sensitive steering off so the tires get all the lock they need. It runs twice: at 60 mph (`lateralG`, the figure the targets are for), where the tires and the suspension are nearly all there is, and at 120 mph (`lateralGHigh`), where downforce shows. The reading is the speed times the rate the car's path turns at, averaged over half a second, counted only while the sideslip is under 12°; the figure is the highest it reaches. The constants are `lateralSpeeds` in `vehicle-metrics.mjs`.

**Reading it.**

- It is the path that is measured, not the yaw rate. As the tail starts to step out a car yaws faster than its path curves, and speed times yaw rate then reads grip that is not there: the old test read the GT-86R's road tire at 0.97 g where the path gives 0.91 g, and at 120 mph it read 1.43 g on a car whose path made 1.13 g.
- So a figure from this test sits a little under a skidpad figure for the same tire. A real car's 0.98 g skidpad is about 0.91 g here: match a published skidpad figure to within some 7%, not to the digit.
- 120 mph against 60 mph says what the aero does. With no downforce the high figure is the lower one, more so with `tire.slideSpeedGrip` (the tire slides faster at speed): the GT-86R read 1.51 g and 1.40 g when it had it. A tire with a negative `tire.speedGrip` grips harder the faster it goes, so its high figure is the higher: the GT-86R now reads 1.67 g and 1.77 g. The sports car's 0.25 of downforce just makes it up at 100% (1.03 and 1.04 g). The supercar's 0.6 gives 1.21 and 1.34 g at 100%, and 2.25 and 3.21 g at the arcade level, where the realism row multiplies the downforce by 6.
- The realism row multiplies the tire friction (1.15, 1.3, 1.45, 1.6), and the figure follows nearly in step: the GT-86R's car layer reads 1.67 g at 100% and 1.85, 2.06, 2.33 and 2.59 g down the levels. Tune the car layer at 100% and check every level.
- The drivetrain moves it by a few percent on the same tires: on the GT-86R at 100%, RWD 1.67 g, AWD 1.66 g, FWD 1.62 g. Set the target's floor for the lowest of the three.

**What moves it** (measured on `gt86r-100-rwd`, which read 0.91 g before):

| Knob | What it does to the lateral figure | What comes with it |
| --- | --- | --- |
| `tire.latPeak` and `latSlide` (and `rear.tire.latSlide`, kept in the same ratio to the front) | the lever: about 1.2 g per unit of friction. 0.865 reads 0.91 g, 1.18 reads 1.30 g, 1.37 reads 1.51 g | nothing in a straight line: braking and 0-100 stay where they were. More roll (2.0° to 2.8°), so the arcade levels pass their roll limit until the bars go up with it (18000/14500 to 22500/18000). Hairpins get quicker (7.41 s to 6.72 s on the pass) and the keyboard moves calmer. Past about 1.3 g the center of mass decides whether the car stays on its wheels: at 1.5 g with it 0.44 m above the road (`comHeight` 0.13), the 100% GT-86R tipped over on the mountain pass in 9 of 90 keyboard runs, and 4 cm lower it finishes all 90. The center of mass stands on the hubs: its height above the road is the wheel radius plus `comHeight`, less the level's `comDrop`. The car also goes over more easily on rough ground at 50% and below: 6 rollovers in 189 runs at 1.5 g against 1 at 0.91 g (findings #75, #76) |
| the realism level | the whole tire, all directions: 50% of a car is 1.3 times its 100% | braking and traction rise with it; it is another preset, not a change to the car |
| `tire.slideSpeedGrip` | a little: 0.3 to 0.5 added 9%, 0.8 added 22% | it lifts braking far more (35.3 m to 30.7 m, then 28.5 m) and the launch: not a cornering knob (findings #70) |
| `downforce` | nothing worth having at 60 mph: 6 on a car with none added 13% | top speed fell from 226 to 203 km/h. It belongs to `lateralGHigh` |
| anti-roll bars | a few percent the wrong way: moving the roll stiffness to the front bar took the RWD sports car from 1.46 to 1.39 g (findings #72), and stiffer bars front and rear cost the GT-86R 0.01 g | use them for roll and for the inside rear wheel, and re-read the lateral figure after |
| `rollInfluence`, springs, center of mass height | nothing: tire grip is linear in load in this engine unless `loadSensitivity` is set | |

**Hitting a figure.** Set `latPeak` and `latSlide` from the slope above, run `--preset <car>-100-rwd`, and step them until the 60 mph figure reads the target. Then run `--car <name> --perturb`: check the roll at the arcade levels (raise both bars in the same proportion if it is over), `turnsAtSpeed`, the keyboard moves, and `roughUpright`, which is where a lot of side grip on a tall center of mass shows first. Then run the laps with `--keys` on the pass at 100%: a car that tips there needs `comHeight` down (in steps of a few cm: the balance goes loose as it comes down, and the collision body's sides must still start near it, which `pnpm test` checks), not stiffer bars, which made it worse. If the figure is one the brief gave, not one the old target range holds, the range in `archetypes` in `vehicle-metrics.mjs` is the brief written down: move it to the new figure with a few percent either side, with the floor low enough for the FWD car, and say that you did. That is not widening a range to make a car pass.

## Keyboard driving

Most players use WASD: full lock, full throttle or full brake, nothing in between. The examples pass the steer input through `createSteeringLimiter` (shipped in `box3d.js/wheeled-vehicles`), which caps the steer angle at 1.5 times the front tires' peak slip angle from the direction the front axle travels, and at the peak itself while braking. The presets are tuned for it. What the WASD sweep taught (findings #36-38):

- The front to rear tire balance decides whether a keyboard car turns, ploughs or spins. Without a limiter, full lock at speed takes the fronts far past their peak, and that understeer is what keeps the car from spinning. A limiter that holds the fronts near their best grip removes that safety, so the rear needs stability of its own: on the sports car a rear tire that peaks sooner (5.5° against 7°) and holds its grip past the peak, with the same grip as the front. 5% more rear grip did that too, but left the car pushing wide at full lock (findings #45).
- The input is eased in before the limiter caps it (`createSteeringSmoother`, 0.25 s turning in and 0.1 s letting go): a bare key put the front wheels at their angle in a few hundredths of a second and threw the car into the corner. The scripted keyboard drivers use it too. It costs the lap driver up to 1% of pace; slower than 0.3 s and 0.15 s it starts to lose runs in the fastest car (findings #80).
- Under it the vehicle damps sudden changes of the yaw rate (`assists.yawDamping`, 1.5 at every level): less yaw overshoot on turn-in and far less swing in a slalom or a flick, for 0.05 s more to full cornering. The handbrake switches it off. Together with the smoother it is the lag the keyboard lap driver has to live with: tune the two as one (findings #81). It also takes the momentum out of a pendulum turn: a Scandinavian flick at 60 km/h slid the GT-86R to 4 degrees with it and 35 without. Every realism level now has both: the game's cap on the yaw acceleration (`yawAccelerationLimit` 2.42 above 15.3 m/s, asked for) and the damping with a 0.05 s memory (`yawDampingTime`). The short memory alone kept the GT-86R's flick at 31 degrees and the keyboard drivers clean; the cap on top spins the scripted keyboard drivers on every car but the kart (findings #90, #91).
- A cap right at the peak (1.0) makes every corner taken too fast plough wide; 1.5 lets the car turn in and slide when overdone. Braking with extra lock spins the car, so the cap returns to the peak under the brake (`brakingPeakScale`).
- More steering at speed (`speedReference`) and lateral slide friction close to the peak raise the clean pace the most. Anti-roll bars, spring rates, the center of mass, steering rates, engine torque and the final drive barely move it (under 0.1 g): tire grip is linear in load in this engine, so load transfer does not shift the balance.
- With a keyboard throttle, a car without traction control steps out on every corner exit. Modern road cars have TC; give it to them.
- Every matrix car's tire has grip that rises with road speed (`tire.speedGrip` -0.45 with `speedGripReference` 15 m/s, in the engine; findings #89, #91). The friction values in a car's layer are then what the tire has at high road speed, so a standstill has 0.55 of them and 15 m/s 0.78. After changing `speedGrip` or its reference, refit them against the car's 100% braking from 100 km/h (the forward values) and its lateral g at its own `lateralKmh` (the side ones). The older `tire.slideSpeedGrip` (grip against how fast the tire slides, findings #70) is on no matrix car now: under ABS a braking tire hardly slides, so it boosted braking the same at every speed.
- The same recipe fitted the rally car and the supercar: a rear tire bias, slide friction near the peak, `speedReference` 15, a rear brake near the ideal split. Check the rear differential too: a strongly locking one (1.6 on the rally car) spins the car on power (findings #39).
- Arcade levels must still slide when overdone. `rearGrip` just under 1 (0.975 at arcade) turns the RWD car's overspeed failure from a plough into a slide; FWD and AWD cars still run wide, as front driven cars do.

## Driving feel

What a session on the pass with the sports car taught (findings #51-52):

- Measure before and after with `vehicle-feel.mjs`, and compare the mean rows. Single runs are chaotic: a spin or a hit in one run is not a result. Changes to the engine, gearbox, steering, differential and brakes mostly land inside that spread, so take a change only when the mean moves and the metrics still pass.
- Torque is what adds pull. Second and third gear are power limited, so more torque shows there. First gear is capped by traction control at about two thirds of the tires' grip, so gearing, shift points and a lighter flywheel do not add punch out of a hairpin.
- `engine.angularDamping` is power under another name (0.08 takes a sixth of the torque at the limiter). Leave it alone when the brief names a power figure.
- To make a level livelier, loosen the rear at that level with the car's own `rearGrip` (`rearGrip: { 50: 0.99 }`), not on the rear tire: the tire serves every level, and the arcade levels are already at their limit. Watch the keyboard moves in the metrics: 14-18° at 50% is lively, 25° is the limit, and they must hold with `--perturb`.
- More power and a looser rear both cost the autopilot at its top pace, because it holds full throttle into a slide. Run the laps at 0.8, 0.85 and 0.9 on every track after either, and with `--keys` on the pass.

## Crashes and landings

A car's chassis body is not a box. `createWheeledVehicleChassis` (in `box3d.js/wheeled-vehicles`) gives it a body as wide as its tires, with cut corners, a cabin, slippery bodywork and a nose and tail that crush against walls, and the mass data of the `halfExtents` box, so the handling metrics barely move (35 of the 45 matrix presets read the same to the last digit, the rest within 0.5%). `createAirLeveling` turns it toward the ground it will land on while it is in the air. What building them taught (findings #62-65):

- The wheels must be inside the body seen from above. A wheel that overlaps a wall or another car is taken to be standing on it, and throws that side of the car up. A wider track or tire widens the body with it; nothing to do.
- A hit above the center of mass rolls or pitches the car, and the presets put the center of mass very low (15 to 17 cm off the ground at arcade). The body's sides start 4 cm under it when the floor allows. The floor cannot go lower than a 20 degree crest needs (22 cm on a 2.55 m wheelbase), so at 25% and arcade the sides start above the center of mass and a hit in the door leans the car: most by 5 to 10 degrees, the arcade supercar by 40. A higher center of mass at that level (less `comDrop`) is what cures it, and that costs roll in every corner: a car layer's `comDropLimit` caps the drop for that car, and the level makes up the roll with `rollInfluence` (findings #83). The GT-86R and the Civik have one: on their small wheels the arcade center of mass was 14 cm off the ground, and the car went over when another hit it in the side.
- Lowering `suspension.minLength` raises the floor's limit: the wheels come further up into the body on the bump stops, so flat ground comes closer to it. A longer wheelbase raises the other limit, the crest.
- `airControl` is also how hard the car levels itself in the air (12 times it). At 0 the car flies as it left the ground: off a ramp that ends in a drop the nose falls about 10 degrees a second.
- The crush zone's depth is what the car has ahead of its front tires and behind its rear ones, less 8 cm, and at most 0.4 m. A short nose (a wheel moved forward, a shorter `halfExtents` z) crushes less: the rally car has 0.30 m and stops from 50 km/h at up to 49 g where the sports car has 0.40 m and 26 g.
- About one car in 200 rolls in a rough ground run whatever the body is, and which one moves with every change to it, so the check drives six runs and a car at 50% and below may go over in one (findings #65, #84). A car that goes over in two still has to be looked into: trace a run and see what tipped it, and fix the car (the Civik's `comHeight` came down 2 cm for it), not the count. To tell a change that makes rolling more likely from one that moves the run that rolls, sample many runs from other starts (48 a preset over eight presets told 9 rollovers from 30); do not raise the count or the number of runs to make a car pass.
- Do not judge a landing by its peak g. A hard landing bottoms out on the body's floor in one step; what to read is the dip, the hop, and whether the car is upright and still pointing where it was.

## Symptom to knob cheat sheet

| Symptom | First knob | Then |
| --- | --- | --- |
| 0-100 too slow, wheels spinning (rpm at the limiter, slip ≫ peak) | more weight on the driven axle (`centerOfMassOffset` z), limited slip on the driven diff | shorter first gear does not help: it is traction limited. Check `launchControl` is on: it holds the tires at their peak from rest, TC alone does not (findings #8, #28) |
| 0-100 too slow, no wheelspin | `engine.maxTorque`, `finalDrive`, lower `engine.inertia` | `peakTorqueRpm` closer to the launch rpm |
| shift point off (the `shiftShare` check) | `shiftUpRpm` ≈ 0.9 × `maxRpm` minus the clutch slip (about 270 rpm, 490 on a 720 N·m car) | the gearbox reads road rpm, which trails the engine, so the engine shifts higher than the setting |
| top speed low, and the output shows a gear below the top one at the limiter | `shiftUpRpm` lower | as above: road rpm never reaches a setting near the limiter |
| tops out a gear below the top one, below the limiter | fine if it passes: the road rpm in that gear sits just under `shiftUpRpm`. To use the top gear, lower `shiftUpRpm` a little | |
| top speed low, top gear, below the limiter (drag limited) | `assists.drag`, more power (`maxTorque`, a higher `peakTorqueRpm`) | a top gear that puts the engine nearer its power peak at top speed |
| top speed low, top gear, at the limiter (gearing limited) | taller top gear or `finalDrive`, or a higher `maxRpm` | |
| top speed high, below the limiter (drag limited) | `assists.drag` up | less power |
| top speed high, at the limiter in the top gear (gearing limited) | shorter top gear or `finalDrive`, or a lower `maxRpm` | |
| braking long with ABS on | front `maxBrakeTorque` down toward 1.15-1.25x the front peak torque at this level's grip (see "Sanity math"); far above it the fronts lock and ABS cannot recover them | tire friction |
| braking long without ABS | tire `longitudinalSlideFriction` (locked wheels slide), brake balance: rear brake lower so the rears lock last | `abs: true` if the level allows it |
| braking and cornering are to rise with speed, as a game's car does | `tire.speedGrip` negative with `tire.speedGripReference`: the friction values are then the high speed ones (-0.45 and 15 m/s on the GT-86R: 1.1 g of braking from 30 km/h, 1.7 g from 190) | not `tire.slideSpeedGrip`: under ABS a braking tire does not slide, so it reads the same at every speed (findings #89) |
| lateral g low, or the brief names a figure | `lateralPeakFriction` and `lateralSlideFriction` (`tire.latPeak` and `latSlide` in a car layer): about 1.2 g per unit, and nothing else changes in a straight line | then the bars for the extra roll. Not `slideSpeedGrip` (it lifts braking more), `rollInfluence` or the springs; downforce only shows in the 120 mph figure. See "Lateral g" |
| understeer at full lock (keyboard: fronts past their peak, rears with margin) | rear tire peak angle smaller than the front's (`rear.tire.latPeakAngle`) with no extra rear grip, front `latSlide` toward `latPeak` | an AWD car: `drive.awdRearGrip` a little under 1. FWD pushes by nature: a rear grip cut makes it spin on a lift. Bars do not move the balance. The balance is a cliff: step the rear in 1% steps and run `--perturb` and the laps; a car without TC at 100% (rally) may have no step that passes (findings #38, #45, #46) |
| snap oversteer, spins in the step steer | check `assists.yawDamping` is on (1.5 in the presets: it took the 100% supercar's step steer from 65° to 41°), then softer rear bar or stiffer front, rear LSD lower | rear tire `lateralSlideFriction` closer to the peak, less steering at speed (`speedReference` down). More `counterSteer` costs turning in every corner (findings #31), and a rear only grip bias costs drifts (findings #33) |
| spins braking in a turn (`forgiving brakeTurn`, `trailBrake`) | rear `maxBrakeTorque` down toward the ideal split (about 25-30% of the braking on a 50/50 car), rear tire side grip up (`rear.tire`) | lower `rollInfluence`, less `speedReference`. With the steering limiter, keep `brakingPeakScale` at 1 (findings #30, #37) |
| keyboard driver ploughs wide in corners (`vehicle-wasd.mjs`: low clean pace, fails by plough) | `speedReference` up, `latSlide` toward `latPeak` | the limiter's `peakScale` (1.5); never fix it with anti-roll or springs, they do not move the balance (findings #38) |
| keyboard driver spins on corner exit or lift (fails by spin) | `tractionControl` on, rear tire side grip up (`rear.tire` `latPeak` and `latSlide`) | an earlier rear peak (`rear.tire.latPeakAngle`), a less locking rear differential (`drive.rearLsd`) |
| slow in hairpins, turns in late | side grip is all that sets it (rotation = grip × g ÷ speed): `tire.slideSpeedGrip`, which adds the most where the tire slides slowest, and the handbrake for the entry | not lock alone, the differential, the rear brake or rear grip, which measured nothing; a later tire peak costs the hairpin and needs more lock and `speedReference` retuned (findings #66, #70) |
| spins its wheels pulling away, or loops under power in a corner (no traction control, keyboard throttle) | the loop: no speed ratio limited slip on the driven axle (`drive.rearLsd` 1.0; 1.1 to 2.5 all loop) and a small clutch type lock in its place (`drive.rearLock.acceleration` 0.1; less if it still loops). The straight line spin: `tire.slideSpeedGrip`, or more forward grip, on the driven tires alone if the braking distance must stay (`rear.tire.longPeak` and `longSlide`; check the 0-100 time against the car's own figure, findings #73) | not torque, gearing, weight on the driven axle or the flywheel, which measured nothing; traction control stops both and costs 0.3 s a hairpin (findings #69) |
| cannot be driven round a circle at full lock above a walking pace: the inside rear spins to the limiter | `drive.rearLock.acceleration` up in steps of 0.05 with the rear tires' forward grip at the fronts': measure with a fixed throttle (the GT-86R: 0.3 held 40 km/h, 0.45 holds 52, 0.5 loops) | a level that must forgive takes less of it through the car's `levels` (`differentialLock`); findings #89 |
| inside rear wheel spins the drive away out of slow corners | roll stiffness moved from the rear bar to the front one, the total kept (`antiRoll` 28000/6000 on the sports car): the inside rear keeps more load, and the keyboard moves calm down (findings #72). Then `drive.rearLock.acceleration` up, in steps of 0.05 from 0.1 | every step swings the tail further in the keyboard moves (`liftOff`, `slalom`, `flick`) and past a point the car loops at full lock and full throttle; preload does the same and deceleration lock measured nothing (findings #71) |
| rear wheels slip in a gentle turn under power (RWD, no traction control) | it is the inside rear wheel spinning, not a slide (cruise through the same turn: nothing slips). `drive.rearLock.acceleration` up: 0.1 to 0.2 doubled the cornering it takes (0.33 g to 0.65 g at full throttle in first gear on the 100% GT-86R) | the bars, the height of the center of mass and more rear forward grip moved it little; a car that spins nearly straight (the 100% sports car, 0.12 g) has too much torque for both tires and no lock helps: give its driven tires more forward grip (`rear.tire.longPeak` 1.2 took it to 0.87 g and its flick from 87° to 8°), then put the braking distance back with the front tires' forward grip, not the rear brake (findings #79); every step of lock is more power oversteer in the flick and the lift (findings #78) |
| flat out of corners, wants more punch | `engine.maxTorque`: second and third gear are power limited | not gearing or shift points, which measured nothing; a lighter engine (inertia 0.12) adds about 3% and swings one perturbed arcade car past the limit when lifting; first gear is capped by traction control (findings #51) |
| a level is too tidy: the tail never moves, the car ploughs when overdone | the car's own `rearGrip` at that level (0.99 at 50% on the sports car) | not the rear tire in the car layer: it takes the arcade levels past 25° (findings #52) |
| arcade car ploughs when overdone, should slide | `rearGrip` just under 1 at that level | keep the keyboard moves under 25° in `--perturb` |
| full lock at speed turns too little (`turnsAtSpeed`) | `steering.speedReference` up | lower `counterSteer`: it takes lock away in every corner (findings #31) |
| too much body roll | anti-roll bars, then spring `frequency`, lower `centerOfMassOffset` y | `rollInfluence` (an assist: realism 50 and below) |
| too little body roll at 100% or 75% | softer bars, `rollInfluence` 0 | the FWD layer adds bar stiffness overall (×0.8 front, ×1.6 rear), so an FWD car rolls less than the archetype's RWD figure |
| flips in corners | lower center of mass, `rollInfluence` up, `maxTiltAngle` | never on a realistic car on flat ground: fix the geometry first |
| handbrake does nothing | `maxHandBrakeTorque` above the rear peak torque at 100% grip, `driftGripScale` < 1 | test with full steer, not a little. At the arcade levels the handbrake need not lock the rears: `driftGripScale` already cuts their side grip |
| handbrake rotates less on the arcade level | `counterSteer` too high: it catches the slide | keep `counterSteer` ≤ 0.6 with `driftGripScale` ≤ 0.4 |
| stays on its roof at an arcade level | `selfRighting` up (taller bodies need more: 4 at 50%) | |
| rights itself from the roof at 100% | `selfRighting` must be 0 | |
| softer springs leave it on its roof, or throw it off at 100% | `suspension.preload` for the extra sag instead of a longer `maxLength` or a lower `minLength` | before nilo-technologies/box3d#15 a car that landed level on its roof never righted; check the engine is at least that version (findings #46, #47) |
| bounces or floats | `compressionDamping`/`reboundDamping` toward 0.5/0.8, spring `frequency` up | |
| lands on its nose with the throttle held | `createAirLeveling` is not being called before each step, or `airControl` is 0 | at 100% realism that is the car: lift before the jump |
| tips when hit in the side (`vehicle-crash.mjs`, "tipped") | the level's center of mass is far under the body's sides: on a matrix car a `comDropLimit` on the car layer (the most a level lowers its center of mass; the roll is made up with `rollInfluence`, findings #83), or a higher `comHeight`; in a `--file` preset a higher `chassis.centerOfMassOffset` y | a lower `breakover` option lowers the sides, but under 18 degrees a hatchback grounds on a 20 degree crest (findings #63) |
| thrown into the air by a wall or another car | a wheel is outside the body: the chassis is a plain box, not `createWheeledVehicleChassis` | |
| stops dead or tumbles sliding on its floor over a mesh | the mesh's inner edges are not marked: `b3CreateMesh(..., { identifyEdges: true })` | findings #64 |
| bottoms out on bumps | `maxLength - minLength` (travel), `frequency` up | |

## Sanity math before running

- **Axle load** ≈ mass × 9.81 × axle share ÷ 2 per wheel. The share comes from `centerOfMassOffset` z: 0.15 m on a 2.55 m wheelbase moves about 6%.
- **Tire peak torque** per wheel ≈ load × μ × radius, where μ is the longitudinal peak friction × the level's tire grip.
- **Brakes**: the risk is a front wheel locking at the brake step, before the weight has moved forward; with ABS on it then stays locked (findings #7). So size the front brake against the static front peak torque at the grip of the level you build: start at 1.15-1.25x for a single level car. Then measure. If braking is long, look at the front slip: if the fronts did not lock, a stronger brake shortens the stop (a soft, tall rally car stopped 2 m shorter at 1.7x); if they locked, go back down. The archetype brake values are the committed cars', which serve every level from 100% to arcade with one brake size, so they read high (about 1.6x) against 100% grip. Without ABS, a stronger brake just locks the wheels and braking is set by the sliding friction. Size the rear brake near the ideal split at full braking: rear share ≈ static rear share - (center of mass height ÷ wheelbase) × deceleration in g, about 25-30% of the braking on a 50/50 road car (the sports car runs 2600/900 N·m). More rear brake locks the inside rear when braking in a turn, and ABS does not catch it (findings #30); the realism row then scales the rear with the grip. A rear heavy mid engine car runs a larger rear share, but less than its static one: the supercar runs 2400/1500 (about 38%); 2200 (48%) spun it braking into a turn.
- **Handbrake**: about the rear peak torque at 100% grip or more, so it can lock the rears. Slightly under is fine: weight comes off the rear under braking, and below 100% realism `driftGripScale` cuts the rear side grip anyway.
- **Launch**: wheel force in first gear = `maxTorque` × gear × `finalDrive` ÷ radius. If this is several times the driven axle's grip (load × μ), the launch is traction limited and gearing will not help.
- **Speed at the limiter** in gear n = `maxRpm` ÷ (gear n × `finalDrive`) × 2π ÷ 60 × radius.
- **Top speed**: decide which limits it, then read the gear and rpm the metrics print next to the top speed. Drag limited (sports, super, hatch): the top gear's limiter speed sits above the target and v ≈ (0.58 × P ÷ `drag`)^(1/3), with P the engine power in watts at the rpm the top gear gives at that speed (P = torque at that rpm × rpm × 2π ÷ 60). Only about 58% of the engine power reaches the drag; rolling resistance (raised by downforce), wheel and engine damping and clutch slip take the rest. The engine runs about 300-400 rpm above the road speed rpm because of the clutch slip. Gearing limited (rally): with 400 N·m and drag 0.45 the drag limit is far above 215 km/h, so put the top gear's limiter speed in the target range instead.
- **AWD shares** (`torqueRatio`) must add up to 1.

## Writing back

When a tuning session teaches something new (a knob that did not do what the cheat sheet says, an engine quirk), add it to [reference/findings.md](reference/findings.md) with the measurement that showed it, and fix the cheat sheet if it was wrong.
