// Crashes and landings: drives a preset into a wall, along a wall and into another car, and off
// a ledge and a ramp, and reports what the hit or the landing did to it. Runs against dist/.
//
//   node examples/scripts/vehicle-crash.mjs                         sports-50-rwd, every test
//   node examples/scripts/vehicle-crash.mjs --preset rally-100-awd
//   node examples/scripts/vehicle-crash.mjs --car super             the 15 supercars, a line each
//   node examples/scripts/vehicle-crash.mjs --all                   all 49 presets (about 10 minutes)
//   node examples/scripts/vehicle-crash.mjs --only wall             wall, glance, car, land or hill
//   node examples/scripts/vehicle-crash.mjs --chassis box           the plain chassis box the
//                                                                   examples used before, to compare
//   node examples/scripts/vehicle-crash.mjs --no-leveling           without the air leveling
//   node examples/scripts/vehicle-crash.mjs --crush off             without the crush zones (or
//                                                                   --crush g=20,depth=0.3,reboundSpeed=1)
//   add --json for machine readable output
//
// The cars are built as the examples build them: createWheeledVehicleChassis for the body and
// createAirLeveling in the air, both from box3d.js/wheeled-vehicles. Every preset must pass.
//
// What a real car does, for reference. Into a rigid wall head on it crushes about half a metre
// from 50 km/h, over a tenth of a second at 20 to 30 g, gives back 10-20% of its speed, less the
// faster it hits, pitches a few degrees nose down and stays on the ground. Along a wall at 10-25 degrees it is turned parallel to the wall, keeps most of its speed,
// leaves at well under the angle it came in at and neither spins nor climbs. Two cars share their
// momentum and part slowly; a hit off the center of mass turns the car that was hit. A landing
// uses up the suspension, may touch the bump stops, and comes back up once.

import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('../../', import.meta.url);
const { default: Box3D } = await import(new URL('dist/box3d.mjs', root).href);
const vehicles = await import(new URL('src/wheeled-vehicles.js', root).href);
const { wheeledVehiclePresets } = vehicles;

let b3 = await Box3D();
const dt = 1 / 60;
const toDeg = 180 / Math.PI;
const g = 9.81;

const pos = [0, 0, 0];
const rot = [0, 0, 0, 1];
const vel = [0, 0, 0];
const ang = [0, 0, 0];
let stateBuffer = b3.createWheeledVehicleStateBuffer();
let stateRecord = b3.createWheeledVehicleStateRecord();
let contacts = b3.createContactsBuffer();
let contact = b3.createContact();

/** Runs the tests on another build of the module (the smoke test's), not this script's own */
export function useModule(api) {
	if (api === b3) return;
	b3 = api;
	stateBuffer = b3.createWheeledVehicleStateBuffer();
	stateRecord = b3.createWheeledVehicleStateRecord();
	contacts = b3.createContactsBuffer();
	contact = b3.createContact();
}

const yawQuat = (yaw) => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];

/** How the chassis body gets its shapes: 'box' is one box with the default material */
let chassisKind = 'body';
/** Options for createWheeledVehicleChassis: --material friction=0.3,restitution=0 and --shape breakover=16,approach=20 */
const chassisOptions = {};
let leveling = true;

function addChassisShapes(chassis, preset) {
	if (chassisKind === 'box') {
		b3.b3CreateBoxShape(chassis, b3.b3DefaultShapeDef(), ...preset.halfExtents);
		return;
	}
	vehicles.createWheeledVehicleChassis(b3, chassis, preset, chassisOptions);
}

function createWorld() {
	const worldDef = b3.b3DefaultWorldDef();
	worldDef.gravity = [0, -g, 0];
	const world = b3.b3CreateWorld(worldDef);
	const groundDef = b3.b3DefaultBodyDef();
	groundDef.position = [0, -1, 0];
	const ground = b3.b3CreateBody(world, groundDef);
	b3.b3CreateBoxShape(ground, b3.b3DefaultShapeDef(), 3000, 1, 3000);
	return { world, ground };
}

function staticBox(world, center, half) {
	const bodyDef = b3.b3DefaultBodyDef();
	bodyDef.position = center;
	const body = b3.b3CreateBody(world, bodyDef);
	b3.b3CreateBoxShape(body, b3.b3DefaultShapeDef(), ...half);
	return body;
}

/** Chassis height of a preset standing on flat ground (m) */
const rideHeights = new Map();
function rideHeight(name) {
	const key = `${chassisKind}:${name}`;
	if (rideHeights.has(key)) return rideHeights.get(key);
	const { world } = createWorld();
	const car = createCar(world, name, [0, 1, 0], 0, 0, 1);
	b3.b3WheeledVehicle_SetInput(car.vehicle, { forward: 0, brake: 0, steer: 0, handbrake: 1 });
	for (let i = 0; i < 180; i++) b3.b3World_Step(world, dt, 4);
	const height = b3.b3Body_GetPosition([0, 0, 0], car.chassis)[1];
	b3.b3DestroyWorld(world);
	rideHeights.set(key, height);
	return height;
}

/**
 * A car at [x, z] on ground at height `floor`, facing `yaw` (0 is +z, positive toward +x) and
 * already moving at `speed` (m/s) the way it faces.
 */
function createCar(world, name, position, yaw = 0, speed = 0, raw = 0, level = leveling) {
	const preset = wheeledVehiclePresets[name];
	const bodyDef = b3.b3DefaultBodyDef();
	bodyDef.type = b3.b3BodyType.b3_dynamicBody;
	const y = raw ? position[1] : position[1] + rideHeight(name);
	bodyDef.position = [position[0], y, position[2]];
	bodyDef.rotation = yawQuat(yaw);
	bodyDef.linearVelocity = [Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed];
	const chassis = b3.b3CreateBody(world, bodyDef);
	addChassisShapes(chassis, preset);
	const def = preset.apply(b3.b3DefaultWheeledVehicleDef());
	def.chassisId = chassis;
	const vehicle = b3.b3CreateWheeledVehicle(world, def);
	// The examples level the car in the air; the plain box run is the car as it was before
	const levelInAir = chassisKind !== 'box' && level ? vehicles.createAirLeveling(b3, vehicle) : null;
	return { name, preset, chassis, vehicle, def, ride: y, mass: def.chassis.mass, level: levelInAir };
}

function readState(car) {
	b3.getWheeledVehicleStateData(stateBuffer, car.vehicle);
	return b3.getWheeledVehicleStateAt(stateRecord, stateBuffer);
}

/** Position, heading, attitude and velocity of a chassis */
function read(car) {
	b3.b3Body_GetTransform(pos, rot, car.chassis);
	b3.b3Body_GetLinearVelocity(vel, car.chassis);
	b3.b3Body_GetAngularVelocity(ang, car.chassis);
	const [x, y, z, w] = rot;
	const forward = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
	const up = [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)];
	const left = [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)];
	return {
		position: [pos[0], pos[1], pos[2]],
		velocity: [vel[0], vel[1], vel[2]],
		angular: [ang[0], ang[1], ang[2]],
		forward,
		up,
		yaw: Math.atan2(forward[0], forward[2]),
		// Nose up is positive
		pitch: Math.asin(Math.max(-1, Math.min(1, forward[1]))) * toDeg,
		roll: Math.asin(Math.max(-1, Math.min(1, left[1]))) * toDeg,
		upright: up[1],
		speed: Math.hypot(vel[0], vel[2]),
		forwardSpeed: vel[0] * forward[0] + vel[1] * forward[1] + vel[2] * forward[2],
	};
}

const unwrap = (a) => {
	let d = a;
	while (d > Math.PI) d -= 2 * Math.PI;
	while (d < -Math.PI) d += 2 * Math.PI;
	return d;
};

/** Whether the chassis touches `other` (a body), and the largest normal impulse of the step */
function touching(car, other) {
	b3.getBodyContactData(contacts, car.chassis);
	const n = b3.getNumContacts(contacts);
	for (let i = 0; i < n; i++) {
		b3.getContactAt(contact, contacts, i);
		if (contact.manifoldCount === 0) continue;
		if (!other) return true;
		const a = b3.b3Shape_GetBody(contact.shapeIdA);
		const b = b3.b3Shape_GetBody(contact.shapeIdB);
		if (a.index1 === other.index1 || b.index1 === other.index1) return true;
	}
	return false;
}

/**
 * Follows a car from the moment `start()` is called: the most it rose, pitched, rolled and
 * turned, the fastest it turned, and the hardest step.
 */
function follow(car) {
	let from = null;
	let previous = null;
	const peak = { lift: 0, pitch: 0, roll: 0, yawRate: 0, upright: 1, g: 0, yaw: 0 };
	let yaw = 0;
	return {
		peak,
		/** `before` is the car a step earlier, so the step of the hit itself counts */
		start(before) {
			from = before ?? read(car);
			previous = from;
		},
		step() {
			if (!from) return null;
			const now = read(car);
			yaw += unwrap(now.yaw - previous.yaw);
			peak.yaw = Math.abs(yaw) > Math.abs(peak.yaw) ? yaw : peak.yaw;
			peak.lift = Math.max(peak.lift, now.position[1] - car.ride);
			peak.pitch = Math.abs(now.pitch) > Math.abs(peak.pitch) ? now.pitch : peak.pitch;
			peak.roll = Math.abs(now.roll) > Math.abs(peak.roll) ? now.roll : peak.roll;
			peak.yawRate = Math.max(peak.yawRate, Math.abs(now.angular[1]) * toDeg);
			peak.upright = Math.min(peak.upright, now.upright);
			const dv = Math.hypot(
				now.velocity[0] - previous.velocity[0],
				now.velocity[1] - previous.velocity[1],
				now.velocity[2] - previous.velocity[2],
			);
			peak.g = Math.max(peak.g, dv / dt / g);
			previous = now;
			return now;
		},
		yaw: () => yaw,
	};
}

const coast = { forward: 0, brake: 0, steer: 0, handbrake: 0 };
const flatOut = { forward: 1, brake: 0, steer: 0, handbrake: 0 };

/** Holds a speed until the hit: enough throttle to stay at `target` m/s */
function hold(car, target) {
	const speed = readState(car).speed;
	const forward = Math.max(0, Math.min(1, (target - speed) * 0.5 + 0.15));
	b3.b3WheeledVehicle_SetInput(car.vehicle, { forward, brake: 0, steer: 0, handbrake: 0 });
}

// ---------------------------------------------------------------------------
// Into a wall head on
// ---------------------------------------------------------------------------

/** `offset` (m) starts the car that much further from the wall */
export function wallHeadOn(name, kmh, offset = 0) {
	const speed = kmh / 3.6;
	const { world } = createWorld();
	const hz = wheeledVehiclePresets[name].halfExtents[2];
	const wall = staticBox(world, [0, 2, 0.5], [30, 2, 0.5]);
	const car = createCar(world, name, [0, 0, -hz - 0.3 - speed * 1.2 - offset], 0, speed);
	const track = follow(car);
	let hit = -1;
	let impact = 0;
	let rebound = 0;
	let stopped = -1;
	let sunk = 0;
	let sunkTime = 0;
	let last = read(car);
	for (let t = 0; t < 6; t += dt) {
		if (hit < 0) hold(car, speed);
		else b3.b3WheeledVehicle_SetInput(car.vehicle, coast);
		b3.b3World_Step(world, dt, 4);
		const now = read(car);
		if (hit < 0 && touching(car, wall)) {
			hit = t;
			impact = last.forwardSpeed;
			track.start(last);
		}
		if (hit >= 0) {
			track.step();
			rebound = Math.max(rebound, -now.velocity[2]);
			// The wall's face is the plane z = 0: how far the nose is past it (its crush zone)
			const past = now.position[2] + hz * now.forward[2];
			sunk = Math.max(sunk, past);
			if (past > 0.02) sunkTime += dt;
			if (stopped < 0 && now.velocity[2] < 0.05 * impact) stopped = t - hit + dt;
			if (t - hit > 3) break;
		}
		last = now;
	}
	const end = read(car);
	b3.b3DestroyWorld(world);
	return {
		test: `wall head on ${kmh}`,
		impact: impact * 3.6,
		/** Share of the speed the car comes back with */
		restitution: impact > 0 ? rebound / impact : 0,
		rebound: rebound * 3.6,
		/** Time from the touch to 5% of the speed (ms) */
		stopMs: stopped * 1000,
		/** How far the nose went into the wall (m), and for how long it was more than 2 cm in (s) */
		sunk,
		sunkTime,
		peakG: track.peak.g,
		pitch: track.peak.pitch,
		lift: track.peak.lift,
		yaw: track.peak.yaw * toDeg,
		roll: track.peak.roll,
		/** How far from the wall the nose ends (m) */
		rest: -end.position[2] - hz,
		upright: track.peak.upright,
	};
}

/**
 * The slow hit, from four starts a quarter of a step's travel apart. 27 g stops a car from
 * 15 km/h in 16 ms, less than a step, so how far the nose is in the wall when it has stopped goes
 * with where in a step it met the wall (under 1 cm to 7 cm), and the crush zone pushes the car
 * back out by how far in it is: from one start a car comes back at 1% of its speed and from 2 cm
 * further at 28%, every car alike. One start measures that draw. The impact speed, the rebound
 * and its share of the impact (`restitution`) here are the means of the four, with the least and
 * the most share beside them, and every other figure is the worst of the four (the largest; the
 * least upright).
 */
export function wallHeadOnSlow(name, kmh) {
	const travel = (kmh / 3.6) * dt;
	const runs = [0, 0.25, 0.5, 0.75].map((part) => wallHeadOn(name, kmh, part * travel));
	const mean = (key) => runs.reduce((sum, r) => sum + r[key], 0) / runs.length;
	const most = (key) => runs.reduce((worst, r) => (Math.abs(r[key]) > Math.abs(worst) ? r[key] : worst), 0);
	const shares = runs.map((r) => r.restitution);
	return {
		...runs[0],
		impact: mean('impact'),
		restitution: mean('restitution'),
		restitutionRange: [Math.min(...shares), Math.max(...shares)],
		rebound: mean('rebound'),
		stopMs: most('stopMs'),
		sunk: most('sunk'),
		sunkTime: most('sunkTime'),
		peakG: most('peakG'),
		pitch: most('pitch'),
		lift: most('lift'),
		yaw: most('yaw'),
		roll: most('roll'),
		rest: most('rest'),
		upright: Math.min(...runs.map((r) => r.upright)),
	};
}

// ---------------------------------------------------------------------------
// Along a wall
// ---------------------------------------------------------------------------

export function wallGlance(name, kmh, angleDeg, throttle = false) {
	const speed = kmh / 3.6;
	const angle = angleDeg / toDeg;
	const { world } = createWorld();
	const [hx, , hz] = wheeledVehiclePresets[name].halfExtents;
	// The wall's face is the plane x = 0, the car comes from x < 0 and travels toward +z
	const wall = staticBox(world, [0.5, 2, 0], [0.5, 2, 1500]);
	const reach = hz * Math.sin(angle) + (hx + 0.25) * Math.cos(angle);
	const run = speed * 1.2;
	const car = createCar(world, name, [-reach - 0.2 - run * Math.sin(angle), 0, -run * Math.cos(angle)], angle, speed);
	const track = follow(car);
	let hit = -1;
	let impact = 0;
	let contactTime = 0;
	let lastTouch = -1;
	let at1 = null;
	let last = read(car);
	let deepest = 0;
	for (let t = 0; t < 7; t += dt) {
		if (hit < 0 || throttle) hold(car, speed);
		else b3.b3WheeledVehicle_SetInput(car.vehicle, coast);
		b3.b3World_Step(world, dt, 4);
		const now = read(car);
		const touch = touching(car, wall);
		if (hit < 0 && touch) {
			hit = t;
			impact = last.speed;
			track.start(last);
		}
		if (hit >= 0) {
			track.step();
			if (touch) {
				contactTime += dt;
				lastTouch = t - hit;
			}
			deepest = Math.max(deepest, now.position[0]);
			if (!at1 && t - hit >= 1) at1 = now;
			if (t - hit > 3) break;
		}
		last = now;
	}
	const end = read(car);
	b3.b3DestroyWorld(world);
	const exit = at1 ?? end;
	return {
		test: `wall glance ${kmh} at ${angleDeg}°${throttle ? ' on throttle' : ''}`,
		angle: angleDeg,
		impact: impact * 3.6,
		/** Speed along the wall 1 s after the touch, as a share of the speed before */
		kept: exit.velocity[2] / (impact * Math.cos(angle)),
		/** Direction of travel 1 s after: positive leaves the wall (degrees) */
		exitAngle: Math.atan2(-exit.velocity[0], exit.velocity[2]) * toDeg,
		/** Where the nose points 1 s after, against the wall (degrees, positive away from it) */
		heading: -exit.yaw * toDeg,
		yawRate: track.peak.yawRate,
		/** Time the body spent against the wall in the 3 s after (s), and when it last touched */
		contact: contactTime,
		lastTouch,
		roll: track.peak.roll,
		lift: track.peak.lift,
		peakG: track.peak.g,
		spun: Math.abs(track.peak.yaw) * toDeg > 90,
		upright: track.peak.upright,
	};
}

// ---------------------------------------------------------------------------
// Into another car
// ---------------------------------------------------------------------------

/**
 * `layout` places the car that is hit and says how the other comes at it:
 * rear (stopped, hit from behind), head (both moving, nose to nose), offset (nose to nose, half
 * a car to the side), side (stopped across the road, hit in the door), quarter (stopped across
 * the road, hit behind its rear axle), swipe (both moving the same way, one steered into the other)
 */
export function carToCar(name, kmh, layout, targetName = name) {
	const speed = kmh / 3.6;
	const { world } = createWorld();
	const [hx, , hz] = wheeledVehiclePresets[name].halfExtents;
	const [tx, , tz] = wheeledVehiclePresets[targetName].halfExtents;
	const run = speed * 1.2;
	let bullet;
	let target;
	if (layout === 'rear') {
		target = createCar(world, targetName, [0, 0, 0], 0, 0);
		bullet = createCar(world, name, [0, 0, -tz - hz - 0.3 - run], 0, speed);
	} else if (layout === 'head' || layout === 'offset') {
		const side = layout === 'offset' ? hx : 0;
		target = createCar(world, targetName, [side, 0, tz + 0.15 + run], Math.PI, speed);
		bullet = createCar(world, name, [0, 0, -hz - 0.15 - run], 0, speed);
	} else if (layout === 'side' || layout === 'quarter') {
		// The target faces +x; its rear is toward -x
		const along = layout === 'quarter' ? -tz * 0.75 : 0;
		target = createCar(world, targetName, [-along, 0, 0], Math.PI / 2, 0);
		bullet = createCar(world, name, [0, 0, -tx - hz - 0.4 - run], 0, speed);
	} else {
		// Side by side, the bullet angled 6 degrees into the other
		const angle = 6 / toDeg;
		target = createCar(world, targetName, [0, 0, 0], 0, speed);
		const gap = hx + tx + 0.6 + run * Math.sin(angle);
		bullet = createCar(world, name, [-gap, 0, -run * (Math.cos(angle) - 1)], angle, speed);
	}
	const moving = layout === 'head' || layout === 'offset' || layout === 'swipe';
	const tracks = [follow(bullet), follow(target)];
	let hit = -1;
	let closing = 0;
	let last = [read(bullet), read(target)];
	let after = null;
	let contactTime = 0;
	for (let t = 0; t < 7; t += dt) {
		if (hit < 0) {
			hold(bullet, speed);
			if (moving) hold(target, speed);
			else b3.b3WheeledVehicle_SetInput(target.vehicle, coast);
		} else {
			b3.b3WheeledVehicle_SetInput(bullet.vehicle, coast);
			b3.b3WheeledVehicle_SetInput(target.vehicle, coast);
		}
		b3.b3World_Step(world, dt, 4);
		const now = [read(bullet), read(target)];
		const touch = touching(bullet, target.chassis);
		if (hit < 0 && touch) {
			hit = t;
			closing = Math.hypot(
				last[0].velocity[0] - last[1].velocity[0],
				last[0].velocity[2] - last[1].velocity[2],
			);
			tracks.forEach((track, i) => track.start(last[i]));
		}
		if (hit >= 0) {
			for (const track of tracks) track.step();
			if (touch) contactTime += dt;
			if (!after && t - hit >= 0.3) after = now;
			if (t - hit > 3) break;
		}
		last = now;
	}
	const end = [read(bullet), read(target)];
	b3.b3DestroyWorld(world);
	after ??= end;
	const parting = Math.hypot(
		after[0].velocity[0] - after[1].velocity[0],
		after[0].velocity[2] - after[1].velocity[2],
	);
	const side = (track, at, final) => ({
		speed: at.speed * 3.6,
		lift: track.peak.lift,
		pitch: track.peak.pitch,
		roll: track.peak.roll,
		yaw: track.yaw() * toDeg,
		yawRate: track.peak.yawRate,
		upright: track.peak.upright,
		peakG: track.peak.g,
		endSpeed: final.speed * 3.6,
	});
	return {
		test: `car ${layout} ${kmh}${targetName === name ? '' : ` into ${targetName}`}`,
		hit: hit >= 0,
		closing: closing * 3.6,
		/** Speed the two part at 0.3 s after, as a share of the speed they met at */
		restitution: closing > 0 ? parting / closing : 0,
		contact: contactTime,
		bullet: side(tracks[0], after[0], end[0]),
		target: side(tracks[1], after[1], end[1]),
	};
}

// ---------------------------------------------------------------------------
// Landings
// ---------------------------------------------------------------------------

/**
 * Off a ledge `drop` m high, or over a ramp `rampDeg` steep and 6 m long, at `kmh`. With `slew`
 * (degrees) the ramp is turned that far from the car's path, so one side leaves first and the car
 * lands rolling. With `spin` (degrees a second) it leaves the ground turning and lands sideways.
 * `level: false` leaves the car alone in the air (see createAirLeveling).
 */
export function landing(name, kmh, { drop = 0, rampDeg = 0, slew = 0, throttle = false, spin = 0, level = leveling } = {}) {
	const speed = kmh / 3.6;
	const { world, ground } = createWorld();
	const hz = wheeledVehiclePresets[name].halfExtents[2];
	const run = speed * 1.5;
	let floor = 0;
	let label;
	if (drop > 0) {
		// A platform that ends at z = 0
		staticBox(world, [0, drop / 2, -200], [20, drop / 2, 200]);
		floor = drop;
		label = `ledge ${drop} m at ${kmh}`;
	} else {
		const length = 6;
		const rise = length * Math.tan(rampDeg / toDeg);
		const c = Math.cos(slew / toDeg);
		const s = Math.sin(slew / toDeg);
		const points = [];
		for (const [x, y, z] of [
			[-8, 0, -length],
			[8, 0, -length],
			[-8, 0, 0],
			[8, 0, 0],
			[-8, rise, 0],
			[8, rise, 0],
		])
			points.push(x * c + z * s, y, -x * s + z * c);
		const hull = b3.b3CreateHull(points);
		const bodyDef = b3.b3DefaultBodyDef();
		b3.b3CreateHullShape(b3.b3CreateBody(world, bodyDef), b3.b3DefaultShapeDef(), hull);
		b3.b3DestroyHull(hull);
		label = `ramp ${rampDeg}° at ${kmh}${slew ? `, turned ${slew}°` : ''}`;
	}
	if (throttle) label += ' on throttle';
	if (spin) label += `, turning ${spin}°/s`;
	const startZ = drop > 0 ? -hz - run : -6 - hz - run;
	const car = createCar(world, name, [0, floor, startZ], 0, speed, 0, level);
	car.ride = rideHeight(name);
	const track = follow(car);
	const wheelCount = car.def.wheelCount;
	let airborneAt = -1;
	let touchdown = -1;
	let before = null;
	let touch = null;
	let belly = false;
	let scraped = false;
	let hops = 0;
	let inAir = false;
	let hopHeight = 0;
	let settled = -1;
	let calm = 0;
	let lowest = Number.POSITIVE_INFINITY;
	let last = read(car);
	let lastWheels = wheelCount;
	let after1 = null;
	for (let t = 0; t < 12; t += dt) {
		if (airborneAt < 0 || throttle) hold(car, speed);
		else b3.b3WheeledVehicle_SetInput(car.vehicle, coast);
		car.level?.(dt);
		b3.b3World_Step(world, dt, 4);
		const now = read(car);
		const wheels = readState(car).wheelsInContact;
		if (airborneAt < 0 && touching(car)) scraped = true;
		if (airborneAt < 0 && wheels === 0 && now.position[2] > -1) {
			airborneAt = t;
			before = last;
			// Leaves the ground turning, as a car does that takes off mid corner: it lands sideways
			if (spin) b3.b3Body_SetAngularVelocity(car.chassis, [now.angular[0], spin / toDeg, now.angular[2]]);
		}
		if (airborneAt >= 0 && touchdown < 0 && wheels > 0 && lastWheels === 0) {
			touchdown = t;
			touch = last;
			track.start(last);
		}
		if (touchdown >= 0) {
			track.step();
			if (touching(car, ground)) belly = true;
			lowest = Math.min(lowest, now.position[1] - car.ride);
			if (wheels === 0 && !inAir && t - touchdown > 0.05) {
				inAir = true;
				hops++;
			}
			if (wheels > 0) inAir = false;
			if (t - touchdown > 0.1) hopHeight = Math.max(hopHeight, now.position[1] - car.ride);
			if (!after1 && t - touchdown >= 1) after1 = now;
			// Settled: on its wheels and barely moving up or down for a quarter of a second
			const quiet = wheels === wheelCount && Math.abs(now.velocity[1]) < 0.08 && Math.abs(now.angular[0]) + Math.abs(now.angular[2]) < 0.05;
			calm = quiet ? calm + dt : 0;
			if (settled < 0 && calm > 0.25) settled = t - touchdown - 0.25;
			if (t - touchdown > 4) break;
		}
		last = now;
		lastWheels = wheels;
	}
	const end = read(car);
	b3.b3DestroyWorld(world);
	if (touchdown < 0) return { test: label, landed: false };
	after1 ??= end;
	return {
		test: label,
		landed: true,
		throttle,
		airTime: touchdown - airborneAt,
		takeoff: before.speed * 3.6,
		/** Attitude and sink rate as the first wheel touches */
		touchPitch: touch.pitch,
		touchRoll: touch.roll,
		sink: -touch.velocity[1],
		peakG: track.peak.g,
		/** The body touched the ledge or the ramp on the way to the jump */
		scraped,
		/** The body itself hit the ground */
		belly,
		/** How far below its ride height the body went (m) */
		dip: -lowest,
		/** Times every wheel left the ground again, and how far above ride height the body rose */
		hops,
		hopHeight,
		pitch: track.peak.pitch,
		roll: track.peak.roll,
		yaw: track.yaw() * toDeg,
		/** Speed 1 s after touching down, as a share of the speed it touched down with */
		kept: after1.speed / touch.speed,
		settle: settled,
		upright: track.peak.upright,
	};
}

// ---------------------------------------------------------------------------
// Ground clearance: up a hill with a flat top and down the other side, at a steady pace
// ---------------------------------------------------------------------------

/**
 * The showcase's hill: `slopeDeg` up, 12 m flat, the same slope down. The body should clear the
 * foot of the slope, the crest and the foot on the way down, or slide over them without stopping.
 */
export function hill(name, kmh, slopeDeg = 20) {
	const speed = kmh / 3.6;
	const { world } = createWorld();
	const hz = wheeledVehiclePresets[name].halfExtents[2];
	const rise = 7;
	const run = rise / Math.tan(slopeDeg / toDeg);
	const points = [];
	for (const x of [-7, 7]) points.push(x, 0, 0, x, rise, run, x, rise, run + 12, x, 0, 2 * run + 12);
	const hull = b3.b3CreateHull(points);
	const slope = b3.b3CreateBody(world, b3.b3DefaultBodyDef());
	b3.b3CreateHullShape(slope, b3.b3DefaultShapeDef(), hull);
	b3.b3DestroyHull(hull);
	const car = createCar(world, name, [0, 0, -hz - 4], 0, speed);
	const end = 2 * run + 12 + hz + 4;
	let scrape = 0;
	let slowest = speed;
	let time = 0;
	let over = false;
	for (; time < 60; time += dt) {
		hold(car, speed);
		car.level?.(dt);
		b3.b3World_Step(world, dt, 4);
		const now = read(car);
		if (touching(car)) scrape += dt;
		if (now.position[2] > 0) slowest = Math.min(slowest, now.forwardSpeed);
		if (now.position[2] > end) {
			over = true;
			break;
		}
	}
	b3.b3DestroyWorld(world);
	return {
		test: `hill ${slopeDeg}° at ${kmh}`,
		over,
		time,
		/** Time the body spent touching the hill or the ground (s) */
		scrape,
		slowest: slowest * 3.6,
	};
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const f = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '-');
const verdict = (r) => (r.failed.length ? `FAIL (${r.failed.join(', ')})` : 'pass');

/**
 * What every car has to do, whatever its preset. The limits are loose: the plain box fails most
 * of them by a wide margin (it rolls over along a wall and climbs the car it hits), and the
 * collision body passes them with room to spare. `airControl` is the preset's: a car with none
 * (100% realism) is not leveled in the air, and lands as it took off.
 */
export function judgeCrashTests(results, airControl) {
	const need = (r, ok, what) => {
		if (!ok) r.failed.push(what);
	};
	for (const r of Object.values(results).flat()) r.failed = [];
	for (const r of results.wall) {
		need(r, r.upright >= 0.9, 'tipped');
		need(r, r.lift <= 0.3, 'left the ground');
		// A crush zone gives back a speed, not a share: a large share of a small speed, and next
		// to nothing of a large one. The slow hit's is a mean over where in a step it lands (see
		// wallHeadOnSlow), and no start may come back faster than the most
		need(r, r.restitution >= (r.impact < 60 ? 0.02 : 0.005) && r.restitution <= (r.impact < 25 ? 0.35 : 0.15), 'rebound');
		if (r.restitutionRange) need(r, r.restitutionRange[1] <= 0.35, 'bounced');
		need(r, Math.abs(r.yaw) <= 5, 'turned');
	}
	for (const r of results.glance) {
		const shallow = r.angle <= 15;
		need(r, r.upright >= (shallow ? 0.95 : 0.9), 'tipped');
		need(r, r.lift <= (shallow ? 0.15 : 0.3), 'left the ground');
		if (shallow) {
			need(r, Math.abs(r.roll) <= 12, 'rolled');
			need(r, !r.spun, 'spun');
			need(r, r.kept >= 0.6, 'lost its speed');
		}
	}
	for (const r of results.car) {
		need(r, r.hit, 'missed');
		need(r, Math.min(r.bullet.upright, r.target.upright) >= 0.7, 'tipped');
		need(r, Math.max(r.bullet.lift, r.target.lift) <= 0.75, 'left the ground');
	}
	for (const r of results.land) {
		need(r, r.landed, 'never landed');
		if (!r.landed) continue;
		need(r, r.upright >= 0.85, 'tipped');
		if (r.throttle && airControl > 0 && leveling && chassisKind !== 'box') need(r, r.touchPitch >= -8, 'nose down');
	}
	for (const r of results.hill) need(r, r.over, 'stuck');
	return Object.values(results).flat().every((r) => r.failed.length === 0);
}

function printWall(r) {
	console.log(
		`${verdict(r)} ${r.test.padEnd(26)} | back at ${f(r.rebound)} km/h (${f(r.restitution * 100, 0)}%${r.restitutionRange ? `, ${f(r.restitutionRange[0] * 100, 0)} to ${f(r.restitutionRange[1] * 100, 0)}% over a step` : ''}) | stop ${f(r.stopMs, 0)} ms, ${f(r.peakG, 0)} g, ${f(r.sunk * 100, 0)} cm in for ${f(r.sunkTime, 2)} s | pitch ${f(r.pitch)}° lift ${f(r.lift * 100, 0)} cm yaw ${f(r.yaw)}° roll ${f(r.roll)}° | rests ${f(r.rest, 2)} m off | upright ${f(r.upright, 2)}`,
	);
}

function printGlance(r) {
	console.log(
		`${verdict(r)} ${r.test.padEnd(34)} | keeps ${f(r.kept * 100, 0)}% | leaves at ${f(r.exitAngle)}° nose ${f(r.heading)}° | yaw ${f(r.yawRate, 0)}°/s | on the wall ${f(r.contact, 2)} s (last ${f(r.lastTouch, 2)} s) | roll ${f(r.roll)}° lift ${f(r.lift * 100, 0)} cm | ${f(r.peakG, 0)} g${r.spun ? ' | spun' : ''} | upright ${f(r.upright, 2)}`,
	);
}

function printCar(r) {
	const side = (s) =>
		`${f(s.speed, 0)} km/h lift ${f(s.lift * 100, 0)} cm pitch ${f(s.pitch)}° roll ${f(s.roll)}° yaw ${f(s.yaw, 0)}° (${f(s.yawRate, 0)}°/s) up ${f(s.upright, 2)}`;
	console.log(
		`${verdict(r)} ${r.test.padEnd(26)} | closing ${f(r.closing, 0)} km/h, part at ${f(r.restitution * 100, 0)}% | touching ${f(r.contact, 2)} s\n${''.padEnd(33)}hitting: ${side(r.bullet)}\n${''.padEnd(33)}hit:     ${side(r.target)}`,
	);
}

function printLanding(r) {
	if (!r.landed) {
		console.log(`${verdict(r)} ${r.test.padEnd(34)} | never landed`);
		return;
	}
	console.log(
		`${verdict(r)} ${r.test.padEnd(34)} | ${r.scraped ? 'scrapes, ' : ''}air ${f(r.airTime, 2)} s, lands at ${f(r.touchPitch)}° pitch ${f(r.touchRoll)}° roll, sinking ${f(r.sink)} m/s | ${f(r.peakG, 0)} g, dips ${f(r.dip * 100, 0)} cm${r.belly ? ', body hits' : ''} | ${r.hops} hops, up ${f(r.hopHeight * 100, 0)} cm | pitch ${f(r.pitch)}° roll ${f(r.roll)}° yaw ${f(r.yaw)}° | keeps ${f(r.kept * 100, 0)}% | settles ${f(r.settle, 2)} s | upright ${f(r.upright, 2)}`,
	);
}

function printHill(r) {
	console.log(
		`${verdict(r)} ${r.test.padEnd(26)} | ${r.over ? `over in ${f(r.time)} s` : 'stuck'} | body touches for ${f(r.scrape, 2)} s | slowest ${f(r.slowest, 0)} km/h`,
	);
}

export function runCrashTests(name, only = null) {
	const results = { wall: [], glance: [], car: [], land: [], hill: [] };
	if (!only || only === 'hill') {
		results.hill.push(hill(name, 10));
		results.hill.push(hill(name, 30));
		results.hill.push(hill(name, 15, 12));
	}
	if (!only || only === 'wall') {
		// Under 25 km/h the stop is shorter than a step
		for (const kmh of [15, 50, 100, 160]) results.wall.push(kmh < 25 ? wallHeadOnSlow(name, kmh) : wallHeadOn(name, kmh));
	}
	if (!only || only === 'glance') {
		for (const [kmh, angle] of [
			[100, 5],
			[100, 15],
			[100, 30],
			[160, 10],
			[60, 45],
		])
			results.glance.push(wallGlance(name, kmh, angle));
		results.glance.push(wallGlance(name, 100, 15, true));
	}
	if (!only || only === 'car') {
		for (const [kmh, layout] of [
			[50, 'rear'],
			[100, 'rear'],
			[50, 'head'],
			[50, 'offset'],
			[60, 'side'],
			[60, 'quarter'],
			[100, 'swipe'],
		])
			results.car.push(carToCar(name, kmh, layout));
		results.car.push(carToCar(name, 60, 'side', 'offroad'));
		results.car.push(carToCar(name, 60, 'rear', 'fwd'));
	}
	if (!only || only === 'land') {
		results.land.push(landing(name, 60, { drop: 0.5 }));
		results.land.push(landing(name, 100, { drop: 1 }));
		results.land.push(landing(name, 100, { drop: 2 }));
		results.land.push(landing(name, 40, { drop: 2 }));
		results.land.push(landing(name, 80, { rampDeg: 8 }));
		results.land.push(landing(name, 120, { rampDeg: 8 }));
		results.land.push(landing(name, 100, { rampDeg: 12 }));
		results.land.push(landing(name, 100, { rampDeg: 8, slew: 20 }));
		results.land.push(landing(name, 100, { rampDeg: 8, throttle: true }));
		results.land.push(landing(name, 100, { rampDeg: 8, spin: 25 }));
	}
	return results;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
	let names = ['sports-50-rwd'];
	let only = null;
	let json = false;
	const argv = process.argv.slice(2);
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (a === '--preset') names = [argv[++i]];
		else if (a === '--all') names = Object.keys(wheeledVehiclePresets);
		else if (a === '--car') {
			const car = argv[++i];
			names = Object.keys(wheeledVehiclePresets).filter((n) => wheeledVehiclePresets[n].matrix?.car === car);
			if (names.length === 0) throw new Error(`--car takes sports, rally or super, got ${car}`);
		}
		else if (a === '--only') only = argv[++i];
		else if (a === '--chassis') chassisKind = argv[++i];
		else if (a === '--no-leveling') leveling = false;
		else if (a === '--crush') {
			const text = argv[++i];
			chassisOptions.crush = text === 'off' ? null : Object.fromEntries(text.split(',').map((pair) => pair.split('=').map((v, k) => (k ? Number(v) : v))));
		} else if (a === '--shape') {
			Object.assign(chassisOptions, Object.fromEntries(argv[++i].split(',').map((pair) => pair.split('=').map((v, k) => (k ? Number(v) : v)))));
		} else if (a === '--material') {
			chassisOptions.material = Object.fromEntries(argv[++i].split(',').map((pair) => pair.split('=').map((v, k) => (k ? Number(v) : v))));
		}
		else if (a === '--json') json = true;
		else throw new Error(`unknown argument ${a}`);
	}
	for (const name of names) if (!wheeledVehiclePresets[name]) throw new Error(`unknown preset ${name}`);
	if (only && !['wall', 'glance', 'car', 'land', 'hill'].includes(only)) throw new Error(`--only takes wall, glance, car, land or hill, got ${only}`);
	const print = { wall: printWall, glance: printGlance, car: printCar, land: printLanding, hill: printHill };
	const reports = [];
	let pass = true;
	for (const name of names) {
		const results = runCrashTests(name, only);
		const airControl = wheeledVehiclePresets[name].apply(b3.b3DefaultWheeledVehicleDef()).assists.airControl;
		const passed = judgeCrashTests(results, airControl);
		pass &&= passed;
		reports.push({ pass: passed, preset: name, chassis: chassisKind, ...results });
		if (json) continue;
		console.log(`${passed ? 'pass' : 'FAIL'} ${name}, chassis: ${chassisKind}`);
		// One car: every test. Several: only what failed.
		for (const [kind, rows] of Object.entries(results)) {
			for (const row of rows) if (names.length === 1 || row.failed.length) print[kind](row);
		}
	}
	if (json) console.log(JSON.stringify(names.length === 1 ? reports[0] : reports, null, 2));
	process.exit(pass ? 0 : 1);
}
