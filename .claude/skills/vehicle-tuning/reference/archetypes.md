# Archetypes

Starting ranges for the car layer at 100% realism, and the targets the metrics script checks (`archetypes` in `examples/scripts/vehicle-metrics.mjs`). Pick values inside the ranges that fit the brief, then measure. Any field not listed here stays at its `b3DefaultWheeledVehicleDef()` default. How the targets move with the realism level is in realism.md. Targets are from published figures for real cars of each class; 0-100 figures are launch control runs, and so is the test: `assists.launchControl` is on by default.

## Targets (100% realism)

| | sports | rally | super | hatch |
| --- | --- | --- | --- | --- |
| real cars | Cayman GTS, M2 | Rally2 on gravel tires, on tarmac | 720S, Huracan | Golf GTI, Civik Type RS |
| 0-100 FWD (s) | 5.0-6.8 | 5.0-7.0 | 4.7-8.0 | 5.6-7.2 |
| 0-100 RWD (s) | 4.2-5.4 | 4.3-6.0 | 2.9-4.0 | 5.4-7.0 |
| 0-100 AWD (s) | 3.8-5.0 | 3.8-5.2 | 2.7-3.5 | 4.8-6.2 |
| top speed (km/h) | 245-290 | 180-215 | 300-350 | 235-275 |
| 100-0 braking (m) | 32-40 | 36-46 | 28-35 | 33-40 |
| lateral g | 0.95-1.15 | 0.85-1.05 | 1.1-1.4 | 0.9-1.08 |
| step steer roll (°) | 1.4-4 | 1.8-6 | 0.7-3 | 1.4-5 |

## Car layer ranges

| | sports | rally | super | hatch |
| --- | --- | --- | --- | --- |
| mass (kg) | 1300-1500 | 1200-1300 | 1450-1650 | 1300-1450 |
| `halfExtents` | ≈ [0.72, 0.28, 2.15] | ≈ [0.74, 0.34, 2.0] | ≈ [0.84, 0.24, 2.3] | ≈ [0.7, 0.32, 2.0] |
| center of mass y over auto | +0.10 (soft springs; +0.12 on the old 2.0 Hz ones) | +0.14 to +0.18 | +0.04 to +0.08 | +0.12 to +0.16 |
| center of mass z, before the FWD layer's +0.15 | 0 to +0.08 | +0.05 to +0.1 | -0.2 to -0.3 (mid engine) | +0.08 to +0.12 (about 60/40 front once the FWD layer adds its +0.15) |
| half track, wheelbase (m) | 0.8, 2.55 | 0.8, 2.5 | 0.86, 2.7 | 0.77, 2.6 |
| wheel `position` | [±0.8, -0.02, +1.3 / -1.25] | [±0.8, -0.05, +1.25 / -1.25] | [±0.86, 0, +1.4 / -1.3] | [±0.77, -0.04, +1.3 / -1.3] |
| wheel radius (m) | 0.33 | 0.37 (tall gravel tires; scale the final drive, brakes and wheel inertia with the radius) | 0.35 | 0.32 |
| spring frequency F/R (Hz) | 1.5 / 1.65 | 1.3 / 1.4 (preload 0.037 m) | 1.7 / 1.85 (preload 0.047 m) | 1.9 / 2.1 |
| travel min/max (m) | 0.15 / 0.38 | 0.12 / 0.45 | 0.15 / 0.30 | 0.17 / 0.34 |
| damping compression / rebound, bump stop bounce (`bumpStopRestitution`) | 0.3 / 0.3, 0.4 | 0.3 / 0.4, 0.3 | 0.35 / 0.45, none (any bounce tips it on rough ground, findings #60) | not tuned (engine defaults 0.5 / 0.8, none) |
| tire curve (`rounding`) | 1 (rounded) | 1 | 1 | 0 (straight lines; with 1, move the peak angles about a third later, findings #58) |
| tire peak slip, lateral peak angle | 0.12, 16° (rear 12°) | 0.18, 14.5° (rear 11.5°) | 0.09, 8.5° (rear 7.5°) | 0.1, 7° |
| tire slide slip, lateral slide angle | 0.4, 38° | 0.6, 30° (gravel: broad, late) | 0.35, 18° | 0.4, 18° |
| tire μ (lat peak / lat slide); on the sports car, what is left at high sliding speed | 1.05 / 1.05, rear 1.05 / 1.155; AWD rear ×0.985; rear ×0.99 at 50% (`rearGrip`) | 1.00 / 1.00, rear 1.05 / 1.155 | 1.25 / 1.25, rear 1.25 / 1.375 | 1.02 / 0.90 |
| longitudinal peak / slide; on the sports car, what is left at high sliding speed | 0.92 / 0.849, rear 1.2 / 1.1 (findings #79) | 1.05 / 0.97 | 1.30 / 1.20 | 1.08 / 0.92 |
| `slideSpeedGrip`, `slideSpeedReference` (grip that rises as the patch slides slower, findings #70) | 0.3, 5 m/s | 0 (failed `--perturb` with it) | 0 (changed the car at speed, failed `--perturb`) | 0 (not tuned) |
| torque (N·m) at rpm | 400-490 at 5000 (the sports car: 486 at 5000, 370 hp at 6900) | 380-420 at 4000 | 650-770 at 6000 | 380-420 at 3000 (turbo) |
| max rpm | 7000-7500 | 7500 | 8500 | 6500-7000 |
| gear ratios | 3.6, 2.2, 1.55, 1.2, 0.98, 0.82 | 3.3, 2.3, 1.75, 1.4, 1.15, 0.98 | 3.2, 2.3, 1.75, 1.4, 1.15, 0.95, 0.78 | 3.46, 2.05, 1.37, 1.03, 0.85, 0.78 |
| final drive | 3.6 | 4.93 (4.4 at 0.33 m) | 3.4 | 3.9 |
| shift up / down (rpm) | 6200 / 3200 | 6500 / 3600 | 7150 / 4200 | 0.9 × `maxRpm` - 270 / 2800 |
| shift time, clutch take up (s), rev match | 0.3, 0.25, on | 0.3, 0.25, on | 0.3, 0.25, on | not tuned (0.08-0.12 s and off before these settings) |
| top speed is set by | drag | gearing (6th at the limiter ≈ 210 km/h) | drag | drag |
| engine inertia | 0.2 | 0.12 | 0.15 | 0.15-0.2 |
| anti-roll F/R (N/m) | 28000 / 6000 (most at the front, to keep load on the inside rear wheel: findings #72) | 18000 / 13500 | 30000 / 26000 | 20000 / 14000 |
| brakes F/R (N·m) | 2400 / 783 | 2580 / 1680 | 2400 / 1500 | 1800 / 1200 |
| handbrake (N·m) | 2175 | 4480 (hydraulic) | 2000-2200 | 2500 |
| steering lock, speedReference, `counterSteerLock` | 40°, 14.5, 0.5 | 38°, 15, 0.5 | 32°, 15, 0.5 | 35°, 11, 0 |
| downforce, drag | 0.25, 0.4 | 0.15, 0.45 | 0.6, 0.38 | 0.15, 0.34-0.36 |
| own TC / ABS, `absBrakeBias` | off / on, 0.2 | off / off, 0.2 (for the levels that turn ABS on) | off / on, 0.2 | on / on, 0 |
| LSDs F/R/center, AWD front share (car fields that the drivetrain layer applies, see drivetrains.md) | 1.0 (open) / 1.0 on the speed ratio (a ratio that locks looped the car under power, findings #69), with a clutch lock of 0.2 on acceleration (`rearLock`, findings #71, #78) / 1.3, 0.4 | 1.3 / 1.1 / 1.4, 0.5 | 1.1 / 1.4 / 1.25, 0.3 | 1.25 / 1.4 / 1.3, 0.4-0.5 |

## Character notes

- **Sports**: balanced, progressive, with suspension you can see: soft springs (1.5/1.65 Hz) on long travel, about 2° of nose dive braking, 1-1.5° of squat and 2° of roll at 100%. Traction control is off, by choice after driving it by hand (findings #59, #60): with a keyboard throttle the rear steps out on corner exits, and the tires and steering are set up so that slide can be caught (rounded curves, a rear that grips 10% harder fully sliding, `counterSteerLock` 0.5). The rear tires grip as hard as the fronts but reach their peak sooner (12° against 16°), so the car turns in at full lock without the tail stepping out on a lift (findings #37, #45, #55, #58). Its side grip peaks late, with 40° of lock to reach it in a hairpin, and its tires grip harder the slower they slide (`slideSpeedGrip` 0.3), which is worth a quarter of a second a hairpin and stops the wheelspin pulling away in first gear. Its rear differential is open: a locking one looped the car under power with no traction control. So it does not slide on the throttle, and a hairpin is a handbrake corner, where a short pull turns the car in a tenth sooner at no cost in time (findings #66, #69, #70). Launch control keeps a flat out launch from spinning the rears (with it off, they spin to about 80 km/h).
- **Rally**: soft and tall, long travel, gravel tires (late, broad peak, low slide drop), hydraulic handbrake, short gearing. The softest springs (1.3/1.4 Hz): about 2-2.5° of squat, 3° of dive and nearly 3° of roll at 100%; `suspension.preload` carries their sag, since a longer droop or a lower bump stop threw the 100% car off its roof (findings #46). On tarmac it brakes long (no ABS, gravel tires) and rolls the most. Its taller body needs more `selfRighting` at the arcade levels. The rear tires peak earlier (11.5° against 14.5°), 5% higher, and grip 10% harder again fully sliding, and the rear differential barely locks (1.1): a strongly locking one spun the inside rear on power and swung the tail out (findings #39). It still pushes a little at full lock, and sits on a cliff: any looser rear spins it in the keyboard moves (findings #46).
- **Super**: stiff, low, sticky, mid engine (rear heavy), real downforce. Gear the top gear so drag, not the limiter, sets the top speed, and keep `shiftUpRpm` well under the limiter. Size the front brake near the front tires' peak torque (about 1.15x) or ABS braking can lock the fronts. Even mid engined, the weight goes forward under hard braking: 1500 N·m on the rear (about 38%) instead of 2200 (48%). The rear tires grip as hard as the fronts but peak sooner (7.5° against 8.5°) and grip 10% harder fully sliding, and the fronts lose nothing past their peak (findings #46, #60). Soft springs (1.7/1.85 Hz) with preload: about 1.1° of squat, 1.6° of dive and 1.5° of roll at 100% (findings #47). It is the grippiest car by far, so at the arcade levels it ploughs rather than slides when a corner is taken far too fast (findings #40).
- **Hatch**: front heavy (60/40 as FWD), softer than a sports car, torque low in the rev range (turbo), modest tires. FWD understeers: balance it with a stiff rear bar. Its power is close to what the top speed floor needs, so keep drag at the low end and torque at the high end, and mass and `maxRpm` mid range or better: the heavy, low revving corner of the ranges reaches only 234 km/h against a 232 floor and brakes within 0.3 m of the limit. These hatch values come from the first blind test of this skill, not from a committed preset.
