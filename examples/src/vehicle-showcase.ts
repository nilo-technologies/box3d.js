// Preset picker for the vehicle showcase: car (each with its own drivetrain), realism and turbo dropdowns that swap
// the car in place, hotkeys for the same, a terrain switch, and a button that copies the live
// settings as JSON (including anything changed in the Vehicle folder). The turbo is set per car
// (carTurbos): the sports car, the rally car and the supercar each have one by default, so the
// showcase plays the turbo whistle, blow-off and stutter, and the GT-86R has none.

import type {
	Box3DModule,
	b3WheeledVehicleId,
	b3WheeledVehicleWheelDef,
} from 'box3d.js';
import {
	drivetrainLayers,
	realismLevels,
	tireCompounds,
	turboTypes,
	type WheeledVehicleCarName,
	type WheeledVehicleDrive,
	type WheeledVehiclePresetName,
	type WheeledVehicleRealism,
	type WheeledVehicleTireCompoundName,
	type WheeledVehicleTurboName,
	wheeledVehicleCars,
	wheeledVehiclePresets,
} from 'box3d.js/wheeled-vehicles';
import type GUI from 'lil-gui';
import type { WheeledVehicleTerrain } from './vehicle-demo';

export type ShowcaseHost = {
	gui: GUI;
	b3: Box3DModule;
	terrain: WheeledVehicleTerrain;
	/**
	 * The car being driven. Its ground handling has the car's own wheels; the vehicle has them only
	 * on asphalt, on ground in no surface table, and before the first update.
	 */
	current(): {
		name: WheeledVehiclePresetName;
		vehicle: b3WheeledVehicleId;
		ground?: { getWheel(index: number): b3WheeledVehicleWheelDef };
	};
	/** Replace the car with another preset, turbo or tire compound where it stands */
	swap(
		name: WheeledVehiclePresetName,
		color: number,
		turbo: WheeledVehicleTurboName,
		compound: WheeledVehicleTireCompoundName,
	): void;
	setInfo(title: string, blurb: string, extra?: string): void;
	/** Key code to handler, for keys the demo does not use itself */
	onPress: Map<string, () => void>;
};

const realismOrder: WheeledVehicleRealism[] = [100, 75, 50, 25, 0];

/** A car with one of the drivetrains it comes with: an entry in the car menu */
type ShowcaseModel = {
	key: string;
	car: WheeledVehicleCarName;
	drive: WheeledVehicleDrive;
	title: string;
};

/** Whether a name is one of the presets there are */
function isPresetName(name: string): name is WheeledVehiclePresetName {
	return name in wheeledVehiclePresets;
}

/** Every car with each of its drivetrains, in menu (and hotkey) order */
const showcaseModels: ShowcaseModel[] = (
	Object.keys(wheeledVehicleCars) as WheeledVehicleCarName[]
).flatMap((car) =>
	wheeledVehicleCars[car].drives.map((drive) => ({
		key: `${car}-${drive}`,
		car,
		drive,
		title: `${wheeledVehicleCars[car].title} ${drivetrainLayers[drive].title}`,
	})),
);

const terrains: WheeledVehicleTerrain[] = [
	'track',
	'offroad',
	'city',
	'circuit',
	'stage',
	'downhill',
	'uphill',
];

/**
 * The turbo each car gets unless another is picked, so the showcase plays the turbo sound. The
 * presets pass vehicle-metrics.mjs with these (--car <car> --turbo <type>). The engines of the
 * GT-86R, the Civik Type RS and the kart have no turbo, so they get none. The Imprezza has one, but its
 * torque curve is the boosted engine's as it was measured, so it gets none on top.
 */
export const carTurbos: Record<WheeledVehicleCarName, WheeledVehicleTurboName> =
	{
		sports: 'twinScroll',
		rally: 'antiLag',
		super: 'parallel',
		gt86r: 'none',
		civik: 'none',
		imprezza: 'none',
		kart: 'none',
	};

/** 'car' follows the car (carTurbos), anything else is that turbo type on every car */
export type ShowcaseTurbo = 'car' | WheeledVehicleTurboName;

export function showcaseTurbo(
	choice: ShowcaseTurbo,
	car: WheeledVehicleCarName,
): WheeledVehicleTurboName {
	return choice === 'car' ? carTurbos[car] : choice;
}

/**
 * Reads the start preset, terrain, turbo and tire compound from the URL, e.g.
 * ?preset=rally-50-awd&terrain=stage&turbo=none&tires=semiSlick
 */
export function showcaseStart(): {
	preset: WheeledVehiclePresetName;
	terrain: WheeledVehicleTerrain;
	turbo: ShowcaseTurbo;
	compound: WheeledVehicleTireCompoundName;
} {
	const params = new URLSearchParams(location.search);
	const preset = params.get('preset') as WheeledVehiclePresetName | null;
	const turbo = params.get('turbo') as WheeledVehicleTurboName | null;
	const tires = params.get('tires') as WheeledVehicleTireCompoundName | null;
	return {
		preset:
			preset && wheeledVehiclePresets[preset]?.matrix
				? preset
				: 'sports-50-rwd',
		terrain: terrains.find((t) => t === params.get('terrain')) ?? 'track',
		turbo: turbo && turbo in turboTypes ? turbo : 'car',
		compound: tires && Object.hasOwn(tireCompounds, tires) ? tires : 'stock',
	};
}

function describeRealism(
	car: WheeledVehicleCarName,
	realism: WheeledVehicleRealism,
): string {
	// The level, with the car's own values for it where it has any (the kart)
	const level = {
		...realismLevels[realism],
		...wheeledVehicleCars[car].levels?.[realism],
	};
	// No level forces traction control any more, so it is the car's own
	const tractionControl =
		level.tractionControl ?? wheeledVehicleCars[car].tractionControl;
	const abs = level.abs ?? wheeledVehicleCars[car].abs;
	const parts = [
		`grip ×${level.tireGrip.toFixed(2)}`,
		[tractionControl ? 'TC' : 'no TC', abs ? 'ABS' : 'no ABS'].join(', '),
	];
	if (level.rollInfluence > 0)
		parts.push(`roll influence ${level.rollInfluence}`);
	if (level.counterSteer > 0) parts.push(`counter steer ${level.counterSteer}`);
	if (level.brakeSteerGrip > 0)
		parts.push(
			`+${Math.round(level.brakeSteerGrip * 100)}% grip braking into a corner`,
		);
	if (level.selfRighting > 0) parts.push(`self righting ${level.selfRighting}`);
	if (level.maxTiltAngle > 0) parts.push(`tilt limit ${level.maxTiltAngle}°`);
	return parts.join(', ');
}

/**
 * Every live setting of a vehicle as plain JSON, enums by name and 64 bit ids as strings. The
 * wheels come from `getWheel` when given. For a car whose tires follow the ground, pass its ground
 * handling's getWheel: that gives the car's own tires, while the vehicle's are changed for the
 * surface under each wheel.
 */
export function vehicleSettingsJson(
	b3: Box3DModule,
	vehicle: b3WheeledVehicleId,
	name: string,
	getWheel: (index: number) => b3WheeledVehicleWheelDef = (i) =>
		b3.b3WheeledVehicle_GetWheel(vehicle, i),
): string {
	const wheels = [];
	for (let i = 0; i < b3.b3WheeledVehicle_GetWheelCount(vehicle); i++) {
		wheels.push(getWheel(i));
	}
	const enums: Record<string, Record<string, { value: number }>> = {
		mode: b3.b3WheeledVehicleTransmissionMode,
		castType: b3.b3WheeledVehicleCastType,
	};
	const settings = {
		preset: name,
		note: 'Angles are in radians. Each object matches the b3WheeledVehicle_Set* call of the same name.',
		chassis: b3.b3WheeledVehicle_GetChassis(vehicle),
		wheels,
		engine: b3.b3WheeledVehicle_GetEngine(vehicle),
		transmission: b3.b3WheeledVehicle_GetTransmission(vehicle),
		drivetrain: b3.b3WheeledVehicle_GetDrivetrain(vehicle),
		antiRoll: b3.b3WheeledVehicle_GetAntiRoll(vehicle),
		steering: b3.b3WheeledVehicle_GetSteering(vehicle),
		assists: b3.b3WheeledVehicle_GetAssists(vehicle),
	};
	return JSON.stringify(
		settings,
		(key, value) => {
			if (typeof value === 'bigint') return value.toString();
			if (key in enums && value && typeof value.value === 'number') {
				const entry = Object.entries(enums[key]).find(
					([, e]) => e?.value === value.value,
				);
				return entry ? entry[0] : value.value;
			}
			return value;
		},
		2,
	);
}

export function toast(text: string): void {
	const el = document.createElement('div');
	el.textContent = text;
	el.style.cssText =
		'position:fixed;left:50%;top:18px;transform:translateX(-50%);padding:6px 14px;border-radius:6px;' +
		'background:rgba(0,0,0,.75);color:#eee;font:600 13px system-ui,sans-serif;pointer-events:none;z-index:10';
	document.body.appendChild(el);
	setTimeout(() => el.remove(), 1600);
}

export async function copyText(text: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		// Clipboard access needs a secure context and focus; fall back to a selected textarea
		const area = document.createElement('textarea');
		area.value = text;
		area.style.cssText = 'position:fixed;opacity:0';
		document.body.appendChild(area);
		area.select();
		const ok = document.execCommand('copy');
		area.remove();
		return ok;
	}
}

export function addShowcase(host: ShowcaseHost): void {
	const { gui, b3 } = host;
	const start = host.current().name;
	const matrix = wheeledVehiclePresets[start].matrix ?? {
		car: 'sports' as WheeledVehicleCarName,
		realism: 50 as WheeledVehicleRealism,
		drive: 'rwd' as WheeledVehicleDrive,
	};
	const params = {
		model: `${matrix.car}-${matrix.drive}`,
		realism: matrix.realism,
		turbo: showcaseStart().turbo,
		compound: showcaseStart().compound,
		terrain: host.terrain,
		copy: async () => {
			const { name, vehicle, ground } = host.current();
			const json = vehicleSettingsJson(b3, vehicle, name, ground?.getWheel);
			const ok = await copyText(json);
			toast(ok ? `Copied ${name} settings` : 'Copy failed, see the console');
			if (!ok) console.log(json);
		},
		// The URL holds the preset and every panel setting changed from it
		link: async () => {
			const ok = await copyText(location.href);
			toast(
				ok ? 'Copied a link to this setup' : 'Copy failed, see the console',
			);
			if (!ok) console.log(location.href);
		},
	};

	const folder = gui.addFolder('Preset');
	// Keep the picker above the Vehicle folder, which is rebuilt on every swap
	const vehicleFolder = gui.folders.find((f) => f._title === 'Vehicle');
	if (vehicleFolder) {
		gui.$children.insertBefore(folder.domElement, vehicleFolder.domElement);
	}

	// The drivetrain is part of the car: one entry per car and each drivetrain it comes with
	const carOptions: Record<string, string> = {};
	for (const model of showcaseModels) carOptions[model.title] = model.key;
	const realismOptions: Record<string, WheeledVehicleRealism> = {};
	for (const realism of realismOrder) {
		realismOptions[realismLevels[realism].title] = realism;
	}

	const carController = folder
		.add(params, 'model', carOptions)
		.name('car (1-9, 0, -, =)')
		.onChange(apply);
	const realismController = folder
		.add(params, 'realism', realismOptions)
		.name('realism ([ ])')
		.onChange(apply);
	const turboOptions: Record<string, ShowcaseTurbo> = { "Car's own": 'car' };
	for (const [key, type] of Object.entries(turboTypes)) {
		turboOptions[type.title] = key as WheeledVehicleTurboName;
	}
	const turboController = folder
		.add(params, 'turbo', turboOptions)
		.name('turbo (Y)')
		.onChange(apply);
	const compoundOptions: Record<string, WheeledVehicleTireCompoundName> = {};
	for (const [key, compound] of Object.entries(tireCompounds)) {
		compoundOptions[compound.title] = key as WheeledVehicleTireCompoundName;
	}
	const compoundController = folder
		.add(params, 'compound', compoundOptions)
		.name('tires')
		.onChange(apply);
	folder
		.add(params, 'terrain', {
			'Test track': 'track',
			'Off-road area': 'offroad',
			'Small city': 'city',
			'Race circuit': 'circuit',
			'Off-road stage': 'stage',
			Downhill: 'downhill',
			Uphill: 'uphill',
		})
		.name('terrain (reloads)')
		.onChange(() => {
			updateUrl();
			location.reload();
		});
	folder.add(params, 'copy').name('copy settings JSON');
	folder.add(params, 'link').name('copy share link');

	function model(): ShowcaseModel {
		return (
			showcaseModels.find((m) => m.key === params.model) ?? showcaseModels[0]
		);
	}

	function presetName(): WheeledVehiclePresetName {
		const { car, drive } = model();
		const name = `${car}-${params.realism}-${drive}`;
		return isPresetName(name) ? name : 'sports-50-rwd';
	}

	function updateUrl(): void {
		const url = new URL(location.href);
		url.searchParams.set('preset', presetName());
		url.searchParams.set('terrain', params.terrain);
		if (params.turbo === 'car') url.searchParams.delete('turbo');
		else url.searchParams.set('turbo', params.turbo);
		if (params.compound === 'stock') url.searchParams.delete('tires');
		else url.searchParams.set('tires', params.compound);
		history.replaceState(null, '', url);
	}

	function updateInfo(): void {
		const { car } = model();
		host.setInfo(
			wheeledVehiclePresets[presetName()].title,
			`${wheeledVehicleCars[car].blurb}<br>${realismLevels[params.realism].title}: ${describeRealism(car, params.realism)}.` +
				`<br>${turboTypes[showcaseTurbo(params.turbo, car)].title}.` +
				(params.compound === 'stock'
					? ''
					: ` ${tireCompounds[params.compound].title}: ${tireCompounds[params.compound].blurb}`),
			`<br>1-9, 0, -, = ${showcaseModels.map((m) => m.title).join(', ')} · [ ] less or more realistic · Y turbo`,
		);
	}

	function apply(): void {
		// lil-gui hands option values back as given, but a stale string would build a bad name
		params.realism = Number(params.realism) as WheeledVehicleRealism;
		const { car } = model();
		host.swap(
			presetName(),
			wheeledVehicleCars[car].color,
			showcaseTurbo(params.turbo, car),
			params.compound,
		);
		for (const c of [
			carController,
			realismController,
			turboController,
			compoundController,
		])
			c.updateDisplay();
		updateUrl();
		updateInfo();
	}

	const setModel = (key: string) => () => {
		params.model = key;
		apply();
	};
	const stepRealism = (delta: number) => () => {
		const i = realismOrder.indexOf(params.realism);
		const next = realismOrder[Math.min(Math.max(i + delta, 0), 4)];
		if (next === params.realism) return;
		params.realism = next;
		apply();
	};
	// 1 to 9, then 0, then the minus and equals keys pick the cars in menu order
	showcaseModels.slice(0, 12).forEach((m, i) => {
		host.onPress.set(
			i < 10 ? `Digit${(i + 1) % 10}` : i === 10 ? 'Minus' : 'Equal',
			setModel(m.key),
		);
	});
	// [ moves toward arcade, ] toward realistic
	host.onPress.set('BracketLeft', stepRealism(1));
	host.onPress.set('BracketRight', stepRealism(-1));
	// Y steps through the turbos, starting from the car's own
	const turboOrder = Object.values(turboOptions);
	host.onPress.set('KeyY', () => {
		params.turbo =
			turboOrder[(turboOrder.indexOf(params.turbo) + 1) % turboOrder.length];
		apply();
	});

	updateUrl();
	updateInfo();
}
