// Shared driving demo used by the vehicle examples: builds the world (paved track, off-road
// terrain or a small city with traffic), the car visuals, a chase camera, the HUD, keyboard,
// gamepad and touch input, and the reusable settings panel. Physics runs at a fixed 60 Hz and
// the chassis is interpolated between steps for high refresh rate displays. The car is built by
// spawnCar and can be swapped for another preset while driving, which the showcase uses.

import type {
	Box3DModule,
	b3BodyId,
	b3Quat,
	b3Vec3,
	b3WheeledVehicleDef,
	b3WheeledVehicleId,
	b3WheeledVehicleSteering,
	b3WheeledVehicleWheelDef,
	WheeledVehicleWheelRecord,
} from 'box3d.js';
import Box3D from 'box3d.js/inline';
import {
	applyTireCompound,
	applyTurbo,
	createAirLeveling,
	createGroundHandling,
	createPresetWheeledVehicleDef,
	createWheeledVehicleChassis,
	groundSurfaceMaterial,
	groundSurfaces,
	turboGain,
	type WheeledVehicleGroundHandling,
	type WheeledVehicleGroundSurfaceName,
	type WheeledVehiclePresetName,
	type WheeledVehicleTireCompoundName,
	type WheeledVehicleTurboName,
	wheeledVehicleCabin,
	wheeledVehiclePresets,
} from 'box3d.js/wheeled-vehicles';
import * as THREE from 'three';
import { createWorldRenderer } from './box3d-three';
import { createHarness } from './harness';
import { quatFromAxisAngle } from './math';
import { createWheeledVehicleAudio } from './vehicle-audio';
import { buildGt86rBody } from './vehicle-body-gt86r';
import { buildImprezzaBody } from './vehicle-body-imprezza';
import { buildKartBody } from './vehicle-body-kart';
import {
	buildCity,
	type CityCar,
	type CityTraffic,
	createCityBodies,
	createCityTraffic,
} from './vehicle-city';
import { addCityArt } from './vehicle-city-art';
import { addEngineVoicePicker, carEngines } from './vehicle-engine-voice';
import {
	createWheeledVehicleSettings,
	formatBoost,
	type WheeledVehicleSettings,
} from './vehicle-settings';
import { addShowcase } from './vehicle-showcase';
import {
	createSteeringLimiter,
	createSteeringSmoother,
} from './vehicle-steering';
import { createTouchControls, touchCodes } from './vehicle-touch';
import {
	addRaceTrackArt,
	addRacingLineArt,
	applyTopoAtmosphere,
	groundLabel,
	heightColors,
	overlayMaterial,
	type RacingLineArt,
	tintBySurface,
	topo,
	topoMaterial,
} from './vehicle-track-art';
import { mountainCredit, mountainCreditUrl } from './vehicle-track-mountain';
import {
	buildRaceTrack,
	createRaceTrackBodies,
	type RaceTrack,
	type RaceTrackName,
	wheelsIgnoreRails,
} from './vehicle-tracks';
import { syncSettingsWithUrl, type UrlSettings } from './vehicle-url-settings';

/**
 * track: the test area (slalom, ramp, humps, hill). offroad: rough terrain. city: a small city
 * from vehicle-city.js, with city cars parked and driving around, to test collisions between
 * cars. The rest are the race tracks from vehicle-tracks.js: a paved circuit, an off-road stage,
 * and the mountain pass run downhill or uphill.
 */
export type WheeledVehicleTerrain =
	| 'track'
	| 'offroad'
	| 'city'
	| RaceTrackName;

export type WheeledVehicleDemoOptions = {
	preset: WheeledVehiclePresetName;
	terrain: WheeledVehicleTerrain;
	/** Body paint */
	color: number;
	/** One line under the title */
	blurb: string;
	/** Adds the Preset folder and hotkeys that swap between the preset matrix cars */
	showcase?: boolean;
	/** Fits a turbo type from box3d.js/wheeled-vehicles on top of the preset. 'none' by default. */
	turbo?: WheeledVehicleTurboName;
	/** Fits a tire compound from box3d.js/wheeled-vehicles on top of that. 'stock' by default. */
	compound?: WheeledVehicleTireCompoundName;
};

const STEP = 1 / 60;
const SUBSTEPS = 4;

export async function runWheeledVehicleDemo(
	options: WheeledVehicleDemoOptions,
): Promise<void> {
	const b3: Box3DModule = await Box3D();
	const app = createHarness({ camera: [0, 4, -9], target: [0, 1, 0] });
	app.controls.enabled = false;
	// A longer lens than the other examples' 75 degrees, with the chase camera closer to the car
	// (see the frame loop): the car fills more of the view and the road ahead is less stretched
	app.camera.fov = 49;
	app.camera.far = 600;
	app.camera.updateProjectionMatrix();

	const worldDef = b3.b3DefaultWorldDef();
	worldDef.gravity = [0, -9.81, 0];
	const world = b3.b3CreateWorld(worldDef);

	// ---------------------------------------------------------------------------
	// World
	// ---------------------------------------------------------------------------

	const hidden = new Set<number>();

	/** A shape def on a ground surface: its friction, and its userMaterialId for the tires */
	function surfaceDef(surface: WheeledVehicleGroundSurfaceName) {
		const def = b3.b3DefaultShapeDef();
		def.baseMaterial = groundSurfaceMaterial(b3, surface);
		return def;
	}

	function staticBody(position: b3Vec3, rotation?: b3Quat): b3BodyId {
		const def = b3.b3DefaultBodyDef();
		def.position = position;
		if (rotation) def.rotation = rotation;
		return b3.b3CreateBody(world, def);
	}

	function hullBody(position: b3Vec3, points: number[]): void {
		const hull = b3.b3CreateHull(points);
		b3.b3CreateHullShape(staticBody(position), b3.b3DefaultShapeDef(), hull);
		b3.b3DestroyHull(hull);
	}

	function dynamicBox(
		position: b3Vec3,
		half: b3Vec3,
		density: number,
		rotation?: b3Quat,
	): void {
		const def = b3.b3DefaultBodyDef();
		def.type = b3.b3BodyType.b3_dynamicBody;
		def.position = position;
		if (rotation) def.rotation = rotation;
		const body = b3.b3CreateBody(world, def);
		const shapeDef = b3.b3DefaultShapeDef();
		shapeDef.density = density;
		b3.b3CreateBoxShape(body, shapeDef, half[0], half[1], half[2]);
	}

	// Wedge from (x, 0, z0) rising along +z to height h at z1
	function wedge(
		x: number,
		halfWidth: number,
		z0: number,
		z1: number,
		h: number,
	): void {
		const pts: number[] = [];
		for (const sx of [-halfWidth, halfWidth]) {
			pts.push(sx, 0, z0, sx, 0, z1, sx, h, z1);
		}
		hullBody([x, 0, 0], pts);
	}

	/** Height of a fresh car's chassis above the ground (m) */
	const spawnClearance = 1.5;
	let spawn: b3Vec3 = [0, spawnClearance, 0];
	let spawnYaw = 0;
	let raceTrack: RaceTrack | null = null;
	let racingLine: RacingLineArt | null = null;

	function buildTrack(): void {
		// The test area is paved: asphalt, the grip the cars are tuned on
		const size = 250;
		const ground = staticBody([0, -0.5, 0]);
		b3.b3CreateBoxShape(ground, surfaceDef('asphalt'), size, 0.5, size);
		hidden.add(ground.index1);

		const floor = new THREE.Mesh(
			new THREE.PlaneGeometry(size * 2, size * 2),
			topoMaterial({ color: topo.ground[0] }),
		);
		floor.rotation.x = -Math.PI / 2;
		app.scene.add(floor);

		// Circuit: a painted stadium oval around the course
		const ribbon = new THREE.Shape();
		const outer = 50;
		const inner = 40;
		const straight = 45;
		const cz = 45;
		ribbon.absarc(0, cz + straight, outer, 0, Math.PI, false);
		ribbon.absarc(0, cz - straight, outer, Math.PI, 2 * Math.PI, false);
		const hole = new THREE.Path();
		hole.absarc(0, cz + straight, inner, 0, Math.PI, false);
		hole.absarc(0, cz - straight, inner, Math.PI, 2 * Math.PI, false);
		ribbon.holes.push(hole);
		const circuit = new THREE.Mesh(
			new THREE.ShapeGeometry(ribbon, 48),
			overlayMaterial(topo.asphalt),
		);
		circuit.rotation.x = Math.PI / 2;
		circuit.position.y = 0.01;
		app.scene.add(circuit);

		// Slalom cones down the start straight
		for (let i = 0; i < 7; i++) {
			const z = 25 + i * 11;
			dynamicBox([0, 0.4, z], [0.25, 0.4, 0.25], 25);
		}

		// Loose boxes past the slalom
		for (let row = 0; row < 4; row++) {
			for (let i = 0; i < 4 - row; i++) {
				dynamicBox(
					[(i - (3 - row) / 2) * 1.05, 0.5 + row * 1.0, 112],
					[0.5, 0.5, 0.5],
					60,
				);
			}
		}

		// Speed humps in the left lane, shaped like real ones: 8 cm high and 3.7 m long with a
		// rounded profile. A short, sharp ridge kicks the car far harder than any real road does.
		const humpHeight = 0.08;
		const humpLength = 3.7;
		const humpPoints: number[] = [];
		for (let k = 0; k <= 12; k++) {
			const z = -humpLength / 2 + (k / 12) * humpLength;
			const y =
				humpHeight * 0.5 * (1 + Math.cos((2 * Math.PI * z) / humpLength));
			for (const x of [-5, 5]) humpPoints.push(x, y, z, x, -0.01, z);
		}
		for (let i = 0; i < 6; i++) hullBody([-22, 0, 15 + i * 12], humpPoints);

		// Jump ramp in the right lane, rising toward +z
		wedge(22, 4, 20, 34, 2.6);

		// A 20° hill with a flat top, to test the parking hold
		const rise = 7;
		const run = rise / Math.tan((20 * Math.PI) / 180);
		const z0 = 25;
		const pts: number[] = [];
		for (const sx of [-7, 7]) {
			pts.push(
				sx,
				0,
				z0,
				sx,
				rise,
				z0 + run,
				sx,
				rise,
				z0 + run + 12,
				sx,
				0,
				z0 + 2 * run + 12,
			);
		}
		hullBody([-62, 0, 0], pts);

		// A strip of ground surfaces to the left of the start, from the most grip to the least:
		// slabs whose tops stand 2 mm proud of the floor, so a wheel on one finds it first and
		// rolls on and off without a step it can feel
		const pads: WheeledVehicleGroundSurfaceName[] = [
			'wetAsphalt',
			'dirt',
			'gravel',
			'grass',
			'sand',
			'snow',
			'ice',
		];
		const padX = 74;
		const padHalfWidth = 7;
		const padLength = 26;
		pads.forEach((name, i) => {
			const z = -50 + (i + 0.5) * padLength;
			const pad = staticBody([padX, -0.248, z]);
			b3.b3CreateBoxShape(
				pad,
				surfaceDef(name),
				padHalfWidth,
				0.25,
				padLength / 2,
			);
			hidden.add(pad.index1);
			const art = new THREE.Mesh(
				new THREE.PlaneGeometry(2 * padHalfWidth, padLength),
				overlayMaterial(
					new THREE.Color(topo.ground[0])
						.lerp(new THREE.Color(groundSurfaces[name].color), 0.7)
						.getHex(),
				),
			);
			art.rotation.x = -Math.PI / 2;
			art.position.set(padX, 0.012, z);
			app.scene.add(art);
			app.scene.add(
				groundLabel(
					groundSurfaces[name].title.toLowerCase(),
					padX,
					0.02,
					z - padLength / 2 + 3,
					9,
				),
			);
		});
	}

	/**
	 * The off-road area's ground surface at (x, z) with height h: a sand bowl, snow on the steep
	 * hill's top, grass far out and packed dirt everywhere else
	 */
	function offroadSurface(
		x: number,
		z: number,
		h: number,
	): WheeledVehicleGroundSurfaceName {
		if (Math.hypot(x + 55, z - 55) < 16) return 'sand';
		if (h > 9) return 'snow';
		if (Math.hypot(x, z) > 85) return 'grass';
		return 'dirt';
	}
	const offroadSurfaces: WheeledVehicleGroundSurfaceName[] = [
		'dirt',
		'sand',
		'snow',
		'grass',
	];

	function buildOffroad(): void {
		const count = 129;
		const cell = 2;
		const half = ((count - 1) * cell) / 2;

		const smooth = (e0: number, e1: number, x: number) => {
			const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1);
			return t * t * (3 - 2 * t);
		};
		const bump = (
			x: number,
			z: number,
			cx: number,
			cz: number,
			height: number,
			radius: number,
		) =>
			height *
			Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * radius * radius));
		const heightAt = (x: number, z: number) => {
			let h =
				1.6 * Math.sin(x * 0.06) * Math.cos(z * 0.05) +
				0.7 * Math.sin(x * 0.17 + z * 0.11) +
				0.25 * Math.sin(x * 0.45) * Math.sin(z * 0.4);
			h += bump(x, z, 55, 45, 16, 13); // steep hill
			h -= bump(x, z, -55, 55, 6, 14); // bowl
			h += bump(x, z, -60, -50, 9, 18);
			const moguls = smooth(30, 18, Math.hypot(x + 35, z + 5));
			h += moguls * 0.45 * Math.sin(x * 1.1) * Math.sin(z * 1.1);
			const flatSpawn = smooth(10, 22, Math.hypot(x, z));
			const flatRamp = smooth(
				10,
				16,
				Math.max(Math.abs(x) * 1.6, Math.abs(z - 38)),
			);
			const edge = smooth(
				half - 6,
				half - 30,
				Math.max(Math.abs(x), Math.abs(z)),
			);
			return h * flatSpawn * flatRamp * edge + (1 - edge) * 6;
		};

		const heights: number[] = [];
		for (let iz = 0; iz < count; iz++) {
			for (let ix = 0; ix < count; ix++) {
				heights.push(heightAt(ix * cell - half, iz * cell - half));
			}
		}
		// The ground surface of each cell, by its centre
		const materialIndices = new Uint8Array((count - 1) * (count - 1));
		for (let iz = 0; iz < count - 1; iz++) {
			for (let ix = 0; ix < count - 1; ix++) {
				const x = (ix + 0.5) * cell - half;
				const z = (iz + 0.5) * cell - half;
				materialIndices[iz * (count - 1) + ix] = offroadSurfaces.indexOf(
					offroadSurface(x, z, heightAt(x, z)),
				);
			}
		}
		const field = b3.b3CreateHeightField(
			heights,
			count,
			count,
			[cell, 1, cell],
			{ materialIndices },
		);
		b3.b3CreateHeightFieldShape(
			staticBody([-half, 0, -half]),
			surfaceDef('dirt'),
			field,
			offroadSurfaces.map((name) => groundSurfaceMaterial(b3, name)),
		);

		const positions = new Float32Array(count * count * 3);
		for (let iz = 0, p = 0; iz < count; iz++) {
			for (let ix = 0; ix < count; ix++, p += 3) {
				positions[p] = ix * cell - half;
				positions[p + 1] = heights[iz * count + ix];
				positions[p + 2] = iz * cell - half;
			}
		}
		const indices: number[] = [];
		for (let iz = 0; iz < count - 1; iz++) {
			for (let ix = 0; ix < count - 1; ix++) {
				const a = iz * count + ix;
				const b = a + 1;
				const c = a + count;
				const d = c + 1;
				indices.push(a, c, b, b, c, d);
			}
		}
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
		geometry.setAttribute(
			'color',
			new THREE.BufferAttribute(
				tintBySurface(heightColors(heights), (i) =>
					offroadSurface(
						positions[i * 3],
						positions[i * 3 + 2],
						positions[i * 3 + 1],
					),
				),
				3,
			),
		);
		geometry.setIndex(indices);
		geometry.computeVertexNormals();
		app.scene.add(
			new THREE.Mesh(geometry, topoMaterial({ vertexColors: true })),
		);

		// Ramp on the flattened pad ahead of the spawn
		wedge(0, 3.5, 30, 42, 2.8);

		// Rocks: half-buried hulls from a seeded generator
		let seed = 7;
		const random = () => {
			seed = (seed * 16807) % 2147483647;
			return seed / 2147483647;
		};
		for (let i = 0; i < 70; i++) {
			const x = (random() - 0.5) * 2 * (half - 20);
			const z = (random() - 0.5) * 2 * (half - 20);
			if (Math.hypot(x, z) < 18 || (Math.abs(x) < 8 && Math.abs(z - 36) < 12))
				continue;
			const r = 0.4 + random() * 1.1;
			const pts: number[] = [];
			for (let k = 0; k < 14; k++) {
				const u = random() * 2 - 1;
				const a = random() * Math.PI * 2;
				const s = Math.sqrt(1 - u * u);
				const k2 = 0.7 + random() * 0.5;
				pts.push(
					r * k2 * s * Math.cos(a),
					r * k2 * u * 0.7,
					r * k2 * s * Math.sin(a),
				);
			}
			hullBody([x, heightAt(x, z) - r * 0.2, z], pts);
		}

		// A few crates to shove around
		for (let i = 0; i < 6; i++) {
			dynamicBox(
				[-14 + (i % 3) * 1.3, 0.5 + Math.floor(i / 3), 14],
				[0.6, 0.5, 0.6],
				40,
			);
		}
		spawn = [0, heightAt(0, 0) + spawnClearance, 0];
	}

	function buildRaceTrackTerrain(name: RaceTrackName): void {
		const track = buildRaceTrack(name);
		raceTrack = track;
		const { ground, road, bumpBodies, rails, walls } = createRaceTrackBodies(
			b3,
			world,
			track,
			{ surfaceMaterial: groundSurfaceMaterial },
		);
		for (const body of [ground, ...bumpBodies, ...walls])
			hidden.add(body.index1);
		if (road) hidden.add(road.index1);
		if (rails) hidden.add(rails.index1);
		addRaceTrackArt(app.scene, track);
		racingLine = addRacingLineArt(app.scene, track);
		app.camera.far = 1000;
		app.camera.updateProjectionMatrix();

		spawn = [
			track.start.position[0],
			track.start.position[1] + spawnClearance,
			track.start.position[2],
		];
		spawnYaw = track.start.yaw;
	}

	// The city's cars are made further down, once there is something to draw them with
	let cityTraffic: CityTraffic | null = null;
	function buildCityTerrain(): void {
		const city = buildCity();
		for (const body of createCityBodies(b3, world, city, {
			surfaceMaterial: groundSurfaceMaterial,
		}).bodies)
			hidden.add(body.index1);
		addCityArt(app.scene, city);
		cityTraffic = createCityTraffic(b3, world, city, wheeledVehiclePresets, {
			createChassis: createWheeledVehicleChassis,
			createGroundHandling,
		});
		for (const cityCar of cityTraffic.cars) hidden.add(cityCar.chassis.index1);
		spawn = [
			city.start.position[0],
			city.start.position[1] + spawnClearance,
			city.start.position[2],
		];
		spawnYaw = city.start.yaw;
	}

	if (options.terrain === 'track') buildTrack();
	else if (options.terrain === 'offroad') buildOffroad();
	else if (options.terrain === 'city') buildCityTerrain();
	else buildRaceTrackTerrain(options.terrain);
	applyTopoAtmosphere(app.scene);

	// ---------------------------------------------------------------------------
	// Vehicle
	// ---------------------------------------------------------------------------

	const stateBuffer = b3.createWheeledVehicleStateBuffer();
	const state = b3.createWheeledVehicleStateRecord();
	const wheelRecord: WheeledVehicleWheelRecord =
		b3.createWheeledVehicleWheelRecord();

	// Ramps, hills and rocks in the ground's tone with its contour lines, props in the accent
	const solidMaterial = topoMaterial({ color: topo.solid });
	const propMaterial = new THREE.MeshStandardMaterial({
		color: topo.accent,
		roughness: 0.8,
	});
	const worldRenderer = createWorldRenderer(b3, world, {
		shouldDraw: (_shape, body) => !hidden.has(body.index1),
		materialFor: (_shape, _body, isStatic) =>
			isStatic ? solidMaterial : propMaterial,
	});
	app.scene.add(worldRenderer.object3d);

	// Shared by every car, so swapping cars does not leak materials
	const glass = new THREE.MeshStandardMaterial({
		color: 0x1b2430,
		roughness: 0.15,
		metalness: 0.6,
	});
	const trim = new THREE.MeshStandardMaterial({
		color: 0x18181a,
		roughness: 0.8,
	});
	const lamp = new THREE.MeshStandardMaterial({
		color: 0xfff3c4,
		emissive: 0xfff0b0,
		emissiveIntensity: 1.2,
	});
	const tail = new THREE.MeshStandardMaterial({
		color: 0x550000,
		emissive: 0xff2010,
		emissiveIntensity: 0.3,
	});
	const rimMaterial = new THREE.MeshStandardMaterial({
		color: 0xb8bcc2,
		metalness: 0.8,
		roughness: 0.3,
	});

	type WheelVisual = {
		group: THREE.Group;
		tire: THREE.MeshStandardMaterial;
		/** Radius and width the meshes were built with, to scale them to the live wheel */
		radius: number;
		width: number;
		localY: number;
		initialized: boolean;
	};

	type Car = {
		name: WheeledVehiclePresetName;
		turbo: WheeledVehicleTurboName;
		compound: WheeledVehicleTireCompoundName;
		chassis: b3BodyId;
		vehicle: b3WheeledVehicleId;
		halfExtents: b3Vec3;
		wheelCount: number;
		settings: WheeledVehicleSettings;
		group: THREE.Group;
		/** The painted body, a child of group */
		body: THREE.Group;
		wheelVisuals: WheelVisual[];
		lastMark: (THREE.Vector3 | null)[];
		/**
		 * The settings panel edits the live vehicle, so anything drawn from its settings reads
		 * this cache instead of the preset. Reading them through embind builds a fresh object
		 * each time, so refresh a few times a second rather than every frame.
		 */
		live: {
			maxRpm: number;
			/** Summed turbo stage gain, the boost at full boost. 0 without a turbo. */
			fullBoost: number;
			/** Boost with no lag at all comes from a belt driven supercharger */
			supercharged: boolean;
			/** The turbo has anti-lag, so the exhaust bangs off throttle */
			antiLag: boolean;
			manual: boolean;
			tractionControl: boolean;
			abs: boolean;
			steering: b3WheeledVehicleSteering;
			wheels: b3WheeledVehicleWheelDef[];
		};
		refreshLive(): void;
		/** Turns the car toward the ground it will land on while it is in the air; before each step */
		level(dt: number): boolean;
		/** Fits the tires to the ground surface under each wheel; before each step */
		ground: WheeledVehicleGroundHandling;
		destroy(): void;
	};

	/**
	 * A car's meshes: the painted body with its cabin, bumpers and lamps, and a wheel for
	 * each wheel def. `tailLamp` is the shared material unless the car
	 * lights its own (the city's traffic brakes).
	 */
	function buildCarVisual(
		name: WheeledVehiclePresetName,
		halfExtents: b3Vec3,
		color: number,
		wheels: b3WheeledVehicleWheelDef[],
		tailLamp: THREE.Material = tail,
	) {
		const [hx, hy, hz] = halfExtents;
		const group = new THREE.Group();
		app.scene.add(group);
		const body = new THREE.Group();
		group.add(body);
		const paint = new THREE.MeshStandardMaterial({
			color,
			roughness: 0.35,
			metalness: 0.3,
		});
		const geometries: THREE.BufferGeometry[] = [];
		const tires: THREE.Material[] = [paint];
		const addBox = (
			w: number,
			h: number,
			d: number,
			x: number,
			y: number,
			z: number,
			m: THREE.Material,
		) => {
			const geometry = new THREE.BoxGeometry(w, h, d);
			geometries.push(geometry);
			const mesh = new THREE.Mesh(geometry, m);
			mesh.position.set(x, y, z);
			body.add(mesh);
			return mesh;
		};
		if (wheeledVehiclePresets[name].matrix?.car === 'gt86r') {
			// The GT-86R has a body of its own shape (vehicle-body-gt86r.ts)
			const built = buildGt86rBody({
				paint,
				glass,
				trim,
				lamp,
				tail: tailLamp,
				metal: rimMaterial,
			});
			body.add(built.group);
			geometries.push(...built.geometries);
			tires.push(...built.materials);
		} else if (wheeledVehiclePresets[name].matrix?.car === 'imprezza') {
			// So has the Imprezza (vehicle-body-imprezza.ts)
			const built = buildImprezzaBody({
				paint,
				glass,
				trim,
				lamp,
				tail: tailLamp,
				metal: rimMaterial,
			});
			body.add(built.group);
			geometries.push(...built.geometries);
			tires.push(...built.materials);
		} else if (wheeledVehiclePresets[name].matrix?.car === 'kart') {
			// So has the kart: a frame, a seat and a driver (vehicle-body-kart.ts)
			const built = buildKartBody({
				paint,
				glass,
				trim,
				lamp,
				tail: tailLamp,
				metal: rimMaterial,
			});
			body.add(built.group);
			geometries.push(...built.geometries);
			tires.push(...built.materials);
		} else {
			addBox(hx * 2, hy * 2, hz * 2, 0, 0, 0, paint);
			// The cabin the collision body has (see createWheeledVehicleChassis)
			const cabin = {
				...wheeledVehicleCabin,
				...wheeledVehiclePresets[name].cabin,
			};
			const cabinLength = hz * cabin.length;
			const cabinHeight = hy * cabin.height;
			addBox(
				hx * 2 * cabin.width,
				cabinHeight,
				cabinLength,
				0,
				hy + cabinHeight / 2,
				hz * cabin.center,
				glass,
			);
			addBox(
				hx * 1.6,
				0.05,
				cabinLength * 0.9,
				0,
				hy + cabinHeight + 0.025,
				hz * cabin.center,
				paint,
			);
			addBox(hx * 2.02, hy * 0.5, 0.12, 0, -hy * 0.35, hz + 0.02, trim);
			addBox(hx * 2.02, hy * 0.5, 0.12, 0, -hy * 0.35, -hz - 0.02, trim);
			for (const side of [-1, 1]) {
				addBox(0.3, 0.12, 0.05, side * hx * 0.7, hy * 0.35, hz + 0.01, lamp);
				addBox(
					0.3,
					0.12,
					0.05,
					side * hx * 0.7,
					hy * 0.35,
					-hz - 0.01,
					tailLamp,
				);
			}
		}

		const wheelVisuals: WheelVisual[] = [];
		for (const w of wheels) {
			const wheelGroup = new THREE.Group();
			const tire = new THREE.MeshStandardMaterial({
				color: 0x1c1c1c,
				roughness: 0.9,
			});
			tires.push(tire);
			const tireGeometry = new THREE.CylinderGeometry(
				w.radius,
				w.radius,
				w.width,
				28,
			);
			const tireMesh = new THREE.Mesh(tireGeometry, tire);
			tireMesh.rotation.z = Math.PI / 2;
			wheelGroup.add(tireMesh);
			const rimGeometry = new THREE.CylinderGeometry(
				w.radius * 0.62,
				w.radius * 0.62,
				w.width * 1.04,
				20,
			);
			const rim = new THREE.Mesh(rimGeometry, rimMaterial);
			rim.rotation.z = Math.PI / 2;
			wheelGroup.add(rim);
			const spokeGeometry = new THREE.BoxGeometry(
				w.width * 1.08,
				w.radius * 1.15,
				w.radius * 0.16,
			);
			geometries.push(tireGeometry, rimGeometry, spokeGeometry);
			for (let s = 0; s < 3; s++) {
				const spoke = new THREE.Mesh(spokeGeometry, trim);
				spoke.rotation.x = (s * Math.PI) / 3;
				wheelGroup.add(spoke);
			}
			group.add(wheelGroup);
			wheelVisuals.push({
				group: wheelGroup,
				tire,
				radius: w.radius,
				width: w.width,
				localY: 0,
				initialized: false,
			});
		}

		return {
			group,
			body,
			wheelVisuals,
			dispose() {
				app.scene.remove(group);
				for (const geometry of geometries) geometry.dispose();
				for (const material of tires) material.dispose();
			},
		};
	}

	/**
	 * Builds a car from a preset, a turbo type and a tire compound at a pose, with its visuals
	 * and settings panel
	 */
	function spawnCar(
		name: WheeledVehiclePresetName,
		turbo: WheeledVehicleTurboName,
		compound: WheeledVehicleTireCompoundName,
		color: number,
		position: b3Vec3,
		rotation: b3Quat = [0, 0, 0, 1],
	): Car {
		const preset = wheeledVehiclePresets[name];
		const halfExtents = preset.halfExtents;
		const bodyDef = b3.b3DefaultBodyDef();
		bodyDef.type = b3.b3BodyType.b3_dynamicBody;
		bodyDef.position = position;
		bodyDef.rotation = rotation;
		const chassis = b3.b3CreateBody(world, bodyDef);
		hidden.add(chassis.index1);

		const presetDef = () => {
			// Wheels never stand on a guardrail; the chassis still hits it
			const d = wheelsIgnoreRails(createPresetWheeledVehicleDef(b3, name));
			if (turbo !== 'none') applyTurbo(d, turbo);
			return compound === 'stock' ? d : applyTireCompound(d, compound);
		};
		const defaults: b3WheeledVehicleDef = presetDef();
		// The car's collision body: as wide as its tires, with cut corners and a cabin
		createWheeledVehicleChassis(b3, chassis, preset, { def: defaults });
		const def = presetDef();
		def.chassisId = chassis;
		const vehicle = b3.b3CreateWheeledVehicle(world, def);
		const wheelCount = b3.b3WheeledVehicle_GetWheelCount(vehicle);
		// Made before anything changes the wheels: it keeps the car's own, and the settings panel
		// edits those through it
		const ground = createGroundHandling(b3, vehicle);

		const live: Car['live'] = {
			maxRpm: defaults.engine.maxRpm,
			fullBoost: turboGain(defaults.turbo),
			supercharged: defaults.turbo.instantFraction >= 1,
			antiLag: defaults.turbo.antiLag,
			manual: false,
			tractionControl: false,
			abs: false,
			steering: defaults.steering,
			wheels: defaults.wheels.slice(0, wheelCount),
		};
		function refreshLive(): void {
			live.maxRpm = b3.b3WheeledVehicle_GetEngine(vehicle).maxRpm;
			const turbo = b3.b3WheeledVehicle_GetTurbo(vehicle);
			live.fullBoost = turboGain(turbo);
			live.supercharged = turbo.instantFraction >= 1;
			live.antiLag = turbo.antiLag;
			live.manual =
				b3.b3WheeledVehicle_GetTransmission(vehicle).mode.value ===
				b3.b3WheeledVehicleTransmissionMode.b3_wheeledVehicleTransmissionManual
					.value;
			const assists = b3.b3WheeledVehicle_GetAssists(vehicle);
			live.tractionControl = assists.tractionControl;
			live.abs = assists.abs;
			live.steering = b3.b3WheeledVehicle_GetSteering(vehicle);
			for (let i = 0; i < wheelCount; i++)
				live.wheels[i] = b3.b3WheeledVehicle_GetWheel(vehicle, i);
		}
		refreshLive();

		const settings = createWheeledVehicleSettings(
			app.gui,
			b3,
			vehicle,
			defaults,
			stateBuffer,
			{ getWheel: ground.getWheel, setWheel: ground.setWheel },
		);

		const visual = buildCarVisual(
			name,
			halfExtents,
			color,
			defaults.wheels.slice(0, wheelCount),
		);
		const { group, body, wheelVisuals } = visual;

		return {
			name,
			turbo,
			compound,
			chassis,
			vehicle,
			halfExtents,
			wheelCount,
			settings,
			group,
			body,
			wheelVisuals,
			lastMark: new Array(wheelCount).fill(null),
			live,
			refreshLive,
			level: createAirLeveling(b3, vehicle),
			ground,
			destroy() {
				settings.destroy();
				ground.destroy();
				// Destroying the chassis destroys the vehicle with it
				hidden.delete(chassis.index1);
				b3.b3DestroyBody(chassis);
				visual.dispose();
			},
		};
	}

	// ---- Skid marks: instanced quads dropped under sliding tires
	// Just above a paved track's road strip (drawn 5 cm up) or the bare ground elsewhere; the
	// polygon offset keeps them in front of what they lie on
	// (raceTrack is set inside buildRaceTrackTerrain, which TypeScript's narrowing cannot see)
	const markLift = (raceTrack as RaceTrack | null)?.road ? 0.07 : 0.02;
	const maxMarks = 3000;
	const marks = new THREE.InstancedMesh(
		new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
		new THREE.MeshBasicMaterial({
			color: 0x0b0b0b,
			transparent: true,
			opacity: 0.7,
			depthWrite: false,
			polygonOffset: true,
			polygonOffsetFactor: -4,
			polygonOffsetUnits: -4,
		}),
		maxMarks,
	);
	marks.count = 0;
	marks.frustumCulled = false;
	marks.renderOrder = 1;
	app.scene.add(marks);
	let markCursor = 0;
	const markMatrix = new THREE.Matrix4();
	const markQuat = new THREE.Quaternion();
	const markScale = new THREE.Vector3();
	const markPos = new THREE.Vector3();
	const up = new THREE.Vector3(0, 1, 0);
	const normal = new THREE.Vector3();
	const dir = new THREE.Vector3();
	const tangentQuat = new THREE.Quaternion();

	function addMark(
		lastMark: (THREE.Vector3 | null)[],
		i: number,
		point: THREE.Vector3,
		n: THREE.Vector3,
		width: number,
	): void {
		const last = lastMark[i];
		if (last === null || last.distanceTo(point) > 1.5) {
			lastMark[i] = point.clone();
			return;
		}
		const length = last.distanceTo(point);
		if (length < 0.25) return;
		dir.subVectors(point, last).normalize();
		markPos
			.addVectors(point, last)
			.multiplyScalar(0.5)
			.addScaledVector(n, markLift);
		markQuat.setFromUnitVectors(up, n);
		const localDir = dir.clone().applyQuaternion(markQuat.clone().invert());
		tangentQuat.setFromAxisAngle(up, Math.atan2(localDir.x, localDir.z));
		markQuat.multiply(tangentQuat);
		markScale.set(width, 1, length);
		markMatrix.compose(markPos, markQuat, markScale);
		marks.setMatrixAt(markCursor, markMatrix);
		markCursor = (markCursor + 1) % maxMarks;
		marks.count = Math.min(marks.count + 1, maxMarks);
		marks.instanceMatrix.needsUpdate = true;
		last.copy(point);
	}

	let car = spawnCar(
		options.preset,
		options.turbo ?? 'none',
		options.compound ?? 'stock',
		options.color,
		spawn,
		quatFromAxisAngle([0, 1, 0], spawnYaw),
	);

	// ---- The city's cars: the same meshes as the player's car, each with tail lamps of its own
	// that light while it brakes. They are interpolated between steps as the player's car is.
	// (cityTraffic is set inside buildCityTerrain, which TypeScript's narrowing cannot see)
	const traffic = cityTraffic as CityTraffic | null;
	type TrafficCar = {
		car: CityCar;
		group: THREE.Group;
		wheelVisuals: WheelVisual[];
		tail: THREE.MeshStandardMaterial;
		prevPos: THREE.Vector3;
		currPos: THREE.Vector3;
		prevQuat: THREE.Quaternion;
		currQuat: THREE.Quaternion;
		/** The chassis moved since its wheels were last posed: a parked car's stay as they are */
		moved: boolean;
	};
	const trafficBuffer = b3.createWheeledVehicleStateBuffer();
	const trafficPos: b3Vec3 = [0, 0, 0];
	const trafficQuat: b3Quat = [0, 0, 0, 1];
	const trafficInv = new THREE.Quaternion();
	const trafficCars: TrafficCar[] = (traffic?.cars ?? []).map((cityCar) => {
		const tailLamp = tail.clone();
		const visual = buildCarVisual(
			cityCar.name,
			cityCar.halfExtents,
			cityCar.color,
			cityCar.wheels,
			tailLamp,
		);
		return {
			car: cityCar,
			group: visual.group,
			wheelVisuals: visual.wheelVisuals,
			tail: tailLamp,
			prevPos: new THREE.Vector3(),
			currPos: new THREE.Vector3(),
			prevQuat: new THREE.Quaternion(),
			currQuat: new THREE.Quaternion(),
			moved: true,
		};
	});
	/** After a world step, or with `snap` after the cars were put somewhere else */
	function readTraffic(snap = false): void {
		for (const v of trafficCars) {
			v.prevPos.copy(v.currPos);
			v.prevQuat.copy(v.currQuat);
			b3.b3Body_GetTransform(trafficPos, trafficQuat, v.car.chassis);
			v.currPos.set(trafficPos[0], trafficPos[1], trafficPos[2]);
			v.currQuat.set(
				trafficQuat[0],
				trafficQuat[1],
				trafficQuat[2],
				trafficQuat[3],
			);
			if (snap) {
				v.prevPos.copy(v.currPos);
				v.prevQuat.copy(v.currQuat);
			}
			if (
				snap ||
				v.prevPos.distanceToSquared(v.currPos) > 1e-10 ||
				Math.abs(v.prevQuat.dot(v.currQuat)) < 1 - 1e-10
			)
				v.moved = true;
		}
	}
	readTraffic(true);
	function drawTraffic(alpha: number): void {
		for (const v of trafficCars) {
			v.group.position.lerpVectors(v.prevPos, v.currPos, alpha);
			v.group.quaternion.slerpQuaternions(v.prevQuat, v.currQuat, alpha);
			v.tail.emissiveIntensity = 0.15 + 2.3 * v.car.braking;
			if (!v.moved) continue;
			v.moved = false;
			b3.getWheeledVehicleStateData(trafficBuffer, v.car.vehicle);
			trafficInv.copy(v.currQuat).invert();
			for (let i = 0; i < v.wheelVisuals.length; i++) {
				b3.getWheeledVehicleWheelAt(wheelRecord, trafficBuffer, i);
				const p = wheelRecord.position;
				const q = wheelRecord.rotation;
				const wheel = v.wheelVisuals[i].group;
				wheel.position
					.set(p[0], p[1], p[2])
					.sub(v.currPos)
					.applyQuaternion(trafficInv);
				wheel.quaternion.set(q[0], q[1], q[2], q[3]).premultiply(trafficInv);
			}
		}
	}
	function resetCity(): void {
		traffic?.reset();
		readTraffic(true);
	}
	if (traffic) {
		const citySettings = { traffic: true, reset: resetCity };
		const folder = app.gui.addFolder('City');
		folder
			.add(citySettings, 'traffic')
			.name('traffic drives')
			.onChange((value: boolean) => traffic.setPaused(!value));
		folder.add(citySettings, 'reset').name('put the cars back (B)');
	}
	/** The player's chassis, for the traffic to keep its distance from */
	const trafficOthers: b3BodyId[] = [];

	// ---- Sound. Each car has its own engine voice, and its cylinder count sets the pitch.
	const engineFor = (name: WheeledVehiclePresetName) =>
		carEngines[wheeledVehiclePresets[name].matrix?.car ?? name] ??
		carEngines.sports;
	const cylindersFor = (name: WheeledVehiclePresetName) =>
		engineFor(name).cylinders;
	const audio = createWheeledVehicleAudio();
	audio.setCylinders(cylindersFor(options.preset));
	audio.setCarVoice(engineFor(options.preset).voice);
	audio.setTurbo(options.turbo ?? 'none');
	const soundSettings = { volume: audio.volume };
	let unmutedVolume = soundSettings.volume || 0.5;
	const volumeController = app.gui
		.add(soundSettings, 'volume', 0, 1, 0.05)
		.name('sound volume (N mutes)')
		.onChange((value: number) => audio.setVolume(value));
	addEngineVoicePicker(app.gui, audio);

	// The racing line on the race tracks, coloured ahead of the car for the speed it is doing
	// (racingLine is set inside buildRaceTrackTerrain, which TypeScript's narrowing cannot see)
	const lineArt = racingLine as RacingLineArt | null;
	const lineSettings = { visible: true };
	const lineController = lineArt
		? app.gui
				.add(lineSettings, 'visible')
				.name('racing line (L)')
				.onChange((value: boolean) => {
					lineArt.mesh.visible = value;
				})
		: null;
	function toggleRacingLine(): void {
		if (!lineArt) return;
		lineSettings.visible = !lineSettings.visible;
		lineArt.mesh.visible = lineSettings.visible;
		lineController?.updateDisplay();
	}
	const lineCar = {
		grip: 1,
		peakAngle: 0.1,
		slideSpeedGrip: 0,
		slideSpeedReference: 5,
		speedGrip: 0,
		speedGripReference: 10,
		wheelbase: 2.5,
		maxAngle: 0.6,
		speedReference: 0,
	};
	function updateRacingLine(): void {
		if (!lineArt || !lineSettings.visible) return;
		// The car as the settings panel has it now, so a change of tires or steering moves the
		// braking points
		const { wheels, steering } = car.live;
		const front = wheels[0];
		const rear = wheels[wheels.length - 1];
		lineCar.grip = front.tire.lateralPeakFriction;
		lineCar.peakAngle = front.tire.lateralPeakAngle;
		lineCar.slideSpeedGrip = front.tire.slideSpeedGrip ?? 0;
		lineCar.slideSpeedReference = front.tire.slideSpeedReference ?? 3;
		lineCar.speedGrip = front.tire.speedGrip ?? 0;
		lineCar.speedGripReference = front.tire.speedGripReference ?? 10;
		lineCar.wheelbase = Math.abs(front.position[2] - rear.position[2]) || 2.5;
		lineCar.maxAngle = steering.maxAngle;
		lineCar.speedReference = steering.speedReference;
		lineArt.update(lap.index, Math.abs(state.speed), lineCar);
	}
	function toggleMute(): void {
		if (soundSettings.volume > 0) unmutedVolume = soundSettings.volume;
		soundSettings.volume = soundSettings.volume > 0 ? 0 : unmutedVolume;
		audio.setVolume(soundSettings.volume);
		volumeController.updateDisplay();
	}

	// ---------------------------------------------------------------------------
	// Input
	// ---------------------------------------------------------------------------

	const keys = new Set<string>();
	// Keys the page must not scroll with: the arrows turn the camera, space is the handbrake
	const driveKeys = new Set([
		'ArrowUp',
		'ArrowDown',
		'ArrowLeft',
		'ArrowRight',
		'Space',
	]);
	window.addEventListener('keydown', (e) => {
		if (e.target instanceof HTMLInputElement) return;
		if (e.target instanceof HTMLSelectElement) return;
		if (driveKeys.has(e.code)) e.preventDefault();
		if (!e.repeat) onPress(e.code);
		keys.add(e.code);
	});
	window.addEventListener('keyup', (e) => keys.delete(e.code));
	window.addEventListener('blur', () => keys.clear());

	const isManual = () => car.live.manual;

	function setManual(manual: boolean): void {
		const transmission = b3.b3WheeledVehicle_GetTransmission(car.vehicle);
		transmission.mode = manual
			? b3.b3WheeledVehicleTransmissionMode.b3_wheeledVehicleTransmissionManual
			: b3.b3WheeledVehicleTransmissionMode.b3_wheeledVehicleTransmissionAuto;
		b3.b3WheeledVehicle_SetTransmission(car.vehicle, transmission);
		car.settings.sync();
		car.refreshLive();
	}

	function shift(delta: number): void {
		if (!isManual()) setManual(true);
		const gearCount = b3.b3WheeledVehicle_GetTransmission(
			car.vehicle,
		).gearCount;
		const gear = b3.b3WheeledVehicle_GetState(car.vehicle).gear;
		b3.b3WheeledVehicle_SetGear(
			car.vehicle,
			Math.min(Math.max(gear + delta, -1), gearCount),
		);
	}

	/** Yaw of the car's heading, 0 along +z */
	function carYaw(): number {
		const q = b3.b3Body_GetRotation([0, 0, 0, 1], car.chassis);
		const fx = 2 * (q[0] * q[2] + q[3] * q[1]);
		const fz = 1 - 2 * (q[0] * q[0] + q[1] * q[1]);
		return Math.atan2(fx, fz);
	}

	function clearTrail(): void {
		car.lastMark.fill(null);
		for (const w of car.wheelVisuals) w.initialized = false;
		readPose();
		prevPos.copy(currPos);
		prevQuat.copy(currQuat);
	}

	function resetCar(toSpawn: boolean): void {
		const p = b3.b3Body_GetPosition([0, 0, 0], car.chassis);
		const yaw = toSpawn ? spawnYaw : carYaw();
		if (toSpawn) resetLap();
		const position: b3Vec3 = toSpawn ? spawn : [p[0], p[1] + 1.5, p[2]];
		b3.b3WheeledVehicle_Reset(
			car.vehicle,
			position,
			quatFromAxisAngle([0, 1, 0], yaw),
		);
		clearTrail();
	}

	/**
	 * R, the touch ↻ and the gamepad's Y flip the car upright where it is; once a point to point
	 * run is over they take it back to the start, which touch has no other way to do
	 */
	function flipOrRestart(): void {
		resetCar(Boolean(raceTrack && !raceTrack.closed && lap.finished));
	}

	// Set once the whole panel is built, at the end of setup
	let urlSettings: UrlSettings | undefined;

	/**
	 * Replaces the car with another preset, turbo or tire compound, upright and at rest where the
	 * old one was
	 */
	function swapCar(
		name: WheeledVehiclePresetName,
		color: number,
		turbo: WheeledVehicleTurboName = car.turbo,
		compound: WheeledVehicleTireCompoundName = car.compound,
	): void {
		if (name === car.name && turbo === car.turbo && compound === car.compound)
			return;
		const p = b3.b3Body_GetPosition([0, 0, 0], car.chassis);
		const rotation = quatFromAxisAngle([0, 1, 0], carYaw());
		car.destroy();
		// Spawn at the start height above the ground under the old car, so quick swaps while it
		// is airborne do not stack it ever higher
		const ray = b3.b3World_CastRayClosest(
			world,
			[p[0], p[1] + 2, p[2]],
			[0, -60, 0],
			b3.b3DefaultQueryFilter(),
		);
		const groundY = ray.hit ? ray.point[1] : p[1];
		car = spawnCar(
			name,
			turbo,
			compound,
			color,
			[p[0], groundY + spawnClearance, p[2]],
			rotation,
		);
		audio.setCylinders(cylindersFor(name));
		audio.setCarVoice(engineFor(name).voice);
		audio.setTurbo(turbo);
		clearTrail();
		// The Vehicle folder is new, with the new preset's values: they are the start values now
		urlSettings?.reset('vehicle');
	}

	const pressHandlers = new Map<string, () => void>();
	function onPress(code: string): void {
		if (code === 'KeyE') shift(1);
		else if (code === 'KeyQ') shift(-1);
		else if (code === 'KeyM') setManual(!isManual());
		else if (code === 'KeyR') flipOrRestart();
		else if (code === 'KeyT') resetCar(true);
		else if (code === 'KeyN') toggleMute();
		else if (code === 'KeyL') toggleRacingLine();
		else if (code === 'KeyV') audio.blowOff(1);
		else if (code === 'KeyC') audio.flutter(1);
		else if (code === 'KeyB' && traffic) resetCity();
		else pressHandlers.get(code)?.();
	}

	const padPrev: boolean[] = [];
	function readInput() {
		const down = (...codes: string[]) =>
			codes.some((c) => keys.has(c)) ? 1 : 0;
		let throttle = down('KeyW', touchCodes.gas);
		let reverse = down('KeyS', touchCodes.brake);
		let steer = down('KeyD') - down('KeyA');
		let handbrake = down('Space', touchCodes.handbrake);
		if (touch.steering) steer = touch.steer;

		const pad = (navigator.getGamepads?.() ?? []).find((p) => p !== null);
		if (pad) {
			const axis = pad.axes[0] ?? 0;
			if (Math.abs(axis) > 0.08)
				steer = Math.sign(axis) * ((Math.abs(axis) - 0.08) / 0.92);
			throttle = Math.max(throttle, pad.buttons[7]?.value ?? 0);
			reverse = Math.max(reverse, pad.buttons[6]?.value ?? 0);
			handbrake = Math.max(
				handbrake,
				pad.buttons[0]?.pressed || pad.buttons[1]?.pressed ? 1 : 0,
			);
			const edge = (i: number, fn: () => void) => {
				const pressed = pad.buttons[i]?.pressed ?? false;
				if (pressed && !padPrev[i]) fn();
				padPrev[i] = pressed;
			};
			edge(5, () => shift(1));
			edge(4, () => shift(-1));
			edge(3, flipOrRestart);
		}

		if (isManual())
			return { forward: throttle, brake: reverse, steer, handbrake };
		return { forward: throttle - reverse, brake: 0, steer, handbrake };
	}

	/**
	 * Looking around: the arrow keys and the gamepad's right stick turn the camera about the
	 * car, -1 to 1 each way. `yaw` turns the view to the right, `pitch` raises the camera.
	 * Pressing the right stick puts it back behind the car.
	 */
	function readLook(): { yaw: number; pitch: number; recenter: boolean } {
		let yaw =
			(keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
		let pitch = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
		let recenter = false;
		const pad = (navigator.getGamepads?.() ?? []).find((p) => p !== null);
		if (pad) {
			const stick = (value: number) =>
				Math.abs(value) > 0.12
					? Math.sign(value) * ((Math.abs(value) - 0.12) / 0.88)
					: 0;
			yaw += stick(pad.axes[2] ?? 0);
			pitch -= stick(pad.axes[3] ?? 0);
			recenter = pad.buttons[11]?.pressed ?? false;
		}
		return {
			yaw: Math.max(-1, Math.min(1, yaw)),
			pitch: Math.max(-1, Math.min(1, pitch)),
			recenter,
		};
	}

	// ---------------------------------------------------------------------------
	// HUD
	// ---------------------------------------------------------------------------

	const controlsHelp =
		'W/S drive and brake · A/D steer · space handbrake · arrow keys or the right stick look around<br>' +
		'Q/E shift (manual) · M auto/manual · R flip upright · T back to start · N sound on/off · V/C blow-off/stutter · gamepad works too' +
		(lineArt
			? '<br>L racing line: blue flat out, yellow ease off, red brake'
			: '') +
		(traffic ? '<br>B puts the city cars back where they started' : '');
	const touchHelp =
		'Left pad steers, further out for more lock · ▲ gas · ▼ brake, hold to reverse · HB handbrake · ↻ flip upright';
	const info = document.createElement('div');
	info.className = 'overlay';
	let infoText = [
		wheeledVehiclePresets[options.preset].title,
		options.blurb,
		'',
	];
	let touchShown = false;
	// The mountain pass is traced from a CC-BY-4.0 model, which asks for this credit wherever it is shown
	const trackCredit =
		options.terrain === 'downhill' || options.terrain === 'uphill'
			? `<br><a href="${mountainCreditUrl}" target="_blank" rel="noopener" style="color:inherit;opacity:.6;pointer-events:auto">${mountainCredit}</a>`
			: '';
	function setInfo(title: string, blurb: string, extra = ''): void {
		infoText = [title, blurb, extra];
		// The extra line lists hotkeys, which a touch screen has no use for
		const help = touchShown ? touchHelp : controlsHelp + extra;
		info.innerHTML =
			`<b>${title}</b><br>${blurb}<br>` +
			`<span style="opacity:.75">${help}</span>${trackCredit}`;
	}
	document.body.appendChild(info);

	const touch = createTouchControls({
		keys,
		onPress,
		onShow: () => {
			touchShown = true;
			setInfo(infoText[0], infoText[1], infoText[2]);
			// On a phone the open panel covers most of the view; its title bar opens it again
			if (Math.min(innerWidth, innerHeight) < 600) app.gui.close();
		},
	});
	setInfo(infoText[0], infoText[1], infoText[2]);

	// The touch controls move and shrink the HUD through these variables, see example.css
	const hud = document.createElement('div');
	hud.style.cssText =
		'position:fixed;left:50%;bottom:var(--vehicle-hud-bottom,18px);transform:translateX(-50%) scale(var(--vehicle-hud-scale,1));' +
		'transform-origin:50% 100%;padding:8px 16px;border-radius:8px;' +
		'background:rgba(0,0,0,.55);color:#eee;font:600 14px ui-monospace,monospace;text-align:center;' +
		'pointer-events:none;user-select:none;min-width:260px';
	hud.innerHTML =
		'<div><span id="hud-speed" style="font-size:30px">0</span> km/h &nbsp; <span id="hud-gear" style="font-size:22px">N</span></div>' +
		'<div style="height:6px;background:#333;border-radius:3px;margin:6px 0;overflow:hidden">' +
		'<div id="hud-rpm" style="height:100%;width:0;background:#4d96ff"></div></div>' +
		'<div id="hud-flags" style="font-size:11px;opacity:.8"></div>' +
		'<div id="hud-lap" style="font-size:13px;margin-top:4px"></div>';
	document.body.appendChild(hud);
	const hudSpeed = hud.querySelector('#hud-speed') as HTMLElement;
	const hudGear = hud.querySelector('#hud-gear') as HTMLElement;
	const hudRpm = hud.querySelector('#hud-rpm') as HTMLElement;
	const hudFlags = hud.querySelector('#hud-flags') as HTMLElement;
	const hudLap = hud.querySelector('#hud-lap') as HTMLElement;

	// ---- Lap timer on the race tracks: progress along the centreline, counted in simulated
	// time so a slow frame rate does not change the lap time. A point to point track (downhill and
	// uphill) times one run instead: from the first metre past the start line to the finish line,
	// then holds the time until T takes the car back to the start.
	const lap = {
		index: 0,
		progress: 0,
		start: 0,
		last: 0,
		best: 0,
		count: 0,
		running: false,
		finished: false,
	};
	let simTime = 0;
	function resetLap(): void {
		if (!raceTrack) return;
		lap.index = Math.round(raceTrack.start.s) % raceTrack.centerline.length;
		lap.progress = 0;
		lap.start = simTime;
		lap.running = raceTrack.closed;
		lap.finished = false;
	}
	resetLap();
	function updateRun(track: RaceTrack): void {
		const line = track.centerline;
		const n = line.length;
		const clamp = (i: number) => Math.min(Math.max(i, 0), n - 1);
		let best = lap.index;
		let bestD = Number.POSITIVE_INFINITY;
		for (let k = -20; k <= 40; k++) {
			const p = line[clamp(lap.index + k)];
			const d = (p.x - currPos.x) ** 2 + (p.z - currPos.z) ** 2;
			if (d < bestD) {
				bestD = d;
				best = clamp(lap.index + k);
			}
		}
		if (bestD > 40 * 40) {
			const r = track.roadAt(currPos.x, currPos.z);
			if (r) best = Math.round(r.sample.s);
		}
		lap.index = best;
		if (lap.finished) return;
		const from = Math.round(track.start.s);
		if (!lap.running && best > from) {
			lap.running = true;
			lap.start = simTime;
		}
		if (lap.running && track.finish && best >= Math.round(track.finish.s)) {
			lap.running = false;
			lap.finished = true;
			lap.last = simTime - lap.start;
			lap.best = lap.best ? Math.min(lap.best, lap.last) : lap.last;
			lap.count++;
		}
	}
	function updateLap(): void {
		if (!raceTrack) return;
		if (!raceTrack.closed) {
			updateRun(raceTrack);
			return;
		}
		const line = raceTrack.centerline;
		const n = line.length;
		// The nearest centreline sample in a window around the last one
		let best = lap.index;
		let bestD = Number.POSITIVE_INFINITY;
		for (let k = -20; k <= 40; k++) {
			const p = line[(lap.index + k + n) % n];
			const d = (p.x - currPos.x) ** 2 + (p.z - currPos.z) ** 2;
			if (d < bestD) {
				bestD = d;
				best = lap.index + k;
			}
		}
		// Far off the track (after a reset elsewhere), look everywhere
		if (bestD > 40 * 40) {
			const r = raceTrack.roadAt(currPos.x, currPos.z);
			if (r)
				best =
					lap.index +
					((Math.round(r.sample.s) - lap.index + n * 1.5) % n) -
					n / 2;
		}
		lap.progress += best - lap.index;
		lap.index = ((Math.round(best) % n) + n) % n;
		if (lap.progress >= n) {
			lap.last = simTime - lap.start;
			lap.best = lap.best ? Math.min(lap.best, lap.last) : lap.last;
			lap.count++;
			lap.progress -= n;
			lap.start = simTime;
		}
	}
	const clock = (t: number) =>
		`${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

	/**
	 * The ground under the car, front wheels first, with its friction from the material the ground
	 * handling read on its last update: "gravel μ0.39", or "grass μ0.33 / asphalt μ0.60" astride
	 * two. Ground in no surface table shows its friction alone.
	 */
	function surfaceLabel(): string {
		const labels: string[] = [];
		const { surfaces, materials } = car.ground;
		for (let i = 0; i < surfaces.length; i++) {
			const name = surfaces[i];
			const friction = materials[i].friction;
			if (name === null && friction === 0) continue;
			const title =
				name === null
					? ''
					: name in groundSurfaces
						? `${groundSurfaces[name as WheeledVehicleGroundSurfaceName].title.toLowerCase()} `
						: `${name} `;
			const label = `${title}μ${friction.toFixed(2)}`;
			if (!labels.includes(label)) labels.push(label);
		}
		return labels.join(' / ');
	}

	function updateHud(): void {
		hudSpeed.textContent = Math.abs(state.speed * 3.6).toFixed(0);
		hudGear.textContent =
			state.gear < 0 ? 'R' : state.gear === 0 ? 'N' : String(state.gear);
		const rpm = Math.min(state.engineRpm / car.live.maxRpm, 1);
		hudRpm.style.width = `${(rpm * 100).toFixed(1)}%`;
		hudRpm.style.background = rpm > 0.9 ? '#ff6b6b' : '#4d96ff';
		const flags = [
			isManual() ? 'MANUAL' : 'AUTO',
			`${state.engineRpm.toFixed(0)} rpm`,
			car.live.fullBoost > 0
				? `boost ${formatBoost(state.boost, car.live.fullBoost)}`
				: '',
			// An assist that is on shows its name, and in capitals with a mark while it is
			// actually cutting torque (b3WheeledVehicleState isTractionControlActive, isAbsActive)
			car.live.tractionControl
				? state.isTractionControlActive
					? 'TC ●'
					: 'tc'
				: '',
			car.live.abs ? (state.isAbsActive ? 'ABS ●' : 'abs') : '',
			// A car whose grip depends on its tire temperatures shows them, front to rear
			car.live.wheels[0].tire.temperatureGrip > 0
				? `tires ${Array.from(wheelTemperatures.subarray(0, car.wheelCount), (t) => t.toFixed(0)).join(' ')} °C`
				: '',
			surfaceLabel(),
			state.isLaunching ? 'LAUNCH' : '',
			state.stuck ? (touchShown ? 'stuck: tap ↻' : 'stuck: press R') : '',
		];
		hudFlags.textContent = flags.filter(Boolean).join(' · ');
		if (raceTrack?.closed) {
			const parts = [`lap ${clock(simTime - lap.start)}`];
			if (lap.last) parts.push(`last ${clock(lap.last)}`);
			if (lap.best) parts.push(`best ${clock(lap.best)}`);
			hudLap.textContent = parts.join(' · ');
		} else if (raceTrack) {
			const parts = lap.finished
				? [`finish ${clock(lap.last)}`]
				: [`run ${clock(lap.running ? simTime - lap.start : 0)}`];
			if (lap.best) parts.push(`best ${clock(lap.best)}`);
			if (lap.finished)
				parts.push(touchShown ? '↻ back to start' : 'R: back to start');
			hudLap.textContent = parts.join(' · ');
		}
	}

	if (options.showcase) {
		addShowcase({
			gui: app.gui,
			b3,
			terrain: options.terrain,
			current: () => car,
			swap: (name, color, turbo, compound) =>
				swapCar(name, color, turbo, compound),
			setInfo,
			onPress: pressHandlers,
		});
	}

	// ---------------------------------------------------------------------------
	// Loop
	// ---------------------------------------------------------------------------

	const prevPos = new THREE.Vector3();
	const currPos = new THREE.Vector3();
	const prevQuat = new THREE.Quaternion();
	const currQuat = new THREE.Quaternion();
	const scratchPos: b3Vec3 = [0, 0, 0];
	const scratchQuat: b3Quat = [0, 0, 0, 1];
	const wheelLoads = new Float32Array(8);
	const wheelTemperatures = new Float32Array(8);
	// Every panel setting changed from the start goes into the URL, so the link can be shared.
	// The Preset folder writes its own keys (preset, terrain, turbo).
	urlSettings = syncSettingsWithUrl(app.gui, ['Preset', 'Stats']);

	function readPose(): void {
		b3.b3Body_GetTransform(scratchPos, scratchQuat, car.chassis);
		currPos.set(scratchPos[0], scratchPos[1], scratchPos[2]);
		currQuat.set(
			scratchQuat[0],
			scratchQuat[1],
			scratchQuat[2],
			scratchQuat[3],
		);
		b3.getWheeledVehicleStateData(stateBuffer, car.vehicle);
		b3.getWheeledVehicleStateAt(state, stateBuffer);
	}
	readPose();
	prevPos.copy(currPos);
	prevQuat.copy(currQuat);

	const renderPos = new THREE.Vector3();
	const renderQuat = new THREE.Quaternion();
	const invQuat = new THREE.Quaternion();
	const wheelPos = new THREE.Vector3();
	const wheelQuat = new THREE.Quaternion();
	const contact = new THREE.Vector3();
	const camPos = new THREE.Vector3(
		spawn[0] - 9 * Math.sin(spawnYaw),
		spawn[1] + 3,
		spawn[2] - 9 * Math.cos(spawnYaw),
	);
	const camTarget = new THREE.Vector3();
	// The camera's turn about the car from straight behind it (to the right is positive) and its
	// rise above the chase height, both in radians, and how long since they were last moved
	let orbitYaw = 0;
	let orbitPitch = 0;
	let lookIdle = 0;
	const forward = new THREE.Vector3();
	const slipColor = new THREE.Color();
	const tireBase = new THREE.Color(0x1c1c1c);
	const tireHot = new THREE.Color(0xff5a1f);

	let accumulator = 0;
	let telemetryTimer = 0;
	const limitSteer = createSteeringLimiter(b3);
	const smoothSteer = createSteeringSmoother();

	app.onFrame((dt) => {
		accumulator += dt;
		const input = readInput();
		app.step(() => {
			let steps = 0;
			while (accumulator >= STEP && steps < 4) {
				prevPos.copy(currPos);
				prevQuat.copy(currQuat);
				// The brake pedal, or S in the automatic mode where it brakes while moving forward
				const braking = Math.max(input.brake, -input.forward, 0);
				// The key or stick eased in first, then capped at the front tires' grip
				const eased = car.settings.aids.steeringSmooth
					? smoothSteer(input.steer, STEP)
					: input.steer;
				const steer = car.settings.aids.steeringLimit
					? limitSteer(
							car.chassis,
							car.live.steering,
							// The wheels as the ground under them has them: a loose surface
							// peaks at a larger slip angle
							car.ground.wheels,
							eased,
							braking,
						)
					: eased;
				b3.b3WheeledVehicle_SetInput(car.vehicle, { ...input, steer });
				if (car.settings.aids.airLeveling) car.level(STEP);
				car.ground.update();
				if (traffic) {
					trafficOthers[0] = car.chassis;
					traffic.step(STEP, trafficOthers);
				}
				b3.b3World_Step(world, STEP, SUBSTEPS);
				simTime += STEP;
				readPose();
				readTraffic();
				updateLap();
				accumulator -= STEP;
				steps++;
			}
			// Drop the backlog only when the catch-up cap left a whole step unsimulated
			if (accumulator >= STEP) accumulator = 0;
		});
		if (currPos.y < -30) resetCar(true);
		updateRacingLine();

		const alpha = accumulator / STEP;
		renderPos.lerpVectors(prevPos, currPos, alpha);
		renderQuat.slerpQuaternions(prevQuat, currQuat, alpha);
		car.group.position.copy(renderPos);
		car.group.quaternion.copy(renderQuat);
		drawTraffic(alpha);

		// Wheels in chassis space, with the suspension travel smoothed so debris does not
		// make them jitter
		invQuat.copy(currQuat).invert();
		const smoothing = 1 - Math.exp(-dt * 35);
		let skid = 0;
		let compression = 0;
		for (let i = 0; i < car.wheelCount; i++) {
			b3.getWheeledVehicleWheelAt(wheelRecord, stateBuffer, i);
			const visual = car.wheelVisuals[i];
			const p = wheelRecord.position;
			const q = wheelRecord.rotation;
			wheelPos.set(p[0], p[1], p[2]).sub(currPos).applyQuaternion(invQuat);
			wheelQuat.set(q[0], q[1], q[2], q[3]).premultiply(invQuat);
			if (!visual.initialized) {
				visual.localY = wheelPos.y;
				visual.initialized = true;
			}
			visual.localY += (wheelPos.y - visual.localY) * smoothing;
			visual.group.position.set(wheelPos.x, visual.localY, wheelPos.z);
			wheelLoads[i] = wheelRecord.hasContact ? wheelRecord.load : 0;
			wheelTemperatures[i] = wheelRecord.temperature;
			visual.group.quaternion.copy(wheelQuat);

			const wheelDef = car.ground.wheels[i];
			visual.group.scale.set(
				wheelDef.width / visual.width,
				wheelDef.radius / visual.radius,
				wheelDef.radius / visual.radius,
			);
			const slide = wheelRecord.hasContact
				? Math.max(
						Math.abs(wheelRecord.slipRatio) /
							Math.max(wheelDef.tire.longitudinalSlideSlip, 1e-3),
						Math.abs(wheelRecord.slipAngle) /
							Math.max(wheelDef.tire.lateralSlideAngle, 1e-3),
					)
				: 0;
			const heat = Math.min(Math.max((slide - 0.35) / 0.65, 0), 1);
			skid = Math.max(skid, heat);
			if (wheelRecord.hasContact)
				compression = Math.max(compression, wheelRecord.compression);
			slipColor.copy(tireBase).lerp(tireHot, heat);
			visual.tire.color.copy(slipColor);
			if (wheelRecord.hasContact && heat > 0.2 && Math.abs(state.speed) > 1) {
				const c = wheelRecord.contactPoint;
				const n = wheelRecord.contactNormal;
				contact.set(c[0], c[1], c[2]);
				normal.set(n[0], n[1], n[2]);
				addMark(car.lastMark, i, contact, normal, wheelDef.width);
			} else {
				car.lastMark[i] = null;
			}
		}

		// Chase camera behind the car, flattened to the horizon
		const [, hy, hz] = car.halfExtents;
		const camDistance = hz * 2 + 2.2;
		const camHeight = hy + (car.name === 'offroad' ? 2.1 : 1.5);
		forward.set(0, 0, 1).applyQuaternion(renderQuat);
		forward.y = 0;
		if (forward.lengthSq() < 1e-4) forward.set(0, 0, 1);
		forward.normalize();

		// Looking around turns the camera about the car. Left alone for a moment with the car
		// moving, it swings back behind it; standing still it stays, to look the car over.
		const look = readLook();
		if (look.recenter) {
			orbitYaw = 0;
			orbitPitch = 0;
		} else if (look.yaw !== 0 || look.pitch !== 0) {
			lookIdle = 0;
			orbitYaw += look.yaw * 2.2 * dt;
			orbitPitch += look.pitch * 1.2 * dt;
		} else {
			lookIdle += dt;
			if (lookIdle > 1.5 && Math.abs(state.speed) > 3) {
				const back = 1 - Math.exp(-dt * 3);
				orbitYaw -= orbitYaw * back;
				orbitPitch -= orbitPitch * back;
			}
		}
		// Keep the turn within half a circle either way, so it swings back the short way round
		if (orbitYaw > Math.PI) orbitYaw -= 2 * Math.PI;
		if (orbitYaw < -Math.PI) orbitYaw += 2 * Math.PI;
		const lookHeight = 0.8;
		const reach = Math.hypot(camDistance, camHeight - lookHeight);
		const chaseRise = Math.atan2(camHeight - lookHeight, camDistance);
		// From just above the road to nearly overhead
		orbitPitch =
			Math.max(0.03, Math.min(1.45, chaseRise + orbitPitch)) - chaseRise;
		const rise = chaseRise + orbitPitch;
		// The way the camera faces, level: the car's heading turned by the orbit (left is +x)
		const cos = Math.cos(orbitYaw);
		const sin = Math.sin(orbitYaw);
		const faceX = forward.x * cos - forward.z * sin;
		const faceZ = forward.x * sin + forward.z * cos;
		forward.set(faceX, 0, faceZ);

		const desired = new THREE.Vector3()
			.copy(renderPos)
			.addScaledVector(forward, -reach * Math.cos(rise))
			.add(new THREE.Vector3(0, lookHeight + reach * Math.sin(rise), 0));
		camPos.lerp(desired, 1 - Math.exp(-dt * 6));
		camTarget
			.copy(renderPos)
			.add(new THREE.Vector3(0, lookHeight, 0))
			.addScaledVector(forward, 2 * Math.cos(rise));
		app.camera.position.copy(camPos);
		app.controls.target.copy(camTarget);
		app.camera.lookAt(camTarget);

		const sound = {
			engineRpm: state.engineRpm,
			throttle: state.throttle,
			speed: state.speed,
			skid,
			compression,
			boost: car.live.fullBoost > 0 ? state.boost / car.live.fullBoost : 0,
			supercharged: car.live.supercharged,
			antiLag: car.live.fullBoost > 0 && car.live.antiLag,
		};
		audio.update(sound, dt);

		// Opt-in readout for scripted test drives: a page script that sets
		// window.vehicleTelemetry = {} gets the car's sound inputs, pose (position, rotation
		// as a quaternion and yaw) and wheel loads (N) every frame
		const telemetry = (window as { vehicleTelemetry?: object })
			.vehicleTelemetry;
		if (telemetry) {
			Object.assign(telemetry, sound, {
				preset: car.name,
				cylinders: cylindersFor(car.name),
				position: [currPos.x, currPos.y, currPos.z],
				rotation: [currQuat.x, currQuat.y, currQuat.z, currQuat.w],
				yaw: carYaw(),
				loads: Array.from(wheelLoads.subarray(0, car.wheelCount)),
			});
		}

		worldRenderer.update();
		updateHud();
		telemetryTimer += dt;
		if (telemetryTimer > 0.1) {
			telemetryTimer = 0;
			car.settings.update();
			car.refreshLive();
		}
	});
	app.start();
}
