// Records examples/tools/crash-video.html, the before and after of car collisions side by side,
// into a WebM video. The page draws one frame each time it is asked, so the video does not
// depend on how fast this machine renders. Needs the examples' dev server running (pnpm dev in
// examples/) and the browser and ffmpeg Playwright installs (pnpm exec playwright install).
//
//   node examples/scripts/crash-video.mjs                          to build/crash-video/
//   node examples/scripts/crash-video.mjs --url http://localhost:5174/tools/crash-video.html
//   node examples/scripts/crash-video.mjs --out some/folder
//
// Writes crash-before-after.webm, and crash-before-after.html with the video inside it.

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
let url = 'http://localhost:5173/tools/crash-video.html';
let out = join(root, 'build', 'crash-video');
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
	if (argv[i] === '--url') url = argv[++i];
	else if (argv[i] === '--out') out = resolve(argv[++i]);
	else throw new Error(`unknown argument ${argv[i]}`);
}
mkdirSync(out, { recursive: true });

// Playwright keeps its browsers and an ffmpeg (VP8 only) in one folder per platform
const cache =
	process.env.PLAYWRIGHT_BROWSERS_PATH ??
	(process.platform === 'win32'
		? join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'ms-playwright')
		: process.platform === 'darwin'
			? join(homedir(), 'Library', 'Caches', 'ms-playwright')
			: join(homedir(), '.cache', 'ms-playwright'));
function find(folderPrefix, names) {
	if (!existsSync(cache)) return null;
	for (const folder of readdirSync(cache).filter((name) => name.startsWith(folderPrefix)).sort().reverse()) {
		const stack = [join(cache, folder)];
		while (stack.length) {
			const dir = stack.pop();
			for (const entry of readdirSync(dir, { withFileTypes: true })) {
				if (entry.isDirectory()) stack.push(join(dir, entry.name));
				else if (names.includes(entry.name)) return join(dir, entry.name);
			}
		}
	}
	return null;
}
const ffmpeg = find('ffmpeg-', ['ffmpeg-win64.exe', 'ffmpeg-linux', 'ffmpeg-mac']);
if (!ffmpeg) throw new Error('no ffmpeg in the Playwright cache: run pnpm exec playwright install');

let browser;
try {
	browser = await chromium.launch();
} catch {
	// The installed browser is not the one this Playwright asks for: use the one that is there
	const executablePath = find('chromium-', ['chrome.exe', 'chrome', 'Chromium']);
	if (!executablePath) throw new Error('no Chromium in the Playwright cache: run pnpm exec playwright install');
	browser = await chromium.launch({ executablePath });
}
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
page.on('pageerror', (error) => console.error('page error:', error.message));
await page.goto(url);
await page.waitForFunction(() => window.crashVideo !== undefined, null, { timeout: 60000 });
const { frames, width, height } = await page.evaluate(() => ({ ...window.crashVideo }));

const video = join(out, 'crash-before-after.webm');
const encoder = spawn(
	ffmpeg,
	['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', 'pipe:0', '-c:v', 'vp8', '-b:v', '3M', '-qmin', '4', '-qmax', '36', '-r', '30', video],
	{ stdio: ['pipe', 'inherit', 'inherit'] },
);
// If ffmpeg stops part way, its pipe breaks: remember why and stop sending frames, so the run
// ends with ffmpeg's own error and not an unhandled EPIPE
let failure = null;
const encoded = new Promise((done) => {
	encoder.on('error', (error) => {
		failure ??= error;
		done();
	});
	encoder.on('close', (code) => {
		if (code !== 0) failure ??= new Error(`ffmpeg exited with ${code}`);
		done();
	});
});
encoder.stdin.on('error', (error) => {
	failure ??= error;
});

for (let i = 0; i < frames && !failure; i++) {
	await page.evaluate(() => window.crashVideo.advance());
	const jpeg = await page.screenshot({ type: 'jpeg', quality: 95, clip: { x: 0, y: 0, width, height } });
	if (failure) break;
	if (!encoder.stdin.write(jpeg)) {
		// Until the pipe drains, or ffmpeg is gone
		await new Promise((next) => {
			encoder.stdin.once('drain', next);
			encoder.once('close', next);
		});
	}
	if (i % 60 === 0) console.log(`frame ${i} of ${frames}`);
}
encoder.stdin.end();
await encoded;
await browser.close();
if (failure) throw failure;

const html = join(out, 'crash-before-after.html');
writeFileSync(
	html,
	`<!doctype html><meta charset="utf-8"><title>Car collisions, before and after</title>
<body style="margin:0;background:#1b1a18;display:grid;place-items:center;min-height:100vh">
<video controls autoplay loop muted playsinline style="max-width:100%;max-height:100vh" src="data:video/webm;base64,${readFileSync(video).toString('base64')}"></video>
</body>`,
);
console.log(`${frames} frames, ${(frames / 30).toFixed(1)} s\n${video}\n${html}`);
