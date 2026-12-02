// Vehicle: preset showcase. 60 presets, twelve cars at five realism levels from 100% realistic to
// arcade: the sports car and the rally car as FWD, RWD and AWD, the supercar as RWD and AWD, the
// GT-86R as RWD, the Civik Type RS as FWD, the Imprezza WRS STi as AWD and the kart as RWD. Each with the car's own
// turbo or any other type. Pick one in the Preset folder or with the hotkeys and it replaces the
// car where it stands. The presets are layered in box3d.js/wheeled-vehicles: car, then drivetrain, then
// realism level, then turbo. Each car plays its own engine sound.

import {
	wheeledVehicleCars,
	wheeledVehiclePresets,
} from 'box3d.js/wheeled-vehicles';
import { runWheeledVehicleDemo } from './vehicle-demo';
import { showcaseStart, showcaseTurbo } from './vehicle-showcase';

const { preset, terrain, turbo, compound } = showcaseStart();
const carName = wheeledVehiclePresets[preset].matrix?.car ?? 'sports';
const car = wheeledVehicleCars[carName];

await runWheeledVehicleDemo({
	preset,
	terrain,
	color: car.color,
	blurb: car.blurb,
	showcase: true,
	turbo: showcaseTurbo(turbo, carName),
	compound,
});
