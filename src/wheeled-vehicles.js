// Vehicle presets for box3d.js: the four original cars and a 60 car matrix (sports, rally,
// super, gr86 x realism 100/75/50/25/0 x fwd/rwd/awd), built in layers: car, then drivetrain, then
// realism level, then an optional turbo. Each preset tunes a b3DefaultWheeledVehicleDef() in place.
//
//   import { createPresetWheeledVehicleDef, wheeledVehiclePresets } from 'box3d.js/wheeled-vehicles';
//   const [hx, hy, hz] = wheeledVehiclePresets['rally-50-awd'].halfExtents; // chassis box
//   const def = createPresetWheeledVehicleDef(b3, 'rally-50-awd');
//   def.chassisId = chassis;
//   const vehicle = b3.b3CreateWheeledVehicle(worldId, def);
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
	return def;
}

/**
 * The cars, as they would be at 100% realism. `drive` holds the per car numbers the
 * drivetrain layers read: limited slip ratios and the AWD front torque share.
 */
export const wheeledVehicleCars = {
	sports: {
		title: 'Sports car',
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
			tire: { latPeakAngle: 12, latSlide: 1.155, longPeak: 1.2, longSlide: 1.1 },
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
			longPeak: 0.92,
			slideSlip: 0.4,
			longSlide: 0.849,
			// Late peaks for a rounded curve. It starts 1.5 times as steep as straight lines to
			// the same peak, so with the peaks at 9 and 7 degrees the car answered the steering
			// too hard (brake and turn swung the 50% AWD car to 25 degrees). At 16 and 12 the car
			// answers the first degrees of steering a fifth more gently than at 12 and 9, and a
			// corner taken too fast on keys slides the 50% RWD car (26 to 35 degrees) where it spun.
			// Later still costs the hairpins: at 20 and 15 each took 0.2 s longer.
			latPeakAngle: 16,
			latPeak: 1.05,
			latSlideAngle: 38,
			// Nothing lost past the peak: a front that slides keeps steering
			latSlide: 1.05,
			rolling: 0.013,
			// Smooth curves through the same points, as on a real tire: no corner at the peak
			rounding: 1,
			// Grip that rises as the contact patch slides slower, as rubber does and as BeamNG
			// models it: 30% more with no sliding, half of that left at 5 m/s. Cornering at its
			// limit in a hairpin the tire slides at about 2.8 m/s and keeps three quarters of it;
			// at 100 km/h it slides at 7.7 m/s and keeps a quarter. Braking and pulling away
			// slide slower still, so they get nearly all of it: the wheels no longer spin from
			// 25 km/h in first gear. The friction values above are what is left at high sliding
			// speed, so the forward ones came down (from 1.04) to keep the stop from 100 km/h
			// inside the class at 100% (31.4 m, floor 30.5).
			slideSpeedGrip: 0.3,
			slideSpeedReference: 5,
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
		// fully sliding than at their peak, so a tail that steps out is pulled back
		rear: {
			width: 0.235,
			brake: 1680,
			frequency: 1.4,
			tire: { latPeak: 1.05, latSlide: 1.155, latPeakAngle: 11.5 },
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
			longPeak: 1.05,
			slideSlip: 0.6,
			longSlide: 0.97,
			latPeakAngle: 14.5,
			latPeak: 1.0,
			latSlideAngle: 30,
			latSlide: 1.0,
			rolling: 0.018,
			rounding: 1,
			// No slide speed grip: with it one perturbed 50% RWD car swung to 25 degrees braking
			// mid corner and another went over on rough ground. This car sits on a cliff.
			slideSpeedGrip: 0,
			slideSpeedReference: 5,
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
			tire: { latPeakAngle: 7.5, latSlide: 1.375 },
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
			longPeak: 1.3,
			slideSlip: 0.35,
			longSlide: 1.2,
			latPeakAngle: 8.5,
			latPeak: 1.25,
			latSlideAngle: 18,
			latSlide: 1.25,
			rolling: 0.012,
			rounding: 1,
			// No slide speed grip: a tire that peaks at 8.5 degrees slides slowly even at its
			// limit, so it keeps most of that grip at speed, and the car changed character there
			// (two RWD cars left the pass on keys at the top pace).
			slideSpeedGrip: 0,
			slideSpeedReference: 5,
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
	// The Toyota GR86 (ZN8, six speed manual) from Toyota's published figures: 2.4 litre flat
	// four with 250 N·m at 3700 rpm and 234 PS at 7000, revving to 7500; the gearbox ratios and
	// 4.1 final drive; 1276 kg split 53:47; 2575 mm wheelbase, 1520 and 1550 mm tracks, 860 and
	// 830 mm overhangs; 215/40R18 tires; 5.4 m turning radius. Toyota gives 6.3 s to 100 km/h
	// and 226 km/h, and a road test of the car on its Michelin Pilot Sport 4 tires 0.98 g on the
	// skidpad. What Toyota does not publish (springs, bars, the height of the center of mass,
	// brake balance) follows the sports car, sized to this car's weight. As FWD or AWD it is a
	// what-if, like the other cars.
	gr86: {
		title: 'GR86',
		blurb: 'Toyota GR86: 1276 kg, 234 PS flat four, 215/40R18 road tires, six speed manual.',
		color: 0x3d7bd9,
		// 4265 mm long. The box is narrower than the 1775 mm body so the tires stand outside it,
		// as on the other cars, and as low as theirs: the wheels reach 0.2 m past it.
		halfExtents: [0.69, 0.28, 2.13],
		mass: 1276,
		// 0.67 m above the road. It was 0.74 m, the sports car's: at 1.5 g of side grip the car
		// then tipped over on the mountain pass. The real car's is lower still (about 0.46 m), but
		// the car's balance was tuned around a tall one and does not hold much below this.
		comHeight: 0.06,
		// 53% of the weight on the front axle
		comForward: 0.062,
		// The front axle is 860 mm behind the nose of a 4265 mm body, and the wheelbase 2575 mm.
		// One half track for both axles: the mean of 760 and 775 mm.
		layout: [0.7675, -0.02, 1.2725, -1.3025],
		// 215/40R18 is 629 mm across unloaded
		wheelRadius: 0.31,
		wheelInertia: 0.85,
		// The sports car's brakes, sized to this car's axle loads: the rear takes about 22% of the
		// braking, less than on the sports car, as more of the weight is on the front
		front: { width: 0.215, brake: 2200, frequency: 1.5 },
		// As on the sports car before its late peaks: the rear tires peak sooner than the fronts
		// (9 degrees against 12) and grip 10% harder fully sliding, so the tail comes back.
		// They also have more forward grip than the fronts (1.0 against 0.77, 0.92 against 0.708
		// sliding). With 0.86 the 100% RWD car spun its wheels for a second at full throttle from
		// 25 km/h in first gear and took 6.45 s to 100 km/h, slower than Toyota's 6.3 and the
		// road test's 5.4 s to 60 mph; with 1.0 it does not spin and takes 6.12 s, and it slides
		// half as far when thrown about on the throttle. The fronts set the braking distance.
		rear: {
			width: 0.215,
			brake: 640,
			frequency: 1.7,
			tire: { latPeakAngle: 9, latSlide: 1.507, longPeak: 1.0, longSlide: 0.92 },
		},
		handbrake: 1900,
		suspension: {
			minLength: 0.15,
			maxLength: 0.38,
			compressionDamping: 0.3,
			reboundDamping: 0.3,
			bumpStopRestitution: 0.4,
		},
		// A summer road tire, with grip that rises as the contact patch slides slower (see the
		// sports car). The friction values are what is left at high sliding speed. To the side
		// the car is grippier than the real one, on purpose: 1.37 reads 1.5 g at 60 mph in the
		// lateral test, where the real car made 0.98 g on a skidpad (0.865 read 0.91 g here; the
		// test reads a little under a skidpad). Rounded curves with the peaks where a road tire
		// has them. The forward grip, which on the front tires
		// sets the braking, is sized to the same road test's stop: 156 ft from 70 mph, which is
		// 37.5 m from 100 km/h at the same deceleration (0.86 stopped in 34.0 m). The rear tires
		// have their own forward grip (see `rear`).
		tire: {
			peakSlip: 0.12,
			longPeak: 0.77,
			slideSlip: 0.4,
			longSlide: 0.708,
			latPeakAngle: 12,
			latPeak: 1.37,
			latSlideAngle: 25,
			latSlide: 1.37,
			rolling: 0.013,
			rounding: 1,
			slideSpeedGrip: 0.3,
			slideSpeedReference: 5,
		},
		// The published figures are what reaches the flywheel, and the engine's own friction
		// (angularDamping, 0.08: 31 N·m at 3700 rpm and 59 at 7000, which is also its engine
		// braking) comes off the curve below. So the curve is 281 N·m at 3700 rpm, for 250 at the
		// flywheel, and rises 5% to the limiter, for 235 N·m and 172 kW (234 PS) at 7000. The
		// real engine is as flat as that; the curve here is two straight lines, so past 7000 rpm
		// it keeps a few kW the real one loses.
		engine: {
			maxTorque: 281,
			peakTorqueRpm: 3700,
			idleRpm: 800,
			maxRpm: 7500,
			inertia: 0.15,
			idleTorqueScale: 0.6,
			maxRpmTorqueScale: 1.05,
		},
		gears: [3.626, 2.189, 1.541, 1.213, 1.0, 0.767],
		reverseRatio: 3.438,
		finalDrive: 4.1,
		// The engine shifts at 92% of the limiter, just under its power peak at 7000 rpm. Second
		// gear ends at 98 km/h at the limiter, so 100 km/h takes third, as on the real car.
		shiftUpRpm: 6650,
		shiftDownRpm: 3300,
		// A quick shift by hand, 0.35 s without drive. With the other cars' 0.55 s the two shifts
		// on the way to 100 km/h made it 7.0 s; with these it is 6.5 s against Toyota's 6.3.
		shiftTime: 0.2,
		clutchReleaseTime: 0.15,
		revMatch: true,
		// About the sports car's bars sized to this car's weight. Stiffer ones (20000 and 16000,
		// tried for the roll that 1.5 g of side grip brings) tipped the 50% AWD car on rough
		// ground in 3 of 21 runs with the mass varied; from 18000 and 14500 down it is 1 or 2 in
		// 189 over all the cars from 50% down. The car rolls 2.7 degrees in the step steer at 100%.
		antiRoll: [17500, 14100],
		steering: {
			// A 5.4 m turning radius on a 2575 mm wheelbase turns the outer front wheel 28.5
			// degrees and the inner one 38.6; both wheels here turn by their mean. The steering's
			// 2.5 turns from lock to lock at 13.5:1 give the same 33 degrees a side.
			maxAngle: 34,
			speedReference: 15,
			steerSpeed: 4,
			returnSpeed: 6,
			counterSteerLock: 0.5,
		},
		// A road car with no wings
		downforce: 0,
		// Sized to Toyota's 226 km/h, reached in sixth at 6100 rpm. The body's own drag (about
		// 0.34 from its drag coefficient and frontal area) gave 242 km/h: nothing here stands for
		// the losses between the flywheel and the wheels, so the drag carries them.
		drag: 0.43,
		// Driven without traction control, as the other cars are. ABS stays.
		tractionControl: false,
		abs: true,
		absBrakeBias: 0.2,
		// A Torsen limited slip differential at the rear: torque sensing, no preload. Its bias
		// ratio is not published; a Torsen's is commonly 2 to 3, an acceleration lock of 0.33 to
		// 0.5. It has 30% under power (a bias ratio of 1.86) and 10% off it, as asked for. At
		// 10% the inside rear wheel spun at full throttle in first gear from 0.33 g of cornering
		// at 100% RWD, and at 20% from 0.65 g.
		drive: {
			frontLsd: 1.0,
			rearLsd: 1.0,
			centerLsd: 1.3,
			awdFront: 0.4,
			awdRearGrip: 0.985,
			rearLock: { preload: 0, acceleration: 0.3, deceleration: 0.1 },
		},
	},
	// The Honda Civic Type R of 1997 (EK9, five speed manual) from Honda's catalog figures:
	// 1.6 litre B16B with 160 N·m at 7500 rpm and 185 PS at 8200, redline 8400; the close ratio
	// gearbox and 4.4 final drive; 1050 kg; 2620 mm wheelbase and 1480 mm tracks on a 4180 mm
	// body; 195/55R15 tires; a 5.4 m turning radius; a helical limited slip differential;
	// front wheel drive. The figures quoted for it are 225 km/h and 6.6 s to 100 km/h. What the
	// catalog does not give (the weight split, the overhangs, springs, bars, the height of the
	// center of mass, brake balance) is taken from the GR86 and sized to this car, with 61% of
	// the weight on the front axle as FWD, which is usual for a transverse engine hatchback.
	// It is a front wheel drive car: as RWD or AWD it is a what-if. Its side grip is not the
	// real car's: it is set to 1.5 g, as the GR86's is.
	ek9: {
		title: 'Civic Type R EK9',
		blurb: 'Honda Civic Type R (EK9): 1050 kg, 185 PS at 8200 rpm, 195/55R15 tires, five speed manual.',
		color: 0xf2f2ee,
		// 4180 mm long, 1695 mm wide. The box is narrower than the body so the tires stand
		// outside it, as on the other cars.
		halfExtents: [0.65, 0.28, 2.09],
		mass: 1050,
		// 0.67 m above the road, as on the GR86 and for the same reason
		comHeight: 0.06,
		// The FWD layer moves the center of mass 0.15 m forward: together they put 61% of the
		// weight on the front axle. As RWD or AWD the car has 55% there.
		comForward: 0.083,
		// A 2620 mm wheelbase and 1480 mm tracks. The overhangs are not in the catalog: 835 mm
		// at the front and 725 mm at the rear, from the car's side view.
		layout: [0.74, -0.02, 1.255, -1.365],
		// 195/55R15 is 596 mm across unloaded, on a light 15 inch wheel
		wheelRadius: 0.298,
		wheelInertia: 0.6,
		// The GR86's brakes sized to this car's axle loads as FWD: the rear carries 39% of the
		// weight at rest and takes about 17% of the braking
		front: { width: 0.195, brake: 2100, frequency: 1.7 },
		// As on the GR86: the rear tires peak sooner than the fronts (9 degrees against 12) and
		// grip 10% harder fully sliding, so the tail comes back
		// They keep the GR86 tire's forward grip; the driven fronts have more (see `tire`).
		rear: {
			width: 0.195,
			brake: 430,
			frequency: 1.9,
			tire: { latPeakAngle: 9, latSlide: 1.573, longPeak: 0.86, longSlide: 0.79 },
		},
		handbrake: 1300,
		suspension: {
			minLength: 0.15,
			maxLength: 0.38,
			compressionDamping: 0.3,
			reboundDamping: 0.3,
			bumpStopRestitution: 0.4,
		},
		// The GR86's tire: a summer road tire with grip that rises as the contact patch slides
		// slower. To the side it is set to 1.5 g in the lateral test at 60 mph as FWD, not to the
		// real car, for which no skidpad figure was found. Forward, the front tires have 0.93
		// (0.77 on the GR86): with 0.86 the FWD car took 7.05 s to 100 km/h, with 0.93 it takes
		// 6.88 s against the 6.6 s quoted, and stops from 100 km/h in 33.2 m (35.2 m). No braking
		// figure was found for the car.
		tire: {
			peakSlip: 0.12,
			longPeak: 0.93,
			slideSlip: 0.4,
			longSlide: 0.855,
			latPeakAngle: 12,
			latPeak: 1.43,
			latSlideAngle: 25,
			latSlide: 1.43,
			rolling: 0.013,
			rounding: 1,
			slideSpeedGrip: 0.3,
			slideSpeedReference: 5,
		},
		// The published figures are what reaches the flywheel, and the engine's own friction
		// (angularDamping, 0.08: 63 N·m at 7500 rpm and 69 at 8200) comes off the curve below.
		// So the curve is 223 N·m at 7500 rpm, for 160 at the flywheel, and rises 2% to the
		// redline, for 158 N·m and 136 kW (185 PS) at 8200. Low down it has little, as the real
		// engine does before its cam changes over: about 138 N·m at 3000 rpm.
		engine: {
			maxTorque: 223,
			peakTorqueRpm: 7500,
			idleRpm: 900,
			maxRpm: 8400,
			inertia: 0.08,
			idleTorqueScale: 0.6,
			maxRpmTorqueScale: 1.02,
		},
		gears: [3.23, 2.105, 1.458, 1.107, 0.848],
		reverseRatio: 3.0,
		finalDrive: 4.4,
		// The engine shifts at 93% of the redline, as the other cars do. Second gear then ends at
		// 95 km/h, so 100 km/h takes two shifts. The real car reaches it in second, at 8240 rpm,
		// which is where most of the gap to its quoted 6.6 s is: shifting at 8000 rpm the model
		// took 0.35 s less.
		shiftUpRpm: 7550,
		shiftDownRpm: 3700,
		// A quick shift by hand, 0.25 s without drive
		shiftTime: 0.15,
		clutchReleaseTime: 0.1,
		revMatch: true,
		// The FWD layer takes a fifth off the front bar and adds three fifths to the rear one
		antiRoll: [22000, 11000],
		steering: {
			// A 5.4 m turning radius on a 2620 mm wheelbase turns the outer front wheel 29
			// degrees and the inner one 39; both wheels here turn by their mean
			maxAngle: 34,
			speedReference: 15,
			steerSpeed: 4,
			returnSpeed: 6,
			counterSteerLock: 0.5,
		},
		// A road car: its spoilers are not modelled
		downforce: 0,
		// Sized to the 225 km/h quoted for it, reached in fifth at 7630 rpm
		drag: 0.323,
		// Driven without traction control, as the other cars are. The real car has none. ABS stays.
		tractionControl: false,
		abs: true,
		absBrakeBias: 0.2,
		// A helical limited slip differential at the front: torque sensing, no preload, so the
		// clutch type limited slip with an acceleration lock alone, as on the GR86's rear axle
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
 * setting without it simulation steering. Set `assists.yawDamping` to 0 for that.
 */
export const realismLevels = {
	100: {
		title: '100% realistic',
		tireGrip: 1.0,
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
	},
	75: {
		title: '75% realistic',
		tireGrip: 1.15,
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
	},
	50: {
		title: '50% realistic',
		tireGrip: 1.3,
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
	},
	25: {
		title: '25% realistic',
		tireGrip: 1.45,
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
	},
	0: {
		title: 'Arcade',
		tireGrip: 1.6,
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
	const lock = level.differentialLock ?? 1;
	for (const diff of def.drivetrain.differentials) {
		diff.preloadTorque *= lock;
		diff.accelerationLock *= lock;
		diff.decelerationLock *= lock;
	}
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

/** Tunes a b3DefaultWheeledVehicleDef() in place: car, then drivetrain, then realism, then turbo */
export function applyWheeledVehiclePreset(def, car, realism, drive, turbo = 'none') {
	applyCar(def, wheeledVehicleCars[car]);
	drivetrainLayers[drive].apply(def, wheeledVehicleCars[car]);
	const level = realismLevels[realism];
	// A car can set its own rear side grip at a level (see the sports car)
	const rearGrip = wheeledVehicleCars[car].rearGrip?.[realism];
	applyRealism(def, rearGrip === undefined ? level : { ...level, rearGrip });
	if (turbo !== 'none') applyTurbo(def, turbo);
	return def;
}

export function buildWheeledVehiclePreset(b3, car, realism, drive, turbo = 'none') {
	return applyWheeledVehiclePreset(
		b3.b3DefaultWheeledVehicleDef(),
		car,
		realism,
		drive,
		turbo,
	);
}

export const wheeledVehiclePresetName = (car, realism, drive) =>
	`${car}-${realism}-${drive}`;

const matrixPresets = {};
for (const car of Object.keys(wheeledVehicleCars)) {
	for (const realism of Object.keys(realismLevels)) {
		for (const drive of Object.keys(drivetrainLayers)) {
			matrixPresets[wheeledVehiclePresetName(car, realism, drive)] = {
				title: `${wheeledVehicleCars[car].title}, ${drivetrainLayers[drive].title}, ${realismLevels[realism].title}`,
				halfExtents: wheeledVehicleCars[car].halfExtents,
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
