// A small city for the vehicle examples: a grid of two lane streets around blocks of buildings,
// a park and a car park, with city cars parked along the kerbs and in the car park and others
// driving around. Plain JS so Node tests can build the same physics as the examples; types live
// in vehicle-city.d.ts.
//
// Every car is a real wheeled vehicle on a dynamic chassis, parked ones included (on the
// handbrake), so the city is a place to test collisions between cars: a hatchback, a road car
// and an off-roader weigh 1150, 1500 and 1900 kg.
//
// Traffic drives on the right: heading +z, +x is on the left, as for the presets. Each street
// between two junctions has a lane each way, and a car picks at random where to go at the next
// junction: straight on or a quarter circle left or right, never back. One car crosses a junction
// at a time: it asks for the junction as it comes up to it, the cars that asked go in that order
// (one whose way across is not clear lets the next go first), and the rest wait at their stop
// lines. Each car keeps its distance from whatever is on its path ahead: other traffic, a parked
// car pushed into the road, or the cars of the caller (the player). A car that was hit
// drives back to the nearest lane, reverses out when it is stuck against something, is put back
// on its wheels when it lands on its roof, and as a last resort moves to a free stretch of road
// away from the player.

/** The city's dimensions (m) */
export const cityLayout = {
	/** Blocks along x and z */
	blocks: [4, 3],
	/** A block, kerb to kerb */
	block: 46,
	/** A street, kerb to kerb: a parking lane, two driving lanes and a parking lane */
	street: 11.4,
	lane: 3.3,
	/** A parking lane: room for an off-roader, 2.2 m over its wheels, clear of the kerb */
	parking: 2.4,
	sidewalk: 3,
	kerb: 0.12,
	/** The lanes stop this far from a junction's centre, and the turns between them start */
	turnInset: 9,
	/** Length of a parking bay along the kerb */
	bay: 5.8,
	/** A car park bay, across and along the car */
	lotBay: [2.7, 5.2],
	/** Width of the open ground between the outer sidewalk and the city wall */
	border: 30,
	wallHeight: 1.5,
};

/** Deterministic random numbers in [0, 1) */
function mulberry32(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const yawQuat = (yaw) => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];

/** Builds the city: streets, junctions, lanes, blocks, buildings, trees and parking bays */
export function buildCity(seed = 3) {
	const L = cityLayout;
	const random = mulberry32(seed);
	const pitch = L.block + L.street;
	const [bx, bz] = L.blocks;
	const streetsX = Array.from(
		{ length: bx + 1 },
		(_, i) => (i - bx / 2) * pitch,
	);
	const streetsZ = Array.from(
		{ length: bz + 1 },
		(_, j) => (j - bz / 2) * pitch,
	);
	const half = L.street / 2;

	// Junctions, one where each pair of streets cross
	const nodes = [];
	for (let j = 0; j <= bz; j++) {
		for (let i = 0; i <= bx; i++) {
			nodes.push({
				id: nodes.length,
				x: streetsX[i],
				z: streetsZ[j],
				out: [],
				in: [],
			});
		}
	}
	const nodeAt = (i, j) => nodes[j * (bx + 1) + i];

	// A lane each way between neighbouring junctions, on the right of the street's centreline.
	// Right of the direction of travel (dx, dz) is (-dz, dx).
	const lanes = [];
	const bays = [];
	const addLane = (from, to) => {
		const dx = Math.sign(to.x - from.x);
		const dz = Math.sign(to.z - from.z);
		const rx = -dz;
		const rz = dx;
		const off = L.lane / 2;
		const lane = {
			id: lanes.length,
			from: from.id,
			to: to.id,
			dx,
			dz,
			yaw: Math.atan2(dx, dz),
			start: [
				from.x + dx * L.turnInset + rx * off,
				from.z + dz * L.turnInset + rz * off,
			],
			end: [
				to.x - dx * L.turnInset + rx * off,
				to.z - dz * L.turnInset + rz * off,
			],
			length: pitch - 2 * L.turnInset,
			// Four lanes in ten have parking bays along their kerb
			parking: random() < 0.4,
			bays: [],
		};
		lanes.push(lane);
		from.out.push(lane.id);
		to.in.push(lane.id);
		if (lane.parking) {
			const count = Math.floor((pitch - 2 * 14) / L.bay);
			const first = (pitch - count * L.bay) / 2;
			// 10 cm nearer the road than the middle of the parking lane, off the kerb
			const side = half - L.parking / 2 - 0.1;
			for (let k = 0; k < count; k++) {
				const t = first + (k + 0.5) * L.bay;
				lane.bays.push(bays.length);
				bays.push({
					kind: 'street',
					lane: lane.id,
					x: from.x + dx * t + rx * side,
					z: from.z + dz * t + rz * side,
					yaw: lane.yaw,
				});
			}
		}
	};
	for (let j = 0; j <= bz; j++) {
		for (let i = 0; i <= bx; i++) {
			if (i < bx) {
				addLane(nodeAt(i, j), nodeAt(i + 1, j));
				addLane(nodeAt(i + 1, j), nodeAt(i, j));
			}
			if (j < bz) {
				addLane(nodeAt(i, j), nodeAt(i, j + 1));
				addLane(nodeAt(i, j + 1), nodeAt(i, j));
			}
		}
	}

	// Blocks: a park and a car park in the middle of the city, buildings on the rest
	const blocks = [];
	const buildings = [];
	const trees = [];
	const parkAt = [Math.floor((bx - 1) / 2), Math.floor((bz - 1) / 2)];
	const lotAt = [parkAt[0] + 1, parkAt[1]];
	const addTree = (x, z) => {
		trees.push({ x, z, height: 3.5 + random() * 2.5, radius: 1.4 + random() });
	};
	for (let j = 0; j < bz; j++) {
		for (let i = 0; i < bx; i++) {
			const x = (streetsX[i] + streetsX[i + 1]) / 2;
			const z = (streetsZ[j] + streetsZ[j + 1]) / 2;
			const kind =
				i === parkAt[0] && j === parkAt[1]
					? 'park'
					: i === lotAt[0] && j === lotAt[1]
						? 'carPark'
						: 'buildings';
			const block = { kind, x, z, hx: L.block / 2, hz: L.block / 2 };
			blocks.push(block);
			const inner = L.block / 2 - L.sidewalk;
			if (kind === 'buildings') {
				// Two or three lots each way, each with a building of its own height
				const cuts = () => {
					const n = 2 + Math.floor(random() * 2);
					const at = [-inner];
					for (let k = 1; k < n; k++)
						at.push(-inner + ((k + (random() - 0.5) * 0.4) / n) * 2 * inner);
					at.push(inner);
					return at;
				};
				const xs = cuts();
				const zs = cuts();
				for (let a = 0; a < xs.length - 1; a++) {
					for (let b = 0; b < zs.length - 1; b++) {
						// The odd lot is left open, as a yard
						if (random() < 0.1) continue;
						const gap = random() < 0.5 ? 0 : 0.75;
						const floors = 2 + Math.floor(random() ** 1.6 * 6);
						buildings.push({
							x: x + (xs[a] + xs[a + 1]) / 2,
							z: z + (zs[b] + zs[b + 1]) / 2,
							hx: (xs[a + 1] - xs[a]) / 2 - gap,
							hz: (zs[b + 1] - zs[b]) / 2 - gap,
							height: floors * 3 + 1,
							tone: Math.floor(random() * 4),
						});
					}
				}
			} else if (kind === 'park') {
				for (let a = 0; a < 4; a++) {
					for (let b = 0; b < 4; b++) {
						if (random() < 0.25) continue;
						addTree(
							x + (a - 1.5 + (random() - 0.5) * 0.7) * 10,
							z + (b - 1.5 + (random() - 0.5) * 0.7) * 10,
						);
					}
				}
			} else {
				// Two double rows of bays across the car park, nose to nose, with an aisle between
				// them and one along each street side
				const [across, along] = L.lotBay;
				const count = Math.floor((L.block - 8) / across);
				for (const row of [-9, 9]) {
					for (const side of [-1, 1]) {
						for (let k = 0; k < count; k++) {
							bays.push({
								kind: 'lot',
								lane: -1,
								x: x + (k - (count - 1) / 2) * across,
								z: z + row + (side * along) / 2,
								// Nose in, toward the middle of the double row
								yaw: side > 0 ? Math.PI : 0,
							});
						}
					}
				}
			}
		}
	}

	// Around the city: the outer sidewalk, open ground with a few trees, and the city wall
	const x1 = streetsX[bx] + half;
	const z1 = streetsZ[bz] + half;
	const walk = L.sidewalk;
	const sidewalks = [
		{ x: 0, z: z1 + walk / 2, hx: x1 + walk, hz: walk / 2 },
		{ x: 0, z: -z1 - walk / 2, hx: x1 + walk, hz: walk / 2 },
		{ x: x1 + walk / 2, z: 0, hx: walk / 2, hz: z1 },
		{ x: -x1 - walk / 2, z: 0, hx: walk / 2, hz: z1 },
	];
	const wx = x1 + walk + L.border;
	const wz = z1 + walk + L.border;
	const walls = [
		{ x: 0, z: wz, hx: wx + 0.5, hz: 0.5 },
		{ x: 0, z: -wz, hx: wx + 0.5, hz: 0.5 },
		{ x: wx, z: 0, hx: 0.5, hz: wz },
		{ x: -wx, z: 0, hx: 0.5, hz: wz },
	];
	for (let k = 0; k < 44; k++) {
		// A point on the ring between the sidewalk and the wall, kept clear of both
		const along = random();
		const out = walk + 5 + random() * (L.border - 9);
		const side = Math.floor(random() * 4);
		if (side < 2)
			addTree((along * 2 - 1) * (x1 + out), (side ? 1 : -1) * (z1 + out));
		else
			addTree((side === 2 ? 1 : -1) * (x1 + out), (along * 2 - 1) * (z1 + out));
	}

	// The player starts in the lane heading +z up the middle street
	const startLane = lanes.find(
		(lane) =>
			lane.from === nodeAt(Math.floor(bx / 2), 0).id &&
			lane.to === nodeAt(Math.floor(bx / 2), 1).id,
	);

	return {
		seed,
		streetsX,
		streetsZ,
		/** Half extents of the streets, out to the outer kerb */
		extent: [x1, z1],
		/** Half extents of the ground inside the city wall */
		limit: [wx, wz],
		nodes,
		lanes,
		blocks,
		buildings,
		trees,
		bays,
		sidewalks,
		walls,
		startLane: startLane.id,
		start: {
			position: [startLane.start[0], 0, startLane.start[1] + 6],
			yaw: startLane.yaw,
		},
	};
}

/**
 * Creates the city's static bodies: the ground, the raised blocks and sidewalks with a sloped
 * kerb, the buildings, the tree trunks and the city wall. Pass groundSurfaceMaterial from
 * box3d.js/wheeled-vehicles as `surfaceMaterial` for the ground surfaces: the streets, the car
 * park and the open ground are asphalt, the sidewalks and the blocks concrete, and the park grass.
 * Left out, everything has the default material.
 */
export function createCityBodies(b3, world, city, options = {}) {
	const L = cityLayout;
	const bodies = [];
	const body = (position) => {
		const def = b3.b3DefaultBodyDef();
		def.position = position;
		const id = b3.b3CreateBody(world, def);
		bodies.push(id);
		return id;
	};
	const shapeDef = b3.b3DefaultShapeDef();
	const { surfaceMaterial } = options;
	const surfaceDef = (name) => {
		const def = b3.b3DefaultShapeDef();
		if (surfaceMaterial) def.baseMaterial = surfaceMaterial(b3, name);
		return def;
	};

	const size = Math.max(city.limit[0], city.limit[1]) + 20;
	b3.b3CreateBoxShape(body([0, -1, 0]), surfaceDef('asphalt'), size, 1, size);

	// A raised slab with a kerb that slopes at 45 degrees, so a wheel climbs it
	const slab = ({ x, z, hx, hz }, surface) => {
		const k = L.kerb;
		const points = [];
		for (const sx of [-1, 1]) {
			for (const sz of [-1, 1]) {
				points.push(sx * hx, -0.2, sz * hz);
				points.push(sx * hx, 0, sz * hz);
				points.push(sx * (hx - k), k, sz * (hz - k));
			}
		}
		const hull = b3.b3CreateHull(points);
		b3.b3CreateHullShape(body([x, 0, z]), surfaceDef(surface), hull);
		b3.b3DestroyHull(hull);
	};
	for (const block of city.blocks) {
		if (block.kind !== 'carPark')
			slab(block, block.kind === 'park' ? 'grass' : 'concrete');
	}
	for (const strip of city.sidewalks) slab(strip, 'concrete');

	for (const b of city.buildings) {
		b3.b3CreateBoxShape(
			body([b.x, L.kerb + b.height / 2, b.z]),
			shapeDef,
			b.hx,
			b.height / 2,
			b.hz,
		);
	}
	const trunks = body([0, 0, 0]);
	for (const tree of city.trees) {
		b3.b3CreateCapsuleShape(trunks, shapeDef, {
			center1: [tree.x, 0, tree.z],
			center2: [tree.x, tree.height, tree.z],
			radius: 0.22,
		});
	}
	// The wall is drawn 1.5 m high and stands much taller, so nothing leaves over it
	for (const wall of city.walls) {
		b3.b3CreateBoxShape(
			body([wall.x, 10, wall.z]),
			shapeDef,
			wall.hx,
			10,
			wall.hz,
		);
	}
	return { bodies };
}

/** Paint for the city cars */
export const cityCarColors = [
	0xf1efe9, 0x2f3338, 0x8a9199, 0x3d5a80, 0x98c1d9, 0x81b29a, 0xf2cc8f,
	0x6d597a, 0xb56576, 0xc8553d,
];

/** The presets the city cars are made from, and how many in ten of each */
const parkedMix = [
	'fwd',
	'fwd',
	'fwd',
	'fwd',
	'fwd',
	'awd',
	'awd',
	'awd',
	'offroad',
	'offroad',
];
const movingMix = ['fwd', 'fwd', 'fwd', 'awd'];

// Traffic driving
/** Comfortable braking the speed plan allows for (m/s²) */
const comfort = 2;
/** Two points count as in each other's way within this distance (m): two half car widths */
const clearance = 1.75;
/** Path points are this far apart (m) */
const spacing = 0.5;
/** Speed through a right and a left turn (m/s): about 0.25 g on their 7.35 and 10.65 m radius */
const turnSpeed = { right: 4.2, left: 5.2 };

/**
 * Standing still: the handbrake alone. With the automatic gearbox the brake doubles as reverse
 * once the car has stopped, so a car held on the brake backs away.
 */
const parkedInput = { forward: 0, brake: 0, steer: 0, handbrake: 1 };

/** A chassis body's shapes: the caller's `createChassis`, or a plain box without one */
function addChassisShapes(b3, chassis, preset, createChassis) {
	if (createChassis) createChassis(b3, chassis, preset);
	else
		b3.b3CreateBoxShape(chassis, b3.b3DefaultShapeDef(), ...preset.halfExtents);
}

/** Chassis height of a preset standing on flat ground (m), measured once per module */
const rideHeights = new WeakMap();
function rideHeight(b3, presets, name, createChassis) {
	if (!rideHeights.has(b3)) rideHeights.set(b3, new Map());
	const known = rideHeights.get(b3);
	if (known.has(name)) return known.get(name);
	const worldDef = b3.b3DefaultWorldDef();
	worldDef.gravity = [0, -9.81, 0];
	const world = b3.b3CreateWorld(worldDef);
	const groundDef = b3.b3DefaultBodyDef();
	groundDef.position = [0, -1, 0];
	b3.b3CreateBoxShape(
		b3.b3CreateBody(world, groundDef),
		b3.b3DefaultShapeDef(),
		20,
		1,
		20,
	);
	const bodyDef = b3.b3DefaultBodyDef();
	bodyDef.type = b3.b3BodyType.b3_dynamicBody;
	bodyDef.position = [0, 1, 0];
	const chassis = b3.b3CreateBody(world, bodyDef);
	addChassisShapes(b3, chassis, presets[name], createChassis);
	const def = presets[name].apply(b3.b3DefaultWheeledVehicleDef());
	def.chassisId = chassis;
	const vehicle = b3.b3CreateWheeledVehicle(world, def);
	b3.b3WheeledVehicle_SetInput(vehicle, parkedInput);
	for (let i = 0; i < 180; i++) b3.b3World_Step(world, 1 / 60, 4);
	const height = b3.b3Body_GetPosition([0, 0, 0], chassis)[1];
	b3.b3DestroyWorld(world);
	known.set(name, height);
	return height;
}

/**
 * Fills the city with cars: `street` parked in the bays along the kerbs, `lot` in the car park
 * and `moving` driving around. `presets` is wheeledVehiclePresets from box3d.js/wheeled-vehicles.
 * Call `step(dt, others)` before each world step with the chassis bodies of any other cars (the
 * player's): the traffic keeps its distance from them, and never moves a car to where they would
 * see it appear. Pass createWheeledVehicleChassis from box3d.js/wheeled-vehicles as
 * `createChassis`, so the cars collide as cars and not as boxes, and its createGroundHandling as
 * `createGroundHandling`, so each car handles as the ground under its wheels (`step` updates it).
 */
export function createCityTraffic(b3, world, city, presets, options = {}) {
	const {
		moving = 12,
		street = 24,
		lot = 10,
		seed = 11,
		createChassis,
		createGroundHandling,
	} = options;
	const L = cityLayout;
	const random = mulberry32(seed);
	const pick = (list) => list[Math.floor(random() * list.length)];
	const shuffle = (list) => {
		for (let i = list.length - 1; i > 0; i--) {
			const k = Math.floor(random() * (i + 1));
			[list[i], list[k]] = [list[k], list[i]];
		}
		return list;
	};

	const cars = [];
	function addCar(name, x, z, yaw, parked) {
		const preset = presets[name];
		const height = rideHeight(b3, presets, name, createChassis) + 0.02;
		const bodyDef = b3.b3DefaultBodyDef();
		bodyDef.type = b3.b3BodyType.b3_dynamicBody;
		bodyDef.position = [x, height, z];
		bodyDef.rotation = yawQuat(yaw);
		const chassis = b3.b3CreateBody(world, bodyDef);
		addChassisShapes(b3, chassis, preset, createChassis);
		const def = preset.apply(b3.b3DefaultWheeledVehicleDef());
		def.chassisId = chassis;
		const vehicle = b3.b3CreateWheeledVehicle(world, def);
		const car = {
			index: cars.length,
			name,
			color: pick(cityCarColors),
			chassis,
			vehicle,
			halfExtents: preset.halfExtents,
			wheels: def.wheels.slice(0, def.wheelCount),
			parked,
			/** Brake lights, 0 to 1 */
			braking: parked ? 0 : 1,
			home: { position: [x, height, z], yaw },
			// Read every step
			x,
			z,
			yaw,
			speed: 0,
			up: 1,
			// What the driver needs to know about the car
			wheelbase: Math.abs(
				def.wheels[0].position[2] - def.wheels[2].position[2],
			),
			maxAngle: def.steering.maxAngle,
			speedReference: def.steering.speedReference,
			cruise: 8.5 + random() * 3,
			// The route: points with the distance along it and the speed limit there
			path: [],
			cursor: 0,
			lane: -1,
			homeLane: -1,
			crossings: [],
			waiting: 0,
			stuck: 0,
			attempts: 0,
			progress: 0,
			reversing: 0,
			reverseSteer: 0,
			joining: false,
			flipped: 0,
			relocations: 0,
		};
		// The handling of the ground under each wheel: asphalt in the streets, grass in the park
		car.ground = createGroundHandling
			? createGroundHandling(b3, vehicle, { wheels: car.wheels })
			: null;
		cars.push(car);
		b3.b3WheeledVehicle_SetInput(vehicle, parkedInput);
		return car;
	}

	// Parked cars: a random pick of the bays, half of the car park's nose out
	const streetBays = shuffle(city.bays.filter((bay) => bay.kind === 'street'));
	const lotBays = shuffle(city.bays.filter((bay) => bay.kind === 'lot'));
	for (const bay of [
		...streetBays.slice(0, street),
		...lotBays.slice(0, lot),
	]) {
		const turned = bay.kind === 'lot' && random() < 0.5 ? Math.PI : 0;
		// Not quite square in the bay
		const yaw = bay.yaw + turned + (random() - 0.5) * 0.08;
		addCar(pick(parkedMix), bay.x, bay.z, yaw, true);
	}

	// ---- Routes

	const lanePoint = (lane, t) => [
		lane.start[0] + lane.dx * t,
		lane.start[1] + lane.dz * t,
	];

	function pushPoint(car, x, z, limit) {
		const path = car.path;
		const last = path[path.length - 1];
		const d = last ? Math.hypot(x - last.x, z - last.z) : 0;
		if (last && d < 1e-6) return;
		path.push({ x, z, s: last ? last.s + d : 0, limit });
	}

	function pushLane(car, lane, from) {
		const n = Math.max(1, Math.ceil((lane.length - from) / spacing));
		for (let k = 0; k <= n; k++) {
			const [x, z] = lanePoint(lane, from + ((lane.length - from) * k) / n);
			pushPoint(car, x, z, car.cruise);
		}
		car.lane = lane.id;
	}

	/** Adds the way across the junction at the end of the car's lane, and the lane after it */
	function extend(car) {
		const lane = city.lanes[car.lane];
		const node = city.nodes[lane.to];
		// Anywhere but back the way it came
		const choices = node.out.filter((id) => city.lanes[id].to !== lane.from);
		const next = city.lanes[pick(choices.length ? choices : node.out)];
		const sEnter = car.path[car.path.length - 1].s;
		// Right of the lane's direction is (-dz, dx)
		const rx = -lane.dz;
		const rz = lane.dx;
		const turn = next.dx * rx + next.dz * rz;
		if (Math.abs(turn) < 0.5) {
			const length = Math.hypot(
				next.start[0] - lane.end[0],
				next.start[1] - lane.end[1],
			);
			const n = Math.ceil(length / spacing);
			for (let k = 1; k <= n; k++) {
				pushPoint(
					car,
					lane.end[0] + ((next.start[0] - lane.end[0]) * k) / n,
					lane.end[1] + ((next.start[1] - lane.end[1]) * k) / n,
					car.cruise,
				);
			}
		} else {
			// A quarter circle from the end of this lane to the start of the next
			const side = Math.sign(turn);
			const radius = L.turnInset - (side * L.lane) / 2;
			const cx = lane.end[0] + side * rx * radius;
			const cz = lane.end[1] + side * rz * radius;
			const n = Math.ceil(((Math.PI / 2) * radius) / spacing);
			const limit = Math.min(
				car.cruise,
				side > 0 ? turnSpeed.right : turnSpeed.left,
			);
			for (let k = 1; k <= n; k++) {
				const a = ((Math.PI / 2) * k) / n;
				pushPoint(
					car,
					cx -
						side * rx * radius * Math.cos(a) +
						lane.dx * radius * Math.sin(a),
					cz -
						side * rz * radius * Math.cos(a) +
						lane.dz * radius * Math.sin(a),
					limit,
				);
			}
		}
		car.crossings.push({
			node: node.id,
			sEnter,
			sExit: car.path[car.path.length - 1].s,
		});
		pushLane(car, next, 0);
	}

	/** Which car has each junction and since when, and the cars waiting for it, first come first */
	const holders = city.nodes.map(() => ({ car: null, since: 0, queue: [] }));
	let time = 0;

	function release(car) {
		for (const holder of holders) {
			if (holder.car === car) holder.car = null;
			const at = holder.queue.indexOf(car);
			if (at >= 0) holder.queue.splice(at, 1);
		}
	}

	/** Starts the car's route again from a point `t` metres along a lane */
	function routeFrom(car, lane, t) {
		release(car);
		car.path = [];
		car.cursor = 0;
		car.crossings = [];
		pushLane(car, lane, Math.min(Math.max(t, 0), lane.length - 1));
		car.waiting = 0;
		car.stuck = 0;
	}

	// Moving cars: one to a lane, in the middle of it, not in the lane the player starts in
	const free = shuffle(city.lanes.filter((lane) => lane.id !== city.startLane));
	for (const lane of free.slice(0, moving)) {
		const t = lane.length * (0.3 + random() * 0.4);
		const [x, z] = lanePoint(lane, t);
		const car = addCar(pick(movingMix), x, z, lane.yaw, false);
		car.homeLane = lane.id;
		routeFrom(car, lane, t);
	}
	const drivers = cars.filter((car) => !car.parked);

	// ---- What is in the way

	// Three points along each car (its centre and 1.3 m either way), for every car of the city
	// and each of the caller's: [x, z] with the car's index, and -1 for the caller's
	const points = [];
	const scratchPos = [0, 0, 0];
	const scratchRot = [0, 0, 0, 1];
	const scratchVel = [0, 0, 0];
	/** The caller's cars as [x, z], to keep relocated cars out of their sight */
	let watchers = [];

	function readCars(others) {
		points.length = 0;
		const add = (x, z, yaw, owner) => {
			const sx = Math.sin(yaw) * 1.3;
			const sz = Math.cos(yaw) * 1.3;
			points.push(
				[x, z, owner],
				[x + sx, z + sz, owner],
				[x - sx, z - sz, owner],
			);
		};
		for (const car of cars) {
			b3.b3Body_GetTransform(scratchPos, scratchRot, car.chassis);
			const [qx, qy, qz, qw] = scratchRot;
			car.x = scratchPos[0];
			car.y = scratchPos[1];
			car.z = scratchPos[2];
			car.yaw = Math.atan2(
				2 * (qx * qz + qw * qy),
				1 - 2 * (qx * qx + qy * qy),
			);
			car.up = 1 - 2 * (qx * qx + qz * qz);
			if (!car.parked) {
				b3.b3Body_GetLinearVelocity(scratchVel, car.chassis);
				car.speed =
					scratchVel[0] * Math.sin(car.yaw) + scratchVel[2] * Math.cos(car.yaw);
			}
			add(car.x, car.z, car.yaw, car.index);
		}
		watchers = [];
		for (const other of others) {
			b3.b3Body_GetTransform(scratchPos, scratchRot, other);
			b3.b3Body_GetLinearVelocity(scratchVel, other);
			const [qx, qy, qz, qw] = scratchRot;
			const yaw = Math.atan2(
				2 * (qx * qz + qw * qy),
				1 - 2 * (qx * qx + qy * qy),
			);
			add(scratchPos[0], scratchPos[2], yaw, -1);
			// And where it will be in a second, so the traffic brakes for a car about to cross
			points.push([
				scratchPos[0] + scratchVel[0],
				scratchPos[2] + scratchVel[2],
				-1,
			]);
			watchers.push([scratchPos[0], scratchPos[2]]);
		}
	}

	/**
	 * The distance along the car's path, from path point `from` and for `reach` metres, to the
	 * first point with something else within the clearance. Infinity when the way is clear.
	 */
	function clearAhead(car, from, reach) {
		const path = car.path;
		const s0 = path[from].s;
		// Only what is near enough to matter
		const near = [];
		const range = reach + 6;
		for (const p of points) {
			if (p[2] === car.index) continue;
			if (
				Math.abs(p[0] - path[from].x) < range &&
				Math.abs(p[1] - path[from].z) < range
			)
				near.push(p);
		}
		if (near.length === 0) return Number.POSITIVE_INFINITY;
		for (let k = from; k < path.length && path[k].s - s0 <= reach; k += 2) {
			const q = path[k];
			for (const p of near) {
				if ((p[0] - q.x) ** 2 + (p[1] - q.z) ** 2 < clearance * clearance)
					return q.s - s0;
			}
		}
		return Number.POSITIVE_INFINITY;
	}

	// ---- Recovery

	/** Sends the car to the nearest lane, preferring one that runs the way it faces */
	function rejoin(car) {
		let best = null;
		let bestCost = Number.POSITIVE_INFINITY;
		let bestT = 0;
		const fx = Math.sin(car.yaw);
		const fz = Math.cos(car.yaw);
		for (const lane of city.lanes) {
			const t = Math.min(
				Math.max(
					(car.x - lane.start[0]) * lane.dx + (car.z - lane.start[1]) * lane.dz,
					0,
				),
				lane.length,
			);
			const [x, z] = lanePoint(lane, t);
			const facing = fx * lane.dx + fz * lane.dz;
			const cost = Math.hypot(car.x - x, car.z - z) + (facing < -0.3 ? 8 : 0);
			if (cost < bestCost) {
				bestCost = cost;
				best = lane;
				bestT = t;
			}
		}
		routeFrom(car, best, bestT + 4);
	}

	/**
	 * Moves the car to the middle of a lane with no car within 12 m and none of the caller's cars
	 * within 60 m of where it leaves or where it lands. False when there is no such lane.
	 */
	function relocate(car) {
		const far = (x, z) =>
			watchers.every(([wx, wz]) => Math.hypot(x - wx, z - wz) > 60);
		if (!far(car.x, car.z)) return false;
		for (const lane of shuffle([...city.lanes])) {
			const t = lane.length / 2;
			const [x, z] = lanePoint(lane, t);
			if (!far(x, z)) continue;
			if (points.some((p) => Math.hypot(p[0] - x, p[1] - z) < 12)) continue;
			b3.b3WheeledVehicle_Reset(
				car.vehicle,
				[x, car.home.position[1], z],
				yawQuat(lane.yaw),
			);
			routeFrom(car, lane, t);
			car.attempts = 0;
			car.relocations++;
			return true;
		}
		return false;
	}

	// ---- Driving

	const hold = parkedInput;

	function drive(car, dt) {
		const input = { forward: 0, brake: 0, steer: 0, handbrake: 0 };
		// On its roof or side for 3 s: back on its wheels where it is
		car.flipped = car.up < 0.4 ? car.flipped + dt : 0;
		if (car.flipped > 3) {
			b3.b3WheeledVehicle_Reset(
				car.vehicle,
				[car.x, car.y + 1, car.z],
				yawQuat(car.yaw),
			);
			car.flipped = 0;
			return hold;
		}

		// Where the car is along its path: the nearest point of the next 15 m
		const path = car.path;
		let best = car.cursor;
		let bestD = Number.POSITIVE_INFINITY;
		for (let k = car.cursor; k < Math.min(car.cursor + 30, path.length); k++) {
			const d = (path[k].x - car.x) ** 2 + (path[k].z - car.z) ** 2;
			if (d < bestD) {
				bestD = d;
				best = k;
			}
		}
		car.progress += path[best].s - path[car.cursor].s;
		car.cursor = best;
		// Knocked well off its path: head for the nearest lane instead, once, and drive to it
		if (bestD < 3 * 3) car.joining = false;
		else if (bestD > 6 * 6 && !car.joining) {
			rejoin(car);
			car.joining = true;
			return hold;
		}
		if (car.progress > 15) {
			car.progress = 0;
			car.attempts = 0;
		}
		while (path[path.length - 1].s - path[car.cursor].s < 45) extend(car);
		if (car.cursor > 200) {
			path.splice(0, car.cursor - 20);
			car.cursor = 20;
		}
		const here = path[car.cursor];
		const speed = Math.abs(car.speed);

		// Backing out of where it was stuck
		if (car.reversing > 0) {
			car.reversing -= dt;
			input.forward = -0.6;
			input.steer = car.reverseSteer;
			return input;
		}

		// The speed plan: the cruising speed, slower for the turns ahead
		let target = car.cruise;
		for (let k = car.cursor; k < path.length; k += 2) {
			const ds = path[k].s - here.s;
			if (ds > 30) break;
			target = Math.min(
				target,
				Math.sqrt(path[k].limit ** 2 + 2 * comfort * ds),
			);
		}
		// Slowing to a stop `gap` metres on, and standing still over the last half metre of it
		const stopFor = (gap) => {
			target = Math.min(
				target,
				Math.sqrt(2 * comfort * Math.max(gap - 0.5, 0)),
			);
		};
		// Behind whatever is on the path: 2 m between the bumpers at a standstill
		const reach = Math.min(Math.max((speed * speed) / (2 * 1.5) + 8, 10), 35);
		stopFor(clearAhead(car, car.cursor, reach) - car.halfExtents[2] - 0.45);

		// The junction ahead: one car at a time. Past it, give it up, and its place in the queue
		// too: a car pushed through while it waited would otherwise stay first in line for good,
		// and nobody else would get the junction.
		while (car.crossings.length && here.s > car.crossings[0].sExit + 3) {
			const holder = holders[car.crossings[0].node];
			if (holder.car === car) holder.car = null;
			const queued = holder.queue.indexOf(car);
			if (queued >= 0) holder.queue.splice(queued, 1);
			car.crossings.shift();
		}
		const crossing = car.crossings[0];
		if (crossing && here.s < crossing.sEnter) {
			const holder = holders[crossing.node];
			// A car that has had the junction for 15 s is not using it
			if (holder.car && holder.car !== car && time - holder.since > 15)
				holder.car = null;
			const distance = crossing.sEnter - here.s;
			const asking = distance < (speed * speed) / (2 * 1.5) + 10;
			if (asking && holder.car !== car && !holder.queue.includes(car))
				holder.queue.push(car);
			if (holder.car === null && holder.queue[0] === car) {
				// Take it when the way across and the first metres of the next lane are clear.
				// When they are not, the next car in the queue gets its turn first.
				let k = car.cursor;
				while (k < path.length - 1 && path[k].s < crossing.sEnter) k++;
				const across = crossing.sExit - crossing.sEnter + 7;
				holder.queue.shift();
				if (clearAhead(car, k, across) === Number.POSITIVE_INFINITY) {
					holder.car = car;
					holder.since = time;
				} else holder.queue.push(car);
			}
			if (holder.car !== car) stopFor(distance - car.halfExtents[2]);
		}

		// Steering: toward a point ahead on the path, on the circle through it (pure pursuit)
		const ahead = Math.min(Math.max(2.5 + 0.5 * speed, 3.5), 8);
		let aim = car.cursor;
		while (aim < path.length - 1 && path[aim].s - here.s < ahead) aim++;
		const ax = path[aim].x - car.x;
		const az = path[aim].z - car.z;
		const fx = Math.sin(car.yaw);
		const fz = Math.cos(car.yaw);
		const forward = ax * fx + az * fz;
		// Left of the heading is (fz, -fx)
		const left = ax * fz - az * fx;
		const distance = Math.max(Math.hypot(ax, az), 1);
		const x = car.speedReference > 0 ? speed / car.speedReference : 0;
		const lock = car.maxAngle / (1 + x * x);
		let steer;
		if (forward > 0) {
			const angle = Math.atan(
				(2 * car.wheelbase * left) / (distance * distance),
			);
			steer = Math.min(Math.max(-angle / lock, -1), 1);
		} else {
			// The path is behind the car: full lock round to it, at a walking pace
			steer = left > 0 ? -1 : 1;
			target = Math.min(target, 2.5);
		}
		input.steer = steer;

		const e = target - car.speed;
		if (target < 0.3 && speed < 1.2) {
			input.handbrake = 1;
		} else if (e > 0) {
			input.forward = Math.min(0.3 * e, 0.6);
		} else if (e < -0.4) {
			// The brake down to a walking pace, the handbrake from there (see parkedInput)
			if (car.speed > 1.5) input.brake = Math.min(-0.4 * e, 1);
			else input.handbrake = 1;
		}

		// Waiting for longer than any junction takes: something is in the road for good
		car.waiting = target < 0.5 && speed < 0.3 ? car.waiting + dt : 0;
		if (car.waiting > 30 && relocate(car)) return hold;
		// Wants to go and does not move: against a wall or another car. Back out, steering the
		// other way, and after a few goes give up on the place.
		car.stuck =
			target > 1.5 && speed < 0.3
				? car.stuck + dt
				: Math.max(car.stuck - dt, 0);
		if (car.stuck > 2.5) {
			car.stuck = 0;
			car.attempts++;
			if (car.attempts > 4 && relocate(car)) return hold;
			car.reversing = 1.8;
			car.reverseSteer = -steer;
		}
		return input;
	}

	let paused = false;
	return {
		cars,
		/** Sets the drivers' inputs for the next world step. `others` are the caller's chassis. */
		step(dt, others = []) {
			time += dt;
			readCars(others);
			for (const car of drivers) {
				const input = paused ? hold : drive(car, dt);
				car.braking =
					input.brake > 0.05 ||
					input.handbrake > 0 ||
					(input.forward < 0 && car.speed > 0.5)
						? 1
						: 0;
				b3.b3WheeledVehicle_SetInput(car.vehicle, input);
			}
			// Parked cars too, once something shoves them: a sleeping car is skipped
			for (const car of cars) car.ground?.update();
		},
		/** Stops the drivers where they are, or lets them go on */
		setPaused(value) {
			paused = value;
		},
		/** Puts every car back where it started, parked or driving */
		reset() {
			for (const car of cars) {
				b3.b3WheeledVehicle_Reset(
					car.vehicle,
					car.home.position,
					yawQuat(car.home.yaw),
				);
				if (car.parked) continue;
				const lane = city.lanes[car.homeLane];
				const t =
					(car.home.position[0] - lane.start[0]) * lane.dx +
					(car.home.position[2] - lane.start[1]) * lane.dz;
				routeFrom(car, lane, t);
				car.reversing = 0;
				car.attempts = 0;
			}
		},
		/** The junction each driver holds, for tests: car index or -1 per junction */
		holders: () =>
			holders.map((holder) => (holder.car ? holder.car.index : -1)),
		/** Frees what the cars hold outside the world (their ground handling's state buffers) */
		destroy() {
			for (const car of cars) car.ground?.destroy();
		},
	};
}
