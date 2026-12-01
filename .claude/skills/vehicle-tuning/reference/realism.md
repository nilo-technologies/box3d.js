# Realism levels

One table, shared by every car. Apply the row for the brief's level after the car and drivetrain layers. Do not tune these per car: when a car fails a realism check, fix the car layer. The exception is a failure the findings trace to the engine, such as the ABS lockup in [findings.md](findings.md) #7 and #20: no car or realism setting fixes it, so leave the preset alone and report it.

| Field | 100 | 75 | 50 | 25 | 0 (arcade) | How to apply |
| --- | --- | --- | --- | --- | --- | --- |
| tire grip | 1.0 | 1.15 | 1.3 | 1.45 | 1.6 | multiply all four friction values (`longitudinalPeakFriction`, `longitudinalSlideFriction`, `lateralPeakFriction`, `lateralSlideFriction`) on every wheel, and the rear wheels' `maxBrakeTorque` |
| rear grip | 1 | 1 | 1 | 0.985 | 0.975 | multiply the rear wheels' `lateralPeakFriction` and `lateralSlideFriction` again (on top of tire grip) |
| `rollInfluence` | 0 | 0.1 | 0.15 | 0.2 | 0.25 | set |
| `counterSteer` | 0 | 0.15 | 0.2 | 0.2 | 0.2 | set |
| `driftGripScale` | 1 | 0.85 | 0.7 | 0.55 | 0.4 | set |
| downforce | ×1 | ×1.5 | ×2.5 | ×4 | ×6 | multiply the car's `downforce` |
| center of mass drop | 0 | 0.05 | 0.1 | 0.17 | 0.25 | a standalone (`--file`) preset: subtract it from `chassis.centerOfMassOffset` y (m) for the level it is built for. A matrix car: the level's `comDrop` does it, below the car layer's `comHeight` and by no more than the car's `comDropLimit`; where the limit cuts it short the level raises `rollInfluence` to keep the cornering roll (findings #83) |
| `selfRighting` | 0 | 1 | 6 | 8 | 10 | set |
| `airControl` | 0 | 0.5 | 1.5 | 2.5 | 3.5 | set |
| `airAngularDamping` | 0 | 0.5 | 2.5 | 3 | 3.5 | set |
| `maxTiltAngle` | off | off | off | 70° | 55° | set (radians; 0 is off) |
| `tractionControl` | car's own | car's own | car's own | car's own | car's own | no level forces it (findings #60) |
| `abs` | car's own | car's own | on | on | on | |
| `brakeSteerGrip` | 0 | 0.05 | 0.1 | 0.1 | 0.1 | set: extra grip on all four tires while braking with the front wheels cornering (findings #61) |
| `differentialLock` | 1 | 1 | 1 | 0.5 | 0 | multiply the car's clutch type lock (`preloadTorque`, `accelerationLock`, `decelerationLock` of each differential, from `frontLock` and `rearLock`; see drivetrains.md) |
| `yawDamping` | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | set: a steering aid that stands for the driver, so on at 100% too; 0 is simulation steering (findings #81) |

A car can carry its own rear grip for a level: `rearGrip: { 50: 0.99 }` in the car layer replaces the row's value for that car. The sports car does, so its tail moves at 50% (findings #52). Use it when the shared row is right for the other cars; do not change the row for one car.

"Car's own" means the value in the preset's car layer (`tractionControl` and `abs` in `wheeledVehicleCars`). ABS uses the car's own value at 100% and 75% and is forced on at 50% and below. The car's own ABS follows the real car: road cars and supercars have it, a rally car does not. No level overrules traction control, and the car's own value does not follow the real car: the matrix sports car and supercar have `tractionControl: false` on purpose, as the rally car does, because the cars are driven without it (findings #59, #60). Do not turn it on for a level.

## What each level must do (the metrics check these)

| | 100 | 75 | 50 | 25 | 0 |
| --- | --- | --- | --- | --- | --- |
| step steer roll, × the archetype range | 1.0 to 1.0 | 0.6 to 0.85 | up to 0.65 | up to 0.45 | up to 0.3 |
| may spin in the 120 km/h step steer | yes | yes | no | no | no |
| back on its wheels from side and roof | must stay on the roof | either | must | must | must |
| braking, lateral g | archetype | ÷ and × 1.15 | 1.3 | 1.45 | 1.6 |
| keyboard moves (brake and turn, trail brake, lift off, slalom, flick) stay under 25° of sideslip | no | no | must | must | must |
| full lock at 120 km/h reaches this share of the level's lateral g floor | no target | 0.75 | 0.8 | 0.85 | 0.9 |

## How the targets scale

The metrics script turns an archetype range [lo, hi] (from archetypes.md) into the range for a level with `grip` from the table above and `arcade` = 1 - realism ÷ 100 (0 at 100%, 1 at arcade):

| Metric | Range |
| --- | --- |
| 0-100 | lo × grip^-0.6 to hi (a traction limited launch gets quicker with grip; this matches the old lo × (1 - 0.2 × arcade) at the old grips 1.1-1.45) |
| top speed | lo × (1 - 0.05 × arcade) to hi (downforce adds rolling resistance) |
| braking | lo ÷ grip ÷ 1.05 to hi ÷ grip |
| lateral g | lo × grip to hi × grip × 1.08 |
| step steer roll | archetype roll range × the level's roll factors in the table above: 100% is [lo, hi], 75% is [0.6 lo, 0.85 hi], 50% is [0, 0.65 hi] and so on. Below 75% there is no lower bound. |
| handbrake | heading change 45-360°, peak yaw rate 60-400°/s |
| keyboard moves | peak sideslip under 25° (`forgivingSlip`) at 50% and below, steer input through `createSteeringLimiter` |
| turning at speed (`stepTurnG`) | at least lateral g lo × grip × the level's share above, averaged over 0.5-2.5 s of the step steer |
| ride height | chassis 0.3-1.2 m above the ground after settling |
| launch line | under 2 m off the line by 100 km/h |

Example, hatch at 75% FWD: 0-100 5.15-7.20 s, top speed 232-275 km/h, braking 27.3-34.8 m, lateral g 1.04-1.34, roll 0.84-4.25°.

Across a car's levels, lateral g must not fall, braking must not get longer, roll must not grow and handbrake rotation must not slow as realism drops.

## Why these values

- **Forgiving steering from 75% down**: a keyboard player only has full lock, full brake and full throttle, so the levels must survive those. Every level below 100% has more grip on all four tires, which keeps the car's balance and so its handbrake drifts (a rear only grip bias stabilised the car too, but cut handbrake rotation by up to 20%, findings #33). The car layers carry the steering at speed (`speedReference`) and the front to rear tire balance, tuned with the WASD driver (findings #36-38); a realism row multiplier on the steering falloff spun the arcade cars once the steering limiter was in the keyboard moves. The rear grip row takes a little rear grip away from 25% down, so a corner taken too fast slides the rear instead of running wide, as an arcade car should (0.97 at arcade failed one perturbed flick at 26°). `counterSteer` stays at 0.2: it acts in every corner, not only in slides, and at 0.6 the arcade car turned at 0.8 g at full lock and 120 km/h (findings #31). `rollInfluence` stays low because it takes load off the outside rear wheel, which then locks when braking in a turn (findings #30).
- **Rear brakes scale with the grip** so the brake balance stays the same share of the rear grip at every level. Front brakes are capped by ABS (or lock without it), so they stay as the car layer sets them.
- **selfRighting 8 at 25%**: with less `rollInfluence` the 25% sports car rolled more, and one perturbed variant tipped over slowly onto two wheels after landing a jump on the rough ground; 6 did not catch it.
- **Grip 1.6 at arcade** (was 1.45): with more steering at speed, 1.55 still let the arcade RWD sports car spin in the flick (51°); 1.6 holds it under 12° in every perturbed variant. Lateral g is 1.78 g on the sports car.
- **driftGripScale 0.4 at arcade**: with counterSteer 0.7 and driftGripScale 0.45 the arcade cars rotated less under the handbrake than the 25% cars (141 vs 157°/s), because the counter steer caught the slide. 0.6/0.4 restored the ordering (170°/s); counterSteer is now 0.2 and the ordering holds with room to spare.
- **selfRighting 6 at 50%**: 3 was enough for the low sports car but not the taller rally body on its roof, and 4, then 5, stopped being enough for the FWD rally car and the supercars once the other rows changed. Taller or narrower bodies need more.
- **TC and ABS from 50% down**: below that the player should not have to manage wheelspin or lockups.
