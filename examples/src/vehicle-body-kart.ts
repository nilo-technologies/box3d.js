// A low poly go kart for the vehicle showcase: a tube frame a hand's width off the road, a
// floor tray, a seat, a steering wheel on its column, a nose, side pods and bumpers, an engine
// beside the seat, and a driver. It is built from boxes, cylinders and one sphere around the
// chassis origin, in the proportions of a racing kart (1040 mm wheelbase, 1.4 m wide over the
// rear tires, 1.8 m long). The wheels are the demo's own. Visual only: the collision shape is
// the preset's (see createWheeledVehicleChassis).

import * as THREE from 'three';
import type { CarBody, CarBodyMaterials } from './vehicle-body-gt86r';

type Point = [number, number, number];

/**
 * Builds the kart around the chassis origin. `ground` is the height of the road under the
 * settled kart, in the chassis frame (about -0.2 on the kart preset).
 */
export function buildKartBody(
	source: CarBodyMaterials,
	ground = -0.2,
): CarBody {
	const group = new THREE.Group();
	const geometries: THREE.BufferGeometry[] = [];
	const suit = new THREE.MeshStandardMaterial({
		color: 0x20242c,
		roughness: 0.8,
	});
	const helmet = new THREE.MeshStandardMaterial({
		color: 0xf2f2ee,
		roughness: 0.3,
		metalness: 0.1,
	});
	const materials: THREE.Material[] = [suit, helmet];

	const add = (
		geometry: THREE.BufferGeometry,
		material: THREE.Material,
		position: Point,
	) => {
		geometries.push(geometry);
		const mesh = new THREE.Mesh(geometry, material);
		mesh.position.set(...position);
		group.add(mesh);
		return mesh;
	};
	const box = (
		size: Point,
		position: Point,
		material: THREE.Material,
		pitch = 0,
	) => {
		const mesh = add(new THREE.BoxGeometry(...size), material, position);
		mesh.rotation.x = pitch;
		return mesh;
	};
	// A bar of square section from one point to another: frame tubes, arms and legs
	const forward = new THREE.Vector3(0, 0, 1);
	const bar = (
		from: Point,
		to: Point,
		thickness: number,
		material: THREE.Material,
	) => {
		const a = new THREE.Vector3(...from);
		const b = new THREE.Vector3(...to);
		const length = a.distanceTo(b);
		const mesh = add(
			new THREE.BoxGeometry(thickness, thickness, length),
			material,
			[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
		);
		mesh.quaternion.setFromUnitVectors(forward, b.sub(a).normalize());
		return mesh;
	};

	// Heights are from the road up, so the kart sits right whatever the ride height
	const y = (above: number) => ground + above;
	const frontAxle = 0.52;
	const rearAxle = -0.52;
	const hub = y(0.135);

	// The frame: two rails, cross members, the front axle beam and the rear axle
	for (const side of [1, -1]) {
		bar(
			[side * 0.2, y(0.06), rearAxle - 0.12],
			[side * 0.26, y(0.06), frontAxle + 0.08],
			0.03,
			source.metal,
		);
		// The stub axle arms out to the front wheels
		bar(
			[side * 0.26, y(0.08), frontAxle],
			[side * 0.5, hub, frontAxle],
			0.03,
			source.metal,
		);
	}
	for (const z of [rearAxle - 0.1, -0.05, frontAxle + 0.06]) {
		bar([-0.26, y(0.06), z], [0.26, y(0.06), z], 0.03, source.metal);
	}
	const axle = add(
		new THREE.CylinderGeometry(0.02, 0.02, 1.0, 10),
		source.metal,
		[0, hub, rearAxle],
	);
	axle.rotation.z = Math.PI / 2;

	// The floor tray under the driver's legs
	box([0.46, 0.012, 0.52], [0, y(0.05), 0.3], source.trim);

	// Bodywork, in the kart's color: the nose, the panel in front of the wheel and the side pods
	box([0.62, 0.11, 0.2], [0, y(0.12), frontAxle + 0.28], source.paint, -0.12);
	box([0.3, 0.07, 0.14], [0, y(0.19), frontAxle + 0.2], source.paint, -0.5);
	box([0.3, 0.26, 0.03], [0, y(0.41), 0.34], source.paint, -0.55);
	for (const side of [1, -1]) {
		box([0.14, 0.13, 0.6], [side * 0.49, y(0.13), 0.0], source.paint);
		// The bar that carries the pod
		bar(
			[side * 0.24, y(0.07), 0.0],
			[side * 0.43, y(0.1), 0.0],
			0.025,
			source.metal,
		);
	}
	// The rear bumper, as wide as the rear tires
	box([1.24, 0.09, 0.07], [0, y(0.14), rearAxle - 0.27], source.trim);
	for (const side of [1, -1]) {
		bar(
			[side * 0.2, y(0.07), rearAxle - 0.1],
			[side * 0.3, y(0.13), rearAxle - 0.25],
			0.025,
			source.metal,
		);
	}

	// The seat: a base, a raked back and two sides
	const seatZ = -0.22;
	box([0.36, 0.03, 0.32], [0, y(0.1), seatZ], source.trim);
	box([0.36, 0.34, 0.03], [0, y(0.27), seatZ - 0.2], source.trim, -0.3);
	for (const side of [1, -1]) {
		box([0.025, 0.16, 0.32], [side * 0.19, y(0.17), seatZ], source.trim);
	}

	// The engine beside the seat, on the right, with its exhaust along the rail
	box([0.18, 0.2, 0.22], [-0.36, y(0.18), -0.26], source.metal);
	box([0.12, 0.1, 0.12], [-0.36, y(0.33), -0.24], source.trim);
	const exhaust = add(
		new THREE.CylinderGeometry(0.045, 0.03, 0.42, 12),
		source.metal,
		[-0.33, y(0.16), rearAxle - 0.02],
	);
	exhaust.rotation.x = Math.PI / 2;
	// The fuel tank between the driver's legs
	box([0.2, 0.11, 0.2], [0, y(0.12), 0.12], source.trim);

	// The steering column and wheel
	const wheelCenter: Point = [0, y(0.47), 0.2];
	bar([0, y(0.08), frontAxle - 0.02], wheelCenter, 0.025, source.metal);
	const steeringWheel = add(
		new THREE.TorusGeometry(0.13, 0.016, 8, 20),
		source.trim,
		wheelCenter,
	);
	steeringWheel.rotation.x = -0.75;

	// The driver: hips and torso leaning back in the seat, a helmet with a visor, arms to the
	// wheel and legs either side of the column to the pedals
	box([0.3, 0.14, 0.26], [0, y(0.18), seatZ + 0.02], suit);
	box([0.32, 0.42, 0.2], [0, y(0.44), seatZ - 0.12], suit, -0.25);
	const head: Point = [0, y(0.78), seatZ - 0.16];
	add(new THREE.SphereGeometry(0.13, 18, 12), helmet, head);
	box([0.2, 0.07, 0.04], [0, head[1] + 0.01, head[2] + 0.115], source.glass);
	for (const side of [1, -1]) {
		const shoulder: Point = [side * 0.19, y(0.6), seatZ - 0.12];
		const elbow: Point = [side * 0.24, y(0.44), 0.02];
		const hand: Point = [side * 0.12, wheelCenter[1], wheelCenter[2] - 0.03];
		bar(shoulder, elbow, 0.08, suit);
		bar(elbow, hand, 0.07, suit);
		const hip: Point = [side * 0.1, y(0.18), seatZ + 0.1];
		const knee: Point = [side * 0.17, y(0.33), 0.22];
		const foot: Point = [side * 0.14, y(0.14), frontAxle + 0.02];
		bar(hip, knee, 0.11, suit);
		bar(knee, foot, 0.09, suit);
		box([0.09, 0.07, 0.16], [foot[0], foot[1], foot[2] + 0.05], source.trim);
	}

	return { group, geometries, materials };
}
