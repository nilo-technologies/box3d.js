// Minimal topographic look for the vehicle examples: warm paper tones, terrain shaded by height
// and slope with contour lines every 2 m, a flat background, dark roads with thin white edges and coral
// accents. On the paved tracks the road is the same mesh the car drives on, along the track's
// spline, so its edges and lines are crisp instead of following the 2 m terrain grid. A point to
// point track gets a finish gate, and a mountain pass its guardrails.

import {
	groundSurfaces,
	type WheeledVehicleGroundSurfaceName,
} from 'box3d.js/wheeled-vehicles';
import * as THREE from 'three';
import {
	type RaceTrack,
	type RacingLineCar,
	racingLineSpeeds,
	railHeight,
} from './vehicle-tracks';

export const topo = {
	fog: 0xf1ece2,
	/** Ground from low to high */
	ground: [0xe9e1cf, 0xf4efe3] as const,
	/** Ramps, hills, rocks and bumps: a shade darker than the ground */
	solid: 0xddd2bb,
	contour: 0xc4b391,
	contourSpacing: 2,
	asphalt: 0x5a5a5a,
	line: 0xffffff,
	accent: 0xe07a5f,
};

const sunPosition = new THREE.Vector3(200, 75, 120);

/** Flat background, fog and a low sun. The scene's default lights go dark. */
export function applyTopoAtmosphere(
	scene: THREE.Scene,
	fogNear = 150,
	fogFar = 650,
): void {
	scene.traverse((o) => {
		if (o instanceof THREE.AmbientLight || o instanceof THREE.DirectionalLight)
			o.intensity = 0;
	});
	// No sky: one flat tone that the fog fades the land into
	scene.background = new THREE.Color(topo.fog);
	scene.fog = new THREE.Fog(topo.fog, fogNear, fogFar);
	// A low sun rakes across the ground so bumps and slopes cast clear shading
	scene.add(new THREE.HemisphereLight(topo.fog, topo.ground[0], 0.55));
	const sun = new THREE.DirectionalLight(0xffffff, 1.0);
	sun.position.copy(sunPosition);
	scene.add(sun);
}

/**
 * A matte material with contour lines at every `contourSpacing` metres of world height, drawn
 * in the fragment shader so they stay thin at any distance. `hillshade` is how much darker a
 * vertical face is than level ground: less for walls, which have no slope to show.
 */
export function topoMaterial(
	options: THREE.MeshStandardMaterialParameters = {},
	hillshade = 0.35,
): THREE.MeshStandardMaterial {
	const material = new THREE.MeshStandardMaterial({ roughness: 1, ...options });
	material.onBeforeCompile = (shader) => {
		shader.uniforms.contourColor = { value: new THREE.Color(topo.contour) };
		shader.uniforms.contourSpacing = { value: topo.contourSpacing };
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				'#include <common>\nvarying float vHeight;\nvarying float vUp;',
			)
			.replace(
				'#include <begin_vertex>',
				'#include <begin_vertex>\nvHeight = (modelMatrix * vec4(position, 1.0)).y;\nvUp = normalize(mat3(modelMatrix) * objectNormal).y;',
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				'#include <common>\nvarying float vHeight;\nvarying float vUp;\nuniform vec3 contourColor;\nuniform float contourSpacing;',
			)
			.replace(
				'#include <dithering_fragment>',
				`#include <dithering_fragment>
	// Offset so flat ground at a whole metre height (the test track's floor) is not a line
	float f = vHeight / contourSpacing + 0.37;
	// fwidth is 0 on perfectly flat ground, and smoothstep(0, 0, x) is undefined
	float w = max(fwidth(f), 1e-4);
	float line = 1.0 - smoothstep(0.0, 1.5 * w, abs(fract(f - 0.5) - 0.5));
	gl_FragColor.rgb = mix(gl_FragColor.rgb, contourColor, line * 0.8);
	// Hillshade: steeper ground a little darker, so slopes read even in flat light
	gl_FragColor.rgb *= 1.0 - ${hillshade.toFixed(2)} * smoothstep(0.02, 0.5, 1.0 - vUp);`,
			);
	};
	// The shader edit is the same for every topo material with one hillshade, so they can share
	// one program
	material.customProgramCacheKey = () => `topo-contours-${hillshade}`;
	return material;
}

/** Vertex colours for a terrain: the ground tone from low to high */
export function heightColors(heights: ArrayLike<number>): Float32Array {
	let lo = Number.POSITIVE_INFINITY;
	let hi = Number.NEGATIVE_INFINITY;
	for (let i = 0; i < heights.length; i++) {
		lo = Math.min(lo, heights[i]);
		hi = Math.max(hi, heights[i]);
	}
	const low = new THREE.Color(topo.ground[0]);
	const high = new THREE.Color(topo.ground[1]);
	const color = new THREE.Color();
	const colors = new Float32Array(heights.length * 3);
	for (let i = 0; i < heights.length; i++) {
		color.copy(low).lerp(high, (heights[i] - lo) / (hi - lo + 1e-6));
		colors[i * 3] = color.r;
		colors[i * 3 + 1] = color.g;
		colors[i * 3 + 2] = color.b;
	}
	return colors;
}

/**
 * Tints terrain vertex colors toward the ground surface under each vertex (the surface's `color`
 * in groundSurfaces), `amount` of the way, so the paper tones still show through. Asphalt is left
 * as it is: a paved road is drawn as a road of its own.
 */
export function tintBySurface(
	colors: Float32Array,
	surfaceOf: (vertex: number) => WheeledVehicleGroundSurfaceName,
	amount = 0.35,
): Float32Array {
	const tints = new Map<WheeledVehicleGroundSurfaceName, THREE.Color>();
	const color = new THREE.Color();
	for (let i = 0; i < colors.length / 3; i++) {
		const name = surfaceOf(i);
		if (name === 'asphalt') continue;
		let tint = tints.get(name);
		if (!tint) {
			tint = new THREE.Color(groundSurfaces[name].color);
			tints.set(name, tint);
		}
		color.setRGB(colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]);
		color.lerp(tint, amount);
		colors[i * 3] = color.r;
		colors[i * 3 + 1] = color.g;
		colors[i * 3 + 2] = color.b;
	}
	return colors;
}

/**
 * A word painted flat on the ground, `width` metres wide and centred on (x, z), reading from -z
 * toward +z (the way the cars start out)
 */
export function groundLabel(
	text: string,
	x: number,
	y: number,
	z: number,
	width = 8,
): THREE.Mesh {
	const canvas = document.createElement('canvas');
	canvas.width = 512;
	canvas.height = 128;
	const context = canvas.getContext('2d');
	if (context) {
		context.fillStyle = '#ffffff';
		context.font = '600 80px system-ui, sans-serif';
		context.textAlign = 'center';
		context.textBaseline = 'middle';
		context.fillText(text, 256, 64);
	}
	const texture = new THREE.CanvasTexture(canvas);
	texture.anisotropy = 4;
	const material = new THREE.MeshBasicMaterial({
		map: texture,
		transparent: true,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: -4,
		polygonOffsetUnits: -4,
	});
	const mesh = new THREE.Mesh(
		new THREE.PlaneGeometry(width, width / 4),
		material,
	);
	// Flat on the ground, the top of the text toward +z, read from behind a car heading +z
	mesh.rotation.set(-Math.PI / 2, 0, Math.PI);
	mesh.position.set(x, y, z);
	return mesh;
}

/** Matte paint for road surfaces and lines, drawn over the terrain with a depth offset */
export function overlayMaterial(color: number): THREE.MeshStandardMaterial {
	return new THREE.MeshStandardMaterial({
		color,
		roughness: 0.9,
		side: THREE.DoubleSide,
		polygonOffset: true,
		polygonOffsetFactor: -2,
		polygonOffsetUnits: -2,
	});
}

/** A strip following the centreline between two lateral offsets, lifted above the terrain */
function ribbon(
	track: RaceTrack,
	from: number,
	to: number,
	lift: number,
	only?: (s: number) => boolean,
	ground?: (x: number, z: number) => number,
): THREE.BufferGeometry {
	const line = track.centerline;
	const positions: number[] = [];
	const indices: number[] = [];
	const n = line.length;
	let open = false;
	// A closed track's strip comes back round to its first sample; a point to point one ends
	for (let i = 0; i <= (track.closed ? n : n - 1); i++) {
		const c = line[i % n];
		if (only && !only(c.s)) {
			open = false;
			continue;
		}
		// Left of the direction of travel is +x when it is +z, so the normal is (tz, -tx)
		const base = positions.length / 3;
		for (const w of [from, to]) {
			const x = c.x + c.tz * w;
			const z = c.z - c.tx * w;
			positions.push(x, (ground ? ground(x, z) : c.y) + lift, z);
		}
		if (open) indices.push(base - 2, base, base - 1, base - 1, base, base + 1);
		open = true;
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute(
		'position',
		new THREE.Float32BufferAttribute(positions, 3),
	);
	geometry.setIndex(indices);
	geometry.computeVertexNormals();
	return geometry;
}

/**
 * A bump's visible surface: the same shape as its convex hull (the upper outline of the profile
 * across the road, ramping down to the base beyond each edge), as a fine grid with smooth normals
 */
function bumpGeometry(points: number[], half: number): THREE.BufferGeometry {
	// The profile along the road from the hull's top points at the road edge
	const profile: [number, number][] = [];
	for (let k = 0; k < points.length; k += 3) {
		if (Math.abs(points[k] - half) < 1e-4 && points[k + 1] >= 0) {
			profile.push([points[k + 2], points[k + 1]]);
		}
	}
	profile.sort((a, b) => a[0] - b[0]);
	// Its upper convex hull, which is what the physics hull follows
	const hull: [number, number][] = [];
	for (const p of profile) {
		while (hull.length >= 2) {
			const [a, b] = [hull[hull.length - 2], hull[hull.length - 1]];
			if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0)
				hull.pop();
			else break;
		}
		hull.push(p);
	}
	// Densify so the shading interpolates smoothly along it
	const along: [number, number][] = [];
	for (let i = 0; i < hull.length - 1; i++) {
		for (let k = 0; k < 4; k++) {
			const t = k / 4;
			along.push([
				hull[i][0] + (hull[i + 1][0] - hull[i][0]) * t,
				hull[i][1] + (hull[i + 1][1] - hull[i][1]) * t,
			]);
		}
	}
	along.push(hull[hull.length - 1]);
	const ramp = 2.5;
	const across = [
		-half - ramp,
		-half - ramp / 2,
		-half,
		0,
		half,
		half + ramp / 2,
		half + ramp,
	];
	// The hull's base, under the ground beside the road
	let base = 0;
	for (let k = 1; k < points.length; k += 3) base = Math.min(base, points[k]);
	const positions: number[] = [];
	for (const [u, h] of along) {
		for (const w of across) {
			const edge = Math.max(0, Math.abs(w) - half) / ramp;
			positions.push(w, base + (h - base) * (1 - edge), u);
		}
	}
	const indices: number[] = [];
	const m = across.length;
	for (let i = 0; i < along.length - 1; i++) {
		for (let j = 0; j < m - 1; j++) {
			const a = i * m + j;
			// Wound counter-clockwise seen from above, so the faces and normals point up
			indices.push(a, a + m, a + 1, a + 1, a + m, a + m + 1);
		}
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute(
		'position',
		new THREE.Float32BufferAttribute(positions, 3),
	);
	geometry.setIndex(indices);
	geometry.computeVertexNormals();
	return geometry;
}

/**
 * The road mesh the car drives on: asphalt across the road, fading to the darker ground tone
 * down the ramps at its edges
 */
function roadGeometry(
	road: NonNullable<RaceTrack['road']>,
): THREE.BufferGeometry {
	const asphalt = new THREE.Color(topo.asphalt);
	const verge = new THREE.Color(topo.solid);
	const colors: number[] = [];
	const color = new THREE.Color();
	for (const t of road.verge) {
		color.copy(asphalt).lerp(verge, Math.min(1, t * 1.5));
		colors.push(color.r, color.g, color.b);
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute(
		'position',
		new THREE.Float32BufferAttribute(road.positions, 3),
	);
	geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
	geometry.setIndex(road.indices);
	geometry.computeVertexNormals();
	return geometry;
}

/** The race track's terrain, road, start line, bumps and start gate */
export function addRaceTrackArt(
	scene: THREE.Scene,
	track: RaceTrack,
): THREE.Group {
	const group = new THREE.Group();
	scene.add(group);

	// Terrain: the height field's own vertices with smooth normals
	const { heights, countX, countZ, cell, origin } = track.field;
	const positions = new Float32Array(countX * countZ * 3);
	for (let i = 0; i < countX * countZ; i++) {
		positions[i * 3] = origin[0] + (i % countX) * cell;
		positions[i * 3 + 1] = heights[i];
		positions[i * 3 + 2] = origin[1] + Math.floor(i / countX) * cell;
	}
	const indices: number[] = [];
	for (let iz = 0; iz < countZ - 1; iz++) {
		for (let ix = 0; ix < countX - 1; ix++) {
			const a = iz * countX + ix;
			indices.push(a, a + countX, a + 1, a + 1, a + countX, a + countX + 1);
		}
	}
	const terrain = new THREE.BufferGeometry();
	terrain.setAttribute('position', new THREE.BufferAttribute(positions, 3));
	// Tinted by the ground surface of the cell each vertex starts: the stage's gravel road shows
	// against the grass beside it
	const { materialIndices, surfaces } = track.field;
	const cellSurface = (i: number) => {
		const ix = Math.min(i % countX, countX - 2);
		const iz = Math.min(Math.floor(i / countX), countZ - 2);
		return surfaces[materialIndices[iz * (countX - 1) + ix]];
	};
	terrain.setAttribute(
		'color',
		new THREE.BufferAttribute(
			tintBySurface(heightColors(heights), cellSurface),
			3,
		),
	);
	terrain.setIndex(indices);
	terrain.computeVertexNormals();
	group.add(new THREE.Mesh(terrain, topoMaterial({ vertexColors: true })));

	// Road, edge lines and start line. The road is drawn from the mesh the car drives on, flat
	// at the centreline's height. Off-road there is no road strip: the edge lines follow the
	// ground itself and mark the way.
	const half = track.width / 2;
	const ground = track.road
		? undefined
		: (x: number, z: number) => track.groundAt(x, z);
	if (track.road) {
		const material = overlayMaterial(0xffffff);
		material.vertexColors = true;
		group.add(new THREE.Mesh(roadGeometry(track.road), material));
	}
	const line = overlayMaterial(topo.line);
	const lineLift = track.road ? 0.02 : 0.03;
	for (const side of [-1, 1]) {
		const a = side * (half - 0.35);
		group.add(
			new THREE.Mesh(
				ribbon(track, a, a - side * 0.18, lineLift, undefined, ground),
				line,
			),
		);
	}
	// The start line, and on a point to point track the finish line
	for (const pose of [track.start, track.finish]) {
		if (!pose) continue;
		const near = (s: number) => {
			const d = (((s - pose.s) % track.length) + track.length) % track.length;
			return Math.min(d, track.length - d) <= 1;
		};
		group.add(
			new THREE.Mesh(
				ribbon(track, -half, half, lineLift + 0.01, near, ground),
				line,
			),
		);
	}

	if (track.rails.length) group.add(railMesh(track));

	// Bumps in the accent colour, lifted a centimetre so even the small ones show, with smooth
	// normals so the low sun shades their shape
	const bumpMaterial = new THREE.MeshStandardMaterial({
		color: topo.accent,
		roughness: 0.85,
		polygonOffset: true,
		polygonOffsetFactor: -3,
		polygonOffsetUnits: -3,
	});
	// Even the big hump slopes only about 10 degrees, which plain lighting barely shows, so the
	// shading is exaggerated: faces tilted toward the sun brighten and faces tilted away darken
	bumpMaterial.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vSlope;')
			.replace(
				'#include <begin_vertex>',
				'#include <begin_vertex>\nvSlope = normalize(mat3(modelMatrix) * objectNormal);',
			);
		shader.fragmentShader = shader.fragmentShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vSlope;')
			.replace(
				'#include <dithering_fragment>',
				`#include <dithering_fragment>
	float tilt = dot(normalize(vSlope).xz, normalize(vec2(${sunPosition.x}, ${sunPosition.z})));
	gl_FragColor.rgb *= clamp(1.0 + 4.0 * tilt, 0.45, 1.6);`,
			);
	};
	for (const bump of track.bumps) {
		const mesh = new THREE.Mesh(bumpGeometry(bump.points, half), bumpMaterial);
		mesh.position.set(
			bump.position[0],
			bump.position[1] + 0.01,
			bump.position[2],
		);
		mesh.rotation.y = bump.yaw;
		group.add(mesh);
	}

	// A thin gate over the start line, and a dark one over the finish of a point to point track
	const frame = new THREE.MeshStandardMaterial({
		color: topo.asphalt,
		roughness: 0.9,
	});
	const span = half + 1.5;
	for (const [pose, color] of [
		[track.start, topo.accent],
		[track.finish, topo.asphalt],
	] as const) {
		if (!pose) continue;
		const gate = new THREE.Group();
		for (const side of [-1, 1]) {
			const pole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5, 0.2), frame);
			pole.position.set(side * span, 2.5, 0);
			gate.add(pole);
		}
		const banner = new THREE.Mesh(
			new THREE.BoxGeometry(span * 2, 0.5, 0.12),
			new THREE.MeshStandardMaterial({ color, roughness: 0.9 }),
		);
		banner.position.set(0, 4.9, 0);
		gate.add(banner);
		gate.position.set(...pose.position);
		gate.rotation.y = pose.yaw;
		group.add(gate);
	}
	return group;
}

/** The racing line's colours: flat out, ease off, brake */
const lineColors = {
	go: new THREE.Color(0x3b9dff),
	lift: new THREE.Color(0xffd43b),
	brake: new THREE.Color(0xff4b3e),
};

/** How far ahead of the car the racing line shows what to do (m), fading out over the last part */
const lineAhead = 300;
const lineFade = 80;

export interface RacingLineArt {
	mesh: THREE.Mesh;
	/**
	 * Colours the line ahead of the car for the speed it is doing: blue where it can stay flat
	 * out, yellow where it should ease off, red where it must brake to make the corner. `index`
	 * is the centreline sample the car is at and `speed` its speed (m/s). The plan follows the
	 * car's own tires and steering, so it is redone when `car` changes.
	 */
	update(index: number, speed: number, car: RacingLineCar): void;
}

/**
 * The track's racing line as a strip on the road. Blue all the way round until `update` colours
 * the stretch ahead of the car.
 */
export function addRacingLineArt(
	scene: THREE.Scene,
	track: RaceTrack,
): RacingLineArt {
	const line = track.racingLine;
	const n = line.length;
	const half = 0.22;
	const lift = track.road ? 0.05 : 0.07;
	const positions = new Float32Array(n * 6);
	const colors = new Float32Array(n * 6);
	for (let i = 0; i < n; i++) {
		const c = track.centerline[i];
		const p = line[i];
		// Across the road, as the centreline has it: left of the direction of travel is (tz, -tx)
		for (const [k, side] of [-1, 1].entries()) {
			const x = p.x + c.tz * side * half;
			const z = p.z - c.tx * side * half;
			positions.set(
				[x, (track.road ? p.y : track.groundAt(x, z)) + lift, z],
				(i * 2 + k) * 3,
			);
			lineColors.go.toArray(colors, (i * 2 + k) * 3);
		}
	}
	const indices: number[] = [];
	for (let i = 0; i < (track.closed ? n : n - 1); i++) {
		const a = i * 2;
		const b = ((i + 1) % n) * 2;
		indices.push(a, b, a + 1, a + 1, b, b + 1);
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
	const colorAttribute = new THREE.BufferAttribute(colors, 3);
	colorAttribute.setUsage(THREE.DynamicDrawUsage);
	geometry.setAttribute('color', colorAttribute);
	geometry.setIndex(indices);
	const mesh = new THREE.Mesh(
		geometry,
		new THREE.MeshBasicMaterial({
			vertexColors: true,
			transparent: true,
			opacity: 0.85,
			side: THREE.DoubleSide,
			depthWrite: false,
			polygonOffset: true,
			polygonOffsetFactor: -4,
			polygonOffsetUnits: -4,
		}),
	);
	mesh.renderOrder = 1;
	scene.add(mesh);

	let speeds: Float32Array | null = null;
	let planned: RacingLineCar | null = null;
	// The stretch coloured last time, to turn it back to blue
	let from = 0;
	let count = 0;
	const color = new THREE.Color();
	const paint = (i: number, c: THREE.Color) => {
		c.toArray(colors, i * 6);
		c.toArray(colors, i * 6 + 3);
	};
	const sample = (k: number) =>
		track.closed ? ((k % n) + n) % n : Math.min(Math.max(k, 0), n - 1);

	return {
		mesh,
		update(index, speed, car) {
			if (
				!speeds ||
				!planned ||
				planned.grip !== car.grip ||
				planned.peakAngle !== car.peakAngle ||
				planned.slideSpeedGrip !== car.slideSpeedGrip ||
				planned.slideSpeedReference !== car.slideSpeedReference ||
				planned.speedGrip !== car.speedGrip ||
				planned.speedGripReference !== car.speedGripReference ||
				planned.wheelbase !== car.wheelbase ||
				planned.maxAngle !== car.maxAngle ||
				planned.speedReference !== car.speedReference
			) {
				planned = { ...car };
				// A little under the grip the autopilot laps at, so the red comes early
				speeds = racingLineSpeeds(track, car, 0.85);
			}
			for (let k = 0; k < count; k++) paint(sample(from + k), lineColors.go);
			from = index;
			count = track.closed ? lineAhead : Math.min(lineAhead, n - index);
			for (let k = 0; k < count; k++) {
				const i = sample(index + k);
				// Against the fastest the car may be there: within a tenth of it ease off, over
				// it brake
				const ratio = speed / Math.max(speeds[i], 1);
				if (ratio <= 0.9) color.copy(lineColors.go);
				else if (ratio <= 1)
					color.lerpColors(lineColors.go, lineColors.lift, (ratio - 0.9) / 0.1);
				else
					color.lerpColors(
						lineColors.lift,
						lineColors.brake,
						Math.min((ratio - 1) / 0.12, 1),
					);
				// Further off it fades back to blue: by then the car's speed will have changed
				const far = (k - (lineAhead - lineFade)) / lineFade;
				if (far > 0) color.lerp(lineColors.go, Math.min(far, 1));
				paint(i, color);
			}
			colorAttribute.needsUpdate = true;
		},
	};
}

/**
 * Guardrails: a white band along the top of each rail's wall with a dark post every 4 m. The
 * physics wall is solid from under the verge to the band's top; the art leaves the gaps under the
 * band open, as a real rail does.
 */
function railMesh(track: RaceTrack): THREE.Group {
	const group = new THREE.Group();
	const band: number[] = [];
	const bandIndex: number[] = [];
	const posts: number[] = [];
	const postIndex: number[] = [];
	// A quad between two points each at [x, z] with heights [lo, hi], into a list
	const quad = (
		list: number[],
		index: number[],
		a: [number, number, number, number],
		b: [number, number, number, number],
	) => {
		const base = list.length / 3;
		list.push(a[0], a[2], a[1], a[0], a[3], a[1]);
		list.push(b[0], b[2], b[1], b[0], b[3], b[1]);
		index.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
	};
	for (const rail of track.rails) {
		const p = rail.points;
		for (let i = 0; i + 5 < p.length; i += 3) {
			const dx = p[i + 3] - p[i];
			const dz = p[i + 5] - p[i + 2];
			const len = Math.hypot(dx, dz);
			if (len < 1e-3) continue;
			// Just outside the wall's inner face, so the band sits where the car meets the wall
			const ox = ((rail.side * dz) / len) * 0.05;
			const oz = ((-rail.side * dx) / len) * 0.05;
			const at = (k: number, lo: number, hi: number) =>
				[p[k] + ox, p[k + 2] + oz, p[k + 1] + lo, p[k + 1] + hi] as [
					number,
					number,
					number,
					number,
				];
			quad(band, bandIndex, at(i, 0.5, railHeight), at(i + 3, 0.5, railHeight));
			// A post every other point (4 m), 12 cm wide, from below the verge to the band
			if ((i / 3) % 2 === 0) {
				const tx = (dx / len) * 0.06;
				const tz = (dz / len) * 0.06;
				const post = (s: number) =>
					[
						p[i] + ox + s * tx,
						p[i + 2] + oz + s * tz,
						p[i + 1] - 0.6,
						p[i + 1] + 0.55,
					] as [number, number, number, number];
				quad(posts, postIndex, post(-1), post(1));
			}
		}
	}
	for (const [positions, index, color] of [
		[band, bandIndex, topo.line],
		[posts, postIndex, topo.asphalt],
	] as const) {
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute(
			'position',
			new THREE.Float32BufferAttribute(positions, 3),
		);
		geometry.setIndex(index);
		geometry.computeVertexNormals();
		group.add(
			new THREE.Mesh(
				geometry,
				new THREE.MeshStandardMaterial({
					color,
					roughness: 0.7,
					side: THREE.DoubleSide,
				}),
			),
		);
	}
	return group;
}
