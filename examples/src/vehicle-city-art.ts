// The small city in the vehicle examples' topographic look: dark streets with white markings
// (centre dashes, stop lines, crossings, parking bays), pale sidewalks, buildings in paper tones
// whose contour lines read as floors, a park with trees and the city wall.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type City, type CityRect, cityLayout } from './vehicle-city';
import { overlayMaterial, topo, topoMaterial } from './vehicle-track-art';

const tones = {
	sidewalk: 0xf4efe3,
	kerb: 0xcfc4ad,
	park: 0xcfd8b6,
	walls: [0xe6dcc8, 0xdccfb4, 0xf0e9da, 0xe3bfad],
	trunk: 0x8a7a66,
	crown: 0x9db08a,
};

/** A box with its top in one colour and its sides in another, as a geometry to merge */
function box(
	rect: CityRect,
	y0: number,
	y1: number,
	top: THREE.Color,
	sides: THREE.Color,
): THREE.BufferGeometry {
	const geometry = new THREE.BoxGeometry(rect.hx * 2, y1 - y0, rect.hz * 2);
	geometry.translate(rect.x, (y0 + y1) / 2, rect.z);
	// BoxGeometry has four vertices a face, in the order +x, -x, +y, -y, +z, -z
	const colors = new Float32Array(24 * 3);
	for (let i = 0; i < 24; i++)
		(i >= 8 && i < 12 ? top : sides).toArray(colors, i * 3);
	geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	return geometry;
}

/** The city's ground, streets, markings, blocks, buildings, trees and wall */
export function addCityArt(scene: THREE.Scene, city: City): THREE.Group {
	const L = cityLayout;
	const group = new THREE.Group();
	scene.add(group);
	const [x1, z1] = city.extent;
	const half = L.street / 2;
	const pitch = L.block + L.street;

	// The land around the city, with a hole where the streets are, and the asphalt in the hole
	const land = new THREE.Shape();
	land.moveTo(-700, -700);
	land.lineTo(700, -700);
	land.lineTo(700, 700);
	land.lineTo(-700, 700);
	const hole = new THREE.Path();
	hole.moveTo(-x1, -z1);
	hole.lineTo(-x1, z1);
	hole.lineTo(x1, z1);
	hole.lineTo(x1, -z1);
	land.holes.push(hole);
	const landMesh = new THREE.Mesh(
		new THREE.ShapeGeometry(land),
		topoMaterial({ color: topo.ground[0] }),
	);
	landMesh.rotation.x = -Math.PI / 2;
	group.add(landMesh);
	const asphalt = new THREE.Mesh(
		new THREE.PlaneGeometry(x1 * 2, z1 * 2),
		new THREE.MeshStandardMaterial({ color: topo.asphalt, roughness: 0.95 }),
	);
	asphalt.rotation.x = -Math.PI / 2;
	group.add(asphalt);

	// Blocks and the outer sidewalk: slabs a kerb high. The car park is at street level.
	const color = (hex: number) => new THREE.Color(hex);
	const kerb = color(tones.kerb);
	const slabs = [
		...city.blocks
			.filter((block) => block.kind !== 'carPark')
			.map((block) =>
				box(
					block,
					0,
					L.kerb,
					color(block.kind === 'park' ? tones.park : tones.sidewalk),
					kerb,
				),
			),
		...city.sidewalks.map((strip) =>
			box(strip, 0, L.kerb, color(tones.sidewalk), kerb),
		),
	];
	group.add(
		new THREE.Mesh(
			mergeGeometries(slabs),
			new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
		),
	);

	// Buildings: the topo material's contour lines, every 2 m of height, read as their floors
	const white = color(0xffffff);
	const buildings = city.buildings.map((b) => {
		const wall = color(tones.walls[b.tone]);
		return box(
			b,
			L.kerb,
			L.kerb + b.height,
			wall.clone().lerp(white, 0.35),
			wall,
		);
	});
	group.add(
		new THREE.Mesh(
			mergeGeometries([
				...buildings,
				...city.walls.map((wall) =>
					box(wall, 0, L.wallHeight, color(topo.solid), color(topo.solid)),
				),
			]),
			// Walls away from the low sun are dark enough without the hillshade
			topoMaterial({ vertexColors: true }, 0),
		),
	);

	// Trees: a trunk and a faceted crown each
	const trunks = new THREE.InstancedMesh(
		new THREE.CylinderGeometry(0.22, 0.22, 1, 8).translate(0, 0.5, 0),
		new THREE.MeshStandardMaterial({ color: tones.trunk, roughness: 1 }),
		city.trees.length,
	);
	const crowns = new THREE.InstancedMesh(
		new THREE.IcosahedronGeometry(1, 1),
		new THREE.MeshStandardMaterial({
			color: tones.crown,
			roughness: 1,
			flatShading: true,
		}),
		city.trees.length,
	);
	const matrix = new THREE.Matrix4();
	const turn = new THREE.Quaternion();
	city.trees.forEach((tree, i) => {
		matrix.makeScale(1, tree.height, 1).setPosition(tree.x, 0, tree.z);
		trunks.setMatrixAt(i, matrix);
		turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.7);
		matrix.compose(
			new THREE.Vector3(tree.x, tree.height + tree.radius * 0.4, tree.z),
			turn,
			new THREE.Vector3(tree.radius, tree.radius * 0.9, tree.radius),
		);
		crowns.setMatrixAt(i, matrix);
	});
	group.add(trunks, crowns);

	// Markings: flat quads just above the asphalt, each along an axis (ax, az) from a centre
	const positions: number[] = [];
	const indices: number[] = [];
	const quad = (
		cx: number,
		cz: number,
		ax: number,
		az: number,
		along: number,
		across: number,
	) => {
		const base = positions.length / 3;
		// Across is the axis turned a quarter: (az, -ax)
		for (const [u, v] of [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
		]) {
			positions.push(
				cx + (ax * u * along) / 2 + (az * v * across) / 2,
				0.02,
				cz + (az * u * along) / 2 - (ax * v * across) / 2,
			);
		}
		// Counter-clockwise seen from above, so the faces point up
		indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
	};
	for (const lane of city.lanes) {
		const from = city.nodes[lane.from];
		const to = city.nodes[lane.to];
		const { dx, dz } = lane;
		// Right of the lane's direction
		const rx = -dz;
		const rz = dx;
		// Once a street: the dashed centre line, 2 m on and 3 m off
		if (lane.from < lane.to) {
			for (let t = L.turnInset + 1.5; t < pitch - L.turnInset - 1; t += 5)
				quad(from.x + dx * t, from.z + dz * t, dx, dz, 2, 0.14);
		}
		// The crossing before the junction, and the stop line where more than two streets meet
		const cross = pitch - L.turnInset + 1.8;
		for (let w = -half + 0.55; w < half - 0.3; w += 1) {
			quad(
				from.x + dx * cross + rx * w,
				from.z + dz * cross + rz * w,
				dx,
				dz,
				2.2,
				0.5,
			);
		}
		if (to.out.length > 2) {
			quad(
				lane.end[0] + dx * 0.2,
				lane.end[1] + dz * 0.2,
				rx,
				rz,
				L.lane - 0.3,
				0.4,
			);
		}
		// Parking bays: a line along the driving lane and one between each two bays
		if (lane.bays.length) {
			const inner = L.lane + 0.05;
			const first = city.bays[lane.bays[0]];
			const last = city.bays[lane.bays[lane.bays.length - 1]];
			const length = Math.hypot(last.x - first.x, last.z - first.z) + L.bay;
			const side = (first.x - from.x) * rx + (first.z - from.z) * rz;
			quad(
				(first.x + last.x) / 2 + rx * (inner - side),
				(first.z + last.z) / 2 + rz * (inner - side),
				dx,
				dz,
				length,
				0.1,
			);
			for (let k = 0; k <= lane.bays.length; k++) {
				const t = (k - 0.5) * L.bay;
				quad(
					first.x + dx * t + rx * ((inner + half) / 2 - side),
					first.z + dz * t + rz * ((inner + half) / 2 - side),
					rx,
					rz,
					half - inner,
					0.1,
				);
			}
		}
	}
	// The car park: a line down each side of every bay
	const [across, along] = L.lotBay;
	for (const bay of city.bays) {
		if (bay.kind !== 'lot') continue;
		for (const side of [-1, 1])
			quad(bay.x + (side * across) / 2, bay.z, 0, 1, along, 0.1);
	}
	const lot = city.blocks.find((block) => block.kind === 'carPark');
	if (lot) {
		// And the line the two rows of a double row share
		const length = Math.floor((L.block - 8) / across) * across;
		for (const row of [-9, 9]) quad(lot.x, lot.z + row, 1, 0, length, 0.1);
	}
	const markings = new THREE.BufferGeometry();
	markings.setAttribute(
		'position',
		new THREE.Float32BufferAttribute(positions, 3),
	);
	markings.setIndex(indices);
	markings.computeVertexNormals();
	group.add(new THREE.Mesh(markings, overlayMaterial(topo.line)));

	return group;
}
