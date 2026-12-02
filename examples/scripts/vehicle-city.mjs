// Runs the small city's traffic (examples/src/vehicle-city.js) with nobody else on the road and
// checks that it keeps moving without the cars touching each other. Runs against dist/.
//
//   node examples/scripts/vehicle-city.mjs                 5 minutes of traffic
//   node examples/scripts/vehicle-city.mjs --time 900      15 minutes
//   node examples/scripts/vehicle-city.mjs --moving 20     more cars driving (12 by default)
//   node examples/scripts/vehicle-city.mjs --block         a car left standing in a lane, to see
//                                                          the traffic queue behind it
//   node examples/scripts/vehicle-city.mjs --push          three drivers pushed through the
//                                                          junction they were waiting at, to see
//                                                          that the junction lets cars cross after
//   node examples/scripts/vehicle-city.mjs --ram           a sports car driven into the side of
//                                                          a parked car, then nothing else
//   add --json for machine readable output
//
// It reports how far each driver went, how often two cars overlapped (their bodies seen from
// above, as wide as their tires), how far the parked cars were pushed, how often a driver had to back out of
// somewhere or was moved to another street, and what a step costs.

import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('../../', import.meta.url);
const { default: Box3D } = await import(new URL('dist/box3d.mjs', root).href);
const { wheeledVehiclePresets, createWheeledVehicleChassis, wheeledVehicleBodyShape, createGroundHandling, groundSurfaceMaterial } = await import(
	new URL('src/wheeled-vehicles.js', root).href
);
const { buildCity, createCityBodies, createCityTraffic } = await import(
	new URL('examples/src/vehicle-city.js', root).href
);

const b3 = await Box3D();
const dt = 1 / 60;

/**
 * Whether two cars touch seen from above (separating axes of two boxes as long as the cars and as
 * wide as their tires). Bodies in contact rest a little apart, so within 8 cm counts.
 */
function overlap(a, b) {
	const axes = [a, b].flatMap((car) => [
		[Math.sin(car.yaw), Math.cos(car.yaw)],
		[Math.cos(car.yaw), -Math.sin(car.yaw)],
	]);
	for (const [ax, az] of axes) {
		let reach = 0.08;
		for (const car of [a, b]) {
			const [hx, , hz] = car.halfExtents;
			reach +=
				hz * Math.abs(Math.sin(car.yaw) * ax + Math.cos(car.yaw) * az) +
				hx * Math.abs(Math.cos(car.yaw) * ax - Math.sin(car.yaw) * az);
		}
		if (Math.abs((b.x - a.x) * ax + (b.z - a.z) * az) > reach) return false;
	}
	return true;
}

export function driveCity(options = {}) {
	const { time = 300, block = false, push = false, onStep, ...traffic } = options;
	// No time at all would report on a run that never took a step, and no end would never report
	if (!(time > 0) || !Number.isFinite(time))
		throw new RangeError(`driveCity: time must be a number of seconds above 0, got ${time}`);
	const api = options.b3 ?? b3;
	delete traffic.b3;
	const city = buildCity();
	const worldDef = api.b3DefaultWorldDef();
	worldDef.gravity = [0, -9.81, 0];
	const world = api.b3CreateWorld(worldDef);
	// The ground surfaces and the tires that follow them, as in the examples
	createCityBodies(api, world, city, { surfaceMaterial: groundSurfaceMaterial });
	const cityTraffic = createCityTraffic(api, world, city, wheeledVehiclePresets, { ...traffic, createChassis: createWheeledVehicleChassis, createGroundHandling });
	const cars = cityTraffic.cars;
	const drivers = cars.filter((car) => !car.parked);
	const parked = cars.filter((car) => car.parked);

	// A car left standing in the lane the player starts in, as a player might leave one
	const others = [];
	let blockGround = null;
	if (block) {
		const bodyDef = api.b3DefaultBodyDef();
		bodyDef.type = api.b3BodyType.b3_dynamicBody;
		bodyDef.position = [city.start.position[0], 1, city.start.position[2] + 10];
		const chassis = api.b3CreateBody(world, bodyDef);
		createWheeledVehicleChassis(api, chassis, 'fwd');
		const def = wheeledVehiclePresets.fwd.apply(api.b3DefaultWheeledVehicleDef());
		def.chassisId = chassis;
		const vehicle = api.b3CreateWheeledVehicle(world, def);
		// On the handbrake alone: with the automatic gearbox the brake is also reverse
		api.b3WheeledVehicle_SetInput(vehicle, { forward: 0, brake: 0, steer: 0, handbrake: 1 });
		others.push(chassis);
		// Its tires follow the ground as every other car's do
		blockGround = createGroundHandling(api, vehicle, { wheels: def.wheels.slice(0, def.wheelCount) });
	}

	// With `push`, from 20 s on, three drivers waiting at a stop line for a junction another car
	// has are moved through it along their own path, 3 m a step, as a hit from behind would
	// send them. The junction must go on letting cars cross: `reopened` counts those that, once
	// the car that had them was through, took another.
	const pushes = [];
	let pushing = null;
	const pushDrivers = (t) => {
		const held = cityTraffic.holders();
		for (const done of pushes) {
			if (held[done.node] < 0) done.freed = true;
			else if (done.freed) done.reopened = true;
		}
		if (pushing) {
			const { car, until } = pushing;
			const here = car.path[car.cursor];
			const k = car.path.findIndex((p) => p.s > here.s + 3);
			if (here.s > until || k < 1) {
				pushing = null;
				return;
			}
			const yaw = Math.atan2(car.path[k].x - car.path[k - 1].x, car.path[k].z - car.path[k - 1].z);
			api.b3WheeledVehicle_Reset(
				car.vehicle,
				[car.path[k].x, car.home.position[1], car.path[k].z],
				[0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)],
			);
			return;
		}
		if (t < 20 || pushes.length >= 3) return;
		for (const car of drivers) {
			const crossing = car.crossings[0];
			if (!crossing || car.waiting < 1 || held[crossing.node] < 0 || held[crossing.node] === car.index) continue;
			if (crossing.sEnter - car.path[car.cursor].s > 4) continue;
			if (pushes.some((done) => done.node === crossing.node)) continue;
			pushing = { car, until: crossing.sExit + 5 };
			pushes.push({ node: crossing.node, freed: false, reopened: false });
			return;
		}
	};

	const distance = drivers.map(() => 0);
	// Where each car is after the step just taken: the traffic's own car.x, car.z and car.yaw are
	// read before it. Each car counts as a box as wide as its tires over its whole length. The body
	// is narrower than that at the nose and the tail, so this counts a touch a little early there
	// and never misses one: the count is an upper bound.
	const pose = cars.map((car) => {
		const [, hy, hz] = car.halfExtents;
		const body = wheeledVehicleBodyShape(wheeledVehiclePresets[car.name].apply(api.b3DefaultWheeledVehicleDef()), car.halfExtents);
		return { x: car.x, z: car.z, yaw: car.yaw, halfExtents: [body.halfWidth, hy, hz] };
	});
	const pos = [0, 0, 0];
	const rot = [0, 0, 0, 1];
	const touching = new Set();
	let touches = 0;
	let minUp = 1;
	let longestWait = 0;
	let stepTime = 0;
	let steps = 0;
	for (let t = 0; t < time; t += dt) {
		cityTraffic.step(dt, others);
		blockGround?.update();
		const before = performance.now();
		api.b3World_Step(world, dt, 4);
		stepTime += performance.now() - before;
		steps++;
		drivers.forEach((car, i) => {
			distance[i] += Math.abs(car.speed) * dt;
			minUp = Math.min(minUp, car.up);
			longestWait = Math.max(longestWait, car.waiting);
		});
		// A touch counts once, from when two boxes meet until they part. Looked for after every
		// step, so a brush that lasts one step counts too.
		for (const car of cars) {
			api.b3Body_GetTransform(pos, rot, car.chassis);
			const p = pose[car.index];
			p.x = pos[0];
			p.z = pos[2];
			p.yaw = Math.atan2(2 * (rot[0] * rot[2] + rot[3] * rot[1]), 1 - 2 * (rot[0] * rot[0] + rot[1] * rot[1]));
		}
		for (const driver of drivers) {
			const a = pose[driver.index];
			for (const other of cars) {
				if (driver === other || (!other.parked && other.index < driver.index)) continue;
				const b = pose[other.index];
				const key = driver.index * 1000 + other.index;
				const near = Math.hypot(a.x - b.x, a.z - b.z) < 6 && overlap(a, b);
				if (near && !touching.has(key)) touches++;
				if (near) touching.add(key);
				else touching.delete(key);
			}
		}
		if (push) pushDrivers(t);
		onStep?.({ t, cars, drivers, traffic: cityTraffic });
	}
	// How far the parked cars are from where they were left
	let pushed = 0;
	for (const car of parked) {
		const p = api.b3Body_GetPosition([0, 0, 0], car.chassis);
		pushed = Math.max(pushed, Math.hypot(p[0] - car.home.position[0], p[2] - car.home.position[2]));
	}
	const result = {
		time,
		drivers: drivers.length,
		parked: parked.length,
		distance,
		// With nobody driving, nobody went anywhere
		slowest: drivers.length ? Math.min(...distance) : 0,
		mean: drivers.length ? distance.reduce((sum, d) => sum + d, 0) / drivers.length : 0,
		touches,
		pushed,
		/** With `push`: the junctions a waiting driver was pushed through, and those that took a car since */
		pushes: pushes.length,
		reopened: pushes.filter((done) => done.reopened).length,
		minUp,
		longestWait,
		backedOut: drivers.reduce((sum, car) => sum + car.attempts, 0),
		relocations: drivers.reduce((sum, car) => sum + car.relocations, 0),
		stepMs: stepTime / steps,
	};
	cityTraffic.destroy();
	blockGround?.destroy();
	api.b3DestroyWorld(world);
	return result;
}

/**
 * Drives a car (the 50% RWD sports car unless `preset` names another) flat out across the street
 * into the side of a parked one, and reports what the hit did to both. No traffic.
 */
export function ramParkedCar(options = {}) {
	const { preset = 'sports-50-rwd', run = 9, time = 4 } = options;
	const api = options.b3 ?? b3;
	const city = buildCity();
	const worldDef = api.b3DefaultWorldDef();
	worldDef.gravity = [0, -9.81, 0];
	const world = api.b3CreateWorld(worldDef);
	// The ground surfaces and the tires that follow them, as in the examples
	createCityBodies(api, world, city, { surfaceMaterial: groundSurfaceMaterial });
	const cityTraffic = createCityTraffic(api, world, city, wheeledVehiclePresets, { moving: 0, lot: 0, createChassis: createWheeledVehicleChassis, createGroundHandling });
	const { cars } = cityTraffic;
	// The first parked car with nothing across the street from it, where the other car starts:
	// `run` metres to the car's left, facing it
	let target = null;
	let from = null;
	for (const car of cars) {
		const left = [Math.cos(car.home.yaw), -Math.sin(car.home.yaw)];
		const spot = [car.home.position[0] + left[0] * run, car.home.position[2] + left[1] * run];
		if (cars.some((c) => Math.hypot(c.home.position[0] - spot[0], c.home.position[2] - spot[1]) < 5)) continue;
		target = car;
		from = { position: [spot[0], 0.8, spot[1]], yaw: Math.atan2(-left[0], -left[1]) };
		break;
	}
	const bodyDef = api.b3DefaultBodyDef();
	bodyDef.type = api.b3BodyType.b3_dynamicBody;
	bodyDef.position = from.position;
	bodyDef.rotation = [0, Math.sin(from.yaw / 2), 0, Math.cos(from.yaw / 2)];
	const chassis = api.b3CreateBody(world, bodyDef);
	createWheeledVehicleChassis(api, chassis, preset);
	const def = wheeledVehiclePresets[preset].apply(api.b3DefaultWheeledVehicleDef());
	def.chassisId = chassis;
	const vehicle = api.b3CreateWheeledVehicle(world, def);
	// Its tires follow the ground, as the player's car's do in the examples
	const ground = createGroundHandling(api, vehicle, { wheels: def.wheels.slice(0, def.wheelCount) });

	const pos = [0, 0, 0];
	const rot = [0, 0, 0, 1];
	const vel = [0, 0, 0];
	let impactSpeed = 0;
	let hit = false;
	let minUp = 1;
	let highest = 0;
	for (let t = 0; t < time; t += dt) {
		// Flat out until the hit, then off the throttle
		api.b3WheeledVehicle_SetInput(vehicle, { forward: hit ? 0 : 1, brake: 0, steer: 0, handbrake: 0 });
		api.b3Body_GetLinearVelocity(vel, chassis);
		const speed = Math.hypot(vel[0], vel[2]);
		ground.update();
		api.b3World_Step(world, dt, 4);
		api.b3Body_GetPosition(pos, target.chassis);
		if (!hit && Math.hypot(pos[0] - target.home.position[0], pos[2] - target.home.position[2]) > 0.02) {
			hit = true;
			impactSpeed = speed;
		}
		for (const body of [chassis, target.chassis]) {
			api.b3Body_GetTransform(pos, rot, body);
			minUp = Math.min(minUp, 1 - 2 * (rot[0] * rot[0] + rot[2] * rot[2]));
			highest = Math.max(highest, pos[1]);
		}
	}
	api.b3Body_GetPosition(pos, target.chassis);
	const pushed = Math.hypot(pos[0] - target.home.position[0], pos[2] - target.home.position[2]);
	api.b3Body_GetLinearVelocity(vel, target.chassis);
	const result = {
		preset,
		target: target.name,
		hit,
		/** Speed of the car at the hit (km/h) */
		impactSpeed: impactSpeed * 3.6,
		/** How far the parked car ended from its bay (m), and how fast it still moves (m/s) */
		pushed,
		targetSpeed: Math.hypot(vel[0], vel[2]),
		minUp,
		highest,
	};
	cityTraffic.destroy();
	ground.destroy();
	api.b3DestroyWorld(world);
	return result;
}

const isMain =
	process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
	const options = {};
	let json = false;
	const argv = process.argv.slice(2);
	// A count of cars or a seed: a whole number, `least` or more
	const whole = (name, text, least) => {
		const n = Number(text);
		if (!Number.isInteger(n) || n < least) throw new Error(`${name} needs a whole number, ${least} or more, got ${text}`);
		return n;
	};
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (a === '--time') {
			options.time = Number(argv[++i]);
			// A run of no length passes without a step, and one without end never reports
			if (!(options.time > 0) || !Number.isFinite(options.time)) throw new Error(`--time needs a number of seconds above 0, got ${argv[i]}`);
		}
		// The traffic check is about the drivers, so it needs at least one
		else if (a === '--moving') options.moving = whole(a, argv[++i], 1);
		else if (a === '--street') options.street = whole(a, argv[++i], 0);
		else if (a === '--lot') options.lot = whole(a, argv[++i], 0);
		else if (a === '--seed') options.seed = whole(a, argv[++i], 0);
		else if (a === '--block') options.block = true;
		else if (a === '--push') options.push = true;
		else if (a === '--ram') options.ram = true;
		else if (a === '--preset') options.preset = argv[++i];
		else if (a === '--json') json = true;
		else throw new Error(`unknown argument ${a}`);
	}
	if (options.ram) {
		const r = ramParkedCar(options);
		const pass = r.hit && r.pushed > 0.5 && r.minUp > 0.5 && r.highest < 2 && r.targetSpeed < 0.5;
		if (json) console.log(JSON.stringify({ pass, ...r }, null, 2));
		else {
			console.log(
				`${pass ? 'pass' : 'FAIL'} ${r.preset} into a parked ${r.target} at ${r.impactSpeed.toFixed(0)} km/h | pushed it ${r.pushed.toFixed(2)} m, at rest again (${r.targetSpeed.toFixed(2)} m/s) | upright ${r.minUp.toFixed(2)} | highest ${r.highest.toFixed(2)} m`,
			);
		}
		process.exit(pass ? 0 : 1);
	}
	const r = driveCity(options);
	// Every driver has to get around, at 2 m/s or more over the run. With a car left in a lane
	// the drivers behind it are meant to wait, so there it is the traffic as a whole that has to:
	// 2 m/s on average.
	const moving = r.drivers > 0 && (options.block ? r.mean : r.slowest) > r.time * 2;
	// A driver put down in a junction can land on the car that has it, so with --push the cars may
	// touch: there the check is that every junction a driver was pushed through took a car again
	const pass = options.push
		? r.pushes > 0 && r.reopened === r.pushes && r.minUp > 0.5 && moving
		: r.touches === 0 && r.minUp > 0.9 && r.pushed < 0.05 && moving;
	if (json) console.log(JSON.stringify({ pass, ...r }, null, 2));
	else {
		console.log(
			`${pass ? 'pass' : 'FAIL'} ${r.drivers} driving, ${r.parked} parked, ${r.time} s | each driver went ${r.slowest.toFixed(0)} m or more (mean ${r.mean.toFixed(0)} m, ${((r.mean / r.time) * 3.6).toFixed(0)} km/h) | ${r.touches} touches | parked cars moved ${r.pushed.toFixed(2)} m at most | upright ${r.minUp.toFixed(2)} | longest wait ${r.longestWait.toFixed(0)} s | backed out ${r.backedOut}, moved ${r.relocations}${options.push ? ` | ${r.reopened} of ${r.pushes} junctions a driver was pushed through took a car again` : ''} | ${r.stepMs.toFixed(2)} ms a step`,
		);
	}
	process.exit(pass ? 0 : 1);
}
