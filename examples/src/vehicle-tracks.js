// Race tracks for the vehicle examples: a paved circuit, an off-road stage and the mountain
// pass, run downhill or uphill. Plain JS so Node tests can build the same physics as the examples;
// types live in vehicle-tracks.d.ts.
//
// Each track is a Catmull-Rom spline through control points [x, z, elevation]: closed for a
// circuit, open from start to finish for a point to point run. The spline is resampled every
// metre, and the terrain is a height field: flat across the road at the centreline's elevation,
// blending over the shoulder into a landscape that follows the road's elevation plus some hills.
// A paved track also has its road as a triangle mesh along the spline, a little above the
// terrain, with edges that ease down onto it, so the car drives on the road it sees and can leave
// and rejoin it smoothly. Bumps are separate convex hull bodies laid across the road along a
// straight bump section, so their shape is exact rather than limited by the height field's grid.
// Where the ground beside the road drops away or rises into a bank, as between the legs of a
// mountain pass, a track with `rails` gets guardrails: thin walls along the road edge.
//
// Each track has a ground surface for its road (`surface`) and one for the land beside it
// (`verge`), names from groundSurfaces in box3d.js/wheeled-vehicles: the paved tracks are asphalt
// with grass beside them, the stage is gravel with grass beside it. The height field carries a
// material per cell, so a car that runs wide drives on grass, and createRaceTrackBodies gives the
// road, the bumps and the land their materials.

import { mountainPoints } from './vehicle-track-mountain.js';

const TAU = Math.PI * 2;

/** Guardrail height above the road (m) */
export const railHeight = 0.9;
/** Radius of the capsules the rails collide as (m): the rail is twice this thick */
export const railRadius = 0.3;

/**
 * The guardrails' collision category. A wheel sticks out past the chassis box, so against a rail
 * its cast lands on the rail's top and the car climbs it and stays there, leaning on it. The
 * chassis collides with the rails as with anything; the wheel casts skip them.
 */
export const railCategory = 1n << 62n;

/** Makes a vehicle def's wheel casts skip the guardrails */
export function wheelsIgnoreRails(def) {
	const filter = def.chassis.castFilter;
	def.chassis.castFilter = {
		...filter,
		maskBits: filter.maskBits & ~railCategory,
	};
	return def;
}

// Bump shapes, as a profile along the road: height at a distance x from the bump's centre
const profiles = {
	// Rounded, like a speed hump (the convex hull straightens its flanks)
	hump: (x, length, height) =>
		Math.abs(x) > length / 2
			? 0
			: (height * (1 + Math.cos((TAU * x) / length))) / 2,
	// Flat top with ramps a quarter of the length each
	table: (x, length, height) => {
		const ramp = length / 4;
		const d = length / 2 - Math.abs(x);
		return d <= 0 ? 0 : height * Math.min(d / ramp, 1);
	},
};

/**
 * Bumps along the bump section: `at` is the distance from the section start (m), `count` and
 * `spacing` repeat a bump, `kind` picks the profile.
 */
export const raceTracks = {
	circuit: {
		title: 'Race circuit',
		surface: 'asphalt',
		verge: 'grass',
		width: 12,
		shoulder: 10,
		hills: 3,
		roughness: 0,
		road: { sink: 0.15, ramp: 2.5 },
		points: [
			[0, -110, 0],
			[0, 40, 0],
			[12, 100, 1],
			[55, 128, 3],
			[110, 118, 6],
			[138, 78, 9],
			[128, 28, 13],
			[150, -8, 17],
			[200, -18, 20],
			[248, 10, 17],
			[285, 58, 12],
			[330, 62, 8],
			[352, 18, 5],
			[345, -50, 3],
			[322, -130, 2],
			[300, -170, 2],
			[220, -170, 2],
			[140, -170, 2],
			[70, -170, 1],
			[20, -160, 0],
		],
		start: [0, -60],
		bumpSection: [292, -170],
		bumps: [
			{
				kind: 'hump',
				at: 0,
				height: 0.03,
				length: 0.6,
				count: 3,
				spacing: 6,
				label: 'small sharp ridges',
			},
			{
				kind: 'hump',
				at: 22,
				height: 0.025,
				length: 1.2,
				count: 10,
				spacing: 1.2,
				label: 'washboard',
			},
			{
				kind: 'hump',
				at: 48,
				height: 0.08,
				length: 3.7,
				count: 2,
				spacing: 12,
				label: 'speed humps',
			},
			{
				kind: 'table',
				at: 80,
				height: 0.12,
				length: 8,
				label: 'flat topped table',
			},
			{
				kind: 'hump',
				at: 100,
				height: 0.2,
				length: 12,
				label: 'long gentle hump',
			},
			{ kind: 'hump', at: 125, height: 0.3, length: 6, label: 'big hump' },
		],
	},
	stage: {
		title: 'Off-road stage',
		surface: 'gravel',
		verge: 'grass',
		width: 8,
		shoulder: 8,
		hills: 7,
		roughness: 0.05,
		points: [
			[0, -90, 0],
			[0, 20, 2],
			[-15, 75, 6],
			[-60, 105, 11],
			[-125, 100, 17],
			[-175, 55, 23],
			[-165, 5, 28],
			[-125, -15, 30],
			[-95, -45, 24],
			[-110, -95, 16],
			[-150, -120, 10],
			[-195, -110, 7],
			[-225, -145, 5],
			[-205, -195, 4],
			[-150, -215, 3],
			[-70, -215, 2],
			[-10, -200, 1],
			[15, -150, 0],
		],
		start: [0, -50],
		bumpSection: [-150, -215],
		bumps: [
			{
				kind: 'hump',
				at: 0,
				height: 0.06,
				length: 0.8,
				count: 4,
				spacing: 5,
				label: 'small rocks',
			},
			{
				kind: 'hump',
				at: 26,
				height: 0.3,
				length: 9,
				count: 4,
				spacing: 10,
				label: 'whoops',
			},
			{ kind: 'table', at: 68, height: 0.2, length: 8, label: 'washout ledge' },
			{
				kind: 'hump',
				at: 92,
				height: 0.12,
				length: 1.8,
				count: 3,
				spacing: 3,
				label: 'ruts',
			},
			{ kind: 'hump', at: 112, height: 0.8, length: 10, label: 'jump' },
		],
	},
	// Traced from the road of a low poly map (see vehicle-track-mountain.js for the credit):
	// 5.5 km and 323 m of drop, mostly 4-10% with stretches of 15%, about twenty corners under 25 m
	// radius and a run of five hairpins. Uphill is the same road from the other end.
	downhill: mountainPass('Downhill', false),
	uphill: mountainPass('Uphill', true),
};

function mountainPass(title, reverse) {
	return {
		title,
		surface: 'asphalt',
		verge: 'grass',
		width: 9,
		shoulder: 8,
		hills: 3,
		roughness: 0,
		// A short ramp keeps the road edges clear of the cliffs between stacked legs
		road: { sink: 0.15, ramp: 1.5, strips: 12 },
		farSpread: 70,
		points: mountainPoints,
		closed: false,
		reverse,
		run: { start: 30, finish: 30 },
		rails: { drop: 3 },
		bumps: [],
	};
}

function catmullRom(p0, p1, p2, p3, t) {
	const t2 = t * t;
	const t3 = t2 * t;
	return p1.map(
		(_, i) =>
			0.5 *
			(2 * p1[i] +
				(-p0[i] + p2[i]) * t +
				(2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
				(-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3),
	);
}

// Deterministic smooth noise: a few sine octaves at fixed irrational angles
function hills(x, z, seed) {
	let h = 0;
	let amp = 1;
	let freq = 1 / 70;
	for (let o = 0; o < 4; o++) {
		const a = seed * 1.7 + o * 2.1;
		h +=
			amp *
			Math.sin((x * Math.cos(a) + z * Math.sin(a)) * freq + seed + o) *
			Math.cos((x * Math.sin(a * 1.3) - z * Math.cos(a * 0.7)) * freq * 1.3);
		amp *= 0.5;
		freq *= 2.1;
	}
	return h;
}

/**
 * How far out from the centreline the road may reach on one side (1 left, -1 right) at sample i:
 * unlimited on the outside of a corner, 85% of the tightest radius within 3 m on the inside
 */
function innerReach(line, closed) {
	const n = line.length;
	const at = (k) =>
		closed ? line[((k % n) + n) % n] : line[Math.min(Math.max(k, 0), n - 1)];
	// Signed curvature: the turn over the 6 samples (6 m), negative turning left (toward +x
	// heading +z)
	const curvature = line.map((_, k) => {
		const a = at(k - 3);
		const b = at(k + 3);
		return Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz) / 6;
	});
	return (i, side) => {
		let reach = Number.POSITIVE_INFINITY;
		for (let k = i - 3; k <= i + 3; k++) {
			const kappa =
				curvature[closed ? ((k % n) + n) % n : Math.min(Math.max(k, 0), n - 1)];
			// The inside of a left turn is the left side
			if (side * kappa < 0) reach = Math.min(reach, 0.85 / Math.abs(kappa));
		}
		return reach;
	};
}

// The racing line keeps the car's centre this far inside the road edge (m)
const lineMargin = 1.4;

/**
 * The racing line: the smoothest path inside the road, as offsets from the centreline (m, positive
 * to the left), held inside `limit(i, side)`. It follows K1999, Rémi Coulom's racing line for
 * TORCS: each point in turn moves across the road until the curvature there (of the circle
 * through it and its two neighbours) is the mean of the curvature just before and just after it.
 * Curvature then changes evenly along the line and never peaks, which opens every corner up: out
 * wide before it, across the inside at the apex, wide again after. A sweep like that only smooths
 * over a few points, so the line is solved coarse to fine: with points 32 m apart first, the rest
 * laid between them, then 16 m, 8 m and so on down to every sample. An open track starts and ends
 * on the centreline.
 */
function racingLineOffsets(centerline, closed, limit) {
	const n = centerline.length;
	const offset = new Float64Array(n);
	const px = new Float64Array(n);
	const pz = new Float64Array(n);
	const lo = new Float64Array(n);
	const hi = new Float64Array(n);
	const pinned = closed ? 0 : 12;
	for (let i = 0; i < n; i++) {
		px[i] = centerline[i].x;
		pz[i] = centerline[i].z;
		const fixed = i < pinned || i >= n - pinned;
		lo[i] = fixed ? 0 : -limit(i, -1);
		hi[i] = fixed ? 0 : limit(i, 1);
	}
	const place = (i, value) => {
		const p = centerline[i];
		offset[i] = Math.min(Math.max(value, lo[i]), hi[i]);
		// Left of the direction of travel is (tz, -tx)
		px[i] = p.x + p.tz * offset[i];
		pz[i] = p.z - p.tx * offset[i];
	};
	const gap = (i, j) =>
		Math.max(Math.hypot(px[j] - px[i], pz[j] - pz[i]), 1e-3);
	// Signed curvature of the circle through three points, the middle one given by position
	const curvatureAt = (i, x, z, k) => {
		const ux = x - px[i];
		const uz = z - pz[i];
		const vx = px[k] - x;
		const vz = pz[k] - z;
		const product =
			Math.hypot(ux, uz) *
			Math.hypot(vx, vz) *
			Math.hypot(px[k] - px[i], pz[k] - pz[i]);
		return product > 1e-9 ? (2 * (ux * vz - uz * vx)) / product : 0;
	};
	const curvature = (i, j, k) => curvatureAt(i, px[j], pz[j], k);

	for (const stride of [32, 16, 8, 4, 2, 1]) {
		// The points this level moves, evenly spread: all the way round a closed track, from the
		// first sample to the last of an open one
		const span = closed ? n : n - 1;
		const m = Math.max(Math.round(span / stride), 4);
		const nodes = [];
		for (let k = 0; k < (closed ? m : m + 1); k++)
			nodes.push(Math.round((k * span) / m));
		const count = nodes.length;
		const node = closed
			? (k) => nodes[((k % count) + count) % count]
			: (k) => nodes[Math.min(Math.max(k, 0), count - 1)];
		for (let sweep = 0; sweep < 200; sweep++) {
			for (let k = 0; k < count; k++) {
				const a = node(k - 2);
				const b = node(k - 1);
				const i = node(k);
				const c = node(k + 1);
				const d = node(k + 2);
				if (b === i || c === i) continue;
				const before = curvature(a, b, i);
				const after = curvature(i, c, d);
				const bi = gap(b, i);
				const ic = gap(i, c);
				const target = (ic * before + bi * after) / (bi + ic);
				// Where this sample's line across the road meets the chord between its neighbours
				// the curvature is zero, and from there it grows evenly with the offset
				const p = centerline[i];
				const ex = px[c] - px[b];
				const ez = pz[c] - pz[b];
				const cross = p.tz * ez + p.tx * ex;
				if (Math.abs(cross) < 1e-6) continue;
				const chord = ((px[b] - p.x) * ez - (pz[b] - p.z) * ex) / cross;
				const probe = 0.01;
				const rate =
					curvatureAt(
						b,
						p.x + p.tz * (chord + probe),
						p.z - p.tx * (chord + probe),
						c,
					) / probe;
				if (Math.abs(rate) < 1e-9) continue;
				place(i, chord + target / rate);
			}
		}
		// Lay the samples between two of this level's points on a straight run of offsets, for
		// the next level to start from
		for (let k = 0; k < (closed ? count : count - 1); k++) {
			const from = nodes[k];
			const to = k + 1 < count ? nodes[k + 1] : nodes[0] + n;
			for (let i = from + 1; i < to; i++) {
				const t = (i - from) / (to - from);
				place(i % n, offset[from] + (offset[to % n] - offset[from]) * t);
			}
		}
	}
	return offset;
}

const smoothstep = (e0, e1, x) => {
	const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1);
	return t * t * (3 - 2 * t);
};

/** Builds a track's centreline, terrain heights, bump hulls and start pose */
export function buildRaceTrack(name) {
	const def = raceTracks[name];
	const closed = def.closed !== false;
	const pts = def.reverse ? [...def.points].reverse() : def.points;
	const n = pts.length;
	const point = (i) =>
		closed ? pts[(i + n) % n] : pts[Math.min(Math.max(i, 0), n - 1)];

	// Dense spline, then resampled every metre along its length. An open track ends at its last
	// point; a closed one comes back to its first.
	const dense = [];
	for (let i = 0; i < (closed ? n : n - 1); i++) {
		const p0 = point(i - 1);
		const p1 = point(i);
		const p2 = point(i + 1);
		const p3 = point(i + 2);
		for (let k = 0; k < 60; k++) dense.push(catmullRom(p0, p1, p2, p3, k / 60));
	}
	dense.push(closed ? dense[0] : pts[n - 1]);
	const lengths = [0];
	for (let i = 1; i < dense.length; i++) {
		lengths.push(
			lengths[i - 1] +
				Math.hypot(
					dense[i][0] - dense[i - 1][0],
					dense[i][1] - dense[i - 1][1],
				),
		);
	}
	const length = lengths[lengths.length - 1];
	// A closed track's last sample is a metre short of its first; an open one has both ends
	const count = closed ? Math.floor(length) : Math.floor(length) + 1;
	const intervals = closed ? count : count - 1;
	const centerline = [];
	let j = 0;
	for (let k = 0; k < count; k++) {
		const s = (k * length) / intervals;
		while (j < lengths.length - 2 && lengths[j + 1] < s) j++;
		const t = (s - lengths[j]) / (lengths[j + 1] - lengths[j]);
		const a = dense[j];
		const b = dense[j + 1];
		centerline.push({
			s,
			x: a[0] + (b[0] - a[0]) * t,
			z: a[1] + (b[1] - a[1]) * t,
			y: a[2] + (b[2] - a[2]) * t,
		});
	}
	const sample = (k) =>
		closed
			? centerline[((k % count) + count) % count]
			: centerline[Math.min(Math.max(k, 0), count - 1)];
	for (let k = 0; k < count; k++) {
		const a = sample(k - 1);
		const b = sample(k + 1);
		const d = Math.hypot(b.x - a.x, b.z - a.z);
		centerline[k].tx = (b.x - a.x) / d;
		centerline[k].tz = (b.z - a.z) / d;
	}

	const nearestIndex = (x, z) => {
		let best = 0;
		let bestD = Number.POSITIVE_INFINITY;
		for (let k = 0; k < count; k++) {
			const d = (centerline[k].x - x) ** 2 + (centerline[k].z - z) ** 2;
			if (d < bestD) {
				bestD = d;
				best = k;
			}
		}
		return best;
	};
	const at = (s) => centerline[((Math.round(s) % count) + count) % count];

	// The bump section is level, so the bumps sit on a flat road
	const hasBumps = def.bumps.length > 0;
	const bumpStart = hasBumps
		? nearestIndex(def.bumpSection[0], def.bumpSection[1])
		: 0;
	const bumpEnd = hasBumps
		? bumpStart +
			Math.max(
				...def.bumps.map(
					(b) => b.at + (b.count ?? 1) * (b.spacing ?? 0) + b.length,
				),
			) +
			10
		: 0;
	const flatY = centerline[bumpStart].y;
	for (let k = bumpStart - 15; hasBumps && k <= bumpEnd + 15; k++) {
		const c = centerline[((k % count) + count) % count];
		const w = Math.min(
			smoothstep(bumpStart - 15, bumpStart, k),
			1 - smoothstep(bumpEnd, bumpEnd + 15, k),
		);
		c.y += (flatY - c.y) * w;
	}

	// Spatial hash of the centreline for the terrain queries
	const bucket = 10;
	const grid = new Map();
	const key = (gx, gz) => gx * 65536 + gz;
	for (const c of centerline) {
		const k = key(Math.floor(c.x / bucket), Math.floor(c.z / bucket));
		if (!grid.has(k)) grid.set(k, []);
		grid.get(k).push(c);
	}
	const near = (x, z, radius) => {
		const out = [];
		const r = Math.ceil(radius / bucket);
		const gx = Math.floor(x / bucket);
		const gz = Math.floor(z / bucket);
		for (let ix = -r; ix <= r; ix++) {
			for (let iz = -r; iz <= r; iz++) {
				for (const c of grid.get(key(gx + ix, gz + iz)) ?? []) out.push(c);
			}
		}
		return out;
	};

	/** Distance to the centreline and the road height there */
	function roadAt(x, z) {
		let best = null;
		let bestD = Number.POSITIVE_INFINITY;
		for (const c of near(x, z, 40)) {
			// Distance to the segment towards the next sample, so the road edge is smooth
			const dx = x - c.x;
			const dz = z - c.z;
			const along = Math.max(-0.5, Math.min(0.5, dx * c.tx + dz * c.tz));
			const d = Math.hypot(dx - along * c.tx, dz - along * c.tz);
			if (d < bestD) {
				bestD = d;
				best = c;
			}
		}
		return best ? { distance: bestD, y: best.y, sample: best } : null;
	}

	// Height field covering the track with a 60 m margin
	const cell = 2;
	const margin = 80;
	const xs = centerline.map((c) => c.x);
	const zs = centerline.map((c) => c.z);
	const x0 = Math.floor((Math.min(...xs) - margin) / cell) * cell;
	const z0 = Math.floor((Math.min(...zs) - margin) / cell) * cell;
	const countX = Math.ceil((Math.max(...xs) + margin - x0) / cell) + 1;
	const countZ = Math.ceil((Math.max(...zs) + margin - z0) / cell) + 1;
	const half = def.width / 2;
	// A paved road sits `sink` above the terrain under it, and its edges ease down to the terrain
	// over `ramp` metres; the landscape blends in beyond that
	const sink = def.road?.sink ?? 0;
	const ramp = def.road?.ramp ?? 0;
	const verge = half + ramp;
	const seed = name.length;
	// The landscape follows the road's elevation nearby: a Gaussian weighted average of the
	// centreline heights, fading to ground level far from the road. Computed on a coarse grid
	// and interpolated, since it only varies over tens of metres.
	const coarse = 4;
	const cx = Math.ceil((countX * cell) / coarse) + 2;
	const cz = Math.ceil((countZ * cell) / coarse) + 2;
	const baseGrid = new Float32Array(cx * cz);
	// Near the road a narrow average follows it closely; further out it hands over to a wide one,
	// so the land never drops away where the narrow average runs out of road. Past 4 far spreads
	// from any road the land falls to height 0. A track with land far from its road (a mountain
	// pass) sets a wider far spread, and its land falls to the mean road height instead.
	const nearSpread = 12;
	const farSpread = def.farSpread ?? 40;
	const reach = 4 * farSpread;
	const farFloor = def.farSpread
		? centerline.reduce((sum, c) => sum + c.y, 0) / count
		: 0;
	for (let iz = 0; iz < cz; iz++) {
		const z = z0 + iz * coarse;
		// Only samples within reach of this row can count; the order stays the centreline's, so
		// the sums come out the same as over the whole line
		const band = centerline.filter((c) => Math.abs(c.z - z) <= reach);
		for (let ix = 0; ix < cx; ix++) {
			const x = x0 + ix * coarse;
			let wn = 0;
			let yn = 0;
			let wf = 1e-3;
			let yf = 1e-3 * farFloor;
			for (const c of band) {
				const d2 = (c.x - x) ** 2 + (c.z - z) ** 2;
				if (d2 > 16 * farSpread * farSpread) continue;
				const w = Math.exp(-d2 / (2 * farSpread * farSpread));
				wf += w;
				yf += w * c.y;
				if (d2 < 16 * nearSpread * nearSpread) {
					const v = Math.exp(-d2 / (2 * nearSpread * nearSpread));
					wn += v;
					yn += v * c.y;
				}
			}
			baseGrid[iz * cx + ix] = (yn + 0.3 * (yf / wf)) / (wn + 0.3);
		}
	}
	const baseAt = (x, z) => {
		const fx = (x - x0) / coarse;
		const fz = (z - z0) / coarse;
		const ix = Math.min(Math.floor(fx), cx - 2);
		const iz = Math.min(Math.floor(fz), cz - 2);
		const tx = fx - ix;
		const tz = fz - iz;
		const g = (i, k) => baseGrid[(iz + k) * cx + ix + i];
		return (
			(g(0, 0) * (1 - tx) + g(1, 0) * tx) * (1 - tz) +
			(g(0, 1) * (1 - tx) + g(1, 1) * tx) * tz
		);
	};
	// 1 along the bump section, easing to 0 over 5 m beyond each end
	const sectionFrom = centerline[bumpStart % centerline.length].s;
	const sectionLength = bumpEnd - bumpStart;
	const inBumpSection = (s) => {
		const d = (((s - sectionFrom) % length) + length) % length;
		const outside =
			d <= sectionLength ? 0 : Math.min(d - sectionLength, length - d);
		return 1 - smoothstep(0, 5, outside);
	};
	const heights = new Array(countX * countZ);
	// Each height's distance to the centreline, for the cells' ground surfaces below
	const distances = new Float32Array(countX * countZ);
	for (let iz = 0; iz < countZ; iz++) {
		for (let ix = 0; ix < countX; ix++) {
			const x = x0 + ix * cell;
			const z = z0 + iz * cell;
			const base = baseAt(x, z);
			const road = roadAt(x, z);
			const d = road ? road.distance : Number.POSITIVE_INFINITY;
			distances[iz * countX + ix] = d;
			const away = smoothstep(
				verge + def.shoulder,
				verge + def.shoulder + 30,
				d,
			);
			const land = base + def.hills * hills(x, z, seed) * away;
			const onRoad = 1 - smoothstep(verge, verge + def.shoulder, d);
			const roadY = road ? road.y - sink : land;
			let h = land + (roadY - land) * onRoad;
			// Loose surface: small irregularities everywhere off the bump section, which stays flat
			// under the bump hulls
			if (def.roughness > 0) {
				const flat = road ? onRoad * inBumpSection(road.sample.s) : 0;
				h +=
					(1 - flat) *
					def.roughness *
					Math.sin(x * 1.7 + z * 0.9) *
					Math.sin(z * 1.3 - x * 0.6);
			}
			// The land rises 12 m into a bank around the edge of the field, so nothing drives off it
			const edge = Math.min(ix, iz, countX - 1 - ix, countZ - 1 - iz) * cell;
			h += 12 * (1 - smoothstep(0, 30, edge));
			heights[iz * countX + ix] = h;
		}
	}

	// The ground surface of each height field cell, by how far its centre is from the centreline
	// (the mean of its corners'): 1 (the road's surface) on the road, 0 (the verge's) beyond. An
	// unpaved road's loose surface reaches a metre past the edge lines; on a paved track the road
	// mesh lies over its cells.
	const roadReach = def.road ? half : half + 1;
	/**
	 * The ground surface a wheel at (x, z) drives on: on a paved track the road mesh's (out to the
	 * foot of its ramp, `verge`), on an unpaved one the cell's, by the same reach as the cells
	 */
	function surfaceAt(x, z) {
		const road = roadAt(x, z);
		const reach = def.road ? verge : roadReach;
		return road && road.distance <= reach ? def.surface : def.verge;
	}
	const cellSurfaces = new Uint8Array((countX - 1) * (countZ - 1));
	for (let iz = 0; iz < countZ - 1; iz++) {
		for (let ix = 0; ix < countX - 1; ix++) {
			const i = iz * countX + ix;
			const d =
				(distances[i] +
					distances[i + 1] +
					distances[i + countX] +
					distances[i + countX + 1]) /
				4;
			cellSurfaces[iz * (countX - 1) + ix] = d <= roadReach ? 1 : 0;
		}
	}

	/** The height field's surface at (x, z), on the same triangles the physics and the art use */
	function groundAt(x, z) {
		const fx = Math.min(Math.max((x - x0) / cell, 0), countX - 1.001);
		const fz = Math.min(Math.max((z - z0) / cell, 0), countZ - 1.001);
		const ix = Math.floor(fx);
		const iz = Math.floor(fz);
		const u = fx - ix;
		const v = fz - iz;
		const h = (i, k) => heights[(iz + k) * countX + ix + i];
		// Each cell is split along the diagonal from (1, 0) to (0, 1)
		if (u + v <= 1)
			return h(0, 0) + (h(1, 0) - h(0, 0)) * u + (h(0, 1) - h(0, 0)) * v;
		return (
			h(1, 1) + (h(0, 1) - h(1, 1)) * (1 - u) + (h(1, 0) - h(1, 1)) * (1 - v)
		);
	}

	// The paved road: flat across at the centreline's height, then easing down past each edge to
	// 3 cm under the terrain, level where it leaves the road and where it meets the ground. Each
	// sample has a row of points across it; `verge` is 0 on the road and rises to 1 at the outer
	// edge of the ramp. On a mountain pass the ground beside the ramp can be a cliff down to the
	// leg below (the height field's 2 m cells smear it toward the road), so there the ramp stops a
	// metre down rather than following it.
	// In a hairpin tighter than the verge, the rows across the inside would cross each other and
	// fold the mesh over, so on the inside of a corner no point goes further out than 85% of the
	// tightest radius within 3 m.
	const reachInside = innerReach(centerline, closed);
	let roadMesh = null;
	if (def.road) {
		const steps = [0, 0.25, 0.5, 0.75, 1];
		// [side, t, f]: f × half out to the road edge, then t of the ramp. Each row is level across
		// and turns with the road, so on a graded corner two rows are level lines at different
		// heights and headings, and the quad between them twists: its triangles meet at a crease a
		// few millimetres high, which the dampers feel as chatter. `strips` splits the road across
		// into that many equal quads, and the crease shrinks with the square of their width. Every
		// split is also a seam along the road that a chassis touching down can snag on, most of all
		// one down the middle where a car lands, so an odd count (no centre seam) suits a track
		// with jumps.
		const strips = def.road.strips ?? 1;
		const inside = [];
		for (let k = 1; k < strips; k++) {
			const w = -1 + (2 * k) / strips;
			inside.push([Math.sign(w) || 1, 0, Math.abs(w)]);
		}
		const across = [
			...[...steps].reverse().map((t) => [-1, t, 1]),
			...inside,
			...steps.map((t) => [1, t, 1]),
		];
		const positions = [];
		const vergeAmount = [];
		for (let i = 0; i < count; i++) {
			const c = centerline[i];
			// Left of the direction of travel is +x when it is +z, so the normal is (tz, -tx)
			const out = (side, w) => Math.min(w, reachInside(i, side));
			const ends = [-1, 1].map((side) =>
				Math.max(
					groundAt(
						c.x + c.tz * side * out(side, verge),
						c.z - c.tx * side * out(side, verge),
					) - 0.03,
					c.y - 1,
				),
			);
			for (const [side, t, f] of across) {
				const w = side * out(side, f * half + ramp * t);
				const end = ends[side < 0 ? 0 : 1];
				positions.push(
					c.x + c.tz * w,
					c.y + (end - c.y) * smoothstep(0, 1, t),
					c.z - c.tx * w,
				);
				vergeAmount.push(t);
			}
		}
		const m = across.length;
		const indices = [];
		for (let i = 0; i < (closed ? count : count - 1); i++) {
			const next = ((i + 1) % count) * m;
			for (let j = 0; j < m - 1; j++) {
				const a = i * m + j;
				const b = next + j;
				// Wound counter-clockwise seen from above, so the faces point up
				indices.push(a, b, a + 1, a + 1, b, b + 1);
			}
		}
		roadMesh = { positions, indices, verge: vergeAmount };
	}

	// Bumps: convex hulls across the road at the flat section's height
	const bumps = [];
	const sampleProfile = (kind, len, height) => {
		const out = [];
		const steps = 12;
		for (let k = 0; k <= steps; k++) {
			const u = -len / 2 + (k / steps) * len;
			out.push([u, profiles[kind](u, len, height)]);
		}
		return out;
	};
	for (const b of def.bumps) {
		for (let r = 0; r < (b.count ?? 1); r++) {
			const c = at(bumpStart + b.at + r * (b.spacing ?? 0) + b.length / 2);
			const yaw = Math.atan2(c.tx, c.tz);
			const points = [];
			for (const [u, h] of sampleProfile(b.kind, b.length, b.height)) {
				// Local frame: z along the road, x across it, y up. The full profile spans the road
				// and the base sits 5 cm under the ground beside it so the bump is seated; past each
				// edge the bump ramps down over 2.5 m, so a car rejoining from the verge meets a
				// slope, not a wall.
				for (const w of [-half, half]) points.push(w, h, u);
				for (const w of [-half - 2.5, half + 2.5])
					points.push(w, -0.05 - sink, u);
			}
			bumps.push({
				kind: b.kind,
				label: b.label,
				height: b.height,
				length: b.length,
				position: [c.x, flatY, c.z],
				yaw,
				points,
			});
		}
	}

	// Guardrails along each side where the ground a few metres past the road edge sits more than
	// `rails.drop` above or below the road: the cliffs and banks between the stacked legs of a
	// mountain pass. Each stretch grows 8 m both ways, gaps under 20 m close and stretches under
	// 15 m go, so the rails run in whole lengths. Open tracks only: a stretch does not wrap.
	const rails = [];
	if (def.rails) {
		const probes = [
			verge + 2,
			verge + def.shoulder / 2,
			verge + def.shoulder + 4,
		];
		const offset = half + 0.6;
		for (const side of [-1, 1]) {
			const need = centerline.map((c) =>
				probes.some(
					(d) =>
						Math.abs(
							groundAt(c.x + c.tz * side * d, c.z - c.tx * side * d) - c.y,
						) > def.rails.drop,
				),
			);
			const grown = need.map((_, i) => {
				for (let k = Math.max(0, i - 8); k <= Math.min(count - 1, i + 8); k++) {
					if (need[k]) return true;
				}
				return false;
			});
			let runs = [];
			for (let i = 0; i < count; i++) {
				// Not round the inside of a hairpin, where the rail line would cross itself
				if (!grown[i] || reachInside(i, side) < offset + 1) continue;
				const last = runs[runs.length - 1];
				if (last && i - last[1] < 20) last[1] = i;
				else runs.push([i, i]);
			}
			runs = runs.filter(([a, b]) => b - a >= 15);
			for (const [a, b] of runs) {
				const points = [];
				for (let i = a; i <= b; i += 2) {
					const c = centerline[Math.min(i, b)];
					points.push(
						c.x + c.tz * side * offset,
						c.y,
						c.z - c.tx * side * offset,
					);
				}
				rails.push({ side, from: a, to: b, points });
			}
		}
	}

	// The racing line, one point for each centreline sample. Inside a hairpin the road itself
	// stops short of its full width (reachInside), so the line does too.
	const lineOffsets = racingLineOffsets(centerline, closed, (i, side) =>
		Math.max(0, Math.min(half, reachInside(i, side)) - lineMargin),
	);
	const racingLine = centerline.map((c, i) => {
		const x = c.x + c.tz * lineOffsets[i];
		const z = c.z - c.tx * lineOffsets[i];
		return {
			x,
			y: def.road ? c.y : groundAt(x, z),
			z,
			offset: lineOffsets[i],
			curvature: 0,
		};
	});
	{
		// Signed curvature (1/m, negative turning left as for the centreline): the turn of the
		// line's own heading over the samples 3 either side, by the distance between them
		const lineAt = (k) =>
			closed
				? racingLine[((k % count) + count) % count]
				: racingLine[Math.min(Math.max(k, 0), count - 1)];
		const heading = racingLine.map((_, i) => {
			const a = lineAt(i - 1);
			const b = lineAt(i + 1);
			return Math.atan2(b.x - a.x, b.z - a.z);
		});
		const headingAt = (k) =>
			heading[
				closed
					? ((k % count) + count) % count
					: Math.min(Math.max(k, 0), count - 1)
			];
		for (let i = 0; i < count; i++) {
			let turn = headingAt(i - 3) - headingAt(i + 3);
			turn = Math.atan2(Math.sin(turn), Math.cos(turn));
			let distance = 0;
			for (let k = i - 3; k < i + 3; k++) {
				const a = lineAt(k);
				const b = lineAt(k + 1);
				distance += Math.hypot(b.x - a.x, b.z - a.z);
			}
			racingLine[i].curvature = distance > 0 ? turn / distance : 0;
		}
	}

	const pose = (c) => ({
		position: [c.x, c.y, c.z],
		yaw: Math.atan2(c.tx, c.tz),
		s: c.s,
	});
	const s0 = closed
		? at(nearestIndex(def.start[0], def.start[1]))
		: centerline[Math.round(def.run.start)];
	return {
		name,
		title: def.title,
		surface: def.surface,
		verge: def.verge,
		width: def.width,
		closed,
		length,
		centerline,
		racingLine,
		bumpSection: hasBumps ? { from: bumpStart, to: bumpEnd } : null,
		field: {
			heights,
			countX,
			countZ,
			cell,
			origin: [x0, z0],
			materialIndices: cellSurfaces,
			surfaces: [def.verge, def.surface],
		},
		road: roadMesh,
		bumps,
		rails,
		start: pose(s0),
		finish: closed
			? null
			: pose(centerline[count - 1 - Math.round(def.run.finish)]),
		roadAt,
		groundAt,
		surfaceAt,
	};
}

/**
 * The side grip a car's front tires have cornering at `speed` (m/s): `car.grip`, and more of it
 * the slower the car goes when the tire has slide speed grip (`car.slideSpeedGrip` and
 * `car.slideSpeedReference`, as on b3WheeledVehicleTire; left out, none, and the tire's default
 * reference of 3 m/s). Cornering at its peak slip angle (`car.peakAngle`) a tire slides sideways
 * at the car's speed times the sine of that angle. A tire with speed grip (`car.speedGrip` and
 * `car.speedGripReference`; left out, none, and the default reference of 10 m/s) has more or
 * less of it by the car's speed alone: a negative one takes grip away at low speed.
 */
export function tireGripAtSpeed(car, speed) {
	let grip = car.grip;
	if (car.speedGrip) {
		const reference = car.speedGripReference > 0 ? car.speedGripReference : 10;
		const r2 = reference * reference;
		grip *= 1 + (car.speedGrip * r2) / (r2 + speed * speed);
	}
	const slideGrip = car.slideSpeedGrip > 0 ? car.slideSpeedGrip : 0;
	if (slideGrip === 0) return grip;
	// Left out, the tire's own default (b3DefaultWheeledVehicleDef): 3 m/s
	const reference = car.slideSpeedReference > 0 ? car.slideSpeedReference : 3;
	const slide = speed * Math.sin(car.peakAngle);
	const r2 = reference * reference;
	return grip * (1 + (slideGrip * r2) / (r2 + slide * slide));
}

/**
 * The fastest a car may be at each racing line sample and still make every corner ahead (m/s):
 * the speed its tires can hold round the line there, and the speed it can still brake from for
 * the corners after it. Braking shares the tires with cornering (a friction circle), so a corner
 * that tightens as the car brakes for it leaves less to brake with. Downhill there is less to
 * brake with too.
 *
 * `car` has the front tires' `grip` (lateral peak friction) and `peakAngle` (the slip angle of
 * that peak, radians), the `wheelbase` (m) and the steering's `maxAngle` (radians) and
 * `speedReference` (m/s). `pace` is the share of the grip to plan with: 0.9 leaves a tenth in hand.
 * A tire with slide speed grip (`slideSpeedGrip` and `slideSpeedReference`, as on
 * b3WheeledVehicleTire; left out, none) grips harder the slower its contact patch slides, so the
 * plan uses the grip the tire has at each speed: cornering at its peak slip angle it slides
 * sideways at the car's speed times the sine of that angle.
 */
export function racingLineSpeeds(track, car, pace = 0.9) {
	// With no grip to plan with, the braking pass below would divide by zero and return NaN
	if (!(pace > 0))
		throw new RangeError(`racingLineSpeeds: pace must be above 0, got ${pace}`);
	const line = track.racingLine;
	const n = line.length;
	const g = 9.81;
	const gripAt = (v) => tireGripAtSpeed(car, v);
	const lateralAt = (v) => pace * gripAt(v) * g;
	const speeds = new Float32Array(n);
	// The lock the steering has at a speed, less the lock the corner takes there: the wheelbase
	// over the radius to follow it, plus the front tires' slip angle, which grows with the
	// cornering force up to their peak. The steering turns less the faster the car goes, so in a
	// fast bend it runs out of lock before the tires run out of grip.
	const lockLeft = (v, kappa) => {
		const x = car.speedReference > 0 ? v / car.speedReference : 0;
		const slip = car.peakAngle * Math.min((v * v * kappa) / (gripAt(v) * g), 1);
		return car.maxAngle / (1 + x * x) - car.wheelbase * kappa - slip;
	};
	for (let i = 0; i < n; i++) {
		const kappa = Math.max(Math.abs(line[i].curvature), 1e-6);
		let v = Math.min(Math.sqrt(lateralAt(0) / kappa), 120);
		// The grip depends on the speed, which depends on the grip: a few rounds settle it
		if (car.slideSpeedGrip > 0 || car.speedGrip) {
			for (let round = 0; round < 6; round++) {
				v = Math.min(Math.sqrt(lateralAt(v) / kappa), 120);
			}
		}
		if (lockLeft(v, kappa) < 0) {
			// The fastest speed that still has the lock, never under a walking pace round a
			// hairpin tighter than full lock can turn
			let low = 3;
			for (let step = 0; step < 24 && lockLeft(low, kappa) >= 0; step++) {
				const mid = (low + v) / 2;
				if (lockLeft(mid, kappa) >= 0) low = mid;
				else v = mid;
			}
			v = low;
		}
		speeds[i] = v;
	}
	// Backward from each corner: how fast the car may arrive a sample earlier and still be down
	// to this sample's speed. Twice round a closed track, so the corners after the line's first
	// sample count for its last ones.
	const last = track.closed ? 2 * n - 1 : n - 2;
	for (let k = last; k >= 0; k--) {
		const i = k % n;
		const j = (k + 1) % n;
		const a = line[i];
		const b = line[j];
		const ds = Math.hypot(b.x - a.x, b.z - a.z);
		const v = speeds[j];
		// The share of the grip the corner at the next sample already takes
		const lateral = lateralAt(v);
		const used = Math.min((v * v * Math.abs(b.curvature)) / lateral, 1);
		const grade = ds > 0 ? (b.y - a.y) / ds : 0;
		const braking = Math.max(
			0.8 * lateral * Math.sqrt(1 - used * used) + g * Math.min(grade, 0),
			1,
		);
		speeds[i] = Math.min(speeds[i], Math.sqrt(v * v + 2 * braking * ds));
	}
	return speeds;
}

/**
 * Creates the track's static bodies: the terrain height field, the road mesh (on a paved track)
 * and the bump hulls. The height field and mesh data outlive the world: free them with
 * `b3DestroyHeightField(field)` and `b3DestroyMesh(mesh)` after destroying it.
 *
 * Pass groundSurfaceMaterial from box3d.js/wheeled-vehicles as `surfaceMaterial`, so the road,
 * the bumps and the land beside the road get the friction and the userMaterialId of their ground
 * surface (see createGroundHandling there). Left out, everything has the default material.
 */
export function createRaceTrackBodies(b3, world, track, options = {}) {
	const { heights, countX, countZ, cell, origin, materialIndices, surfaces } =
		track.field;
	const { surfaceMaterial } = options;
	const material = (name) =>
		surfaceMaterial
			? surfaceMaterial(b3, name)
			: b3.b3DefaultShapeDef().baseMaterial;
	const surfaceDef = (name) => {
		const def = b3.b3DefaultShapeDef();
		def.baseMaterial = material(name);
		return def;
	};
	const field = b3.b3CreateHeightField(
		heights,
		countX,
		countZ,
		[cell, 1, cell],
		{ materialIndices },
	);
	const groundDef = b3.b3DefaultBodyDef();
	groundDef.position = [origin[0], 0, origin[1]];
	const ground = b3.b3CreateBody(world, groundDef);
	b3.b3CreateHeightFieldShape(
		ground,
		surfaceDef(track.verge),
		field,
		surfaces.map(material),
	);
	let road = null;
	let mesh = null;
	if (track.road) {
		// With its edges identified: a car that bottoms out on the road slides on its floor, and
		// an edge between two of the road's triangles that is not marked flat catches it. Landing
		// the circuit's big hump, one such edge took the sports car from 120 to 61 km/h in a step
		// and threw it end over end.
		mesh = b3.b3CreateMesh(
			new Float32Array(track.road.positions),
			new Uint32Array(track.road.indices),
			{ identifyEdges: true },
		);
		road = b3.b3CreateBody(world, b3.b3DefaultBodyDef());
		// Flush on the surface, so the wheels sit where the road is drawn
		const shapeDef = surfaceDef(track.surface);
		shapeDef.meshRestOffset = 0;
		b3.b3CreateMeshShape(road, shapeDef, mesh, [1, 1, 1]);
	}
	const bumpBodies = [];
	for (const bump of track.bumps) {
		const def = b3.b3DefaultBodyDef();
		def.position = bump.position;
		const s = Math.sin(bump.yaw / 2);
		def.rotation = [0, s, 0, Math.cos(bump.yaw / 2)];
		const body = b3.b3CreateBody(world, def);
		const hull = b3.b3CreateHull(bump.points);
		b3.b3CreateHullShape(body, surfaceDef(track.surface), hull);
		b3.b3DestroyHull(hull);
		bumpBodies.push(body);
	}
	// Guardrails: two rows of capsules end to end along the rail line, their road side on it,
	// covering the 0.9 m above the road. Not a box per 2 m of rail: the corner of the chassis
	// catches on the joint between two boxes, even in a straight line, and the car stops dead
	// (80 to 0 km/h at over 100 g in a 5 degree brush). Capsules that share their end points make
	// one smooth surface, and the car slides along it.
	let rails = null;
	if (track.rails.length) {
		rails = b3.b3CreateBody(world, b3.b3DefaultBodyDef());
		const railDef = b3.b3DefaultShapeDef();
		railDef.filter = { ...railDef.filter, categoryBits: railCategory };
		// Slippery, so a car that meets a rail at an angle slides along it rather than stopping dead
		railDef.baseMaterial = { ...railDef.baseMaterial, friction: 0.1 };
		for (const rail of track.rails) {
			const p = rail.points;
			const count = p.length / 3;
			// One offset per rail point, outward from the road, across the direction the rail has
			// there (from the point before to the point after). The two capsules that meet at a
			// point then end on the same spot, also in a bend, where an offset per segment would
			// leave two caps side by side.
			const offsets = new Float64Array(count * 2);
			for (let k = 0; k < count; k++) {
				const a = Math.max(k - 1, 0) * 3;
				const b = Math.min(k + 1, count - 1) * 3;
				const dx = p[b] - p[a];
				const dz = p[b + 2] - p[a + 2];
				const len = Math.hypot(dx, dz);
				if (len < 1e-6) continue;
				// The left normal (dz, -dx) on the left side (+1)
				offsets[k * 2] = ((rail.side * dz) / len) * railRadius;
				offsets[k * 2 + 1] = ((-rail.side * dx) / len) * railRadius;
			}
			for (let k = 0; k + 1 < count; k++) {
				const i = k * 3;
				const x1 = p[i] + offsets[k * 2];
				const z1 = p[i + 2] + offsets[k * 2 + 1];
				const x2 = p[i + 3] + offsets[k * 2 + 2];
				const z2 = p[i + 5] + offsets[k * 2 + 3];
				if (Math.hypot(x2 - x1, p[i + 4] - p[i + 1], z2 - z1) < 1e-3) continue;
				for (const y of [railRadius, railHeight - railRadius]) {
					b3.b3CreateCapsuleShape(rails, railDef, {
						center1: [x1, p[i + 1] + y, z1],
						center2: [x2, p[i + 4] + y, z2],
						radius: railRadius,
					});
				}
			}
		}
	}
	// Invisible walls just inside the edge of the field, behind the bank
	const width = (countX - 1) * cell;
	const depth = (countZ - 1) * cell;
	let top = 0;
	for (const h of heights) top = Math.max(top, h);
	top += 20;
	const walls = [];
	for (const [cx, cz, hx, hz] of [
		[origin[0] + 5, origin[1] + depth / 2, 1, depth / 2],
		[origin[0] + width - 5, origin[1] + depth / 2, 1, depth / 2],
		[origin[0] + width / 2, origin[1] + 5, width / 2, 1],
		[origin[0] + width / 2, origin[1] + depth - 5, width / 2, 1],
	]) {
		const def = b3.b3DefaultBodyDef();
		def.position = [cx, 0, cz];
		const wall = b3.b3CreateBody(world, def);
		b3.b3CreateBoxShape(wall, b3.b3DefaultShapeDef(), hx, top, hz);
		walls.push(wall);
	}
	return { ground, road, bumpBodies, rails, walls, field, mesh };
}
