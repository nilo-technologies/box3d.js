// Reusable lil-gui panel for any b3WheeledVehicle. It reads the live settings from the vehicle and
// writes every change back through the b3WheeledVehicle_Set* setters, which apply on the next step.
// Wheels are edited per axle (consecutive wheel pairs) and angles are shown in degrees.

import type {
	Box3DModule,
	b3WheeledVehicleAntiRoll,
	b3WheeledVehicleAssists,
	b3WheeledVehicleChassis,
	b3WheeledVehicleDef,
	b3WheeledVehicleDrivetrain,
	b3WheeledVehicleEngine,
	b3WheeledVehicleId,
	b3WheeledVehicleSteering,
	b3WheeledVehicleTransmission,
	b3WheeledVehicleTurbo,
	b3WheeledVehicleWheelDef,
	WheeledVehicleStateBuffer,
	WheeledVehicleStateRecord,
	WheeledVehicleWheelRecord,
} from 'box3d.js';
import {
	findTurboType,
	makeWheeledVehicleTurbo,
	turboGain,
	turboTypes,
	type WheeledVehicleTurboName,
} from 'box3d.js/wheeled-vehicles';
import type GUI from 'lil-gui';

export type WheeledVehicleSettings = {
	/** Refresh the telemetry readout. Call after stepping. */
	update(): void;
	/** Restore the defaults passed to createWheeledVehicleSettings */
	reset(): void;
	/** Re-read the live settings after changing them outside the panel */
	sync(): void;
	/** Remove the panel, for example before destroying the vehicle */
	destroy(): void;
	/**
	 * Driver aids that act on the input rather than the vehicle, so the caller applies them.
	 * steeringLimit caps the steer angle at the front tires' peak grip (see vehicle-steering.ts).
	 * steeringSmooth eases the steer input toward the key or stick, so the car turns in gently.
	 * airLeveling turns the car in the air toward the ground it will land on (createAirLeveling
	 * in box3d.js/wheeled-vehicles), which acts on the chassis from outside the vehicle.
	 */
	aids: {
		steeringLimit: boolean;
		steeringSmooth: boolean;
		airLeveling: boolean;
	};
};

const toDeg = 180 / Math.PI;

// lil-gui edits plain number properties, so angles go through a degree proxy
function degreeProxy<T extends object>(target: T, keys: (keyof T)[]) {
	const proxy: Record<string, number> = {};
	for (const key of keys) {
		Object.defineProperty(proxy, key, {
			get: () => (target[key] as number) * toDeg,
			set: (value: number) => {
				(target as Record<keyof T, number>)[key] = value / toDeg;
			},
			enumerable: true,
		});
	}
	return proxy;
}

// Hover text for the panel, keyed by top level folder and then by the controller's property.
// The wording follows the field docs in box3d's include/box3d/vehicle.h.
const folderTips: Record<string, string> = {
	Chassis: 'Mass and balance of the car body',
	Suspension:
		'Springs, dampers and wheel settings, per axle. A change applies to both wheels of the axle.',
	Tires:
		'Tire grip curves, per axle. Grip rises with slip to a peak, then falls to a lower value once the tire slides.',
	'Anti-roll':
		'Bars that link the left and right wheels of an axle to reduce body roll',
	Engine:
		'Torque curve and inertia. Torque rises linearly from idle to the peak rpm, then falls to the max rpm.',
	Turbo:
		'Forced induction. Boost multiplies the torque curve by 1 + the summed stage gains, building with lag as the rpm and throttle rise. The pedal asks for a share of the fully boosted torque, so boost only builds near full pedal.',
	Transmission: 'Gearbox and clutch',
	Drivetrain:
		'Differentials: how engine torque is split between the driven wheels',
	Steering: 'Steering lock, speed and geometry',
	Assists: 'Driving aids and arcade shortcuts. Each one can be turned off.',
	Telemetry:
		'Live readout per wheel: load (kN), slip ratio, slip angle and suspension compression (0 extended, 1 at the bump stop). S marks a wheel the sticky tire is holding.',
};

const controllerTips: Record<string, Record<string, string>> = {
	Chassis: {
		mass: 'Chassis mass. The suspension keeps its ride frequency, so the springs stiffen with the mass each wheel carries.',
		autoCenterOfMass:
			'Puts the center of mass at the resting axle height. A lower center of mass is the most effective way to stop the car from flipping.',
		y: 'Moves the center of mass up (+) or down (-), in chassis space',
		z: 'Moves the center of mass forward (+) or back (-), in chassis space. Forward puts more weight on the front wheels.',
		maxSlopeAngle:
			'The wheels ignore ground steeper than this, so the car cannot drive up walls',
	},
	Suspension: {
		frequency:
			'Ride frequency of the spring against the mass on this wheel. Higher is stiffer: less roll and dive, a harsher ride.',
		compressionDamping:
			'Damping ratio while the spring compresses. Higher resists bumps and landings more.',
		reboundDamping:
			'Damping ratio while the spring extends. Higher stops the car bouncing after a bump.',
		minLength:
			'Length at full compression, where the bump stop engages. Measured from the attachment point to the wheel center.',
		maxLength:
			'Length at full extension. The difference from the min length is the suspension travel.',
		preload:
			'Extra spring length that lifts the car without changing the stiffness',
		enableBumpStop:
			'Hard stop at the min length, so hard landings cannot push the wheel through the chassis',
		bumpStopRestitution:
			'Share of the speed the chassis meets the bump stop with that the stop gives back. 0 means no bounce; below 1 m/s there is no bounce.',
		radius:
			'Wheel radius. A larger wheel turns the same torque into less force at the ground.',
		width: 'Wheel width, used by the cylinder ground probe',
		inertia:
			'Spin inertia of the wheel and brake disc. Lower spins up and locks more easily.',
		steerFactor:
			'Multiplier on the steer angle: 1 steers fully, 0 is fixed, negative steers the other way (rear steering)',
		maxBrakeTorque:
			'Brake torque at full brake. The front to rear balance is the brake bias.',
		maxHandBrakeTorque:
			'Brake torque at full handbrake. Usually rear wheels only.',
		angularDamping: 'Spin damping, a drag that slows a freely spinning wheel',
		castType:
			'How the wheel probes the ground. Cylinder matches the tire and does not fall into cracks, sphere uses the wheel radius, ray is a single ray through the wheel center and is the cheapest.',
	},
	Tires: {
		longitudinalPeakSlip:
			'Slip ratio where grip under throttle and braking peaks. Slip ratio is how much faster or slower the tire spins than the ground passes under it.',
		longitudinalPeakFriction:
			'Friction coefficient at peak grip under throttle and braking, scaled by the ground friction',
		longitudinalSlideSlip:
			'Slip ratio where the tire is fully spinning or locked',
		longitudinalSlideFriction:
			'Friction coefficient once the tire is fully spinning or locked. Lower than the peak, so wheelspin and locked brakes lose grip.',
		lateralPeakAngle:
			'Slip angle where cornering grip peaks. Slip angle is the angle between where the tire points and where it travels.',
		lateralPeakFriction: 'Friction coefficient at peak cornering grip',
		lateralSlideAngle: 'Slip angle where the tire is fully sliding sideways',
		lateralSlideFriction:
			'Cornering friction coefficient once fully sliding. Lower makes slides harder to catch.',
		rollingResistance:
			'Rolling resistance coefficient: a torque of coefficient x load x radius that slows the wheel',
		longitudinalRelaxationLength:
			'Distance the tire rolls for its slip to build up. Near rest a small wheelspin then takes a moment to break the tire loose, so pulling away is smoother. 0 measures slip instantly.',
		loadSensitivity:
			'How much less grip per newton a tire has as its load rises, as real tires do. With it, moving weight onto an axle (stiffer bars or springs, the center of mass) costs that axle grip: a stiffer front bar adds understeer, a stiffer rear bar oversteer. 0 makes grip proportional to the load, so the balance barely moves. Road tires are about 0.1-0.25.',
		referenceLoad:
			'Load at which the friction coefficients apply (N). 0 uses the static load on the wheel, so the car grips as set at rest and only the weight transfer changes it.',
		slideSpeedGrip:
			'Extra grip while the contact patch slides slowly over the road, as rubber has: 0.3 is 30% more with no sliding. A tire then grips harder in a hairpin than in a fast bend, and harder when it bites than when it spins or locks. 0 makes grip independent of the sliding speed.',
		slideSpeedReference:
			'The sliding speed at which half of the slide speed grip is left (m/s). Cornering at its limit a tire slides at the car speed times the sine of its slip angle; braking, at the car speed times its slip ratio.',
		speedGrip:
			'Grip against the speed of the car, whether the tire slides or not: -0.4 leaves a tire standing still 60% of its grip, and the friction values are then what it has at high speed. The cars of some racing games brake and corner harder the faster they go; this is that. Positive values do the opposite. 0 makes grip independent of the speed.',
		speedGripReference:
			'The speed at which half of the speed grip is left (m/s).',
		temperatureGrip:
			'Share of the grip a tire loses far from its best temperature, cold or overheated: 0.2 is up to 20% less. The tires start at the air temperature, warm with braking, cornering and wheelspin, and cool faster the faster the car goes; the HUD shows them while this is on. 0 makes grip independent of temperature.',
		optimalTemperature:
			'The temperature the tire grips best at (°C). The friction values above hold there.',
		temperatureRange:
			'How many degrees from the best temperature half of the temperature grip is lost. A small range is a tire that only works in a narrow window.',
		heatCapacity:
			'The heat it takes to warm the tire by one degree (J). Lower warms up, and overheats, sooner.',
		coolingRate:
			'The share of its heat above the air that the tire loses each second standing still. It is what a parked car cools by.',
		coolingSpeedRate:
			'How much faster the tire cools for each m/s of speed. Higher keeps a hard driven tire cooler.',
		curveRounding:
			'Shape of the grip curves. 0 is straight lines between their points. 1 is a smooth curve through the same points: grip builds faster from no slip and eases into the peak.',
	},
	'Anti-roll': {
		stiffness:
			'Pushes back when one wheel of the axle compresses more than the other, which reduces body roll. A stiffer front bar adds understeer, a stiffer rear bar adds oversteer.',
	},
	Engine: {
		maxTorque: 'Peak engine torque, before the gearbox multiplies it',
		peakTorqueRpm: 'Rpm where the engine makes its peak torque',
		idleTorqueScale: 'Fraction of the peak torque available at idle',
		maxRpmTorqueScale: 'Fraction of the peak torque available at the max rpm',
		idleRpm: 'Idle rpm. The engine never drops below it.',
		maxRpm: 'Rev limiter',
		inertia: 'Engine and flywheel inertia. Lower revs up and down faster.',
		angularDamping:
			'Internal engine friction. It is what slows the car when you lift off the throttle.',
	},
	Turbo: {
		type: 'Fits a turbo type from the presets. The peak torque with full boost stays the same, so this changes how the torque arrives, not how much there is.',
		gain: 'Torque added at full boost, as a fraction of the torque curve. 0.5 gives 1.5 times the torque. 0 turns the stage off.',
		spoolRpm: 'Rpm where this stage starts to build boost',
		fullBoostRpm: 'Rpm where this stage reaches full boost',
		spoolTime:
			'Turbo lag: time constant of the shaft spooling up at full throttle and the full boost rpm (s). It is longer below that rpm or at part throttle, shorter above it.',
		bleedTime:
			'Time constant of the shaft spinning down off throttle (s). The boost dumps at once, but a shaft still spinning brings it back when you open the throttle, so a longer time keeps more boost through shifts and short lifts.',
		instantFraction:
			'Share of the spool that arrives with no lag. 0 is an exhaust turbo, 1 a supercharger, in between an electric-assisted turbo.',
		parasiticTorque:
			'Torque the engine spends driving the compressor at full boost, as a belt driven supercharger does',
		antiLag:
			'Keeps the turbo spinning and the boost up off throttle and through shifts, as rally cars do. It still follows the rpm.',
	},
	Transmission: {
		automatic:
			'On: shifts by rpm, and holding reverse while stopped selects reverse. Off: shift with Q and E.',
		gearCount: 'Number of forward gears in use',
		finalDrive:
			'Ratio applied on top of every gear. Higher accelerates harder but reaches the rev limit at a lower speed.',
		reverseRatio: 'Reverse gear ratio',
		shiftUpRpm: 'Rpm where the automatic gearbox shifts up',
		shiftDownRpm: 'Rpm where the automatic gearbox shifts down',
		shiftTime:
			'Time the clutch stays open and the throttle is cut during a shift',
		clutchReleaseTime: 'Time for the clutch to engage again after a shift',
		revMatch:
			'Shifts as a driver does: the revs go to the next gear while the clutch is open, then the throttle comes back in with the clutch. Off, the throttle returns on an open clutch and the revs flare.',
		shiftLatency:
			'Minimum time between automatic shifts, so the gearbox does not hunt between gears',
		clutchStrength:
			'How strongly the clutch couples the engine to the wheels. Lower lets the clutch slip more.',
		ratio:
			'Ratio of this forward gear. Higher multiplies torque more but reaches the rev limit at a lower speed.',
	},
	Drivetrain: {
		torqueRatio:
			'Share of the engine torque this differential receives. The shares of all differentials should add up to 1.',
		leftRightSplit:
			"Share of this differential's torque sent to the left wheel. 0.5 is even.",
		limitedSlipRatio:
			'Wheel speed ratio this differential allows before torque moves to the slower wheel. 1 or less is an open differential.',
		centerLimitedSlipRatio:
			'Limited slip between the differentials, for example front and rear. 1 or less is open.',
		preloadTorque:
			'Clutch type limited slip: the torque that holds the two wheels together with no torque going through the differential, in N·m. The locking torque is the most the torques on the two wheels can differ by.',
		acceleration:
			'Limited slip under power (accelerationLock), in percent: the locking torque as a share of the drive torque. 30% lets the wheel with grip have up to 65% of the drive, 50% up to 75%, 100% locks the wheels together under power.',
		deceleration:
			'Limited slip off the throttle (decelerationLock), in percent: the locking torque as a share of the engine braking. Steadies the car when the throttle is lifted in a corner.',
	},
	Steering: {
		maxAngle: 'Steer angle at full lock, when stopped',
		speedReference:
			'Speed where the steer angle is halved. It falls off with speed squared. 0 keeps full lock at any speed.',
		steerSpeed: 'How fast the wheels turn toward a larger angle (rad/s)',
		returnSpeed: 'How fast the wheels turn back to center (rad/s)',
		counterSteerLock:
			'Extra lock while steering into a slide, as a share of the slide angle. At 1, full opposite lock points the wheels where the car is going.',
		ackermann:
			'0 turns both front wheels by the same angle. 1 is full Ackermann geometry, where the inside wheel turns more to follow a tighter circle.',
		steeringLimit:
			'Driver aid: caps the steer angle where the front tires grip best, so full lock at speed corners at the limit instead of sliding the tires',
		steeringSmooth:
			'Driver aid: eases the steer input toward the key or stick over about 0.25 s (0.1 s letting go), so a key press turns the car in gently instead of throwing it into the corner. Off, the wheels follow the key at once.',
	},
	Assists: {
		tractionControl:
			'Limits the throttle so no driven wheel gets more torque than its tire can transmit. On rear wheels it also leaves grip for cornering, so full throttle mid corner does not spin the car.',
		abs: 'Caps the brake torque at what the tire can transmit, leaving room for cornering, so the wheels do not lock and the car still steers while braking in a turn. It also caps engine braking on the driven wheels.',
		absBrakeBias:
			'How much of the side grip ABS keeps free for steering goes to the brake instead. 0 steers best and slows least while braking in a turn; from about 0.3 up the tire itself sets the split.',
		brakeSteerGrip:
			'Extra grip on all four tires while braking with the front wheels cornering (0.1 is 10% more). Fades in and out over 0.2 s. Nothing in a straight line or off the brake.',
		launchControl:
			'Pulling away from a stop, holds the driven tires at their peak slip, so full throttle neither spins them nor wastes grip. Ends when you lift or the tires grip at full throttle. Works with traction control off.',
		stickyTire:
			'Holds the car still at low speed with no throttle, for example when parked on a slope',
		counterSteer:
			'Steers into a rear slide automatically, as a fraction of the slide angle',
		driftGripScale:
			'Sideways grip of handbraked wheels at full handbrake. Below 1 makes handbrake drifts easy.',
		rollInfluence:
			'Moves where cornering forces act toward the center of mass height. 0 is physical, 1 removes all body roll from cornering.',
		downforce:
			'Downforce coefficient: force = downforce x speed squared. Adds grip at speed.',
		drag: 'Air drag coefficient: force = drag x speed squared. Limits the top speed.',
		airControl:
			'Rotation from driver input while all wheels are in the air (rad/s squared)',
		airAngularDamping: 'Damps spinning while all wheels are in the air (1/s)',
		airLeveling:
			'Driver aid: turns the car in the air toward the ground it will land on, with a pull of 12 times its air control (none without air control). Without it, the throttle held through a jump lands the car on its nose.',
		selfRighting:
			'Roll only torque that turns the car back onto its wheels while partly grounded, or when stuck on its side or roof',
		yawDamping:
			'Steering aid: resists sudden changes of the yaw rate and leaves a steady turn alone (1/s). The car turns in a little later and swings less when the steering is thrown from lock to lock. 0 is off, as a simulation steering setting would have it.',
		yawDampingTime:
			"How long a yaw rate takes to count as the car's own, so that yaw damping stops resisting it (s)",
		yawAccelerationLimit:
			'Steering aid: the most the yaw rate may change in a second (rad/s²). Unlike yaw damping it never pulls a rotation back, so a swing from lock to lock or a pendulum turn keeps its momentum; the car only rotates more gradually. 0 is off.',
		yawAccelerationLimitSpeed:
			'The speed above which the yaw acceleration limit holds in full (m/s). Below it the limit is multiplied by (this speed / the speed)², four times as large at half of it.',
		maxTiltAngle:
			'Stops the car tilting further than this from upright. 0 turns it off.',
		stickySpeed: 'Speed below which the sticky tire engages (m/s)',
		stickyTime:
			'How long the car must stay below the sticky speed before the sticky tire engages (s)',
	},
};

const rootTips: Record<string, string> = {
	reset: 'Restores every setting to the preset the example started with',
};

// Sets the browser tooltip (the title attribute) on every folder and controller that has one
function applyTips(root: GUI): void {
	for (const folder of root.foldersRecursive()) {
		const text = folderTips[folder._title];
		if (text) folder.$title.title = text;
	}
	for (const c of root.controllersRecursive()) {
		let top = c.parent;
		while (top !== root && top.parent !== root) top = top.parent;
		const text =
			top === root
				? rootTips[c.property]
				: controllerTips[top._title]?.[c.property];
		if (text) c.domElement.title = text;
	}
}

/**
 * The boost as a gauge reads it: the share of full boost, and the pressure in bar. An engine's
 * torque goes with its manifold's absolute pressure, so `boost` (the torque added, as a fraction
 * of the curve) is about the gauge pressure in atmospheres.
 */
export function formatBoost(boost: number, fullBoost: number): string {
	const share = fullBoost > 0 ? boost / fullBoost : 0;
	return `${(share * 100).toFixed(0)}% (${(boost * 1.013).toFixed(2)} bar)`;
}

/**
 * How the panel reads and writes a wheel. By default straight from the vehicle; a car whose tires
 * follow the ground (createGroundHandling in box3d.js/wheeled-vehicles) passes its getWheel and
 * setWheel, so the panel edits the car's own wheels and the ground's changes stay on top.
 */
export type WheeledVehicleWheelAccess = {
	getWheel(index: number): b3WheeledVehicleWheelDef;
	setWheel(index: number, wheel: b3WheeledVehicleWheelDef): void;
};

export function createWheeledVehicleSettings(
	gui: GUI,
	b3: Box3DModule,
	vehicle: b3WheeledVehicleId,
	defaults: b3WheeledVehicleDef,
	stateBuffer: WheeledVehicleStateBuffer,
	wheelAccess: WheeledVehicleWheelAccess = {
		getWheel: (i) => b3.b3WheeledVehicle_GetWheel(vehicle, i),
		setWheel: (i, wheel) => b3.b3WheeledVehicle_SetWheel(vehicle, i, wheel),
	},
): WheeledVehicleSettings {
	const root = gui.addFolder('Vehicle');
	const wheelCount = b3.b3WheeledVehicle_GetWheelCount(vehicle);

	const chassis: b3WheeledVehicleChassis =
		b3.b3WheeledVehicle_GetChassis(vehicle);
	const engine: b3WheeledVehicleEngine = b3.b3WheeledVehicle_GetEngine(vehicle);
	const turbo: b3WheeledVehicleTurbo = b3.b3WheeledVehicle_GetTurbo(vehicle);
	const transmission: b3WheeledVehicleTransmission =
		b3.b3WheeledVehicle_GetTransmission(vehicle);
	const drivetrain: b3WheeledVehicleDrivetrain =
		b3.b3WheeledVehicle_GetDrivetrain(vehicle);
	const antiRoll: b3WheeledVehicleAntiRoll =
		b3.b3WheeledVehicle_GetAntiRoll(vehicle);
	const steering: b3WheeledVehicleSteering =
		b3.b3WheeledVehicle_GetSteering(vehicle);
	const assists: b3WheeledVehicleAssists =
		b3.b3WheeledVehicle_GetAssists(vehicle);
	const wheels: b3WheeledVehicleWheelDef[] = [];
	for (let i = 0; i < wheelCount; i++) wheels.push(wheelAccess.getWheel(i));

	const applyChassis = () => b3.b3WheeledVehicle_SetChassis(vehicle, chassis);
	const applyEngine = () => b3.b3WheeledVehicle_SetEngine(vehicle, engine);
	const applyTurbo = () => b3.b3WheeledVehicle_SetTurbo(vehicle, turbo);
	const applyTransmission = () =>
		b3.b3WheeledVehicle_SetTransmission(vehicle, transmission);
	const applyDrivetrain = () =>
		b3.b3WheeledVehicle_SetDrivetrain(vehicle, drivetrain);
	const applyAntiRoll = () =>
		b3.b3WheeledVehicle_SetAntiRoll(vehicle, antiRoll);
	const applySteering = () =>
		b3.b3WheeledVehicle_SetSteering(vehicle, steering);
	const applyAssists = () => b3.b3WheeledVehicle_SetAssists(vehicle, assists);

	// Axle proxies: editing one value writes it to both wheels of the axle. Each proxy reads
	// from the axle's first wheel so it stays in sync after a reset.
	type AxleField = {
		get(w: b3WheeledVehicleWheelDef): number | boolean;
		set(w: b3WheeledVehicleWheelDef, v: never): void;
	};
	function axleProxy(
		first: number,
		count: number,
		fields: Record<string, AxleField>,
	) {
		const proxy: Record<string, number | boolean> = {};
		for (const [name, field] of Object.entries(fields)) {
			Object.defineProperty(proxy, name, {
				get: () => field.get(wheels[first]),
				set: (value: never) => {
					for (let i = first; i < first + count; i++) {
						field.set(wheels[i], value);
						wheelAccess.setWheel(i, wheels[i]);
					}
				},
				enumerable: true,
			});
		}
		return proxy;
	}
	const wheelField = (key: keyof b3WheeledVehicleWheelDef): AxleField => ({
		get: (w) => w[key] as number,
		set: (w, v) => {
			(w as Record<string, unknown>)[key] = v;
		},
	});
	const suspensionField = (
		key: keyof b3WheeledVehicleWheelDef['suspension'],
		scale = 1,
	): AxleField => ({
		get: (w) =>
			typeof w.suspension[key] === 'boolean'
				? w.suspension[key]
				: (w.suspension[key] as number) * scale,
		set: (w, v: number | boolean) => {
			(w.suspension as Record<string, unknown>)[key] =
				typeof v === 'boolean' ? v : v / scale;
		},
	});
	const tireField = (
		key: keyof b3WheeledVehicleWheelDef['tire'],
		scale = 1,
	): AxleField => ({
		// A wheel read back from the vehicle has every field; only one going in may leave some out
		get: (w) => (w.tire[key] ?? 0) * scale,
		set: (w, v: number) => {
			w.tire[key] = v / scale;
		},
	});

	const axles: { name: string; first: number; count: number }[] = [];
	for (let i = 0; i < wheelCount; i += 2) {
		const count = Math.min(2, wheelCount - i);
		const name =
			wheelCount === 4 ? (i === 0 ? 'front' : 'rear') : `axle ${i / 2 + 1}`;
		axles.push({ name, first: i, count });
	}

	// ---- Chassis
	const chassisFolder = root.addFolder('Chassis').close();
	chassisFolder
		.add(chassis, 'mass', 300, 5000, 10)
		.name('mass (kg)')
		.onChange(applyChassis);
	chassisFolder
		.add(chassis, 'autoCenterOfMass')
		.name('auto center of mass')
		.onChange(applyChassis);
	const com = {
		get y() {
			return chassis.centerOfMassOffset[1];
		},
		set y(v: number) {
			chassis.centerOfMassOffset[1] = v;
		},
		get z() {
			return chassis.centerOfMassOffset[2];
		},
		set z(v: number) {
			chassis.centerOfMassOffset[2] = v;
		},
	};
	chassisFolder
		.add(com, 'y', -1, 1, 0.01)
		.name('com offset y')
		.onChange(applyChassis);
	chassisFolder
		.add(com, 'z', -1.5, 1.5, 0.01)
		.name('com offset z')
		.onChange(applyChassis);
	const chassisDeg = degreeProxy(chassis, ['maxSlopeAngle']);
	chassisFolder
		.add(chassisDeg, 'maxSlopeAngle', 10, 90, 1)
		.name('max slope (°)')
		.onChange(applyChassis);

	// ---- Suspension and wheels, per axle
	const suspensionFolder = root.addFolder('Suspension').close();
	const tiresFolder = root.addFolder('Tires').close();
	const castTypes = {
		cylinder: b3.b3WheeledVehicleCastType.b3_wheeledVehicleCastCylinder.value,
		sphere: b3.b3WheeledVehicleCastType.b3_wheeledVehicleCastSphere.value,
		ray: b3.b3WheeledVehicleCastType.b3_wheeledVehicleCastRay.value,
	};
	const castTypeByValue = [
		b3.b3WheeledVehicleCastType.b3_wheeledVehicleCastCylinder,
		b3.b3WheeledVehicleCastType.b3_wheeledVehicleCastSphere,
		b3.b3WheeledVehicleCastType.b3_wheeledVehicleCastRay,
	];
	for (const { name, first, count } of axles) {
		const s = suspensionFolder.addFolder(name);
		const p = axleProxy(first, count, {
			frequency: suspensionField('frequency'),
			compressionDamping: suspensionField('compressionDamping'),
			reboundDamping: suspensionField('reboundDamping'),
			minLength: suspensionField('minLength'),
			maxLength: suspensionField('maxLength'),
			preload: suspensionField('preload'),
			enableBumpStop: suspensionField('enableBumpStop'),
			bumpStopRestitution: suspensionField('bumpStopRestitution'),
			radius: wheelField('radius'),
			width: wheelField('width'),
			inertia: wheelField('inertia'),
			steerFactor: wheelField('steerFactor'),
			maxBrakeTorque: wheelField('maxBrakeTorque'),
			maxHandBrakeTorque: wheelField('maxHandBrakeTorque'),
			angularDamping: wheelField('angularDamping'),
			castType: {
				get: (w) => w.castType.value,
				set: (w, v: number) => {
					w.castType = castTypeByValue[v];
				},
			},
		});
		s.add(p, 'frequency', 0.5, 4, 0.05).name('frequency (Hz)');
		s.add(p, 'compressionDamping', 0, 2, 0.01).name('bump damping');
		s.add(p, 'reboundDamping', 0, 2, 0.01).name('rebound damping');
		s.add(p, 'minLength', 0, 1, 0.01).name('min length (m)');
		s.add(p, 'maxLength', 0.05, 1.2, 0.01).name('max length (m)');
		s.add(p, 'preload', 0, 0.3, 0.005).name('preload (m)');
		s.add(p, 'enableBumpStop').name('bump stop');
		s.add(p, 'bumpStopRestitution', 0, 1, 0.05).name('bump stop bounce');
		s.add(p, 'radius', 0.15, 0.8, 0.01).name('wheel radius (m)');
		s.add(p, 'width', 0.05, 0.6, 0.01).name('wheel width (m)');
		s.add(p, 'inertia', 0.1, 10, 0.1).name('wheel inertia');
		s.add(p, 'steerFactor', -1, 1, 0.05).name('steer factor');
		s.add(p, 'maxBrakeTorque', 0, 6000, 50).name('brake (N·m)');
		s.add(p, 'maxHandBrakeTorque', 0, 8000, 50).name('handbrake (N·m)');
		s.add(p, 'angularDamping', 0, 5, 0.05).name('spin damping');
		s.add(p, 'castType', castTypes).name('ground probe');

		const t = tiresFolder.addFolder(name);
		const q = axleProxy(first, count, {
			longitudinalPeakSlip: tireField('longitudinalPeakSlip'),
			longitudinalPeakFriction: tireField('longitudinalPeakFriction'),
			longitudinalSlideSlip: tireField('longitudinalSlideSlip'),
			longitudinalSlideFriction: tireField('longitudinalSlideFriction'),
			lateralPeakAngle: tireField('lateralPeakAngle', toDeg),
			lateralPeakFriction: tireField('lateralPeakFriction'),
			lateralSlideAngle: tireField('lateralSlideAngle', toDeg),
			lateralSlideFriction: tireField('lateralSlideFriction'),
			rollingResistance: tireField('rollingResistance'),
			longitudinalRelaxationLength: tireField('longitudinalRelaxationLength'),
			loadSensitivity: tireField('loadSensitivity'),
			referenceLoad: tireField('referenceLoad'),
			slideSpeedGrip: tireField('slideSpeedGrip'),
			slideSpeedReference: tireField('slideSpeedReference'),
			speedGrip: tireField('speedGrip'),
			speedGripReference: tireField('speedGripReference'),
			temperatureGrip: tireField('temperatureGrip'),
			optimalTemperature: tireField('optimalTemperature'),
			temperatureRange: tireField('temperatureRange'),
			heatCapacity: tireField('heatCapacity'),
			coolingRate: tireField('coolingRate'),
			coolingSpeedRate: tireField('coolingSpeedRate'),
			curveRounding: tireField('curveRounding'),
		});
		t.add(q, 'longitudinalPeakSlip', 0.02, 0.5, 0.01).name('long. peak slip');
		t.add(q, 'longitudinalPeakFriction', 0.1, 3, 0.01).name('long. peak μ');
		t.add(q, 'longitudinalSlideSlip', 0.05, 2, 0.01).name('long. slide slip');
		t.add(q, 'longitudinalSlideFriction', 0.1, 3, 0.01).name('long. slide μ');
		t.add(q, 'lateralPeakAngle', 1, 30, 0.5).name('lat. peak angle (°)');
		t.add(q, 'lateralPeakFriction', 0.1, 3, 0.01).name('lat. peak μ');
		t.add(q, 'lateralSlideAngle', 2, 60, 0.5).name('lat. slide angle (°)');
		t.add(q, 'lateralSlideFriction', 0.1, 3, 0.01).name('lat. slide μ');
		t.add(q, 'rollingResistance', 0, 0.1, 0.001).name('rolling resistance');
		t.add(q, 'longitudinalRelaxationLength', 0, 2, 0.01).name(
			'slip build-up (m, 0 off)',
		);
		t.add(q, 'loadSensitivity', 0, 0.5, 0.01).name('load sensitivity');
		t.add(q, 'referenceLoad', 0, 10000, 50).name(
			'reference load (N, 0 static)',
		);
		t.add(q, 'slideSpeedGrip', 0, 1, 0.01).name('slide speed grip');
		t.add(q, 'slideSpeedReference', 0.5, 20, 0.1).name('slide speed ref.');
		t.add(q, 'speedGrip', -0.9, 1, 0.01).name('speed grip');
		t.add(q, 'speedGripReference', 1, 60, 0.5).name('speed grip ref. (m/s)');
		t.add(q, 'temperatureGrip', 0, 0.5, 0.01).name('temperature grip');
		t.add(q, 'optimalTemperature', 20, 150, 1).name('best temperature (°C)');
		t.add(q, 'temperatureRange', 10, 150, 1).name('temperature range (°C)');
		t.add(q, 'heatCapacity', 500, 30000, 100).name('heat capacity (J/°C)');
		t.add(q, 'coolingRate', 0, 0.05, 0.0005).name('cooling at rest');
		t.add(q, 'coolingSpeedRate', 0, 0.005, 0.0001).name('cooling with speed');
		t.add(q, 'curveRounding', 0, 1, 0.05).name('curve rounding');
	}

	// ---- Anti-roll bars
	const antiRollFolder = root.addFolder('Anti-roll').close();
	for (let i = 0; i < antiRoll.barCount; i++) {
		const bar = {
			get stiffness() {
				return antiRoll.bars[i].stiffness;
			},
			set stiffness(v: number) {
				antiRoll.bars[i].stiffness = v;
			},
		};
		const label =
			antiRoll.barCount === 2 ? (i === 0 ? 'front' : 'rear') : `bar ${i + 1}`;
		antiRollFolder
			.add(bar, 'stiffness', 0, 80000, 500)
			.name(`${label} (N/m)`)
			.onChange(applyAntiRoll);
	}

	// ---- Engine
	const engineFolder = root.addFolder('Engine').close();
	engineFolder
		.add(engine, 'maxTorque', 0, 1500, 5)
		.name('peak torque (N·m)')
		.onChange(applyEngine);
	engineFolder
		.add(engine, 'peakTorqueRpm', 1000, 9000, 50)
		.name('peak torque rpm')
		.onChange(applyEngine);
	engineFolder
		.add(engine, 'idleTorqueScale', 0, 1, 0.01)
		.name('idle torque scale')
		.onChange(applyEngine);
	engineFolder
		.add(engine, 'maxRpmTorqueScale', 0, 1, 0.01)
		.name('redline torque scale')
		.onChange(applyEngine);
	engineFolder
		.add(engine, 'idleRpm', 300, 2000, 10)
		.name('idle rpm')
		.onChange(applyEngine);
	engineFolder
		.add(engine, 'maxRpm', 2000, 12000, 50)
		.name('max rpm')
		.onChange(applyEngine);
	engineFolder
		.add(engine, 'inertia', 0.05, 2, 0.01)
		.name('inertia')
		.onChange(applyEngine);
	engineFolder
		.add(engine, 'angularDamping', 0, 1, 0.01)
		.name('engine braking')
		.onChange(applyEngine);

	// ---- Turbo
	const turboFolder = root.addFolder('Turbo').close();
	// The dropdown names the type the live turbo matches, or Custom
	const turboTypeOf = () =>
		findTurboType(turbo, engine.maxRpm, engine.maxTorque) ?? 'custom';
	const turboChoice: { type: WheeledVehicleTurboName | 'custom' } = {
		type: turboTypeOf(),
	};
	const turboOptions: Record<string, string> = { Custom: 'custom' };
	for (const [key, t] of Object.entries(turboTypes))
		turboOptions[t.title] = key;
	turboFolder
		.add(turboChoice, 'type', turboOptions)
		.onChange((type: WheeledVehicleTurboName | 'custom') => {
			if (type === 'custom') return;
			// Keep the rated torque: the peak with full boost
			const rated = engine.maxTorque * (1 + turboGain(turbo));
			copyInto(
				turbo as unknown as Record<string, unknown>,
				makeWheeledVehicleTurbo(
					type,
					engine.maxRpm,
					rated,
				) as unknown as Record<string, unknown>,
			);
			engine.maxTorque = rated / (1 + turboGain(turbo));
			applyEngine();
			applyTurbo();
			for (const c of root.controllersRecursive()) c.updateDisplay();
		});
	// Hand edits no longer match a type
	const editTurbo = () => {
		turboChoice.type = 'custom';
		applyTurbo();
		for (const c of turboFolder.controllersRecursive()) c.updateDisplay();
	};
	for (let i = 0; i < turbo.stages.length; i++) {
		const stage = turbo.stages[i];
		const f = turboFolder.addFolder(`stage ${i + 1}`);
		f.add(stage, 'gain', 0, 2, 0.01).onChange(editTurbo);
		f.add(stage, 'spoolRpm', 0, 12000, 50)
			.name('spool rpm')
			.onChange(editTurbo);
		f.add(stage, 'fullBoostRpm', 0, 12000, 50)
			.name('full boost rpm')
			.onChange(editTurbo);
		f.add(stage, 'spoolTime', 0, 3, 0.01)
			.name('spool time (s)')
			.onChange(editTurbo);
		f.add(stage, 'bleedTime', 0, 1, 0.01)
			.name('bleed time (s)')
			.onChange(editTurbo);
	}
	turboFolder
		.add(turbo, 'instantFraction', 0, 1, 0.01)
		.name('instant fraction')
		.onChange(editTurbo);
	turboFolder
		.add(turbo, 'parasiticTorque', 0, 200, 1)
		.name('parasitic torque (N·m)')
		.onChange(editTurbo);
	turboFolder.add(turbo, 'antiLag').name('anti-lag').onChange(editTurbo);

	// ---- Transmission
	const transmissionFolder = root.addFolder('Transmission').close();
	const mode = {
		get automatic() {
			return (
				transmission.mode.value ===
				b3.b3WheeledVehicleTransmissionMode.b3_wheeledVehicleTransmissionAuto
					.value
			);
		},
		set automatic(v: boolean) {
			transmission.mode = v
				? b3.b3WheeledVehicleTransmissionMode.b3_wheeledVehicleTransmissionAuto
				: b3.b3WheeledVehicleTransmissionMode
						.b3_wheeledVehicleTransmissionManual;
		},
	};
	transmissionFolder.add(mode, 'automatic').onChange(applyTransmission);
	// The presets leave the ratios of unused gears at 0, and a gear with no ratio transmits no
	// torque. Give every newly enabled gear a ratio a little shorter than the one below it.
	const ratioControllers: { updateDisplay(): unknown }[] = [];
	const fillGearRatios = () => {
		const ratios = transmission.gearRatios;
		for (let i = 1; i < transmission.gearCount; i++) {
			if (ratios[i] <= 0) ratios[i] = Math.max(ratios[i - 1] * 0.8, 0.3);
		}
		for (const c of ratioControllers) c.updateDisplay();
	};
	transmissionFolder
		.add(transmission, 'gearCount', 1, 8, 1)
		.name('gears')
		.onChange(() => {
			fillGearRatios();
			applyTransmission();
		});
	transmissionFolder
		.add(transmission, 'finalDrive', 1, 8, 0.05)
		.name('final drive')
		.onChange(applyTransmission);
	transmissionFolder
		.add(transmission, 'reverseRatio', 0.5, 6, 0.05)
		.name('reverse ratio')
		.onChange(applyTransmission);
	transmissionFolder
		.add(transmission, 'shiftUpRpm', 1000, 12000, 50)
		.name('upshift rpm')
		.onChange(applyTransmission);
	transmissionFolder
		.add(transmission, 'shiftDownRpm', 500, 8000, 50)
		.name('downshift rpm')
		.onChange(applyTransmission);
	transmissionFolder
		.add(transmission, 'shiftTime', 0, 1, 0.01)
		.name('shift time (s)')
		.onChange(applyTransmission);
	transmissionFolder
		.add(transmission, 'clutchReleaseTime', 0, 1, 0.01)
		.name('clutch release (s)')
		.onChange(applyTransmission);
	transmissionFolder
		.add(transmission, 'revMatch')
		.name('rev match')
		.onChange(applyTransmission);
	transmissionFolder
		.add(transmission, 'shiftLatency', 0, 2, 0.05)
		.name('shift latency (s)')
		.onChange(applyTransmission);
	transmissionFolder
		.add(transmission, 'clutchStrength', 1, 50, 0.5)
		.name('clutch strength')
		.onChange(applyTransmission);
	const ratiosFolder = transmissionFolder.addFolder('Gear ratios').close();
	for (let i = 0; i < transmission.gearRatios.length; i++) {
		const gear = {
			get ratio() {
				return transmission.gearRatios[i];
			},
			set ratio(v: number) {
				transmission.gearRatios[i] = v;
			},
		};
		ratioControllers.push(
			ratiosFolder
				.add(gear, 'ratio', 0.3, 6, 0.01)
				.name(`gear ${i + 1}`)
				.onChange(applyTransmission),
		);
	}

	// ---- Drivetrain
	const drivetrainFolder = root.addFolder('Drivetrain').close();
	const wheelNames =
		wheelCount === 4 ? ['FL', 'FR', 'RL', 'RR'] : wheels.map((_, i) => `W${i}`);
	for (let i = 0; i < drivetrain.differentialCount; i++) {
		const d = drivetrain.differentials[i];
		const diff = {
			get torqueRatio() {
				return drivetrain.differentials[i].torqueRatio;
			},
			set torqueRatio(v: number) {
				drivetrain.differentials[i].torqueRatio = v;
			},
			get leftRightSplit() {
				return drivetrain.differentials[i].leftRightSplit;
			},
			set leftRightSplit(v: number) {
				drivetrain.differentials[i].leftRightSplit = v;
			},
			get limitedSlipRatio() {
				return drivetrain.differentials[i].limitedSlipRatio;
			},
			set limitedSlipRatio(v: number) {
				drivetrain.differentials[i].limitedSlipRatio = v;
			},
			get preloadTorque() {
				return drivetrain.differentials[i].preloadTorque ?? 0;
			},
			set preloadTorque(v: number) {
				drivetrain.differentials[i].preloadTorque = v;
			},
			// In percent, as a tuning menu shows them
			get acceleration() {
				return Math.round(
					(drivetrain.differentials[i].accelerationLock ?? 0) * 100,
				);
			},
			set acceleration(v: number) {
				drivetrain.differentials[i].accelerationLock = v / 100;
			},
			get deceleration() {
				return Math.round(
					(drivetrain.differentials[i].decelerationLock ?? 0) * 100,
				);
			},
			set deceleration(v: number) {
				drivetrain.differentials[i].decelerationLock = v / 100;
			},
		};
		const f = drivetrainFolder.addFolder(
			`diff ${wheelNames[d.leftWheel] ?? '-'}/${wheelNames[d.rightWheel] ?? '-'}`,
		);
		f.add(diff, 'torqueRatio', 0, 1, 0.01)
			.name('torque share')
			.onChange(applyDrivetrain);
		f.add(diff, 'leftRightSplit', 0, 1, 0.01)
			.name('left/right split')
			.onChange(applyDrivetrain);
		f.add(diff, 'limitedSlipRatio', 1, 4, 0.05)
			.name('limited slip')
			.onChange(applyDrivetrain);
		f.add(diff, 'preloadTorque', 0, 400, 5)
			.name('lock preload')
			.onChange(applyDrivetrain);
		f.add(diff, 'acceleration', 0, 100, 1)
			.name('acceleration (%)')
			.onChange(applyDrivetrain);
		f.add(diff, 'deceleration', 0, 100, 1)
			.name('deceleration (%)')
			.onChange(applyDrivetrain);
	}
	if (drivetrain.differentialCount > 1) {
		drivetrainFolder
			.add(drivetrain, 'centerLimitedSlipRatio', 1, 4, 0.05)
			.name('center limited slip')
			.onChange(applyDrivetrain);
	}

	// ---- Steering
	const steeringFolder = root.addFolder('Steering').close();
	const steeringDeg = degreeProxy(steering, ['maxAngle']);
	steeringFolder
		.add(steeringDeg, 'maxAngle', 5, 60, 0.5)
		.name('max angle (°)')
		.onChange(applySteering);
	steeringFolder
		.add(steering, 'speedReference', 0, 60, 0.5)
		.name('speed falloff (m/s)')
		.onChange(applySteering);
	steeringFolder
		.add(steering, 'steerSpeed', 0.5, 20, 0.1)
		.name('steer speed')
		.onChange(applySteering);
	steeringFolder
		.add(steering, 'returnSpeed', 0.5, 20, 0.1)
		.name('return speed')
		.onChange(applySteering);
	steeringFolder.add(steering, 'ackermann', 0, 1, 0.01).onChange(applySteering);
	steeringFolder
		.add(steering, 'counterSteerLock', 0, 1, 0.05)
		.name('counter steer lock')
		.onChange(applySteering);
	const aids = { steeringLimit: true, steeringSmooth: true, airLeveling: true };
	steeringFolder.add(aids, 'steeringLimit').name('grip limit');
	steeringFolder.add(aids, 'steeringSmooth').name('smooth turn-in');

	// ---- Assists
	const assistsFolder = root.addFolder('Assists').close();
	assistsFolder
		.add(assists, 'tractionControl')
		.name('traction control')
		.onChange(applyAssists);
	assistsFolder.add(assists, 'abs').name('ABS').onChange(applyAssists);
	assistsFolder
		.add(assists, 'absBrakeBias', 0, 1, 0.05)
		.name('ABS brake bias')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'brakeSteerGrip', 0, 1, 0.01)
		.name('brake + steer grip')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'launchControl')
		.name('launch control')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'stickyTire')
		.name('sticky tire')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'counterSteer', 0, 1, 0.01)
		.name('counter steer')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'driftGripScale', 0.1, 1, 0.01)
		.name('handbrake grip')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'rollInfluence', 0, 1, 0.01)
		.name('roll influence')
		.onChange(applyAssists);
	assistsFolder.add(assists, 'downforce', 0, 10, 0.1).onChange(applyAssists);
	assistsFolder.add(assists, 'drag', 0, 5, 0.05).onChange(applyAssists);
	assistsFolder
		.add(assists, 'airControl', 0, 10, 0.1)
		.name('air control')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'airAngularDamping', 0, 10, 0.1)
		.name('air damping')
		.onChange(applyAssists);
	assistsFolder.add(aids, 'airLeveling').name('air leveling');
	assistsFolder
		.add(assists, 'selfRighting', 0, 20, 0.1)
		.name('self righting')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'yawDamping', 0, 20, 0.5)
		.name('yaw damping')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'yawDampingTime', 0.05, 1, 0.05)
		.name('yaw damping time')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'yawAccelerationLimit', 0, 10, 0.05)
		.name('yaw accel. limit')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'yawAccelerationLimitSpeed', 1, 40, 0.5)
		.name('yaw accel. limit speed')
		.onChange(applyAssists);
	const assistsDeg = degreeProxy(assists, ['maxTiltAngle']);
	assistsFolder
		.add(assistsDeg, 'maxTiltAngle', 0, 90, 1)
		.name('max tilt (°, 0 off)')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'stickySpeed', 0, 2, 0.01)
		.name('sticky speed')
		.onChange(applyAssists);
	assistsFolder
		.add(assists, 'stickyTime', 0, 1, 0.01)
		.name('sticky time')
		.onChange(applyAssists);

	// ---- Telemetry
	const telemetryFolder = root.addFolder('Telemetry');
	const readout = document.createElement('pre');
	readout.style.cssText =
		'margin:0;padding:6px 8px;font:11px/1.45 ui-monospace,monospace;color:#ddd;white-space:pre;';
	telemetryFolder.$children.appendChild(readout);

	root.add({ reset }, 'reset').name('reset to defaults');

	const state: WheeledVehicleStateRecord = b3.createWheeledVehicleStateRecord();
	const wheel: WheeledVehicleWheelRecord = b3.createWheeledVehicleWheelRecord();
	const pad = (v: number, digits: number, width: number) =>
		v.toFixed(digits).padStart(width);

	function update(): void {
		b3.getWheeledVehicleStateAt(state, stateBuffer);
		const gear =
			state.gear < 0 ? 'R' : state.gear === 0 ? 'N' : String(state.gear);
		let text = `${pad(state.speed * 3.6, 0, 4)} km/h  ${pad(state.engineRpm, 0, 5)} rpm  gear ${gear}${state.isShifting ? '*' : ''}\n`;
		if (turboGain(turbo) > 0)
			text += `boost ${formatBoost(state.boost, turboGain(turbo)).padStart(15)}  torque +${pad(state.boost * 100, 0, 2)}% of +${(turboGain(turbo) * 100).toFixed(0)}%\n`;
		text += `thr ${pad(state.throttle, 2, 4)} brk ${pad(state.brake, 2, 4)} steer ${pad(state.steerAngle * toDeg, 1, 5)}°\n`;
		text += '      load   slip  angle  comp\n';
		const count = b3.getNumWheeledVehicleWheels(stateBuffer);
		for (let i = 0; i < count; i++) {
			b3.getWheeledVehicleWheelAt(wheel, stateBuffer, i);
			const name = (wheelNames[i] ?? `W${i}`).padEnd(3);
			if (!wheel.hasContact) {
				text += `${name}     airborne\n`;
				continue;
			}
			text +=
				`${name} ${pad(wheel.load / 1000, 1, 5)}k ${pad(wheel.slipRatio, 2, 6)} ` +
				`${pad(wheel.slipAngle * toDeg, 1, 5)}° ${pad(wheel.compression, 2, 5)}${wheel.isSticky ? ' S' : ''}\n`;
		}
		readout.textContent = text;
	}

	// Copies into the existing objects so every controller and proxy stays bound. Embind enum
	// values are shared objects and are assigned by reference.
	function copyInto(
		target: Record<string, unknown>,
		source: Record<string, unknown>,
	): void {
		for (const key of Object.keys(source)) {
			const value = source[key];
			const current = target[key];
			if (Array.isArray(value) && Array.isArray(current)) {
				value.forEach((item, i) => {
					if (
						item !== null &&
						typeof item === 'object' &&
						!Array.isArray(item)
					) {
						copyInto(
							current[i] as Record<string, unknown>,
							item as Record<string, unknown>,
						);
					} else {
						current[i] = item;
					}
				});
			} else if (
				value !== null &&
				typeof value === 'object' &&
				!('value' in value) &&
				current
			) {
				copyInto(
					current as Record<string, unknown>,
					value as Record<string, unknown>,
				);
			} else {
				target[key] = value;
			}
		}
	}

	function copyAll(
		source: Pick<
			b3WheeledVehicleDef,
			| 'chassis'
			| 'engine'
			| 'turbo'
			| 'transmission'
			| 'drivetrain'
			| 'antiRoll'
			| 'steering'
			| 'assists'
		>,
	): void {
		const pairs: [object, object][] = [
			[chassis, source.chassis],
			[engine, source.engine],
			[turbo, source.turbo],
			[transmission, source.transmission],
			[drivetrain, source.drivetrain],
			[antiRoll, source.antiRoll],
			[steering, source.steering],
			[assists, source.assists],
		];
		for (const [target, from] of pairs) {
			copyInto(
				target as Record<string, unknown>,
				from as Record<string, unknown>,
			);
		}
	}

	function sync(): void {
		copyAll({
			chassis: b3.b3WheeledVehicle_GetChassis(vehicle),
			engine: b3.b3WheeledVehicle_GetEngine(vehicle),
			turbo: b3.b3WheeledVehicle_GetTurbo(vehicle),
			transmission: b3.b3WheeledVehicle_GetTransmission(vehicle),
			drivetrain: b3.b3WheeledVehicle_GetDrivetrain(vehicle),
			antiRoll: b3.b3WheeledVehicle_GetAntiRoll(vehicle),
			steering: b3.b3WheeledVehicle_GetSteering(vehicle),
			assists: b3.b3WheeledVehicle_GetAssists(vehicle),
		});
		turboChoice.type = turboTypeOf();
		for (let i = 0; i < wheelCount; i++) {
			copyInto(
				wheels[i] as unknown as Record<string, unknown>,
				wheelAccess.getWheel(i) as unknown as Record<string, unknown>,
			);
		}
		for (const c of root.controllersRecursive()) c.updateDisplay();
	}

	function reset(): void {
		copyAll(defaults);
		turboChoice.type = turboTypeOf();
		aids.steeringLimit = true;
		aids.steeringSmooth = true;
		aids.airLeveling = true;
		for (let i = 0; i < wheelCount; i++) {
			copyInto(
				wheels[i] as unknown as Record<string, unknown>,
				defaults.wheels[i] as unknown as Record<string, unknown>,
			);
			wheelAccess.setWheel(i, wheels[i]);
		}
		applyChassis();
		applyEngine();
		applyTurbo();
		applyTransmission();
		applyDrivetrain();
		applyAntiRoll();
		applySteering();
		applyAssists();
		for (const c of root.controllersRecursive()) c.updateDisplay();
	}

	applyTips(root);

	return { update, reset, sync, destroy: () => root.destroy(), aids };
}
