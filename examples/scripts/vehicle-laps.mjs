// Drives vehicle presets around the race tracks (examples/src/vehicle-tracks.js) with an
// autopilot and checks that each lap is completed without flipping. Runs against dist/.
//
//   node examples/scripts/vehicle-laps.mjs --track circuit --preset sports-50-rwd
//   node examples/scripts/vehicle-laps.mjs --track stage --car rally
//   node examples/scripts/vehicle-laps.mjs --all            every matrix preset on both tracks
//   node examples/scripts/vehicle-laps.mjs --track downhill --track uphill --preset sports-50-rwd
//   add --keys to drive with keys instead, --line to follow the racing line instead of the
//   centreline, --pace 0.85 for the share of the grip it corners at, --json for machine readable
//   output, --warm to start on tires at their best temperature instead of cold (it only matters
//   to a car whose tire has temperatureGrip), --compound semiSlick for another tire compound
//
// The autopilot steers at a point ahead on the centreline and plans its speed from the corners
// ahead: as fast as the tires grip and the speed sensitive steering can turn, allowing for the
// braking distance, with braking and cornering sharing the tires. It eases off the throttle when the driven wheels spin, as a player would
// without traction control. Each track has an advisory speed for its bump section: the circuit's
// bumps are taken flat out, the stage's whoops and jump at 60 km/h. A point to point track (the
// downhill and uphill runs) is one run from its start line to its finish line.
//
// With --keys it drives as a keyboard player does, with the same plan: full lock (A or D) while
// the heading to the point ahead is off by more than 2 degrees, through createSteeringLimiter as
// in the examples, and full throttle (W) or full brake (S), nothing in between.
//
// A tire with slide speed grip (b3WheeledVehicleTire slideSpeedGrip) grips harder the slower its
// contact patch slides, so the corner speeds are planned with the side grip the car has at
// that speed.
//
// Each track's road and the land beside it have their ground surfaces, as in the examples: the
// stage is gravel and the land beside every track grass. The car's tires change for the ground
// under each wheel (createGroundHandling), and the speed plan uses the grip of the road's surface
// (its friction over 0.6) and the slip angle its tires peak at there.
//
// With --line it follows the track's racing line (track.racingLine) and holds its speed plan
// (racingLineSpeeds) as well. There is no spare road beside that line, so it steers as a path
// follower: to the line's heading a little ahead, and toward the line by how far the car is
// beside it, as a share of the lock the steering has at that speed.

import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('../../', import.meta.url);
const { default: Box3D } = await import(new URL('dist/box3d.mjs', root).href);
const {
	wheeledVehiclePresets,
	createSteeringLimiter,
	createSteeringSmoother,
	createWheeledVehicleChassis,
	createAirLeveling,
	warmWheeledVehicleTires,
	applyTireCompound,
	tireCompounds,
	createGroundHandling,
	groundSurfaces,
	groundSurfaceMaterial,
	groundSurfaceGrip,
} = await import(
	new URL('src/wheeled-vehicles.js', root).href
);
const { buildRaceTrack, createRaceTrackBodies, racingLineSpeeds, tireGripAtSpeed, wheelsIgnoreRails } = await import(
	new URL('examples/src/vehicle-tracks.js', root).href
);

export const bumpSpeeds = { circuit: Number.POSITIVE_INFINITY, stage: 60 };

const b3 = await Box3D();
const dt = 1 / 60;
const tracks = {};

export function driveLap(trackName, basePreset, options = {}) {
	const {
		pace = 0.85,
		bumpKmh = bumpSpeeds[trackName],
		timeout = 400,
		// Keyboard inputs: full lock, full throttle or full brake
		keys = false,
		// Follow the track's racing line instead of its centreline
		racingLine = false,
		// Start on tires at their best temperature. By default they start cold, as after a reset.
		warmTires = false,
		// A tire compound from tireCompounds, fitted on top of the preset
		compound = 'stock',
		// Called every step with the car's progress and pose, for debugging
		onStep,
	} = options;
	// The same car on another tire compound: everything below reads the preset through apply
	const preset =
		compound === 'stock'
			? basePreset
			: { ...basePreset, apply: (def) => applyTireCompound(basePreset.apply(def), compound) };
	// The box3d module to drive with, so a test can run the lap on the build it is testing
	const api = options.b3 ?? b3;
	tracks[trackName] ??= buildRaceTrack(trackName);
	const track = tracks[trackName];
	const worldDef = api.b3DefaultWorldDef();
	worldDef.gravity = [0, -9.81, 0];
	const world = api.b3CreateWorld(worldDef);
	const { field, mesh } = createRaceTrackBodies(api, world, track, { surfaceMaterial: groundSurfaceMaterial });
	const bodyDef = api.b3DefaultBodyDef();
	bodyDef.type = api.b3BodyType.b3_dynamicBody;
	const start = track.start;
	bodyDef.position = [start.position[0], start.position[1] + 1.5, start.position[2]];
	bodyDef.rotation = [0, Math.sin(start.yaw / 2), 0, Math.cos(start.yaw / 2)];
	const chassis = api.b3CreateBody(world, bodyDef);
	createWheeledVehicleChassis(api, chassis, preset);
	// The wheels skip the guardrails, as in the examples
	const def = wheelsIgnoreRails(preset.apply(api.b3DefaultWheeledVehicleDef()));
	def.chassisId = chassis;
	const vehicle = api.b3CreateWheeledVehicle(world, def);
	if (warmTires) warmWheeledVehicleTires(api, vehicle);
	// The tires change for the ground under each wheel, as in the examples
	const ground = createGroundHandling(api, vehicle, { wheels: def.wheels.slice(0, def.wheelCount) });
	const limitSteer = createSteeringLimiter(api);
	// The key eased in, as in the examples. `smooth: false` drives on the bare key, and an
	// object is createSteeringSmoother's options.
	const smoothSteer =
		options.smooth === false ? (steer) => steer : createSteeringSmoother(options.smooth ?? undefined);
	// In the air the car is turned toward the ground it will land on, as in the examples
	const level = createAirLeveling(api, vehicle);
	const steering = api.b3WheeledVehicle_GetSteering(vehicle);
	// The wheels as the ground under them has them, for the steering limiter
	const wheels = ground.wheels;

	// The road's surface scales the tire's grip, and moves the slip angle it peaks at
	const road = groundSurfaces[track.surface];
	const roadGrip = groundSurfaceGrip(road);
	const grip = def.wheels[0].tire.lateralPeakFriction * roadGrip;
	const peakAngle = def.wheels[0].tire.lateralPeakAngle * road.slipAngle;
	const wheelbase = def.wheels[0].position[2] - def.wheels[2].position[2];
	const maxAngle = def.steering.maxAngle;
	const speedReference = def.steering.speedReference;
	const driven = def.drivetrain.differentials
		.slice(0, def.drivetrain.differentialCount)
		.flatMap((d) => [d.leftWheel, d.rightWheel]);
	const line = track.centerline;
	const n = line.length;
	// A closed track wraps around; a point to point one stops at its ends and finishes at its
	// finish line
	const wrap = track.closed
		? (i) => ((i % n) + n) % n
		: (i) => Math.min(Math.max(i, 0), n - 1);
	const goal = track.closed ? n : Math.round(track.finish.s - start.s);

	// Corner speed at each sample: the tire grip limit, and the speed at which the steering can
	// still reach the angle the corner needs (wheelbase / radius plus a margin for slip)
	// The path the driver aims along: the centreline, or the racing line, which has a point for
	// each centreline sample
	const path = racingLine ? track.racingLine : line;
	const pathHeading = (k) => {
		const a = path[wrap(k - 1)];
		const b = path[wrap(k + 1)];
		return Math.atan2(b.x - a.x, b.z - a.z);
	};
	// The radius of the path around a sample: the turn over the 6 samples either side by the
	// distance along it (12 m on the centreline)
	const pathRadius = (i) => {
		if (!racingLine) {
			const a = line[wrap(i - 6)];
			const b = line[wrap(i + 6)];
			const turn = Math.abs(
				Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz),
			);
			return 12 / Math.max(turn, 1e-6);
		}
		let turn = pathHeading(i + 6) - pathHeading(i - 6);
		turn = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
		let distance = 0;
		for (let k = i - 6; k < i + 6; k++) {
			const a = path[wrap(k)];
			const b = path[wrap(k + 1)];
			distance += Math.hypot(b.x - a.x, b.z - a.z);
		}
		return distance / Math.max(turn, 1e-6);
	};
	// The side grip at a corner speed. A tire with slide speed grip grips harder the slower its
	// contact patch slides, and cornering at its peak slip angle it slides sideways at the car's
	// speed times the sine of that angle.
	const frontTire = def.wheels[0].tire;
	const slideSpeedGrip = Math.min((frontTire.slideSpeedGrip ?? 0) * road.slideSpeedGrip, 2);
	const speedGrip = frontTire.speedGrip ?? 0;
	const gripCar = {
		grip,
		peakAngle,
		slideSpeedGrip,
		slideSpeedReference: frontTire.slideSpeedReference,
		speedGrip,
		speedGripReference: frontTire.speedGripReference,
	};
	const sideGripAt = (speed) => tireGripAtSpeed(gripCar, speed);
	const cornerSpeed = line.map((_, i) => {
		const radius = pathRadius(i);
		const need = (1.4 * wheelbase) / radius;
		const steer =
			need >= maxAngle
				? 3
				: speedReference > 0
					? speedReference * Math.sqrt(maxAngle / need - 1)
					: Number.POSITIVE_INFINITY;
		let tire = Math.sqrt(pace * grip * 9.81 * radius);
		// Slide speed grip adds grip at this speed, which raises the speed: a few rounds settle it
		if (slideSpeedGrip > 0 || speedGrip !== 0) {
			for (let k = 0; k < 6; k++) {
				tire = Math.sqrt(pace * sideGripAt(tire) * 9.81 * radius);
			}
		}
		return Math.min(tire, steer);
	});
	const lineSpeeds = racingLine
		? racingLineSpeeds(
				track,
				{
					grip,
					peakAngle,
					slideSpeedGrip,
					slideSpeedReference: def.wheels[0].tire.slideSpeedReference,
					speedGrip: def.wheels[0].tire.speedGrip,
					speedGripReference: def.wheels[0].tire.speedGripReference,
					wheelbase,
					maxAngle,
					speedReference,
				},
				pace,
			)
		: null;
	if (track.bumpSection) {
		for (let i = track.bumpSection.from; i <= track.bumpSection.to; i++) {
			cornerSpeed[i % n] = Math.min(cornerSpeed[i % n], bumpKmh / 3.6);
		}
	}

	// The speed plan: backward from each corner, how fast the car may be a sample earlier and
	// still get down to the speed of the next one. Braking and cornering share the tires, so the
	// share of the side grip the path already takes is not there to brake with (a friction
	// circle, as in racingLineSpeeds). A fixed braking rate all the way to the tightest point
	// overruns a corner that tightens: 300 m into the downhill the road goes from a 200 m
	// radius to 19 m within 50 m, and cars arrived there 5 km/h too fast at full lock. Braking
	// is planned with the tire's forward grip, not its side grip: the two need not be the same.
	// With speed grip the forward grip changes with the speed too, so it is taken at the speed
	// the car brakes down to (with speed grip below 0, the less of the two)
	const brakeCar = {
		grip: def.wheels[0].tire.longitudinalPeakFriction * roadGrip,
		speedGrip,
		speedGripReference: frontTire.speedGripReference,
	};
	const brakeGripAt = (speed) => tireGripAtSpeed(brakeCar, speed);
	const planSpeed = Float64Array.from(cornerSpeed);
	const radii = line.map((_, i) => pathRadius(i));
	for (let k = track.closed ? 2 * n - 1 : n - 2; k >= 0; k--) {
		const i = k % n;
		const j = (k + 1) % n;
		const ds = Math.hypot(path[j].x - path[i].x, path[j].z - path[i].z);
		const v = planSpeed[j];
		const lateral = pace * sideGripAt(v) * 9.81;
		const used = Math.min((v * v) / (radii[j] * lateral), 1);
		// Less to brake with downhill
		const grade = ds > 0 ? (line[j].y - line[i].y) / ds : 0;
		const braking = Math.max(
			9.81 * (0.8 * pace * brakeGripAt(v) * Math.sqrt(1 - used * used) + Math.min(grade, 0)),
			1,
		);
		planSpeed[i] = Math.min(planSpeed[i], Math.sqrt(v * v + 2 * braking * ds));
	}

	const pos = [0, 0, 0];
	const rot = [0, 0, 0, 1];
	const vel = [0, 0, 0];
	let index = Math.round(start.s) % n;
	let progress = 0;
	let t = 0;
	let minUp = 1;
	let maxOff = 0;
	let airtime = 0;
	let bumpPeakG = 0;
	let prevVy = 0;
	let topSpeed = 0;
	let stopped = 0;
	let worstAt = index;
	api.b3World_Step(world, dt, 4);
	for (; t < timeout; t += dt) {
		api.b3Body_GetTransform(pos, rot, chassis);
		api.b3Body_GetLinearVelocity(vel, chassis);
		let best = index;
		let bestD = Number.POSITIVE_INFINITY;
		for (let k = -5; k < 40; k++) {
			const p = line[wrap(index + k)];
			const d = (p.x - pos[0]) ** 2 + (p.z - pos[2]) ** 2;
			if (d < bestD) {
				bestD = d;
				best = index + k;
			}
		}
		progress += (track.closed ? best : wrap(best)) - index;
		index = wrap(best);
		if (progress >= goal) break;
		const speed = Math.hypot(vel[0], vel[2]);
		topSpeed = Math.max(topSpeed, speed * 3.6);
		maxOff = Math.max(maxOff, Math.sqrt(bestD));
		const [x, y, z, w] = rot;
		const up = 1 - 2 * (x * x + z * z);
		if (up < minUp) {
			minUp = up;
			worstAt = index;
		}
		const yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));

		// Far off the road, slow down and head back to it, as a player would
		const lost = Math.sqrt(bestD) > 12;
		const aim = path[wrap(index + Math.round(lost ? 10 : Math.max(8, speed * 0.7)))];
		let err = Math.atan2(aim.x - pos[0], aim.z - pos[2]) - yaw;
		// Steer input for a heading error: a fixed gain when chasing a point
		let steerGain = 2.5;
		if (racingLine && !lost) {
			// Chasing a point ahead cuts corners and overshoots when the line crosses the road, and
			// on the racing line there is no spare road for either. So here the driver turns to
			// the line's own heading a little way ahead, and toward the line by how far the car
			// is beside it (the "Stanley" path follower). That sum is the angle the front wheels
			// need, so the steer input is its share of the lock the steering has at this speed:
			// at 110 km/h that is a few degrees, and a fixed gain asked for only part of it.
			const here = path[index];
			const beside = (here.x - pos[0]) * Math.cos(yaw) - (here.z - pos[2]) * Math.sin(yaw);
			err =
				pathHeading(index + Math.round(Math.max(3, speed * 0.25))) -
				yaw +
				Math.atan2(1.5 * beside, speed + 5);
			const x = speedReference > 0 ? speed / speedReference : 0;
			steerGain = (1 + x * x) / maxAngle;
		}
		err = Math.atan2(Math.sin(err), Math.cos(err));
		// The plan already allows for the braking distance to every corner ahead
		let target = planSpeed[index];
		// On the racing line there is no spare road to run wide on, so its own speed plan, which
		// shares the grip between braking and cornering, caps the target too
		if (lineSpeeds) target = Math.min(target, lineSpeeds[index]);
		if (lost) target = Math.min(target, 30 / 3.6);
		const e = target - speed;
		let throttle = e > 0 ? Math.min(1, e * 0.5 + 0.2) : 0;
		const spin = Math.max(
			...driven.map((i) =>
				Math.abs(api.b3WheeledVehicle_GetWheelState(vehicle, i).slipRatio),
			),
		);
		if (spin > 0.25) throttle *= 0.4;
		if (keys) {
			// The examples' automatic gearbox: S brakes, and reverses once stopped
			const brakeKey = e < -1.5 ? 1 : 0;
			const steerKey = Math.abs(err) > (2 * Math.PI) / 180 ? -Math.sign(err) : 0;
			api.b3WheeledVehicle_SetInput(vehicle, {
				forward: (e > 0.5 ? 1 : 0) - brakeKey,
				brake: 0,
				steer: limitSteer(chassis, steering, wheels, smoothSteer(steerKey, dt), brakeKey),
				handbrake: 0,
			});
		} else {
			api.b3WheeledVehicle_SetInput(vehicle, {
				forward: throttle,
				brake: e < -1 ? Math.min(1, -e * 0.3) : 0,
				steer: Math.max(-1, Math.min(1, -err * steerGain)),
				handbrake: 0,
			});
		}
		level(dt);
		ground.update();
		api.b3World_Step(world, dt, 4);

		if (api.b3WheeledVehicle_GetState(vehicle).wheelsInContact === 0 && t > 1) {
			airtime += dt;
		}
		const ay = (vel[1] - prevVy) / dt;
		prevVy = vel[1];
		if (
			track.bumpSection &&
			index >= track.bumpSection.from &&
			index <= track.bumpSection.to
		) {
			bumpPeakG = Math.max(bumpPeakG, Math.abs(ay) / 9.81);
		}
		onStep?.({
			t,
			s: index,
			speed: speed * 3.6,
			up: 1 - 2 * (x * x + z * z),
			off: Math.sqrt(bestD),
			contacts: api.b3WheeledVehicle_GetState(vehicle).wheelsInContact,
			height: pos[1] - line[index].y,
			// The handles, for a debugger that wants the wheel states or the inputs
			api,
			vehicle,
			chassis,
			yawError: err,
		});
		stopped = speed < 0.5 ? stopped + dt : 0;
		if (stopped > 5) break;
	}
	ground.destroy();
	api.b3DestroyWorld(world);
	api.b3DestroyHeightField(field);
	if (mesh) api.b3DestroyMesh(mesh);
	return {
		completed: progress >= goal,
		lapTime: t,
		topSpeed,
		minUp,
		maxOffCenter: maxOff,
		airtime,
		bumpPeakG,
		progress: Math.min(progress / goal, 1),
		/** Where the car was least upright, and where it stopped if it did (m along the track) */
		worstAt,
		stoppedAt: progress >= goal ? null : index,
	};
}

const isMain =
	process.argv[1] &&
	import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
	const args = { tracks: [], presets: [], cars: [], json: false };
	const argv = process.argv.slice(2);
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (a === '--track') args.tracks.push(argv[++i]);
		else if (a === '--preset') args.presets.push(argv[++i]);
		else if (a === '--car') args.cars.push(argv[++i]);
		else if (a === '--all') args.all = true;
		else if (a === '--json') args.json = true;
		else if (a === '--keys') args.keys = true;
		// The steering smoother eases a key: these two are for --keys, the autopilot has no key
		else if (a === '--nosmooth') args.smooth = false;
		else if (a === '--smooth') {
			// Turn-in and release times in seconds, for trying the steering smoother's settings
			const [turnInTime, releaseTime] = argv[++i].split(',').map(Number);
			args.smooth = { turnInTime, releaseTime };
		}
		else if (a === '--line') args.line = true;
		else if (a === '--warm') args.warm = true;
		else if (a === '--compound') {
			args.compound = argv[++i];
			if (!args.compound || args.compound.startsWith('--')) throw new Error('--compound needs a name');
			if (!Object.hasOwn(tireCompounds, args.compound)) {
				throw new Error(`no tire compound ${args.compound}, pick one of ${Object.keys(tireCompounds).join(', ')}`);
			}
		} else if (a === '--pace') {
			args.pace = Number(argv[++i]);
			// A fraction of the grip limit: 0 or less would never move the car
			if (!(args.pace > 0)) throw new Error(`--pace needs a number above 0, got ${argv[i]}`);
		}
		else throw new Error(`unknown argument ${a}`);
	}
	const trackNames = args.tracks.length ? args.tracks : ['circuit', 'stage'];
	const names = Object.keys(wheeledVehiclePresets).filter((name) => {
		const m = wheeledVehiclePresets[name].matrix;
		return (
			args.presets.includes(name) ||
			(m && (args.all || args.cars.includes(m.car)))
		);
	});
	if (names.length === 0) {
		console.error(
			'usage: vehicle-laps.mjs [--track circuit|stage|downhill|uphill] --preset <name> | --car <sports|rally|super|gt86r|civik|imprezza|kart> | --all [--pace 0.85] [--keys [--nosmooth | --smooth 0.25,0.1]] [--line] [--warm] [--compound <stock|sport|semiSlick|slick>] [--json]',
		);
		process.exit(2);
	}
	const rows = [];
	for (const trackName of trackNames) {
		for (const name of names) {
			const r = driveLap(trackName, wheeledVehiclePresets[name], {
				keys: args.keys,
				smooth: args.smooth,
				racingLine: args.line,
				warmTires: args.warm,
				...(args.compound ? { compound: args.compound } : {}),
				...(args.pace === undefined ? {} : { pace: args.pace }),
			});
			const pass = r.completed && r.minUp > 0.3;
			rows.push({ track: trackName, preset: name, pass, ...r });
			if (!args.json) {
				console.log(
					`${pass ? 'pass' : 'FAIL'} ${trackName.padEnd(8)} ${name.padEnd(16)} lap ${r.completed ? `${r.lapTime.toFixed(1)} s` : `${Math.round(r.progress * 100)}% done`} | top ${r.topSpeed.toFixed(0)} km/h | upright ${r.minUp.toFixed(2)} | ${r.maxOffCenter.toFixed(1)} m off centre | ${r.airtime.toFixed(1)} s airborne | bumps ${r.bumpPeakG.toFixed(1)} g${pass ? '' : ` | worst at ${r.worstAt} m${r.stoppedAt !== null ? `, stopped at ${r.stoppedAt} m` : ''}`}`,
				);
			}
		}
	}
	const failed = rows.filter((r) => !r.pass).length;
	if (args.json) console.log(JSON.stringify(rows, null, 2));
	else console.log(`${rows.length - failed}/${rows.length} laps pass`);
	process.exit(failed ? 1 : 0);
}
