// Measures vehicle presets in Node and checks them against target ranges for their archetype,
// drivetrain and realism level. Runs the built dist/ engine, like test/smoke.mjs, with the presets
// from src/wheeled-vehicles.js so a tuning edit needs no rebuild.
//
//   node examples/scripts/vehicle-metrics.mjs --preset rally-50-awd
//   node examples/scripts/vehicle-metrics.mjs --car super            all 10 supercar presets
//   node examples/scripts/vehicle-metrics.mjs --all                  all 60 matrix presets (sports, rally, super, gt86r, civik, imprezza and kart)
//   node examples/scripts/vehicle-metrics.mjs --file my-car.mjs      a preset module (see below)
//   add --json for machine readable output, --quick to skip the top speed run, --perturb
//   to rerun each car with the mass 3% and the tire grip 2% off each way, and --turbo <type>
//   to fit a turbo from turboTypes in src/wheeled-vehicles.js (the rated torque stays the same),
//   and --compound <name> to fit a tire compound from tireCompounds (the targets that follow
//   the grip move with it), and --surface <name> to run every test on a ground surface from
//   groundSurfaces instead of asphalt (gravel, grass, snow, ice...), with the car's tires changed
//   for it by createGroundHandling as in the examples. The targets that follow the grip move
//   with the surface's (its friction over 0.6); the rest stay asphalt's, so a car on ice is
//   expected to fail some of them: read those as how the car changes.
//
// A --file module exports `preset` ({ title, halfExtents, apply(def) }, the same shape as the
// entries in src/wheeled-vehicles.js) and `target`
// ({ archetype: 'sports' | 'rally' | 'super' | 'gt86r' | 'civik' | 'imprezza' | 'kart' | 'hatch', realism: 100 | 75 | 50 | 25 | 0,
// drive: 'fwd' | 'rwd' | 'awd' }).
//
// Every test runs on flat ground with the default shape friction (0.6, the tire reference), or
// on the --surface given. Exits with 1 when any check fails.

import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('../../', import.meta.url);
const { default: Box3D } = await import(new URL('dist/box3d.mjs', root).href);
const presetsModule = await import(
	new URL('src/wheeled-vehicles.js', root).href
);
const {
	wheeledVehiclePresets,
	realismLevels,
	turboTypes,
	applyTurbo,
	tireCompounds,
	applyTireCompound,
	createSteeringLimiter,
	createSteeringSmoother,
	createGroundHandling,
	groundSurfaces,
	groundSurfaceMaterial,
	groundSurfaceGrip,
} =
	presetsModule;

// ---------------------------------------------------------------------------
// Targets
// ---------------------------------------------------------------------------

// Ranges at 100% realism, from published figures for real cars of each class.
// zeroTo100 (s) per drivetrain, topSpeed (km/h), braking 100-0 (m), lateralG (g at 60 mph).
export const archetypes = {
	sports: {
		title: 'front engine sports coupe (Cayman GTS, M2 class)',
		zeroTo100: { fwd: [5.0, 6.8], rwd: [4.2, 5.4], awd: [3.8, 5.0] },
		topSpeed: [245, 290],
		// 41, not 40: the sports car's tires have 1.0 of forward grip at 100%, the bottom of its
		// class, and the arcade level's 25 m limit is that figure with no room for ABS
		braking: [32, 41],
		lateralG: [0.95, 1.15],
		stepRoll: [1.4, 4],
	},
	rally: {
		title: 'Rally2 hatch on gravel tires, measured on tarmac',
		zeroTo100: { fwd: [5.0, 7.0], rwd: [4.3, 6.0], awd: [3.8, 5.2] },
		topSpeed: [180, 215],
		braking: [36, 46],
		lateralG: [0.85, 1.05],
		stepRoll: [1.8, 6],
	},
	super: {
		title: 'mid engine supercar (720S, Huracan class)',
		// No mid engine car is front wheel drive. Its FWD range comes from the front axle carrying
		// about 40% of the weight: roughly half the RWD car's traction. With launch control the
		// tires work at their peak, so the floor is 4.7 s (the 100% preset runs 6.2 s).
		zeroTo100: { fwd: [4.7, 8.0], rwd: [2.9, 4.0], awd: [2.7, 3.5] },
		topSpeed: [300, 350],
		braking: [28, 35],
		lateralG: [1.1, 1.4],
		stepRoll: [0.7, 3],
	},
	// One car, not a class, and not the real one: the stock GT-86R of Forza Horizon 6, whose figures
	// were read from the game's telemetry, each with a few percent either side. Flat out from rest
	// with its wheels spinning it reaches 100 km/h in 6.38 s (Toyoda gives 6.3 s for the real
	// car). It stops from 100 to 20 km/h in 28.7 m, and from 100 km/h in about 29.5 m by its
	// brakes alone (the real car takes 37.5 m). Its top speed is not known: it was still gaining
	// at 213 km/h, and the drag that matches its acceleration from 100 to 160 km/h gives
	// 245 km/h (Toyoda: 226). It has no clean lateral figure at 60 mph either: 1.25 to 1.33 g in
	// circles at 33 to 50 km/h and 1.6 to 1.8 g for half a second at a time on the road at 60 to
	// 110 km/h, and the car set to its circles and its braking reads 1.67 g here (the real car
	// made 0.98 g on a skidpad). Its body rolls 0.8 degrees for each g, so 1.4 in the step steer.
	// It comes as RWD only.
	gt86r: {
		title: 'Toyoda GT-86R, six speed manual',
		zeroTo100: { rwd: [6.0, 6.8] },
		topSpeed: [230, 250],
		braking: [27.5, 30.5],
		lateralG: [1.5, 1.8],
		stepRoll: [0.9, 2.2],
	},
	// One car, not a class, and not the real one: the stock Civik Type RS EK-9 of Forza Horizon 6, whose
	// figures were read from the game's telemetry, as the GT-86R's were. Flat out from rest with its
	// front wheels spinning it reaches 100 km/h in 7.50 s (Handa quotes 6.6 s for the real car). It
	// stops from 100 to 20 km/h in 32.3 m and from 100 km/h in about 31.2 m by its brakes alone. Its
	// top speed is not known: it was still gaining at 210 km/h, and the drag that matches its pull
	// in fourth and fifth gives 242 km/h (Handa: 225). Its lateral figure at 60 mph is not clean
	// either: 1.13 to 1.15 g in circles at full steering at 29 to 49 km/h with half throttle, 1.2 to
	// 1.3 g on the road above 40 km/h. Its body rolls 0.73 degrees for each g.
	civik: {
		title: 'Handa Civik Type RS (EK-9), five speed manual',
		zeroTo100: { fwd: [7.0, 7.9] },
		topSpeed: [228, 250],
		braking: [30.5, 34.5],
		lateralG: [1.15, 1.4],
		stepRoll: [0.6, 1.8],
	},
	// One car, not a class: a stock 2004 Imprezza WRS STi as a driving simulator drives it, whose
	// figures were read from its telemetry, as the GT-86R's and the EK-9's were. Flat out from rest
	// with no launch control it reaches 100 km/h in 5.09 to 5.16 s from the throttle going down
	// (Subaro quotes about 5 s). It brakes at 1.25 g at 40 km/h, 1.39 at 60 to 80, 1.42 at 100 to
	// 120 and 1.51 at 140 to 160, so it stops from 100 km/h in about 28 to 31 m. It reached
	// 227 km/h still gaining, and the drag that matches its pull from 100 to 200 km/h gives about
	// 243 km/h (Subaro: 255). It has no clean lateral figure at 60 mph: 1.19 to 1.23 g in circles
	// at full steering at 40 to 50 km/h with its front tires past their peak, and 1.7 to 1.9 g for
	// half a second at a time on the road. It comes as AWD only.
	imprezza: {
		title: 'Subaro Imprezza WRS STi (2004), six speed manual',
		zeroTo100: { awd: [4.85, 5.4] },
		topSpeed: [230, 255],
		braking: [27.5, 31.5],
		lateralG: [1.25, 1.6],
		stepRoll: [1.0, 2.6],
	},
	// A single speed racing kart with its driver (the Rotax Max and IAME X30 classes: 125 cc,
	// about 30 PS, 165 kg). No test figures were found for one, so the ranges are around what
	// this one reads: 5.9 s to 100 km/h as every drivetrain and at every level, because its
	// engine and not its grip sets the launch, and 131 km/h on its limiter. The braking and
	// cornering ranges are the tires'. It comes as RWD only. A kart's frame is a hand's width off
	// the road, so it has its own ride height range.
	kart: {
		title: 'single speed racing kart',
		zeroTo100: { fwd: [5.4, 6.6], rwd: [5.4, 6.6], awd: [5.4, 6.6] },
		topSpeed: [124, 138],
		braking: [26, 32],
		lateralG: [1.6, 2.1],
		stepRoll: [0.1, 2],
		rideHeight: [0.12, 0.3],
		handbrakeRate: [60, 600],
		lateralKmh: 60,
	},
	hatch: {
		title: 'hot hatch (Golf GTI, Civic Type R class)',
		zeroTo100: { fwd: [5.6, 7.2], rwd: [5.4, 7.0], awd: [4.8, 6.2] },
		topSpeed: [235, 275],
		braking: [33, 40],
		lateralG: [0.9, 1.08],
		stepRoll: [1.4, 5],
	},
};

// How each realism level moves the targets. Grip scales braking and lateral g; the stability
// rules say what a level must or must not do in the step steer and side tests.
// How each realism level moves the targets. Grip scales braking and lateral g. Roll scales the
// archetype's step steer roll range: a realistic car must roll, an arcade car hardly at all.
// The rest says what a level must or must not do in the step steer and self righting tests.
// turnShare is how much of the level's lateral g floor full lock must reach at 120 km/h, so the
// steering's speed falloff does not leave grip unused (null: the car's own steering, no target).
export const realismTargets = {
	100: { grip: 1.0, roll: [1, 1], maySpin: true, mustRight: false, mustNotRight: true, turnShare: null },
	75: { grip: 1.15, roll: [0.6, 0.85], maySpin: true, mustRight: false, mustNotRight: false, turnShare: 0.75 },
	50: { grip: 1.3, roll: [0, 0.65], maySpin: false, mustRight: true, mustNotRight: false, turnShare: 0.8 },
	25: { grip: 1.45, roll: [0, 0.45], maySpin: false, mustRight: true, mustNotRight: false, turnShare: 0.85 },
	0: { grip: 1.6, roll: [0, 0.3], maySpin: false, mustRight: true, mustNotRight: false, turnShare: 0.9 },
};

// Keyboard moves a forgiving car (50% realism and below) must survive: the peak sideslip in each
// stays under this many degrees. The steer input goes through createSteeringSmoother and
// createSteeringLimiter, the driver aids the presets ship with, as it does for a keyboard player
// in the examples.
export const forgivingSlip = 25;

export function targetRanges({ archetype, realism, drive, compound = 'stock', surface = 'asphalt' }) {
	const a = archetypes[archetype];
	// A tire compound (--compound) multiplies the tire's grip as a realism level does, so the
	// figures that follow the grip move with it: braking, lateral g, the launch
	const level = realismTargets[realism];
	// Own names only: `toString` is on every object, and would give ranges that are not numbers
	if (!Object.hasOwn(tireCompounds, compound)) {
		throw new Error(`no tire compound ${compound}, pick one of ${Object.keys(tireCompounds).join(', ')}`);
	}
	if (!Object.hasOwn(groundSurfaces, surface)) {
		throw new Error(`no ground surface ${surface}, pick one of ${Object.keys(groundSurfaces).join(', ')}`);
	}
	// A ground surface (--surface) scales every tire coefficient by its friction over 0.6
	const surfaceGrip = groundSurfaceGrip(surface);
	const r = { ...level, grip: level.grip * tireCompounds[compound].grip * surfaceGrip };
	const arcade = 1 - realism / 100;
	const [z0, z1] = a.zeroTo100[drive];
	return {
		// The archetype figures are launch control runs, as the test is: b3WheeledVehicleAssists
		// launchControl is on by default. More grip can only help the launch: a traction limited
		// launch gets quicker with the level's tire grip, so the floor falls with it. grip^-0.6 gives
		// the floors the old 1 - 0.2 * arcade did at the old grips (1.1 to 1.45).
		// The upper bound is for a car that shifts in a blink; `shiftAllowance` (see check) adds
		// what a slower gearbox spends without drive
		// On a slippery surface the launch is held back by the grip, so the ceiling rises with it too
		zeroTo100: [z0 * r.grip ** -0.6, z1 / Math.min(surfaceGrip, 1)],
		// Downforce loads the tires and adds rolling resistance
		topSpeed: [a.topSpeed[0] * (1 - 0.05 * arcade), a.topSpeed[1]],
		braking: [a.braking[0] / r.grip / 1.05, a.braking[1] / r.grip],
		lateralG: [a.lateralG[0] * r.grip, a.lateralG[1] * r.grip * 1.08],
		stepRoll: [a.stepRoll[0] * r.roll[0], a.stepRoll[1] * r.roll[1]],
		stepTurnG: r.turnShare === null ? null : [a.lateralG[0] * r.grip * r.turnShare, Number.POSITIVE_INFINITY],
		handbrakeYaw: [45, 360],
		handbrakeRate: a.handbrakeRate ?? [60, 400],
		shiftShare: [0.87, 0.93],
		rideHeight: a.rideHeight ?? [0.3, 1.2],
		...r,
	};
}

// ---------------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------------

const b3 = await Box3D();
const dt = 1 / 60;
const kmh = 3.6;
const toDeg = 180 / Math.PI;
const GROUND = 2000;
/** The ground surface every test runs on (--surface): null is the default shape material */
let groundSurface = null;
/** A shape def for the ground: the surface's material, or the default */
function groundShapeDef() {
	const def = b3.b3DefaultShapeDef();
	if (groundSurface) def.baseMaterial = groundSurfaceMaterial(b3, groundSurface);
	return def;
}

const pos = [0, 0, 0];
const rot = [0, 0, 0, 1];
const vel = [0, 0, 0];
const ang = [0, 0, 0];
const buf = b3.createWheeledVehicleStateBuffer();
const state = b3.createWheeledVehicleStateRecord();

function readState(vehicle) {
	b3.getWheeledVehicleStateData(buf, vehicle);
	b3.getWheeledVehicleStateAt(state, buf);
	return state;
}

function axisAngle(axis, angle) {
	const s = Math.sin(angle / 2);
	return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
}

function createWorld() {
	const worldDef = b3.b3DefaultWorldDef();
	worldDef.gravity = [0, -9.81, 0];
	const world = b3.b3CreateWorld(worldDef);
	const groundDef = b3.b3DefaultBodyDef();
	groundDef.position = [0, -1, 0];
	const ground = b3.b3CreateBody(world, groundDef);
	b3.b3CreateBoxShape(ground, groundShapeDef(), GROUND, 1, GROUND);
	return world;
}

function createCar(world, preset, position, rotation = [0, 0, 0, 1]) {
	const bodyDef = b3.b3DefaultBodyDef();
	bodyDef.type = b3.b3BodyType.b3_dynamicBody;
	bodyDef.position = position;
	bodyDef.rotation = rotation;
	const chassis = b3.b3CreateBody(world, bodyDef);
	const def = preset.apply(b3.b3DefaultWheeledVehicleDef());
	presetsModule.createWheeledVehicleChassis(b3, chassis, preset, { def });
	def.chassisId = chassis;
	const vehicle = b3.b3CreateWheeledVehicle(world, def);
	// Every test starts on tires at their best temperature, as a road test is run on warm
	// tires: the targets are for the car's figures, not for its first corner on cold tires
	presetsModule.warmWheeledVehicleTires(b3, vehicle);
	// On a --surface the tires change for it, as in the examples
	const ground = groundSurface ? createGroundHandling(b3, vehicle, { wheels: def.wheels.slice(0, def.wheelCount) }) : null;
	return { world, vehicle, chassis, def, ground };
}

// Chassis pose helpers. The car's forward is +z and up is +y in chassis space.
function pose(chassis) {
	b3.b3Body_GetTransform(pos, rot, chassis);
	const [x, y, z, w] = rot;
	const forward = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
	const upY = 1 - 2 * (x * x + z * z);
	const rightY = 2 * (x * y + w * z);
	return {
		position: [...pos],
		yaw: Math.atan2(forward[0], forward[2]),
		forward,
		upright: upY,
		roll: Math.asin(Math.max(-1, Math.min(1, rightY))) * toDeg,
	};
}

function sideslip(chassis) {
	const p = pose(chassis);
	b3.b3Body_GetLinearVelocity(vel, chassis);
	const speed = Math.hypot(vel[0], vel[2]);
	if (speed < 2) return 0;
	const heading = Math.atan2(vel[0], vel[2]);
	let d = heading - p.yaw;
	while (d > Math.PI) d -= 2 * Math.PI;
	while (d < -Math.PI) d += 2 * Math.PI;
	return Math.abs(d) * toDeg;
}

const input = (forward = 0, brake = 0, steer = 0, handbrake = 0) => ({
	forward,
	brake,
	steer,
	handbrake,
});

function step(car, count = 1) {
	for (let i = 0; i < count; i++) {
		car.ground?.update();
		b3.b3World_Step(car.world, dt, 4);
		// Wrap the car back along z so long runs stay on the ground box
		b3.b3Body_GetTransform(pos, rot, car.chassis);
		if (pos[2] > GROUND - 200) {
			b3.b3Body_SetTransform(car.chassis, [pos[0], pos[1], pos[2] - 2 * (GROUND - 300)], [...rot]);
		}
	}
}

function spawn(preset, rotation, height = 1.4) {
	const world = createWorld();
	return createCar(world, preset, [0, height, -(GROUND - 300)], rotation);
}

// Settles, then hands the car to the test
function settled(preset) {
	const car = spawn(preset);
	step(car, 120);
	return car;
}

// Throttle toward a target speed, with the brake when well over it
// The largest slip ratio among the driven wheels
function drivenSlip(car) {
	const { differentials, differentialCount } = car.def.drivetrain;
	let slip = 0;
	for (const d of differentials.slice(0, differentialCount)) {
		for (const i of [d.leftWheel, d.rightWheel]) {
			if (i >= 0) slip = Math.max(slip, Math.abs(b3.b3WheeledVehicle_GetWheelState(car.vehicle, i).slipRatio));
		}
	}
	return slip;
}

function holdSpeed(car, target, steer = 0) {
	const speed = readState(car.vehicle).speed;
	const error = target - speed;
	let forward = Math.max(0, Math.min(1, error * 0.5 + 0.25));
	// Without traction control the driver is the traction control: ease off when the driven
	// wheels spin, or holding a speed through a corner spins the car and measures nothing
	if (!car.def.assists.tractionControl && drivenSlip(car) > 0.2) forward *= 0.3;
	const brake = error < -2 ? Math.min(1, -error * 0.2) : 0;
	return input(error < -0.5 ? 0 : forward, brake, steer);
}

function driveTo(car, target, timeout = 30) {
	let t = 0;
	// Flat out, except that without traction control the driver eases off when the driven wheels
	// spin, as in holdSpeed: a foot held flat on spinning tires measures the driver, not the car
	const easeOff = !car.def.assists.tractionControl;
	while (readState(car.vehicle).speed < target && t < timeout) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, input(easeOff && drivenSlip(car) > 0.2 ? 0.5 : 1));
		step(car);
		t += dt;
	}
	return t;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

function testSettle(preset) {
	const car = settled(preset);
	const s = readState(car.vehicle);
	b3.b3Body_GetLinearVelocity(vel, car.chassis);
	const out = {
		wheelsInContact: s.wheelsInContact,
		rideHeight: pose(car.chassis).position[1],
		settled: Math.abs(vel[1]) < 0.02,
		tractionControl: car.def.assists.tractionControl,
		abs: car.def.assists.abs,
	};
	car.ground?.destroy();
	b3.b3DestroyWorld(car.world);
	return out;
}

// 0-100 km/h, then 100-0 braking, and how far the car wandered off the line on the way
function testLaunchAndBrake(preset) {
	const car = settled(preset);
	const start = pose(car.chassis).position;
	const zeroTo100 = driveTo(car, 100 / kmh, 20);
	const reached = readState(car.vehicle).speed >= 100 / kmh;
	// Upshifts made on the way there: a supercar is still in second at 100 km/h
	const upshiftsTo100 = Math.max(readState(car.vehicle).gear - 1, 0);
	const drift = Math.abs(pose(car.chassis).position[0] - start[0]);
	let braking = Number.NaN;
	let brakeUpright = 1;
	if (reached) {
		// Foot off the throttle for a quarter second before the brake, as a driver does. Lifting
		// at high rpm sends an engine braking pulse into the driven wheels, and landing it on top of
		// full brake pushes them past their peak slip, where ABS cannot recover them.
		for (let i = 0; i < 15; i++) {
			b3.b3WheeledVehicle_SetInput(car.vehicle, input(0));
			step(car);
		}
		const v0 = readState(car.vehicle).speed;
		const from = pose(car.chassis).position;
		let t = 0;
		while (readState(car.vehicle).speed > 0.3 && t < 15) {
			b3.b3WheeledVehicle_SetInput(car.vehicle, input(0, 1));
			step(car);
			brakeUpright = Math.min(brakeUpright, pose(car.chassis).upright);
			t += dt;
		}
		const to = pose(car.chassis).position;
		// Scaled to a stop from exactly 100 km/h
		braking = Math.hypot(to[0] - from[0], to[2] - from[2]) * (100 / kmh / v0) ** 2;
	}
	car.ground?.destroy();
	b3.b3DestroyWorld(car.world);
	return {
		zeroTo100: reached ? zeroTo100 : Number.NaN,
		upshiftsTo100,
		launchDrift: drift,
		braking,
		brakeUpright,
	};
}

function testTopSpeed(preset) {
	const car = settled(preset);
	let top = 0;
	let t = 0;
	let lastCheck = 0;
	let lastTop = 0;
	while (t < 90) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, input(1));
		step(car);
		t += dt;
		top = Math.max(top, readState(car.vehicle).speed * kmh);
		if (t - lastCheck > 4) {
			if (top - lastTop < 0.5) break;
			lastTop = top;
			lastCheck = t;
		}
	}
	const upright = pose(car.chassis).upright;
	const s = readState(car.vehicle);
	const out = {
		topSpeed: top,
		topSpeedUpright: upright,
		// Tells a drag limited car (top gear, below the limiter) from one stuck in a lower gear
		// or held by the limiter
		topGear: s.gear,
		topRpm: s.engineRpm,
		topGearCount: car.def.transmission.gearCount,
		topMaxRpm: car.def.engine.maxRpm,
	};
	car.ground?.destroy();
	b3.b3DestroyWorld(car.world);
	return out;
}

// Flat out through the gears: the engine rpm just before each automatic upshift. Racing games
// shift at about 90% of the limiter. The median ignores a first gear shift that wheelspin held
// back, since the gearbox waits for the driven wheels to grip.
function testShifts(preset) {
	const car = settled(preset);
	const rpms = [];
	let gear = readState(car.vehicle).gear;
	let prevRpm = readState(car.vehicle).engineRpm;
	const top = car.def.transmission.gearCount;
	for (let t = 0; t < 40 && gear < top; t += dt) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, input(1));
		step(car);
		const s = readState(car.vehicle);
		if (s.gear > gear) rpms.push(prevRpm);
		gear = s.gear;
		prevRpm = s.engineRpm;
	}
	car.ground?.destroy();
	b3.b3DestroyWorld(car.world);
	const sorted = [...rpms].sort((a, b) => a - b);
	const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : Number.NaN;
	return { shiftRpm: median, shiftShare: median / car.def.engine.maxRpm, shiftCount: rpms.length };
}

// The lateral test, the way Forza Horizon rates a car: the speed is fixed and the turn tightens
// until the tires are past their peak, where a skidpad fixes the circle and raises the speed.
// Twice: at 60 mph, where the tires and the suspension are nearly all there is, and at 120 mph,
// where downforce shows. The steering ramps from straight to half lock over 6 s while a speed
// controller holds the speed. Lateral acceleration is the speed times the rate the car's path
// turns at, averaged over 0.5 s, and only counts while the car is not sliding sideways: the
// figure is the highest it reads.
export const lateralSpeeds = { low: 60 * 1.609344, high: 120 * 1.609344 };

// NaN when the car does not reach the speed within `timeout` seconds
function testLateralAt(preset, kmhTarget, timeout = 20) {
	const car = settled(preset);
	// Speed sensitive steering would cap the angle below what the tires need at the limit, so
	// this measures the tires with the full steering lock available
	const steering = b3.b3WheeledVehicle_GetSteering(car.vehicle);
	steering.speedReference = 0;
	b3.b3WheeledVehicle_SetSteering(car.vehicle, steering);
	const target = kmhTarget / kmh;
	let t = 0;
	// Up to the speed aiming a little past it: the controller eases off as it nears its target,
	// and a car with little power to spare would take the rest of the minute over the last km/h
	while (readState(car.vehicle).speed < target && t < timeout) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, holdSpeed(car, target + 1.5));
		step(car);
		t += dt;
	}
	if (readState(car.vehicle).speed < target) {
		car.ground?.destroy();
		b3.b3DestroyWorld(car.world);
		return Number.NaN;
	}
	for (let i = 0; i < 60; i++) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, holdSpeed(car, target));
		step(car);
	}
	const window = [];
	let peak = 0;
	const frames = 6 / dt;
	b3.b3Body_GetLinearVelocity(vel, car.chassis);
	let course = Math.atan2(vel[0], vel[2]);
	for (let i = 0; i < frames; i++) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, holdSpeed(car, target, (0.5 * i) / frames));
		step(car);
		b3.b3Body_GetLinearVelocity(vel, car.chassis);
		// How fast the path turns, not how fast the car does: as the tail starts to step out the
		// car yaws faster than its path curves, and speed times yaw rate reads grip that is not there
		const next = Math.atan2(vel[0], vel[2]);
		let turned = next - course;
		if (turned > Math.PI) turned -= 2 * Math.PI;
		if (turned < -Math.PI) turned += 2 * Math.PI;
		course = next;
		const g = (Math.hypot(vel[0], vel[2]) * Math.abs(turned)) / dt / 9.81;
		window.push(sideslip(car.chassis) < 12 ? g : 0);
		if (window.length > 30) window.shift();
		if (window.length === 30) {
			peak = Math.max(peak, window.reduce((a, b) => a + b, 0) / 30);
		}
	}
	car.ground?.destroy();
	b3.b3DestroyWorld(car.world);
	return peak;
}

// `lateralG` is the 60 mph figure, the one the targets are for. `lateralGHigh` is the 120 mph
// one: NaN for a car that does not get there in a minute, and when `quick` skips it.
function testLateral(preset, quick = false, lowKmh = lateralSpeeds.low) {
	return {
		lateralG: testLateralAt(preset, lowKmh),
		lateralGHigh: quick ? Number.NaN : testLateralAt(preset, lateralSpeeds.high, 60),
	};
}

// 120 km/h, then the keyboard player's move: full steer with the throttle held for 3 s
function testStepSteer(preset) {
	const car = settled(preset);
	const target = 120 / kmh;
	let t = 0;
	while (readState(car.vehicle).speed < target && t < 25) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, holdSpeed(car, target));
		step(car);
		t += dt;
	}
	const reached = readState(car.vehicle).speed >= target * 0.97;
	for (let i = 0; i < 60; i++) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, holdSpeed(car, target));
		step(car);
	}
	let roll = 0;
	let slip = 0;
	let minUp = 1;
	const yaw0 = pose(car.chassis).yaw;
	let yaw = 0;
	let prevYaw = yaw0;
	// Lateral acceleration (speed times yaw rate) averaged over 0.5-2.5 s: how hard full lock turns
	let turn = 0;
	for (let i = 0; i < 180; i++) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, input(1, 0, 1));
		step(car);
		if (i >= 30 && i < 150) {
			b3.b3Body_GetLinearVelocity(vel, car.chassis);
			b3.b3Body_GetAngularVelocity(ang, car.chassis);
			turn += (Math.hypot(vel[0], vel[2]) * Math.abs(ang[1])) / 9.81 / 120;
		}
		const p = pose(car.chassis);
		roll = Math.max(roll, Math.abs(p.roll));
		minUp = Math.min(minUp, p.upright);
		slip = Math.max(slip, sideslip(car.chassis));
		let d = p.yaw - prevYaw;
		while (d > Math.PI) d -= 2 * Math.PI;
		while (d < -Math.PI) d += 2 * Math.PI;
		yaw += d;
		prevYaw = p.yaw;
	}
	car.ground?.destroy();
	b3.b3DestroyWorld(car.world);
	return {
		stepReached: reached,
		stepRoll: roll,
		stepSideslip: slip,
		stepYaw: Math.abs(yaw) * toDeg,
		stepTurnG: turn,
		spun: slip > 35,
		flipped: minUp < 0.5,
	};
}

// What a keyboard player does: full lock, full brake and full throttle, nothing in between. Each
// move starts at a steady speed and returns the peak sideslip. A forgiving car slides a little
// and keeps going; a car that punishes the player spins.
const keyboardMoves = {
	// Full brake and full lock at once from 110 km/h, the usual way into a corner
	brakeTurn: [110, () => input(0, 1, 1), 2.5],
	// Turned in on the throttle, then braking mid corner
	trailBrake: [90, (t) => (t < 1 ? input(1, 0, 1) : input(0, 1, 1)), 3],
	// Full lock on the throttle, then lifting mid corner
	liftOff: [80, (t) => input(t < 1.5 ? 1 : 0, 0, 1), 3],
	// Lock to lock every 0.8 s on the throttle, then straight
	slalom: [90, (t) => input(1, 0, t < 4 ? (Math.floor(t / 0.8) % 2 ? -1 : 1) : 0), 6],
	// Too much lock, the opposite lock to catch it, then letting go
	flick: [100, (t) => input(1, 0, t < 1.2 ? 1 : t < 2.4 ? -1 : 0), 5],
};

const limitSteer = createSteeringLimiter(b3);
const smoothSteer = createSteeringSmoother();

function testKeyboard(preset) {
	const out = {};
	for (const [name, [kmhStart, script, seconds]] of Object.entries(keyboardMoves)) {
		const car = settled(preset);
		const target = kmhStart / kmh;
		let t = 0;
		while (readState(car.vehicle).speed < target && t < 25) {
			b3.b3WheeledVehicle_SetInput(car.vehicle, holdSpeed(car, target));
			step(car);
			t += dt;
		}
		for (let i = 0; i < 30; i++) {
			b3.b3WheeledVehicle_SetInput(car.vehicle, holdSpeed(car, target));
			step(car);
		}
		let slip = 0;
		smoothSteer.reset();
		const steering = b3.b3WheeledVehicle_GetSteering(car.vehicle);
		const wheels = car.def.wheels.slice(0, car.def.wheelCount);
		for (let i = 0; i < seconds / dt; i++) {
			const keys = script(i * dt);
			keys.steer = limitSteer(car.chassis, steering, wheels, smoothSteer(keys.steer, dt), keys.brake);
			b3.b3WheeledVehicle_SetInput(car.vehicle, keys);
			step(car);
			// Stopped: held brake selects reverse, and a car reversing reads as 180 degrees of
			// sideslip, so the move ends when the car does
			if (readState(car.vehicle).speed < 1) break;
			slip = Math.max(slip, sideslip(car.chassis));
		}
		out[`${name}Slip`] = slip;
		car.ground?.destroy();
		b3.b3DestroyWorld(car.world);
	}
	return out;
}

// 60 km/h, full steer and a 0.8 s handbrake pull: the heading change after 1.5 s and the peak
// yaw rate, which is how readily the car rotates
function testHandbrake(preset) {
	const car = settled(preset);
	const target = 60 / kmh;
	let t = 0;
	while (readState(car.vehicle).speed < target && t < 20) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, holdSpeed(car, target));
		step(car);
		t += dt;
	}
	const yaw0 = pose(car.chassis).yaw;
	let prev = yaw0;
	let yaw = 0;
	let minUp = 1;
	let peakRate = 0;
	for (let i = 0; i < 90; i++) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, input(0, 0, 1, i < 48 ? 1 : 0));
		step(car);
		peakRate = Math.max(peakRate, Math.abs(b3.b3Body_GetAngularVelocity(ang, car.chassis)[1]));
		const p = pose(car.chassis);
		let d = p.yaw - prev;
		while (d > Math.PI) d -= 2 * Math.PI;
		while (d < -Math.PI) d += 2 * Math.PI;
		yaw += d;
		prev = p.yaw;
		minUp = Math.min(minUp, p.upright);
	}
	car.ground?.destroy();
	b3.b3DestroyWorld(car.world);
	return {
		handbrakeYaw: Math.abs(yaw) * toDeg,
		handbrakeRate: peakRate * toDeg,
		handbrakeUpright: minUp,
	};
}

// Dropped on its side, then on its roof, with no input: is it back on its wheels after 6 s?
// On its side the car lies on its tires and the edge of its roof, and at 100% realism it stays
// there. The roof is the real test of the self righting assist.
function testSelfRight(preset) {
	const result = {};
	const body = presetsModule.wheeledVehicleBodyShape(preset.apply(b3.b3DefaultWheeledVehicleDef()), preset.halfExtents, { cabin: preset.cabin });
	for (const [key, angle, height] of [
		['side', Math.PI / 2, body.halfWidth + 0.05],
		// Tilted 6 degrees: a dead level roof leaves the righting direction undecided
		['roof', Math.PI - 0.1, body.roof + 0.15],
	]) {
		const car = spawn(preset, axisAngle([0, 0, 1], angle), height);
		step(car, 360);
		result[`${key}Upright`] = pose(car.chassis).upright;
		car.ground?.destroy();
		b3.b3DestroyWorld(car.world);
	}
	result.sideRighted = result.sideUpright > 0.8;
	result.roofRighted = result.roofUpright > 0.8;
	return result;
}

// 15 s flat out over rolling bumps (up to 0.35 m) with the steering weaving, six times from
// different starts and steering phases: the state must stay finite, and a car at 50% realism or
// below may go over in at most one of the six. One run was a lottery: about one car in 200 went
// over on it whatever the change, and which one moved with every change (findings #65, #84).
const roughRuns = [
	[0, 0, 0],
	[-26, 0, 0.77],
	[26, 0, 1.54],
	[-13, 9, 2.31],
	[13, 9, 3.08],
	[0, 18, 3.85],
];

function testRough(preset) {
	let finite = true;
	let minUp = 1;
	let maxSpeed = 0;
	let over = 0;
	for (const [x, z, phase] of roughRuns) {
		const run = roughRun(preset, x, z, phase);
		finite &&= run.finite;
		minUp = Math.min(minUp, run.minUp);
		maxSpeed = Math.max(maxSpeed, run.maxSpeed);
		if (run.minUp <= 0.5) over += 1;
	}
	return { roughFinite: finite, roughUpright: minUp, roughOver: over, roughSpeed: maxSpeed };
}

// One rough ground run from (x, z) off the default start, the weave shifted by `phase` (rad)
function roughRun(preset, startX, startZ, phase) {
	const worldDef = b3.b3DefaultWorldDef();
	worldDef.gravity = [0, -9.81, 0];
	const world = b3.b3CreateWorld(worldDef);
	const count = 161;
	const cell = 2;
	const half = ((count - 1) * cell) / 2;
	const heights = [];
	for (let iz = 0; iz < count; iz++) {
		for (let ix = 0; ix < count; ix++) {
			const x = ix * cell;
			const z = iz * cell;
			heights.push(0.2 * Math.sin(x * 0.35) * Math.cos(z * 0.3) + 0.15 * Math.sin(z * 0.9 + x * 0.2));
		}
	}
	const field = b3.b3CreateHeightField(heights, count, count, [cell, 1, cell]);
	const groundDef = b3.b3DefaultBodyDef();
	groundDef.position = [-half, 0, -half];
	b3.b3CreateHeightFieldShape(b3.b3CreateBody(world, groundDef), groundShapeDef(), field);
	const car = createCar(world, preset, [startX, 1.6, -half + 30 + startZ]);
	step(car, 60);
	let minUp = 1;
	let finite = true;
	let maxSpeed = 0;
	for (let i = 0; i < 900; i++) {
		b3.b3WheeledVehicle_SetInput(car.vehicle, input(1, 0, 0.6 * Math.sin(i * 0.02 + phase)));
		step(car);
		const p = pose(car.chassis);
		const s = readState(car.vehicle);
		finite &&= [...p.position, p.upright, s.speed, s.engineRpm].every(Number.isFinite);
		minUp = Math.min(minUp, p.upright);
		maxSpeed = Math.max(maxSpeed, s.speed * kmh);
		if (Math.abs(p.position[0]) > half - 20 || Math.abs(p.position[2]) > half - 20) break;
	}
	car.ground?.destroy();
	b3.b3DestroyWorld(world);
	b3.b3DestroyHeightField(field);
	return { finite, minUp, maxSpeed };
}

export function measure(preset, { quick = false, lateralKmh = lateralSpeeds.low } = {}) {
	const def = preset.apply(b3.b3DefaultWheeledVehicleDef());
	const settle = testSettle(preset);
	const launch = testLaunchAndBrake(preset);
	// Time without drive in an upshift, past the tenth of a second the 0-100 targets already hold
	const shiftCost = Math.max(def.transmission.shiftTime + 0.5 * def.transmission.clutchReleaseTime - 0.1, 0);
	return {
		tractionControl: def.assists.tractionControl,
		// For the upshifts the car made on the way to 100 km/h, and no more
		shiftAllowance: launch.upshiftsTo100 * shiftCost,
		...settle,
		...launch,
		...(quick ? { topSpeed: Number.NaN, topSpeedUpright: 1 } : testTopSpeed(preset)),
		...testShifts(preset),
		gearCount: def.transmission.gearCount,
		...testLateral(preset, quick, lateralKmh),
		...testStepSteer(preset),
		...testKeyboard(preset),
		...testHandbrake(preset),
		...testSelfRight(preset),
		...testRough(preset),
	};
}

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

export function check(m, target, { quick = false } = {}) {
	const t = targetRanges(target);
	const checks = [];
	const range = (key, unit, digits = 2) => {
		const [lo, hi] = t[key];
		const v = m[key];
		checks.push({
			name: key,
			pass: Number.isFinite(v) && v >= lo && v <= hi,
			detail: `${Number.isFinite(v) ? v.toFixed(digits) : 'n/a'} ${unit} (want ${lo.toFixed(digits)}-${hi.toFixed(digits)})`,
		});
	};
	const rule = (name, pass, detail) => checks.push({ name, pass, detail });

	rule('settles', m.wheelsInContact === 4 && m.settled, `${m.wheelsInContact} wheels down`);
	range('rideHeight', 'm');
	{
		const [lo, hi] = t.zeroTo100;
		const top = hi + m.shiftAllowance;
		checks.push({
			name: 'zeroTo100',
			pass: Number.isFinite(m.zeroTo100) && m.zeroTo100 >= lo && m.zeroTo100 <= top,
			detail: `${m.zeroTo100.toFixed(2)} s (want ${lo.toFixed(2)}-${top.toFixed(2)}, ${m.shiftAllowance.toFixed(2)} s of it for the shifts)`,
		});
	}
	rule('drivesStraight', m.launchDrift < 2, `${m.launchDrift.toFixed(2)} m off line`);
	range('braking', 'm', 1);
	rule('brakesUpright', m.brakeUpright > 0.95, `upright ${m.brakeUpright.toFixed(2)}`);
	if (!quick) {
		range('topSpeed', 'km/h', 0);
		const t = checks[checks.length - 1];
		t.detail += ` in gear ${m.topGear}/${m.topGearCount} at ${m.topRpm.toFixed(0)} rpm (limiter ${m.topMaxRpm})`;
	}
	// A car with one gear has no upshift to judge
	if (m.gearCount > 1) {
		range('shiftShare', 'of the limiter');
		checks[checks.length - 1].detail += ` (median upshift at ${m.shiftRpm.toFixed(0)} rpm over ${m.shiftCount} shifts)`;
	}
	range('lateralG', 'g');
	rule('stepReached', m.stepReached, 'reaches 120 km/h');
	range('stepRoll', 'deg', 1);
	rule('noFlip', !m.flipped, m.flipped ? 'flipped in the step steer' : 'stays on its wheels');
	if (!t.maySpin) {
		rule('noSpin', !m.spun, `peak sideslip ${m.stepSideslip.toFixed(0)} deg (want < 35)`);
		for (const move of Object.keys(keyboardMoves)) {
			// A car driven without traction control slides its driven wheels at full throttle by
			// design, so the three moves that hold full throttle and full lock for over a second
			// are not held to the limit. Braking and turning still is, and so is the trail brake,
			// which is on the throttle for its first second only.
			if (m.tractionControl === false && ['liftOff', 'slalom', 'flick'].includes(move)) continue;
			const slip = m[`${move}Slip`];
			rule(`forgiving ${move}`, slip < forgivingSlip, `peak sideslip ${slip.toFixed(0)} deg (want < ${forgivingSlip})`);
		}
	}
	if (t.stepTurnG) {
		rule('turnsAtSpeed', m.stepTurnG >= t.stepTurnG[0], `${m.stepTurnG.toFixed(2)} g at full lock and 120 km/h (want >= ${t.stepTurnG[0].toFixed(2)})`);
	}
	range('handbrakeYaw', 'deg', 0);
	range('handbrakeRate', 'deg/s', 0);
	rule('handbrakeUpright', m.handbrakeUpright > 0.5, `upright ${m.handbrakeUpright.toFixed(2)}`);
	rule('roughFinite', m.roughFinite, 'state stays finite on rough ground');
	if (!t.maySpin) {
		rule('roughUpright', m.roughOver <= 1, `went over in ${m.roughOver} of ${roughRuns.length} runs on rough ground (upright ${m.roughUpright.toFixed(2)} at worst)`);
	}
	if (t.mustRight) {
		rule('rightsFromSide', m.sideRighted, `upright ${m.sideUpright.toFixed(2)} after 6 s on its side`);
		rule('rightsFromRoof', m.roofRighted, `upright ${m.roofUpright.toFixed(2)} after 6 s on its roof`);
	}
	if (t.mustNotRight) {
		rule('staysOnRoof', !m.roofRighted, `upright ${m.roofUpright.toFixed(2)} after 6 s on its roof`);
	}
	return checks;
}

// Within one car and drivetrain, less realism must never cost grip or stability
export function checkOrdering(rows) {
	const out = [];
	const sorted = [...rows].sort((a, b) => b.target.realism - a.target.realism);
	for (let i = 1; i < sorted.length; i++) {
		const a = sorted[i - 1];
		const b = sorted[i];
		const pair = `${a.name} -> ${b.name}`;
		const m0 = a.metrics;
		const m1 = b.metrics;
		out.push({
			name: `lateralG ordering ${pair}`,
			pass: m1.lateralG >= m0.lateralG * 0.98,
			detail: `${m0.lateralG.toFixed(2)} -> ${m1.lateralG.toFixed(2)} g`,
		});
		out.push({
			name: `braking ordering ${pair}`,
			pass: m1.braking <= m0.braking * 1.02,
			detail: `${m0.braking.toFixed(1)} -> ${m1.braking.toFixed(1)} m`,
		});
		out.push({
			name: `handbrake ordering ${pair}`,
			pass: m1.handbrakeRate >= m0.handbrakeRate * 0.95,
			detail: `${m0.handbrakeRate.toFixed(0)} -> ${m1.handbrakeRate.toFixed(0)} deg/s`,
		});
		out.push({
			name: `roll ordering ${pair}`,
			pass: m1.stepRoll <= m0.stepRoll * 1.05 + 0.1,
			detail: `${m0.stepRoll.toFixed(1)} -> ${m1.stepRoll.toFixed(1)} deg`,
		});
	}
	return out;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function parseArgs(argv) {
	const args = { presets: [], json: false, quick: false, perturb: false };
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (a === '--preset') args.presets.push(argv[++i]);
		else if (a === '--car') args.car = argv[++i];
		else if (a === '--all') args.all = true;
		else if (a === '--file') args.file = argv[++i];
		else if (a === '--json') args.json = true;
		else if (a === '--quick') args.quick = true;
		else if (a === '--perturb') args.perturb = true;
		else if (a === '--compound') {
			args.compound = argv[++i];
			if (!args.compound || args.compound.startsWith('--')) throw new Error('--compound needs a name');
		} else if (a === '--surface') {
			args.surface = argv[++i];
			if (!args.surface || args.surface.startsWith('--')) throw new Error('--surface needs a name');
			if (!Object.hasOwn(groundSurfaces, args.surface)) {
				throw new Error(`no ground surface ${args.surface}, pick one of ${Object.keys(groundSurfaces).join(', ')}`);
			}
		} else if (a === '--turbo') {
			args.turbo = argv[++i];
			if (!args.turbo || args.turbo.startsWith('--')) throw new Error('--turbo needs a type');
		}
		else throw new Error(`unknown argument ${a}`);
	}
	return args;
}

const isMain =
	process.argv[1] &&
	import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
	const args = parseArgs(process.argv.slice(2));
	const jobs = [];
	for (const [name, preset] of Object.entries(wheeledVehiclePresets)) {
		if (!preset.matrix) continue;
		const { car, realism, drive } = preset.matrix;
		if (args.all || args.car === car || args.presets.includes(name)) {
			jobs.push({ name, preset, target: { archetype: car, realism, drive } });
		}
	}
	for (const name of args.presets) {
		if (!wheeledVehiclePresets[name]?.matrix) throw new Error(`no matrix preset ${name}`);
	}
	if (args.file) {
		const mod = await import(pathToFileURL(path.resolve(args.file)).href);
		const target = mod.target;
		// Own names only: `__proto__` or `toString` would reach past the tables
		const archetype = target && Object.hasOwn(archetypes, target.archetype) ? archetypes[target.archetype] : null;
		if (!mod.preset || !archetype || !Object.hasOwn(realismLevels, target.realism) || !Object.hasOwn(archetype.zeroTo100, target.drive)) {
			const drives = archetype ? ` (${target.archetype} has targets for ${Object.keys(archetype.zeroTo100).join(', ')})` : '';
			throw new Error(`--file needs \`preset\` and \`target\` exports, see the header of this script${drives}`);
		}
		jobs.push({ name: path.basename(args.file), preset: mod.preset, target });
	}
	if (jobs.length === 0) {
		console.error('usage: vehicle-metrics.mjs --preset <name> | --car <sports|rally|super|gt86r|civik|imprezza|kart> | --all | --file <module> [--json] [--quick] [--perturb] [--turbo <type>] [--compound <name>] [--surface <name>]');
		process.exit(2);
	}

	// --turbo: the same cars with forced induction on top, as the fourth preset layer
	if (args.turbo) {
		if (!turboTypes[args.turbo]) {
			throw new Error(`no turbo type ${args.turbo}, pick one of ${Object.keys(turboTypes).join(', ')}`);
		}
		for (const job of jobs) {
			const apply = job.preset.apply;
			job.name = `${job.name} ${args.turbo}`;
			job.preset = { ...job.preset, apply: (d) => applyTurbo(apply(d), args.turbo) };
		}
	}

	// --compound: the same cars on another tire compound, as the fifth preset layer. The targets
	// that follow the grip move with it.
	if (args.compound) {
		if (!tireCompounds[args.compound]) {
			throw new Error(`no tire compound ${args.compound}, pick one of ${Object.keys(tireCompounds).join(', ')}`);
		}
		for (const job of jobs) {
			const apply = job.preset.apply;
			job.name = `${job.name} ${args.compound}`;
			job.target = { ...job.target, compound: args.compound };
			job.preset = { ...job.preset, apply: (d) => applyTireCompound(apply(d), args.compound) };
		}
	}

	// --surface: every test on that ground, the targets that follow the grip moved with it
	if (args.surface) {
		groundSurface = args.surface;
		for (const job of jobs) {
			job.name = `${job.name} on ${args.surface}`;
			job.target = { ...job.target, surface: args.surface };
		}
	}

	// --perturb: every job again with the mass 3% off and the tire grip 2% off each way, so a
	// preset that only just passes shows up. ABS lockups and spins are threshold effects.
	if (args.perturb) {
		const frictionKeys = ['longitudinalPeakFriction', 'longitudinalSlideFriction', 'lateralPeakFriction', 'lateralSlideFriction'];
		const variants = [
			['mass-3%', (d) => { d.chassis.mass *= 0.97; }],
			['mass+3%', (d) => { d.chassis.mass *= 1.03; }],
			['grip-2%', (d) => { for (let i = 0; i < d.wheelCount; i++) for (const k of frictionKeys) d.wheels[i].tire[k] *= 0.98; }],
			['grip+2%', (d) => { for (let i = 0; i < d.wheelCount; i++) for (const k of frictionKeys) d.wheels[i].tire[k] *= 1.02; }],
		];
		for (const job of [...jobs]) {
			for (const [label, edit] of variants) {
				jobs.push({
					...job,
					name: `${job.name} ${label}`,
					perturbed: true,
					preset: { ...job.preset, matrix: undefined, apply: (d) => { job.preset.apply(d); edit(d); return d; } },
				});
			}
		}
	}

	const rows = [];
	for (const job of jobs) {
		// A car without the power to hold 60 mph at its cornering limit is measured at its
		// archetype's own speed instead (`lateralKmh`: the kart at 60 km/h)
		const lateralKmh = archetypes[job.target.archetype].lateralKmh;
		const metrics = measure(job.preset, lateralKmh ? { ...args, lateralKmh } : args);
		const checks = check(metrics, job.target, args);
		rows.push({ ...job, metrics, checks });
		if (!args.json) {
			const failed = checks.filter((c) => !c.pass);
			const m = metrics;
			console.log(
				`${failed.length ? 'FAIL' : 'pass'} ${job.name.padEnd(24)} 0-100 ${m.zeroTo100.toFixed(2)} s | top ${args.quick ? 'skipped' : `${m.topSpeed.toFixed(0)} (gear ${m.topGear}, ${m.topRpm.toFixed(0)} rpm)`} | brake ${m.braking.toFixed(1)} m | lat ${m.lateralG.toFixed(2)} g${args.quick ? '' : ` (${Number.isFinite(m.lateralGHigh) ? m.lateralGHigh.toFixed(2) : 'n/a'} at 120 mph)`} | step roll ${m.stepRoll.toFixed(1)} slip ${m.stepSideslip.toFixed(0)} turn ${m.stepTurnG.toFixed(2)} g${m.flipped ? ' FLIP' : ''} | keys ${Object.keys(keyboardMoves).map((k) => m[`${k}Slip`].toFixed(0)).join('/')} deg | hb ${m.handbrakeYaw.toFixed(0)} deg ${m.handbrakeRate.toFixed(0)} deg/s | side ${m.sideRighted ? 'rights' : 'stays'} roof ${m.roofRighted ? 'rights' : 'stays'} | rough ${m.roughOver}/${roughRuns.length} over | ride ${m.rideHeight.toFixed(2)}`,
			);
			for (const c of failed) console.log(`       x ${c.name}: ${c.detail}`);
		}
	}

	// Realism ordering inside each car and drivetrain group
	const groups = new Map();
	for (const row of rows) {
		if (!row.preset.matrix) continue;
		const key = `${row.target.archetype}-${row.target.drive}`;
		if (!groups.has(key)) groups.set(key, []);
		groups.get(key).push(row);
	}
	const ordering = [];
	for (const group of groups.values()) {
		if (group.length > 1) ordering.push(...checkOrdering(group));
	}
	const orderingFailed = ordering.filter((c) => !c.pass);
	if (!args.json && ordering.length) {
		console.log(`realism ordering: ${ordering.length - orderingFailed.length}/${ordering.length} pass`);
		for (const c of orderingFailed) console.log(`       x ${c.name}: ${c.detail}`);
	}

	const total = rows.reduce((n, r) => n + r.checks.length, 0) + ordering.length;
	const failed = rows.reduce((n, r) => n + r.checks.filter((c) => !c.pass).length, 0) + orderingFailed.length;
	if (args.json) {
		console.log(
			JSON.stringify(
				{
					passed: total - failed,
					total,
					presets: rows.map((r) => ({
						name: r.name,
						target: r.target,
						metrics: r.metrics,
						checks: r.checks,
					})),
					ordering,
				},
				null,
				2,
			),
		);
	} else {
		console.log(`${total - failed}/${total} checks pass, ${rows.filter((r) => r.checks.every((c) => c.pass)).length}/${rows.length} presets clean`);
	}
	process.exit(failed ? 1 : 0);
}
