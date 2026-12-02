# box3d.js

WebAssembly bindings for [box3d](https://github.com/erincatto/box3d) - Erin Catto's 3D rigid body physics engine - compiled with Emscripten and exposed as an ES module with full TypeScript definitions.

The API mirrors the box3d C API 1:1 (`b3CreateWorld`, `b3World_Step`, …) so the upstream docs and samples translate relatively directly.

```bash
npm install box3d.js
```

**Builds**

| Import | Use case |
|--------|----------|
| `box3d.js/inline` | Browser - single-file, no separate `.wasm` to serve |
| `box3d.js` | Node.js or bundlers that can serve `.wasm` |
| `box3d.js/mt-inline` | Browser + multithreading (requires cross-origin isolation) |
| `box3d.js/mt` | Node.js + multithreading |

**Examples**

<table>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-shapes">
        <img src="./examples/public/screenshots/example-shapes.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Shapes
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-cube-heap">
        <img src="./examples/public/screenshots/example-cube-heap.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Cube Heap
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-stacking">
        <img src="./examples/public/screenshots/example-stacking.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Stacking
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-robustness">
        <img src="./examples/public/screenshots/example-robustness.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Robustness
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-restitution">
        <img src="./examples/public/screenshots/example-restitution.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Restitution
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-friction">
        <img src="./examples/public/screenshots/example-friction.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Friction
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-conveyor-belt">
        <img src="./examples/public/screenshots/example-conveyor-belt.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Conveyor Belt
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-ccd">
        <img src="./examples/public/screenshots/example-ccd.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Continuous Collision Detection
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-gravity-factor">
        <img src="./examples/public/screenshots/example-gravity-factor.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Gravity Factor
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-linear-damping">
        <img src="./examples/public/screenshots/example-linear-damping.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Linear Damping
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-angular-damping">
        <img src="./examples/public/screenshots/example-angular-damping.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Angular Damping
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-add-impulse-at-position">
        <img src="./examples/public/screenshots/example-add-impulse-at-position.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Add Impulse at Position
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-collision-filtering">
        <img src="./examples/public/screenshots/example-collision-filtering.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Collision Filtering
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-joints">
        <img src="./examples/public/screenshots/example-joints.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Joints
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-ragdoll">
        <img src="./examples/public/screenshots/example-ragdoll.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Ragdoll
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-character">
        <img src="./examples/public/screenshots/example-character.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Character
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-dynamic-mover">
        <img src="./examples/public/screenshots/example-dynamic-mover.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Dynamic Mover
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-static-compound">
        <img src="./examples/public/screenshots/example-static-compound.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Static Compound
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-convex-decomposition">
        <img src="./examples/public/screenshots/example-convex-decomposition.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Convex Decomposition
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-triangle-mesh">
        <img src="./examples/public/screenshots/example-triangle-mesh.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Triangle Mesh
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-mesh">
        <img src="./examples/public/screenshots/example-mesh.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Mesh Generators
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-cast-ray">
        <img src="./examples/public/screenshots/example-cast-ray.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Cast Ray
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-cast-shape">
        <img src="./examples/public/screenshots/example-cast-shape.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Cast Shape
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-hinge-motor">
        <img src="./examples/public/screenshots/example-hinge-motor.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Hinge Motor
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-gjk">
        <img src="./examples/public/screenshots/example-gjk.png" width="180" height="120" style="object-fit:cover;"/><br/>
        GJK Distance
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-manifold">
        <img src="./examples/public/screenshots/example-manifold.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Manifold
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-tree">
        <img src="./examples/public/screenshots/example-tree.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Dynamic Tree
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-explosion">
        <img src="./examples/public/screenshots/example-explosion.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Explosion
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-geometry">
        <img src="./examples/public/screenshots/example-geometry.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Geometry
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-sensor">
        <img src="./examples/public/screenshots/example-sensor.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Sensor
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-events">
        <img src="./examples/public/screenshots/example-events.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Events
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-contacts">
        <img src="./examples/public/screenshots/example-contacts.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Contacts
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-multithreading">
        <img src="./examples/public/screenshots/example-multithreading.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Multithreading
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-debug-draw">
        <img src="./examples/public/screenshots/example-debug-draw.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Debug Draw
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-replay">
        <img src="./examples/public/screenshots/example-replay.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Replay
      </a>
    </td>
    <td align="center">
      <a href="https://nilo-technologies.github.io/box3d.js/#example-vehicle-showcase">
        <img src="./examples/public/screenshots/example-vehicle-showcase.png" width="180" height="120" style="object-fit:cover;"/><br/>
        Vehicle: preset showcase
      </a>
    </td>
  </tr>
</table>


## Table of Contents

- [Quick Start](#quick-start)
- [What Is box3d?](#what-is-box3d)
- [Physics World](#physics-world)
- [Rigid Bodies](#rigid-bodies)
- [Shapes](#shapes)
- [Joints](#joints)
- [WheeledVehicles](#wheeledvehicles)
- [Queries](#queries)
- [Events](#events)
- [Debug Draw](#debug-draw)
- [Character Controller](#character-controller)
- [Multithreading](#multithreading)
- [Building from Source](#building-from-source)

## Quick Start

Initialize the WASM module once with `await Box3D()`, then call the physics API through the returned module object.

```ts
import Box3D from 'box3d.js';
import type { Box3DModule, b3Vec3 } from 'box3d.js';

// Initialize the WASM module. Use box3d.js/inline if your environment can't serve a separate .wasm file.
const b3: Box3DModule = await Box3D();

// Create a world with downward gravity. Math types are plain arrays: b3Vec3 is [x, y, z].
const worldDef = b3.b3DefaultWorldDef();
worldDef.gravity = [0, -10, 0];
const world = b3.b3CreateWorld(worldDef);

// Static ground: a wide flat box
const groundDef = b3.b3DefaultBodyDef();
groundDef.position = [0, 0, 0];
const ground = b3.b3CreateBody(world, groundDef);
b3.b3CreateBoxShape(ground, b3.b3DefaultShapeDef(), 25, 0.5, 25);

// Dynamic sphere dropped from above
const bodyDef = b3.b3DefaultBodyDef();
bodyDef.type = b3.b3BodyType.b3_dynamicBody;
bodyDef.position = [0, 10, 0];
const body = b3.b3CreateBody(world, bodyDef);
b3.b3CreateSphereShape(body, b3.b3DefaultShapeDef(), { center: [0, 0, 0], radius: 0.5 });

// Step the simulation at 60 Hz for ~2.5 seconds
for (let i = 0; i < 150; i++) {
    b3.b3World_Step(world, 1 / 60, 4);
}

// Getters are out-param-first: pass a scratch array to fill (zero-allocation).
const pos: b3Vec3 = [0, 0, 0];
b3.b3Body_GetPosition(pos, body);
console.log(`sphere landed at y = ${pos[1].toFixed(2)}`);

b3.b3DestroyWorld(world);
```

## What Is box3d?

box3d is Erin Catto's 3D rigid body engine — the 3D sibling of Box2D, from the author of Box2D itself.

## Physics World

### Creating a World

```ts
const worldDef = b3.b3DefaultWorldDef();
worldDef.gravity = [0, -10, 0];

const world = b3.b3CreateWorld(worldDef);
```

`b3DefaultWorldDef()` returns a world definition with sensible defaults. Common fields to override:

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `gravity` | `b3Vec3` | `[0, 0, 0]` | World gravity vector |
| `workerCount` | `number` | `0` | Thread count for the MT build (see [Multithreading](#multithreading)) |
| `maximumLinearSpeed` | `number` | `500` | Speed cap - raise this for CCD bullet bodies |

### Stepping the Simulation

```ts
// Advance the simulation by one fixed time step.
// subStepCount controls accuracy vs. performance (4 is a good default).
b3.b3World_Step(world, 1 / 60, 4);
```

Call `b3World_Step` in your game loop. `subStepCount` controls solver accuracy - 4 is a good default.

```ts
// Typical browser game loop
function animate() {
    b3.b3World_Step(world, 1 / 60, 4);
    // ... update mesh transforms from body positions ...
    requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
```

### Destroying a World

```ts
// Always destroy the world when you are done to free WASM memory.
b3.b3DestroyWorld(world);
```

### Memory Management

box3d.js wraps a WASM module, so some objects are allocated on the WASM heap and must be freed explicitly.

**Hull data is copied** into the world's internal database on shape creation, so `b3HullData` handles can be destroyed immediately after - or reused across multiple shapes before being destroyed.

**Mesh, compound, and heightfield data are not copied** - the world stores a raw pointer. `b3MeshData`, `b3CompoundData`, and `b3HeightFieldData` must be kept alive for as long as the shape (or world) exists, and destroyed only after.

```ts
// Hull data IS copied into the world's internal database on shape creation,
// so the handle can be destroyed immediately after — or reused to stamp out
// multiple shapes and destroyed when no longer needed.
const hull = b3.b3CreateHull(positions)!;
const bodyA = b3.b3CreateBody(world, b3.b3DefaultBodyDef());
b3.b3CreateHullShape(bodyA, b3.b3DefaultShapeDef(), hull);
b3.b3DestroyHull(hull); // safe — world keeps its own copy

// Mesh, compound, and heightfield data are NOT copied. The world stores a raw
// pointer to the data, so it must be kept alive for as long as the shape (or
// world) exists. Destroy it only after the shape or world has been destroyed.
const mesh = b3.b3CreateMesh(positions, indices)!;
const bodyB = b3.b3CreateBody(world, b3.b3DefaultBodyDef());
b3.b3CreateMeshShape(bodyB, b3.b3DefaultShapeDef(), mesh, [1, 1, 1]);
// b3.b3DestroyMesh(mesh) — NOT safe here; the shape still holds a pointer to it
b3.b3DestroyWorld(world);
b3.b3DestroyMesh(mesh); // safe now — world (and its shapes) are gone
```

**Destroying a world** frees all bodies, shapes, and joints inside it automatically - no need to clean them up individually first.

```ts
// b3DestroyWorld frees all bodies, shapes, and joints inside it automatically.
// Call it once at teardown — no need to destroy individual objects first.
b3.b3DestroyWorld(world2);
```

**Removing objects during simulation** - use the individual destroy functions. Destroying a body also removes all its shapes and any joints attached to it.

```ts
// Destroying a body also removes all its shapes and any joints attached to it.
const dynDef = b3.b3DefaultBodyDef();
dynDef.type = b3.b3BodyType.b3_dynamicBody;
const dynBody = b3.b3CreateBody(world3, dynDef);
b3.b3CreateBoxShape(dynBody, b3.b3DefaultShapeDef(), 0.5, 0.5, 0.5);
b3.b3DestroyBody(dynBody); // body, its shapes, and attached joints all removed

// To remove one shape from a multi-shape body without destroying the body,
// use b3DestroyShape. The boolean controls whether body mass is recalculated.
const multiBody = b3.b3CreateBody(world3, b3.b3DefaultBodyDef());
const shapeA = b3.b3CreateBoxShape(multiBody, b3.b3DefaultShapeDef(), 0.5, 0.5, 0.5);
b3.b3CreateSphereShape(multiBody, b3.b3DefaultShapeDef(), { center: [0, 1, 0], radius: 0.3 });
b3.b3DestroyShape(shapeA, true); // removes shapeA and recalculates body mass

// Joints can also be destroyed independently. The boolean controls whether
// the connected bodies are woken up.
const bodyC = b3.b3CreateBody(world3, b3.b3DefaultBodyDef());
const bodyD = b3.b3CreateBody(world3, b3.b3DefaultBodyDef());
const jd = b3.b3DefaultDistanceJointDef();
jd.base.bodyIdA = bodyC;
jd.base.bodyIdB = bodyD;
const joint = b3.b3CreateDistanceJoint(world3, jd);
b3.b3DestroyJoint(joint, true); // removes joint; true = wake the connected bodies
```

### Units and Scale

box3d uses SI units and a right-handed coordinate system (+Y up by default):

- **Length**: metres (m)
- **Mass**: kilograms (kg) - note: default shape density is **1000 kg/m³**
- **Time**: seconds (s)
- **Triangle winding**: counter-clockwise (CCW) is the front face

## Rigid Bodies

### Body Types

```ts
// Static: immovable; infinite mass; collides with dynamic bodies
const staticDef = b3.b3DefaultBodyDef();
staticDef.type = b3.b3BodyType.b3_staticBody;
staticDef.position = [0, 0, 0];
const staticBody = b3.b3CreateBody(world, staticDef);
b3.b3CreateBoxShape(staticBody, b3.b3DefaultShapeDef(), 10, 0.5, 10);

// Dynamic: fully simulated; affected by forces and gravity
const dynamicDef = b3.b3DefaultBodyDef();
dynamicDef.type = b3.b3BodyType.b3_dynamicBody;
dynamicDef.position = [0, 5, 0];
const dynamicBody = b3.b3CreateBody(world, dynamicDef);
b3.b3CreateSphereShape(dynamicBody, b3.b3DefaultShapeDef(), { center: [0, 0, 0], radius: 0.5 });

// Kinematic: user-controlled velocity; pushes dynamic bodies but is not pushed back
const kinematicDef = b3.b3DefaultBodyDef();
kinematicDef.type = b3.b3BodyType.b3_kinematicBody;
kinematicDef.position = [0, 2, 0];
const kinematicBody = b3.b3CreateBody(world, kinematicDef);
b3.b3CreateBoxShape(kinematicBody, b3.b3DefaultShapeDef(), 2, 0.2, 2);
```

| Type | Moves | Affected by forces | Collides with |
|------|-------|-------------------|---------------|
| `b3_staticBody` | Never | No | Dynamic only |
| `b3_dynamicBody` | Simulated | Yes | All types |
| `b3_kinematicBody` | Scripted | No | Dynamic only |

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-shapes">
      <img src="./examples/public/screenshots/example-shapes.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Shapes</strong>
    </a>
  </td>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-cube-heap">
      <img src="./examples/public/screenshots/example-cube-heap.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Cube Heap</strong>
    </a>
  </td>
  </tr>
</table>

### Position and Rotation

Math types are plain arrays: `b3Vec3` is `[x, y, z]` and `b3Quat` is `[x, y, z, w]` (the identity rotation is `[0, 0, 0, 1]`) — pass and receive them straight from gl-matrix/mathcat-style libraries. Value getters are out-param-first and zero-allocation: pass a scratch array to fill instead of receiving a freshly allocated object.

```ts
// Read position and rotation. Getters are out-param-first: pass a scratch array
// to fill (zero-allocation) — reuse it across frames to avoid GC pressure.
const pos: b3Vec3 = [0, 0, 0];
const rot: b3Quat = [0, 0, 0, 1]; // quaternion [x, y, z, w]
b3.b3Body_GetPosition(pos, dynamicBody);
b3.b3Body_GetRotation(rot, dynamicBody);

// Set position and rotation
const IDENTITY_QUAT: b3Quat = [0, 0, 0, 1];
b3.b3Body_SetTransform(dynamicBody, [1, 5, 0], IDENTITY_QUAT);

void pos; void rot;
```

### Velocity

```ts
// Read velocities into reusable scratch arrays (out-param-first, zero-allocation)
const linVel: b3Vec3 = [0, 0, 0];
const angVel: b3Vec3 = [0, 0, 0];
b3.b3Body_GetLinearVelocity(linVel, dynamicBody);
b3.b3Body_GetAngularVelocity(angVel, dynamicBody);

// Set velocities
b3.b3Body_SetLinearVelocity(dynamicBody, [5, 0, 0]);
b3.b3Body_SetAngularVelocity(dynamicBody, [0, 1, 0]); // spin around Y

void linVel; void angVel;
```

### Forces and Impulses

Forces accumulate until the next `b3World_Step` call, then clear. Impulses apply an instant velocity change.

**Important:** box3d's default shape density is 1000 kg/m³, making bodies much heavier than in most engines. Scale your impulse magnitudes by the body's mass to get predictable results.

```ts
// Apply force at center of mass (accumulates until next step)
b3.b3Body_ApplyForceToCenter(dynamicBody, [0, 100, 0], true);

// Apply force at a world-space point (generates torque)
b3.b3Body_ApplyForce(dynamicBody, [0, 100, 0], [1, 5, 0], true);

// Apply instant impulse at center of mass.
// box3d's default shape density is 1000 kg/m3 -- bodies are heavy.
// Scale impulse by mass so the magnitude is predictable regardless of size.
const mass = b3.b3Body_GetMass(dynamicBody);
b3.b3Body_ApplyLinearImpulseToCenter(dynamicBody, [0, mass * 5, 0], true);

// Apply impulse at a world-space point (generates both linear and angular velocity change)
b3.b3Body_ApplyLinearImpulse(dynamicBody, [0, mass * 5, 0], [0.3, 5, 0], true);
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-add-impulse-at-position">
      <img src="./examples/public/screenshots/example-add-impulse-at-position.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Add Impulse at Position</strong>
    </a>
  </td>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-explosion">
      <img src="./examples/public/screenshots/example-explosion.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Explosion</strong>
    </a>
  </td>
  </tr>
</table>

### Constant Forces

`b3Body_ApplyForce` lasts one step. A constant force or torque is kept by the bindings and re-applied by every `b3World_Step` (without waking the body) until it is changed, cleared, or the body is destroyed.

```ts
// Persistent forces: set once, re-applied by every b3World_Step until changed or cleared
// (plain b3Body_ApplyForce is cleared after each step). Force and torque are world-space;
// the point is body-local, null = centre of mass. A new force replaces the previous one.
const hovering = b3.b3CreateBody(world, dynamicDef);
b3.b3CreateBoxShape(hovering, b3.b3DefaultShapeDef(), 0.5, 0.5, 0.5);
const hoverMass = b3.b3Body_GetMass(hovering);
b3.b3Body_SetConstantForce(hovering, [0, 10 * hoverMass, 0], null);     // cancels gravity
b3.b3Body_SetConstantForce(hovering, [0, 10 * hoverMass, 0], [0.5, 0, 0]); // ... off-centre
b3.b3Body_SetConstantTorque(hovering, [0, 2, 0]);
b3.b3Body_ClearConstantForces(hovering); // also dropped when the body is destroyed
```

### Damping

```ts
// Linear damping slows translational velocity each step (0 = none, higher = more drag)
b3.b3Body_SetLinearDamping(dynamicBody, 0.5);

// Angular damping slows rotational velocity each step
b3.b3Body_SetAngularDamping(dynamicBody, 0.5);
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-linear-damping">
      <img src="./examples/public/screenshots/example-linear-damping.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Linear Damping</strong>
    </a>
  </td>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-angular-damping">
      <img src="./examples/public/screenshots/example-angular-damping.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Angular Damping</strong>
    </a>
  </td>
  </tr>
</table>

### Gravity Scale

```ts
// Multiply world gravity for this body (0 = weightless, 2 = double gravity)
b3.b3Body_SetGravityScale(dynamicBody, 0.5);
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-gravity-factor">
      <img src="./examples/public/screenshots/example-gravity-factor.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Gravity Factor</strong>
    </a>
  </td>
  </tr>
</table>

### Sleeping

Bodies at rest are put to sleep automatically to save CPU. You can also control sleep manually.

```ts
// Check whether a body is awake
const awake = b3.b3Body_IsAwake(dynamicBody);

// Manually wake or sleep a body
b3.b3Body_SetAwake(dynamicBody, true);
b3.b3Body_SetAwake(dynamicBody, false);

// Disable sleep entirely for a body (keeps it active even at rest)
b3.b3Body_EnableSleep(dynamicBody, false);

void awake;
```

### Continuous Collision Detection

Enable CCD for fast-moving objects (bullets, projectiles) to prevent tunneling through thin walls.

```ts
// Enable CCD (bullet mode) for fast-moving objects to prevent tunneling.
// Also raise worldDef.maximumLinearSpeed if the body exceeds the default cap.
b3.b3Body_SetBullet(dynamicBody, true);
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-ccd">
      <img src="./examples/public/screenshots/example-ccd.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Continuous Collision Detection</strong>
    </a>
  </td>
  </tr>
</table>

### Changing Body Type

```ts
// Change body type at runtime
b3.b3Body_SetType(dynamicBody, b3.b3BodyType.b3_staticBody);
b3.b3Body_SetType(dynamicBody, b3.b3BodyType.b3_dynamicBody);
```

### Kinematic Bodies

Use `b3Body_SetTargetTransform` to move kinematic bodies each frame. box3d computes the velocities needed to reach the target, so dynamic bodies are pushed physically rather than teleported through.

```ts
// Move a kinematic body towards a target transform each frame.
// box3d computes the velocities needed to reach it in `dt` seconds,
// so dynamic bodies are pushed physically rather than teleported through.
const target: b3Transform = { position: [2, 2, 0], quaternion: [0, 0, 0, 1] };
const dt = 1 / 60;
b3.b3Body_SetTargetTransform(kinematicBody, target, dt, true);
```

### Material Properties

Friction and restitution can be set per shape at creation, or updated at runtime via `b3Shape_SetSurfaceMaterial`.

```ts
// Set friction and restitution via the shape's baseMaterial at creation time
const shapeDef = b3.b3DefaultShapeDef();
shapeDef.baseMaterial.friction = 0.6;     // 0 = frictionless, 1 = rough
shapeDef.baseMaterial.restitution = 0.8;  // 0 = no bounce, 1 = perfectly elastic
const shape = b3.b3CreateBoxShape(dynamicBody, shapeDef, 0.5, 0.5, 0.5);

// Or update a shape's surface material after creation
const mat = b3.b3DefaultSurfaceMaterial();
mat.friction = 0.1;
mat.restitution = 0.9;
b3.b3Shape_SetSurfaceMaterial(shape, mat);
```

Mixing defaults to `sqrt(frictionA * frictionB)` and `max(restitutionA, restitutionB)`. `b3World_SetMixingRules` picks another rule per world, including a weighted average with per-shape weights. The weighted rule reads the weights from `userMaterialId`, so while it is active that field can't double as a material tag.

```ts
// Friction/restitution mixing for every contact in the world, as native callbacks.
// Rules: geometric (default friction), average, min, max (default restitution), multiply,
// and weighted, which mixes (a*wA + b*wB) / (wA + wB) with per-shape weights packed into each
// shape's userMaterialId: bits 0-31 friction weight * 1000, bits 32-62 restitution weight * 1000,
// bit 63 set = weights present. While this rule is active, userMaterialId holds the weights, so
// it can't double as a material tag. A shape without bit 63 uses box3d's default rule.
b3.b3World_SetMixingRules(world, b3.b3MixingRule.weighted, b3.b3MixingRule.weighted);
const weightedDef = b3.b3DefaultShapeDef();
weightedDef.baseMaterial.friction = 0.7;
weightedDef.baseMaterial.restitution = 0.2;
const frictionWeight = 3, restitutionWeight = 1;
weightedDef.baseMaterial.userMaterialId = (1n << 63n) |
    BigInt(Math.round(frictionWeight * 1000)) | (BigInt(Math.round(restitutionWeight * 1000)) << 32n);
b3.b3CreateBoxShape(staticBody, weightedDef, 1, 1, 1);
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-friction">
      <img src="./examples/public/screenshots/example-friction.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Friction</strong>
    </a>
  </td>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-restitution">
      <img src="./examples/public/screenshots/example-restitution.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Restitution</strong>
    </a>
  </td>
  </tr>
</table>

### Collision Filtering

box3d filters collisions with `bigint` category and mask bits. A contact fires when `(categoryA & maskB) != 0n AND (categoryB & maskA) != 0n`.

```ts
// b3Filter uses bigint category/mask bits.
// A contact is generated when (categoryA & maskB) != 0n AND (categoryB & maskA) != 0n.
const GROUND  = 1n;
const GROUP_A = 2n;
const GROUP_B = 4n;

const filterDef = b3.b3DefaultShapeDef();

// Belongs to GROUP_A, collides with GROUND and GROUP_A (not GROUP_B)
filterDef.filter = { categoryBits: GROUP_A, maskBits: GROUND | GROUP_A, groupIndex: 0 };
b3.b3CreateBoxShape(dynamicBody, filterDef, 0.5, 0.5, 0.5);

// Update filter at runtime (second arg: wake bodies immediately)
const aShape = b3.b3Body_GetShapes(dynamicBody).get(0)!;
b3.b3Shape_SetFilter(aShape, { categoryBits: GROUP_B, maskBits: GROUND | GROUP_B, groupIndex: 0 }, true);
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-collision-filtering">
      <img src="./examples/public/screenshots/example-collision-filtering.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Collision Filtering</strong>
    </a>
  </td>
  </tr>
</table>

### Sensors

Sensor shapes detect overlaps without generating contact forces. Both the sensor and each visitor shape must opt in to sensor events.

```ts
// A sensor detects overlaps without applying contact forces.
// Both the sensor shape and visitor shapes must opt in to sensor events.
const sensorBodyDef = b3.b3DefaultBodyDef();
sensorBodyDef.type = b3.b3BodyType.b3_kinematicBody;
const sensorBody = b3.b3CreateBody(world, sensorBodyDef);

const sensorShapeDef = b3.b3DefaultShapeDef();
sensorShapeDef.isSensor = true;
sensorShapeDef.enableSensorEvents = true;
b3.b3CreateBoxShape(sensorBody, sensorShapeDef, 2, 2, 2);

// Each visitor shape must also enable sensor events
const visitorDef = b3.b3DefaultBodyDef();
visitorDef.type = b3.b3BodyType.b3_dynamicBody;
visitorDef.position = [0, 5, 0];
const visitor = b3.b3CreateBody(world, visitorDef);
const visitorShapeDef = b3.b3DefaultShapeDef();
visitorShapeDef.enableSensorEvents = true;
b3.b3CreateBoxShape(visitor, visitorShapeDef, 0.5, 0.5, 0.5);

// Read begin/end events each frame through a reusable, wasm-backed events buffer
// (allocate the buffer + scratch once; refilling with getEvents allocates nothing).
const eventsBuffer = b3.createEventsBuffer();
const sensorTouch = b3.createSensorTouchEvent();
b3.b3World_Step(world, 1 / 60, 4);
b3.getEvents(eventsBuffer, world);
for (let i = 0, n = b3.getNumSensorBeginEvents(eventsBuffer); i < n; i++) {
    b3.getSensorBeginEventAt(sensorTouch, eventsBuffer, i);
    console.log('entered sensor:', sensorTouch.visitorShapeId);
}
for (let i = 0, n = b3.getNumSensorEndEvents(eventsBuffer); i < n; i++) {
    b3.getSensorEndEventAt(sensorTouch, eventsBuffer, i);
    console.log('left sensor:', sensorTouch.visitorShapeId);
}
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-sensor">
      <img src="./examples/public/screenshots/example-sensor.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Sensor</strong>
    </a>
  </td>
  </tr>
</table>

## Shapes

box3d shapes attach to a body and define its collision geometry. A body can have multiple shapes.

### Box

```ts
// Box: defined by half-extents (hx, hy, hz) from the body origin
b3.b3CreateBoxShape(body, sd, 0.5, 0.5, 0.5);  // 1x1x1 cube
b3.b3CreateBoxShape(body, sd, 2.0, 0.1, 2.0);  // flat platform
```

### Sphere

```ts
// center is a b3Vec3: [x, y, z]
b3.b3CreateSphereShape(body, sd, { center: [0, 0, 0], radius: 0.5 });
```

### Capsule

```ts
// Capsule: a cylinder with hemispherical caps, defined by two center points + radius
b3.b3CreateCapsuleShape(body, sd, {
    center1: [0, -0.5, 0],
    center2: [0,  0.5, 0],
    radius: 0.3,
});
```

### Convex Hull

```ts
// Convex hull: the tightest convex shape enclosing a set of points.
// Pass a flat [x,y,z, x,y,z, ...] array -- box3d computes the hull internally.
const positions = [
    -0.5, 0, -0.5,
     0.5, 0, -0.5,
     0.5, 0,  0.5,
    -0.5, 0,  0.5,
     0,   1,  0,   // apex
];
const hullData = b3.b3CreateHull(positions)!;
b3.b3CreateHullShape(body, sd, hullData);
hullData.delete(); // free the C++ handle when done
```

### Cylinder and Cone

```ts
// Cylinder and cone are built-in hull makers.
// b3CreateCylinder(halfHeight, radius, convexRadius, segments)
const cylData = b3.b3CreateCylinder(0.5, 0.4, 0.0, 16)!;
b3.b3CreateHullShape(body, sd, cylData);
cylData.delete();

// b3CreateCone(height, radius, convexRadius, segments)
const coneData = b3.b3CreateCone(1.0, 0.5, 0.0, 16)!;
b3.b3CreateHullShape(body, sd, coneData);
coneData.delete();
```

### Triangle Mesh

Triangle meshes are best suited for static terrain and level geometry. box3d builds a BVH on mesh creation. A body sliding over an edge between two triangles can catch on it (a ghost collision) unless the edge is marked flat: `identifyEdges` marks the edges a mesh's own triangles share, and `edgeFlags` mark the ones the caller knows are flat, such as the seam with a neighbouring mesh or a T-junction. `materialIndices` give each triangle one of the materials `b3CreateMeshShape` is given, so one mesh can be ice in one place and rubber in another.

```ts
// Triangle mesh: for complex static terrain and level geometry.
// Positions: flat Float32Array [x,y,z, ...]; indices: Uint32Array.
// Winding: counter-clockwise (CCW) is the front face.
const meshPositions = new Float32Array([
    -10, 0, -10,
     10, 0, -10,
     10, 0,  10,
    -10, 0,  10,
]);
const meshIndices = new Uint32Array([0, 1, 2, 0, 2, 3]);

const meshData = b3.b3CreateMesh(meshPositions, meshIndices)!;

const staticBodyDef = b3.b3DefaultBodyDef();
const staticBody = b3.b3CreateBody(world, staticBodyDef);
const scale: b3Vec3 = [1, 1, 1];
const meshShape = b3.b3CreateMeshShape(staticBody, b3.b3DefaultShapeDef(), meshData, scale);
// Mesh contacts hold other shapes meshRestOffset (default B3_MESH_REST_OFFSET, 5 mm)
// off the surface. For a floor that shapes must rest flush on, set
// b3ShapeDef.meshRestOffset = 0 before creating the shape, or call:
b3.b3Shape_SetMeshRestOffset(meshShape, 0);
meshData.delete();

// Per triangle: materialIndices pick among the materials the shape is given, and edgeFlags
// mark edges flat where the surface goes on flat past this mesh, so nothing sliding over
// them catches on them. identifyEdges marks the edges the mesh's own triangles share.
const floorData = b3.b3CreateMesh(meshPositions, meshIndices, {
    materialIndices: new Uint8Array([0, 1]),
    edgeFlags: new Uint8Array([b3.b3MeshEdgeFlags.allFlatEdges, b3.b3MeshEdgeFlags.allFlatEdges]),
    identifyEdges: true,
})!;
const ice = { ...b3.b3DefaultSurfaceMaterial(), friction: 0.05 };
const rubber = { ...b3.b3DefaultSurfaceMaterial(), friction: 0.9 };
b3.b3CreateMeshShape(staticBody, b3.b3DefaultShapeDef(), floorData, scale, [ice, rubber]);
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-triangle-mesh">
      <img src="./examples/public/screenshots/example-triangle-mesh.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Triangle Mesh</strong>
    </a>
  </td>
  </tr>
</table>

### Compound Shapes (Static Only)

Compound shapes combine multiple child shapes on a single body. **In box3d, compound shapes are static-only** - `b3_dynamicBody` and `b3_kinematicBody` will reject compound shapes.

```ts
// Compound shapes combine multiple child shapes on a single body.
// In box3d, compounds are static-only -- the body type must be b3_staticBody.
const compoundBodyDef = b3.b3DefaultBodyDef();
compoundBodyDef.type = b3.b3BodyType.b3_staticBody;
const compoundBody = b3.b3CreateBody(world, compoundBodyDef);

const IDENTITY_QUAT: b3Quat = [0, 0, 0, 1];

// Each child is a convex hull plus the transform placing it on the body.
// (position is a b3Vec3, quaternion a b3Quat.) Build box hulls from their corners:
function boxHull(hx: number, hy: number, hz: number) {
    return b3.b3CreateHull([
        -hx, -hy, -hz,  hx, -hy, -hz,  hx, -hy, hz,  -hx, -hy, hz,
        -hx,  hy, -hz,  hx,  hy, -hz,  hx,  hy, hz,  -hx,  hy, hz,
    ])!;
}

const spec = {
    hulls: [
        { hull: boxHull(0.5, 2, 0.5), transform: { position: [-2, 0, 0], quaternion: IDENTITY_QUAT } }, // left wall
        { hull: boxHull(0.5, 2, 0.5), transform: { position: [ 2, 0, 0], quaternion: IDENTITY_QUAT } }, // right wall
        { hull: boxHull(2.5, 0.5, 0.5), transform: { position: [0, -1, 0], quaternion: IDENTITY_QUAT } }, // floor
    ],
};

// Compound data is NOT copied into the world -- keep it (and its hulls) alive for
// as long as the shape exists, then free it after the body/world is destroyed.
const compoundData = b3.b3CreateCompound(spec)!;
b3.b3CreateBakedCompoundShape(compoundBody, b3.b3DefaultShapeDef(), compoundData);
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-static-compound">
      <img src="./examples/public/screenshots/example-static-compound.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Static Compound</strong>
    </a>
  </td>
  </tr>
</table>

### Convex Decomposition (V-HACD)

Triangle meshes are meant for static geometry, so for a concave object that has to move, box3d.js bundles [V-HACD](https://github.com/kmammou/v-hacd) to split them into convex pieces. On a dynamic or kinematic body, each piece becomes its own hull shape on the same body: the pieces move as one rigid object and never collide with each other. On a static body, put the pieces into one compound shape instead.

```ts
// One call: V-HACD splits the mesh into convex pieces, and each piece becomes a
// hull shape on the body, all inside wasm. Works on dynamic and kinematic bodies.
const decompBodyDef = b3.b3DefaultBodyDef();
decompBodyDef.type = b3.b3BodyType.b3_dynamicBody;
const decompBody = b3.b3CreateBody(world, decompBodyDef);

const shapes = b3.b3CreateConvexDecompositionShapes(decompBody, sd, concavePositions, concaveIndices, {
    maxConvexHulls: 16,     // keep this modest for dynamic bodies: one shape per piece
    maxVerticesPerHull: 32, // box3d hulls are capped at 255 half-edges
});
console.log(`${shapes.count} hull shapes, ${shapes.skipped} pieces skipped`);

// shape ids come back packed; read them with the shape id reader
const shapeId = b3.createShapeId();
for (let i = 0; i < b3.getNumShapeIds(shapes); i++) {
    b3.getShapeIdAt(shapeId, shapes, i);
}
```

The result follows the same `{ count, data }` layout as the other shape id buffers, plus a `skipped` count. A piece is skipped only when box3d can't build a hull from it, even after retrying with smaller vertex budgets (box3d hulls are capped at 255 vertices, faces and half-edges).

```ts
// Promise variant (the recommended path): V-HACD runs off the main thread, so the page
// keeps rendering. Multithreaded builds use a background thread, single-threaded browser
// builds a Web Worker; Node runs it synchronously. Create the body disabled so it can't
// fall before its shapes exist, then enable it once the Promise resolves.
const asyncBodyDef = b3.b3DefaultBodyDef();
asyncBodyDef.type = b3.b3BodyType.b3_dynamicBody;
asyncBodyDef.isEnabled = false;
const asyncBody = b3.b3CreateBody(world, asyncBodyDef);

const asyncShapes = await b3.b3CreateConvexDecompositionShapesAsync(
    asyncBody, sd, concavePositions, concaveIndices, { useThreads: true },
);
b3.b3Body_Enable(asyncBody);
```

In the multithreaded builds, the Promise variants run V-HACD on a thread of their own, and `useThreads: true` also runs its internal stages on 8 more threads. The Promise variants' threads start on demand when the pool has none idle. The blocking call needs all 8 idle in the pool (`pthreadPoolSize`) and runs without them otherwise; it also spin-waits on the browser main thread, so prefer the Promise variant (or a Web Worker) there.

```ts
// Static bodies: put every piece into one compound shape instead.
const decomposition = await b3.b3ComputeConvexDecompositionAsync(concavePositions, concaveIndices, { maxConvexHulls: 32 });
const { compound } = b3.b3CreateDecompositionCompound(decomposition, { ...b3.b3DefaultSurfaceMaterial(), friction: 0.8 });

const levelBodyDef = b3.b3DefaultBodyDef();
levelBodyDef.type = b3.b3BodyType.b3_staticBody;
const levelBody = b3.b3CreateBody(world, levelBodyDef);
b3.b3CreateBakedCompoundShape(levelBody, b3.b3DefaultShapeDef(), compound!);
// the shape references the compound: b3DestroyCompound(compound) after the body/world is gone
```

```ts
// Decomposition is slow (it voxelizes the mesh), so precompute it for shipped assets.
// The packed form is two typed arrays: store them, then rebuild shapes without V-HACD.
const packed = b3.b3ComputeConvexDecomposition(concavePositions, concaveIndices);
const saved = { points: packed.points.buffer, offsets: packed.offsets.buffer }; // e.g. write to disk

const loaded = { points: new Float32Array(saved.points), offsets: new Uint32Array(saved.offsets) };
const cachedBody = b3.b3CreateBody(world, decompBodyDef);
b3.b3CreateConvexDecompositionShapesFromPacked(cachedBody, sd, loaded);

// one Float32Array of xyz points per piece, and back
const pieces = b3.b3UnpackConvexDecomposition(loaded);
const repacked = b3.b3PackConvexDecomposition(pieces);
```

#### Keeping openings open: the surface merge

V-HACD cuts the mesh into many small pieces and then merges them down to `maxConvexHulls` by volume. An opening is cheap in volume, so that merge can close a doorway or a window, and it stops as soon as the budget is met, however many pieces could still merge for free. With a `surfaceMerge` option box3d decomposes the mesh with a merge of its own (`b3MergeConvexPieces` in the engine). Neighboring pieces merge cheapest first, the way [HACD](https://kmamou.blogspot.com/2011/10/hacd-hierarchical-approximate-convex.html) collapses the edges of its dual graph. The cost of a merge is the depth of open space the merged hull would seal, measured as Roblox describes in [A Search for Better Convex Decomposition](https://medium.com/@val.v.gorbunov/a-search-for-better-convex-decomposition-671ea647cec): points are sampled on the mesh triangles, a ray is cast outward from each, and the run of the ray inside the hull is what the hull seals there. Merging stops when the next merge would seal more than a limit, and by default the merge finds that limit itself, with a sweep (next section).

The pieces it starts from are the triangles of the mesh itself, as in HACD and the Roblox article, and V-HACD does not run. Nothing snaps to a voxel grid, so the pieces start on the surface and a mesh made of flat faces comes apart exactly.

```ts
// Decompose with the surface merge. It starts from the triangles of the mesh, finds how much
// open space a hull may seal by itself, with a sweep, and the hull count follows from the
// shape. maxConvexHulls is a cap that is only met by force; 0 is none.
const merged = b3.b3ComputeConvexDecomposition(concavePositions, concaveIndices, {
    surfaceMerge: true,
    maxConvexHulls: 32,
});
console.log(`${merged.offsets.length - 1} hulls, sealing at most ${merged.maxConcavity} m`);

// Or give the limit yourself: with the mesh in meters, an opening wider than 5 cm stays
// open here.
const mergedToLimit = b3.b3ComputeConvexDecomposition(concavePositions, concaveIndices, {
    maxConcavity: 0.05,
    sweep: false,
});
```

- The limit is a length in mesh units. A doorway reads as its width, so a limit of 5 cm aims to keep every opening wider than 5 cm, while a sliver of hull lying against a wall reads as its thickness. Two things can seal more: merges forced by `maxConvexHulls`, and an opening thin enough to fall between the sample points (`concavitySamples`).
- To give the limit yourself, pass `maxConcavity` with `sweep: false`. A `maxConcavity` alone also turns the merge on, and then caps the sweep: no step merges to a looser limit.
- The hull count follows from the shape and the limit: a wall with a doorway needs 3 hulls, at every limit the sweep tries, where V-HACD spends the 16 it was given. `maxConvexHulls` stays a hard cap, also across gaps between parts of the mesh that do not touch. When the limit leaves more hulls than that, merging goes on past it, still shallowest first, and `maxConcavity` on the result reports what that sealed. For the merge a `maxConvexHulls` of 0 is no budget.
- The result carries `concavities` (one per piece) and `maxConcavity`, the depth each hull seals.
- The mesh should be closed, since the outward side of each triangle comes from the mesh's signed volume. Either winding works and gives the same hulls. It may be made of several closed parts, also parts that touch or pass into each other: a face pressed against another part, or buried in it, is not open space. Every coordinate must be finite.
- A merged hull keeps at most 44 vertices, the most a box3d hull always fits under its cap of 128 edges, whatever `maxVerticesPerHull` asks.
- The hulls can overlap where they meet. A dynamic body that takes its mass from its shapes then weighs more than the solid, and its center of mass can shift: set the body's mass yourself where that matters. The benchmark's `overlap` column shows how much.
- It is quick on small meshes, since V-HACD does not run: the test meshes take from 20 ms to 0.6 s. The time grows with the triangle count, where V-HACD's follows its voxel resolution. On a torus it is 0.4 s at 1,500 triangles, 2.1 s at 25,000 and 3.9 s at 74,000, where V-HACD takes about 5 s at any of those.
- The hulls follow the surface, so the inside of a thick solid is not always covered. Merged to 5 cm, a mug with a wall 8 cm thick loses 4.8% of its volume, where V-HACD loses 1.4%.

![A wall with a doorway: V-HACD with 16 hulls, the surface merge to 5 cm under the same budget, and the surface merge to 5 cm alone](./docs/images/decomposition/doorway.png)

`pnpm bench:decomposition:quality` compares the surface merge at a limit of 5 cm with V-HACD on a set of test meshes: hull count, time, the deepest open space sealed, and the volume the hulls cover outside the mesh or miss inside it.

#### How many hulls: the sweep

How many hulls a mesh needs depends on the limit, and the right limit is rarely known up front. So by default the surface merge sweeps it: the pieces are merged at a series of loosening limits, and the step with the best trade between few hulls and little sealed is kept. Each limit carries on from the hulls the one before left, so the whole sweep takes about as long as a single merge, and the hull count never rises along it. `b3SweepConvexDecomposition` is the same decomposition, returned with what the sweep saw.

```ts
// What did the merge's sweep see? b3SweepConvexDecomposition is a decomposition with the
// surface merge on, returned with every limit tried and the step kept.
const sweep = b3.b3SweepConvexDecomposition(concavePositions, concaveIndices);
for (const step of sweep.steps) {
    console.log(`limit ${step.maxConcavity} m: ${step.hullCount} hulls sealing ${step.sealedDepth} m`);
}
const keptStep = sweep.steps[sweep.best];
console.log(`kept ${keptStep.hullCount} hulls, merged to a limit of ${keptStep.maxConcavity} m`);

// its hulls are a decomposition like any other
const sweptBody = b3.b3CreateBody(world, decompBodyDef);
b3.b3CreateConvexDecompositionShapesFromPacked(sweptBody, sd, sweep.decomposition);

// The sweep's options, with their defaults. They are the same wherever the surface merge
// runs: a decomposition, b3MergeConvexDecomposition and b3SweepConvexDecomposition.
const tuned = await b3.b3ComputeConvexDecompositionAsync(concavePositions, concaveIndices, {
    surfaceMerge: true,
    sweep: true,            // false merges once, to maxConcavity
    // minConcavity: 0.5% of the bounding box diagonal, the tightest limit tried
    // maxConcavity: 8% of the bounding box diagonal, the loosest limit tried
    sweepSteps: 9,          // limits, spread geometrically between the two
    hullWeight: 1,          // above 1 keeps fewer hulls, below 1 a closer fit
    sweepStep: -1,          // the step to keep, or -1 to let the sweep choose
    concavitySamples: 8192, // points sampled on the mesh surface
});

// To choose by a rule of your own, read the steps and decompose again with sweepStep set to
// the one you settle on: here the loosest whose hulls seal under 10 cm, if any does.
const underTen = sweep.steps.reduce((found, step, i) => (step.sealedDepth < 0.1 ? i : found), -1);
const mergedUnderTen = underTen < 0
    ? null
    : b3.b3ComputeConvexDecomposition(concavePositions, concaveIndices, {
          surfaceMerge: true,
          sweepStep: underTen,
      });
```

- By default the sweep runs 9 limits from 0.5% to 8% of the diagonal of the mesh's bounding box, each 1.41 times the one before. On a wall 4 m wide and 3 m tall that is 2.5 cm to 40 cm. `minConcavity`, `maxConcavity` and `sweepSteps` change the range and the count.
- The step kept: hull count and sealed depth are each scaled by their largest value in the sweep, and the step nearest to no hulls and nothing sealed wins. Where two steps score about the same, a small change to the mesh can tip the choice. `hullWeight` leans it: above 1 toward fewer hulls, below 1 toward a closer fit.
- To keep another step, decompose again with `sweepStep` set to its index, as the snippet does. The Promise variants and their cache take it like any other option.
- From `b3SweepConvexDecomposition`, `steps[i]` has the limit (`maxConcavity`), the `hullCount` and the `sealedDepth` its hulls really seal, `best` is the index of the step kept, and `decomposition` has its hulls. It takes a decomposition's options and gives the hulls `b3ComputeConvexDecomposition` gives with `surfaceMerge`.
- On a mesh made of flat faces the steps often all give the same hulls, sealing nothing, and the first is kept. On a curved one every hull saved costs depth, and the step kept is a trade.
- The step kept is a heuristic over this sweep, and it moves with the range swept. It is not a proof of the fewest hulls possible: the merge is greedy and can only join the pieces it started from.
- `maxConvexHulls` is a budget every step meets. It is 32 by default, as for any decomposition, so a mesh that wants more hulls at the tight end of the sweep needs it raised, or set to 0 for none. A budget that is never reached changes nothing.
- A decomposition with `surfaceMerge` goes through the Promise variants and their cache like any other. `b3SweepConvexDecompositionAsync` is not cached. It keeps the work off the calling thread where it can: on a thread of its own in the multithreaded builds, in a Web Worker in the single-threaded builds in a browser. In single-threaded Node it runs on the calling thread, and the Promise resolves once it is done.

`pnpm bench:decomposition:quality --sweep` prints the sweep of each test mesh and the step kept.

#### Merging pieces of your own

`b3MergeConvexDecomposition` runs the merge on its own over any packed decomposition, against the mesh it was cut from: V-HACD output with a generous hull budget, or a stored asset. The pieces it is handed are where it starts, so it can only be as tight as they are: V-HACD's pieces reach past the surface by about a voxel, and a wall with a doorway comes out as 4 hulls that seal 10 cm, where the merge from the triangles gives 3 that seal nothing. In return V-HACD's pieces fill the inside of a thick solid.

```ts
// The merge runs on its own over a decomposition from anywhere: here V-HACD output with a
// generous hull budget, whose pieces fill the inside of the solid.
const vhacdPieces = b3.b3ComputeConvexDecomposition(concavePositions, concaveIndices, { maxConvexHulls: 1000 });
const remerged = b3.b3MergeConvexDecomposition(concavePositions, concaveIndices, vhacdPieces, {
    maxConvexHulls: 16, // optional budget: merging goes on past the limit to meet it
});
const remergedBody = b3.b3CreateBody(world, decompBodyDef);
b3.b3CreateConvexDecompositionShapesFromPacked(remergedBody, sd, remerged);
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-convex-decomposition">
      <img src="./examples/public/screenshots/example-convex-decomposition.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Convex Decomposition</strong>
    </a>
  </td>
  </tr>
</table>

### Resizing and Disabling Shapes

```ts
// Resize or reshape a hull shape in place: the hull is baked with a transform and a
// (non-uniform) scale, then copied into the shape. Pass updateBodyMass = false to
// batch several changes and call b3Body_ApplyMassFromShapes once.
const crate = b3.b3CreateBoxShape(body, sd, 0.5, 0.5, 0.5);
const unitCube = b3.b3CreateHull([
    -0.5, -0.5, -0.5,  0.5, -0.5, -0.5,  0.5, 0.5, -0.5,  -0.5, 0.5, -0.5,
    -0.5, -0.5,  0.5,  0.5, -0.5,  0.5,  0.5, 0.5,  0.5,  -0.5, 0.5,  0.5,
])!;
const resized = b3.b3Shape_SetBakedHull(crate, unitCube, { position: [0, 0.5, 0], quaternion: [0, 0, 0, 1] }, [2, 1, 4], true);
if (!resized) console.warn('degenerate hull; the shape is unchanged');
b3.b3DestroyHull(unitCube);

// Take a shape out of the simulation without destroying it: no contacts, sensor
// overlaps or query hits while disabled (its mass still counts).
b3.b3Shape_Disable(crate);
b3.b3Shape_IsEnabled(crate); // false
b3.b3Shape_Enable(crate);
```

### Crush Zones

A contact between rigid shapes stops what hits it within one step. `b3ShapeDef.crush` (a `b3ShapeCrush`, also `b3Shape_SetCrush` and `b3Shape_GetCrush`) gives a shape on a dynamic body a crush zone, as the nose of a car has: its contacts push with a limited force, so a hard hit slows the body over a distance. The shapes overlap while that lasts, by no more than the zone's depth, and then the body is pushed back out at up to its rebound speed. A contact that needs less than the force, such as the body at rest on the ground, is solved as any other. Stopping from a speed v uses v² ÷ (2 × force ÷ mass) of the depth; a faster hit uses all of it and loses the rest of its speed there at once. Against another dynamic body the force slows both, and the contact still keeps the two from turning against each other across the face, as a rigid one does. Static geometry thinner than the depth can let the shape through, and two bodies closing faster than the depth in a step use it up before the contact first pushes. The car bodies of `box3d.js/wheeled-vehicles` use it for their nose and tail.

```ts
// A crush zone: against static bodies the shape pushes with at most `force` (N), so a hard
// hit slows its body over up to `depth` (m) of overlap instead of stopping it within one
// step, then pushes it back out at up to `reboundSpeed` (m/s).
const bumperDef = b3.b3DefaultShapeDef();
bumperDef.crush = { force: 20000, depth: 0.3, reboundSpeed: 1 };
const bumper = b3.b3CreateBoxShape(body, bumperDef, 0.5, 0.2, 0.2);
// Or on a shape that exists. The force over the body's mass is how hard the zone slows it:
// 200 m/s^2 here, with the mass read once every shape is on the body.
b3.b3Shape_SetCrush(bumper, { force: 200 * b3.b3Body_GetMass(body), depth: 0.3, reboundSpeed: 1 });
b3.b3Shape_GetCrush(bumper).depth; // 0.3
// A force of 0 makes the shape rigid again
b3.b3Shape_SetCrush(bumper, { force: 0, depth: 0, reboundSpeed: 0 });
```

## Joints

Joints constrain the relative motion between two bodies. All joint defs share a `bodyIdA` / `bodyIdB` pair. Joint frames (`frameA`, `frameB`) are local-space transforms that define where and how the joint attaches.

**Axis conventions:**
- Revolute: rotates about the joint frame's local **Z**-axis
- Prismatic: slides along the joint frame's local **X**-axis
- Cylindrical: rotates about frame A's local **X**-axis and slides along `localSlideAxisA` (also **X** by default)
- Spherical: cone centered on frame **Z**

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-hinge-motor">
      <img src="./examples/public/screenshots/example-hinge-motor.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Hinge Motor</strong>
    </a>
  </td>
  </tr>
</table>

### Revolute (Hinge)

```ts
// Revolute joint: rotates around the joint frame's local Z-axis.
// To hinge around world Y, rotate the frame +90 deg about X (local Z -> world Y).
// All joint bodies and frames live on `def.base`. A local frame is a b3Transform:
// { position: b3Vec3, quaternion: b3Quat }.
const revoluteDef = b3.b3DefaultRevoluteJointDef();
revoluteDef.base.bodyIdA = anchor;
revoluteDef.base.bodyIdB = pendulum;
revoluteDef.base.localFrameA = { position: [0, -1, 0], quaternion: IDENTITY_QUAT };
revoluteDef.base.localFrameB = { position: [0,  1, 0], quaternion: IDENTITY_QUAT };
b3.b3CreateRevoluteJoint(world, revoluteDef);
```

### Revolute Motor

```ts
// Motorized revolute joint: the motor drives the hinge at a target angular speed
const motorDef = b3.b3DefaultRevoluteJointDef();
motorDef.base.bodyIdA = anchor;
motorDef.base.bodyIdB = pendulum;
motorDef.base.localFrameA = { position: [0, -1, 0], quaternion: IDENTITY_QUAT };
motorDef.base.localFrameB = { position: [0,  1, 0], quaternion: IDENTITY_QUAT };
motorDef.enableMotor = true;
motorDef.motorSpeed = 2.0;          // rad/s
motorDef.maxMotorTorque = 10000;    // must be large enough to overcome inertia
const motorJoint = b3.b3CreateRevoluteJoint(world, motorDef);

// Adjust speed at runtime
b3.b3RevoluteJoint_SetMotorSpeed(motorJoint, 4.0);
```

### Weld (Fixed)

```ts
// Weld joint: locks two bodies together rigidly (no relative motion)
const weldDef = b3.b3DefaultWeldJointDef();
weldDef.base.bodyIdA = anchor;
weldDef.base.bodyIdB = pendulum;
weldDef.base.localFrameA = { position: [0, -1, 0], quaternion: IDENTITY_QUAT };
weldDef.base.localFrameB = { position: [0,  1, 0], quaternion: IDENTITY_QUAT };
b3.b3CreateWeldJoint(world, weldDef);
```

### Distance

```ts
// Distance joint: maintains a target distance between two local anchor points
const distanceDef = b3.b3DefaultDistanceJointDef();
distanceDef.base.bodyIdA = anchor;
distanceDef.base.bodyIdB = pendulum;
distanceDef.base.localFrameA = { position: [0, -1, 0], quaternion: IDENTITY_QUAT };
distanceDef.base.localFrameB = { position: [0,  1, 0], quaternion: IDENTITY_QUAT };
distanceDef.length = 2.0; // desired distance in metres
b3.b3CreateDistanceJoint(world, distanceDef);
```

Springs can also be given in physical units (stiffness and damping), which keeps the force independent of the body masses:

```ts
// Distance-joint spring in physical units: force = -stiffness * stretch - damping * stretchSpeed,
// independent of the attached masses. Overrides hertz / dampingRatio when either is positive.
const springDef = b3.b3DefaultDistanceJointDef();
springDef.base.bodyIdA = anchor;
springDef.base.bodyIdB = pendulum;
springDef.length = 2.0;
springDef.enableSpring = true;
springDef.springStiffness = 400; // N/m
springDef.springDamping = 20;    // N*s/m
const spring = b3.b3CreateDistanceJoint(world, springDef);
b3.b3DistanceJoint_SetSpringStiffness(spring, 800, 20);
```

### Spherical (Ball and Socket)

```ts
// Spherical (ball-and-socket) joint: allows free rotation in all directions.
// Optionally constrain the cone angle to limit how far B can swing from A's Z-axis.
const sphericalDef = b3.b3DefaultSphericalJointDef();
sphericalDef.base.bodyIdA = anchor;
sphericalDef.base.bodyIdB = pendulum;
sphericalDef.base.localFrameA = { position: [0, -1, 0], quaternion: IDENTITY_QUAT };
sphericalDef.base.localFrameB = { position: [0,  1, 0], quaternion: IDENTITY_QUAT };
b3.b3CreateSphericalJoint(world, sphericalDef);
```

### Prismatic (Slider)

```ts
// Prismatic joint: slides along the joint frame's local X-axis
const prismaticDef = b3.b3DefaultPrismaticJointDef();
prismaticDef.base.bodyIdA = anchor;
prismaticDef.base.bodyIdB = pendulum;
prismaticDef.base.localFrameA = { position: [0, 0, 0], quaternion: IDENTITY_QUAT };
prismaticDef.base.localFrameB = { position: [0, 0, 0], quaternion: IDENTITY_QUAT };
prismaticDef.enableLimit = true;
prismaticDef.lowerTranslation = -2.0;
prismaticDef.upperTranslation =  2.0;
b3.b3CreatePrismaticJoint(world, prismaticDef);
```

### Cylindrical (Slide and Spin)

```ts
// Cylindrical joint: B rotates about frame A's X-axis and slides along localSlideAxisA
// (frame A X by default, so it slides along the same axis it spins about).
const cylindricalDef = b3.b3DefaultCylindricalJointDef();
cylindricalDef.base.bodyIdA = anchor;
cylindricalDef.base.bodyIdB = pendulum;
cylindricalDef.base.localFrameA = { position: [0, -2, 0], quaternion: IDENTITY_QUAT };
cylindricalDef.base.localFrameB = { position: [0,  0, 0], quaternion: IDENTITY_QUAT };
cylindricalDef.enableLimit = true;          // translation limit, metres
cylindricalDef.lowerTranslation = -0.5;
cylindricalDef.upperTranslation =  0.5;
cylindricalDef.enableAngularMotor = true;   // spin about the axis
cylindricalDef.angularMotorSpeed = 2.0;     // rad/s
cylindricalDef.maxMotorTorque = 100;
const cylindrical = b3.b3CreateCylindricalJoint(world, cylindricalDef);

// Linear and angular springs, limits and motors each have setters; read the state back
b3.b3CylindricalJoint_EnableSpring(cylindrical, true);
b3.b3CylindricalJoint_SetTargetTranslation(cylindrical, 0.25);
b3.b3CylindricalJoint_EnableAngularLimit(cylindrical, true);
b3.b3CylindricalJoint_SetAngularLimits(cylindrical, -Math.PI / 2, Math.PI / 2);
b3.b3Joint_WakeBodies(cylindrical); // setters don't wake sleeping bodies
const slide = b3.b3CylindricalJoint_GetTranslation(cylindrical);
const spin = b3.b3CylindricalJoint_GetAngle(cylindrical);

// Slide along a different direction in frame A (e.g. a tilted wheel suspension)
cylindricalDef.localSlideAxisA = [0, 1, 0];
b3.b3CreateCylindricalJoint(world, cylindricalDef);
```

### Wheel (Suspension)

```ts
// Wheel joint: revolute + suspension spring; models a vehicle wheel
const wheelDef = b3.b3DefaultWheelJointDef();
wheelDef.base.bodyIdA = anchor;
wheelDef.base.bodyIdB = pendulum;
wheelDef.base.localFrameA = { position: [0, -1, 0], quaternion: IDENTITY_QUAT };
wheelDef.base.localFrameB = { position: [0,  0, 0], quaternion: IDENTITY_QUAT };
wheelDef.enableSuspensionSpring = true;
wheelDef.suspensionHertz = 4.0;         // spring frequency (Hz)
wheelDef.suspensionDampingRatio = 0.7;  // 0 = undamped, 1 = critically damped
b3.b3CreateWheelJoint(world, wheelDef);
```

## WheeledVehicles

`b3CreateWheeledVehicle` turns a dynamic body into a drivable car. Each wheel casts against the world once per step (a rounded cylinder by default; set the wheel's `castType` to `b3_wheeledVehicleCastSphere` or `b3_wheeledVehicleCastRay` for a sphere or a ray), and is solved as a soft suspension plus a tire with a slip curve in every substep. The engine, clutch, gearbox and differentials are solved together once per step, so wheelspin, engine braking and limited slip fall out of the same model. A differential can limit slip in two ways: `limitedSlipRatio` moves torque to the slower wheel once the wheel speeds are that far apart, up to all of it, and `preloadTorque`, `accelerationLock` and `decelerationLock` model the clutches of a plate differential (or the gears of a Torsen), which pass a limited torque to the slower wheel: a fixed preload plus a share of the torque going through the differential, under power and off it. Driving assists (traction control, launch control, ABS, a sticky tire that holds the car on slopes, counter steer, air control, self righting) are on top and can each be turned off. WheeledVehicles are not supported in recorded worlds.

```ts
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
```

### Driving

```ts
// forward: -1..1 (the automatic gearbox brakes first, then selects reverse), steer: -1 left
// to 1 right, brake and handbrake: 0..1. Input wakes the chassis.
b3.b3WheeledVehicle_SetInput(vehicle, { forward: 1, brake: 0, steer: -0.3, handbrake: 0 });
b3.b3World_Step(world, 1 / 60, 4);
```

### Reading the Vehicle State

```ts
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
```

Each wheel record also has the surface material of the ground under the wheel, `groundMaterial`: its `friction`, `restitution`, `rollingResistance` and `userMaterialId`, the material of the triangle, height field cell or compound child the wheel stands on (among the ground shape's materials, the first with that `userMaterialId`; if none has it, which only happens when the shape's materials were changed after the step, its first material), all zero while the wheel is in the air. Its `userMaterialId` is the wheel's own. It comes in the same call as the rest, so reading the ground needs no query per wheel.

To place wheel meshes under the chassis mesh, read the wheels in chassis space instead. `b3WheeledVehicle_GetWheelLocalData(out, wheeledVehicleId)` fills a `Float32Array` with every wheel in one call and returns the wheel count. Each wheel takes `B3_WHEELED_VEHICLE_WHEEL_LOCAL_STRIDE` (11) floats: the position (the attachment point lowered along the chassis up axis by the suspension length), the rotation (steer about the chassis up axis, then spin about the axle), then the raw `rotationAngle`, `angularVelocity`, `steerAngle` and `suspensionLength`. Multiplying this pose by the chassis transform reproduces `b3WheeledVehicle_GetWheelTransform`, for any chassis axes, so a wheel mesh parented to the chassis mesh can take it as is. To draw the wheels between physics steps, keep the previous step's readout, unwrap each wheel's spin with `angularVelocity`, and blend, as below. `b3WheeledVehicle_GetWheelLocalTransform(outPosition, outRotation, wheeledVehicleId, wheelIndex)` reads one wheel.

```ts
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
```

### Live Tuning

```ts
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
```

### Turbos and Superchargers

`b3WheeledVehicleTurbo` (in the definition as `turbo`, live through `b3WheeledVehicle_SetTurbo`) adds forced induction to the engine: up to two compressor stages, each with a gain, an rpm range where its boost builds, a lag that shortens with rpm and load, and a shaft that keeps spinning through shifts and short lifts while the boost itself dumps. The pedal asks for a share of the fully boosted torque, so boost builds near full pedal. That covers a single turbo, a sequential twin, a supercharger (no lag, plus a parasitic drive loss) and rally anti-lag. The default is naturally aspirated. `state.boost` reads the current boost, in both `b3WheeledVehicle_GetState` and the packed readout.

```ts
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
```

### Tire Temperature

Every tire has a temperature, in degrees Celsius: `temperature` in the wheel state and in the state buffer's wheel records. The work the tire does heats it (its force times the speed the contact patch slides at, plus rolling resistance) and it cools toward `tire.ambientTemperature`, faster the faster the car moves. A stop from 100 km/h warms the default car's front tires by about 3 °C, and a long slide or a burnout by far more. `tire.heatCapacity`, `tire.coolingRate` and `tire.coolingSpeedRate` set how fast it warms and cools.

By default the grip does not depend on it. Set `tire.temperatureGrip` to the share of grip a tire loses far from `tire.optimalTemperature`, cold or overheated; `tire.temperatureRange` is how many degrees away half of that is lost. The car then has less grip until its tires warm up, and loses some again when they are overheated by sliding. `b3WheeledVehicle_SetTireTemperature` sets a tire's temperature, and `b3WheeledVehicle_Reset` returns it to ambient. Among the presets the GT-86R uses it (less at each less realistic level, and not at all at the arcade level), and `warmWheeledVehicleTires(b3, vehicle)` from `box3d.js/wheeled-vehicles` sets every tire to its best temperature.

```ts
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
```

### Ground Surfaces

A car handles as the ground under each wheel. The engine scales every tire coefficient by the friction of the ground shape a wheel stands on, against the default friction of 0.6 (the grip the tires are tuned on): on a shape with friction 0.3 a tire has half its grip. Loose and soft ground changes more than the grip, so `box3d.js/wheeled-vehicles` has ground surfaces (`groundSurfaces`): `asphalt`, `concrete`, `wetAsphalt`, `dirt`, `gravel`, `grass`, `sand`, `snow` and `ice`. Each is a friction for the ground's material and changes to the car's own tire: on gravel it peaks at a larger slip and keeps most of its grip when it slides, sand and grass drag at the wheels, ice lets go early and at once. `groundSurfaceMaterial(b3, name)` makes the material, with the surface's `userMaterialId` so the car can tell where it is. `createGroundHandling(b3, vehicle)` returns an object whose `update()` you call before each world step: a wheel that has come onto another surface gets its tire changed for it, `surfaces` names the surface under each wheel, and `materials` holds the surface material under each wheel (friction, restitution, rolling resistance and userMaterialId, on any ground), all from the one state buffer read `update()` makes. Change a wheel afterwards through its `setWheel`, so the surface's changes stay on top. `b3CreateHeightField` takes `materialIndices`, one per cell, and `b3CreateHeightFieldShape` the materials they pick from, as a mesh does per triangle, so one terrain can be a gravel road through grass. Your own surfaces work the same way: give `createGroundHandling` a table of them as `surfaces`.

```ts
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
```

### Presets

`box3d.js/wheeled-vehicles` exports ready tuned cars: the four original presets (`fwd` hatchback, `rwd` sports car, `awd` road car, `offroad`) and 60 matrix presets: a sports car, a rally car, a supercar, a Toyoda GT-86R (`gt86r`), a Handa Civik Type RS of 1997 (`civik`) and a Subaro Imprezza WRS STi of 2004 (`imprezza`), those three built from their published specifications and fitted to telemetry recorded from the stock cars, and a go kart (`kart`), each at five realism levels (100, 75, 50, 25 and 0 for arcade) and with the drivetrains it comes with (`drives` on the car): the sports car and the rally car as FWD, RWD and AWD, the supercar as RWD and AWD, the GT-86R as RWD, the Civik as FWD and the Imprezza as AWD. They are named `<car>-<realism>-<drive>`, for example `rally-50-awd`. They are built in layers: the car (`wheeledVehicleCars`), then the drivetrain (`drivetrainLayers`), then a realism table shared by every car (`realismLevels`), then an optional turbo type (`turboTypes`), then an optional tire compound (`tireCompounds`: `sport`, `semiSlick` or `slick`, the same car with 7%, 15% or 30% more grip and its brakes, steering and roll sized to it; `applyTireCompound(def, name)` fits one to a def that has its car, drivetrain and realism layers). It is plain JavaScript with no imports, so it also runs in Node. The presets are tuned for keyboard players driving through two driver aids applied to the steer input: `createSteeringSmoother`, which eases the input toward the key so the car turns in gently instead of in one step, and `createSteeringLimiter`, which caps the steer angle near the front tires' grip limit (tighter while braking); without the limiter, full lock at speed can spin the less realistic cars.

A preset's `halfExtents` is the box its inertia is tuned with, not what the car should collide as. `createWheeledVehicleChassis` gives the chassis body four hulls in its place: the nose, middle and tail of a body as wide as the tires' outer faces (a wheel that reaches into a wall or another car is taken to be standing on it, which throws the car into the air), with its corners and lower edges cut, sides that start just under the center of mass so a hit from the side does not tip the car and a floor that clears a 20° crest, and a cabin. The nose and the tail are crush zones (`b3ShapeDef.crush`, a `b3ShapeCrush`): against a wall or another car they push with a limited force (27 g of the car's mass, `wheeledVehicleBodyCrush`, for each pair of hulls that touch: a nose that meets another car's nose and middle at once pushes with up to twice that), so the car is slowed over up to 0.4 m and comes back at up to 1.2 m/s, instead of stopping within one step. Into a wall at 50 km/h the sports car is stopped over 67 ms at 26 g, 0.34 m in; over the 49 presets it was measured on that is 50 to 67 ms and 26 to 49 g. Bodywork has a friction of 0.15, so the car slides along a wall. Another car is not ground: the hulls are in a collision category of their own, `wheeledVehicleBodyCategory`, which every preset's wheel casts skip (`wheelsIgnoreCars(def)` does the same for a definition built by hand), so a wheel never stands on another car and two cars meet body to body. The body keeps the mass data of the box, so the car drives the same. `createAirLeveling` returns a function to call before each world step: while every wheel is off the ground it turns the car toward the slope it is about to land on, with a pull of 12 times the car's own air control (so not at all at 100% realism, which has none). Without it the throttle held through a jump pitches the nose down and the car lands on it.

```ts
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
```

The vehicle example has a tuning panel, `examples/src/vehicle-settings.ts`, which live-edits the chassis mass and center of mass, suspension, wheels, tires, anti-roll bars, engine, turbo, transmission, drivetrain, steering and assists of any vehicle. Wheel positions, the chassis axes and the cast filter are not in the panel; change them with the `b3WheeledVehicle_Set*` setters. The presets it drives come from `box3d.js/wheeled-vehicles`.

The example, a preset showcase, swaps between 60 presets while you drive: twelve cars (the sports car and the rally car as FWD, RWD and AWD, the supercar as RWD and AWD, a Toyoda GT-86R as RWD, a Handa Civik Type RS (EK-9) as FWD, a Subaro Imprezza WRS STi as AWD and a go kart as RWD), each at five realism levels from 100% realistic to arcade. They are built in layers (the car, then the drivetrain, then a realism table shared by every car), and `examples/scripts/vehicle-metrics.mjs` measures any preset (0-100, top speed, braking, lateral g, a step steer, a handbrake turn, self righting and rough ground) against targets taken from real cars of each class (the kart's are ranges around what it reads: no test figures were found for one). The kart is for a flat circuit: its arcade preset does not pass `vehicle-crash.mjs` yet, and on the mountain pass run uphill with the keyboard driver only `kart-25-rwd` finishes: the other four go over. Its terrain menu also has two race tracks, a paved circuit and an off-road stage, each with corners, climbs and descents, a section of bumps of different sizes and a lap timer, and a mountain pass, run downhill or uphill against the clock: 5.5 km and 323 m of climb with five hairpins in a row and guardrails along the drops, traced from the road of a low poly map by Unprofessional Modeler (CC-BY-4.0). Every track has a racing line drawn on the road (L hides it): the smoothest path inside the road, blue where the car can stay flat out at the speed it is doing, yellow where it should ease off and red where it must brake. `examples/scripts/vehicle-laps.mjs` drives presets around the tracks, with an autopilot or as a keyboard player (`--keys`), on the centreline or on the racing line (`--line`). The paved roads are triangle meshes over the height field, with edges that ease down to the ground. The terrain menu has a small city too, a place to test collisions between cars: four blocks by three of two lane streets with buildings, a park and a car park, 34 city cars parked along the kerbs and in the car park and 12 driving around, every one a wheeled vehicle of its own (hatchbacks, road cars and off-roaders of 1150, 1500 and 1900 kg) that can be hit, pushed and rolled. The traffic keeps right, takes the junctions one car at a time, keeps its distance from the car ahead and from yours, and drives back to its lane after a hit; B puts every car back. `examples/scripts/vehicle-city.mjs` runs the traffic without a browser, and with `--ram` drives a car into the side of a parked one. `examples/scripts/vehicle-crash.mjs` drives any preset into a wall head on and at an angle, into another car nine ways, off ledges and ramps and over the track's 20° hill, and checks that it stays on its wheels, slides along the wall, and lands near level. Every setting changed in the panel goes into the URL, so a tuned car can be shared as a link.

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-vehicle-showcase">
      <img src="./examples/public/screenshots/example-vehicle-showcase.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Vehicle: preset showcase</strong>
    </a>
  </td>
  </tr>
</table>

## Queries

Queries ask questions about the physics world without advancing the simulation.

### Cast Ray (Closest)

```ts
// Cast a ray and return the closest hit. origin/translation are b3Vec3 arrays.
// origin + translation defines the ray: it runs from origin to origin+translation.
const origin: b3Vec3 = [0, 10, 0];
const translation: b3Vec3 = [0, -20, 0]; // cast 20m downward

const rayResult = b3.b3World_CastRayClosest(world, origin, translation, filter);

if (rayResult.hit) {
    const fraction = rayResult.fraction;    // [0..1] how far along translation
    const normal = rayResult.normal;        // surface normal at hit point (b3Vec3)
    const hitX = origin[0] + translation[0] * fraction;
    const hitY = origin[1] + translation[1] * fraction;
    const hitZ = origin[2] + translation[2] * fraction;
    console.log(`hit at (${hitX.toFixed(2)}, ${hitY.toFixed(2)}, ${hitZ.toFixed(2)})`);
    console.log('normal:', normal);
}
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-cast-ray">
      <img src="./examples/public/screenshots/example-cast-ray.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Cast Ray</strong>
    </a>
  </td>
  </tr>
</table>

### Cast Ray (All Hits)

```ts
// Collect every hit along a ray via callback (called once per shape, unordered).
// The callback gets the hit point, normal, fraction and the shape's userMaterialId
// (a bigint). Return 1 to keep going, the fraction to clip the ray there, -1 to
// ignore this shape, or 0 to stop.
const hits: b3ShapeId[] = [];
b3.b3World_CastRay(
    world,
    origin,
    translation,
    filter,
    (shapeId: b3ShapeId, _point: b3Vec3, _normal: b3Vec3, _fraction: number, _userMaterialId: bigint) => {
        hits.push(shapeId);
        return 1;
    },
);
console.log(`ray hit ${hits.length} shapes`);
```

### Cast Shape (Shapecast)

Sweep a sphere proxy through the world and find the closest hit.

```ts
// Sweep a convex proxy through the world and find the closest hit (shapecast).
// The proxy is a flat [x,y,z, ...] array of points; convexRadius rounds the edges.
// The callback gets the same arguments as b3World_CastRay's (shape, point, normal,
// fraction, userMaterialId) and returns the current best fraction -- return a smaller
// value to narrow the search, or Infinity to collect all hits.
const halfE = 0.3;
const boxProxy = [
    -halfE, -halfE, -halfE,  halfE, -halfE, -halfE,
     halfE, -halfE,  halfE, -halfE, -halfE,  halfE,
    -halfE,  halfE, -halfE,  halfE,  halfE, -halfE,
     halfE,  halfE,  halfE, -halfE,  halfE,  halfE,
];

const castOrigin: b3Vec3 = [0, 5, 0];
const castDispacement: b3Vec3 = [0, -10, 0];
let bestFraction = Infinity;

b3.b3World_CastShape(
    world,
    castOrigin,
    boxProxy, 0,          // points array + convex radius
    castDispacement,
    filter,
    (_shapeId: b3ShapeId, _point: unknown, _normal: unknown, fraction: number) => {
        if (fraction < bestFraction) bestFraction = fraction;
        return fraction;  // return current best to narrow search
    },
);

if (bestFraction < Infinity) {
    console.log(`shape hit at fraction ${bestFraction.toFixed(3)}`);
}
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-cast-shape">
      <img src="./examples/public/screenshots/example-cast-shape.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Cast Shape</strong>
    </a>
  </td>
  </tr>
</table>

### Overlap AABB

```ts
// Find all shapes whose AABBs overlap a given axis-aligned box.
// b3AABB is a flat array: [minX, minY, minZ, maxX, maxY, maxZ].
const aabb: b3AABB = [-2, -2, -2, 2, 2, 2];

const overlapping: b3ShapeId[] = [];
b3.b3World_OverlapAABB(world, aabb, filter, (shapeId: b3ShapeId) => {
    overlapping.push(shapeId);
    return true; // return false to stop early
});
console.log(`${overlapping.length} shapes in AABB`);
```

### Overlap Shape

```ts
// Test which shapes overlap a convex proxy (exact narrowphase, not just AABB).
// Same proxy format as b3World_CastShape: flat points array + convex radius.
const overlapOrigin: b3Vec3 = [0, 0, 0];
const overlapHits: b3ShapeId[] = [];

b3.b3World_OverlapShape(
    world,
    overlapOrigin,
    boxProxy, 0,  // reuse proxy from above
    filter,
    (shapeId: b3ShapeId) => {
        overlapHits.push(shapeId);
        return true;
    },
);
console.log(`${overlapHits.length} shapes overlapping proxy`);
```

### Query Filter

```ts
// b3QueryFilter controls what a query can hit using category/mask bits (bigint).
// A shape is tested when (filterMaskBits & shapeCategoryBits) != 0n.
const customFilter = b3.b3DefaultQueryFilter();
customFilter.maskBits = 1n; // only hit shapes in category 0x0001
```

### Filtered Queries

The callback queries call into JS once per candidate shape. When the only reason for the callback is to skip some bodies, shapes or sensors, the `*Filtered` / `*Packed` variants take a `b3QueryOptions` and do the skipping natively. `b3World_CollideMoverPacked` and the closest-hit variants return one copied `Float64Array`; `b3World_CastMoverFiltered` returns the sweep fraction, like `b3World_CastMover`.

```ts
// Skip candidates natively instead of with a JS callback per shape: list bodies and shapes as
// Int32Array (index1, world0, generation) triples, and/or drop sensors.
const playerBody = b3.b3CreateBody(world, b3.b3DefaultBodyDef());
const options: b3QueryOptions = {
    ignoreBodies: new Int32Array([playerBody.index1, playerBody.world0, playerBody.generation]),
    excludeSensors: true,
};

// Closest hit: empty array on a miss, else 14 numbers:
// shape id (3), body id (3), point (3), normal (3), fraction, 0
const hit = b3.b3World_CastRayClosestFiltered(world, origin, translation, filter, options);
if (hit.length > 0) console.log('hit body', hit[3], 'at y', hit[7], 'fraction', hit[12]);
const sweep = b3.b3World_CastShapeClosestFiltered(world, origin, [0, 0, 0], 0.25, translation, filter, options);

// Character mover: the sweep fraction, and every plane in one array, 14 numbers each:
// shape id (3), body id (3), body type, normal (3), offset, point (3, relative to origin)
const capsule = { center1: [0, -0.5, 0] as b3Vec3, center2: [0, 0.5, 0] as b3Vec3, radius: 0.3 };
const moveFraction = b3.b3World_CastMoverFiltered(world, origin, capsule, translation, filter, options);
const planes = b3.b3World_CollideMoverPacked(world, origin, capsule, filter, null);
for (let o = 0; o < planes.length; o += 14) {
    const normal: b3Vec3 = [planes[o + 7], planes[o + 8], planes[o + 9]];
    console.log('plane', normal, 'offset', planes[o + 10]);
}
```

## Events

box3d surfaces physics events (contacts, sensors, body moves, joints) each `b3World_Step`. Events are opt-in per shape. Rather than allocating a JS object per event every step — which does not scale — box3d.js reads them through a **reusable, wasm-backed events buffer**: allocate the buffer (and small reader scratch objects) once, refill it each step with `getEvents`, and read it back with zero allocation. Free it with `destroyEventsBuffer` when done.

### Contact Events

```ts
// Contact events are opt-in per shape -- set enableContactEvents on the shape def.
const shapeDef = b3.b3DefaultShapeDef();
shapeDef.enableContactEvents = true;
const shape = b3.b3CreateBoxShape(body, shapeDef, 0.5, 0.5, 0.5);

// Or enable on an existing shape at runtime
b3.b3Shape_EnableContactEvents(shape, true);

// Read events through a reusable, wasm-backed buffer. Allocate the buffer and any
// event scratch objects ONCE, then refill each step with getEvents -- reading is
// a zero-allocation loop over the wasm heap, so it scales to thousands of events.
const eventsBuffer = b3.createEventsBuffer();
const touch = b3.createContactTouchEvent();
const hit = b3.createContactHitEvent();

b3.b3World_Step(world, 1 / 60, 4);
b3.getEvents(eventsBuffer, world);

for (let i = 0, n = b3.getNumContactBeginEvents(eventsBuffer); i < n; i++) {
    b3.getContactBeginEventAt(touch, eventsBuffer, i); // fills `touch` in place
    console.log('contact begin:', touch.shapeIdA, touch.shapeIdB);
}
for (let i = 0, n = b3.getNumContactEndEvents(eventsBuffer); i < n; i++) {
    b3.getContactEndEventAt(touch, eventsBuffer, i);
    console.log('contact end:', touch.shapeIdA, touch.shapeIdB);
}
for (let i = 0, n = b3.getNumContactHitEvents(eventsBuffer); i < n; i++) {
    // Impact event -- shapes struck each other above the hit speed threshold
    b3.getContactHitEventAt(hit, eventsBuffer, i);
    console.log('hit:', hit.shapeIdA, hit.shapeIdB, 'speed:', hit.approachSpeed);
    // For damage: how hard (N*s, mass included), and where in each body's own frame
    console.log('impulse:', hit.impulse, 'on', hit.bodyIdA, 'at', hit.localPointA);
}
// Hit events are opt-in per shape (shapeDef.enableHitEvents) or per body (b3Body_EnableHitEvents),
// above a world speed threshold (b3World_SetHitEventThreshold, m/s).

// The buffer owns wasm memory -- free it when you're done with it.
// b3.destroyEventsBuffer(eventsBuffer);
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-events">
      <img src="./examples/public/screenshots/example-events.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Events</strong>
    </a>
  </td>
  </tr>
</table>

### Reading Contacts Every Frame

Events fire when contacts begin, end, or hit. To instead inspect **every current contact manifold** each frame — for debug drawing, gameplay logic, or custom response — use a reusable, wasm-backed contacts buffer. This is the recommended fast path: its storage lives in the wasm heap and grows on its own, so refilling it each frame copies nothing across the wasm/JS boundary and allocates no typed arrays. You allocate the buffer (and small reader scratch objects) once, fill it in place each frame, and free it when done.

```ts
// Events tell you when contacts begin/end/hit. To instead inspect *every current
// contact manifold* each frame, use a reusable, wasm-backed contacts buffer. Its
// storage lives in the wasm heap and grows on its own, so refilling it copies
// nothing to JS and allocates no typed arrays -- the fast path for per-frame use.

// Allocate the buffer and the reader scratch objects ONCE (never in the loop).
const contactsBuffer = b3.createContactsBuffer();
const contact = b3.createContact();
const manifold = b3.createManifold();

// Each frame, after stepping, refill the buffer for a body (or getShapeContactData
// for a single shape), then read it back with zero allocation:
b3.b3World_Step(world, 1 / 60, 4);
b3.getBodyContactData(contactsBuffer, body);

for (let i = 0, n = b3.getNumContacts(contactsBuffer); i < n; i++) {
    b3.getContactAt(contact, contactsBuffer, i); // fills `contact` in place (out-arg first)
    for (let m = 0; m < contact.manifoldCount; m++) {
        b3.getManifoldAt(manifold, contact, m); // fills `manifold` and its points in place
        for (let p = 0; p < manifold.pointCount; p++) {
            const point = manifold.points[p];
            // point.anchorA / anchorB: world-space offsets from each body's centre of mass
            // point.separation: negative when penetrating   point.normalImpulse: contact force
            console.log(point.separation, point.normalImpulse);
        }
    }
}

// The buffer owns wasm memory -- free it when you're done with it.
b3.destroyContactsBuffer(contactsBuffer);
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-contacts">
      <img src="./examples/public/screenshots/example-contacts.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Contacts</strong>
    </a>
  </td>
  </tr>
</table>

### Sensor Events

```ts
// Sensor shapes generate begin/end overlap events instead of contact forces.
// Both the sensor shape and each visitor shape must opt in to sensor events.
const sensorBodyDef = b3.b3DefaultBodyDef();
sensorBodyDef.type = b3.b3BodyType.b3_kinematicBody;
const sensorBody = b3.b3CreateBody(world, sensorBodyDef);

const sensorShapeDef = b3.b3DefaultShapeDef();
sensorShapeDef.isSensor = true;
sensorShapeDef.enableSensorEvents = true;
b3.b3CreateBoxShape(sensorBody, sensorShapeDef, 2, 2, 2);

const visitorBodyDef = b3.b3DefaultBodyDef();
visitorBodyDef.type = b3.b3BodyType.b3_dynamicBody;
const visitorBody = b3.b3CreateBody(world, visitorBodyDef);
const visitorShapeDef = b3.b3DefaultShapeDef();
visitorShapeDef.enableSensorEvents = true;
b3.b3CreateBoxShape(visitorBody, visitorShapeDef, 0.5, 0.5, 0.5);

// Read sensor events from the same reusable events buffer (created above).
const sensorTouch = b3.createSensorTouchEvent();
b3.b3World_Step(world, 1 / 60, 4);
b3.getEvents(eventsBuffer, world);

for (let i = 0, n = b3.getNumSensorBeginEvents(eventsBuffer); i < n; i++) {
    b3.getSensorBeginEventAt(sensorTouch, eventsBuffer, i);
    console.log('entered sensor:', sensorTouch.sensorShapeId, 'visitor:', sensorTouch.visitorShapeId);
}
for (let i = 0, n = b3.getNumSensorEndEvents(eventsBuffer); i < n; i++) {
    b3.getSensorEndEventAt(sensorTouch, eventsBuffer, i);
    console.log('left sensor:', sensorTouch.sensorShapeId, 'visitor:', sensorTouch.visitorShapeId);
}
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-sensor">
      <img src="./examples/public/screenshots/example-sensor.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Sensor</strong>
    </a>
  </td>
  </tr>
</table>

### Packed Reads

Callers that can't read the wasm heap directly (a sandbox, a worker membrane) can take body move events and body poses as one copied typed array each.

```ts
// One call, one copied array -- for callers that can't read the wasm heap (e.g. a sandbox).
// Body move events: 11 numbers each (index1, world0, generation, px, py, pz, qx, qy, qz, qw, fellAsleep).
const moves = b3.createEventsBuffer();
b3.b3World_Step(world, 1 / 60, 4);
b3.getEvents(moves, world);
const packedMoves = b3.getBodyMoveEventsPacked(moves);
for (let o = 0; o < packedMoves.length; o += 11) {
    console.log('body', packedMoves[o], 'y', packedMoves[o + 4], 'asleep', packedMoves[o + 10] === 1);
}
b3.destroyEventsBuffer(moves);

// Poses of chosen bodies: Int32Array of id triples in, Float64Array of 7 per body out
// (px, py, pz, qx, qy, qz, qw; NaN for an invalid id).
const ids = new Int32Array([body.index1, body.world0, body.generation]);
const poses = b3.b3Body_GetTransformsPacked(ids);
```

### Pre-Solve Callback

The pre-solve callback fires for each contact before the constraint solver runs. Return `false` to suppress the contact response entirely (useful for one-way platforms).

```ts
// Pre-solve callback: fires for each contact before the constraint solver runs.
// Return false to suppress the contact response (useful for one-way platforms).
// Set once -- the callback is retained for the world's lifetime.
b3.b3World_SetPreSolveCallback(world, (shapeIdA: b3ShapeId, _shapeIdB: b3ShapeId, _manifold: unknown) => {
    // Example: one-way platform -- let bodies pass through from below
    const bodyA = b3.b3Shape_GetBody(shapeIdA);
    const velA: b3Vec3 = [0, 0, 0];
    b3.b3Body_GetLinearVelocity(velA, bodyA); // out-param fills velA; velA[1] is y
    if (velA[1] > 0) return false; // moving upward: skip contact
    return true;
});
```

## Debug Draw

box3d can draw the world it is simulating: shape outlines, contacts, joints, mass axes, bounds, and islands. `getDebugDraw` runs one `b3World_Draw` pass per enabled role into a reusable wasm buffer, the same pattern as contacts and events. Readers (`getDebugShapeAt`, and one per other tier) fill a scratch object in place.

Shape triangles are built once, the first time that shape is drawn, and freed when the shape or the world is destroyed. `getDebugGeometry` returns views of that cache (or `null`). Copy them out; they alias the wasm heap. Hulls, meshes, and height fields come back as triangles. Spheres and capsules come back as parameters. A compound is one triangle list plus a parameter list for its sphere and capsule children.

`box3d.js/three` turns the buffer into Three.js objects. It does not import `three`. Pass the same `THREE` namespace the rest of the page uses, so `three` and `three/webgpu` both work. `null` in `colors` keeps box3d's own colour. Mass has no box3d colour, so `colors.mass: null` is white.

`shapeStyle` draws shapes as `'wireframe'` (the default), `'solid'`, or `'both'`. Solid faces are shaded by the way each one turns, from a fixed light above, in front and to the right, so the faces of a box read apart. The shading only darkens, so the hue stays. A face turned straight away from the light keeps `1 - solidShading` of its colour (0.5 by default), and 0 gives flat colour.

Set `settings.camera` to cull to that camera. Each `update` draws inside the AABB of the camera's frustum, cut down to `drawingBounds` when that is set too. box3d's broadphase skips every shape outside that box, along with those bodies' joints, contacts and mass markers. The box is coarser than the frustum, so some shapes and overlays just outside the view are still drawn, and it grows with the far plane, so set `cullDistance` to cap it. Three's own frustum culling then skips shape meshes and edge lines that are out of view. The shared lines and points (joints, contacts, bounds, mass) are drawn for everything inside the box. Shapes that leave the view stay cached, hidden, for `shapeCacheFrames` updates (300 by default), so panning back does not rebuild them.

Set `settings.distanceFade` to shade the overlay by depth from the camera that renders it. Colours scale by `distanceFadeMax` (1.25 by default, a quarter brighter) at the camera and fall linearly to `distanceFadeMin` (0.2 by default) at `cullDistance`, or at `camera.far` when that is nearer or `cullDistance` is not set. Shapes, lines and points fade per pixel, so a long ground mesh darkens along its length. Both scale the colour as displayed, so 0.2 takes 0xff0000 to about 0x300000. Brightening clips each channel at full, so a channel already at 0xff does not brighten. The fade is part of every debug material's shader, so turning it on or off compiles nothing.

```ts
// `THREE` is the page's own three build (`three` or `three/webgpu`). `scene` is
// any Object3D. This module does not import three itself.
declare const THREE: Parameters<typeof createDebugRenderer>[2]['THREE'];
declare const scene: Parameters<typeof createDebugRenderer>[2]['parent'];
declare const camera: NonNullable<DebugRendererSettings['camera']>;

const debug = createDebugRenderer(b3, world, {
    THREE,
    parent: scene,
    settings: { shapes: true, contacts: true, colors: { sensor: 0xffd400 } },
});

b3.b3World_Step(world, 1 / 60, 4);
debug.update();
debug.settings.contactNormals = true;

// Cull to a camera: box3d only visits shapes inside the AABB of its frustum,
// out to 60 units. That box is coarser than the frustum itself.
debug.settings.camera = camera;
debug.settings.cullDistance = 60;
// Shade by depth: 125% of the colour at the camera, 20% at cullDistance.
debug.settings.distanceFade = true;
debug.settings.distanceFadeMax = 1.25;
debug.settings.distanceFadeMin = 0.2;
debug.update();

// The buffer API is there when you draw it yourself. One buffer, refilled in place.
const draw = b3.createDebugDrawBuffer();
const shape = b3.createDebugShapeRecord();
b3.getDebugDraw(draw, world, { shapes: true });
for (let i = 0, n = b3.getNumDebugShapes(draw); i < n; i++) {
    b3.getDebugShapeAt(shape, draw, i);
    const geometry = b3.getDebugGeometry(shape.geometryId); // wasm views; copy to cache
    console.log(shape.state, geometry?.indices.length);
}
b3.destroyDebugDrawBuffer(draw);
debug.dispose();
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-debug-draw">
      <img src="./examples/public/screenshots/example-debug-draw.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Debug Draw</strong>
    </a>
  </td>
  </tr>
</table>

## Character Controller

`box3d.js/character` exports `DynamicMover`, a port of the dynamic character mover from box3d's samples (`samples/dynamic_mover.cpp`). The capsule is a dynamic body with locked rotation, so it pushes and is pushed by the rest of the world. A mover joint drives it toward the target velocity, and a pogo joint holds it above the ground, so it climbs steps without the capsule touching them. When the central pogo ray misses or hits a slope too steep to walk, a skirt of 8 rays around the capsule lets it stand on ledges and rails. A kinematic body whose shapes use `platformMaterialId` as their `userMaterialId` carries the mover with it. As in upstream, only the platform's linear velocity is matched, so translating platforms carry the character and spinning ones don't.

It is plain JavaScript on top of the bindings, not part of the wasm. Upstream intends this controller to be changed for each game, so every tuning value is a public field, and the class is small enough to subclass or copy.

```ts
const PLATFORM = 1n; // shapes with this userMaterialId carry the mover when kinematic

const mover = new DynamicMover(b3, world, {
    position: [0, 1.5, 0],
    platformMaterialId: PLATFORM,
});

// Every step, before b3World_Step. forward/right are horizontal (e.g. from the camera),
// throttle is [forward, right] on [-1, 1], and the last argument scales maxSpeed.
const forward: [number, number, number] = [0, 0, -1];
const right: [number, number, number] = [1, 0, 0];
if (mover.jump()) console.log('jumped'); // false while airborne
mover.update(1 / 60, forward, right, [1, 0], 1.5);
b3.b3World_Step(world, 1 / 60, 4);

// Tuning values are public fields, read every update.
mover.maxSpeed = 8;
mover.setGravityScale(2); // also resizes the pogo forces
console.log(mover.onGround, mover.walkable, mover.pogoLength, mover.probes[mover.selectedProbe]);

mover.destroy();
```

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-dynamic-mover">
      <img src="./examples/public/screenshots/example-dynamic-mover.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Dynamic Mover</strong>
    </a>
  </td>
  </tr>
</table>

## Multithreading

box3d's internal solver can spread work across OS threads via Emscripten pthreads. This requires `SharedArrayBuffer`, which in turn requires [cross-origin isolation](https://developer.mozilla.org/en-US/docs/Web/API/Window/crossOriginIsolated).

**Required HTTP headers:**
```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

### Initialization

```ts
// The multithreaded build uses SharedArrayBuffer under the hood.
// The page must be served with cross-origin isolation headers:
//   Cross-Origin-Opener-Policy: same-origin
//   Cross-Origin-Embedder-Policy: require-corp
const isolated = self.crossOriginIsolated === true;

// The workers a world will step on, the calling thread counted.
const hwThreads = navigator.hardwareConcurrency ?? 4;
// At most 32, box3d's limit (B3_MAX_WORKERS): every worker past the first is a thread started as the build loads.
const workerCount = isolated ? Math.min(32, Math.max(2, hwThreads - 1)) : 0;

// Pick the right build at runtime; fall back gracefully when isolation is absent.
// The threaded build starts its threads as it loads (pthreadPoolSize, 4 by default):
// one for each worker past the calling thread.
const b3: Box3DModule = isolated
    ? await (await import('box3d.js/mt-inline')).default({ pthreadPoolSize: workerCount - 1 })
    : await (await import('box3d.js/inline')).default();
```

### World Setup

```ts
const worldDef = b3.b3DefaultWorldDef();
worldDef.gravity = [0, -10, 0];

// Set workerCount to enable box3d's internal multi-threaded solver. box3d clamps
// it to [1, 32] (B3_MAX_WORKERS), and the threaded build to the pool's idle
// threads plus the calling one. Leave at 0 for single-threaded.
worldDef.workerCount = workerCount;

const world = b3.b3CreateWorld(worldDef);
```

### Stepping

```ts
// The simulation API is identical to the single-threaded build;
// only the import and workerCount differ.
b3.b3World_Step(world, 1 / 60, 4);
```

The simulation API is identical to the single-threaded build - only the import path and `workerCount` differ.

### Threads

The threaded build starts a pool of threads as it loads, each a Web Worker running its own instance of the module: 4 by default, or `pthreadPoolSize` in the factory's options. A world (and a recording player) takes one thread per worker past the calling thread, synchronously, and joins them when destroyed. A thread made on demand starts only once the calling thread returns to its event loop, so a world takes only idle pool threads: one asking for more workers steps on the idle threads plus the calling one. box3d steps a world to the same bits at any worker count, so this changes only its speed. `b3World_GetWorkerCount` reads what the world got.

<table>
  <tr>
  <td align="center">
    <a href="https://nilo-technologies.github.io/box3d.js/#example-multithreading">
      <img src="./examples/public/screenshots/example-multithreading.png" width="200" height="133" style="object-fit:cover;"/><br/>
      <strong>Multithreading</strong>
    </a>
  </td>
  </tr>
</table>

## Building from Source

### Prerequisites

- [Emscripten SDK](https://emscripten.org/docs/getting_started/downloads.html) - `emcmake` and `em++` must be on `PATH`. The published builds are produced with **emsdk 6.0.2** (emcc/clang 6.0.2); other recent versions should work.
- [CMake](https://cmake.org/) ≥ 3.22
- Node.js ≥ 18
- pnpm

```bash
# Install the pinned Emscripten version and activate the environment
cd /path/to/emsdk
./emsdk install 6.0.2
./emsdk activate 6.0.2
source ./emsdk_env.sh
```

### Build

```bash
git clone --recurse-submodules <repo-url>
pnpm install
pnpm build
```

Outputs to `dist/`:

| File | Description |
|------|-------------|
| `box3d.mjs` + `box3d.wasm` | Single-threaded, separate WASM |
| `box3d.inline.mjs` | Single-threaded, inlined WASM |
| `box3d.mt.mjs` + `box3d.mt.wasm` | Multithreaded, separate WASM |
| `box3d.mt.inline.mjs` | Multithreaded, inlined WASM |
| `box3d.d.ts` | TypeScript definitions (shared by all builds) |

```bash
# Debug build
pnpm build:debug

# Smoke test (simulation, buffers and convex decomposition on the ST and MT builds)
pnpm test
```

### Docs

```bash
# Regenerate README.md from docs/README.template.md
pnpm docs:build

# Typecheck all code snippets in docs/
pnpm docs:check
```
