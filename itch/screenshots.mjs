// Takes the itch.io screenshots (720 × 1280, the jam's size) from the running dev server: npm run dev, then
// node itch/screenshots.mjs. It drives headless Chrome over the DevTools protocol, as .claude/skills/run-game/drive.mjs
// does, with stats seeded so the Best isn't 0. The play is real, pressed by Space; only the round, the streak and the
// score are set by hand, to reach the later moments without playing up to them.
//   1-home        Home, the button saying Next
//   2-colors      the launcher: the colors, their pigments, the mixes
//   3-ready       a new game, ready: the stars' rules, Start
//   4-playing     round 1: the halves (set: orange | green) with their pigments, a color in the center
//   5-perfect     a perfect streak's bonus
//   6-remember    the halves hidden, to be remembered
//   7-best        the game over, a best score
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'screenshots');
const URL = process.env.APP ?? 'http://localhost:2291/';
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9336;
const KEY = 'BMG • Pigment of Imagination';

mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'pigment-shots-'));
const chrome = spawn(CHROME, [
	'--headless=new',
	`--remote-debugging-port=${PORT}`,
	`--user-data-dir=${profile}`,
	'--no-first-run',
	'--mute-audio',
	'about:blank'
]);

let target;

for (let i = 0; i < 40 && !target; i++) {
	await sleep(250);

	try {
		target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page');
	} catch {
		// not up yet
	}
}

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));

let id = 0;
const pending = new Map();
const problems = [];

ws.onmessage = (m) => {
	const d = JSON.parse(m.data);

	if (d.id) {
		pending.get(d.id)?.(d.result ?? d);
		pending.delete(d.id);
	} else if (d.method === 'Runtime.exceptionThrown') {
		problems.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
	}
};

const send = (method, params = {}) =>
	new Promise((r) => {
		pending.set(++id, r);
		ws.send(JSON.stringify({ id, method, params }));
	});

const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.value;

const shot = async (name) => {
	const { data } = await send('Page.captureScreenshot', { format: 'png' });
	writeFileSync(join(OUT, name), Buffer.from(data, 'base64'));
	console.log('saved', name);
};

const press = async () => {
	const base = { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 };
	await send('Input.dispatchKeyEvent', { type: 'keyDown', ...base });
	await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
};

const label = () => evaluate(`document.querySelector('.button')?.dataset.label ?? null`);

const waitFor = async (fn, ms = 30000) => {
	for (let t = 0; t < ms && !(await fn()); t += 50) {
		await sleep(50);
	}
};

const pressWhen = async (text) => {
	const showing = async () => (await label())?.toLowerCase().startsWith(text);

	// a fresh turn of it, so the press can't land after it's gone (a slow screenshot can eat most of a turn)
	await waitFor(async () => !(await showing()));
	await waitFor(showing);
	await sleep(250);
	await press();
};

try {
	await send('Page.enable');
	await send('Runtime.enable');
	await send('Emulation.setDeviceMetricsOverride', { width: 720, height: 1280, deviceScaleFactor: 1, mobile: true });

	// a few games played, a best to beat
	await send('Page.navigate', { url: URL });
	await sleep(1500);
	await evaluate(
		`localStorage.clear(); localStorage.setItem(${JSON.stringify(`${KEY} • stats`)}, JSON.stringify({ games: 12, best: 41 }))`
	);
	await send('Page.reload');
	await waitFor(async () => (await label()) === 'Next');
	await sleep(1300);
	await shot('1-home.png');

	await pressWhen('next');
	await sleep(1300);
	await shot('2-colors.png');

	await pressWhen('challenge');
	await sleep(1200);
	await shot('3-ready.png');

	await pressWhen('start');
	// halves that are mixes, not just pigments: orange (6) | green (3), their yellow cancelling out into purple (5),
	// set in the intro, before the first pass picks the others
	await waitFor(() => evaluate(`G.S.phase === 'intro'`));
	await evaluate(`Object.assign(G.S, { a: 6, b: 3, answer: 5 })`);
	await waitFor(() => evaluate(`G.S.phase === 'cycle' && G.S.idx === 1 && G.S.t > 0.5`));
	await shot('4-playing.png');

	// on to round MEMORY_FROM - 1, two perfect rounds behind, and win it: the streak's bonus
	await evaluate(`Object.assign(G.S, { round: G.MEMORY_FROM - 1, streak: 2, score: 30, results: [3, 3, 2, 3, 3, 2, 3, 3, 3], chances: 3, pass: 1 })`);
	await waitFor(() => evaluate(`G.S.phase === 'cycle' && G.current() === G.S.answer && G.S.t > 0.3`), 60000);
	await press();
	// the win's ring gone and the score rolled up, the win still showing
	await sleep(950);
	await shot('5-perfect.png');

	// the next round hides its halves
	await waitFor(() => evaluate(`G.S.phase === 'cycle' && G.S.idx === 1 && G.S.t > 0.5`));
	await shot('6-remember.png');

	// a best score: the last chance lost
	await evaluate(`Object.assign(G.S, { score: 46, chances: 0 })`);
	await waitFor(() => evaluate(`G.S.phase === 'over'`), 60000);
	await sleep(1400);
	await shot('7-best.png');

	console.log('page errors', JSON.stringify(problems));
} finally {
	ws.close();
	chrome.kill();
	await sleep(500);

	try {
		rmSync(profile, { recursive: true, force: true });
	} catch {
		// Chrome hasn't let go yet
	}

	process.exit();
}
