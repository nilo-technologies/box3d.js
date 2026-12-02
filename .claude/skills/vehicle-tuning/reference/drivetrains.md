# Drivetrain layers

Apply after the car layer and before the realism row. Each car carries four numbers for these layers: `frontLsd`, `rearLsd`, `centerLsd` and `awdFront` (the AWD front torque share). `frontLsd` and `rearLsd` are the speed ratio limited slip (`limitedSlipRatio`). A car may also carry `frontLock` and `rearLock`, the clutch type limited slip of each axle: `{ preload, acceleration, deceleration }` for `preloadTorque`, `accelerationLock` and `decelerationLock`, each 0 when left out. The realism level multiplies all three by its `differentialLock` (1 down to 50%, 0.5 at 25%, 0 at the arcade level: the row is in realism.md, the value in `realismLevels` in `src/wheeled-vehicles.js`).

## FWD

- One differential: wheels 0 and 1, `torqueRatio` 1, `limitedSlipRatio` = `frontLsd`. Keep it open (1.0) unless the car has traction control: under wheelspin a limited slip front axle pulls the car to one side, 5.8 m over a 200 m flat out run for the 100% sports car at 1.15, against 0.2 m open. With TC the wheels barely spin and 1.15-1.3 suits a hot hatch. The rally car is the exception: it has no TC and keeps 1.3 for gravel, and its FWD presets drift 3.5 m at 100% and 1.4 m at 75%, inside the smoke test's 5 m (findings #25).
- The clutch type lock does not pull the car aside as the ratio does: the Civik has `frontLock` `{ acceleration: 0.1 }` for its helical differential and still passes the `drivesStraight` check (findings #77).
- Move the center of mass forward 0.15 m (`centerOfMassOffset` z += 0.15). A transverse engine sits over the front axle, and it puts weight on the driven wheels. Without it a 420 N·m FWD sports car took 7.05 s to 100 km/h; with it, 6.32 s.
- Anti-roll: front × 0.8, rear × 1.6. The stiffer rear bar lets the rear rotate and offsets the front-drive understeer.
- A front engine car is naturally 60/40 front heavy as FWD. A mid engine car converted to FWD keeps only about 40% on the front even after the shift, so its launch is traction limited (4.7-8 s to 100 km/h for a 720 N·m car; the 100% preset runs 6.2 s with launch control): that is physics, not a tuning fault.

## RWD

- One differential: wheels 2 and 3, `torqueRatio` 1, `limitedSlipRatio` = `rearLsd` (1.4 supercar with TC, 1.1 rally; 1.0 on the sports car and the GT-86R, which use `rearLock` instead).
- On an asphalt car with no traction control, limit slip with `rearLock`, not `rearLsd`: `{ acceleration: 0.2 }` on the sports car, `{ acceleration: 0.3, deceleration: 0.1 }` on the GT-86R, `{ acceleration: 0.1 }` on the Civik's what-if RWD layout. The ratio is all or nothing and loops the car; the lock has a middle (findings #69, #71). The rally car, which has no traction control either, keeps its ratio of 1.1 and no lock: it was not retuned.
- Bars as the car layer has them.

## AWD

- Two differentials: wheels 0/1 with `torqueRatio` = `awdFront` and `limitedSlipRatio` = `frontLsd`; wheels 2/3 with `1 - awdFront` and `rearLsd`.
- Each axle takes its own clutch lock: the front differential the car's `frontLock`, the rear its `rearLock`. A car that should lock both as AWD carries both (the Civik: `{ acceleration: 0.1 }` on each); the sports car and the GT-86R carry only `rearLock`, so as AWD their front differential is open.
- `centerLimitedSlipRatio` = `centerLsd` (1.25-1.4).
- Anti-roll: front × 0.9, rear × 1.1.
- Front shares by archetype: sports 0.4 (40/60), rally 0.5 (50/50), supercar 0.3 (30/70), hatch 0.4-0.5.
- AWD launches are engine limited, not traction limited, so 0-100 barely changes with realism (4.33 s at every level for the sports car).

## Torque shares and wheel order

Wheels: 0 front left, 1 front right, 2 rear left, 3 rear right. Shares must add to 1; the smoke test checks the matrix. Leave unused differential slots as `{ leftWheel: -1, rightWheel: -1, torqueRatio: 0, leftRightSplit: 0.5, limitedSlipRatio: 1 }` and set `differentialCount`. `preloadTorque`, `accelerationLock` and `decelerationLock` may be left out of a differential: `b3CreateWheeledVehicle` and `b3WheeledVehicle_SetDrivetrain` fill them with 0.
