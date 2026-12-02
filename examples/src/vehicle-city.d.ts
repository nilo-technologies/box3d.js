import type {
	Box3DModule,
	b3BodyId,
	b3SurfaceMaterial,
	b3Vec3,
	b3WheeledVehicleId,
	b3WheeledVehicleWheelDef,
	b3WorldId,
} from 'box3d.js';
import type {
	WheeledVehicleGroundHandling,
	WheeledVehicleGroundSurfaceName,
	WheeledVehiclePreset,
	WheeledVehiclePresetName,
} from 'box3d.js/wheeled-vehicles';

/** The city's dimensions (m) */
export const cityLayout: {
	/** Blocks along x and z */
	blocks: [number, number];
	/** A block, kerb to kerb */
	block: number;
	/** A street, kerb to kerb: a parking lane, two driving lanes and a parking lane */
	street: number;
	lane: number;
	parking: number;
	sidewalk: number;
	kerb: number;
	/** The lanes stop this far from a junction's centre, and the turns between them start */
	turnInset: number;
	/** Length of a parking bay along the kerb */
	bay: number;
	/** A car park bay, across and along the car */
	lotBay: [number, number];
	/** Width of the open ground between the outer sidewalk and the city wall */
	border: number;
	wallHeight: number;
};

/** A rectangle on the ground: its centre and half extents */
export interface CityRect {
	x: number;
	z: number;
	hx: number;
	hz: number;
}

/** A junction, where two streets cross */
export interface CityNode {
	id: number;
	x: number;
	z: number;
	/** Lanes leaving and arriving */
	out: number[];
	in: number[];
}

/** One direction of a street between two junctions, on the right of its centreline */
export interface CityLane {
	id: number;
	from: number;
	to: number;
	/** Unit direction, along x or z */
	dx: number;
	dz: number;
	yaw: number;
	/** [x, z] where the lane starts and ends, a turn inset from each junction */
	start: [number, number];
	end: [number, number];
	length: number;
	/** Has parking bays along its kerb */
	parking: boolean;
	/** Indices into the city's bays */
	bays: number[];
}

export interface CityBlock extends CityRect {
	kind: 'buildings' | 'park' | 'carPark';
}

export interface CityBuilding extends CityRect {
	height: number;
	/** Which of four wall tones */
	tone: number;
}

export interface CityTree {
	x: number;
	z: number;
	height: number;
	/** Of the crown */
	radius: number;
}

export interface CityBay {
	kind: 'street' | 'lot';
	/** The lane a street bay runs along, -1 in the car park */
	lane: number;
	x: number;
	z: number;
	yaw: number;
}

export interface City {
	seed: number;
	/** x of the streets that run along z, and z of those that run along x */
	streetsX: number[];
	streetsZ: number[];
	/** Half extents of the streets, out to the outer kerb */
	extent: [number, number];
	/** Half extents of the ground inside the city wall */
	limit: [number, number];
	nodes: CityNode[];
	lanes: CityLane[];
	blocks: CityBlock[];
	buildings: CityBuilding[];
	trees: CityTree[];
	bays: CityBay[];
	/** The outer sidewalk, as four strips */
	sidewalks: CityRect[];
	walls: CityRect[];
	/** The lane the player starts in */
	startLane: number;
	start: { position: b3Vec3; yaw: number };
}

export function buildCity(seed?: number): City;

/**
 * The ground, the raised blocks and sidewalks, the buildings, the tree trunks and the city wall.
 * Pass groundSurfaceMaterial from box3d.js/wheeled-vehicles as `surfaceMaterial` for the ground
 * surfaces: asphalt streets, car park and open ground, concrete sidewalks and blocks, a grass park.
 */
export function createCityBodies(
	b3: Box3DModule,
	world: b3WorldId,
	city: City,
	options?: {
		surfaceMaterial?: (
			b3: Box3DModule,
			surface: WheeledVehicleGroundSurfaceName,
		) => b3SurfaceMaterial;
	},
): { bodies: b3BodyId[] };

/** Paint for the city cars */
export const cityCarColors: number[];

/** A car of the city, parked or driving: a wheeled vehicle on a dynamic chassis */
export interface CityCar {
	index: number;
	name: WheeledVehiclePresetName;
	color: number;
	chassis: b3BodyId;
	vehicle: b3WheeledVehicleId;
	halfExtents: b3Vec3;
	wheels: b3WheeledVehicleWheelDef[];
	/** The handling of the ground under its wheels, when createCityTraffic was given createGroundHandling */
	ground: WheeledVehicleGroundHandling | null;
	parked: boolean;
	/** Brake lights, 0 to 1 */
	braking: number;
	/** Where it started */
	home: { position: b3Vec3; yaw: number };
	/** As of the last step */
	x: number;
	z: number;
	yaw: number;
	speed: number;
	/** 1 upright, 0 on its side */
	up: number;
	/** How long it has stood waiting (s) */
	waiting: number;
	/** Times it backed out of where it was stuck since it last got going */
	attempts: number;
	/** Times it was moved to another street */
	relocations: number;
}

export interface CityTraffic {
	cars: CityCar[];
	/**
	 * Sets the drivers' inputs for the next world step. `others` are the chassis of the caller's
	 * own cars: the traffic keeps its distance from them.
	 */
	step(dt: number, others?: b3BodyId[]): void;
	/** Stops the drivers where they are, or lets them go on */
	setPaused(paused: boolean): void;
	/** Puts every car back where it started, parked or driving */
	reset(): void;
	/** The index of the car that has each junction, -1 for none */
	holders(): number[];
	/**
	 * Frees what the cars hold outside the world: their ground handling's state buffers. Call it
	 * when the city is done with, before or after destroying the world.
	 */
	destroy(): void;
}

/**
 * Fills the city with cars: `street` parked along the kerbs (24), `lot` in the car park (10) and
 * `moving` driving around (12). `presets` is wheeledVehiclePresets from box3d.js/wheeled-vehicles,
 * `createChassis` its createWheeledVehicleChassis (without it each car is a plain box) and
 * `createGroundHandling` its createGroundHandling (without it the tires ignore the ground surface).
 */
export function createCityTraffic(
	b3: Box3DModule,
	world: b3WorldId,
	city: City,
	presets: Record<WheeledVehiclePresetName, WheeledVehiclePreset>,
	options?: {
		moving?: number;
		street?: number;
		lot?: number;
		seed?: number;
		createChassis?: (
			b3: Box3DModule,
			chassis: b3BodyId,
			preset: WheeledVehiclePreset,
		) => unknown;
		/** createGroundHandling from box3d.js/wheeled-vehicles: each car handles as the ground under it */
		createGroundHandling?: (
			b3: Box3DModule,
			vehicle: b3WheeledVehicleId,
			options: { wheels: readonly b3WheeledVehicleWheelDef[] },
		) => WheeledVehicleGroundHandling;
	},
): CityTraffic;
