// The rules, a plain module (no DOM, no Svelte): state S, update(dt), press(), and the events through setHooks.
//
// Three parts split the button, each a pigment, red, yellow or blue, or clear (none). They mix by proportion, after
// Mixed Results: not one of each, and at least two pigments (no one-color mixes: not all three the same, nor two of
// one and a clear), which leaves nine mixes, one for each hue of the RYB color wheel but the pigments' own: two
// pigments and a clear make the color halfway between them, two of one pigment and one of another the color a third
// of the way. The pigments' own hues still take turns in the center, among the others.
//
// A round: three parts split the button, their mix is the answer, and five hues in a row round the wheel, the answer
// somewhere among them, take turns in the button's center, a pass showing each once, in a new order each pass. Pressing
// while the answer shows wins the round: 3 stars in the first pass, 2 in the second, 1 in the third, none in the
// fourth. A pass lost loses a star; so does a wrong press, which also ends the pass. Losing the fourth ends the game.
//
// The star is lost when the pass ends, not when the answer goes by, so the moment can't give the answer away.

// the parts: three pigments, and clear
export const RED = 'r';
export const YELLOW = 'y';
export const BLUE = 'b';
export const CLEAR = 'c';
export const PARTS = [RED, YELLOW, BLUE, CLEAR];

// The colors: the twelve hues of the wheel, 1 to 12, red round to red-purple (0 is none), each mix with its one
// recipe (the pigments' own hues are none). Spaced evenly to the eye (in OKLab) between each two pigments, which are
// fixed: the steps from red to yellow, the shortest way round, come out a little smaller than the others.
export const COLORS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const COLOR = {
	1: '#ff2a1a',
	2: '#ff6c05',
	3: '#ff9922',
	4: '#ffc139',
	5: '#ffe600',
	6: '#a0cf37',
	7: '#01c285',
	8: '#01adc1',
	9: '#4d8ef0',
	10: '#9568eb',
	11: '#c647c0',
	12: '#ed2e81'
};
export const NAME = {
	1: 'red',
	2: 'red-orange',
	3: 'orange',
	4: 'yellow-orange',
	5: 'yellow',
	6: 'yellow-green',
	7: 'green',
	8: 'blue-green',
	9: 'blue',
	10: 'blue-purple',
	11: 'purple',
	12: 'red-purple'
};
export const RECIPE = {
	2: 'rry',
	3: 'ryc',
	4: 'ryy',
	6: 'yyb',
	7: 'ybc',
	8: 'ybb',
	10: 'rbb',
	11: 'rbc',
	12: 'rrb'
};
// the hues three parts can make: the answers
export const MIXES = COLORS.filter((c) => RECIPE[c]);
// a pigment's own hue (clear has none)
export const HUE = { r: 1, y: 5, b: 9, c: 0 };

// the parts in their order, red, yellow, blue, clear
const sorted = (parts) => [...parts].sort((p, q) => PARTS.indexOf(p) - PARTS.indexOf(q)).join('');

// the hue three parts make, 0 if they make none (one of each, or fewer than two pigments)
export const mix = (parts) => +(COLORS.find((c) => RECIPE[c] === sorted(parts)) ?? 0);

// The hues taking turns: PASS of them in a row round the wheel, the answer among them, at its place `at` (0 for the
// first). Not always in the middle, or a pass seen whole would give it away; the same all round, or passes compared
// would.
export const PASS = 5;
export const choices = (answer, at) => Array.from({ length: PASS }, (_, i) => ((answer - at + i + 11) % 12) + 1);

export const STARS = 3;

// how long each color shows: a few seconds at first, a little less each round, down to MIN_SHOW
export const START_SHOW = 2.4;
export const SHOW_DECAY = 0.95;
export const MIN_SHOW = 0.9;
export const showFor = (round) => Math.max(MIN_SHOW, START_SHOW * SHOW_DECAY ** (round - 1));

// a round opens with the parts alone for a moment, to take them in; so does a game resumed
export const INTRO = 1.1;

// From this round on, the parts hide (fade to gray) once the colors start taking turns, to be remembered; they show
// again on a win and at the reveal, and while a resumed game counts in. Its rounds open longer, to take them in.
// 0 turns it off.
export const MEMORY_FROM = 11;
export const MEMORY_INTRO = 1.6;
export const memoryRound = (round) => !S.practice && MEMORY_FROM > 0 && round >= MEMORY_FROM;

// The first rounds are to learn by: the hint says how parts mix. A practice game is all such rounds: the parts never
// hidden, the pace no faster than the last of them.
export const TRAINING_ROUNDS = 5;
export const training = (round) => S.practice || round <= TRAINING_ROUNDS;

// A perfect streak: 3-star rounds in a row. From the STREAK_FROMth on, each earns a bonus star. 0 turns it off.
export const STREAK_FROM = 3;
export const RESUME = 0.8;
// the win shown before the next round
export const HIT = 1.3;
// the answer shown before the game over
export const REVEAL = 1.8;
// a press this soon after the answer went by still counts, as it was meant for it
export const GRACE = 0.2;

let random = Math.random;
export const setRandom = (fn) => (random = fn);

const pick = (list) => list[Math.floor(random() * list.length)];

const shuffle = (list) => {
	const a = [...list];

	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}

	return a;
};

export const S = {
	phase: 'idle',
	round: 0,
	// the three parts, in their places round the button
	parts: [],
	answer: 0,
	// the hues taking turns this round
	choices: [],
	order: [],
	idx: 0,
	t: 0,
	show: START_SHOW,
	chances: STARS,
	// the passes begun this round, the first being 1
	pass: 0,
	timer: 0,
	grace: 0,
	graceStars: 0,
	// lost the last chance, but within the grace of the answer going by
	ending: false,
	// the intro before carrying on the pass a pause stopped, rather than starting one
	carryOn: false,
	resumeTo: '',
	// every color shown, counting from the game's start (the page keys the center's pop by it)
	shown: 0,
	results: [],
	score: 0,
	// the stars of the last round won
	won: 0,
	// perfect rounds in a row, and the bonus the last win earned
	streak: 0,
	bonus: 0,
	// the intro's length, for the ring that counts it
	introLen: INTRO,
	// a practice game: training rounds only, and chill: no stars to lose, the passes going round until the mix is
	// pressed, never over; not counted in the stats
	practice: false
};

let hooks = {};
export const setHooks = (h) => (hooks = h);
const emit = (name, ...args) => hooks[name]?.(...args);

export const current = () => (S.phase === 'cycle' ? S.order[S.idx] : 0);

// how much of the star at stake is left, 1 to 0, as the pass goes on
export const stake = () => {
	if (S.ending || S.phase === 'hit' || S.phase === 'reveal' || S.phase === 'over' || (S.phase === 'intro' && !S.carryOn)) {
		return S.phase === 'intro' ? 1 : 0;
	}

	return Math.max(0, 1 - (S.idx + S.t / S.show) / PASS);
};

// a new game waits, ready, for a press (start) before its first round, for the rules below the button to be read;
// practice: training rounds only
export function newGame(practice = false) {
	Object.assign(S, {
		practice,
		round: 0,
		results: [],
		score: 0,
		won: 0,
		shown: 0,
		parts: [],
		answer: 0,
		choices: [],
		chances: STARS,
		pass: 0,
		idx: 0,
		t: 0,
		order: [],
		streak: 0,
		bonus: 0,
		phase: 'ready'
	});
}

export function start() {
	if (S.phase === 'ready') {
		startRound();
	}
}

function startRound() {
	// not the last round's answer again (each hue has the one recipe, so not its parts either)
	const answer = pick(MIXES.filter((c) => c !== S.answer));
	const parts = shuffle([...RECIPE[answer]]);

	S.round++;
	Object.assign(S, {
		parts,
		answer,
		choices: choices(answer, Math.floor(random() * PASS)),
		show: showFor(S.practice ? Math.min(S.round, TRAINING_ROUNDS) : S.round),
		chances: STARS,
		pass: 0,
		order: [],
		idx: 0,
		t: 0,
		grace: 0,
		ending: false,
		carryOn: false,
		phase: 'intro',
		timer: memoryRound(S.round) ? MEMORY_INTRO : INTRO
	});
	S.introLen = S.timer;
	emit('round', parts);
}

// a new pass: the five in a new order, not starting with the color just shown, nor, in a round's first pass, with the
// answer (the parts need a moment's thought)
function newPass() {
	const others = S.choices;
	const lastShown = S.order[S.idx] ?? S.order[S.order.length - 1];
	let order;

	do {
		order = shuffle(others);
	} while (order[0] === lastShown || (S.pass === 0 && order[0] === S.answer));

	S.pass++;
	S.order = order;
	S.idx = 0;
	S.t = 0;
	showColor();
}

function showColor() {
	S.phase = 'cycle';
	S.shown++;
	emit('show', S.order[S.idx]);
}

export function update(dt) {
	if (S.grace > 0) {
		S.grace -= dt;

		if (S.grace <= 0 && S.ending) {
			lose();
			return;
		}
	}

	if (S.phase === 'intro') {
		S.timer -= dt;

		if (S.timer <= 0) {
			if (S.carryOn) {
				S.carryOn = false;
				S.t = 0;
				showColor();
			} else {
				newPass();
			}
		}
	} else if (S.phase === 'cycle') {
		S.t += dt;

		while (S.phase === 'cycle' && S.t >= S.show) {
			S.t -= S.show;
			endShow();
		}
	} else if (S.phase === 'hit') {
		S.timer -= dt;

		if (S.timer <= 0) {
			startRound();
		}
	} else if (S.phase === 'reveal') {
		S.timer -= dt;

		if (S.timer <= 0) {
			S.phase = 'over';
			emit('over');
		}
	}
}

function endShow() {
	if (S.order[S.idx] === S.answer) {
		S.grace = GRACE;
		S.graceStars = S.chances;
	}

	if (S.idx + 1 < PASS) {
		S.idx++;
		showColor();
		return;
	}

	// the pass is over: in practice, just another (a press within the grace of an answer last in the pass still wins)
	if (S.practice) {
		newPass();
		return;
	}

	S.chances--;

	if (S.chances < 0) {
		if (S.grace > 0) {
			// the answer was the pass's last: a moment yet for a late press, the next color showing meanwhile
			S.ending = true;
			S.chances = 0;
			S.idx = 0;
			S.order = shuffle(S.order.slice(0, PASS - 1)).concat(S.order[PASS - 1]);
			showColor();
		} else {
			lose();
		}

		return;
	}

	emit('lost', S.chances);
	newPass();
}

// The one input. Returns what it did: 'hit', 'wrong', or null for nothing.
export function press() {
	if (S.phase !== 'cycle') {
		return null;
	}

	if (S.grace > 0) {
		win(S.graceStars);
		return 'hit';
	}

	if (current() === S.answer) {
		win(S.chances);
		return 'hit';
	}

	const color = current();

	// in practice a wrong press costs nothing, and the pass goes on
	if (S.practice) {
		emit('wrong', color, S.chances);
		return 'wrong';
	}

	S.chances--;
	emit('wrong', color, S.chances);

	if (S.chances < 0) {
		S.chances = 0;
		lose();
	} else {
		S.idx = PASS - 1;
		S.order[S.idx] = color;
		newPass();
	}

	return 'wrong';
}

function win(stars) {
	// (practice keeps no streak)
	S.streak = stars === STARS && !S.practice ? S.streak + 1 : 0;
	S.bonus = STREAK_FROM > 0 && S.streak >= STREAK_FROM ? 1 : 0;
	S.results.push(stars);
	S.score += stars + S.bonus;
	S.won = stars;
	S.grace = 0;
	S.ending = false;
	S.phase = 'hit';
	S.timer = HIT;
	emit('hit', stars, S.bonus, S.streak);
}

function lose() {
	S.streak = 0;
	S.grace = 0;
	S.ending = false;
	S.phase = 'reveal';
	S.timer = REVEAL;
	emit('lose');
}

// the stars a round, the rounds' own (bonuses left out)
export const average = () => (S.results.length ? S.results.reduce((sum, s) => sum + s, 0) / S.results.length : 0);

// the parts hidden, to be remembered
export const hidden = () => memoryRound(S.round) && S.phase === 'cycle';

// ---------- pausing, saving ----------

export const canPause = () => ['intro', 'cycle', 'hit'].includes(S.phase);

export function pause() {
	if (!canPause()) {
		return false;
	}

	// a late press's moment is let go: the pass's end stands
	if (S.ending) {
		lose();
		return false;
	}

	S.resumeTo = S.phase;
	S.grace = 0;
	S.phase = 'paused';
	return true;
}

export function resume() {
	if (S.phase !== 'paused') {
		return;
	}

	if (S.resumeTo === 'hit') {
		startRound();
	} else if (S.resumeTo === 'intro') {
		S.phase = 'intro';
		S.timer = Math.max(S.timer, RESUME);
		S.introLen = Math.max(S.introLen, S.timer);
	} else {
		// the pass carries on where it stopped, the color then showing shown again from its start
		S.phase = 'intro';
		S.timer = RESUME;
		S.introLen = RESUME;
		S.carryOn = true;
	}
}

const KEPT = [
	'round',
	'parts',
	'answer',
	'choices',
	'order',
	'idx',
	't',
	'show',
	'chances',
	'pass',
	'timer',
	'carryOn',
	'resumeTo',
	'shown',
	'results',
	'score',
	'won',
	'streak',
	'bonus',
	'introLen',
	'practice'
];

// a game under way, to save; null for none
export const snapshot = () => {
	if (S.phase !== 'paused' && !canPause()) {
		return null;
	}

	const snap = Object.fromEntries(KEPT.map((k) => [k, structuredClone(S[k])]));

	if (S.phase !== 'paused') {
		snap.resumeTo = S.phase;
	}

	return snap;
};

// a saved game back, paused (a two-color game, saved before the parts came in, is let go)
export const restore = (snap) => {
	if (!Array.isArray(snap?.parts) || !mix(snap.parts)) {
		throw new Error('not a game of parts');
	}

	// (saved before the hues slid: the answer in the middle)
	if (!snap.choices?.includes(snap.answer)) {
		snap = { ...snap, choices: choices(snap.answer, 2) };
	}

	// (a game saved before practice came in was a challenge)
	Object.assign(S, { practice: false }, structuredClone(snap), { phase: 'paused', grace: 0, ending: false });
};
