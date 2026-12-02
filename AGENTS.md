# Agent Instructions

This repository is **Nilo's fork** of box3d.js.

- Our repo (`origin`): `nilo-technologies/box3d.js`
- Original fork / upstream: `isaac-mason/box3d.js` (credited in `LICENSE`)
- Vendored submodules: `nilo-technologies/box3d` (`vendor/box3d`, Nilo's fork of `erincatto/box3d`), `kmammou/v-hacd` (`vendor/v-hacd`)

## Pull requests: never target the original fork

- **Never create pull requests against `isaac-mason/box3d.js`**, or against the upstream repos `erincatto/box3d` and `kmammou/v-hacd`.
- All PRs go to `nilo-technologies/box3d.js`, usually with `main` as the base branch.
- Changes to the box3d engine itself go to `nilo-technologies/box3d` (base `main`), and only when the user explicitly asks for them.
- Also do not open issues, comments, reviews, or pushes on those upstream repos.
- `gh pr create` in a fork **defaults to the upstream parent repo**. Always pass the repo explicitly:

```bash
gh pr create --repo nilo-technologies/box3d.js --base main --head <branch>
```

- When using the GitHub MCP tools, always set `owner: nilo-technologies` and `repo: box3d.js`.
- If it is unclear where a PR should go, ask the user. Do not guess.

## Project layout

- `src/bindings.cpp`: Emscripten embind bindings for box3d and V-HACD
- `src/facade.js`: JS facade layered on top of the generated module
- `scripts/build.mjs`: build script that produces everything in `dist/`
- `dist/`: built outputs (`.mjs`, `.wasm`, `.d.ts`). These are committed, so rebuild them after changing `src/`
- `examples/`: Three.js examples (pnpm workspace package `@box3d/examples`)
- `docs/`: README generator and typed doc snippets
- `test/smoke.mjs`: smoke tests

## Commands

```bash
pnpm build          # requires emsdk 6.0.2 on PATH (emcmake / em++)
pnpm build:debug
pnpm test           # smoke tests against dist/
pnpm docs:build     # regenerates README.md from docs/README.template.md
pnpm docs:check     # type-checks doc snippets
pnpm check          # biome lint + format check for examples/src
```

## Vehicle presets

- `src/wheeled-vehicles.js` (with `src/wheeled-vehicles.d.ts`, shipped as `box3d.js/wheeled-vehicles`) holds the vehicle presets: the four originals, each its own builder, and a 60 car matrix (realism 100/75/50/25/0 x sports fwd/rwd/awd, rally fwd/rwd/awd, super rwd/awd, gt86r rwd, civik fwd, imprezza awd, kart rwd: the `drives` on each car). The matrix presets are built in layers (car, then drivetrain, then realism level). The metrics and laps scripts read `src/wheeled-vehicles.js` directly, so tuning needs no rebuild, but `dist/wheeled-vehicles.mjs` and `dist/wheeled-vehicles.d.ts` are plain copies that must be refreshed before committing (`pnpm build` does it; `pnpm test` fails on a stale copy).
- To build or tune a car, follow the skill in `.claude/skills/vehicle-tuning/SKILL.md`, and check the result with `node examples/scripts/vehicle-metrics.mjs` (`--preset <name>`, `--car <name>`, `--all`, or `--file <module>`). Every matrix preset must pass it. For how easy a car is to drive with a keyboard, run `node examples/scripts/vehicle-wasd.mjs --car <name>`: a WASD driver through `createSteeringLimiter`, reporting the highest clean cornering pace and how the car fails above it. On the race tracks, `node examples/scripts/vehicle-laps.mjs --track downhill --track uphill --preset sports-50-rwd` (add `--keys` for the keyboard driver, `--line` to follow the racing line). For how a car feels on the mountain pass (pull out of corners, slides, spins, guardrail hits), `node examples/scripts/vehicle-feel.mjs --preset <name>`; `--set engine.maxTorque=486` tries a car layer field without editing the presets. `--compound sport|semiSlick|slick` (metrics, laps and feel) runs the cars on a tire compound from `tireCompounds`, the optional layer after the turbo.
- A car's chassis body gets its shapes from `createWheeledVehicleChassis` (in `src/wheeled-vehicles.js`), not from a box: a body as wide as the tires with cut corners and a cabin, which keeps the mass data of the preset's box. In the air the examples call `createAirLeveling` before each step. After changing either, or anything a car can hit, run `node examples/scripts/vehicle-crash.mjs` (`--preset <name>`, `--car <name>`, `--all`; `--only wall|glance|car|land|hill`; `--chassis box` shows what the plain box did): walls head on and at an angle, hits between two cars, landings off ledges and ramps, and the showcase's 20 degree hill. Every preset must pass it.
- Ground surfaces (`groundSurfaces`, `groundSurfaceMaterial` and `createGroundHandling` in `src/wheeled-vehicles.js`): the ground shape's material carries the friction and a `userMaterialId`, and the handling changes each wheel's tire for the surface under it before every step. Every example ground has its surface (tracks, off-road, city, the test track's pads); a new ground should get one too. `node examples/scripts/vehicle-metrics.mjs --surface gravel` measures a car on one.
- The showcase's small city (`examples/src/vehicle-city.js`: the street grid, the parked cars and the traffic's drivers, with `vehicle-city-art.ts` for how it looks) is for testing collisions between cars. After changing it, run `node examples/scripts/vehicle-city.mjs` (five minutes of traffic that must touch nothing; `--moving 24` for more cars, `--block` with a car left in a lane, `--ram` for a car driven into a parked one). With the automatic gearbox the `brake` input reverses a car that has stopped, so the drivers and the parked cars hold still on the handbrake.

## Conventions

- Do not edit `README.md` directly. Edit `docs/README.template.md` and the snippets in `docs/`, then run `pnpm docs:build`.
- Do not modify files under `vendor/` unless the user explicitly asks you to.
- The build pins Emscripten to 6.0.2. Do not bump it unless asked.
- Record user-facing changes in `CHANGELOG.md`.
