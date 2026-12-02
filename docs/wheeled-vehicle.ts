import Box3D from 'box3d.js/inline';
import type { Box3DModule } from 'box3d.js';
import {
	applyTurbo,
	buildWheeledVehiclePreset,
	createAirLeveling,
	createGroundHandling,
	createPresetWheeledVehicleDef,
	createSteeringLimiter,
	createSteeringSmoother,
	createWheeledVehicleChassis,
	groundSurfaceMaterial,
	wheeledVehiclePresets,
} from 'box3d.js/wheeled-vehicles';

const b3: Box3DModule = await Box3D();
const worldDef = b3.b3DefaultWorldDef();
worldDef.gravity = [0, -9.81, 0];
const world = b3.b3CreateWorld(worldDef);

const groundDef = b3.b3DefaultBodyDef();
groundDef.position = [0, -0.5, 0];
b3.b3CreateBoxShape(b3.b3CreateBody(world, groundDef), b3.b3DefaultShapeDef(), 200, 0.5, 200);

/* SNIPPET_START: create */
// The vehicle drives an existing dynamic body. Create the chassis shapes first.
const chassisDef = b3.b3DefaultBodyDef();
chassisDef.type = b3.b3BodyType.b3_dynamicBody;
chassisDef.position = [0, 1, 0];
const chassis = b3.b3CreateBody(world, chassisDef);
b3.b3CreateBoxShape(chassis, b3.b3DefaultShapeDef(), 0.9, 0.3, 2.1);

// The default is a 1300 kg rear wheel drive sedan: +Z forward, +Y up, wheels in the order
// front left, front right, rear left, rear right.
const vehicleDef = b3.b3DefaultWheeledVehicleDef();
vehicleDef.chassisId = chassis;
vehicleDef.engine.maxTorque = 420;
vehicleDef.assists.abs = true;

// Make it all wheel drive: 40% of the torque to the front axle, 60% to the rear. The front
// differential is open. The rear is a limited slip: the wheel with grip gets up to 30% of the
// drive more than the one that spins (preloadTorque, accelerationLock and decelerationLock are 0 when left out).
vehicleDef.drivetrain.differentials[0] = { leftWheel: 0, rightWheel: 1, torqueRatio: 0.4, leftRightSplit: 0.5, limitedSlipRatio: 1 };
vehicleDef.drivetrain.differentials[1] = { leftWheel: 2, rightWheel: 3, torqueRatio: 0.6, leftRightSplit: 0.5, limitedSlipRatio: 1, accelerationLock: 0.3 };
vehicleDef.drivetrain.differentialCount = 2;

const vehicle = b3.b3CreateWheeledVehicle(world, vehicleDef);
/* SNIPPET_END: create */

/* SNIPPET_START: drive */
// forward: -1..1 (the automatic gearbox brakes first, then selects reverse), steer: -1 left
// to 1 right, brake and handbrake: 0..1. Input wakes the chassis.
b3.b3WheeledVehicle_SetInput(vehicle, { forward: 1, brake: 0, steer: -0.3, handbrake: 0 });
b3.b3World_Step(world, 1 / 60, 4);
/* SNIPPET_END: drive */

/* SNIPPET_START: read */
// One call per frame packs the vehicle and wheel state into a reusable wasm buffer
const stateBuffer = b3.createWheeledVehicleStateBuffer();
const state = b3.createWheeledVehicleStateRecord();
const wheel = b3.createWheeledVehicleWheelRecord();

b3.getWheeledVehicleStateData(stateBuffer, vehicle);
b3.getWheeledVehicleStateAt(state, stateBuffer);
console.log(`${(state.speed * 3.6).toFixed(0)} km/h, gear ${state.gear}, ${state.engineRpm.toFixed(0)} rpm`);

for (let i = 0; i < b3.getNumWheeledVehicleWheels(stateBuffer); i++) {
    b3.getWheeledVehicleWheelAt(wheel, stateBuffer, i);
    // wheel.position / wheel.rotation: world space wheel transform including steering and spin
    // wheel.load, slipRatio, slipAngle, compression, hasContact, contactPoint, ...
}

b3.destroyWheeledVehicleStateBuffer(stateBuffer);
/* SNIPPET_END: read */

/* SNIPPET_START: wheels-local */
// Wheel meshes parented to the chassis mesh need only each wheel's pose in chassis space. One call
// fills a Float32Array for every wheel: position (3), rotation x, y, z, w (4), then the raw
// rotationAngle, angularVelocity, steerAngle and suspensionLength.
const stride = b3.B3_WHEELED_VEHICLE_WHEEL_LOCAL_STRIDE; // 11
const maxWheels = b3.B3_MAX_VEHICLE_WHEELS;
const wheelData = new Float32Array(maxWheels * stride); // the latest physics step
const previousData = new Float32Array(maxWheels * stride); // the step before it
const spinTurn = new Float32Array(maxWheels); // how far each wheel turned between the two
let wheelCount = 0;
const stepDt = 1 / 60;

// After each physics step: keep the previous readout and unwrap each wheel's spin. rotationAngle
// wraps to [-pi, pi] and a fast wheel turns more than pi in a step, so neither the angles nor the
// quaternions tell how far it turned. Take the turn nearest angularVelocity * dt.
function readWheels() {
    const seeded = wheelCount > 0;
    previousData.set(wheelData);
    wheelCount = b3.b3WheeledVehicle_GetWheelLocalData(wheelData, vehicle);
    if (!seeded) previousData.set(wheelData); // first read: nothing to interpolate from yet
    for (let i = 0; i < wheelCount; i++) {
        const o = i * stride;
        const turn = wheelData[o + 7] - previousData[o + 7];
        spinTurn[i] = turn + 2 * Math.PI * Math.round((wheelData[o + 8] * stepDt - turn) / (2 * Math.PI));
    }
}

// Each render frame: blend the two steps by alpha (0 = previous step, 1 = latest), then rebuild
// the rotation the readout packs, steer about chassis up times spin about the axle (up x forward).
const { up, forward } = b3.b3WheeledVehicle_GetChassis(vehicle);
const axle: [number, number, number] = [
    up[1] * forward[2] - up[2] * forward[1],
    up[2] * forward[0] - up[0] * forward[2],
    up[0] * forward[1] - up[1] * forward[0],
];
const axisAngle = (axis: number[], angle: number) => {
    const s = Math.sin(angle / 2);
    return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
};
const mulQuat = (a: number[], b: number[]) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
function wheelPoseAt(i: number, alpha: number, outPosition: number[]) {
    const o = i * stride;
    for (let k = 0; k < 3; k++) outPosition[k] = previousData[o + k] + (wheelData[o + k] - previousData[o + k]) * alpha;
    const spin = previousData[o + 7] + spinTurn[i] * alpha;
    const steer = previousData[o + 9] + (wheelData[o + 9] - previousData[o + 9]) * alpha;
    return mulQuat(axisAngle(up, steer), axisAngle(axle, spin)); // x, y, z, w
}

for (let s = 0; s < 2; s++) {
    b3.b3World_Step(world, stepDt, 4);
    readWheels();
}
const wheelPosition = [0, 0, 0];
for (let i = 0; i < wheelCount; i++) {
    const wheelRotation = wheelPoseAt(i, 0.5, wheelPosition);
    // wheelMeshes[i].position.fromArray(wheelPosition); wheelMeshes[i].quaternion.fromArray(wheelRotation);
}

// One wheel, as b3WheeledVehicle_GetWheelTransform does in world space
const [frontLeftPosition, frontLeftRotation] = b3.b3WheeledVehicle_GetWheelLocalTransform([0, 0, 0], [0, 0, 0, 1], vehicle, 0);
/* SNIPPET_END: wheels-local */

/* SNIPPET_START: tune */
// Every part of the definition can be changed while driving. Changes apply on the next step.
const suspension = b3.b3WheeledVehicle_GetWheel(vehicle, 0);
suspension.suspension.frequency = 2.2;
b3.b3WheeledVehicle_SetWheel(vehicle, 0, suspension);

const assists = b3.b3WheeledVehicle_GetAssists(vehicle);
assists.tractionControl = false;
assists.driftGripScale = 0.5; // the handbrake makes the rear loose
b3.b3WheeledVehicle_SetAssists(vehicle, assists);

// Flip the car back onto its wheels
b3.b3WheeledVehicle_Reset(vehicle, [0, 1.5, 0], [0, 0, 0, 1]);
/* SNIPPET_END: tune */

/* SNIPPET_START: turbo */
// A turbo multiplies the torque curve by 1 + boost. Each stage's shaft spools toward a target set
// by the pedal and the rpm (spoolTime is the lag at full throttle and fullBoostRpm) and spins down
// with the bleed time. Boost dumps when you lift, but a spinning shaft brings it straight back.
const turbo = b3.b3WheeledVehicle_GetTurbo(vehicle);
turbo.stages[0] = { gain: 0.5, spoolRpm: 2500, fullBoostRpm: 4000, spoolTime: 0.8, bleedTime: 1.2 };
b3.b3WheeledVehicle_SetTurbo(vehicle, turbo);

// A sequential twin adds a second, slower stage higher up
turbo.stages[1] = { gain: 0.3, spoolRpm: 4500, fullBoostRpm: 5500, spoolTime: 1.2, bleedTime: 1.8 };
// instantFraction 1 removes the lag (a supercharger), parasiticTorque is its belt drive loss,
// and antiLag holds the boost off throttle and through shifts
turbo.instantFraction = 0;
turbo.antiLag = false;
b3.b3WheeledVehicle_SetTurbo(vehicle, turbo);

b3.b3World_Step(world, 1 / 60, 4);
console.log(`boost +${(b3.b3WheeledVehicle_GetState(vehicle).boost * 100).toFixed(0)}%`);
/* SNIPPET_END: turbo */

/* SNIPPET_START: tire-temperature */
// Every tire has a temperature. Its grip depends on it once temperatureGrip is set: here a tire
// loses up to 20% of its grip away from 85 °C, half of that 40 °C away.
for (let i = 0; i < b3.b3WheeledVehicle_GetWheelCount(vehicle); i++) {
    const wheel = b3.b3WheeledVehicle_GetWheel(vehicle, i);
    wheel.tire.temperatureGrip = 0.2;
    wheel.tire.optimalTemperature = 85;
    wheel.tire.temperatureRange = 40;
    b3.b3WheeledVehicle_SetWheel(vehicle, i, wheel);

    // Tire warmers: bring the tire to its best temperature. Without this it starts at
    // wheel.tire.ambientTemperature (20 °C).
    b3.b3WheeledVehicle_SetTireTemperature(vehicle, i, wheel.tire.optimalTemperature);
}

b3.b3World_Step(world, 1 / 60, 4);
console.log(`front left tire at ${b3.b3WheeledVehicle_GetWheelState(vehicle, 0).temperature.toFixed(1)} °C`);
/* SNIPPET_END: tire-temperature */

/* SNIPPET_START: presets */
// box3d.js/wheeled-vehicles has ready tuned cars. A preset tunes a b3DefaultWheeledVehicleDef() and gives the
// size of the chassis box it was tuned for (halfExtents, the painted body up to the bonnet line).
const presetName = 'rally-50-awd'; // <car>-<realism>-<drive>, or 'fwd' | 'rwd' | 'awd' | 'offroad'

const rallyBodyDef = b3.b3DefaultBodyDef();
rallyBodyDef.type = b3.b3BodyType.b3_dynamicBody;
rallyBodyDef.position = [5, 1, 0];
const rallyChassis = b3.b3CreateBody(world, rallyBodyDef);
// The car's collision body, in place of a box: as wide as its tires, with cut corners, sides
// that start just under the center of mass, a cabin, and bodywork that slides on what it hits.
// It keeps the mass data of the preset's box, so the car handles as it was tuned.
createWheeledVehicleChassis(b3, rallyChassis, presetName);

const rallyDef = createPresetWheeledVehicleDef(b3, presetName);
rallyDef.chassisId = rallyChassis;
const rally = b3.b3CreateWheeledVehicle(world, rallyDef);

// In the air, turn the car toward the ground it will land on: call it right before each world step
const levelRally = createAirLeveling(b3, rally);
levelRally(1 / 60);
b3.b3World_Step(world, 1 / 60, 4);

// Or build one from its layers, with an optional turbo type, and change anything before creating it
const superDef = buildWheeledVehiclePreset(b3, 'super', 25, 'rwd', 'parallel');
superDef.assists.abs = true;
applyTurbo(superDef, 'supercharger'); // swaps the forced induction, keeping the rated peak torque

// The presets are tuned to be driven through two driver aids for keyboard input. The smoother
// eases the steer input toward the key, so the car turns in gently instead of in one step; the
// limiter caps the steer angle near the front tires' grip limit, tighter while braking.
const smoothSteer = createSteeringSmoother();
const limitSteer = createSteeringLimiter(b3);
const rallySteering = b3.b3WheeledVehicle_GetSteering(rally);
const keys = { forward: 1, brake: 0, steer: 1, handbrake: 0 }; // W and D held
const rallyWheels = rallyDef.wheels.slice(0, rallyDef.wheelCount);
const eased = smoothSteer(keys.steer, 1 / 60); // once per step, with the step's length
const steer = limitSteer(rallyChassis, rallySteering, rallyWheels, eased, keys.brake);
b3.b3WheeledVehicle_SetInput(rally, { ...keys, steer });
/* SNIPPET_END: presets */

/* SNIPPET_START: ground-surfaces */
// A ground surface is a material: its friction scales the tires' grip (gravel 0.39 against
// asphalt's 0.6) and its userMaterialId tells the car which surface a wheel is on.
const roadDef = b3.b3DefaultShapeDef();
roadDef.baseMaterial = groundSurfaceMaterial(b3, 'asphalt');
const roadBodyDef = b3.b3DefaultBodyDef();
roadBodyDef.position = [0, -0.5, 60];
b3.b3CreateBoxShape(b3.b3CreateBody(world, roadBodyDef), roadDef, 5, 0.5, 20);

// A height field takes a material per cell (a mesh one per triangle): grass, with a gravel
// track down the middle
const n = 21;
const materialIndices = new Uint8Array((n - 1) * (n - 1)).map((_, cell) =>
	Math.abs((cell % (n - 1)) - 9.5) < 2 ? 1 : 0,
);
const terrain = b3.b3CreateHeightField(new Array(n * n).fill(0), n, n, [4, 1, 4], {
	materialIndices,
});
const terrainBodyDef = b3.b3DefaultBodyDef();
terrainBodyDef.position = [-40, 0, 80];
b3.b3CreateHeightFieldShape(b3.b3CreateBody(world, terrainBodyDef), b3.b3DefaultShapeDef(), terrain, [
	groundSurfaceMaterial(b3, 'grass'),
	groundSurfaceMaterial(b3, 'gravel'),
]);

// Before every step: a wheel that has come onto another surface gets the car's own tire changed
// for it (gravel peaks at a larger slip and keeps its grip in a slide, sand drags at the wheels)
const ground = createGroundHandling(b3, rally);
ground.update();
b3.b3World_Step(world, 1 / 60, 4);
// update() reads the wheels as the last step left them, so these describe the ground before the
// step above. The rally car is on the default ground (no surface): its surfaces are null (on the
// gravel track they would read 'gravel'), and each material has the default friction, 0.6, once
// its wheel has touched down, and all zeros before.
console.log(ground.surfaces, ground.materials[0].friction);

// Edit a wheel through it, so the surface's changes stay on top of the edit
const frontLeft = ground.getWheel(0);
frontLeft.maxBrakeTorque *= 1.1;
ground.setWheel(0, frontLeft);
/* SNIPPET_END: ground-surfaces */
