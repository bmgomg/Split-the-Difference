// Renders cover.gif, embed-bg.gif and wide-cover.gif, cover.html animated: art.js's loop, two rounds won on their first
// pass. node itch/cover-gif.mjs [layout]
// (needs Chrome or Edge, and ffmpeg on the PATH; CHROME=… picks another browser)
//
// Stage Four's itch/cover-gif.mjs: it drives headless Edge over the DevTools protocol, cover.html lists the loop's frames
// (window.frames) and draws each (window.show), the browser photographs it, ffmpeg makes a looping GIF.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const CHROME = [
	process.env.CHROME,
	// Chrome first: headless Edge stopped answering screenshots partway through (Nov 2026)
	'C:/Program Files/Google/Chrome/Application/chrome.exe',
	'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
	'/usr/bin/google-chrome',
	'/usr/bin/chromium'
].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const PORT = 9363;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// cover.html's layouts to animate; itch takes a GIF cover up to 3 MB or so, so each is kept under that (colors: the
// palette's size; step: seconds a frame)
const GIFS = [
	{ layout: 'cover', width: 630, height: 500, file: 'cover.gif', colors: 96, step: 0.08 },
	{ layout: 'embed', width: 640, height: 360, file: 'embed-bg.gif', colors: 96, step: 0.08 },
	{ layout: 'wide', width: 840, height: 360, file: 'wide-cover.gif', colors: 96, step: 0.08 }
].filter(({ layout }) => !process.argv[2] || process.argv[2] === layout);

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'one-button-gif-'));
const chrome = spawn(CHROME, [
	'--headless=new',
	'--disable-gpu',
	'--hide-scrollbars',
	'--mute-audio',
	'--no-first-run',
	// art.js and ../src/*.js are modules, loaded from file://
	'--allow-file-access-from-files',
	`--remote-debugging-port=${PORT}`,
	`--user-data-dir=${path.join(work, 'profile')}`,
	...(process.platform === 'linux' ? ['--no-sandbox'] : []),
	'about:blank'
]);

let ws;
let nextId = 1;
const pending = new Map();

// a call over the DevTools protocol; one that gets no answer in 30 s fails, rather than hanging the script
const send = (method, params = {}) =>
	new Promise((resolve, reject) => {
		const id = nextId++;
		const timer = setTimeout(() => {
			pending.delete(id);
			reject(new Error(`no answer to ${method}`));
		}, 30000);
		pending.set(id, {
			resolve: (v) => (clearTimeout(timer), resolve(v)),
			reject: (e) => (clearTimeout(timer), reject(e))
		});
		ws.send(JSON.stringify({ id, method, params }));
	});

const evaluate = async (expression) =>
	(await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;

try {
	let target;

	for (let i = 0; i < 50 && !target; i++) {
		await sleep(200);
		target = await fetch(`http://127.0.0.1:${PORT}/json/list`)
			.then((r) => r.json())
			.then((l) => l.find((t) => t.type === 'page'))
			.catch(() => null);
	}

	ws = new WebSocket(target.webSocketDebuggerUrl);
	await new Promise((resolve) => ws.addEventListener('open', resolve));
	ws.addEventListener('message', (e) => {
		const msg = JSON.parse(e.data);
		const p = pending.get(msg.id);

		if (p) {
			pending.delete(msg.id);
			msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
		}
	});

	await send('Page.enable');

	for (const { layout, width, height, file, colors, step } of GIFS) {
		await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
		// by way of a blank page: a change of hash alone doesn't reload, and the layout is set on load
		await send('Page.navigate', { url: 'about:blank' });
		await send('Page.navigate', { url: pathToFileURL(path.join(DIR, 'cover.html')).href + '#' + layout });

		// the page has drawn its first frame and loaded its fonts
		for (let i = 0; i < 100 && !(await evaluate('!!window.loaded')); i++) {
			await sleep(100);
		}

		const count = await evaluate(`(window.list = frames(${step})).length`);
		let list = '';

		for (let i = 0; i < count; i++) {
			const ms = await evaluate(`(show(list[${i}]), list[${i}].ms)`);
			// two frames painted, to be sure the drawing is on screen; headless Edge sometimes stops running animation
			// frames, so not waiting more than 200 ms for them
			await evaluate(
				'new Promise(r => { requestAnimationFrame(() => requestAnimationFrame(() => r(true))); setTimeout(() => r(true), 200); })'
			);
			const { data } = await send('Page.captureScreenshot', { format: 'png' });
			const name = `f${String(i).padStart(4, '0')}.png`;
			fs.writeFileSync(path.join(work, name), Buffer.from(data, 'base64'));
			list += `file '${name}'\nduration ${ms / 1000}\n`;
		}

		// the concat demuxer drops the last file's duration unless the file is listed again
		list += `file 'f${String(count - 1).padStart(4, '0')}.png'\n`;
		fs.writeFileSync(path.join(work, 'frames.txt'), list);

		// One palette for the whole GIF, and each frame stores only the rectangle that changed; a light ordered dither
		// keeps the background's gradients and the glows from banding
		execFileSync('ffmpeg', [
			'-y',
			'-loglevel',
			'error',
			'-f',
			'concat',
			'-safe',
			'0',
			'-i',
			path.join(work, 'frames.txt'),
			'-filter_complex',
			`[0:v]split[a][b];[a]palettegen=max_colors=${colors}:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
			'-fps_mode',
			'vfr',
			'-loop',
			'0',
			path.join(DIR, file)
		]);
		console.log('wrote', file, `${count} frames,`, Math.round(fs.statSync(path.join(DIR, file)).size / 1024), 'KB');
	}
} finally {
	ws?.close();
	// the whole tree: on Windows, killing Edge itself leaves its children running, holding the port for the next run
	process.platform === 'win32' ? spawnSync('taskkill', ['/pid', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }) : chrome.kill();
	await sleep(500);
	fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 });
}
