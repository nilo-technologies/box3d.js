// A low poly body in the proportions of the Toyoda GT-86R for the vehicle showcase: 4265 mm long,
// 1775 mm wide and 1310 mm tall on a 2575 mm wheelbase, with the long bonnet, the fastback roof
// and the ducktail. The shell is one loft: a cross section of six points a side, swept from the
// tail to the nose, whose widths and heights follow the car's side and plan views. It carries no
// badges and is not a copy of any model file. Visual only: the collision shape is still the
// preset's box.

import * as THREE from 'three';

export type CarBodyMaterials = {
	paint: THREE.Material;
	glass: THREE.Material;
	trim: THREE.Material;
	lamp: THREE.Material;
	tail: THREE.Material;
	metal: THREE.Material;
};

export type CarBody = {
	group: THREE.Group;
	/** To dispose with the car */
	geometries: THREE.BufferGeometry[];
	materials: THREE.Material[];
};

// Along the car, z forward, from the middle of the body (m)
const NOSE = 2.1325;
const TAIL = -2.1325;
const FRONT_AXLE = 1.2725;
const REAR_AXLE = -1.3025;
const WHEEL_RADIUS = 0.31;
const ARCH_RADIUS = 0.375;
// Where the glass starts and ends
const COWL = 0.8;
const ROOF_FRONT = 0.05;
const ROOF_REAR = -0.95;
const DECK = -1.72;
const SIDE_GLASS_FRONT = 0.42;
const SIDE_GLASS_REAR = -1.02;

type Keys = [z: number, value: number][];

// Heights above the ground and half widths, from the tail to the nose
const halfWidth: Keys = [
	[TAIL, 0.7],
	[-2.05, 0.82],
	[-1.85, 0.875],
	[REAR_AXLE, 0.8875],
	[-0.4, 0.875],
	[0.6, 0.875],
	[FRONT_AXLE, 0.8875],
	[1.75, 0.86],
	[2.0, 0.78],
	[NOSE, 0.6],
];
// The top of the body side: bonnet edge, window sill, boot edge, ducktail
const belt: Keys = [
	[TAIL, 0.96],
	[-2.06, 1.02],
	[-1.8, 0.985],
	[-1.0, 0.95],
	[0, 0.9],
	[COWL, 0.875],
	[FRONT_AXLE, 0.8],
	[1.8, 0.72],
	[2.05, 0.64],
	[NOSE, 0.56],
];
// The top of the side glass, which is the roof rail over the cabin
const rail: Keys = [
	[TAIL, 0.965],
	[-2.06, 1.025],
	[-1.8, 0.99],
	[DECK, 1.0],
	[ROOF_REAR, 1.2],
	[-0.35, 1.26],
	[ROOF_FRONT, 1.225],
	[COWL, 0.895],
	[FRONT_AXLE, 0.83],
	[1.8, 0.745],
	[2.05, 0.655],
	[NOSE, 0.565],
];
const railHalfWidth: Keys = [
	[TAIL, 0.55],
	[-2.06, 0.7],
	[-1.8, 0.72],
	[DECK, 0.66],
	[ROOF_REAR, 0.56],
	[-0.35, 0.58],
	[ROOF_FRONT, 0.57],
	[COWL, 0.72],
	[FRONT_AXLE, 0.74],
	[1.8, 0.7],
	[2.05, 0.6],
	[NOSE, 0.45],
];
// The centreline: boot, rear glass, roof, windscreen, bonnet
const crown: Keys = [
	[TAIL, 0.97],
	[-2.06, 1.03],
	[-1.8, 1.0],
	[DECK, 1.02],
	[ROOF_REAR, 1.25],
	[-0.35, 1.31],
	[ROOF_FRONT, 1.27],
	[COWL, 0.915],
	[FRONT_AXLE, 0.85],
	[1.8, 0.765],
	[2.05, 0.67],
	[NOSE, 0.57],
];
const floor: Keys = [
	[TAIL, 0.3],
	[-1.95, 0.19],
	[2.0, 0.17],
	[NOSE, 0.25],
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
		[width * 0.97, bottom],
		[width, bottom + (sill - bottom) * 0.45],
		[width * 0.96, sill],
		[at(railHalfWidth, z), at(rail, z)],
		[0, at(crown, z)],
	];
}

/**
 * Builds the body around the chassis origin. `ground` is the height of the road under the
 * settled car, in the chassis frame (about -0.61 on the GT-86R preset).
 */
export function buildGt86rBody(
	source: CarBodyMaterials,
	ground = -0.61,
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
		// The side glass stops short of both ends of the cabin, which leaves a painted pillar
		// beside the windscreen and a wide one beside the rear glass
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
	) => {
		const geometry = new THREE.BoxGeometry(...size);
		geometries.push(geometry);
		const mesh = new THREE.Mesh(geometry, material);
		mesh.position.set(position[0], ground + position[1], position[2]);
		mesh.rotation.y = yaw;
		group.add(mesh);
	};

	// Inner arches, so the road does not show through over the wheels
	for (const axle of [FRONT_AXLE, REAR_AXLE]) {
		box([1.3, 0.5, 2 * ARCH_RADIUS + 0.04], [0, 0.43, axle], source.trim);
	}
	// Front: the lower grille, an intake and a headlight at each corner
	box([0.92, 0.2, 0.05], [0, 0.37, NOSE], source.trim);
	for (const side of [1, -1]) {
		box([0.2, 0.17, 0.05], [side * 0.62, 0.38, 2.05], source.trim, side * 0.75);
		box([0.3, 0.085, 0.05], [side * 0.5, 0.6, 2.085], source.lamp, side * 0.5);
		// A vent behind each front wheel and a mirror on each door
		box([0.02, 0.1, 0.22], [side * 0.885, 0.56, 0.78], source.trim);
		box([0.16, 0.035, 0.05], [side * 0.86, 0.93, 0.6], source.paint);
		box([0.07, 0.085, 0.13], [side * 0.95, 0.95, 0.58], source.paint);
	}
	// Rear: the lights with the dark strip between them, the diffuser and two tailpipes
	box([0.74, 0.07, 0.04], [0, 0.87, TAIL], source.trim);
	box([1.04, 0.15, 0.05], [0, 0.39, TAIL], source.trim);
	const pipe = new THREE.CylinderGeometry(0.045, 0.045, 0.1, 14);
	geometries.push(pipe);
	for (const side of [1, -1]) {
		box(
			[0.3, 0.11, 0.05],
			[side * 0.5, 0.87, TAIL + 0.01],
			source.tail,
			side * -0.3,
		);
		const tip = new THREE.Mesh(pipe, source.metal);
		tip.rotation.x = Math.PI / 2;
		tip.position.set(side * 0.4, ground + 0.36, TAIL - 0.02);
		group.add(tip);
	}

	return { group, geometries, materials };
}
