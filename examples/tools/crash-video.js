// Before and after, side by side: the same car hits the same thing on a plain chassis box (as the
// examples built it before) and on the collision body of box3d.js/wheeled-vehicles. Not an
// example: a scene for examples/scripts/crash-video.mjs, which steps it frame by frame and
// encodes a video. window.crashVideo.advance() draws the next frame and returns false at the end.

import Box3D from 'box3d.js/inline';
import { createWheeledVehicleChassis, wheeledVehicleCabin, wheeledVehiclePresets } from 'box3d.js/wheeled-vehicles';
import * as THREE from 'three';

const b3 = await Box3D();
const WIDTH = 1280;
const HEIGHT = 720;
const dt = 1 / 60;
const toDeg = 180 / Math.PI;
const carName = 'sports-50-rwd';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(WIDTH, HEIGHT);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setScissorTest(true);
document.body.prepend(renderer.domElement);
const camera = new THREE.PerspectiveCamera(38, WIDTH / 2 / HEIGHT, 0.1, 400);

const paper = 0xece7dc;
const materials = {
	ground: new THREE.MeshStandardMaterial({ color: 0xded7c8, roughness: 1 }),
	wall: new THREE.MeshStandardMaterial({ color: 0xe07a5f, roughness: 0.9 }),
	glass: new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.3, metalness: 0.4 }),
	tire: new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.9 }),
	rim: new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.3, metalness: 0.8 }),
	trim: new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.8 }),
};
const paints = [0xd1495b, 0x3d7ea6];

const yawQuat = (yaw) => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];

/** One half of the picture: a world, its scene, and the cars in it */
function createSide(after) {
	const worldDef = b3.b3DefaultWorldDef();
	worldDef.gravity = [0, -9.81, 0];
	const world = b3.b3CreateWorld(worldDef);
	const scene = new THREE.Scene();
	scene.background = new THREE.Color(paper);
	scene.fog = new THREE.Fog(paper, 60, 160);
	scene.add(new THREE.HemisphereLight(0xffffff, 0xb9ad98, 1.6));
	const sun = new THREE.DirectionalLight(0xffffff, 2.4);
	sun.castShadow = true;
	sun.shadow.mapSize.set(2048, 2048);
	sun.shadow.camera.left = -30;
	sun.shadow.camera.right = 30;
	sun.shadow.camera.top = 30;
	sun.shadow.camera.bottom = -30;
	sun.shadow.camera.far = 120;
	sun.shadow.camera.updateProjectionMatrix();
	scene.add(sun, sun.target);

	const groundDef = b3.b3DefaultBodyDef();
	groundDef.position = [0, -1, 0];
	b3.b3CreateBoxShape(b3.b3CreateBody(world, groundDef), b3.b3DefaultShapeDef(), 2000, 1, 2000);
	const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), materials.ground);
	ground.rotation.x = -Math.PI / 2;
	ground.receiveShadow = true;
	scene.add(ground);
	const grid = new THREE.GridHelper(400, 200, 0xc9c0ae, 0xd2cab9);
	grid.position.y = 0.01;
	scene.add(grid);

	const cars = [];
	const side = {
		after,
		world,
		scene,
		sun,
		cars,
		wall(center, half) {
			const bodyDef = b3.b3DefaultBodyDef();
			bodyDef.position = center;
			b3.b3CreateBoxShape(b3.b3CreateBody(world, bodyDef), b3.b3DefaultShapeDef(), ...half);
			const mesh = new THREE.Mesh(new THREE.BoxGeometry(half[0] * 2, half[1] * 2, half[2] * 2), materials.wall);
			mesh.position.set(...center);
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			scene.add(mesh);
		},
		/** A car on the ground at [x, z], facing `yaw` and moving at `speed` (m/s) */
		car(name, x, z, yaw, speed, paint) {
			const preset = wheeledVehiclePresets[name];
			const [hx, hy, hz] = preset.halfExtents;
			const def = preset.apply(b3.b3DefaultWheeledVehicleDef());
			const bodyDef = b3.b3DefaultBodyDef();
			bodyDef.type = b3.b3BodyType.b3_dynamicBody;
			bodyDef.position = [x, rideHeight(name), z];
			bodyDef.rotation = yawQuat(yaw);
			bodyDef.linearVelocity = [Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed];
			const chassis = b3.b3CreateBody(world, bodyDef);
			// Before: the box of the painted body with the default material. After: the car's body.
			if (after) createWheeledVehicleChassis(b3, chassis, preset, { def });
			else b3.b3CreateBoxShape(chassis, b3.b3DefaultShapeDef(), hx, hy, hz);
			def.chassisId = chassis;
			const vehicle = b3.b3CreateWheeledVehicle(world, def);

			const group = new THREE.Group();
			const body = new THREE.MeshStandardMaterial({ color: paint, roughness: 0.35, metalness: 0.3 });
			const add = (w, h, d, px, py, pz, material) => {
				const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
				mesh.position.set(px, py, pz);
				mesh.castShadow = true;
				group.add(mesh);
			};
			add(hx * 2, hy * 2, hz * 2, 0, 0, 0, body);
			// The cabin the collision body has
			const cabin = { ...wheeledVehicleCabin, ...preset.cabin };
			const cabinHeight = hy * cabin.height;
			add(hx * 2 * cabin.width, cabinHeight, hz * cabin.length, 0, hy + cabinHeight / 2, hz * cabin.center, materials.glass);
			add(hx * 1.6, 0.05, hz * cabin.length * 0.9, 0, hy + cabinHeight + 0.025, hz * cabin.center, body);
			add(hx * 2.02, hy * 0.5, 0.12, 0, -hy * 0.35, hz + 0.02, materials.trim);
			add(hx * 2.02, hy * 0.5, 0.12, 0, -hy * 0.35, -hz - 0.02, materials.trim);
			scene.add(group);
			const wheels = def.wheels.slice(0, def.wheelCount).map((wheel) => {
				const tire = new THREE.CylinderGeometry(wheel.radius, wheel.radius, wheel.width, 24).rotateZ(Math.PI / 2);
				const mesh = new THREE.Mesh(tire, materials.tire);
				mesh.castShadow = true;
				const rim = new THREE.CylinderGeometry(wheel.radius * 0.62, wheel.radius * 0.62, wheel.width * 1.04, 16).rotateZ(Math.PI / 2);
				mesh.add(new THREE.Mesh(rim, materials.rim));
				const spoke = new THREE.Mesh(new THREE.BoxGeometry(wheel.width * 1.08, wheel.radius * 1.15, wheel.radius * 0.16), materials.trim);
				mesh.add(spoke);
				scene.add(mesh);
				return mesh;
			});
			const car = { vehicle, chassis, group, wheels, speed, hit: false, last: [0, 0, 0], position: new THREE.Vector3(x, 0.6, z), drive: speed > 0 };
			b3.b3Body_GetLinearVelocity(car.last, chassis);
			cars.push(car);
			return car;
		},
		step() {
			for (const car of cars) {
				// Enough throttle to hold the speed until the hit, then nothing
				let forward = 0;
				if (car.drive && !car.hit) {
					const now = b3.b3WheeledVehicle_GetState(car.vehicle).speed;
					forward = Math.max(0, Math.min(1, (car.speed - now) * 0.5 + 0.15));
				}
				b3.b3WheeledVehicle_SetInput(car.vehicle, { forward, brake: 0, steer: 0, handbrake: 0 });
			}
			b3.b3World_Step(world, dt, 4);
			const v = [0, 0, 0];
			for (const car of cars) {
				b3.b3Body_GetLinearVelocity(v, car.chassis);
				if (Math.hypot(v[0] - car.last[0], v[1] - car.last[1], v[2] - car.last[2]) > 1.2) car.hit = true;
				car.last = [...v];
			}
		},
		pose() {
			const p = [0, 0, 0];
			const q = [0, 0, 0, 1];
			for (const car of cars) {
				b3.b3Body_GetTransform(p, q, car.chassis);
				car.group.position.set(p[0], p[1], p[2]);
				car.group.quaternion.set(q[0], q[1], q[2], q[3]);
				car.position.copy(car.group.position);
				car.wheels.forEach((mesh, i) => {
					b3.b3WheeledVehicle_GetWheelTransform(p, q, car.vehicle, i);
					mesh.position.set(p[0], p[1], p[2]);
					mesh.quaternion.set(q[0], q[1], q[2], q[3]);
				});
			}
		},
		destroy() {
			b3.b3DestroyWorld(world);
			// The scene's own geometries, the cars' paints and the shadow map; the shared materials stay
			const shared = new Set(Object.values(materials));
			scene.traverse((object) => {
				object.geometry?.dispose();
				if (object.material && !shared.has(object.material)) object.material.dispose();
			});
			sun.shadow.map?.dispose();
		},
	};
	return side;
}

/** Chassis height of a preset standing on flat ground (m) */
const rideHeights = new Map();
function rideHeight(name) {
	if (rideHeights.has(name)) return rideHeights.get(name);
	const worldDef = b3.b3DefaultWorldDef();
	worldDef.gravity = [0, -9.81, 0];
	const world = b3.b3CreateWorld(worldDef);
	const groundDef = b3.b3DefaultBodyDef();
	groundDef.position = [0, -1, 0];
	b3.b3CreateBoxShape(b3.b3CreateBody(world, groundDef), b3.b3DefaultShapeDef(), 50, 1, 50);
	const preset = wheeledVehiclePresets[name];
	const bodyDef = b3.b3DefaultBodyDef();
	bodyDef.type = b3.b3BodyType.b3_dynamicBody;
	bodyDef.position = [0, 1, 0];
	const chassis = b3.b3CreateBody(world, bodyDef);
	b3.b3CreateBoxShape(chassis, b3.b3DefaultShapeDef(), ...preset.halfExtents);
	const def = preset.apply(b3.b3DefaultWheeledVehicleDef());
	def.chassisId = chassis;
	const vehicle = b3.b3CreateWheeledVehicle(world, def);
	b3.b3WheeledVehicle_SetInput(vehicle, { forward: 0, brake: 0, steer: 0, handbrake: 1 });
	for (let i = 0; i < 180; i++) b3.b3World_Step(world, dt, 4);
	const height = b3.b3Body_GetPosition([0, 0, 0], chassis)[1];
	b3.b3DestroyWorld(world);
	rideHeights.set(name, height);
	return height;
}

const [hx, , hz] = wheeledVehiclePresets[carName].halfExtents;
// Seconds of driving before the hit
const RUN = 1.3;

/**
 * The clips. `build(side)` places the wall or the other car and returns the car to watch.
 * With `follow` the camera looks at the car plus `look` (the point between the side's cars with
 * 'both') from `eye` away from that point. Without it, `eye` and `look` are places in the world.
 */
const clips = [
	{
		title: 'Brushing a wall at 100 km/h, 15°',
		note: 'the wheels stand outside the old box, and a wheel that overlaps a wall is thrown upward',
		build(side) {
			const speed = 100 / 3.6;
			const angle = 15 / toDeg;
			side.wall([0.5, 1.5, 60], [0.5, 1.5, 120]);
			const reach = hz * Math.sin(angle) + (hx + 0.25) * Math.cos(angle);
			return side.car(carName, -reach - 0.2 - speed * RUN * Math.sin(angle), -speed * RUN * Math.cos(angle), angle, speed, paints[0]);
		},
		follow: true,
		eye: [-7.5, 3.2, 11],
		look: [0, 0.4, 2],
		length: 4.2,
	},
	{
		title: 'Into a wall head on at 50 km/h',
		note: 'before: stopped within one step. After: the nose gives way for 67 ms at 26 g and the car comes back',
		build(side) {
			const speed = 50 / 3.6;
			side.wall([0, 1.5, 0.75], [9, 1.5, 0.75]);
			return side.car(carName, 0, -hz - 0.3 - speed * RUN, 0, speed, paints[0]);
		},
		follow: false,
		eye: [-11.5, 2.6, -1.8],
		look: [0, 0.75, -1.5],
		length: 4,
	},
	{
		title: 'A wall at 45°, 60 km/h',
		note: 'before: the corner of the box holds on to the wall and the car pivots into it',
		build(side) {
			const speed = 60 / 3.6;
			const angle = 45 / toDeg;
			side.wall([0.5, 1.5, 30], [0.5, 1.5, 60]);
			const reach = hz * Math.sin(angle) + (hx + 0.25) * Math.cos(angle);
			return side.car(carName, -reach - 0.2 - speed * RUN * Math.sin(angle), -speed * RUN * Math.cos(angle), angle, speed, paints[0]);
		},
		follow: true,
		eye: [-9, 4.2, 9],
		look: [0, 0.4, 1],
		length: 4.4,
	},
	{
		title: 'Hit in the rear quarter at 60 km/h',
		note: 'before: the wheels of one car end up in the body of the other, and it is thrown up',
		build(side) {
			const speed = 60 / 3.6;
			// The other car stands across the road, its tail toward -x
			side.car(carName, hz * 0.75, 0, Math.PI / 2, 0, paints[1]);
			return side.car(carName, 0, -hx - hz - 0.4 - speed * RUN, 0, speed, paints[0]);
		},
		// Between the two cars, and the readout is the car that was hit
		follow: 'both',
		readHit: true,
		eye: [9, 6, -10],
		look: [0, 0.5, 0.5],
		length: 4.4,
	},
];

const titleElement = document.getElementById('title');
const readouts = [document.getElementById('readBefore'), document.getElementById('readAfter')];

// Which sim steps are drawn: every other one (real time at 30 frames a second), and every one
// from just before the hit until 1.3 s after it (half speed)
function schedule(clip) {
	const steps = [];
	const total = Math.round(clip.length / dt);
	const slowFrom = Math.round((RUN - 0.2) / dt);
	const slowTo = Math.round((RUN + 1.3) / dt);
	for (let i = 1; i <= total; i++) {
		if ((i >= slowFrom && i <= slowTo) || i % 2 === 0) steps.push({ step: i, slow: i >= slowFrom && i <= slowTo });
	}
	return steps;
}

const frames = [];
clips.forEach((clip, index) => {
	for (const entry of schedule(clip)) frames.push({ clip: index, ...entry });
	// Hold the last frame for half a second
	const last = frames[frames.length - 1];
	for (let i = 0; i < 15; i++) frames.push({ ...last, slow: false });
});

let current = -1;
let sides = [];
let watched = [];
let stepped = 0;
let cursor = 0;
const eye = new THREE.Vector3();
const target = new THREE.Vector3();

function start(index) {
	for (const side of sides) side.destroy();
	sides = [createSide(false), createSide(true)];
	watched = sides.map((side) => clips[index].build(side));
	stepped = 0;
	current = index;
	const clip = clips[index];
	titleElement.innerHTML = `${clip.title}<small>${clip.note}</small>`;
}

function draw(frame) {
	const clip = clips[frame.clip];
	sides.forEach((side, i) => {
		side.pose();
		let car = watched[i];
		if (clip.follow === 'both') {
			const other = side.cars[0];
			target.set((car.position.x + other.position.x) / 2 + clip.look[0], clip.look[1], (car.position.z + other.position.z) / 2 + clip.look[2]);
		} else if (clip.follow) target.set(car.position.x + clip.look[0], clip.look[1], car.position.z + clip.look[2]);
		else target.set(...clip.look);
		if (clip.readHit) car = side.cars[0];
		if (clip.follow) eye.set(target.x + clip.eye[0], clip.eye[1], target.z + clip.eye[2]);
		else eye.set(...clip.eye);
		camera.position.copy(eye);
		camera.lookAt(target);
		side.sun.position.set(target.x - 14, 30, target.z - 10);
		side.sun.target.position.copy(target);
		side.sun.target.updateMatrixWorld();
		renderer.setViewport(i * (WIDTH / 2), 0, WIDTH / 2, HEIGHT);
		renderer.setScissor(i * (WIDTH / 2), 0, WIDTH / 2, HEIGHT);
		renderer.render(side.scene, camera);

		const v = [0, 0, 0];
		const q = [0, 0, 0, 1];
		const p = [0, 0, 0];
		b3.b3Body_GetLinearVelocity(v, car.chassis);
		b3.b3Body_GetTransform(p, q, car.chassis);
		const tilt = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * (q[0] * q[0] + q[2] * q[2])))) * toDeg;
		const lift = Math.max(p[1] - rideHeight(carName), 0) * 100;
		readouts[i].textContent = `${(Math.hypot(v[0], v[2]) * 3.6).toFixed(0).padStart(3)} km/h   tilt ${tilt.toFixed(0).padStart(2)}°   ${lift.toFixed(0).padStart(3)} cm up${frame.slow ? '   ½ speed' : ''}`;
	});
}

window.crashVideo = {
	frames: frames.length,
	width: WIDTH,
	height: HEIGHT,
	/** Draws the next frame. False once the last one has been drawn. */
	advance() {
		if (cursor >= frames.length) return false;
		const frame = frames[cursor++];
		if (frame.clip !== current) start(frame.clip);
		while (stepped < frame.step) {
			for (const side of sides) side.step();
			stepped++;
		}
		draw(frame);
		return true;
	},
};
