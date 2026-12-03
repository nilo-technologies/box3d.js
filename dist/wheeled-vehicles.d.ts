import type {
	Box3DModule,
	b3BodyId,
	b3ShapeDef,
	b3ShapeId,
	b3SurfaceMaterial,
	b3Vec3,
	b3WheeledVehicleAntiRollBar,
	b3WheeledVehicleDef,
	b3WheeledVehicleDifferential,
	b3WheeledVehicleId,
	b3WheeledVehicleSteering,
	b3WheeledVehicleTurbo,
	b3WheeledVehicleWheelDef,
} from 'box3d.js';

export type WheeledVehicleCarName = 'sports' | 'rally' | 'super' | 'gt86r' | 'civik' | 'imprezza' | 'kart';
export type WheeledVehicleRealism = 100 | 75 | 50 | 25 | 0;
export type WheeledVehicleDrive = 'fwd' | 'rwd' | 'awd';
/** The drivetrains each car comes with (`drives` on the car) */
export type WheeledVehicleCarDrives = {
	sports: 'fwd' | 'rwd' | 'awd';
	rally: 'fwd' | 'rwd' | 'awd';
	super: 'rwd' | 'awd';
	gt86r: 'rwd';
	civik: 'fwd';
	imprezza: 'awd';
	kart: 'rwd';
};
export type WheeledVehicleMatrixPresetName = {
	[Car in WheeledVehicleCarName]: `${Car}-${WheeledVehicleRealism}-${WheeledVehicleCarDrives[Car]}`;
}[WheeledVehicleCarName];
export type WheeledVehiclePresetName =
	| 'fwd'
	| 'rwd'
	| 'awd'
	| 'offroad'
	| WheeledVehicleMatrixPresetName;

/**
 * Where a car's cabin sits on its body, in units of the body's half extents: its `length` and
 * `width`, its `height` above the box and how far its `center` is along z. Defaults: 1, 0.875,
 * 1.6 and -0.12.
 */
export interface WheeledVehicleCabin {
	length?: number;
	width?: number;
	height?: number;
	center?: number;
}

/** The cabin of a car that does not give its own: length 1, width 0.875, height 1.6, center -0.12 */
export const wheeledVehicleCabin: Required<WheeledVehicleCabin>;

export interface WheeledVehiclePreset {
	title: string;
	/**
	 * Half extents of the chassis box (m): the painted body up to the bonnet line. It sets the
	 * inertia the preset is tuned with. See createWheeledVehicleChassis for the collision body.
	 */
	halfExtents: b3Vec3;
	/** The cabin of the collision body, when it is not the default coupe's */
	cabin?: WheeledVehicleCabin;
	/** Where a matrix preset sits in the matrix. Absent on the four original presets. */
	matrix?: {
		car: WheeledVehicleCarName;
		realism: WheeledVehicleRealism;
		drive: WheeledVehicleDrive;
	};
	/** Tunes a b3DefaultWheeledVehicleDef() in place and returns it */
	apply(def: b3WheeledVehicleDef): b3WheeledVehicleDef;
}

export interface WheeledVehicleTire {
	peakSlip: number;
	longPeak: number;
	slideSlip: number;
	longSlide: number;
	/** Degrees */
	latPeakAngle: number;
	latPeak: number;
	/** Degrees */
	latSlideAngle: number;
	latSlide: number;
	rolling: number;
	/** b3WheeledVehicleTire curveRounding, 0 to 1 (default 0: straight lines between the curve's points) */
	rounding?: number;
	/**
	 * b3WheeledVehicleTire slideSpeedGrip: extra grip while the contact patch slides slowly, as a
	 * fraction (default 0: grip does not depend on the sliding speed)
	 */
	slideSpeedGrip?: number;
	/** b3WheeledVehicleTire slideSpeedReference: the sliding speed at which half of it is left (m/s, default 3) */
	slideSpeedReference?: number;
	/**
	 * b3WheeledVehicleTire speedGrip: grip against the speed the wheel travels at, as a fraction.
	 * Negative takes grip away at low speed (-0.4: 0.6 of the tire's grip standing still), and the
	 * friction values are then what the tire has at high speed (default 0: none)
	 */
	speedGrip?: number;
	/** b3WheeledVehicleTire speedGripReference: the speed at which half of it is left (m/s, default 10) */
	speedGripReference?: number;
	/**
	 * b3WheeledVehicleTire loadSensitivity: how fast the grip per newton falls as the load rises.
	 * Every friction value is scaled by 1 - loadSensitivity * (load / referenceLoad - 1), so moving
	 * weight onto an axle costs it grip and the bars, springs and center of mass move the balance.
	 * Road tires are about 0.1 to 0.25 (default 0: grip in proportion to the load)
	 */
	loadSensitivity?: number;
	/** b3WheeledVehicleTire referenceLoad: the load the friction values hold at (N, default 0: the wheel's static load) */
	referenceLoad?: number;
	/**
	 * b3WheeledVehicleTire temperatureGrip: the share of grip lost far from the tire's best
	 * temperature, at 100% realism (default 0: grip does not depend on temperature). The realism
	 * level's `tireTemperature` multiplies it.
	 */
	temperatureGrip?: number;
	/** b3WheeledVehicleTire optimalTemperature: where the friction values hold (°C, default 85) */
	optimalTemperature?: number;
	/** b3WheeledVehicleTire temperatureRange: the degrees from the optimum at which half of temperatureGrip is lost (default 40) */
	temperatureRange?: number;
	/** b3WheeledVehicleTire heatCapacity: joules to warm the tire by one degree (default 6000) */
	heatCapacity?: number;
	/** b3WheeledVehicleTire coolingRate: the share of the heat above ambient lost each second standing still (default 0.003) */
	coolingRate?: number;
	/** b3WheeledVehicleTire coolingSpeedRate: added to coolingRate per m/s of speed (default 0.0005) */
	coolingSpeedRate?: number;
}

export interface WheeledVehicleAxle {
	width: number;
	/** Brake torque at full brake (N·m) */
	brake: number;
	/** Ride frequency (Hz) */
	frequency: number;
	/** Tire values for this axle that differ from the car's `tire` */
	tire?: Partial<WheeledVehicleTire>;
}

/** A car at 100% realism, the first preset layer */
export interface WheeledVehicleCar {
	title: string;
	/** The drivetrains the car comes with: one matrix preset per drivetrain and realism level */
	drives: WheeledVehicleDrive[];
	blurb: string;
	/** The cabin of the collision body, when it is not the default coupe's: the kart's is its driver */
	cabin?: WheeledVehicleCabin;
	/** Body paint for the examples */
	color: number;
	halfExtents: b3Vec3;
	mass: number;
	/** Added to the automatic center of mass height (m), which is the height of the hubs */
	comHeight: number;
	/** The most a realism level's `comDrop` lowers this car's center of mass (m); left out, no limit */
	comDropLimit?: number;
	/**
	 * This car's own values for a realism level's settings, in place of the level's (see the
	 * kart). `rearGrip` has its own field above and `comDrop` is worked out from `comDropLimit`
	 * and `comDropScale`: those two are not taken from here. A `rollInfluence` here stands in
	 * for the level's, before what a `comDropLimit` adds to it (see the GT-86R).
	 */
	levels?: Partial<Record<WheeledVehicleRealism, Partial<WheeledVehicleRealismLevel>>>;
	/** The share of a realism level's `comDrop` this car takes (default 1): under 1 for a car whose center of mass is far lower than a road car's, see the kart */
	comDropScale?: number;
	/** Center of mass offset along forward (m), negative toward the rear */
	comForward: number;
	/** Half track, wheel attachment height, front axle z, rear axle z (m) */
	layout: [number, number, number, number];
	wheelRadius: number;
	wheelInertia: number;
	/** b3WheeledVehicleWheelDef angularDamping, the wheel's spin friction (default: the engine's 0.2, sized for a car's wheel) */
	wheelDamping?: number;
	front: WheeledVehicleAxle;
	rear: WheeledVehicleAxle;
	handbrake: number;
	suspension: {
		minLength: number;
		maxLength: number;
		compressionDamping: number;
		reboundDamping: number;
		/** Extra spring length past `maxLength` (m, default 0): carries a soft spring's sag without a longer droop */
		preload?: number;
		/** Share of the speed the body meets the bump stops with that they give back, 0 to 1 (default 0: no bounce) */
		bumpStopRestitution?: number;
	};
	tire: WheeledVehicleTire;
	engine: {
		maxTorque: number;
		peakTorqueRpm: number;
		idleRpm: number;
		maxRpm: number;
		inertia: number;
		/** b3WheeledVehicleEngine idleTorqueScale: the share of maxTorque at idle. Left out, the engine default (0.6). */
		idleTorqueScale?: number;
		/** b3WheeledVehicleEngine maxRpmTorqueScale: the share of maxTorque at the limiter. Left out, the engine default (0.75). */
		maxRpmTorqueScale?: number;
	};
	gears: number[];
	/** b3WheeledVehicleTransmission reverseRatio. Left out, the engine default. */
	reverseRatio?: number;
	finalDrive: number;
	shiftUpRpm: number;
	shiftDownRpm: number;
	shiftTime: number;
	/** b3WheeledVehicleTransmission clutchReleaseTime (s). Left out, the engine default. */
	clutchReleaseTime?: number;
	/** b3WheeledVehicleTransmission revMatch (default false) */
	revMatch?: boolean;
	/** Front and rear anti-roll bar stiffness (N/m) */
	antiRoll: [number, number];
	steering: {
		/** Degrees */
		maxAngle: number;
		speedReference: number;
		steerSpeed: number;
		returnSpeed: number;
		/** Extra lock while steering into a rear slide, as a fraction of the slide angle, 0 to 1 (default 0) */
		counterSteerLock?: number;
	};
	downforce: number;
	drag: number;
	tractionControl: boolean;
	/** b3WheeledVehicleAssists launchControl. Left out: the engine's default, on. The GT-86R has it off. */
	launchControl?: boolean;
	/**
	 * b3WheeledVehicleAssists yawAccelerationLimit: the most the yaw rate may change in a second
	 * (rad/s^2), at every realism level. Left out: none. The matrix's realism levels set their own and
	 * overwrite this, so on those presets a car's own goes in its `levels`.
	 */
	yawAccelerationLimit?: number;
	/** b3WheeledVehicleAssists yawAccelerationLimitSpeed: the speed above which it holds in full (m/s, default 15) */
	yawAccelerationLimitSpeed?: number;
	abs: boolean;
	/** How much of the side grip ABS keeps free for steering goes to the brake instead, 0 to 1 (default 0) */
	absBrakeBias?: number;
	/** Read by the drivetrain layers */
	drive: {
		/** `limitedSlipRatio` of the front differential: the wheel speed ratio past which torque moves to the slower wheel. 1 is open. */
		frontLsd: number;
		/** `limitedSlipRatio` of the rear differential */
		rearLsd: number;
		centerLsd: number;
		/** Clutch type limited slip of the front differential (default: none) */
		frontLock?: WheeledVehicleDifferentialLock;
		/** Clutch type limited slip of the rear differential (default: none) */
		rearLock?: WheeledVehicleDifferentialLock;
		/** Share of the torque sent to the front axle in AWD */
		awdFront: number;
		/** Multiplies the rear tires' side grip in AWD (default 1) */
		awdRearGrip?: number;
	};
	/**
	 * This car's rear side grip at a realism level, in place of the level's own `rearGrip`. For a
	 * car whose balance at one level wants a looser or tighter rear than the shared table gives.
	 */
	rearGrip?: Partial<Record<WheeledVehicleRealism, number>>;
}

/**
 * Clutch type limited slip of one differential, with the names a racing game's tuning menu
 * gives it. The most the torques on its two wheels can differ by is `preload + acceleration *
 * drive torque` with the engine driving and `preload + deceleration * engine braking` with it
 * braking. Each is 0 when left out.
 */
export interface WheeledVehicleDifferentialLock {
	/** `preloadTorque` (N·m) */
	preload?: number;
	/** `accelerationLock`, 0 to 1 (0.3 is 30%) */
	acceleration?: number;
	/** `decelerationLock`, 0 to 1 */
	deceleration?: number;
}

/** The second preset layer */
export interface WheeledVehicleDrivetrainLayer {
	title: string;
	apply(def: b3WheeledVehicleDef, car: WheeledVehicleCar): void;
}

/** The third preset layer */
export interface WheeledVehicleRealismLevel {
	title: string;
	/** Multiplies every tire friction coefficient, and the rear brake torque */
	tireGrip: number;
	/** Multiplies the tires' temperatureGrip: 1 at 100% realism, 0 at the arcade level */
	tireTemperature: number;
	rollInfluence: number;
	counterSteer: number;
	/** Multiplies the rear tires' lateral friction on top of tireGrip */
	rearGrip: number;
	driftGripScale: number;
	/** Multiplies the car's downforce */
	downforceScale: number;
	/** Lowers the center of mass (m) */
	comDrop: number;
	selfRighting: number;
	airControl: number;
	airAngularDamping: number;
	/** Degrees, 0 disables */
	maxTiltAngle: number;
	/** null keeps the car's own setting */
	tractionControl: boolean | null;
	abs: boolean | null;
	/** Extra grip on every tire while braking with the front wheels cornering, as a fraction (0.1 is 10% more) */
	brakeSteerGrip: number;
	/** Multiplies the clutch type limited slip (`preloadTorque`, `accelerationLock`, `decelerationLock`) of every differential (default 1) */
	differentialLock?: number;
	/** `assists.yawDamping` at this level: resists sudden changes of the yaw rate (1/s, default 0) */
	yawDamping?: number;
	/** `assists.yawDampingTime` at this level (s). Left out: the engine's default, 0.3 s. */
	yawDampingTime?: number;
	/** `assists.yawAccelerationLimit` at this level: the most the yaw rate may change in a second (rad/s², default 0, off) */
	yawAccelerationLimit?: number;
	/** `assists.yawAccelerationLimitSpeed` at this level: the speed above which that holds in full (m/s, default 15) */
	yawAccelerationLimitSpeed?: number;
}

export type WheeledVehicleTurboName =
	| 'none'
	| 'small'
	| 'big'
	| 'twinScroll'
	| 'parallel'
	| 'sequential'
	| 'vgt'
	| 'electric'
	| 'supercharger'
	| 'antiLag';

/** One compressor stage. Rpm points are fractions of the engine's max rpm. */
export interface WheeledVehicleTurboStageType {
	gain: number;
	spool: number;
	full: number;
	/** Seconds */
	spoolTime: number;
	/** Seconds */
	bleedTime: number;
}

/** The optional fourth preset layer */
export interface WheeledVehicleTurboType {
	title: string;
	blurb: string;
	stages: WheeledVehicleTurboStageType[];
	instantFraction?: number;
	/** Fraction of the rated torque spent driving the compressor at full boost */
	parasitic?: number;
	antiLag?: boolean;
}

export const wheeledVehicleCars: Record<WheeledVehicleCarName, WheeledVehicleCar>;
export const drivetrainLayers: Record<WheeledVehicleDrive, WheeledVehicleDrivetrainLayer>;
export const realismLevels: Record<WheeledVehicleRealism, WheeledVehicleRealismLevel>;
export const turboTypes: Record<WheeledVehicleTurboName, WheeledVehicleTurboType>;
export const wheeledVehiclePresets: Record<WheeledVehiclePresetName, WheeledVehiclePreset>;

/** A matrix preset's name, for a drivetrain the car comes with */
export function wheeledVehiclePresetName<Car extends WheeledVehicleCarName>(
	car: Car,
	realism: WheeledVehicleRealism,
	drive: WheeledVehicleCarDrives[Car],
): `${Car}-${WheeledVehicleRealism}-${WheeledVehicleCarDrives[Car]}`;

/** Summed stage gain: the engine makes 1 + this times its torque curve at full boost */
export function turboGain(turbo: b3WheeledVehicleTurbo): number;

/** A b3WheeledVehicleTurbo for an engine with this max rpm and rated (fully boosted) peak torque */
export function makeWheeledVehicleTurbo(
	type: WheeledVehicleTurboName,
	maxRpm: number,
	ratedTorque: number,
): b3WheeledVehicleTurbo;

/**
 * The type in turboTypes this turbo was fitted from, for an engine with this max rpm and base
 * peak torque, or null for a custom turbo
 */
export function findTurboType(
	turbo: b3WheeledVehicleTurbo,
	maxRpm: number,
	maxTorque: number,
): WheeledVehicleTurboName | null;

/** Swaps the forced induction, keeping the engine's rated peak torque */
export function applyTurbo(
	def: b3WheeledVehicleDef,
	type: WheeledVehicleTurboName,
): b3WheeledVehicleDef;

export type WheeledVehicleTireCompoundName = 'stock' | 'sport' | 'semiSlick' | 'slick';

/** A tire compound, as changes to the car's own tire */
export interface WheeledVehicleTireCompound {
	title: string;
	blurb: string;
	/** Multiplies the tire's four friction values, and what is sized to them: the brakes and the handbrake, the anti-roll bars, the steering's lock at speed (by its square root) and the height the cornering forces roll the car from (divided by it) */
	grip: number;
	/** Added to the tire's optimalTemperature (degrees) */
	optimalTemperature: number;
	/** Multiplies the tire's temperatureRange */
	temperatureRange: number;
	/** Multiplies the tire's temperatureGrip. Only a car whose tire has one is affected (the GT-86R). */
	temperatureGrip: number;
}

/** Tire compounds, an optional fifth preset layer: 'stock' is the car's own tire */
export const tireCompounds: Record<WheeledVehicleTireCompoundName, WheeledVehicleTireCompound>;

/**
 * Fits a tire compound to a def that has its car, drivetrain and realism layers: the tires, and
 * the brakes, steering, roll lever and anti-roll bars that are sized to their grip. Throws on a
 * name that is not in tireCompounds.
 */
export function applyTireCompound(
	def: b3WheeledVehicleDef,
	name: WheeledVehicleTireCompoundName,
): b3WheeledVehicleDef;

/**
 * Tunes a b3DefaultWheeledVehicleDef() in place: car, then drivetrain, then realism, then turbo,
 * then tire compound
 */
export function applyWheeledVehiclePreset(
	def: b3WheeledVehicleDef,
	car: WheeledVehicleCarName,
	realism: WheeledVehicleRealism,
	drive: WheeledVehicleDrive,
	turbo?: WheeledVehicleTurboName,
	compound?: WheeledVehicleTireCompoundName,
): b3WheeledVehicleDef;

export function buildWheeledVehiclePreset(
	b3: Box3DModule,
	car: WheeledVehicleCarName,
	realism: WheeledVehicleRealism,
	drive: WheeledVehicleDrive,
	turbo?: WheeledVehicleTurboName,
	compound?: WheeledVehicleTireCompoundName,
): b3WheeledVehicleDef;

export function createPresetWheeledVehicleDef(
	b3: Box3DModule,
	name: WheeledVehiclePresetName,
): b3WheeledVehicleDef;

/** Grip limited steer input for a keyboard or other full lock input. Returns the limited steer. */
export type WheeledVehicleSteeringLimiter = (
	chassis: b3BodyId,
	steering: b3WheeledVehicleSteering,
	wheels: readonly b3WheeledVehicleWheelDef[],
	steer: number,
	/** Brake input, 0 to 1. While braking the cap moves to brakingPeakScale. */
	braking?: number,
) => number;

/**
 * A driver aid applied to the input before b3WheeledVehicle_SetInput: caps the steer angle at
 * `peakScale` (default 1.5) times the front tires' peak slip angle from the direction the front
 * axle travels, and at `brakingPeakScale` (default 1) while braking. The presets are tuned to be
 * driven with it.
 */
export function createSteeringLimiter(
	b3: Box3DModule,
	options?: { peakScale?: number; brakingPeakScale?: number },
): WheeledVehicleSteeringLimiter;

/** The steer input eased toward `steer` over the step `dt` (s). `reset` returns it to straight. */
export interface WheeledVehicleSteeringSmoother {
	(steer: number, dt: number): number;
	reset(): void;
}

/**
 * A driver aid applied to the input before createSteeringLimiter's function: eases the steer
 * input toward the key or stick, so a key press turns the wheels in gently instead of in one
 * step. The input is within 9% of its target after `turnInTime` (default 0.25 s) when turning
 * further in, and after `releaseTime` (default 0.1 s) when letting go or steering back. It
 * starts with no kink and arrives without overshoot.
 */
export function createSteeringSmoother(options?: {
	turnInTime?: number;
	releaseTime?: number;
}): WheeledVehicleSteeringSmoother;

/** Friction and restitution of a car's bodywork: 0.15 and 0.05 */
export const wheeledVehicleBodyMaterial: { friction: number; restitution: number };

/**
 * The crush zone of a car's nose and tail (b3ShapeCrush): `g` is the most the zone slows the car,
 * in g (its force is g x 9.81 x the car's mass), `depth` how far it gives way (m, cut to what the
 * car has ahead of its front tires and behind its rear ones) and `reboundSpeed` the speed the car
 * comes back with (m/s).
 */
export interface WheeledVehicleBodyCrush {
	g: number;
	depth: number;
	reboundSpeed: number;
}

/** The crush zone createWheeledVehicleChassis gives a car: 27 g over 0.4 m, back at 1.2 m/s */
export const wheeledVehicleBodyCrush: WheeledVehicleBodyCrush;


export interface WheeledVehicleBodyShapeOptions {
	cabin?: WheeledVehicleCabin;
	/** The crest the floor clears between the axles (degrees, default 20) */
	breakover?: number;
	/** The least slope the bumpers clear from where the tires stand (degrees, default 15) */
	approach?: number;
}

/** A car's collision body, in chassis space: +z forward, +y up, +x left */
export interface WheeledVehicleBodyShape {
	halfExtents: b3Vec3;
	/** Half the width over the tires (m) */
	halfWidth: number;
	/** The center of mass the vehicle will use */
	centerOfMass: b3Vec3;
	/** Height of the ground under the car standing still */
	ground: number;
	/** Height of the body's floor between the axles */
	floor: number;
	/** Height where the body's sides start */
	sill: number;
	/** Height of the bottom of the front and rear bumpers */
	nose: number;
	tail: number;
	/** Height of the bonnet line, the top of the box */
	belt: number;
	roof: number;
	/** Length of the nose ahead of the front tires and of the tail behind the rear ones (m) */
	overhangFront: number;
	overhangRear: number;
	/**
	 * Hull points, x y z back to back: the body up to the bonnet line, its three parts (the nose,
	 * the middle between the tires and the tail), and the cabin
	 */
	lower: number[];
	parts: { nose: number[]; middle: number[]; tail: number[] };
	upper: number[];
}

/**
 * The shape of a car's collision body from its definition and the half extents of its box: as
 * wide as the tires' outer faces, with its corners and lower edges cut, sides that start just
 * under the center of mass, and a cabin.
 */
export function wheeledVehicleBodyShape(
	def: b3WheeledVehicleDef,
	halfExtents: b3Vec3,
	options?: WheeledVehicleBodyShapeOptions,
): WheeledVehicleBodyShape;

export interface WheeledVehicleChassisOptions extends WheeledVehicleBodyShapeOptions {
	/** The vehicle definition, when it differs from the preset's own */
	def?: b3WheeledVehicleDef;
	/** Bodywork material, over wheeledVehicleBodyMaterial */
	material?: { friction?: number; restitution?: number };
	/** A shape definition to start from, for filters and events */
	shapeDef?: b3ShapeDef;
	/** The crush zone of the nose and the tail, over wheeledVehicleBodyCrush; null for a rigid body */
	crush?: WheeledVehicleBodyCrush | null;
	/** The plain box of the preset's half extents, with the same material */
	box?: boolean;
}

/**
 * Gives a chassis body its collision shapes, in place of a box: the car's nose, middle, tail and
 * cabin as four hulls, in that order (see wheeledVehicleBodyShape), with the bodywork material.
 * The nose and the tail are crush zones against the world (walls, buildings, the ground). Call it before b3CreateWheeledVehicle, on
 * a body with no shapes yet. The body takes the mass data of the preset's box, so the car handles
 * as it was tuned.
 */
export function createWheeledVehicleChassis(
	b3: Box3DModule,
	bodyId: b3BodyId,
	preset: WheeledVehiclePreset | WheeledVehiclePresetName,
	options?: WheeledVehicleChassisOptions,
): { shapes: b3ShapeId[]; shape: WheeledVehicleBodyShape };

/**
 * Returns level(dt): call it for the vehicle before every world step. While every wheel is off
 * the ground it turns the chassis toward the slope it is about to land on, or toward level when
 * nothing is in reach, pitch and roll only. It returns whether it acted.
 *
 * `stiffness` is the pull toward the landing slope (1/s^2). By default it is `ratio` (12) times
 * the vehicle's air control, so a car with no air control (100% realism) is left alone, and full
 * throttle in the air tips the nose about 5 degrees. `delay` (0.1 s) is how long the car has to
 * be in the air first, and `maxAngle` (0.35 rad) caps the angle the pull is taken from.
 */
export function createAirLeveling(
	b3: Box3DModule,
	vehicle: b3WheeledVehicleId,
	options?: { stiffness?: number; ratio?: number; delay?: number; maxAngle?: number },
): (dt: number) => boolean;

/**
 * Sets every tire of a vehicle to the temperature it grips best at (its `optimalTemperature`), as
 * tire warmers or a warm-up lap would. A tire starts at its ambient temperature, and
 * `b3WheeledVehicle_Reset` returns it there; a car whose tire has `temperatureGrip` then has less
 * grip until it warms up.
 */
export function warmWheeledVehicleTires(b3: Box3DModule, vehicle: b3WheeledVehicleId): void;

/**
 * Takes wheel `index` off a vehicle, as a crash tearing it away would, and returns the id of the
 * vehicle that replaces it. The engine fixes the wheel count when a vehicle is made, so this
 * destroys the vehicle and makes a new one on the same chassis body (its shapes, position and
 * velocity stay). The old id is no longer valid, and the wheels after `index` move down one.
 *
 * Every settings block is read back from the vehicle, so live changes carry over. A differential
 * left with one wheel sends its whole share to that wheel; one left with none is dropped, its
 * share going to the others. An anti-roll bar on the removed wheel is dropped. The gear, the input
 * and the remaining tires' temperatures carry over; the engine speed and the turbo's boost start
 * over.
 *
 * `wheels` gives the car's own wheel defs, one per wheel before the removal, in place of reading
 * them from the vehicle: with ground handling pass `handling.getWheel(i)` for each. Ground
 * handling, air leveling, wheel meshes and anything else made for the old id have to be made
 * again. addWheeledVehicleWheel puts a wheel back.
 *
 * Throws a RangeError for a wheel the vehicle does not have, or for its last wheel.
 */
export function removeWheeledVehicleWheel(
	b3: Box3DModule,
	vehicle: b3WheeledVehicleId,
	index: number,
	options?: { wheels?: readonly b3WheeledVehicleWheelDef[] },
): b3WheeledVehicleId;

/**
 * Puts a wheel on a vehicle, as a wheel bolted back on after a crash or one more axle would, and
 * returns the id of the vehicle that replaces it. Like removeWheeledVehicleWheel it destroys the
 * vehicle and makes a new one on the same chassis body (its shapes, position and velocity stay);
 * the old id is no longer valid. Every settings block, the gear, the input and the tires'
 * temperatures carry over; the engine speed and the turbo's boost start over.
 *
 * `wheel` is the new wheel's def: one read with b3WheeledVehicle_GetWheel before it came off, or
 * one from a preset. It goes in at `index`, the end by default, and the wheels from there on move
 * up one, so putting back a wheel removeWheeledVehicleWheel took at index i is `index: i`.
 *
 * The new wheel is not driven and has no anti-roll bar unless the options give them. Ground
 * handling, air leveling, wheel meshes and anything else made for the old id have to be made
 * again.
 *
 * Throws a RangeError when the vehicle already has as many wheels, differentials or anti-roll bars
 * as the engine allows (8, 4, 4), for an index past the end, a differential with no free side, or
 * a wheel index in a new differential or bar that the new vehicle does not have.
 */
export function addWheeledVehicleWheel(
	b3: Box3DModule,
	vehicle: b3WheeledVehicleId,
	wheel: b3WheeledVehicleWheelDef,
	options?: {
		/** Where the wheel goes, the end by default; the wheels from there on move up one */
		index?: number;
		/**
		 * The number of a differential with a free side (-1), such as the one a removed wheel left,
		 * which the new wheel takes; or a new differential, added after the others, with wheel
		 * indices on the new vehicle (-1 for none). Its `torqueRatio` is 1 by default, a share
		 * against the other differentials'.
		 */
		differential?: number | Partial<b3WheeledVehicleDifferential>;
		/** A new anti-roll bar, added after the others, with wheel indices on the new vehicle */
		antiRoll?: Pick<b3WheeledVehicleAntiRollBar, 'leftWheel' | 'rightWheel'> & { stiffness?: number };
		/** The new tire's temperature, its ambient temperature by default */
		temperature?: number;
		/** The car's own wheel defs for the wheels already on, as for removeWheeledVehicleWheel */
		wheels?: readonly b3WheeledVehicleWheelDef[];
	},
): b3WheeledVehicleId;

/** The ground friction the tire coefficients hold on: the engine's B3_VEHICLE_REFERENCE_FRICTION (0.6) */
export const groundReferenceFriction: number;

export type WheeledVehicleGroundSurfaceName =
	| 'asphalt'
	| 'concrete'
	| 'wetAsphalt'
	| 'dirt'
	| 'gravel'
	| 'grass'
	| 'sand'
	| 'snow'
	| 'ice';

/**
 * A ground surface: the friction for the ground shape's material, and changes to the car's own
 * tire while a wheel stands on it, so a surface fits any car
 */
export interface WheeledVehicleGroundSurface {
	title: string;
	blurb: string;
	/** Tags the surface's material, so the vehicle can tell which surface a wheel stands on */
	userMaterialId: bigint;
	/** The ground shape's friction. The engine scales every tire coefficient by friction / 0.6. */
	friction: number;
	/** Multiplies the tire's longitudinalPeakSlip and longitudinalSlideSlip */
	slip: number;
	/** Multiplies the tire's lateralPeakAngle and lateralSlideAngle */
	slipAngle: number;
	/** The share of the drop from peak to sliding grip that is left: 1 as on the tire, 0 none, above 1 more */
	falloff: number;
	/** Added to the tire's rollingResistance */
	rollingResistance: number;
	/** Multiplies the tire's slideSpeedGrip (the engine caps it at 2) */
	slideSpeedGrip: number;
	/** A tint for drawing the ground */
	color: number;
}

/** Ground surfaces from dry asphalt (the grip the cars are tuned on) to ice, with userMaterialIds 1 to 9 */
export const groundSurfaces: Record<WheeledVehicleGroundSurfaceName, WheeledVehicleGroundSurface>;

/**
 * The surface material of a ground surface, for a shape def's `baseMaterial` or the materials of a
 * mesh or height field shape: its friction and userMaterialId on top of `base`
 * (b3DefaultSurfaceMaterial() when left out). Throws on a name that is not in groundSurfaces.
 */
export function groundSurfaceMaterial(
	b3: Box3DModule,
	surface: WheeledVehicleGroundSurfaceName | WheeledVehicleGroundSurface,
	base?: b3SurfaceMaterial,
): b3SurfaceMaterial;

/** The grip of a tire on a ground surface against asphalt: its friction over 0.6 */
export function groundSurfaceGrip(surface: WheeledVehicleGroundSurfaceName | WheeledVehicleGroundSurface): number;

/**
 * Changes a wheel def's tire for a ground surface in place and returns it: the slips where it
 * peaks and slides, the grip left when it slides, its rolling resistance and its slide speed grip.
 * The grip itself is left to the ground's friction, which the engine applies.
 */
export function applyGroundSurface(
	wheel: b3WheeledVehicleWheelDef,
	surface: WheeledVehicleGroundSurfaceName | WheeledVehicleGroundSurface,
): b3WheeledVehicleWheelDef;

export interface WheeledVehicleGroundHandling {
	/**
	 * Call before every world step. A wheel that stands on another surface than before (by the
	 * userMaterialId of its ground) gets the car's own tire changed for it; a wheel in the air keeps
	 * the surface it left, and a sleeping car is left alone. Returns whether a wheel changed.
	 */
	update(): boolean;
	/** The wheel defs on the vehicle now, the car's own changed for the surface under each */
	readonly wheels: readonly b3WheeledVehicleWheelDef[];
	/** The name of the surface under each wheel, null before it has touched one or on unknown ground */
	readonly surfaces: readonly (string | null)[];
	/**
	 * The surface material of the ground under each wheel, from the same read `update()` makes:
	 * friction, restitution, rolling resistance and userMaterialId, on any ground (in the surface
	 * table or not). A wheel in the air keeps the material it left; all zero before it has touched
	 * ground. The same objects after every update.
	 */
	readonly materials: readonly Readonly<{
		friction: number;
		restitution: number;
		rollingResistance: number;
		userMaterialId: bigint;
	}>[];
	/** A copy of the car's own wheel def, before any surface */
	getWheel(index: number): b3WheeledVehicleWheelDef;
	/** Changes the car's own wheel def, and puts it on the vehicle with the surface under it */
	setWheel(index: number, wheel: b3WheeledVehicleWheelDef): void;
	/** Frees the state buffer it reads the wheels with */
	destroy(): void;
}

/**
 * Gives a vehicle the handling of the ground under each wheel, see WheeledVehicleGroundHandling.
 * The car's own wheels are read from the vehicle when this is made, or taken from `wheels`.
 * `surfaces` is the table to look surfaces up in by userMaterialId (groundSurfaces by default),
 * and `fallback` the surface for ground in none of them (null, the default: the car's own tire).
 */
export function createGroundHandling(
	b3: Box3DModule,
	vehicle: b3WheeledVehicleId,
	options?: {
		wheels?: readonly b3WheeledVehicleWheelDef[];
		surfaces?: Record<string, WheeledVehicleGroundSurface>;
		fallback?: WheeledVehicleGroundSurfaceName | WheeledVehicleGroundSurface | null;
	},
): WheeledVehicleGroundHandling;
