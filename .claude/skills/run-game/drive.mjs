// Drives headless Chrome over the DevTools protocol: splash → Home → the launcher → a game: a win, a wrong press, a
// pause, a loss → then Home on an emulated 720 × 1280 phone, by touch. See SKILL.md.
// node drive.mjs <output folder> [url]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const OUT = process.argv[2];
const URL = process.argv[3] ?? 'http://localhost:2291/';
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9335;

if (!OUT) {
	console.error('usage: node drive.mjs <output folder> [url]');
	process.exit(1);
}

mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'run-game-'));

const chrome = spawn(CHROME, [
	'--headless=new',
	`--remote-debugging-port=${PORT}`,
	`--user-data-dir=${profile}`,
	'--window-size=450,800',
	'--no-first-run',
	// silent: a browser left behind (a run stopped partway) would otherwise play the music on and on
	'--mute-audio',
	'about:blank'
]);

let target;

for (let i = 0; i < 40 && !target; i++) {
	await sleep(250);

	try {
		const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
		target = list.find((t) => t.type === 'page');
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
	} else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') {
		problems.push(d.params.args.map((a) => a.value ?? a.description).join(' '));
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
};

// the one input: Space (the button's own key, anywhere on the page)
const press = async () => {
	const base = { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 };
	await send('Input.dispatchKeyEvent', { type: 'keyDown', ...base });
	await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
};

// a finger on the button, in the middle of the page
const tap = async () => {
	const p = await evaluate(
		"(() => { const r = document.querySelector('.button').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()"
	);
	await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] });
	await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};

const label = () => evaluate("document.querySelector('.button')?.dataset.label ?? null");
const state = () =>
	evaluate(
		"({ page: ss.page, phase: G.S.phase, round: G.S.round, chances: G.S.chances, pass: G.S.pass, score: G.S.score, label: document.querySelector('.button')?.dataset.label })"
	);

const waitFor = async (fn, ms = 20000) => {
	for (let t = 0; t < ms && !(await fn()); t += 50) {
		await sleep(50);
	}
};

// waits for the button to say this (its words take turns), then presses it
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

	await send('Emulation.setDeviceMetricsOverride', { width: 450, height: 800, deviceScaleFactor: 2, mobile: false });
	await send('Page.navigate', { url: URL });
	await waitFor(async () => await evaluate("!!document.querySelector('.button')"));
	await sleep(1200);
	await shot('1-home.png');
	await waitFor(async () => (await label())?.startsWith('Mute s'));
	await sleep(400);
	await shot('1b-home-mute.png');

	await pressWhen('next');
	await sleep(250);
	await shot('2a-rolling.png');
	await sleep(900);
	await shot('2-launcher.png');
	console.log('launcher', JSON.stringify(await state()));

	await pressWhen('challenge');
	await sleep(900);
	await shot('3a-ready.png');
	console.log('ready', JSON.stringify(await state()));
	await pressWhen('start');
	await sleep(600);
	await shot('3-intro.png');
	await waitFor(() => evaluate("G.S.phase === 'cycle'"));
	await sleep(500);
	await shot('3b-cycle.png');
	console.log('playing', JSON.stringify(await state()));

	// a win: pressed as the answer shows
	await waitFor(() => evaluate('G.current() === G.S.answer && G.S.t > 0.3'));
	await press();
	await sleep(150);
	await shot('4-hit.png');
	await sleep(500);
	await shot('4b-hit-later.png');
	console.log('hit', JSON.stringify(await state()));

	// a wrong press
	await waitFor(() => evaluate("G.S.phase === 'cycle' && G.current() !== G.S.answer && G.S.grace <= 0 && G.S.t > 0.4"));
	await press();
	await sleep(120);
	await shot('5-wrong.png');
	await sleep(1500);
	await shot('5b-after-wrong.png');
	console.log('wrong', JSON.stringify(await state()));

	// leaving the window pauses: the button says Resume
	await evaluate("window.dispatchEvent(new Event('blur'))");
	await sleep(700);
	await shot('6-paused.png');
	console.log('paused', JSON.stringify(await state()));
	// Home from the pause, the game saved, and the page reloaded: Next → Challenge opens the game on it, paused, saying
	// Resume (Home, New game in turn)
	await pressWhen('home');
	await sleep(900);
	await send('Page.reload');
	await waitFor(async () => (await label())?.startsWith('Next'));
	await sleep(400);
	await pressWhen('next');
	await sleep(900);
	await pressWhen('challenge');
	await sleep(900);
	await shot('6b-resume.png');
	console.log('saved', JSON.stringify(await state()));
	await pressWhen('resume');
	await sleep(400);

	// a perfect streak's bonus, then the halves hiding: round MEMORY_FROM - 1, two perfect rounds behind
	await evaluate(`G.S.round = G.MEMORY_FROM - 1; G.S.streak = 2; G.S.chances = 3; G.S.pass = 1`);
	await waitFor(() => evaluate(`G.S.phase === 'cycle' && G.current() === G.S.answer && G.S.t > 0.3`), 40000);
	await press();
	await sleep(300);
	await shot('6c-streak.png');
	console.log('streak', JSON.stringify({ ...(await state()), streak: await evaluate('G.S.streak'), bonus: await evaluate('G.S.bonus') }));
	await waitFor(() => evaluate(`G.S.phase === 'intro'`));
	await sleep(500);
	await shot('6d-memory-intro.png');
	await waitFor(() => evaluate(`G.S.phase === 'cycle'`));
	await sleep(900);
	await shot('6e-memory-hidden.png');
	console.log('memory', JSON.stringify({ ...(await state()), hidden: await evaluate('G.hidden()') }));

	// the last chance, then the loss
	await evaluate('G.S.chances = 0');
	await sleep(300);
	await shot('7-last-chance.png');
	await waitFor(() => evaluate("G.S.phase === 'reveal'"), 30000);
	await sleep(400);
	await shot('8-reveal.png');
	await waitFor(() => evaluate("G.S.phase === 'over'"));
	await sleep(900);
	await shot('9-over.png');
	console.log('over', JSON.stringify(await state()));

	// practice: Home → Next → Practice → Start; past MEMORY_FROM, the dots still on, the halves never hidden, and the
	// game left out of the stats
	await pressWhen('home');
	await sleep(900);
	await pressWhen('next');
	await sleep(900);
	await shot('9a-launcher.png');
	await pressWhen('practice');
	await sleep(900);
	await shot('9b-practice-ready.png');
	await pressWhen('start');
	const statsBefore = await evaluate('JSON.stringify(ss.stats)');
	await waitFor(() => evaluate("G.S.phase === 'cycle'"));
	await evaluate('G.S.round = G.MEMORY_FROM + 1');
	await sleep(600);
	await shot('9c-practice.png');
	console.log('practice', JSON.stringify({ ...(await state()), practice: await evaluate('G.S.practice'), training: await evaluate('ss.g.training'), hidden: await evaluate('G.hidden()') }));
	// paused, New game lets it go: a new practice game, ready
	await evaluate("window.dispatchEvent(new Event('blur'))");
	await sleep(500);
	await pressWhen('new game');
	await sleep(600);
	console.log('new game', JSON.stringify({ ...(await state()), practice: await evaluate('G.S.practice') }));
	await pressWhen('start');
	await waitFor(() => evaluate("G.S.phase === 'cycle'"));
	await evaluate('G.S.chances = 0');
	await waitFor(() => evaluate("G.S.phase === 'over'"), 30000);
	await sleep(900);
	await shot('9d-practice-over.png');
	console.log('practice over', JSON.stringify({ ...(await state()), statsBefore, statsAfter: await evaluate('JSON.stringify(ss.stats)') }));

	// ---------- itch's frame: a 720 × 1280 phone, by touch ----------
	await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
	await send('Emulation.setDeviceMetricsOverride', { width: 720, height: 1280, deviceScaleFactor: 1, mobile: true });
	await send('Page.navigate', { url: URL });
	await waitFor(async () => await evaluate("!!document.querySelector('.button')"));
	await sleep(1200);
	await shot('10-phone-home.png');
	await waitFor(async () => (await label())?.startsWith('Next'));
	await sleep(250);
	await tap();
	await sleep(1200);
	await waitFor(async () => (await label())?.startsWith('Challenge'));
	await sleep(250);
	await tap();
	await sleep(900);
	await shot('10b-phone-ready.png');
	// Reset stats (there are some, from the desktop's game): it asks first, then a second press resets them
	console.log('stats before', JSON.stringify(await evaluate('JSON.stringify(ss.stats)')));
	await pressWhen('reset');
	await sleep(400);
	await shot('10c-phone-sure.png');
	await pressWhen('sure');
	await sleep(600);
	await shot('10d-phone-reset.png');
	console.log('stats after', JSON.stringify({ stats: await evaluate('JSON.stringify(ss.stats)'), label: await label() }));
	await waitFor(async () => (await label())?.startsWith('Start'));
	await sleep(250);
	await tap();
	await sleep(3000);
	await shot('11-phone-playing.png');
	console.log('phone', JSON.stringify(await state()));

	console.log('page errors', JSON.stringify(problems));
	process.exitCode = problems.length ? 1 : 0;
} catch (e) {
	console.error(e.message);
	console.log('page errors', JSON.stringify(problems));
	process.exitCode = 1;
} finally {
	ws.close();
	chrome.kill();
	await sleep(500);

	try {
		rmSync(profile, { recursive: true, force: true });
	} catch {
		// Chrome hasn't let go yet
	}
}

process.exit();
