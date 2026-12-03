// Vehicle presets for box3d.js: the four original cars and a 60 car matrix (realism
// 100/75/50/25/0 x sports fwd/rwd/awd, rally fwd/rwd/awd, super rwd/awd, gt86r rwd, civik fwd, imprezza awd, kart rwd),
// built in layers: car, then drivetrain, then realism level, then an optional turbo. Each preset tunes a
// b3DefaultWheeledVehicleDef() in place.
//
//   import { createPresetWheeledVehicleDef, wheeledVehiclePresets } from 'box3d.js/wheeled-vehicles';
//   const [hx, hy, hz] = wheeledVehiclePresets['rally-50-awd'].halfExtents; // chassis box
//   const def = createPresetWheeledVehicleDef(b3, 'rally-50-awd');
//   def.chassisId = chassis;
//   const vehicle = b3.b3CreateWheeledVehicle(worldId, def);
//
// It also has ground surfaces (groundSurfaces, groundSurfaceMaterial, createGroundHandling): asphalt to
// ice, each a friction for the ground's material and changes to the car's own tire while a wheel is on it.
//
// Plain JS so Node can import it without a TypeScript step; types live in wheeled-vehicles.d.ts.
// Shipped as dist/wheeled-vehicles.mjs, and used by the examples, test/smoke.mjs and the vehicle scripts.

const deg = (degrees) => (degrees * Math.PI) / 180;

function setWheels(def, positions, edit) {
	def.wheelCount = positions.length;
	for (let i = 0; i < positions.length; i++) {
		const wheel = def.wheels[i];
		wheel.position = positions[i];
		edit(wheel, i < 2, i);
	}
}

function setGears(def, ratios) {
	for (let i = 0; i < def.transmission.gearRatios.length; i++) {
		def.transmission.gearRatios[i] = ratios[i] ?? 0;
	}
	def.transmission.gearCount = ratios.length;
}

function setDifferentials(def, differentials) {
	for (let i = 0; i < def.drivetrain.differentials.length; i++) {
		def.drivetrain.differentials[i] = differentials[i] ?? {
			leftWheel: -1,
			rightWheel: -1,
			torqueRatio: 0,
			leftRightSplit: 0.5,
			limitedSlipRatio: 1,
			preloadTorque: 0,
			accelerationLock: 0,
			decelerationLock: 0,
		};
	}
	def.drivetrain.differentialCount = differentials.length;
}

function setAntiRoll(def, front, rear) {
	const bars = def.antiRoll.bars;
	bars[0] = { leftWheel: 0, rightWheel: 1, stiffness: front };
	bars[1] = { leftWheel: 2, rightWheel: 3, stiffness: rear };
	for (let i = 2; i < bars.length; i++) {
		bars[i] = { leftWheel: -1, rightWheel: -1, stiffness: 0 };
	}
	def.antiRoll.barCount = 2;
}

// `lock` is the clutch type limited slip of the axle: `{ preload, acceleration, deceleration }`, each 0 when left out
const axle = (left, right, torqueRatio, limitedSlipRatio, lock) => ({
	leftWheel: left,
	rightWheel: right,
	torqueRatio,
	leftRightSplit: 0.5,
	limitedSlipRatio,
	preloadTorque: lock?.preload ?? 0,
	accelerationLock: lock?.acceleration ?? 0,
	decelerationLock: lock?.deceleration ?? 0,
});

function fwd(def) {
	def.chassis.mass = 1150;
	setWheels(
		def,
		[
			[0.78, -0.05, 1.25],
			[-0.78, -0.05, 1.25],
			[0.78, -0.05, -1.2],
			[-0.78, -0.05, -1.2],
		],
		(wheel, front) => {
			wheel.radius = 0.31;
			wheel.width = 0.2;
			wheel.inertia = 0.9;
			wheel.maxBrakeTorque = front ? 2200 : 900;
			wheel.maxHandBrakeTorque = front ? 0 : 2500;
			wheel.suspension.frequency = front ? 1.9 : 2.1;
		},
	);
	def.engine.maxTorque = 270;
	def.engine.peakTorqueRpm = 4200;
	def.engine.maxRpm = 6600;
	setGears(def, [3.5, 2.05, 1.45, 1.1, 0.88]);
	def.transmission.finalDrive = 4.1;
	def.transmission.shiftUpRpm = 6000;
	setDifferentials(def, [axle(0, 1, 1, 1)]);
	setAntiRoll(def, 24000, 10000);
	def.steering.maxAngle = deg(36);
	def.assists.tractionControl = true;
	def.assists.abs = true;
	return def;
}

function rwd(def) {
	def.chassis.mass = 1350;
	setWheels(
		def,
		[
			[0.84, -0.02, 1.35],
			[-0.84, -0.02, 1.35],
			[0.84, -0.02, -1.3],
			[-0.84, -0.02, -1.3],
		],
		(wheel, front) => {
			wheel.radius = 0.33;
			wheel.width = front ? 0.23 : 0.26;
			wheel.maxBrakeTorque = front ? 2400 : 1300;
			wheel.maxHandBrakeTorque = front ? 0 : 3500;
			wheel.suspension.minLength = 0.17;
			wheel.suspension.maxLength = 0.32;
			wheel.suspension.frequency = front ? 2.2 : 2.4;
		},
	);
	def.engine.maxTorque = 420;
	def.engine.peakTorqueRpm = 5200;
	def.engine.maxRpm = 7200;
	def.transmission.shiftUpRpm = 6200;
	def.transmission.shiftDownRpm = 3000;
	setDifferentials(def, [axle(2, 3, 1, 1.4)]);
	setAntiRoll(def, 20000, 26000);
	def.assists.driftGripScale = 0.5;
	def.assists.counterSteer = 0.4;
	def.assists.tractionControl = true;
	def.assists.abs = false;
	return def;
}

function awd(def) {
	def.chassis.mass = 1500;
	setWheels(
		def,
		[
			[0.84, -0.05, 1.32],
			[-0.84, -0.05, 1.32],
			[0.84, -0.05, -1.3],
			[-0.84, -0.05, -1.3],
		],
		(wheel, front) => {
			wheel.radius = 0.34;
			wheel.width = 0.24;
			wheel.maxBrakeTorque = front ? 2500 : 1500;
			wheel.maxHandBrakeTorque = front ? 0 : 3000;
		},
	);
	def.engine.maxTorque = 450;
	def.engine.peakTorqueRpm = 4800;
	setDifferentials(def, [axle(0, 1, 0.4, 1), axle(2, 3, 0.6, 1.2)]);
	def.drivetrain.centerLimitedSlipRatio = 1.3;
	setAntiRoll(def, 24000, 18000);
	def.assists.tractionControl = true;
	def.assists.abs = true;
	return def;
}

function offroad(def) {
	def.chassis.mass = 1900;
	setWheels(
		def,
		[
			[0.95, -0.1, 1.45],
			[-0.95, -0.1, 1.45],
			[0.95, -0.1, -1.4],
			[-0.95, -0.1, -1.4],
		],
		(wheel, front) => {
			wheel.radius = 0.42;
			wheel.width = 0.3;
			wheel.inertia = 2.2;
			wheel.maxBrakeTorque = front ? 3000 : 2000;
			wheel.maxHandBrakeTorque = front ? 0 : 3500;
			wheel.suspension.minLength = 0.15;
			wheel.suspension.maxLength = 0.5;
			wheel.suspension.frequency = 1.2;
			wheel.suspension.compressionDamping = 0.45;
			wheel.suspension.reboundDamping = 0.7;
			wheel.tire.longitudinalPeakSlip = 0.2;
			wheel.tire.longitudinalPeakFriction = 1.15;
			wheel.tire.longitudinalSlideSlip = 0.6;
			wheel.tire.longitudinalSlideFriction = 1.0;
			wheel.tire.lateralPeakAngle = deg(12);
			wheel.tire.lateralPeakFriction = 1.1;
			wheel.tire.lateralSlideAngle = deg(30);
			wheel.tire.lateralSlideFriction = 0.95;
			wheel.tire.rollingResistance = 0.025;
		},
	);
	def.engine.maxTorque = 550;
	def.engine.peakTorqueRpm = 3000;
	def.engine.idleRpm = 800;
	def.engine.maxRpm = 5000;
	def.engine.inertia = 0.45;
	setGears(def, [4.0, 2.4, 1.6, 1.15, 0.8]);
	def.transmission.reverseRatio = 3.8;
	def.transmission.finalDrive = 4.3;
	def.transmission.shiftUpRpm = 4500;
	def.transmission.shiftDownRpm = 2000;
	setDifferentials(def, [axle(0, 1, 0.5, 1.3), axle(2, 3, 0.5, 1.3)]);
	def.drivetrain.centerLimitedSlipRatio = 1.3;
	setAntiRoll(def, 10000, 5000);
	def.steering.maxAngle = deg(34);
	def.assists.rollInfluence = 0.35;
	def.assists.selfRighting = 4;
	def.assists.airControl = 1.5;
	def.assists.downforce = 0.5;
	return def;
}

// ---------------------------------------------------------------------------
// Preset matrix: 4 cars x 5 realism levels x 3 drivetrains.
//
// A preset is built in three layers on top of b3DefaultWheeledVehicleDef():
//   1. the car: body, wheels, suspension, real tires, engine, gearbox, brakes, aero. This is
//      the car as it would be at 100% realism, with no driving assists beyond its own.
//   2. the drivetrain layer: which wheels are driven, the differentials, and the anti-roll
//      balance that suits the layout.
//   3. the realism level: grip multipliers, arcade assists and stability aids. Every level is
//      an explicit table, so a value can be read straight off without interpolating.
// The tire coefficients are relative to the default shape friction of 0.6, which is the
// engine's tire reference (B3_VEHICLE_REFERENCE_FRICTION), so default ground scales them by 1.
// ---------------------------------------------------------------------------

function setTire(wheel, tire) {
	wheel.tire.longitudinalPeakSlip = tire.peakSlip;
	wheel.tire.longitudinalPeakFriction = tire.longPeak;
	wheel.tire.longitudinalSlideSlip = tire.slideSlip;
	wheel.tire.longitudinalSlideFriction = tire.longSlide;
	wheel.tire.lateralPeakAngle = deg(tire.latPeakAngle);
	wheel.tire.lateralPeakFriction = tire.latPeak;
	wheel.tire.lateralSlideAngle = deg(tire.latSlideAngle);
	wheel.tire.lateralSlideFriction = tire.latSlide;
	wheel.tire.rollingResistance = tire.rolling;
	wheel.tire.curveRounding = tire.rounding ?? 0;
	// Grip that rises as the contact patch slides slower. Left out, the tire has none.
	wheel.tire.slideSpeedGrip = tire.slideSpeedGrip ?? 0;
	wheel.tire.slideSpeedReference = tire.slideSpeedReference ?? 3;
	// Grip against the car's speed: negative takes grip away at low speed. Left out, none.
	wheel.tire.speedGrip = tire.speedGrip ?? 0;
	wheel.tire.speedGripReference = tire.speedGripReference ?? 10;
	// Grip per newton that falls as the load on the tire rises, so weight transfer moves the
	// balance. Left out, none: grip in proportion to the load, as every preset has it.
	wheel.tire.loadSensitivity = tire.loadSensitivity ?? 0;
	wheel.tire.referenceLoad = tire.referenceLoad ?? 0;
	// Grip that depends on the tire's temperature. Left out, the tire has none, and warms and
	// cools as the engine's default tire does.
	wheel.tire.temperatureGrip = tire.temperatureGrip ?? 0;
	wheel.tire.optimalTemperature = tire.optimalTemperature ?? 85;
	wheel.tire.temperatureRange = tire.temperatureRange ?? 40;
	wheel.tire.heatCapacity = tire.heatCapacity ?? 6000;
	wheel.tire.coolingRate = tire.coolingRate ?? 0.003;
	wheel.tire.coolingSpeedRate = tire.coolingSpeedRate ?? 0.0005;
}

// Shared by every car: geometry, suspension and tire per axle, then the rest of the car
function applyCar(def, car) {
	def.chassis.mass = car.mass;
	def.chassis.autoCenterOfMass = true;
	def.chassis.centerOfMassOffset = [0, car.comHeight, car.comForward];
	const [halfTrack, wheelY, frontZ, rearZ] = car.layout;
	setWheels(
		def,
		[
			[halfTrack, wheelY, frontZ],
			[-halfTrack, wheelY, frontZ],
			[halfTrack, wheelY, rearZ],
			[-halfTrack, wheelY, rearZ],
		],
		(wheel, front) => {
			const axleSettings = front ? car.front : car.rear;
			wheel.radius = car.wheelRadius;
			wheel.width = axleSettings.width;
			wheel.inertia = car.wheelInertia;
			// Spin friction: left out, the engine's default, which is sized for a car's wheel
			if (car.wheelDamping !== undefined) wheel.angularDamping = car.wheelDamping;
			wheel.steerFactor = front ? 1 : 0;
			wheel.maxBrakeTorque = axleSettings.brake;
			wheel.maxHandBrakeTorque = front ? 0 : car.handbrake;
			wheel.suspension.minLength = car.suspension.minLength;
			wheel.suspension.maxLength = car.suspension.maxLength;
			wheel.suspension.frequency = axleSettings.frequency;
			wheel.suspension.compressionDamping = car.suspension.compressionDamping;
			wheel.suspension.reboundDamping = car.suspension.reboundDamping;
			wheel.suspension.bumpStopRestitution = car.suspension.bumpStopRestitution ?? 0;
			wheel.suspension.preload = car.suspension.preload ?? 0;
			setTire(wheel, axleSettings.tire ? { ...car.tire, ...axleSettings.tire } : car.tire);
		},
	);
	Object.assign(def.engine, car.engine);
	setGears(def, car.gears);
	def.transmission.finalDrive = car.finalDrive;
	def.transmission.shiftUpRpm = car.shiftUpRpm;
	def.transmission.shiftDownRpm = car.shiftDownRpm;
	def.transmission.shiftTime = car.shiftTime;
	def.transmission.clutchReleaseTime = car.clutchReleaseTime ?? def.transmission.clutchReleaseTime;
	def.transmission.revMatch = car.revMatch ?? false;
	def.transmission.reverseRatio = car.reverseRatio ?? def.transmission.reverseRatio;
	setAntiRoll(def, car.antiRoll[0], car.antiRoll[1]);
	def.steering.maxAngle = deg(car.steering.maxAngle);
	def.steering.speedReference = car.steering.speedReference;
	def.steering.steerSpeed = car.steering.steerSpeed;
	def.steering.returnSpeed = car.steering.returnSpeed;
	def.steering.counterSteerLock = car.steering.counterSteerLock ?? 0;
	def.assists.downforce = car.downforce;
	def.assists.drag = car.drag;
	def.assists.tractionControl = car.tractionControl;
	def.assists.abs = car.abs;
	def.assists.absBrakeBias = car.absBrakeBias ?? 0;
	// Launch control: left out, the engine's default, which is on
	if (car.launchControl !== undefined) def.assists.launchControl = car.launchControl;
	// A cap on how fast the yaw rate may change (rad/s^2) above a speed (m/s). Left out, none.
	def.assists.yawAccelerationLimit = car.yawAccelerationLimit ?? 0;
	def.assists.yawAccelerationLimitSpeed = car.yawAccelerationLimitSpeed ?? 15;
	return def;
}

/**
 * The cars, as they would be at 100% realism. `drives` lists the drivetrains the car comes
 * with, one matrix preset per drivetrain and realism level. `drive` holds the per car numbers
 * the drivetrain layers read: limited slip ratios and the AWD front torque share.
 */
export const wheeledVehicleCars = {
	sports: {
		title: 'Sports car',
		drives: ['fwd', 'rwd', 'awd'],
		blurb: 'Front engine coupe: 1400 kg, 370 hp, road tires, six gears.',
		color: 0xff6b6b,
		halfExtents: [0.72, 0.28, 2.15],
		mass: 1400,
		// 2 cm lower than before the softer springs, so the arcade levels still barely roll
		comHeight: 0.1,
		comForward: 0.05,
		layout: [0.8, -0.02, 1.3, -1.25],
		wheelRadius: 0.33,
		wheelInertia: 1.0,
		// About 26% of the braking on the rear, near the ideal split at full braking. More rear brake
		// locks the inside rear when braking in a turn, and ABS does not catch it while cornering.
		front: { width: 0.245, brake: 2400, frequency: 1.5 },
		// The rear tires reach their grip sooner than the fronts (12 degrees of slip against 16) and
		// grip 10% harder fully sliding than at their peak: the further the tail steps out, the
		// harder they pull it back, so lifting, a slalom and a flick swing the tail and it returns.
		// They also have more forward grip than the fronts, 1.2 against 0.92 (1.1 against 0.849
		// sliding). With the fronts' value the 100% RWD car spun its wheels for over a second at
		// full throttle from 25 km/h in first gear, and in a turn of 0.12 g: 486 N·m was more than
		// the two tires passed. With 1.2 it does not spin in a straight line and holds to 0.87 g
		// in a turn, and its flick slides to 8 degrees where it spun.
		rear: {
			width: 0.275,
			brake: 783,
			frequency: 1.65,
			tire: { latPeakAngle: 12, latSlide: 1.421, longPeak: 1.965, longSlide: 1.801 },
		},
		handbrake: 2175,
		// Soft springs on long travel, so the body visibly squats, dives and rolls (1.2 degrees of
		// pitch accelerating, 2.2 braking, 2.3 of roll at 100%). A softer spring sags further, so
		// maxLength rises with it and the car keeps its ride height and center of mass.
		suspension: {
			minLength: 0.15,
			maxLength: 0.38,
			// Low compression damping lets sharp bumps pass through the spring instead of
			// kicking the body. Low rebound damping lets the body come back up after a landing:
			// from a 1 m drop it rises 5 cm above its ride height and settles in about a second.
			// At 0.75 it rose 0.2 cm, and the car looked stuck to the ground. 0.3 is also where
			// the landing off the circuit's big hump goes wrong least often (1 lap in 30).
			compressionDamping: 0.3,
			reboundDamping: 0.3,
			// A hard landing bounces: the bump stops give back 40% of the speed the body meets
			// them with. From 1 m the body rises 7 cm above its ride height (5 without), from 2 m
			// it hops 12 cm with the wheels off the ground for a fifth of a second (7 cm, none).
			// At 0.5 the hop is 20 cm, but one perturbed arcade car tips over on rough ground,
			// and the circuit's big hump goes wrong more often (5 laps in 60 against 1).
			bumpStopRestitution: 0.4,
		},
		// Forward grip as tuned by hand on the mountain pass at 50% realism (1.3 there): 3.0 of
		// side grip took the hairpins at 50 km/h and was far too much, then 1.5, then 1.3; forward
		// grip above the side grip was too much braking. The brakes above are sized to it.
		// Side grip in the manner of GTA V's tires: more of it, reached late, and nothing lost past
		// the peak. 1.08 is what the class allows: at 1.1 one perturbed arcade RWD car read 2.00 g
		// against a ceiling of 1.99, and at 1.2 it read 2.14.
		tire: {
			peakSlip: 0.12,
			// The front tires, which set the braking. They had 0.97; the rear tires then got more
			// forward grip of their own (see `rear`), which shortened the stop past the class
			// floor at 100%, and 0.92 puts it back (32.2 m as RWD, 31.4 m before).
			longPeak: 1.506,
			slideSlip: 0.4,
			longSlide: 1.39,
			// Late peaks for a rounded curve. It starts 1.5 times as steep as straight lines to
			// the same peak, so with the peaks at 9 and 7 degrees the car answered the steering
			// too hard (brake and turn swung the 50% AWD car to 25 degrees). At 16 and 12 the car
			// answers the first degrees of steering a fifth more gently than at 12 and 9, and a
			// corner taken too fast on keys slides the 50% RWD car (26 to 35 degrees) where it spun.
			// Later still costs the hairpins: at 20 and 15 each took 0.2 s longer.
			latPeakAngle: 16,
			latPeak: 1.292,
			latSlideAngle: 38,
			// Nothing lost past the peak: a front that slides keeps steering
			latSlide: 1.292,
			rolling: 0.013,
			// Smooth curves through the same points, as on a real tire: no corner at the peak
			rounding: 1,
			// Grip that rises with the car's speed, as Forza Horizon 6's cars have it (see the GT-86R):
			// the friction values are what the tire has at high speed. It had slide speed grip in
			// its place (0.3, half of it left at 5 m/s: more grip the slower the patch slides). The
			// friction values were raised with the change so that the car brakes and corners at 100%
			// as it did, 1.637 times forward and 1.231 sideways: the figures in the comments above
			// are the values before that.
			speedGrip: -0.45,
			speedGripReference: 15,
		},
		// 370 hp at 6900 rpm: the torque falls in a line from its peak to 75% of it at the limiter.
		// In second and third gear the car is power limited, so the torque is what it pulls with
		// out of a corner; in first, traction control holds the tires well under their grip.
		engine: {
			maxTorque: 486,
			peakTorqueRpm: 5000,
			idleRpm: 850,
			maxRpm: 7200,
			inertia: 0.2,
		},
		gears: [3.6, 2.2, 1.55, 1.2, 0.98, 0.82],
		finalDrive: 3.6,
		// The engine shifts at 90% of the limiter, where racing games shift. The gearbox reads the
		// road speed, which trails the engine by the clutch slip (about 270 rpm here), so the
		// setting sits that far below 90%.
		shiftUpRpm: 6200,
		shiftDownRpm: 3200,
		// A shift by hand: 0.3 s with the clutch open, in which the revs go to the next gear
		// (down on an upshift, blipped up on a downshift), then 0.25 s for the clutch to take
		// up with the throttle following it. At 0.12 s with no rev match the throttle came
		// back on an open clutch: the revs flared and the clutch dragged them down.
		shiftTime: 0.3,
		clutchReleaseTime: 0.25,
		revMatch: true,
		// Stiffer bars on the softer springs keep the roll within each realism level's range.
		// Most of it at the front (they were 20000 and 16000): the bar that resists the roll
		// takes the load off its own inside wheel, and at the rear that is the wheel that spins
		// the drive away out of a slow corner. The total is about the same, so the roll is too.
		antiRoll: [28000, 6000],
		steering: {
			// A later tire peak takes more lock: a 7 m hairpin needs 21 degrees for its radius
			// and the fronts' slip angle on top. At 34 the car sat at full lock there with the
			// fronts at 60% of their peak.
			maxAngle: 40,
			// Lock left at speed, sized to the side grip: 20 turned the fronts in harder than
			// the rear could follow and spun the car in a slalom (80 degrees of sideslip). With
			// 40 degrees of lock, 14.5 leaves 6.4 degrees at 120 km/h, where 34 and 15 left 5.7.
			// 13.6, which leaves the same 5.7, left two RWD cars short of the turn at speed check
			// with the later tire peaks, and 15.5 swung the arcade RWD car to 26 degrees braking
			// mid corner.
			speedReference: 14.5,
			steerSpeed: 4,
			returnSpeed: 6,
			// Opposite lock reaches toward where the car is sliding: a 20 degree slide at
			// 110 km/h is caught in 0.8 s with full opposite lock (1.9 s without, after swinging
			// out to 53 degrees). At 1 a keyboard over-corrects.
			counterSteerLock: 0.5,
		},
		downforce: 0.25,
		drag: 0.4,
		// No traction control: the throttle is the driver's. ABS stays.
		tractionControl: false,
		abs: true,
		// ABS gives the brake part of the side grip it would keep free for steering. At 0, braking
		// at full lock on keys from 100 to 40 km/h took 43.7 m at 50% RWD (0.77 g) against 32.0 m with
		// ABS off: the fronts sit at their peak slip angle, where ABS left the brake a third of its
		// torque. At 0.2 it takes 33.3 m (1.03 g) and the car still turns more than with ABS off (44
		// degrees against 37). From 0.3 up the tire's own friction ellipse sets the split. Front
		// wheels only: the rears keep their side grip, or braking mid corner swings the tail out.
		absBrakeBias: 0.2,
		// Open at the front: a limited slip front axle pulls the car aside under wheelspin.
		// At the rear the speed ratio limited slip is off (`rearLsd` 1). With no traction control
		// and a key for a throttle it spun both rear wheels at full lock and full throttle and
		// the car looped (53 degrees of sideslip from 30 km/h at 50% RWD, the wheels spinning for
		// the whole 3 s), and it is all or nothing: 1.1 to 1.3 looped exactly as 1.5 did.
		// `rearLock` is the clutch type limited slip, which has the middle: the wheel with grip
		// gets up to a fifth of the drive more than the one that spins. Fully open, the inside
		// wheel spun the torque away out of every slow corner; at 0.1 it still spun in a gentle
		// one, from 0.56 g at full throttle in first gear at 50% RWD, and at 0.2 from 0.98 g.
		// From 0.35 up it loops as the ratio did, and every step on the way there swings the
		// tail further when the car is thrown about on the throttle: lifting mid corner at 50%
		// it slides to 25 degrees (8 at 0.1). The realism level scales it (`differentialLock`).
		drive: {
			frontLsd: 1.0,
			rearLsd: 1.0,
			centerLsd: 1.3,
			awdFront: 0.4,
			awdRearGrip: 0.985,
			rearLock: { preload: 0, acceleration: 0.2, deceleration: 0 },
		},
		// At 50% the tail moves: lifting mid corner or flicking the car swings it out to about 15
		// degrees (8 to 12 without this) and it comes back, and a corner taken too fast mostly slides
		// instead of ploughing wide. The 25% and arcade rows loosen the rear themselves, and the same
		// cut on the tire (every level) took those two past the 25 degree limit. 0.985 moved more
		// (18 degrees) but rolled two cars landing the circuit's big hump at the autopilot's top pace.
		rearGrip: { 50: 0.99 },
	},
	rally: {
		title: 'Rally car',
		drives: ['fwd', 'rwd', 'awd'],
		blurb:
			'Gravel spec hatch: 1230 kg, long travel, loose surface tires, hydraulic handbrake, no TC or ABS.',
		color: 0x4d96ff,
		halfExtents: [0.74, 0.34, 2.0],
		mass: 1230,
		comHeight: 0.16,
		comForward: 0.08,
		layout: [0.8, -0.05, 1.25, -1.25],
		// Tall gravel tires. The final drive, brakes and wheel inertia scale with the radius
		// (0.33 m before), so the gearing and stopping force stay the same.
		wheelRadius: 0.37,
		wheelInertia: 1.13,
		front: { width: 0.235, brake: 2580, frequency: 1.3 },
		// The rear tires grip sooner (11.5 degrees against 14.5) and 5% more, and 10% harder again
		// fully sliding than at their peak, so a tail that steps out is pulled back. A locked rear
		// tire slides forward at 0.95 (its peak is 1.45): with the forward grip raised to fit the speed
		// grip, a fuller slide held the handbrake turn of the front driven car under 60 degrees a second
		rear: {
			width: 0.235,
			brake: 1680,
			frequency: 1.4,
			tire: { latPeak: 1.193, latSlide: 1.313, latPeakAngle: 11.5, longPeak: 1.45, longSlide: 0.95 },
		},
		handbrake: 4480,
		// Soft springs (1.3/1.4 Hz) so the body pitches 2-2.5 degrees on launch, 3 under braking and
		// rolls nearly 3. The preload carries their extra sag, so the ride height stays put without a
		// longer droop or a lower bump stop: either one throws the car off its roof at 100%, where it
		// must stay.
		suspension: {
			minLength: 0.12,
			maxLength: 0.45,
			preload: 0.037,
			compressionDamping: 0.3,
			// As on the sports car: the body comes back up after a landing, and bounces off the
			// bump stops after a hard one. 0.4 of rebound damping, not the sports car's 0.3: on
			// these soft springs the FWD arcade car was still rocking two seconds after a drop.
			// 0.3 of bounce, not 0.4: one perturbed 50% RWD car went over on rough ground.
			reboundDamping: 0.4,
			bumpStopRestitution: 0.3,
		},
		// Rounded curves, as on the sports car: the peaks sit a third later than they did on
		// straight lines (11 and 9 degrees), where the steeper start of the curve would make the
		// car answer the steering too hard, and nothing is lost past the front's peak
		tire: {
			peakSlip: 0.18,
			longPeak: 1.326,
			slideSlip: 0.6,
			longSlide: 1.225,
			latPeakAngle: 14.5,
			latPeak: 1.137,
			latSlideAngle: 30,
			latSlide: 1.137,
			rolling: 0.018,
			rounding: 1,
			// No slide speed grip: with it one perturbed 50% RWD car swung to 25 degrees braking
			// mid corner and another went over on rough ground. This car sits on a cliff.
			// Grip that rises with the car's speed, as Forza Horizon 6's cars have it (see the GT-86R):
			// the friction values are what the tire has at high speed. They were raised with it so
			// that this car brakes and corners at 100% as it did, 1.263 times forward and 1.137 sideways.
			speedGrip: -0.45,
			speedGripReference: 15,
		},
		engine: {
			maxTorque: 400,
			peakTorqueRpm: 4000,
			idleRpm: 1000,
			maxRpm: 7500,
			inertia: 0.12,
		},
		gears: [3.3, 2.3, 1.75, 1.4, 1.15, 0.98],
		finalDrive: 4.93,
		shiftUpRpm: 6500,
		shiftDownRpm: 3600,
		// Shifts as on the sports car: 0.3 s with the clutch open while the revs go to the next
		// gear, then 0.25 s for the clutch to take up with the throttle following it
		shiftTime: 0.3,
		clutchReleaseTime: 0.25,
		revMatch: true,
		// Stiffer bars on the softer springs keep the 25% level inside its roll range
		antiRoll: [18000, 13500],
		steering: {
			maxAngle: 38,
			speedReference: 15,
			steerSpeed: 5,
			returnSpeed: 7,
			counterSteerLock: 0.5,
		},
		downforce: 0.15,
		drag: 0.45,
		tractionControl: false,
		abs: false,
		// For the levels that turn ABS on (50% down), as on the sports car
		absBrakeBias: 0.2,
		// A strongly locking rear differential spins the inside rear wheel up on power and swings the
		// tail out (1.6 read 1.21 g in the lateral test on gravel tires); 1.1 drives straight and stays put
		drive: { frontLsd: 1.3, rearLsd: 1.1, centerLsd: 1.4, awdFront: 0.5 },
	},
	super: {
		title: 'Supercar',
		// A mid engine: no front wheel drive version
		drives: ['rwd', 'awd'],
		blurb:
			'Mid engine: 1550 kg, 720 N·m, sticky tires, seven gears and real downforce.',
		color: 0xffc94d,
		halfExtents: [0.84, 0.24, 2.3],
		mass: 1550,
		comHeight: 0.06,
		comForward: -0.25,
		layout: [0.86, 0, 1.4, -1.3],
		wheelRadius: 0.35,
		wheelInertia: 1.2,
		// About 1.15x what the front tires carry at peak grip. A much stronger brake overshoots the
		// peak slip on a full brake step, and ABS cannot release a wheel once it is past the peak.
		front: { width: 0.255, brake: 2400, frequency: 1.7 },
		// Mid engine, but under hard braking the weight moves forward: 1500 N·m puts about 38% of the
		// braking on the rear (2200 was 48% and spun the car braking into a turn). The rear tires grip
		// as hard as the fronts but reach it sooner (7.5 degrees of slip against 8.5) and grip harder
		// still past the peak, so a lift through the steering limiter does not swing the tail out. 5%
		// more rear grip at the peak did that too, but left the fronts washing out at full lock.
		rear: {
			width: 0.325,
			brake: 1500,
			frequency: 1.85,
			// Sooner than the fronts (7.5 degrees against 8.5) and 10% harder fully sliding
			tire: { latPeakAngle: 7.5, latSlide: 1.536 },
		},
		handbrake: 2000,
		// Soft springs (1.7/1.85 Hz) so the body visibly pitches and rolls: about 1.1 degrees of squat,
		// 1.6 of dive and 1.5 of roll at 100%, from 0.5, 0.7 and 1.0. The preload carries their extra
		// sag, so the ride height is unchanged. Below 2.2 Hz the car used to settle level on its roof,
		// which the engine could not right before nilo-technologies/box3d#15; at 1.6 Hz the 100% AWD
		// car rolled landing the stage's jump.
		suspension: {
			minLength: 0.15,
			maxLength: 0.3,
			preload: 0.047,
			// Low compression damping against the rebound lets sharp bumps pass through the
			// spring instead of kicking the body, as real dampers do
			compressionDamping: 0.35,
			// Softer rebound as on the sports car, but less of it, and no bounce off the bump stops:
			// on 15 cm of travel the car bottoms out on rough ground, and with any bounce (0.4 down
			// to 0.05) one or another 50% car went over there.
			reboundDamping: 0.45,
		},
		// The sports car's treatment with the supercar's own grip: rounded curves with the peaks
		// a third later than on straight lines (6.5 and 5.5 degrees), and nothing lost past the
		// front's peak. With 9% less grip, as the sports car lost, it fell out of its class (1.09 g
		// against 1.1), and peaks at 11 degrees left the steering too little lock at speed.
		tire: {
			peakSlip: 0.09,
			longPeak: 1.65,
			slideSlip: 0.35,
			longSlide: 1.523,
			latPeakAngle: 8.5,
			latPeak: 1.396,
			latSlideAngle: 18,
			latSlide: 1.396,
			rolling: 0.012,
			rounding: 1,
			// No slide speed grip: a tire that peaks at 8.5 degrees slides slowly even at its
			// limit, so it keeps most of that grip at speed, and the car changed character there
			// (two RWD cars left the pass on keys at the top pace).
			// Grip that rises with the car's speed, as Forza Horizon 6's cars have it (see the GT-86R):
			// the friction values are what the tire has at high speed. They were raised with it so
			// that this car brakes and corners at 100% as it did, 1.269 times forward and 1.117 sideways.
			speedGrip: -0.45,
			speedGripReference: 15,
		},
		engine: {
			maxTorque: 720,
			peakTorqueRpm: 6000,
			idleRpm: 1000,
			maxRpm: 8500,
			inertia: 0.15,
		},
		gears: [3.2, 2.3, 1.75, 1.4, 1.15, 0.95, 0.78],
		finalDrive: 3.4,
		// The engine shifts at 90% of the limiter; the clutch slips about 490 rpm here, so the
		// setting is that much lower. Near the limiter an upshift would never fire at all.
		shiftUpRpm: 7150,
		shiftDownRpm: 4200,
		// Shifts as on the sports car: 0.3 s with the clutch open while the revs go to the next
		// gear, then 0.25 s for the clutch to take up with the throttle following it
		shiftTime: 0.3,
		clutchReleaseTime: 0.25,
		revMatch: true,
		antiRoll: [30000, 26000],
		steering: {
			maxAngle: 32,
			speedReference: 15,
			steerSpeed: 4,
			returnSpeed: 6,
			counterSteerLock: 0.5,
		},
		downforce: 0.6,
		drag: 0.38,
		// No traction control, as on the sports car. ABS stays.
		tractionControl: false,
		abs: true,
		// As on the sports car
		absBrakeBias: 0.2,
		drive: { frontLsd: 1.1, rearLsd: 1.4, centerLsd: 1.25, awdFront: 0.3 },
	},
	// The Toyoda GT-86R (ZN8, six speed manual). The car itself is from Toyoda's published figures:
	// 2.4 litre flat four with 250 N·m and 234 PS, the gearbox ratios and 4.1 final drive, 1276 kg
	// split 53:47, 2575 mm wheelbase, 1520 and 1550 mm tracks, 860 and 830 mm overhangs, 215/40R18
	// tires. How it drives is set to the stock GT-86R of Forza Horizon 6, measured from the game's
	// telemetry in two drives on a gamepad (Normal steering, ABS on, traction and stability control
	// off, automatic gearbox): its launch and acceleration to 160 km/h, where it shifts, how hard
	// it brakes and corners at each speed, how tight it turns, and how far its body leans. That
	// car is not the real one: it stops from 100 km/h in under 30 m where the real car takes 37.5,
	// corners at 1.3 to 1.7 g where the real car makes 0.98 on a skidpad, and grips harder the
	// faster it goes. What the telemetry does not give (the height of the center of mass, brake
	// balance) follows the sports car, sized to this car's weight. As FWD or AWD it is a what-if,
	// like the other cars.
	gt86r: {
		title: 'GT-86R',
		// As Toyoda builds it
		drives: ['rwd'],
		blurb: 'Toyoda GT-86R: 1276 kg, 234 PS flat four, 215/40R18 road tires, six speed manual.',
		color: 0x3d7bd9,
		// 4265 mm long. The box is narrower than the 1775 mm body so the tires stand outside it,
		// as on the other cars, and as low as theirs: the wheels reach 0.2 m past it.
		halfExtents: [0.69, 0.28, 2.13],
		mass: 1276,
		// What the levels below 100% do differently on this car. At 75% and 50% the limited slip
		// differential locks three quarters as hard: with all of it the 50% car slid to 37 degrees
		// at full lock and full throttle, where that level is to forgive, and the 75% RWD car
		// looped and rolled on the uphill pass following the racing line. And the cornering forces
		// act higher up than the levels have them (their rollInfluence is 0.1, 0.15, 0.2 and
		// 0.25): from 50% down this car corners at over 2 g, and on rough ground it went over in
		// 7 of 135 runs with the mass and the grip a little off each way; with these, in 1 or 2.
		// The 50% AWD car (a what-if then, gone since the car comes as RWD only) was the one that
		// went: with 0.35 at 50% and the softer bars that came with the game's springs, 4 of 15.
		levels: {
			75: { differentialLock: 0.75, rollInfluence: 0.25 },
			50: { differentialLock: 0.75, rollInfluence: 0.4 },
			25: { rollInfluence: 0.4 },
			0: { rollInfluence: 0.45 },
		},
		// The arcade level loosens the rear a little more than on the other cars (0.95, the
		// level's 0.975): with the rear tires' 2.05 it ploughed, turning at 2.15 g at full lock and
		// 120 km/h with its grip 2% short, under the level's 2.16.
		rearGrip: { 0: 0.95 },
		// Above the hubs: 0.40 m above the road (the real car's is about 0.46 m). It was 0.13,
		// 0.44 m: at 1.5 g of side grip the car then tipped over on the mountain pass. The car's
		// balance was tuned around that height and does not hold much below this one.
		comHeight: 0.09,
		// The most a realism level lowers it. The body's sides cannot start lower than the ground
		// clearance allows, 0.26 m above the road: with the arcade level's 0.25 the center of mass
		// was 0.12 m under them, and the car went over when another hit it in the side at 60 km/h.
		comDropLimit: 0.17,
		// 53% of the weight on the front axle
		comForward: 0.062,
		// The front axle is 860 mm behind the nose of a 4265 mm body, and the wheelbase 2575 mm.
		// One half track for both axles: the mean of 760 and 775 mm.
		layout: [0.7675, -0.02, 1.2725, -1.3025],
		// 215/40R18 is 629 mm across unloaded (the game's rolls at 0.313 m)
		wheelRadius: 0.31,
		wheelInertia: 0.85,
		// The rear takes about 15% of the braking, less than on the sports car, as more of the
		// weight is on the front and more of it goes there at 1.7 g. The front brake is sized for
		// the front tires' forward grip at the arcade level, as the other cars' are. The springs
		// are the game's, as near as its telemetry tells: under braking its front suspension
		// compresses 12.8 mm and its rear extends 12.7 mm for each g, and this car's 12.7 and
		// 13.0 (with 1.5 and 1.7 Hz they were 30 and 26 mm, and with 1.92 and 2.18 Hz 19.9 and
		// 17.0). The game's car bounces at about 2.4 Hz at the front and 2.5 at the rear on the
		// road, which is these. With them the load moved onto the front axle is 1905 N for each
		// g of braking, and the game's, from its travel and those frequencies, about 1940 N.
		front: { width: 0.215, brake: 5100, frequency: 2.39 },
		// The rear tires peak a degree sooner than the fronts and keep more of their grip fully
		// sliding (0.85 of it against 0.8), so the tail comes back. Spinning, they keep 0.98 of
		// their forward grip (1.761 against the fronts' peak of 1.791, which they share): flat out
		// from rest the game's car spins its wheels for two seconds and still gains speed at
		// 0.62 g. Their side grip is 2.223 (the fronts' 2.093; 2.05 and 1.93 before the load
		// sensitivity's refit, see the fronts' \`tire\`): the game's
		// car is held by its front tires at full steering, and with the yaw damping's short memory
		// (0.05 s) equal grip let this one's tail step out at full input from 55 km/h up, where the
		// steering limiter then took the lock away (4.1 degrees at 85 km/h, the game's 8.9). Their load
		// sensitivity is half the fronts' (0.05): with 0.1 on them too the keyboard driver left the
		// pass in 5 of 20 runs (3 at 0.05, 2 with none), the tail stepping out as the
		// weight came off it.
		rear: {
			width: 0.215,
			brake: 900,
			frequency: 2.52,
			tire: { latPeakAngle: 6.5, latPeak: 2.223, latSlide: 1.887, longSlide: 1.761, loadSensitivity: 0.05 },
		},
		handbrake: 1900,
		// The springs above carry the car 6 cm higher than the 1.5 and 1.7 Hz ones did, so the
		// suspension is that much shorter at full stretch: the car stands where it stood, 0.60 m.
		// It then has 43 and 39 mm of droop below its resting height (the game's has 48 and 44)
		// and 125 and 129 mm of travel to the bump stops (95 to full compression in the game).
		// Damping 0.75 (0.3): in a drive of the game's car thrown from braking to throttle and
		// side to side, its pitch against the forward g is a second order response at 2.37 Hz
		// with a damping ratio of 0.79, and its roll is damped harder still (1.05 to 1.23); at 0.3
		// this car's pitch and roll overshot at a ratio of 0.37. At 0.75 its pitch is 2.40 Hz
		// at 0.80, its roll about 0.8, and the travel per g is unchanged.
		suspension: {
			minLength: 0.15,
			maxLength: 0.318,
			compressionDamping: 0.75,
			reboundDamping: 0.75,
			bumpStopRestitution: 0.4,
		},
		// The game's tire, read off its telemetry. It grips harder the faster the car goes
		// (`speedGrip`): under the full pedal with ABS the game's car slows at 1.1 g from 30 km/h,
		// 1.3 g from 50, 1.4 g from 70 and 1.5 to 1.7 g from 90 to 200. The friction values are
		// what the tire has at high speed; at 15 m/s it has 0.775 of them, standing still 0.55.
		// This car reads 1.10, 1.28, 1.41, 1.50 and 1.56 to 1.71 g, and stops from 100 to
		// 20 km/h in 27.8 m, where the game's takes 28.7 (below 23 km/h the game's automatic
		// gearbox selects reverse with the brake held, so its stops are compared to 20 km/h).
		// To the side it has 1.93: at full steering the game's car holds 1.25, 1.27 and 1.33 g
		// round circles of 6.9, 10.6 and 14.9 m at 33, 41 and 50 km/h, and this one 1.15, 1.23
		// and 1.29 g round 7.8, 11.1 and 16.7 m. The peak is at 7.5 degrees, which is the slip
		// angle the game calls 1.0 (its rear tires' telemetry against their own sideslip, 7.1 to
		// 7.5 degrees to the unit), and far past it the tire keeps 0.8 of its grip: the game's
		// car corners at 73% of its best in a slide of three times that angle and more.
		tire: {
			peakSlip: 0.12,
			longPeak: 1.791,
			slideSlip: 0.4,
			longSlide: 1.638,
			latPeakAngle: 7.5,
			latPeak: 2.093,
			latSlideAngle: 25,
			latSlide: 1.67,
			rolling: 0.013,
			rounding: 1,
			speedGrip: -0.45,
			speedGripReference: 15,
			// Grip per newton falls as the load rises, as on a road tire (0.1; the rear tires 0.05, see
			// `rear`), so the weight moved onto the outside and the front tires costs them grip. The
			// friction values were raised with it (sideways 1.084 times, forward 1.024) so that the 100%
			// car brakes and corners at 60 mph as it did: the figures in the comments above are the
			// values before that. Round the circles at full steering the car now holds 1.19, 1.27 and
			// 1.33 g at 33, 42 and 53 km/h, where the game's holds 1.25, 1.27 and 1.33 (1.15, 1.23 and
			// 1.29 without it): the circles are lighter on the outside tires than a 1.7 g corner.
			loadSensitivity: 0.1,
			// The tire has a temperature it grips best at. The friction values above hold at
			// 75 degrees; at 100% realism it grips 11% less at 20 degrees, where it starts, 5%
			// less at 45, under 2% less from 60 to 90, 7% less at 110 and 11% less at 130. The
			// less realistic levels have less of it and the arcade level none (the level's
			// tireTemperature). The cooling was fitted to the mountain pass at 100% before the
			// tire was set to the game's (see the changelog for where it stands now). The game's
			// own tire temperature moves far faster than one mass of rubber can: its tread is
			// back from 150 to 85 degrees two seconds after a slide. This model does not do that.
			temperatureGrip: 0.2,
			optimalTemperature: 75,
			temperatureRange: 50,
			heatCapacity: 6000,
			coolingRate: 0.004,
			coolingSpeedRate: 0.0009,
		},
		// The game's engine at full throttle: 244 N·m at 3000 rpm, 250 at 4000, 246 at 5000, 240
		// at 6000, 232 at 7000 and 215 at 7500, with 170 kW at 7150, and it revs to 8250. The
		// figures are what reaches the flywheel, and the engine's own friction (angularDamping,
		// 0.08: 34 N·m at 4000 rpm and 59 at 7000, which is also its engine braking) comes off the
		// curve below. So the curve is flat at 288 N·m from 3700 rpm: 254 at 4000, 242 at 5500,
		// 229 at 7000 and 225 at 7500. It is two straight lines, so past 7400 rpm it keeps
		// torque the game's engine loses; the gearbox has shifted by then in every gear but first.
		engine: {
			maxTorque: 288,
			peakTorqueRpm: 3700,
			idleRpm: 800,
			maxRpm: 8250,
			inertia: 0.15,
			idleTorqueScale: 0.6,
			maxRpmTorqueScale: 1.0,
		},
		gears: [3.626, 2.189, 1.541, 1.213, 1.0, 0.767],
		reverseRatio: 3.438,
		finalDrive: 4.1,
		// The game's automatic gearbox shifts up at 7570 rpm in every gear (62, 97, 138 and
		// 176 km/h), 92% of the limiter, and this engine does with the setting 270 rpm under it.
		// Going down the game leaves third at 3740 rpm and second at 3310.
		shiftUpRpm: 7300,
		shiftDownRpm: 3700,
		// The game's shift: a third of a second with no torque, then a fifth for it to come back
		shiftTime: 0.25,
		clutchReleaseTime: 0.15,
		revMatch: true,
		// The game's car rolls 0.76 to 0.88 degrees for each g of cornering: its left wheels' travel
		// less its right ones' is 21.0 mm a g at the front and 21.1 at the rear. This one's is 21.2
		// at both (with 17500 and 14100 and the softer springs it was 1.9 degrees). The game's
		// telemetry cannot say how its own roll stiffness is shared between the axles: here the
		// front takes 53% of the load moved across, the front axle's share of the weight.
		antiRoll: [44500, 36100],
		steering: {
			// The game's lock, from the direction its front axle moves in at full steering input
			// at walking pace: 39.7 degrees (the real car's wheels turn 28.5 and 38.6). With
			// 12.5 m/s the lock left at speed is the game's to within 2 degrees from 33 km/h up
			// (24.6 for 25.7 at 33 km/h, 14.5 for 15.3 at 53, 10.3 for 10.5 at 72, 8.4 for 8.9
			// at 82). From 15 to 30 km/h the game still has all of it and this car has 33 to 29:
			// the game limits its steering by the front tires' slip, not by the speed.
			maxAngle: 39.7,
			speedReference: 12.5,
			steerSpeed: 4,
			returnSpeed: 6,
			counterSteerLock: 0.5,
		},
		// A road car with no wings
		downforce: 0,
		// Sized to the game's acceleration from 100 to 160 km/h (7.41 s; this car 7.43 s). The
		// game's car was still gaining speed at 213 km/h, so its top speed is not known; this
		// one's is 245 km/h in sixth. Toyoda gives 226 km/h, which 0.43 gave.
		drag: 0.34,
		// Driven as the game's was: no traction control, and no launch control either, so flat
		// out from rest the rear wheels spin for two seconds. ABS stays.
		tractionControl: false,
		launchControl: false,
		abs: true,
		absBrakeBias: 0.2,
		// A Torsen limited slip differential at the rear: torque sensing, no preload. Its bias
		// ratio is not published. It has 45% under power (a bias ratio of 2.6) and 10% off it:
		// with the 30% it had, the inside rear wheel spun the drive away in a circle at full
		// steering from 40 km/h, where the game's car holds 50 km/h on a third of its throttle.
		// With 50% it looped in that circle at 45% throttle; with 45% it holds 52 km/h there and
		// loops at 60%.
		drive: {
			frontLsd: 1.0,
			rearLsd: 1.0,
			centerLsd: 1.3,
			awdFront: 0.4,
			awdRearGrip: 0.985,
			rearLock: { preload: 0, acceleration: 0.45, deceleration: 0.1 },
		},
	},
	// The Handa Civik Type RS of 1997 (EK-9, five speed manual), as the stock EK-9 of Forza Horizon 6
	// drives. The body is from Handa's catalog: 1050 kg, 2620 mm wheelbase and 1480 mm tracks on a
	// 4180 mm body, 195/55R15 tires, a helical limited slip differential, front wheel drive. The
	// engine, the gearbox's shifts, the tire, the steering, the springs, bars and dampers and the
	// drag were read from the game's telemetry (the Data Out packets it sends), in two drives on a
	// gamepad with Normal steering, ABS on, traction and stability control off and the automatic
	// gearbox, as the GT-86R's were: a test card (two standing starts, two full stops from 177 km/h,
	// circles at full steering at 21 to 49 km/h, spins, roads to 210 km/h) and a mountain road up
	// and down. The gear ratios, the final drive and the tire's rolling radius are the catalog's,
	// and the game's are the same. What neither gives (the weight split, the overhangs, the height
	// of the center of mass) is taken from the GT-86R and sized to this car, with 61% of the weight
	// on the front axle.
	civik: {
		title: 'Civik Type RS EK-9',
		// As Handa builds it
		drives: ['fwd'],
		blurb: 'Handa Civik Type RS (EK-9): 1050 kg, 185 PS at 8200 rpm, 195/55R15 tires, five speed manual.',
		color: 0xf2f2ee,
		// 4180 mm long, 1695 mm wide. The box is narrower than the body so the tires stand
		// outside it, as on the other cars.
		halfExtents: [0.65, 0.28, 2.09],
		mass: 1050,
		// 0.38 m above the road. It was 0.40 m, as the GT-86R's: on the metrics' rough ground the 50%
		// car then went over in 2 of 6 runs, landing a jump nose first and sliding (1 in 48 over
		// other starts, and at 25% too); 2 cm lower, none of 48 at 25% or 50%
		comHeight: 0.08,
		// As on the GT-86R; this lighter, narrower car needs a little less
		comDropLimit: 0.15,
		// The FWD layer moves the center of mass 0.15 m forward: together they put 61% of the
		// weight on the front axle
		comForward: 0.083,
		// A 2620 mm wheelbase and 1480 mm tracks. The overhangs are not in the catalog: 835 mm
		// at the front and 725 mm at the rear, from the car's side view.
		layout: [0.74, -0.02, 1.255, -1.365],
		// 195/55R15 is 596 mm across unloaded, on a light 15 inch wheel (the game's rolls at
		// 0.298 m)
		wheelRadius: 0.298,
		wheelInertia: 0.6,
		// The springs are the game's, as near as its telemetry tells, measured as the game gives
		// it, from the suspension's travel, with this car driven through the recordings' own
		// inputs on flat ground: against the forward g the front travels 19.0 to 19.2 mm a g in
		// the game and 19.2 here, the rear 10.8 to 11.9 and 11.0 here, pitch 30 to 31 mm a g in
		// both (with the 1.9 Hz rear it had: 20.4, 26 and 46). The rear has to be this stiff: in
		// the game's full stops it hardly lifts (5 mm a g; this one 11), which no spring here
		// gives without a ride far too hard, and the game may have suspension geometry that holds
		// it down. The front brake is sized for the front tires' forward grip at the arcade level
		// (with 2100 N·m the arcade car stopped long), the rear for the game's braking (below): with
		// 300 N·m the car slowed at 1.06 to 1.26 g where the game's slows at 1.20 to 1.37.
		front: { width: 0.195, brake: 3600, frequency: 1.7 },
		// The rear tires peak a little sooner than the fronts and keep a little more of their grip
		// fully sliding (0.95 of it against 0.92), and have more forward grip (1.45 against 1.31):
		// with the fronts' the car braked 3 to 6% under the game's at every speed.
		rear: {
			width: 0.195,
			brake: 480,
			frequency: 2.85,
			tire: { latPeakAngle: 8, latSlide: 1.29, longPeak: 1.45, longSlide: 1.31 },
		},
		handbrake: 1300,
		// Damping 0.8 (0.3): the game's travel against the g, fitted as a second order response,
		// settles at a damping ratio of 0.76 to 0.96 at the front in pitch and 0.8 to 1.6 in roll;
		// at 0.3, with these springs, this car's front read 0.37 and its roll 0.3 to 0.45, and at
		// 0.8 they read 0.85 to 0.87 and 0.80. Its roll stays quicker than the game's (about
		// 5.8 Hz against 2 to 2.4 at the front), as the GT-86R's does.
		suspension: {
			minLength: 0.15,
			maxLength: 0.38,
			compressionDamping: 0.8,
			reboundDamping: 0.8,
			bumpStopRestitution: 0.4,
		},
		// The game's tire, read off its telemetry. It grips harder the faster the car goes, far
		// less than the GT-86R's does (`speedGrip` -0.15, the GT-86R's -0.45): under the full pedal
		// with ABS the game's car slows at 1.20 g from 30 km/h, 1.26 from 50, 1.27 to 1.31 from 70
		// to 110 and 1.35 to 1.37 from 130 to 150, and this one at 1.17, 1.22, 1.26 to 1.32 and
		// 1.34 to 1.36. The friction values are what the tire has at high speed; at 15 m/s it has
		// 0.925 of them, standing still 0.85. To the side it has 1.36 with its peak at 9.2
		// degrees, the slip angle the game calls 1.0 (its rear tires' telemetry against their own
		// sideslip, 9.0 to 9.2 degrees to the unit): at full steering and half throttle the game's
		// car holds 1.13, 1.13 and 1.15 g round circles of 5.8, 11.5 and 16.3 m at 29, 41 and
		// 49 km/h, and this one 1.16, 1.15 and 1.16 g round 5.7, 11.2 and 16.3 m. Far past the peak
		// it keeps 0.92 of its grip: on the mountain road the game's car corners at 95% of its
		// best with its tires at three times that angle and more.
		tire: {
			peakSlip: 0.12,
			longPeak: 1.31,
			slideSlip: 0.4,
			longSlide: 1.186,
			latPeakAngle: 9.2,
			latPeak: 1.36,
			latSlideAngle: 25,
			latSlide: 1.25,
			rolling: 0.013,
			rounding: 1,
			speedGrip: -0.15,
			speedGripReference: 15,
		},
		// The game's engine at full throttle: 129 N·m at 3000 rpm, 140 at 4000, 142 at 5000, 147
		// at 6000, 158 at 7000, 160 at 7500, 159 at 8000 and 155 at 8500, with 136 kW at 8226, and
		// 140 at 9000, which it reached going downhill: it revs past 9200. The figures are what
		// reaches the flywheel, and the engine's own friction (angularDamping, 0.08: 42 N·m at
		// 5000 rpm and 67 at 8000) comes off the curve below. So the curve rises in a straight
		// line from 124 N·m at idle to 226 at 8000 rpm, which is the game's to within 5 N·m from
		// 3000 to 8000 (a straight line does not follow the game's cam changeover: its curve is
		// flat from 4500 to 5500 rpm and climbs again from 6000), and falls to 212 at 9200. The
		// inertia is 0.12 (0.08): at a standstill the game's engine revs from idle to 5700 rpm in
		// 0.4 s, which is about that for its torque.
		engine: {
			maxTorque: 226,
			peakTorqueRpm: 8000,
			idleRpm: 800,
			maxRpm: 9200,
			inertia: 0.12,
			idleTorqueScale: 0.55,
			maxRpmTorqueScale: 0.94,
		},
		gears: [3.23, 2.105, 1.458, 1.107, 0.848],
		reverseRatio: 3.0,
		finalDrive: 4.4,
		// The game's automatic gearbox shifts up at 8430 to 8460 rpm in every gear (62, 98 and
		// 144 km/h), 92% of the limiter, and this engine does at 8365 with the setting 165 rpm
		// under it; in first at about 9000, as the engine does not shift up while the front wheels
		// slip. Going down the game leaves second at 3540 to 4140 rpm and third at 4070 to 4380.
		shiftUpRpm: 8200,
		shiftDownRpm: 4000,
		// The game's shift: 0.36 s with no torque, then 0.23 s for it to come back
		shiftTime: 0.27,
		clutchReleaseTime: 0.18,
		revMatch: true,
		// The FWD layer takes a fifth off the front bar and adds three fifths to the rear one.
		// The game's car rolls 0.73 degrees for each g of cornering: its left wheels' travel less
		// its right ones' is 23 mm a g at the front and 15 at the rear, and this one's 19.9 at both
		// (one rigid body leans as much at either end: the mean is matched). With 22000 and 11000
		// and the softer springs it was 40.
		antiRoll: [49000, 28000],
		steering: {
			// The game's lock, from the direction its front axle moves in at full steering input
			// at walking pace, is 41.2 degrees (the real car's 5.4 m turning radius turns the
			// wheels 29 and 39). This one has 39: with 41.2, braking into a turn at full lock
			// ends in a turn so tight that it reads 25 to 26 degrees of sideslip from the
			// geometry alone, over the 25 the forgiving levels are held to (the game's car shows
			// 23 in its circle at 21 km/h). With 13 m/s the lock left at speed is the game's to
			// within 2.5 degrees from 45 km/h up (18.7 for 17 at 44 km/h, 15.2 for 15 at 53, 10.7
			// for 9.6 at 72, 9.5 for 9.2 at 82, 6.8 for 8.5 at 101). From 10 to 30 km/h the game
			// still has all of it and this car has 37 to 31: the game limits its steering by the
			// front tires' slip, not by the speed.
			maxAngle: 39,
			speedReference: 13,
			steerSpeed: 4,
			returnSpeed: 6,
			counterSteerLock: 0.5,
		},
		// A road car: its spoilers are not modelled
		downforce: 0,
		// Sized to the game's pull in fourth and fifth gear at full throttle: 1.29, 1.28 and
		// 1.14 m/s2 at 6000 to 9000 rpm in fourth (the game 1.32, 1.19 and 1.00) and 0.43 at 6000
		// to 7000 rpm in fifth (0.48), and 100 to 160 km/h in 9.4 s (9.47). The game's car was
		// still gaining speed at 210 km/h, so its top speed is not known; this one's is 242 km/h.
		// Handa quotes 225 km/h, which 0.323 gave.
		drag: 0.26,
		// Driven as the game's was: no traction control, and no launch control either, so flat
		// out from rest the front wheels spin for 2.8 s (the game's 2.7). ABS stays.
		tractionControl: false,
		launchControl: false,
		abs: true,
		absBrakeBias: 0.2,
		// A helical limited slip differential at the front: torque sensing, no preload, so the
		// clutch type limited slip with an acceleration lock alone, as on the GT-86R's rear axle
		drive: {
			frontLsd: 1.0,
			rearLsd: 1.0,
			centerLsd: 1.3,
			awdFront: 0.6,
			awdRearGrip: 0.985,
			frontLock: { preload: 0, acceleration: 0.1, deceleration: 0 },
			rearLock: { preload: 0, acceleration: 0.1, deceleration: 0 },
		},
	},
	// The Subaro Imprezza WRS STi of 2004 (GDB, six speed manual, the 2.5 litre turbocharged flat
	// four), set to telemetry recorded from a stock 2004 STi in a driving simulator, as the GT-86R's
	// and the Civik's were. The body is from Subaro's catalog: 1480 kg, 2525 mm wheelbase and
	// 1495 mm tracks on a 4465 mm body, 225/45R17 tires, the gear ratios and the 3.9 final drive
	// (the telemetry's engine and wheel speeds give the same overall ratios to the third digit),
	// and the driver controlled centre differential at its 41:59 split, with a helical limited
	// slip at the front and a Torsen at the rear. The engine, the shifts, the braking, the
	// cornering, the steering and the suspension's travel were read from two drives on a gamepad
	// with ABS on, traction and stability control off and the automatic gearbox: a test card
	// (standing starts, full stops from 190 km/h, circles at full steering at 11 to 50 km/h, roads
	// to 227 km/h) and a rougher drive with slides and spins. What neither gives (the height of the
	// center of mass) is taken from the GT-86R and the Civik, with 59% of the weight on the front
	// axle.
	imprezza: {
		title: 'Imprezza WRS STi',
		// As Subaro builds it
		drives: ['awd'],
		blurb: 'Subaro Imprezza WRS STi (2004): 1480 kg, 280 PS turbo flat four, 225/45R17 tires, six speed manual.',
		color: 0x1f3d8c,
		// 4465 mm long, 1740 mm wide. The box is narrower than the body so the tires stand
		// outside it, as on the other cars.
		halfExtents: [0.67, 0.3, 2.23],
		mass: 1480,
		// What the levels below 100% do differently on this car. From 25% down the cornering forces
		// act higher up than the levels have them (their rollInfluence is 0.2 and 0.25): with the levels' own the 25% car rolled 1.2
		// degrees in the step steer and the arcade car 0.8, at their limits. And the arcade level
		// gives the rear 1.03 of its side grip, not the level's 0.975: with that, braking hard mid
		// corner slid the arcade car to 30 degrees on slicks.
		levels: {
			25: { rollInfluence: 0.3 },
			0: { rollInfluence: 0.35 },
		},
		rearGrip: { 0: 1.03 },
		// 0.39 m above the road, between the GT-86R's 0.40 and the Civik's 0.38. At 0.41 the arcade
		// car on slicks slid to 30 degrees braking mid corner.
		comHeight: 0.07,
		comDropLimit: 0.17,
		// 59% of the weight on the front axle: the flat four sits ahead of it
		comForward: 0.167,
		// A 2525 mm wheelbase and 1495 mm tracks. The overhangs are 1030 mm at the front and
		// 910 mm at the rear, from the car's side view.
		layout: [0.7475, -0.02, 1.2025, -1.3225],
		// 225/45R17 is 0.32 m to the tread unloaded; it rolls at 0.317 m in the telemetry
		wheelRadius: 0.317,
		wheelInertia: 0.9,
		// Softer springs than the GT-86R's and the Civik's: the recorded car travels 20 mm a g at
		// the front and 21 at the rear under braking and acceleration, and its left wheels' travel
		// less its right ones' is 33 mm a g in corners, 1.27 degrees of roll a g. This one rolls
		// 1.21 a g in its circles.
		front: { width: 0.225, brake: 5000, frequency: 1.75 },
		// The rear tires peak a little sooner and grip a little harder to the side, and keep
		// more of it sliding: with the fronts' tire the rear stepped out braking into a turn at
		// the arcade level
		rear: {
			width: 0.225,
			brake: 1000,
			frequency: 1.85,
			tire: { latPeakAngle: 7, latPeak: 1.6, latSlide: 1.53 },
		},
		handbrake: 1900,
		suspension: {
			minLength: 0.15,
			maxLength: 0.38,
			compressionDamping: 0.75,
			reboundDamping: 0.75,
			bumpStopRestitution: 0.4,
		},
		// The recorded tire grips harder the faster the car goes, between the Civik's and the
		// GT-86R's (`speedGrip` -0.25): under the full pedal with ABS the recorded car slows at
		// 1.25 g at 40 km/h, 1.39 at 60 to 80, 1.42 at 100 to 120 and 1.51 at 140 to 160, and this
		// one at 1.26, 1.34 to 1.40, 1.44 to 1.47 and 1.50 to 1.53. To the side, at full steering
		// with the front tires past their peak, the recorded car holds 1.19 g round a 10.6 m circle
		// at 40 km/h and 1.20 to 1.23 g round 16.0 to 16.2 m at 49 to 50 km/h, and this one 1.20 g
		// round 10.4 m and 1.23 g round 15.4 m.
		tire: {
			peakSlip: 0.12,
			longPeak: 1.52,
			slideSlip: 0.4,
			longSlide: 1.39,
			latPeakAngle: 8,
			latPeak: 1.55,
			latSlideAngle: 25,
			latSlide: 1.38,
			rolling: 0.013,
			rounding: 1,
			speedGrip: -0.25,
			speedGripReference: 15,
		},
		// The recorded engine at full throttle and full boost: 392 N·m at 4500 rpm, 348 at 5500, 319
		// at 6000, 274 at 7000, 226 at 8000 and 201 at 8500, with 206 kW from 5500 to 6000 rpm.
		// Below 4500 rpm the turbo is still building boost: 250 N·m at 3000 rpm, 181 at 2000. The
		// figures are what reaches the flywheel, and the engine's own friction (angularDamping,
		// 0.08) comes off the curve below, so it rises in a straight line from 65 N·m at idle to
		// 430 at 4500 rpm and falls in a straight line to 271 at 8500, the recorded curve to within
		// 5 N·m from 4500 to 8500 rpm. The boost is in the curve, not in a turbo layer.
		engine: {
			maxTorque: 430,
			peakTorqueRpm: 4500,
			idleRpm: 800,
			maxRpm: 8500,
			inertia: 0.14,
			idleTorqueScale: 0.15,
			maxRpmTorqueScale: 0.63,
		},
		gears: [3.636, 2.375, 1.761, 1.346, 1.062, 0.842],
		reverseRatio: 3.545,
		finalDrive: 3.9,
		// The recorded gearbox shifts up at 7700 to 7800 rpm in every gear (65, 100, 136 and
		// 178 km/h), and this one at 7720 to 7740 with the setting 230 rpm under it. Going down it
		// leaves third at 4500 to 4900 rpm.
		shiftUpRpm: 7500,
		shiftDownRpm: 4500,
		shiftTime: 0.27,
		clutchReleaseTime: 0.18,
		revMatch: true,
		antiRoll: [40000, 34500],
		steering: {
			// The recorded car turns its front wheels 36.6 degrees at walking pace (39.4 at the rear
			// axle's radius, 3.4 m at 11 km/h). This one has 39: it turns round 3.9 m at 13 km/h, as
			// the speed takes some of it away. More lock read 24 degrees of sideslip braking into
			// a turn at the forgiving levels, under their 25.
			maxAngle: 39,
			speedReference: 13,
			steerSpeed: 4,
			returnSpeed: 6,
			counterSteerLock: 0.5,
		},
		// A road car: its wing is not modelled
		downforce: 0,
		// Sized to the recorded car's pull: 100 to 160 km/h in 6.8 to 7.2 s (this one 6.9) and 160
		// to 200 km/h in 9.6 to 10.6 s (9.2). It was still gaining at 227 km/h; this one tops out
		// at 243.
		drag: 0.46,
		// Driven as the recorded car was: no traction control and no launch control, so all four
		// wheels spin off the line. Timed from the throttle going down it reaches 100 km/h in
		// 5.13 s, the recorded car in 5.09 and 5.16 s. ABS stays.
		tractionControl: false,
		launchControl: false,
		abs: true,
		absBrakeBias: 0.2,
		// A helical limited slip at the front, a Torsen at the rear (more lock under power than
		// off it), and the centre differential at its 41:59 split
		drive: {
			frontLsd: 1.0,
			rearLsd: 1.0,
			centerLsd: 1.3,
			awdFront: 0.41,
			awdRearGrip: 0.985,
			frontLock: { preload: 0, acceleration: 0.1, deceleration: 0 },
			rearLock: { preload: 0, acceleration: 0.3, deceleration: 0.1 },
		},
	},
	// A go kart with its driver: 165 kg, a 125 cc two stroke with about 30 PS, one gear on a
	// chain, slicks and no suspension (the size and power of the single speed racing classes,
	// Rotax Max or IAME X30). A real one brakes its rear axle only; this one has brakes on all
	// four wheels, or it would take 60 m to stop from 100 km/h and spin when braked in a turn.
	// A kart has no bodywork to speak of, so the box is its frame, pods and seat. It comes as RWD
	// only.
	kart: {
		title: 'Kart',
		blurb: 'Go kart: 165 kg with its driver, 30 PS two stroke, one gear, slicks, no suspension.',
		color: 0xe2382e,
		drives: ['rwd'],
		// 1.8 m long and 1.4 m wide over the rear tires. The box is the frame and its pods,
		// narrower than the tires, as on the other cars.
		halfExtents: [0.42, 0.1, 0.9],
		// The driver: a narrow hull as tall as a seated torso and helmet, set back over the seat
		cabin: { length: 0.45, width: 0.38, height: 7, center: -0.25 },
		mass: 165,
		// The driver sits on the floor: the center of mass is 0.225 m above the road, half a
		// car's, so the levels lower it by 40% of what they lower a car's (10 cm at arcade)
		comHeight: 0.09,
		comDropScale: 0.4,
		// Its own settings at the levels that help a car stay on its wheels. On its roof a kart
		// lies on its driver and one rear wheel, wide and low: the 50% level's self righting (6)
		// left it there. And a bump throws a 165 kg kart on 4 cm of travel into the air turning:
		// with the levels' own air damping and tilt limits 6 of 75 runs on rough ground (mass
		// and grip varied) tipped past 60 degrees, with these 1.
		levels: {
			50: { selfRighting: 8, airAngularDamping: 5, maxTiltAngle: 60 },
			25: { airAngularDamping: 5, maxTiltAngle: 55 },
			0: { airAngularDamping: 5, maxTiltAngle: 45 },
		},
		// 42% of the weight on the front axle
		comForward: -0.08,
		// A 1040 mm wheelbase. One half track for both axles: the mean of the front (0.50 m)
		// and the rear (0.62 m).
		layout: [0.56, 0, 0.52, -0.52],
		// 10x4.50-5 front and 11x7.10-5 rear tires are 254 and 280 mm across: one radius for both
		wheelRadius: 0.135,
		wheelInertia: 0.03,
		// A wheel's spin friction is a torque for its speed, and a kart's small wheels turn 2.3
		// times as fast as a car's: the default 0.2 held a 44 PS kart to 89 km/h. 0.04 is the
		// same drag at the road as 0.2 on a 0.31 m wheel, and still took as much of this
		// engine's power at 123 km/h as the wind did; 0.02 is a kart's light hubs.
		wheelDamping: 0.02,
		// Sized as the other cars' brakes are: the fronts for the arcade level's grip, the rears
		// for what the weight leaves them. The center of mass is 0.216 wheelbases high, so braking
		// at 1.5 g puts three quarters of the weight on the front axle: 40 N·m at the rear spun
		// the arcade kart braking into a turn.
		front: { width: 0.13, brake: 250, frequency: 4 },
		// The rear slicks peak sooner than the fronts and grip 10% harder fully sliding, so the
		// tail comes back, as on the other cars
		rear: {
			width: 0.21,
			brake: 30,
			frequency: 4.5,
			tire: { latPeakAngle: 4.5, latSlide: 2.747 },
		},
		handbrake: 110,
		// No suspension: 4 cm of travel on stiff springs stands for the frame's flex and the
		// tires' own give
		suspension: {
			minLength: 0.045,
			maxLength: 0.085,
			compressionDamping: 0.5,
			reboundDamping: 0.6,
		},
		// Kart slicks: 2.0 to the side reads 1.81 g in the lateral test, reached at a small slip
		// angle (with 8 degrees the cornering drag was more than the engine could pull against at
		// the arcade levels' grip). Less forward than to the side: with 1.8 the arcade kart stood
		// on its nose under braking.
		tire: {
			peakSlip: 0.1,
			longPeak: 1.909,
			slideSlip: 0.35,
			longSlide: 1.756,
			latPeakAngle: 5.5,
			latPeak: 2.497,
			latSlideAngle: 14,
			latSlide: 2.497,
			// Grip that rises with the car's speed, as Forza Horizon 6's cars have it (see the GT-86R):
			// the friction values are what the tire has at high speed. They were raised with it so
			// that this car brakes and corners at 100% as it did, 1.273 times forward and 1.249 sideways (its lateral g is measured at 60 km/h).
			speedGrip: -0.45,
			speedGripReference: 15,
			rolling: 0.02,
			rounding: 1,
		},
		// 25 N·m at 9500 rpm on the curve, less the engine's own friction (angularDamping, 0.003:
		// 3.6 N·m at 11500 rpm; the cars' 0.08 would take 96 N·m there, four times what this
		// engine makes), leaves about 19 N·m and 22.8 kW (31 PS) at 11500 rpm. It revs to
		// 15500, as these engines do, and the curve is fat low down: with one gear the clutch
		// takes up at 7000 rpm and the engine has to pull from there (with 35% of its torque
		// at idle it took 9.7 s to 100 km/h, with 75% it takes 5.9 s).
		engine: {
			maxTorque: 25,
			peakTorqueRpm: 9500,
			idleRpm: 2500,
			maxRpm: 15500,
			inertia: 0.004,
			idleTorqueScale: 0.75,
			maxRpmTorqueScale: 0.7,
			angularDamping: 0.003,
		},
		// One gear: a chain and two sprockets, 131 km/h at the limiter. The shift settings
		// below have nothing to do.
		gears: [1.0],
		reverseRatio: 2.5,
		finalDrive: 6.0,
		shiftUpRpm: 12500,
		shiftDownRpm: 9000,
		shiftTime: 0.05,
		clutchReleaseTime: 0.05,
		revMatch: false,
		// 20% stiffer than they were since the side grip went up with the grip that rises with
		// speed: with 8000 the arcade kart rolled 0.6 degrees, its limit
		antiRoll: [9600, 9600],
		steering: {
			maxAngle: 24,
			speedReference: 18,
			steerSpeed: 6,
			returnSpeed: 8,
			counterSteerLock: 0.5,
		},
		downforce: 0,
		// A driver sitting in the wind, tucked in: 131 km/h, where the engine is on its limiter
		drag: 0.26,
		tractionControl: false,
		abs: false,
		absBrakeBias: 0.2,
		// A kart's rear axle is solid. Here a locked axle does not let the kart turn at all: the
		// tires hold the road without slip until they reach their grip, and a real kart gets
		// round by lifting its inside rear wheel (full lock at 120 km/h read 0.08 g locked, 0.56 g
		// with this lock and 0.92 g open). So a clutch type lock, strong for a car's.
		drive: {
			frontLsd: 1.0,
			rearLsd: 1.0,
			centerLsd: 1.3,
			awdFront: 0.4,
			frontLock: { preload: 0, acceleration: 0.1, deceleration: 0 },
			rearLock: { preload: 8, acceleration: 0.35, deceleration: 0.15 },
		},
	},
};

/**
 * Drivetrain layers. Each picks the driven wheels and differentials from the car's `drive`
 * numbers and rebalances the anti-roll bars for the layout.
 */
// Rear tire side grip × `scale` (the car's `drive.awdRearGrip`): driving the front axle spends some
// of its grip, so an AWD car needs a little less rear side grip than the RWD car for the same
// balance. Called before the realism row multiplies the grip.
function scaleRearGrip(def, scale = 1) {
	if (scale === 1) return;
	for (let i = 0; i < def.wheelCount; i++) {
		const wheel = def.wheels[i];
		if (wheel.steerFactor !== 0) continue;
		wheel.tire.lateralPeakFriction *= scale;
		wheel.tire.lateralSlideFriction *= scale;
	}
}

export const drivetrainLayers = {
	fwd: {
		title: 'FWD',
		apply(def, car) {
			setDifferentials(def, [axle(0, 1, 1, car.drive.frontLsd, car.drive.frontLock)]);
			// A transverse engine sits over the front axle, which also puts weight on the driven wheels
			const [x, y, z] = def.chassis.centerOfMassOffset;
			def.chassis.centerOfMassOffset = [x, y, z + 0.15];
			// A stiffer rear bar lets the rear rotate, which offsets the front drive understeer
			setAntiRoll(def, car.antiRoll[0] * 0.8, car.antiRoll[1] * 1.6);
		},
	},
	rwd: {
		title: 'RWD',
		apply(def, car) {
			setDifferentials(def, [axle(2, 3, 1, car.drive.rearLsd, car.drive.rearLock)]);
		},
	},
	awd: {
		title: 'AWD',
		apply(def, car) {
			const front = car.drive.awdFront;
			setDifferentials(def, [
				axle(0, 1, front, car.drive.frontLsd, car.drive.frontLock),
				axle(2, 3, 1 - front, car.drive.rearLsd, car.drive.rearLock),
			]);
			def.drivetrain.centerLimitedSlipRatio = car.drive.centerLsd;
			setAntiRoll(def, car.antiRoll[0] * 0.9, car.antiRoll[1] * 1.1);
			scaleRearGrip(def, car.drive.awdRearGrip);
		},
	},
};

/**
 * Realism levels, from a car as it would really drive (100) to a full arcade car (0).
 * `tireGrip` and `downforceScale` multiply the car's values; `comDrop` lowers the center of
 * mass below the car's own (m). `tractionControl` and `abs` of null keep the car's own setting.
 * No level forces traction control: the cars are driven without it, and a level that turned it
 * on would overrule that. ABS is on from 50% down.
 * `brakeSteerGrip` is extra grip on all four tires while braking with the front wheels cornering:
 * a little help braking into a corner that is too fast, for every level below 100%. It fades in
 * and out over 0.2 s, and braking in a straight line or cornering off the brake gets none.
 * The rear brakes scale with `tireGrip` too, so the brake balance stays the same share of the
 * grip at every level.
 * `tireTemperature` multiplies the grip a car's tires lose away from their best temperature
 * (the tire's `temperatureGrip`): all of it at 100%, none at the arcade level, where a cold or
 * an overheated tire grips as a warm one. Only a car whose tire sets `temperatureGrip` has any.
 *
 * The less realistic levels are forgiving for a keyboard player, who only ever uses full lock,
 * full brake and full throttle. Every level below 100% has more grip on all four tires, which keeps
 * the car's balance (and its handbrake drifts). `rearGrip` multiplies the rear tires' side grip
 * on top: just under 1 from 25% down, so a corner taken too fast slides the rear instead of
 * running wide, as an arcade car should. `counterSteer` stays low: it acts in every corner,
 * not only in slides, so a high value takes lock away and the car turns less.
 * `rollInfluence` stays low too: lifting the cornering forces toward the center of mass takes load
 * off the outside rear wheel, which then locks under braking in a turn and spins the car.
 * `differentialLock` multiplies the clutch type limited slip of every differential (`frontLock`
 * and `rearLock` on the car's `drive`). The more grip the tires have, the less locking torque it
 * takes to push the outside rear tire over its limit at full lock and full throttle: the 25%
 * level gets half, and the arcade level, whose rear is loose by design, none.
 * `yawDamping` is the vehicle's steering aid of that name: it resists sudden changes of the yaw
 * rate and leaves a steady turn alone, so the car swings less when the steering is thrown from
 * lock to lock. It is on at every level, 100% included, because it stands for the driver, like
 * the steering smoother and limiter: racing games layer the same under a pad and call the
 * setting without it simulation steering. Set `assists.yawDamping` to 0 for that. Its memory is
 * short (`yawDampingTime` 0.05 s, the engine's default 0.3): it takes the jolt out of a key or a
 * flicked stick and lets a rotation that lasts carry on, so a pendulum turn keeps its momentum.
 *
 * `yawAccelerationLimit` caps how fast the yaw rate may change (rad/s², full above
 * `yawAccelerationLimitSpeed`): 2.42 above 15.3 m/s is what Forza Horizon 6's telemetry shows
 * under its Normal steering, measured on its GT-86R. A cap, not a damper: a rotation that has
 * started is kept. It is on at every level, as the damping is.
 */
export const realismLevels = {
	100: {
		title: '100% realistic',
		tireGrip: 1.0,
		tireTemperature: 1,
		rollInfluence: 0,
		counterSteer: 0,
		rearGrip: 1,
		driftGripScale: 1,
		downforceScale: 1,
		comDrop: 0,
		selfRighting: 0,
		airControl: 0,
		airAngularDamping: 0,
		maxTiltAngle: 0,
		tractionControl: null,
		abs: null,
		brakeSteerGrip: 0,
		differentialLock: 1,
		yawDamping: 1.5,
		yawDampingTime: 0.05,
		yawAccelerationLimit: 2.42,
		yawAccelerationLimitSpeed: 15.3,
	},
	75: {
		title: '75% realistic',
		tireGrip: 1.15,
		tireTemperature: 0.75,
		rollInfluence: 0.1,
		counterSteer: 0.15,
		rearGrip: 1,
		driftGripScale: 0.85,
		downforceScale: 1.5,
		comDrop: 0.05,
		selfRighting: 1,
		airControl: 0.5,
		airAngularDamping: 0.5,
		maxTiltAngle: 0,
		tractionControl: null,
		abs: null,
		brakeSteerGrip: 0.05,
		differentialLock: 1,
		yawDamping: 1.5,
		yawDampingTime: 0.05,
		yawAccelerationLimit: 2.42,
		yawAccelerationLimitSpeed: 15.3,
	},
	50: {
		title: '50% realistic',
		tireGrip: 1.3,
		tireTemperature: 0.5,
		rollInfluence: 0.15,
		counterSteer: 0.2,
		rearGrip: 1,
		driftGripScale: 0.7,
		downforceScale: 2.5,
		comDrop: 0.1,
		selfRighting: 6,
		airControl: 1.5,
		airAngularDamping: 2.5,
		maxTiltAngle: 0,
		tractionControl: null,
		abs: true,
		brakeSteerGrip: 0.1,
		differentialLock: 1,
		yawDamping: 1.5,
		yawDampingTime: 0.05,
		yawAccelerationLimit: 2.42,
		yawAccelerationLimitSpeed: 15.3,
	},
	25: {
		title: '25% realistic',
		tireGrip: 1.45,
		tireTemperature: 0.25,
		rollInfluence: 0.2,
		counterSteer: 0.2,
		rearGrip: 0.985,
		driftGripScale: 0.55,
		downforceScale: 4,
		comDrop: 0.17,
		selfRighting: 8,
		airControl: 2.5,
		airAngularDamping: 3,
		maxTiltAngle: 70,
		tractionControl: null,
		abs: true,
		brakeSteerGrip: 0.1,
		differentialLock: 0.5,
		yawDamping: 1.5,
		yawDampingTime: 0.05,
		yawAccelerationLimit: 2.42,
		yawAccelerationLimitSpeed: 15.3,
	},
	0: {
		title: 'Arcade',
		tireGrip: 1.6,
		tireTemperature: 0,
		rollInfluence: 0.25,
		counterSteer: 0.2,
		rearGrip: 0.975,
		driftGripScale: 0.4,
		downforceScale: 6,
		comDrop: 0.25,
		selfRighting: 10,
		airControl: 3.5,
		airAngularDamping: 3.5,
		maxTiltAngle: 55,
		tractionControl: null,
		abs: true,
		brakeSteerGrip: 0.1,
		differentialLock: 0,
		yawDamping: 1.5,
		yawDampingTime: 0.05,
		yawAccelerationLimit: 2.42,
		yawAccelerationLimitSpeed: 15.3,
	},
};

const tireFrictionKeys = [
	'longitudinalPeakFriction',
	'longitudinalSlideFriction',
	'lateralPeakFriction',
	'lateralSlideFriction',
];

function applyRealism(def, level) {
	for (let i = 0; i < def.wheelCount; i++) {
		const wheel = def.wheels[i];
		for (const key of tireFrictionKeys) wheel.tire[key] *= level.tireGrip;
		wheel.tire.temperatureGrip *= level.tireTemperature;
		// Front brakes are capped by ABS at the tires' peak anyway; the rears set the balance
		if (wheel.steerFactor === 0) {
			wheel.maxBrakeTorque *= level.tireGrip;
			wheel.tire.lateralPeakFriction *= level.rearGrip;
			wheel.tire.lateralSlideFriction *= level.rearGrip;
		}
	}
	const [x, y, z] = def.chassis.centerOfMassOffset;
	def.chassis.centerOfMassOffset = [x, y - level.comDrop, z];
	const a = def.assists;
	a.rollInfluence = level.rollInfluence;
	a.counterSteer = level.counterSteer;
	a.driftGripScale = level.driftGripScale;
	a.downforce *= level.downforceScale;
	a.selfRighting = level.selfRighting;
	a.airControl = level.airControl;
	a.airAngularDamping = level.airAngularDamping;
	a.maxTiltAngle = deg(level.maxTiltAngle);
	if (level.tractionControl !== null) a.tractionControl = level.tractionControl;
	if (level.abs !== null) a.abs = level.abs;
	a.brakeSteerGrip = level.brakeSteerGrip;
	a.yawDamping = level.yawDamping ?? 0;
	if (level.yawDampingTime !== undefined) a.yawDampingTime = level.yawDampingTime;
	if (level.yawAccelerationLimit !== undefined) a.yawAccelerationLimit = level.yawAccelerationLimit;
	if (level.yawAccelerationLimitSpeed !== undefined) a.yawAccelerationLimitSpeed = level.yawAccelerationLimitSpeed;
	const lock = level.differentialLock ?? 1;
	for (const diff of def.drivetrain.differentials) {
		diff.preloadTorque *= lock;
		diff.accelerationLock *= lock;
		diff.decelerationLock *= lock;
	}
}

/**
 * Tire compounds, an optional fifth layer: the same car on stickier tires. A compound is written
 * as changes to the car's own tire, not as a tire of its own, so it fits any car: a whole tire
 * taken from one car put another out of its class, and left its brakes and its steering sized
 * for a grip it no longer had.
 *
 * `grip` multiplies the four friction values. Where the grip peaks does not move: a smaller
 * peak angle read 22% more in the lateral test on top of the grip (the test only counts a car
 * under 12 degrees of sideslip, and the car's own tire peaks at 12).
 *
 * The temperature fields only matter to a car whose tire has `temperatureGrip` (see the GT-86R):
 * `optimalTemperature` is added to the car's own (degrees), `temperatureRange` and
 * `temperatureGrip` multiply it, so a stickier compound wants more heat, works in a narrower
 * window and loses more outside it. A stickier tire also runs hotter by itself, as it takes
 * more force: on the mountain pass the 100% GT-86R's tires sit at about 85 degrees on sport
 * tires, 90 on semi slicks and 97 on slicks, which is where each compound's best temperature is.
 *
 * With the grip go the things that are sized to it:
 *   - every brake and the handbrake, so the brakes can use the grip, the balance stays the same
 *     share of it and the handbrake still locks the rear wheels;
 *   - the lock the steering leaves at speed (`speedReference`, by the square root of the grip),
 *     so full lock at speed still asks for the same share of the grip;
 *   - the height the cornering forces roll the car from (`rollInfluence`), which shortens as the
 *     grip rises, as it does for a car lowered onto its track tires: with the grip alone, 15%
 *     more put the 100% Civik on its roof in the step steer. Shortening it further (by the
 *     grip to the power 1.5) spun the rally car braking into a turn on slicks;
 *   - the anti-roll bars, for the roll the extra lock at speed adds: without them the arcade
 *     GT-86R on slicks rolled 1.3 degrees in the step steer where its level allows 1.2.
 * Lowering the center of mass itself was tried and measured nothing on rough ground.
 */
export const tireCompounds = {
	stock: {
		title: "The car's own tires",
		blurb: 'As the car comes.',
		grip: 1,
		optimalTemperature: 0,
		temperatureRange: 1,
		temperatureGrip: 1,
	},
	sport: {
		title: 'Sport',
		blurb: 'A little more grip, a little more heat to find it.',
		grip: 1.07,
		optimalTemperature: 10,
		temperatureRange: 0.9,
		temperatureGrip: 1.25,
	},
	semiSlick: {
		title: 'Semi slick',
		blurb: 'Track day tires: clearly more grip once warm, clearly less when cold.',
		grip: 1.15,
		optimalTemperature: 15,
		temperatureRange: 0.8,
		temperatureGrip: 1.5,
	},
	slick: {
		title: 'Slick',
		blurb: 'Racing tires: the most grip, in a narrow window, and little of it cold.',
		grip: 1.3,
		optimalTemperature: 25,
		temperatureRange: 0.7,
		temperatureGrip: 2,
	},
};

/**
 * Fits a compound from tireCompounds to a def that has its car, drivetrain and realism layers:
 * the tires, and the brakes, steering, roll lever and anti-roll bars that are sized to their grip.
 */
export function applyTireCompound(def, name) {
	// Own names only: `toString` is on every object
	const compound = Object.hasOwn(tireCompounds, name) ? tireCompounds[name] : undefined;
	if (!compound) throw new Error(`no tire compound ${name}, pick one of ${Object.keys(tireCompounds).join(', ')}`);
	const wheels = def.wheels;
	for (let i = 0; i < def.wheelCount; i++) {
		const wheel = wheels[i];
		const tire = wheel.tire;
		for (const key of tireFrictionKeys) tire[key] *= compound.grip;
		tire.optimalTemperature += compound.optimalTemperature;
		tire.temperatureRange *= compound.temperatureRange;
		// The engine caps it at 0.95
		tire.temperatureGrip = Math.min(tire.temperatureGrip * compound.temperatureGrip, 0.95);
		wheel.maxBrakeTorque *= compound.grip;
		wheel.maxHandBrakeTorque *= compound.grip;
	}
	def.wheels = wheels;
	def.steering.speedReference *= Math.sqrt(compound.grip);
	def.assists.rollInfluence = 1 - (1 - def.assists.rollInfluence) / compound.grip;
	const antiRoll = def.antiRoll;
	for (let b = 0; b < antiRoll.barCount; b++) antiRoll.bars[b].stiffness *= compound.grip;
	def.antiRoll = antiRoll;
	return def;
}

/**
 * Forced induction, an optional fourth layer. Rpm points are fractions of the engine's max rpm,
 * so a type fits any car. applyTurbo lowers the engine torque so the fully boosted peak matches
 * the car's rated torque: a turbo changes how the torque arrives, not how much there is.
 * `parasitic` is a fraction of the rated torque. `spoolTime` is the lag at full load and the full
 * boost rpm; `bleedTime` is how long the shaft takes to spin down, so a longer one keeps more
 * boost through shifts and short lifts (bigger, heavier turbos keep spinning longer).
 */
export const turboTypes = {
	none: {
		title: 'Naturally aspirated',
		blurb: 'No boost: the torque curve as it is.',
		stages: [],
	},
	small: {
		title: 'Small single turbo',
		blurb: 'Spools early with little lag, but adds the least torque.',
		stages: [
			{ gain: 0.35, spool: 0.25, full: 0.42, spoolTime: 0.35, bleedTime: 0.8 },
		],
	},
	big: {
		title: 'Big single turbo',
		blurb: 'Weak low down, a long lag, then a hard surge in the top half.',
		stages: [
			{ gain: 0.8, spool: 0.45, full: 0.68, spoolTime: 1.2, bleedTime: 1.8 },
		],
	},
	twinScroll: {
		title: 'Twin-scroll turbo',
		blurb:
			'Split exhaust pulses spool it sooner than a single turbo of the same size.',
		stages: [
			{ gain: 0.5, spool: 0.22, full: 0.4, spoolTime: 0.45, bleedTime: 1.0 },
		],
	},
	parallel: {
		title: 'Parallel twin turbo',
		blurb:
			'Two small turbos, one per bank: quick response and a strong top end.',
		stages: [
			{ gain: 0.55, spool: 0.28, full: 0.45, spoolTime: 0.4, bleedTime: 1.0 },
		],
	},
	sequential: {
		title: 'Sequential twin turbo',
		blurb:
			'A small turbo low down, then a big one takes over: two steps of boost.',
		stages: [
			{ gain: 0.3, spool: 0.18, full: 0.32, spoolTime: 0.3, bleedTime: 0.8 },
			{ gain: 0.3, spool: 0.5, full: 0.62, spoolTime: 0.8, bleedTime: 1.5 },
		],
	},
	vgt: {
		title: 'Variable geometry turbo',
		blurb: 'Vanes keep it quick down low and strong up top: one smooth climb.',
		stages: [
			{ gain: 0.3, spool: 0.15, full: 0.3, spoolTime: 0.3, bleedTime: 0.8 },
			{ gain: 0.3, spool: 0.3, full: 0.5, spoolTime: 0.7, bleedTime: 1.0 },
		],
	},
	electric: {
		title: 'Electric-assisted turbo',
		blurb: 'A big turbo with a motor that fills most of the lag.',
		stages: [
			{ gain: 0.6, spool: 0.3, full: 0.5, spoolTime: 1.0, bleedTime: 1.5 },
		],
		instantFraction: 0.6,
	},
	supercharger: {
		title: 'Supercharger',
		blurb:
			'Belt driven: no lag, boost rises with the rpm, and it costs a little torque to drive.',
		stages: [{ gain: 0.4, spool: 0.1, full: 0.6, spoolTime: 0, bleedTime: 0 }],
		instantFraction: 1,
		parasitic: 0.05,
	},
	antiLag: {
		title: 'Rally turbo with anti-lag',
		blurb: 'Keeps the boost up off throttle and through shifts.',
		stages: [
			{ gain: 0.6, spool: 0.35, full: 0.55, spoolTime: 0.8, bleedTime: 1.5 },
		],
		antiLag: true,
	},
};

const turboStage = (stage, maxRpm) =>
	stage
		? {
				gain: stage.gain,
				spoolRpm: stage.spool * maxRpm,
				fullBoostRpm: stage.full * maxRpm,
				spoolTime: stage.spoolTime,
				bleedTime: stage.bleedTime,
			}
		: { gain: 0, spoolRpm: 0, fullBoostRpm: 0, spoolTime: 0, bleedTime: 0 };

/** Summed stage gain: the engine makes 1 + this times its torque curve at full boost */
export const turboGain = (turbo) =>
	turbo.stages.reduce((sum, stage) => sum + stage.gain, 0);

/** A b3WheeledVehicleTurbo for an engine with this max rpm and rated (fully boosted) peak torque */
export function makeWheeledVehicleTurbo(type, maxRpm, ratedTorque) {
	const t = turboTypes[type];
	return {
		stages: [turboStage(t.stages[0], maxRpm), turboStage(t.stages[1], maxRpm)],
		instantFraction: t.instantFraction ?? 0,
		parasiticTorque: (t.parasitic ?? 0) * ratedTorque,
		antiLag: t.antiLag ?? false,
	};
}

const close = (a, b) => Math.abs(a - b) <= 1e-3 * Math.max(1, Math.abs(b));

/**
 * The type in turboTypes this turbo was fitted from, for an engine with this max rpm and base
 * peak torque, or null for a custom turbo
 */
export function findTurboType(turbo, maxRpm, maxTorque) {
	const rated = maxTorque * (1 + turboGain(turbo));
	for (const type of Object.keys(turboTypes)) {
		const t = makeWheeledVehicleTurbo(type, maxRpm, rated);
		const same =
			turbo.stages.every((stage, i) =>
				Object.keys(stage).every((key) => close(stage[key], t.stages[i][key])),
			) &&
			close(turbo.instantFraction, t.instantFraction) &&
			close(turbo.parasiticTorque, t.parasiticTorque) &&
			turbo.antiLag === t.antiLag;
		if (same) return type;
	}
	return null;
}

/** Swaps the forced induction, keeping the engine's rated peak torque */
export function applyTurbo(def, type) {
	const rated = def.engine.maxTorque * (1 + turboGain(def.turbo));
	def.turbo = makeWheeledVehicleTurbo(type, def.engine.maxRpm, rated);
	def.engine.maxTorque = rated / (1 + turboGain(def.turbo));
	return def;
}

/**
 * Tunes a b3DefaultWheeledVehicleDef() in place: car, then drivetrain, then realism, then turbo,
 * then tire compound
 */
export function applyWheeledVehiclePreset(def, car, realism, drive, turbo = 'none', compound = 'stock') {
	applyCar(def, wheeledVehicleCars[car]);
	drivetrainLayers[drive].apply(def, wheeledVehicleCars[car]);
	const level = realismLevels[realism];
	const layer = wheeledVehicleCars[car];
	// A car can set its own rear side grip at a level (see the sports car)
	const rearGrip = layer.rearGrip?.[realism] ?? level.rearGrip;
	// And how far a level may lower its center of mass (see the GT-86R). What the level then does
	// not lower, it makes up by raising the point the cornering forces act at, so they roll the
	// car as little as with the whole drop: the center of mass stands on the hubs, a wheel
	// radius above the road
	// The levels' drops are sized for a car, whose center of mass is some 0.45 m off the road.
	// A car that sits far lower takes a share of them (`comDropScale`, see the kart): the
	// arcade level's 0.25 m is more than the whole height of a kart's.
	const levelDrop = level.comDrop * (layer.comDropScale ?? 1);
	const comDrop = Math.min(levelDrop, Math.max(layer.comDropLimit ?? levelDrop, 0));
	const height = layer.wheelRadius + layer.comHeight;
	// The level's roll influence, or the car's own for that level (`levels`, see the GT-86R)
	const levelRoll = layer.levels?.[realism]?.rollInfluence ?? level.rollInfluence;
	// Never less than that, and never past the center of mass, whatever the car's numbers
	const lever = ((1 - levelRoll) * Math.max(height - levelDrop, 0)) / Math.max(height - comDrop, 0.01);
	const rollInfluence = comDrop < levelDrop ? Math.min(Math.max(1 - lever, levelRoll), 1) : levelRoll;
	// And its own values for a level's other settings (`levels`, see the kart)
	applyRealism(def, { ...level, ...layer.levels?.[realism], rearGrip, comDrop, rollInfluence });
	if (turbo !== 'none') applyTurbo(def, turbo);
	if (compound !== 'stock') applyTireCompound(def, compound);
	return def;
}

export function buildWheeledVehiclePreset(b3, car, realism, drive, turbo = 'none', compound = 'stock') {
	return applyWheeledVehiclePreset(
		b3.b3DefaultWheeledVehicleDef(),
		car,
		realism,
		drive,
		turbo,
		compound,
	);
}

export const wheeledVehiclePresetName = (car, realism, drive) =>
	`${car}-${realism}-${drive}`;

const matrixPresets = {};
for (const car of Object.keys(wheeledVehicleCars)) {
	for (const realism of Object.keys(realismLevels)) {
		for (const drive of wheeledVehicleCars[car].drives) {
			matrixPresets[wheeledVehiclePresetName(car, realism, drive)] = {
				title: `${wheeledVehicleCars[car].title}, ${drivetrainLayers[drive].title}, ${realismLevels[realism].title}`,
				halfExtents: wheeledVehicleCars[car].halfExtents,
				...(wheeledVehicleCars[car].cabin ? { cabin: wheeledVehicleCars[car].cabin } : {}),
				matrix: { car, realism: Number(realism), drive },
				apply: (def) => applyWheeledVehiclePreset(def, car, realism, drive),
			};
		}
	}
}

export const wheeledVehiclePresets = {
	fwd: { title: 'FWD hatchback', halfExtents: [0.66, 0.32, 1.95], apply: fwd },
	rwd: { title: 'RWD sports car', halfExtents: [0.7, 0.28, 2.15], apply: rwd },
	awd: { title: 'AWD road car', halfExtents: [0.7, 0.32, 2.15], apply: awd },
	offroad: {
		title: 'AWD off-roader',
		halfExtents: [0.78, 0.45, 2.3],
		// A long, upright cabin set back over the rear axle
		cabin: { length: 1.25, height: 1.5, center: -0.2 },
		apply: offroad,
	},
	...matrixPresets,
};

// Steering limit: a driver aid applied to the input before it reaches the vehicle. A keyboard
// gives only full lock or nothing, and the speed falloff in b3WheeledVehicleSteering is one curve for
// every speed and grip, so full lock at speed would turn the front wheels well past the angle
// where their tires grip best: the fronts plough, the rears follow, and the car slides or spins.
// This caps the steer angle at `peakScale` times the front tires' peak slip angle, measured from
// the direction the front axle travels. It only ever takes steering away, never adds or reverses
// it. The presets are tuned to be driven with it: their speed falloff leaves more lock at speed
// than full lock without it could take. A cap right at the peak (peakScale 1) holds the fronts
// where they grip best but cannot rotate the car, so a corner taken too fast ploughs wide; 1.5
// lets the car turn in harder and slide when overdone. Braking, the cap returns to the peak.
const STEER_LIMIT_MIN_SPEED = 3;

/**
 * Returns limitSteer(chassis, steering, wheels, steer, braking): the steer input (1 full right,
 * -1 full left) with the grip limit applied. `steering` is b3WheeledVehicle_GetSteering(vehicle) and
 * `wheels` the vehicle's wheel defs. While braking (0 to 1) the cap moves to `brakingPeakScale`:
 * under braking the weight is on the front and extra lock past the peak spins the car, while off
 * the brake it helps the car turn in. Cars face +z with +x to their left, as the presets do.
 */
export function createSteeringLimiter(b3, { peakScale = 1.5, brakingPeakScale = 1 } = {}) {
	const center = [0, 0, 0];
	const point = [0, 0, 0];
	const velocity = [0, 0, 0];
	const forward = [0, 0, 0];
	const left = [0, 0, 0];
	const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

	return function limitSteer(chassis, steering, wheels, steer, braking = 0) {
		if (steer === 0) return 0;
		const scale = peakScale + (brakingPeakScale - peakScale) * Math.min(Math.max(braking, 0), 1);

		// The front axle center and the smallest peak slip angle among the steered wheels
		let count = 0;
		let peakAngle = Number.POSITIVE_INFINITY;
		center[0] = center[1] = center[2] = 0;
		for (const wheel of wheels) {
			if (wheel.steerFactor === 0) continue;
			center[0] += wheel.position[0];
			center[1] += wheel.position[1];
			center[2] += wheel.position[2];
			peakAngle = Math.min(peakAngle, wheel.tire.lateralPeakAngle * scale);
			count++;
		}
		if (count === 0) return steer;
		center[0] /= count;
		center[1] /= count;
		center[2] /= count;

		b3.b3Body_GetWorldPoint(point, chassis, center);
		b3.b3Body_GetWorldPointVelocity(velocity, chassis, point);
		b3.b3Body_GetWorldVector(forward, chassis, [0, 0, 1]);
		b3.b3Body_GetWorldVector(left, chassis, [1, 0, 0]);
		const vForward = dot(velocity, forward);
		if (vForward < STEER_LIMIT_MIN_SPEED) return steer;

		// The steer angle the vehicle would aim for (positive is left), with its speed falloff
		const x = steering.speedReference > 0 ? vForward / steering.speedReference : 0;
		const maxAngle = steering.maxAngle / (1 + x * x);
		if (maxAngle <= 0) return steer;
		let angle = -steer * maxAngle;

		// The direction the front axle travels, measured as the vehicle measures slip angle:
		// atan2(lateral, |forward| + 1 m/s). The tire's peak angle is defined on that measure.
		const travel = Math.atan2(dot(velocity, left), vForward + 1);
		if (angle > 0) angle = Math.min(angle, Math.max(travel + peakAngle, 0));
		else angle = Math.max(angle, Math.min(travel - peakAngle, 0));
		return -angle / maxAngle;
	};
}

// Steering smoothing: a second driver aid on the input, before the limiter. A key goes from
// nothing to full lock in one step, and the vehicle's own steer rate (4 rad/s on these cars) puts
// the front wheels at their angle in under a tenth of a second: the car is thrown into the corner.
// Racing games on a pad filter the steer input instead (Forza calls its set of such layers "Normal"
// steering, and turns them off for "Simulation"). This eases the input toward the key: it starts
// gently, with no kink, and arrives without overshoot (a critically damped spring), slower turning
// in than letting go or coming back. It works on the input, so the turn-in takes the same time
// at any speed, whatever lock the speed leaves. The defaults cut the jolt of a key press at
// 100 km/h by two thirds for a tenth of a second more to full cornering; 0.3 s and 0.15 s were
// smoother still and cost the keyboard lap driver two runs of the pass in the supercar.

/**
 * Returns smoothSteer(steer, dt): the steer input eased toward `steer`, within 9% of it after
 * `turnInTime` seconds when turning further in and after `releaseTime` when letting go or
 * steering back. `smoothSteer.reset()` returns it to straight. Pass the result on to
 * createSteeringLimiter's function.
 */
export function createSteeringSmoother({ turnInTime = 0.25, releaseTime = 0.1 } = {}) {
	let value = 0;
	let rate = 0;
	function smoothSteer(steer, dt) {
		const outward = Math.abs(steer) > Math.abs(value) && steer * value >= 0;
		const time = outward ? turnInTime : releaseTime;
		if (!(time > 0) || !(dt > 0)) {
			value = steer;
			rate = 0;
			return value;
		}
		// 1 - (1 + wt) e^-wt reaches 0.91 at wt = 4. Stepped with the new rate, which stays
		// stable while w dt is under 1; a shorter time than 4 dt jumps instead.
		const w = Math.min(4 / time, 1 / dt);
		rate += (w * w * (steer - value) - 2 * w * rate) * dt;
		value = Math.max(-1, Math.min(1, value + rate * dt));
		return value;
	}
	smoothSteer.reset = () => {
		value = 0;
		rate = 0;
	};
	return smoothSteer;
}

export function createPresetWheeledVehicleDef(b3, name) {
	return wheeledVehiclePresets[name].apply(b3.b3DefaultWheeledVehicleDef());
}

// ---------------------------------------------------------------------------
// Collision body. A car is more than a box when it hits something:
//   - The wheels stand outside a box the size of the painted body, so a wall or another car
//     reached into them. A wheel that overlaps something is taken by the engine to be standing
//     on it, so a wall brushed at speed threw that side of the car into the air and rolled it,
//     and a car hit in the rear quarter climbed the car that hit it. The body is as wide as the
//     tires' outer faces.
//   - A box has square corners that dig into a wall. The body's corners are cut at 45 degrees
//     seen from above, and its lower edges are cut back, so a glancing hit turns the car along
//     the wall and a nose down landing slides instead of tripping.
//   - Where the hit lands against the center of mass decides whether the car rolls. The presets
//     keep the center of mass low, under a box that sits at bonnet height, so a push from the
//     side tipped the car. The body's sides reach from just under the center of mass up to the
//     bonnet, as far down as the ground clearance allows, so a wall or another car can stop it
//     without turning it over.
//   - A box has no cabin, so a car on its roof lay flat on its bonnet. The cabin is a hull of
//     its own.
//   - A box stops against a wall within one step. The body's nose and tail, ahead of the front
//     tires and behind the rear ones, are crush zones (b3ShapeCrush): against the world they
//     give way, so the car is slowed over a distance. The middle is rigid, which keeps walls out
//     of the wheels.
//   - Bodywork slides on what it hits (friction 0.15, which makes 0.3 against a default wall and
//     0.15 against another car).
// The mass, the center of mass and the inertia stay those of the preset's box, which the presets
// are tuned with, so the car drives the same.
// ---------------------------------------------------------------------------

const GRAVITY = 9.81;

/** Length of a wheel's suspension standing still (m), as the engine computes it */
function restLength(wheel) {
	const s = wheel.suspension;
	const omega = 2 * Math.PI * s.frequency;
	const compression = omega > 0 ? GRAVITY / (omega * omega) : s.maxLength - s.minLength;
	return Math.min(Math.max(s.maxLength + s.preload - compression, s.minLength), s.maxLength);
}

/**
 * Bodywork against what it hits. Friction: at the default 0.6 a corner that touches a wall holds
 * on to it and the car pivots into the wall (at 60 km/h and 45 degrees it ended facing the wall,
 * stopped); from 0.1 to 0.25 it turns along the wall and slides. Restitution, for what the crush
 * zones do not take (the middle of the body, other cars): with none the car stops dead. At 0.1
 * the floor bouncing off rough ground upset the car more often, and from 0.15 up a hit at 30
 * degrees throws the nose out so hard the car spins.
 *
 * About one car in 200 rolls over in the metrics' rough ground run whatever these are (0 to 3 of
 * 465 perturbed runs for every friction from 0.1 to 0.25 and every crush zone tried): which car
 * it is moves with any change to the body. 0.15 is where none of the checked ones does.
 */
export const wheeledVehicleBodyMaterial = { friction: 0.15, restitution: 0.05 };

/**
 * The crush zone of the body's nose and tail (b3ShapeCrush), with its force as a deceleration of
 * the car in g. The depth is cut to what the car has ahead of its front tires and behind its rear
 * ones, less 8 cm. 27 g takes 0.36 m to stop the car from 50 km/h, which is what a car's front
 * end does; a faster hit uses the whole depth and loses the rest of its speed there. The car
 * comes back at up to 1.2 m/s: 16% of its speed from 15 km/h, 10% from 50 and 4% from 160.
 *
 * Against the world and against other cars: two cars nose to nose at 50 km/h each close at twice
 * the rate, over both noses (the sports car at 63 g at the end, where a rigid hit took 90 g in one
 * step), and a nose into a door slows both cars at 26 g and leaves the one that is hit on its wheels.
 * Only the nose and the tail: a side that gives way lets the wall into the wheels.
 */
export const wheeledVehicleBodyCrush = { g: 27, depth: 0.4, reboundSpeed: 1.2 };

/**
 * The cabin of a car that does not give its own, in units of the body's half extents: as long as
 * half the body and 87.5% as wide, 1.6 half heights tall, its center a little behind the middle.
 */
export const wheeledVehicleCabin = { length: 1, width: 0.875, height: 1.6, center: -0.12 };

/** Convex hull of 2D points (monotone chain), counter clockwise */
function hull2(points) {
	const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const half = (list) => {
		const out = [];
		for (const p of list) {
			while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 1e-12) out.pop();
			out.push(p);
		}
		out.pop();
		return out;
	};
	return [...half(sorted), ...half(sorted.reverse())];
}

/**
 * The part of a convex body (the hull of `points`, x y z back to back) on one side of the plane
 * z = `at`: its points on that side, and where the plane cuts it (the hull, in the plane, of
 * every segment between two points that crosses it).
 */
function cutHull(points, at, front) {
	const kept = [];
	const before = [];
	const after = [];
	for (let i = 0; i < points.length; i += 3) {
		const p = [points[i], points[i + 1], points[i + 2]];
		if (Math.abs(p[2] - at) < 1e-9) kept.push(p[0], p[1], at);
		else if (p[2] > at === front) kept.push(...p);
		(p[2] >= at ? after : before).push(p);
	}
	const section = [];
	for (const a of before) {
		for (const b of after) {
			const t = (at - a[2]) / (b[2] - a[2]);
			section.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
		}
	}
	for (const [x, y] of hull2(section)) kept.push(x, y, at);
	return kept;
}

/**
 * The shape of a car's collision body, from its definition and the half extents of its box
 * (chassis space: +z forward, +y up, +x left). Every height is a y in chassis space.
 *
 * Options: `cabin` places the part above the bonnet line in units of the half extents (its
 * `length` and `width`, its `height` above the box, and how far its `center` sits along z).
 * `breakover` (20 degrees) is the crest the floor clears between the axles: a low floor takes
 * hits from the side better, but under 18 degrees the hatchback sat on the crest of the
 * showcase's 20 degree hill with its front wheels in the air. `approach` (15 degrees) is the
 * least slope the bumpers clear from where the tires stand.
 */
export function wheeledVehicleBodyShape(def, halfExtents, options = {}) {
	const [hx, hy, hz] = halfExtents;
	const cabin = { ...wheeledVehicleCabin, ...options.cabin };
	const { approach = 15, breakover = 20 } = options;
	const wheels = def.wheels.slice(0, def.wheelCount);

	// Where the wheels are: the outer faces of the tires, the axle height standing still, and
	// the ground under them standing still and with the suspension on its bump stops
	let halfWidth = hx;
	let front = Number.NEGATIVE_INFINITY;
	let rear = Number.POSITIVE_INFINITY;
	let axleFront = Number.NEGATIVE_INFINITY;
	let axleRear = Number.POSITIVE_INFINITY;
	let axle = 0;
	let ground = Number.NEGATIVE_INFINITY;
	let groundAtBump = Number.NEGATIVE_INFINITY;
	for (const wheel of wheels) {
		const [x, y, z] = wheel.position;
		halfWidth = Math.max(halfWidth, Math.abs(x) + wheel.width / 2 + 0.01);
		front = Math.max(front, z + wheel.radius);
		rear = Math.min(rear, z - wheel.radius);
		axleFront = Math.max(axleFront, z);
		axleRear = Math.min(axleRear, z);
		const hub = y - restLength(wheel);
		axle += hub / wheels.length;
		ground = Math.max(ground, hub - wheel.radius);
		groundAtBump = Math.max(groundAtBump, y - wheel.suspension.minLength - wheel.radius);
	}

	// The center of mass the engine will use: the axle height standing still, plus the offset
	const offset = def.chassis.centerOfMassOffset;
	const centerOfMass = [offset[0], (def.chassis.autoCenterOfMass ? axle : 0) + offset[1], offset[2]];

	// Top of the lower body: the box's own top, the bonnet line
	const belt = hy;
	// The floor between the axles sits 15 cm under the center of mass, but no lower than the
	// crest it has to clear, nor than flat ground with the suspension on its bump stops. The
	// sides start just under the center of mass, above the cut along the lower edge.
	const crest = ground + ((axleFront - axleRear) / 2) * Math.tan((breakover * Math.PI) / 360);
	// How far under the bonnet line the floor, the sides and the bumpers must start at least:
	// 20, 10 and 15 cm on a car, and in the same proportion on a body under 0.48 m tall (the
	// kart's frame is 0.2 m), where those would put the bumpers under the sides. A thin body's
	// sides also start lower under its center of mass, nearly at its floor: with a 12 cm side
	// over a 9 cm cut, one kart's nose went under the other's side and tipped it over (8 of
	// the 15 kart presets in vehicle-crash.mjs, 4 with the sides lower).
	const thin = Math.min(hy / 0.24, 1);
	const floor = Math.min(Math.max(centerOfMass[1] - 0.15, groundAtBump + 0.02, crest), belt - 0.2 * thin);
	const sill = Math.min(Math.max(centerOfMass[1] - 0.04 - 0.17 * (1 - thin), floor + 0.03), belt - 0.1 * thin);
	// The bumpers start higher, so the nose clears the foot of a ramp: `approach` degrees from
	// where the front tires stand, and the same at the back
	const slope = Math.tan((approach * Math.PI) / 180);
	const nose = Math.min(Math.max(sill, ground + (hz - axleFront) * slope), belt - 0.15 * thin);
	const tail = Math.min(Math.max(sill, ground + (hz + axleRear) * slope), belt - 0.15 * thin);

	// Seen from above: bumpers as wide as the box with their corners cut, widening to the tires
	const corner = Math.min(0.2, hx * 0.3);
	const shoulderFront = Math.min(Math.max(front, 0), hz - corner - 0.05);
	const shoulderRear = Math.max(Math.min(rear, 0), -hz + corner + 0.05);
	const lower = [];
	for (const side of [1, -1]) {
		for (const [x, z, bottom] of [
			[side * (hx - corner), hz, nose],
			[side * hx, hz - corner, nose],
			[side * halfWidth, shoulderFront, sill],
			[side * halfWidth, shoulderRear, sill],
			[side * hx, -hz + corner, tail],
			[side * (hx - corner), -hz, tail],
		]) {
			lower.push(x, bottom, z, x, belt, z);
		}
		// The floor, tucked in from the sides so a kerb meets a slope and not an edge. It also keeps
		// each side one flat rectangle: with the floor's corners in the same plane, a wall met at
		// an angle touched the side at its lower front corner only, and rolled the car.
		const tuck = side * (halfWidth - Math.min(sill - floor, 0.08));
		lower.push(tuck, floor, Math.min(axleFront, shoulderFront), tuck, floor, Math.max(axleRear, shoulderRear));
	}

	// The nose and the tail are bodies of their own: they are the crush zones. The middle, from
	// the front of the front tires to the back of the rear ones, is rigid and keeps what the car
	// hits out of its wheels.
	const front3 = cutHull(lower, shoulderFront, true);
	const rear3 = cutHull(lower, shoulderRear, false);
	const middle = cutHull(cutHull(lower, shoulderFront, false), shoulderRear, true);

	// The cabin: narrower and shorter than the body, and narrower again at the roof
	const roof = belt + cabin.height * hy;
	const cz = cabin.center * hz;
	const cl = (cabin.length * hz) / 2;
	const cw = cabin.width * hx;
	const upper = [];
	for (const sx of [1, -1]) {
		for (const sz of [1, -1]) {
			upper.push(sx * cw, belt - 0.02, cz + sz * cl);
			upper.push(sx * cw * 0.85, roof, cz + sz * cl * 0.75);
		}
	}

	return {
		halfExtents: [hx, hy, hz],
		/** Half the width over the tires (m) */
		halfWidth,
		centerOfMass,
		/**
		 * Heights in chassis space: the ground standing still, the body's floor, where its sides
		 * start, the bottom of the front and rear bumpers, the bonnet line and the roof
		 */
		ground,
		floor,
		sill,
		nose,
		tail,
		belt,
		roof,
		/** Length of the nose ahead of the front tires and of the tail behind the rear ones (m) */
		overhangFront: hz - shoulderFront,
		overhangRear: hz + shoulderRear,
		/**
		 * Hull points, x y z back to back: the body up to the bonnet line, its three parts (the
		 * nose, the middle between the tires and the tail), and the cabin
		 */
		lower,
		parts: { nose: front3, middle, tail: rear3 },
		upper,
	};
}

/**
 * Gives a chassis body its collision shapes, in place of a box: the car's nose, middle, tail and
 * cabin as four hulls, in that order (see above). Call it before b3CreateWheeledVehicle, on a
 * body with no shapes yet. `preset` is a preset or its name. The body takes the mass data of the
 * preset's box, so the car handles as it was tuned. Returns the shape ids and the shape's numbers.
 *
 * Options: `def` (the vehicle definition, when it differs from the preset's own), `material`
 * (friction and restitution of the bodywork), `crush` (the crush zone of the nose and the tail,
 * over wheeledVehicleBodyCrush; null for a rigid body), `shapeDef` (a b3ShapeDef to start from,
 * for filters and events), `cabin`, `breakover` and `approach` (see wheeledVehicleBodyShape) and
 * `box: true` for the plain box with the same material and no crush zone.
 */
export function createWheeledVehicleChassis(b3, bodyId, preset, options = {}) {
	const source = typeof preset === 'string' ? wheeledVehiclePresets[preset] : preset;
	if (!source) throw new Error(`createWheeledVehicleChassis: unknown preset ${preset}`);
	const [hx, hy, hz] = source.halfExtents;
	const def = options.def ?? source.apply(b3.b3DefaultWheeledVehicleDef());
	const shape = wheeledVehicleBodyShape(def, source.halfExtents, {
		cabin: options.cabin ?? source.cabin,
		breakover: options.breakover,
		approach: options.approach,
	});

	const shapeDef = options.shapeDef ?? b3.b3DefaultShapeDef();
	shapeDef.baseMaterial = {
		...shapeDef.baseMaterial,
		...wheeledVehicleBodyMaterial,
		...options.material,
	};
	const density = shapeDef.density;
	shapeDef.updateBodyMass = false;
	// The crush zone of the nose and the tail: a force that slows the car at `g`, over no more
	// than the car has in front of and behind its tires
	const crush = options.crush === undefined ? wheeledVehicleBodyCrush : options.crush;
	const rigid = { force: 0, depth: 0, reboundSpeed: 0 };
	const zone = (overhang) =>
		crush && crush.g > 0
			? {
					force: crush.g * GRAVITY * def.chassis.mass,
					depth: Math.max(Math.min(crush.depth, overhang - 0.08), 0),
					reboundSpeed: crush.reboundSpeed,
				}
			: rigid;

	const shapes = [];
	if (options.box) {
		// The plain box is rigid, also when the caller's shape definition came with a crush zone
		shapeDef.crush = rigid;
		shapes.push(b3.b3CreateBoxShape(bodyId, shapeDef, hx, hy, hz));
	} else {
		for (const [points, partCrush] of [
			[shape.parts.nose, zone(shape.overhangFront)],
			[shape.parts.middle, rigid],
			[shape.parts.tail, zone(shape.overhangRear)],
			[shape.upper, rigid],
		]) {
			const hull = b3.b3CreateHull(points);
			if (!hull) throw new Error('createWheeledVehicleChassis: the body is not a valid hull');
			shapeDef.crush = partCrush;
			shapes.push(b3.b3CreateHullShape(bodyId, shapeDef, hull));
			b3.b3DestroyHull(hull);
		}
	}

	// The mass data of the box the presets are tuned with: the vehicle scales it to its mass, and
	// puts the center of mass at the axle height
	const mass = density * 8 * hx * hy * hz;
	b3.b3Body_SetMassData(bodyId, {
		mass,
		center: [0, 0, 0],
		inertia: {
			cx: [(mass / 3) * (hy * hy + hz * hz), 0, 0],
			cy: [0, (mass / 3) * (hx * hx + hz * hz), 0],
			cz: [0, 0, (mass / 3) * (hx * hx + hy * hy)],
		},
	});
	return { shapes, shape };
}

// ---------------------------------------------------------------------------
// Air leveling. A car that leaves the ground keeps the pitch and roll rates it left with, and
// the engine's air control adds to them from the driver's input: the throttle pitches the nose
// down, so a jump taken flat out lands on the nose. Arcade racers turn the car in the air toward
// the ground it will land on. This does that, as strongly as the car's own air control: with none
// (100% realism) it does nothing, and the car flies as it left.
// ---------------------------------------------------------------------------

/** Seconds along the flight path at which the landing is looked for, one ray between each pair */
const LANDING_LOOK = [0, 0.25, 0.6, 1.1, 1.8];

/**
 * Returns level(dt): call it for the vehicle before every world step. While every wheel is off
 * the ground it turns the chassis toward the slope it is about to land on (found with rays along
 * its flight path, through the vehicle's own cast filter), or toward level when nothing is in
 * reach. Pitch and roll only: the heading is the driver's.
 *
 * `stiffness` is the pull toward the landing slope (1/s^2). By default it is `ratio` (12) times the
 * vehicle's air control, read from the vehicle about twice a second, so full throttle in the air
 * still tips the nose about 5 degrees and no more. `delay` (0.1 s) is how long the car has to be
 * in the air first, so a wheel hop over a bump is left alone.
 */
export function createAirLeveling(b3, vehicle, options = {}) {
	const { ratio = 12, delay = 0.1, maxAngle = 0.35 } = options;
	const chassis = b3.b3WheeledVehicle_GetChassisBody(vehicle);
	const world = b3.b3Body_GetWorld(chassis);
	const filter = b3.b3WheeledVehicle_GetChassis(vehicle).castFilter;
	const ignore = { ignoreBodies: new Int32Array([chassis.index1, chassis.world0, chassis.generation]), excludeSensors: true };
	const gravity = [0, 0, 0];
	const center = [0, 0, 0];
	const velocity = [0, 0, 0];
	const angular = [0, 0, 0];
	const up = [0, 0, 0];
	const from = [0, 0, 0];
	const step = [0, 0, 0];
	const target = [0, 0, 0];
	let airTime = 0;
	let stiffness = options.stiffness ?? 0;
	let airDamping = 0;
	let refresh = 0;

	return function level(dt) {
		// Read the car's own air control now and then: a settings panel may change it
		if (refresh <= 0) {
			const assists = b3.b3WheeledVehicle_GetAssists(vehicle);
			if (options.stiffness === undefined) stiffness = ratio * assists.airControl;
			airDamping = assists.airControl > 0 ? assists.airAngularDamping : 0;
			refresh = 30;
		}
		refresh--;
		if (stiffness <= 0) return false;

		if (b3.b3WheeledVehicle_GetState(vehicle).wheelsInContact > 0) {
			airTime = 0;
			return false;
		}
		airTime += dt;
		if (airTime < delay) return false;

		b3.b3World_GetGravity(gravity, world);
		const g = Math.hypot(gravity[0], gravity[1], gravity[2]);
		if (g === 0) return false;
		b3.b3Body_GetWorldCenter(center, chassis);
		b3.b3Body_GetLinearVelocity(velocity, chassis);
		b3.b3Body_GetAngularVelocity(angular, chassis);
		b3.b3Body_GetWorldVector(up, chassis, [0, 1, 0]);

		// Level, unless the flight path meets ground the car can stand on
		target[0] = -gravity[0] / g;
		target[1] = -gravity[1] / g;
		target[2] = -gravity[2] / g;
		for (let i = 0; i + 1 < LANDING_LOOK.length; i++) {
			const a = LANDING_LOOK[i];
			const b = LANDING_LOOK[i + 1];
			for (let k = 0; k < 3; k++) {
				from[k] = center[k] + velocity[k] * a + 0.5 * gravity[k] * a * a;
				step[k] = center[k] + velocity[k] * b + 0.5 * gravity[k] * b * b - from[k];
			}
			const hit = b3.b3World_CastRayClosestFiltered(world, from, step, filter, ignore);
			if (hit.length === 0) continue;
			// The normal comes after the shape and body ids and the point
			const n = hit.length - 5;
			const slope = hit[n] * target[0] + hit[n + 1] * target[1] + hit[n + 2] * target[2];
			if (slope > 0.6) {
				target[0] = hit[n];
				target[1] = hit[n + 1];
				target[2] = hit[n + 2];
			}
			break;
		}

		// The turn from the car's up to the target: its axis has no part along the car's up, so
		// the heading is untouched. A car far over is tumbling: leave it to the physics.
		const ax = up[1] * target[2] - up[2] * target[1];
		const ay = up[2] * target[0] - up[0] * target[2];
		const az = up[0] * target[1] - up[1] * target[0];
		const sine = Math.hypot(ax, ay, az);
		const cosine = up[0] * target[0] + up[1] * target[1] + up[2] * target[2];
		if (cosine < 0.5) return false;
		const angle = Math.min(Math.atan2(sine, cosine), maxAngle);
		const pull = sine > 1e-6 ? (stiffness * angle) / sine : 0;

		// Critically damped, counting the damping the engine already applies in the air. The spin
		// about the car's own up axis is not damped.
		const fade = Math.min((airTime - delay) / 0.15, 1);
		const damping = Math.max(2 * Math.sqrt(stiffness) - airDamping, 0);
		const spin = angular[0] * up[0] + angular[1] * up[1] + angular[2] * up[2];
		angular[0] += fade * dt * (pull * ax - damping * (angular[0] - spin * up[0]));
		angular[1] += fade * dt * (pull * ay - damping * (angular[1] - spin * up[1]));
		angular[2] += fade * dt * (pull * az - damping * (angular[2] - spin * up[2]));
		b3.b3Body_SetAngularVelocity(chassis, angular);
		return true;
	};
}

/**
 * Sets every tire of a vehicle to the temperature it grips best at (its `optimalTemperature`), as
 * tire warmers or a warm-up lap would. A tire starts at its ambient temperature, and a reset
 * returns it there; a car whose tire has `temperatureGrip` then has less grip until it warms up.
 * The metrics scripts call this before each test, as a road test is run on warm tires.
 */
export function warmWheeledVehicleTires(b3, vehicle) {
	const count = b3.b3WheeledVehicle_GetWheelCount(vehicle);
	for (let i = 0; i < count; i++) {
		const { optimalTemperature } = b3.b3WheeledVehicle_GetWheel(vehicle, i).tire;
		b3.b3WheeledVehicle_SetTireTemperature(vehicle, i, optimalTemperature);
	}
}

/**
 * Takes a wheel off a vehicle, as a crash tearing it away would. The engine fixes the wheel count
 * when a vehicle is made, so this destroys the vehicle and makes a new one on the same chassis
 * body, which keeps its shapes, position and velocity. It returns the new vehicle's id; the old
 * one is no longer valid. The wheels after `index` move down one.
 *
 * Every settings block is read back from the vehicle, so live changes carry over. In the
 * drivetrain the removed wheel's place becomes -1: a differential left with one wheel sends its
 * whole share to that wheel, and one left with none is dropped, its share going to the others. An
 * anti-roll bar on the removed wheel is dropped. The gear, the input and each remaining tire's
 * temperature carry over; the engine speed, the turbo's boost and the shift in progress start
 * over.
 *
 * `wheels` gives the car's own wheel defs, one per wheel before the removal, in place of reading
 * them from the vehicle: with ground handling pass `handling.getWheel(i)`, so no surface's changes
 * are kept as the car's own. Anything that holds the old id (ground handling, air leveling) has to
 * be made again for the new one. addWheeledVehicleWheel puts a wheel back.
 */
export function removeWheeledVehicleWheel(b3, vehicle, index, options = {}) {
	const count = b3.b3WheeledVehicle_GetWheelCount(vehicle);
	if (!Number.isInteger(index) || index < 0 || index >= count) {
		throw new RangeError(`removeWheeledVehicleWheel: no wheel ${index} on a vehicle with ${count}`);
	}
	if (count === 1) throw new RangeError('removeWheeledVehicleWheel: a vehicle needs at least one wheel');

	// The wheel's new index, or -1 for the removed wheel (and for -1)
	const remap = (i) => (i < 0 || i === index ? -1 : i > index ? i - 1 : i);

	const saved = readWheeledVehicle(b3, vehicle, options.wheels);
	saved.wheels.splice(index, 1);
	saved.differentials = saved.differentials
		.map((diff) => ({ ...diff, leftWheel: remap(diff.leftWheel), rightWheel: remap(diff.rightWheel) }))
		.filter((diff) => diff.leftWheel >= 0 || diff.rightWheel >= 0);
	saved.bars = saved.bars
		.map((bar) => ({ ...bar, leftWheel: remap(bar.leftWheel), rightWheel: remap(bar.rightWheel) }))
		.filter((bar) => bar.leftWheel >= 0 && bar.rightWheel >= 0);
	return remakeWheeledVehicle(b3, vehicle, saved, 'removeWheeledVehicleWheel');
}

/**
 * Puts a wheel on a vehicle, as a wheel bolted back on after a crash or one more axle would, and
 * returns the id of the vehicle that replaces it. Like removeWheeledVehicleWheel it destroys the
 * vehicle and makes a new one on the same chassis body, which keeps its shapes, position and
 * velocity; the old id is no longer valid. Every settings block, the gear, the input and each
 * tire's temperature carry over; the engine speed, the turbo's boost and the shift in progress
 * start over.
 *
 * `wheel` is the new wheel's def: one read with b3WheeledVehicle_GetWheel before it came off, or
 * one from a preset. It goes in at `index`, the end by default, and the wheels from there on move
 * up one, so putting back a wheel that removeWheeledVehicleWheel took at index i is `index: i`.
 *
 * The new wheel is not driven and has no anti-roll bar unless the options give them:
 * - `differential`: the number of a differential with a free side (-1), such as the one a removed
 *   wheel left, which the new wheel takes; or a new differential (the fields of
 *   b3WheeledVehicleDifferential, wheel indices on the new vehicle, unused ones -1), added after
 *   the others. Shares are relative: a new one's `torqueRatio`, 1 by default, is against theirs.
 * - `antiRoll`: a new anti-roll bar (`leftWheel`, `rightWheel`, `stiffness`, wheel indices on the
 *   new vehicle), added after the others.
 * - `temperature`: the new tire's temperature, its ambient temperature by default.
 * - `wheels`: the car's own wheel defs for the wheels already on, as for removeWheeledVehicleWheel.
 *
 * Throws a RangeError when the vehicle has as many wheels, differentials or anti-roll bars as the
 * engine allows (8, 4, 4), for an index past the end, a differential that has no free side, or a
 * wheel index in a new differential or bar that the new vehicle does not have.
 */
export function addWheeledVehicleWheel(b3, vehicle, wheel, options = {}) {
	const name = 'addWheeledVehicleWheel';
	const count = b3.b3WheeledVehicle_GetWheelCount(vehicle);
	const index = options.index ?? count;
	if (!Number.isInteger(index) || index < 0 || index > count) {
		throw new RangeError(`${name}: index ${index} is past the end of a vehicle with ${count} wheels`);
	}

	// The wheel's new index: the wheels from `index` on move up one
	const remap = (i) => (i >= index ? i + 1 : i);

	const saved = readWheeledVehicle(b3, vehicle, options.wheels);
	if (count >= saved.def.wheels.length) {
		throw new RangeError(`${name}: a vehicle has at most ${saved.def.wheels.length} wheels`);
	}
	saved.wheels.splice(index, 0, { def: copyWheel(wheel), temperature: options.temperature });
	saved.differentials = saved.differentials.map((diff) => ({ ...diff, leftWheel: remap(diff.leftWheel), rightWheel: remap(diff.rightWheel) }));
	saved.bars = saved.bars.map((bar) => ({ ...bar, leftWheel: remap(bar.leftWheel), rightWheel: remap(bar.rightWheel) }));

	const wheelIndex = (i, what) => {
		if (i === -1) return i;
		if (!Number.isInteger(i) || i < 0 || i > count) throw new RangeError(`${name}: the ${what} has wheel ${i}, and the new vehicle has ${count + 1}`);
		return i;
	};
	const { differential, antiRoll } = options;
	if (typeof differential === 'number') {
		const diff = saved.differentials[differential];
		if (!diff) throw new RangeError(`${name}: no differential ${differential} on a vehicle with ${saved.differentials.length}`);
		if (diff.leftWheel === -1) diff.leftWheel = index;
		else if (diff.rightWheel === -1) diff.rightWheel = index;
		else throw new RangeError(`${name}: differential ${differential} has no free side`);
	} else if (differential != null) {
		if (saved.differentials.length >= saved.drivetrain.differentials.length) {
			throw new RangeError(`${name}: a vehicle has at most ${saved.drivetrain.differentials.length} differentials`);
		}
		const diff = { ...saved.unusedDiff, torqueRatio: 1, ...differential };
		diff.leftWheel = wheelIndex(diff.leftWheel, 'differential');
		diff.rightWheel = wheelIndex(diff.rightWheel, 'differential');
		saved.differentials.push(diff);
	}
	if (antiRoll != null) {
		if (saved.bars.length >= saved.antiRoll.bars.length) {
			throw new RangeError(`${name}: a vehicle has at most ${saved.antiRoll.bars.length} anti-roll bars`);
		}
		const bar = { stiffness: 0, ...antiRoll };
		if (bar.leftWheel === -1 || bar.rightWheel === -1) throw new RangeError(`${name}: an anti-roll bar needs two wheels`);
		bar.leftWheel = wheelIndex(bar.leftWheel, 'anti-roll bar');
		bar.rightWheel = wheelIndex(bar.rightWheel, 'anti-roll bar');
		saved.bars.push(bar);
	}
	return remakeWheeledVehicle(b3, vehicle, saved, name);
}

// What a rebuild keeps of a vehicle: every settings block, the wheels ({ def, temperature }), the
// used differentials and anti-roll bars, the gear and the input. `wheels` stands in for the defs
// read from the vehicle.
function readWheeledVehicle(b3, vehicle, wheels) {
	const def = b3.b3DefaultWheeledVehicleDef();
	def.chassisId = b3.b3WheeledVehicle_GetChassisBody(vehicle);
	def.chassis = b3.b3WheeledVehicle_GetChassis(vehicle);
	def.engine = b3.b3WheeledVehicle_GetEngine(vehicle);
	def.turbo = b3.b3WheeledVehicle_GetTurbo(vehicle);
	def.transmission = b3.b3WheeledVehicle_GetTransmission(vehicle);
	def.steering = b3.b3WheeledVehicle_GetSteering(vehicle);
	def.assists = b3.b3WheeledVehicle_GetAssists(vehicle);
	// The default def's unused differential: no wheels, no share
	const unusedDiff = { ...def.drivetrain.differentials[def.drivetrain.differentials.length - 1] };

	const count = b3.b3WheeledVehicle_GetWheelCount(vehicle);
	const list = [];
	for (let i = 0; i < count; i++) {
		list.push({
			def: copyWheel(wheels?.[i] ?? b3.b3WheeledVehicle_GetWheel(vehicle, i)),
			temperature: b3.b3WheeledVehicle_GetWheelState(vehicle, i).temperature,
		});
	}
	const drivetrain = b3.b3WheeledVehicle_GetDrivetrain(vehicle);
	const antiRoll = b3.b3WheeledVehicle_GetAntiRoll(vehicle);
	return {
		def,
		unusedDiff,
		wheels: list,
		drivetrain,
		differentials: drivetrain.differentials.slice(0, drivetrain.differentialCount).map((diff) => ({ ...diff })),
		antiRoll,
		bars: antiRoll.bars.slice(0, antiRoll.barCount).map((bar) => ({ ...bar })),
		gear: b3.b3WheeledVehicle_GetState(vehicle).gear,
		input: b3.b3WheeledVehicle_GetInput(vehicle),
	};
}

// Destroys the vehicle and makes it again on the same chassis body from what readWheeledVehicle
// kept, after the caller's changes, and returns the new id
function remakeWheeledVehicle(b3, vehicle, saved, name) {
	const { def, wheels, drivetrain, antiRoll } = saved;
	wheels.forEach((wheel, i) => {
		def.wheels[i] = wheel.def;
	});
	def.wheelCount = wheels.length;
	// Fixed length arrays: keep their length, fill the used entries from the front
	drivetrain.differentials = drivetrain.differentials.map((_, i) => saved.differentials[i] ?? { ...saved.unusedDiff });
	drivetrain.differentialCount = saved.differentials.length;
	def.drivetrain = drivetrain;
	antiRoll.bars = antiRoll.bars.map((_, i) => saved.bars[i] ?? { leftWheel: -1, rightWheel: -1, stiffness: 0 });
	antiRoll.barCount = saved.bars.length;
	def.antiRoll = antiRoll;

	const worldId = b3.b3Body_GetWorld(def.chassisId);
	b3.b3DestroyWheeledVehicle(vehicle);
	const created = b3.b3CreateWheeledVehicle(worldId, def);
	if (!b3.b3WheeledVehicle_IsValid(created)) throw new Error(`${name}: the new vehicle was not made`);

	b3.b3WheeledVehicle_SetGear(created, saved.gear);
	b3.b3WheeledVehicle_SetInput(created, saved.input);
	wheels.forEach((wheel, i) => {
		if (wheel.temperature != null) b3.b3WheeledVehicle_SetTireTemperature(created, i, wheel.temperature);
	});
	return created;
}

// ---------------------------------------------------------------------------
// Ground surfaces. The engine already scales every tire coefficient by the friction of the ground
// a wheel stands on, relative to the default shape friction of 0.6 (B3_VEHICLE_REFERENCE_FRICTION):
// a shape with friction 0.3 halves the grip of every tire on it. That is all a hard surface needs.
// A loose or soft one also changes the shape of the grip: on gravel a tire peaks at a larger slip
// and keeps most of its grip when it slides, as the stones pile up in front of it; sand and grass
// drag at the tires; ice lets go early and all at once. A ground surface carries both: its
// `friction`, which goes on the ground shape's material (groundSurfaceMaterial), and changes to
// the car's own tire, which createGroundHandling makes per wheel while the wheel stands on it.
//
// The surface is found from the `userMaterialId` of the material under each wheel, which the
// vehicle reports per wheel, so one shape can carry several: a height field or a mesh takes a
// material per cell or triangle (b3CreateHeightField's and b3CreateMesh's materialIndices).
// ---------------------------------------------------------------------------

/** The ground friction the tire coefficients hold on: the engine's B3_VEHICLE_REFERENCE_FRICTION */
export const groundReferenceFriction = 0.6;

/**
 * Ground surfaces for wheeled vehicles. `friction` is the ground shape's friction: the grip of a
 * tire on it is friction / 0.6 of the tire's coefficients (asphalt is the reference). The rest
 * changes the car's own tire, so a surface fits any car:
 *   - `slip` multiplies the slip ratios of peak and full slide, `slipAngle` the slip angles: a loose
 *     surface peaks later, so the tire has to slip more before it bites;
 *   - `falloff` is how much of the drop from peak to sliding grip is left: 1 as on the tire, 0 none
 *     (sand keeps its grip when the tire slides), above 1 more (ice and water let go at once);
 *   - `rollingResistance` is added to the tire's: sand, grass and snow drag at the wheels;
 *   - `slideSpeedGrip` multiplies the tire's: the extra grip rubber has when it barely slides is
 *     rubber on a hard surface, and loose ground has little of it.
 * `userMaterialId` tags the surface's material, so a wheel on it can be told apart (ids 1 to 9;
 * pass your own table to createGroundHandling to use others). `color` is a tint for the art.
 *
 * The grips are those usually quoted for road tires (dry asphalt about 1, wet 0.7, gravel and
 * grass 0.5 to 0.7, packed snow 0.3, ice 0.1 to 0.15), and the rolling resistances on top of the
 * tire's own 0.01 to 0.015 on dirt and gravel, 0.04 on grass and 0.12 in loose sand (published
 * figures run from 0.1 to 0.3). `slideSpeedGrip` only matters to a tire that has some: the matrix
 * presets have none since they moved to `speedGrip`.
 */
export const groundSurfaces = {
	asphalt: {
		title: 'Asphalt',
		blurb: 'Dry road: the grip the cars are tuned on.',
		userMaterialId: 1n,
		friction: 0.6,
		slip: 1,
		slipAngle: 1,
		falloff: 1,
		rollingResistance: 0,
		slideSpeedGrip: 1,
		color: 0x5a5a5a,
	},
	concrete: {
		title: 'Concrete',
		blurb: 'Smooth and hard: a little less grip than asphalt.',
		userMaterialId: 2n,
		friction: 0.57,
		slip: 1,
		slipAngle: 1,
		falloff: 1,
		rollingResistance: 0,
		slideSpeedGrip: 1,
		color: 0xb9b4a8,
	},
	wetAsphalt: {
		title: 'Wet asphalt',
		blurb: 'Seven tenths of the grip, and it lets go sooner once the tire slides.',
		userMaterialId: 3n,
		friction: 0.42,
		slip: 0.9,
		slipAngle: 0.9,
		falloff: 1.3,
		rollingResistance: 0.003,
		slideSpeedGrip: 0.6,
		color: 0x3f4a55,
	},
	dirt: {
		title: 'Dirt',
		blurb: 'Packed earth: three quarters of the grip, a later peak, an easy slide.',
		userMaterialId: 4n,
		friction: 0.45,
		slip: 1.5,
		slipAngle: 1.3,
		falloff: 0.5,
		rollingResistance: 0.01,
		slideSpeedGrip: 0.5,
		color: 0xa8865e,
	},
	gravel: {
		title: 'Gravel',
		blurb: 'Loose stones: two thirds of the grip, a much later peak, and a slide that keeps it.',
		userMaterialId: 5n,
		friction: 0.39,
		slip: 1.8,
		slipAngle: 1.5,
		falloff: 0.35,
		rollingResistance: 0.015,
		slideSpeedGrip: 0.4,
		color: 0xbfae8e,
	},
	grass: {
		title: 'Grass',
		blurb: 'Half the grip, and the wheels sink in a little.',
		userMaterialId: 6n,
		friction: 0.33,
		slip: 1.4,
		slipAngle: 1.2,
		falloff: 0.7,
		rollingResistance: 0.04,
		slideSpeedGrip: 0.5,
		color: 0x9fb07a,
	},
	sand: {
		title: 'Sand',
		blurb: 'Half the grip, no drop when it slides, and heavy drag at the wheels.',
		userMaterialId: 7n,
		friction: 0.33,
		slip: 2.2,
		slipAngle: 1.7,
		falloff: 0,
		rollingResistance: 0.12,
		slideSpeedGrip: 0.2,
		color: 0xe3cf9a,
	},
	snow: {
		title: 'Snow',
		blurb: 'Packed snow: a third of the grip, a late peak and a soft slide.',
		userMaterialId: 8n,
		friction: 0.21,
		slip: 1.6,
		slipAngle: 1.3,
		falloff: 0.4,
		rollingResistance: 0.02,
		slideSpeedGrip: 0.4,
		color: 0xf4f6f8,
	},
	ice: {
		title: 'Ice',
		blurb: 'A sixth of the grip, an early peak, and little left once it slides.',
		userMaterialId: 9n,
		friction: 0.09,
		slip: 0.8,
		slipAngle: 0.9,
		falloff: 1.5,
		rollingResistance: 0,
		slideSpeedGrip: 1.5,
		color: 0xcfe6ef,
	},
};

function groundSurface(surface) {
	if (typeof surface !== 'string') return surface;
	// Own names only: `toString` is on every object
	const found = Object.hasOwn(groundSurfaces, surface) ? groundSurfaces[surface] : undefined;
	if (!found) throw new Error(`no ground surface ${surface}, pick one of ${Object.keys(groundSurfaces).join(', ')}`);
	return found;
}

/**
 * The surface material of a ground surface (a name from groundSurfaces, or a surface of your own),
 * for a shape def's `baseMaterial` or a mesh's or height field's list of materials: its friction
 * and its userMaterialId on top of `base` (b3DefaultSurfaceMaterial() when left out).
 */
export function groundSurfaceMaterial(b3, surface, base) {
	const s = groundSurface(surface);
	return { ...(base ?? b3.b3DefaultSurfaceMaterial()), friction: s.friction, userMaterialId: s.userMaterialId };
}

/** The grip of a tire on a ground surface against asphalt: its friction over 0.6 */
export function groundSurfaceGrip(surface) {
	return groundSurface(surface).friction / groundReferenceFriction;
}

/**
 * Changes a wheel def's tire for a ground surface (a name from groundSurfaces, or a surface of
 * your own) in place, and returns it. The grip is not touched: the ground's friction scales it in
 * the engine.
 */
export function applyGroundSurface(wheel, surface) {
	const s = groundSurface(surface);
	const t = wheel.tire;
	t.longitudinalPeakSlip *= s.slip;
	t.longitudinalSlideSlip *= s.slip;
	t.lateralPeakAngle *= s.slipAngle;
	t.lateralSlideAngle *= s.slipAngle;
	// Left alone at 1, so asphalt gives back the very tire it was given
	if (s.falloff !== 1) {
		const peakX = t.longitudinalPeakFriction;
		t.longitudinalSlideFriction = Math.max(peakX - (peakX - t.longitudinalSlideFriction) * s.falloff, 0);
		const peakY = t.lateralPeakFriction;
		t.lateralSlideFriction = Math.max(peakY - (peakY - t.lateralSlideFriction) * s.falloff, 0);
	}
	t.rollingResistance += s.rollingResistance;
	// The engine caps it at 2
	t.slideSpeedGrip = Math.min(t.slideSpeedGrip * s.slideSpeedGrip, 2);
	return wheel;
}

// A wheel def with its own copies of what applyGroundSurface and a settings panel change. The cast
// type is an embind enum value, which a deep copy would turn into a plain object.
function copyWheel(wheel) {
	return { ...wheel, position: [...wheel.position], suspension: { ...wheel.suspension }, tire: { ...wheel.tire } };
}

/**
 * Gives a vehicle the handling of the ground under each wheel: call `update()` before every world
 * step. A wheel that has come onto another surface (by the userMaterialId of the ground it stands
 * on) gets the car's own tire changed for that surface, through b3WheeledVehicle_SetWheel; a wheel
 * in the air keeps the surface it left. A sleeping car is left alone.
 *
 * `update()` reads every wheel in one call (the vehicle state buffer), and from the same read
 * `materials` holds the surface material of the ground under each wheel: its friction,
 * restitution, rolling resistance and userMaterialId, on any ground, in the surface table or not.
 * Like `surfaces`, a wheel in the air keeps the material it left. Read them after `update()`
 * instead of querying the ground shapes.
 *
 * The car's own wheels are read from the vehicle when this is made, so make it before anything
 * else changes them, or pass them as `wheels`. Change a wheel afterwards through `setWheel`, not
 * b3WheeledVehicle_SetWheel, or the next surface change undoes it; `getWheel` returns the car's own.
 * `surfaces` is the table to look surfaces up in (groundSurfaces by default), and `fallback` the
 * surface for ground whose material is in none of them (null: the car's own tire).
 */
export function createGroundHandling(b3, vehicle, options = {}) {
	const table = options.surfaces ?? groundSurfaces;
	const byId = new Map();
	for (const [name, surface] of Object.entries(table)) byId.set(surface.userMaterialId, { name, surface });
	const fallback =
		options.fallback == null
			? null
			: typeof options.fallback === 'string'
				? { name: options.fallback, surface: groundSurface(options.fallback) }
				: { name: 'fallback', surface: options.fallback };
	const chassis = b3.b3WheeledVehicle_GetChassisBody(vehicle);
	const count = b3.b3WheeledVehicle_GetWheelCount(vehicle);
	const base = [];
	for (let i = 0; i < count; i++) base.push(copyWheel(options.wheels?.[i] ?? b3.b3WheeledVehicle_GetWheel(vehicle, i)));
	// The wheel defs on the vehicle now, and the surface each was made for (null: the car's own)
	const wheels = base.map(copyWheel);
	const current = new Array(count).fill(null);
	const names = new Array(count).fill(null);
	// The surface material under each wheel, filled from the same read as the surfaces
	const materials = Array.from({ length: count }, () => ({
		friction: 0,
		restitution: 0,
		rollingResistance: 0,
		userMaterialId: 0n,
	}));
	let buffer = null;
	let record = null;

	function apply(i) {
		const surface = current[i];
		wheels[i] = surface ? applyGroundSurface(copyWheel(base[i]), surface) : copyWheel(base[i]);
		b3.b3WheeledVehicle_SetWheel(vehicle, i, wheels[i]);
	}

	return {
		wheels,
		surfaces: names,
		materials,
		update() {
			if (!b3.b3Body_IsAwake(chassis)) return false;
			buffer ??= b3.createWheeledVehicleStateBuffer();
			record ??= b3.createWheeledVehicleWheelRecord();
			b3.getWheeledVehicleStateData(buffer, vehicle);
			let changed = false;
			for (let i = 0; i < count; i++) {
				b3.getWheeledVehicleWheelAt(record, buffer, i);
				if (!record.hasContact) continue;
				const ground = record.groundMaterial;
				const material = materials[i];
				material.friction = ground.friction;
				material.restitution = ground.restitution;
				material.rollingResistance = ground.rollingResistance;
				material.userMaterialId = ground.userMaterialId;
				const found = byId.get(record.userMaterialId) ?? fallback;
				const surface = found ? found.surface : null;
				if (surface === current[i]) continue;
				current[i] = surface;
				names[i] = found ? found.name : null;
				apply(i);
				changed = true;
			}
			return changed;
		},
		getWheel(i) {
			return copyWheel(base[i]);
		},
		setWheel(i, wheel) {
			base[i] = copyWheel(wheel);
			apply(i);
		},
		destroy() {
			if (buffer) b3.destroyWheeledVehicleStateBuffer(buffer);
			buffer = null;
		},
	};
}
