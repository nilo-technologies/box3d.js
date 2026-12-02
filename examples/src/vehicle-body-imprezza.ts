// A low poly body in the proportions of the 2004 Subaro Imprezza WRS STi saloon for the vehicle
// showcase: 4465 mm long, 1740 mm wide and 1425 mm tall on a 2525 mm wheelbase, with the
// three box shape, the bonnet scoop, the flared arches, the oval headlights, the round tail
// lights and the tall wing on the boot lid. The shell is one loft, as the GT-86R's is: a cross
// section of six points a side, swept from the tail to the nose, whose widths and heights
// follow the car's side and plan views. It carries no badges and is not a copy of any model
// file. Visual only: the collision shape is the preset's (see createWheeledVehicleChassis).

import * as THREE from 'three';
import type { CarBody, CarBodyMaterials } from './vehicle-body-gt86r';

// Along the car, z forward, from the middle of the body (m)
const NOSE = 2.2325;
const TAIL = -2.2325;
const FRONT_AXLE = 1.2025;
const REAR_AXLE = -1.3225;
const WHEEL_RADIUS = 0.317;
const ARCH_RADIUS = 0.39;
// Where the glass starts and ends: windscreen, roof, rear screen, boot lid
const COWL = 0.62;
const ROOF_FRONT = -0.12;
const ROOF_REAR = -1.02;
const DECK = -1.55;
const SIDE_GLASS_FRONT = 0.5;
const SIDE_GLASS_REAR = -1.38;

type Keys = [z: number, value: number][];

// Heights above the ground and half widths, from the tail to the nose. The arches flare
// out past the doors, as the STi's wider wings do.
const halfWidth: Keys = [
	[TAIL, 0.74],
	[-2.12, 0.83],
	[-1.75, 0.86],
	[REAR_AXLE, 0.87],
	[-0.85, 0.85],
	[0.65, 0.85],
	[FRONT_AXLE, 0.87],
	[1.75, 0.85],
	[2.08, 0.78],
	[NOSE, 0.66],
];
// The top of the body side: bonnet edge, window sill, boot edge
const belt: Keys = [
	[TAIL, 0.93],
	[-2.12, 0.98],
	[DECK, 0.99],
	[-0.6, 0.97],
	[COWL, 0.93],
	[FRONT_AXLE, 0.86],
	[1.85, 0.8],
	[2.12, 0.72],
	[NOSE, 0.62],
];
// The top of the side glass, which is the roof rail over the cabin
const rail: Keys = [
	[TAIL, 0.935],
	[-2.12, 0.99],
	[DECK, 1.0],
	[ROOF_REAR, 1.34],
	[-0.55, 1.38],
	[ROOF_FRONT, 1.36],
	[COWL, 0.95],
	[FRONT_AXLE, 0.875],
	[1.85, 0.815],
	[2.12, 0.735],
	[NOSE, 0.625],
];
const railHalfWidth: Keys = [
	[TAIL, 0.6],
	[-2.12, 0.74],
	[DECK, 0.74],
	[ROOF_REAR, 0.6],
	[-0.55, 0.62],
	[ROOF_FRONT, 0.61],
	[COWL, 0.76],
	[FRONT_AXLE, 0.78],
	[1.85, 0.74],
	[2.12, 0.66],
	[NOSE, 0.52],
];
// The centreline: boot lid, rear screen, roof, windscreen, bonnet
const crown: Keys = [
	[TAIL, 0.94],
	[-2.12, 1.0],
	[DECK, 1.01],
	[ROOF_REAR, 1.38],
	[-0.55, 1.425],
	[ROOF_FRONT, 1.4],
	[COWL, 0.965],
	[FRONT_AXLE, 0.89],
	[1.85, 0.83],
	[2.12, 0.745],
	[NOSE, 0.63],
];
const floor: Keys = [
	[TAIL, 0.32],
	[-2.0, 0.17],
	[2.0, 0.16],
	[NOSE, 0.24],
];

function at(keys: Keys, z: number): number {
	if (z <= keys[0][0]) return keys[0][1];
	for (let i = 1; i < keys.length; i++) {
		const [z1, v1] = keys[i];
		if (z <= z1) {
			const [z0, v0] = keys[i - 1];
			return v0 + ((v1 - v0) * (z - z0)) / (z1 - z0);
		}
	}
	return keys[keys.length - 1][1];
}

// The underside, lifted over each wheel into an arch
function underside(z: number): number {
	let height = at(floor, z);
	for (const axle of [FRONT_AXLE, REAR_AXLE]) {
		const dz = z - axle;
		if (Math.abs(dz) < ARCH_RADIUS) {
			height = Math.max(
				height,
				WHEEL_RADIUS + Math.sqrt(ARCH_RADIUS * ARCH_RADIUS - dz * dz),
			);
		}
	}
	return height;
}

/** One side of the cross section at z, from the middle of the floor up to the middle of the roof */
function section(z: number): [x: number, height: number][] {
	const width = at(halfWidth, z);
	const bottom = underside(z);
	const sill = at(belt, z);
	return [
		[0, bottom],
		[width * 0.96, bottom],
		[width, bottom + (sill - bottom) * 0.5],
		[width * 0.95, sill],
		[at(railHalfWidth, z), at(rail, z)],
		[0, at(crown, z)],
	];
}

/**
 * Builds the body around the chassis origin. `ground` is the height of the road under the
 * settled car, in the chassis frame (about -0.64 on the Imprezza preset).
 */
export function buildImprezzaBody(
	source: CarBodyMaterials,
	ground = -0.64,
): CarBody {
	const group = new THREE.Group();
	const geometries: THREE.BufferGeometry[] = [];
	// Both faces drawn: the shell is one skin, seen from under the arches too
	const twoSided = (material: THREE.Material) => {
		const copy = material.clone();
		copy.side = THREE.DoubleSide;
		return copy;
	};
	const paint = twoSided(source.paint);
	const glass = twoSided(source.glass);
	const dark = twoSided(source.trim);
	const materials = [paint, glass, dark];

	const stations = 128;
	const rings: [number, number][][] = [];
	const zs: number[] = [];
	for (let i = 0; i <= stations; i++) {
		const z = TAIL + ((NOSE - TAIL) * i) / stations;
		zs.push(z);
		rings.push(section(z));
	}

	const triangles = {
		paint: [] as number[],
		glass: [] as number[],
		dark: [] as number[],
	};
	const quad = (
		into: number[],
		a: [number, number, number],
		b: [number, number, number],
		c: [number, number, number],
		d: [number, number, number],
	) => {
		into.push(...a, ...b, ...c, ...a, ...c, ...d);
	};
	for (let i = 0; i < stations; i++) {
		const middle = (zs[i] + zs[i + 1]) / 2;
		// Four doors' worth of side glass, with a painted pillar at each end of it
		const cabin = middle > SIDE_GLASS_REAR && middle < SIDE_GLASS_FRONT;
		const screen =
			(middle > ROOF_FRONT && middle < COWL) ||
			(middle > DECK && middle < ROOF_REAR);
		for (let k = 0; k < 5; k++) {
			const into =
				k === 0
					? triangles.dark
					: (k === 3 && cabin) || (k === 4 && screen)
						? triangles.glass
						: triangles.paint;
			for (const side of [1, -1]) {
				const [x0, h0] = rings[i][k];
				const [x1, h1] = rings[i][k + 1];
				const [x2, h2] = rings[i + 1][k + 1];
				const [x3, h3] = rings[i + 1][k];
				quad(
					into,
					[side * x0, ground + h0, zs[i]],
					[side * x1, ground + h1, zs[i]],
					[side * x2, ground + h2, zs[i + 1]],
					[side * x3, ground + h3, zs[i + 1]],
				);
			}
		}
	}
	// The nose and the tail: a fan over each end ring
	for (const end of [0, stations]) {
		const ring = rings[end];
		const height = (ring[0][1] + ring[5][1]) / 2;
		for (let k = 0; k < 5; k++) {
			for (const side of [1, -1]) {
				triangles.paint.push(
					0,
					ground + height,
					zs[end],
					side * ring[k][0],
					ground + ring[k][1],
					zs[end],
					side * ring[k + 1][0],
					ground + ring[k + 1][1],
					zs[end],
				);
			}
		}
	}
	for (const [positions, material] of [
		[triangles.paint, paint],
		[triangles.glass, glass],
		[triangles.dark, dark],
	] as const) {
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute(
			'position',
			new THREE.Float32BufferAttribute(positions, 3),
		);
		// No index, so every triangle gets its own normal: flat facets
		geometry.computeVertexNormals();
		geometries.push(geometry);
		group.add(new THREE.Mesh(geometry, material));
	}

	const box = (
		size: [number, number, number],
		position: [number, number, number],
		material: THREE.Material,
		yaw = 0,
		pitch = 0,
	) => {
		const geometry = new THREE.BoxGeometry(...size);
		geometries.push(geometry);
		const mesh = new THREE.Mesh(geometry, material);
		mesh.position.set(position[0], ground + position[1], position[2]);
		mesh.rotation.set(pitch, yaw, 0, 'YXZ');
		group.add(mesh);
	};

	// Inner arches, so the road does not show through over the wheels
	for (const axle of [FRONT_AXLE, REAR_AXLE]) {
		box([1.36, 0.5, 2 * ARCH_RADIUS + 0.04], [0, 0.45, axle], source.trim);
	}
	// The bonnet scoop over the intercooler, sloping up toward the windscreen, with its dark mouth
	box([0.5, 0.07, 0.5], [0, 0.915, 1.08], source.paint, 0, -0.1);
	box([0.42, 0.05, 0.03], [0, 0.93, 1.34], source.trim);
	// Front, on the nose's face (0.24 to 0.63 m off the road, 1.32 m across) and just proud
	// of it: the grille between the headlights, the wide lower intake and a fog light each side
	const face = NOSE + 0.01;
	box([0.36, 0.1, 0.04], [0, 0.55, face], source.trim);
	box([0.62, 0.15, 0.04], [0, 0.35, face], source.trim);
	for (const side of [1, -1]) {
		// The headlights, at the nose's top corners
		box([0.3, 0.11, 0.04], [side * 0.45, 0.55, face], source.lamp);
		box([0.13, 0.09, 0.04], [side * 0.52, 0.35, face], source.lamp);
		// A mirror on each front door
		box([0.15, 0.03, 0.05], [side * 0.86, 1.0, 0.42], source.paint);
		box([0.07, 0.09, 0.14], [side * 0.94, 1.02, 0.4], source.paint);
	}
	// Rear: the wing on its two posts over the boot lid
	for (const side of [1, -1]) {
		box([0.05, 0.2, 0.2], [side * 0.6, 1.1, -2.02], source.paint);
	}
	box([1.46, 0.035, 0.3], [0, 1.215, -2.04], source.paint, 0, 0.12);
	for (const side of [1, -1]) {
		box([0.02, 0.1, 0.32], [side * 0.73, 1.2, -2.04], source.paint);
	}
	// The round tail lights in pairs, the number plate recess and the diffuser
	const lens = new THREE.CylinderGeometry(0.07, 0.07, 0.04, 16);
	geometries.push(lens);
	for (const side of [1, -1]) {
		for (const x of [0.48, 0.64]) {
			const light = new THREE.Mesh(lens, source.tail);
			light.rotation.x = Math.PI / 2;
			light.position.set(side * x, ground + 0.86, TAIL - 0.005);
			group.add(light);
		}
	}
	box([0.52, 0.13, 0.04], [0, 0.82, TAIL - 0.005], source.trim);
	box([1.1, 0.14, 0.05], [0, 0.4, TAIL + 0.01], source.trim);
	// One large exhaust tip, right of centre
	const pipe = new THREE.CylinderGeometry(0.06, 0.06, 0.12, 16);
	geometries.push(pipe);
	const tip = new THREE.Mesh(pipe, source.metal);
	tip.rotation.x = Math.PI / 2;
	tip.position.set(-0.45, ground + 0.34, TAIL - 0.02);
	group.add(tip);

	return { group, geometries, materials };
}
