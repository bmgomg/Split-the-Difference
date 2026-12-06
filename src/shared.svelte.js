// The store `ss`: the page shown, what the game shows (copied from game.js's S every frame by sync), the stats, the
// games kept (the challenge saved, practice held for the session), and what the one button says and does.
import { APP_STATE, ASIDE_MS, ROTATE_MS } from './const';
import * as G from './game';
import { sfx } from './sfx';
import { sound, startMusic, toggleMusic, toggleSfx } from './sound.svelte';

export const PAGES = ['home', 'launcher', 'game'];

export const ss = $state({
	page: 'home',
	scale: 1,
	// the game as shown
	g: {},
	stats: { games: 0, best: 0 },
	// the game just over made a best score
	record: false,
	// Reset stats pressed once: the button asks, Sure?, and a second press resets them
	confirmReset: false,
	// a word below the button: { text, kind, id }
	feedback: null,
	// bumped on each event, for the page's one-off animations
	hitId: 0,
	wrongId: 0,
	lostId: 0,
	roundId: 0
});

// ---------- the button ----------

// What the one button says, and does, as things stand: a list of labels (each said in turn, for ROTATE_MS), or null
// when it's the game itself; ms, how long it's said for, if not ROTATE_MS. A label's act names it: a switch's words change (Mute, Unmute), its place doesn't.
const HOME = { text: 'Home', act: 'home', ms: ASIDE_MS };

export const labels = () => {
	if (ss.page === 'home') {
		return [
			{ text: 'Next', act: 'next' },
			{ text: sound.sfx ? 'Mute sounds' : 'Unmute sounds', act: 'sfx', ms: ASIDE_MS },
			{ text: sound.music ? 'Mute music' : 'Unmute music', act: 'music', ms: ASIDE_MS }
		];
	}

	// the kinds of game; each opens the game page on its saved game, paused (Resume), or a new one, ready (Start)
	if (ss.page === 'launcher') {
		return [{ text: 'Challenge', act: 'challenge' }, { text: 'Practice', act: 'practice' }, HOME];
	}

	const phase = ss.g.phase;

	const practice = ss.g.practice;

	// Reset stats only here, once there are stats, last, after Home, and asking first: a press meant for Start, landing
	// late, goes Home, and a press on it only asks; not in practice, which the stats leave out
	if (phase === 'ready') {
		const reset = ss.confirmReset
			? { text: 'Sure?', sub: 'press again to reset', act: 'reset', ms: ROTATE_MS }
			: { text: 'Reset stats', act: 'reset', ms: ASIDE_MS };
		return [{ text: 'Start', act: 'start' }, HOME, ...(ss.stats.games && !practice ? [reset] : [])];
	}

	// (Home right after Resume: a press meant for Resume landing late goes Home, the game still saved, not to a new one)
	if (phase === 'paused') {
		// practice: nothing to count, nothing to start over
		if (practice) {
			return [{ text: 'Resume', act: 'resume' }, HOME];
		}

		return [{ text: 'Resume', sub: `round ${ss.g.round} · ${ss.g.score} ★`, act: 'resume' }, HOME, { text: 'New game', act: 'new' }];
	}

	if (phase === 'over') {
		// (only a challenge ends)
		return [{ text: 'Play again', act: 'challenge' }, HOME];
	}

	return null;
};

export function act(what) {
	if (what === 'next') {
		goTo('launcher');
	} else if (what === 'sfx') {
		toggleSfx();
	} else if (what === 'music') {
		toggleMusic();
	} else if (what === 'challenge' || what === 'practice') {
		const practice = what === 'practice';

		// its game under way: the one in hand, paused, or the one kept; else a new one (practice: Start the first time
		// in the session, Resume after)
		if (!(G.S.phase === 'paused' && G.S.practice === practice) && !restoreGame(practice)) {
			G.newGame(practice);
		}

		ss.record = false;
		ss.feedback = null;
		goTo('game');
	} else if (what === 'new') {
		// the paused game let go, for a new one of its kind
		clearGame(G.S.practice);
		G.newGame(G.S.practice);
		ss.feedback = null;
	} else if (what === 'reset') {
		if (ss.confirmReset) {
			ss.stats = { games: 0, best: 0 };
			saveStats();
			// (the Best rolling down to 0 says so)
			sfx.reset();
			ss.confirmReset = false;
		} else {
			sfx.question();
			ss.confirmReset = true;
		}
	} else if (what === 'start') {
		G.start();
		sfx.start();
		startMusic();
	} else if (what === 'resume') {
		G.resume();
		sfx.resume();
		startMusic();
	} else if (what === 'home') {
		// a paused game stays kept: Next, then its kind (Challenge or Practice), then Resume, brings it back
		if (G.S.phase === 'paused') {
			persistGame();
		}

		goTo('home');
	} else if (what === 'press') {
		G.press();
	}

	sync();
}

// ---------- the pages ----------

export let way = 1;

export function goTo(page) {
	if (page === ss.page) {
		return;
	}

	way = PAGES.indexOf(page) > PAGES.indexOf(ss.page) ? 1 : -1;
	ss.page = page;
	sfx.slide(500, way);
}

// ---------- the game ----------

const say = (text, kind = '') => (ss.feedback = { text, kind, id: (ss.feedback?.id ?? 0) + 1 });

const HIT_WORDS = ['Just in time', 'Phew!', 'Nice!', 'Perfect!'];

G.setHooks({
	round: (a, b) => {
		ss.roundId++;
		sfx.round(a, b);

		if (G.memoryRound(G.S.round) && G.S.round === G.MEMORY_FROM) {
			say('Remember the halves');
		}

		persistGame();
	},
	show: (color) => sfx.show(color),
	hit: (stars, bonus) => {
		ss.hitId++;
		sfx.hit(stars, bonus);
		// (the streak's count is the hint's, below; practice has no stars to count)
		say(G.S.practice ? 'Nice!' : bonus ? `Perfect! +${bonus}★` : HIT_WORDS[stars], 'hit');
	},
	wrong: () => {
		ss.wrongId++;
		sfx.wrong();
		say('Not that one', 'wrong');
	},
	lost: () => {
		ss.lostId++;
		sfx.lost();
	},
	lose: () => {
		sfx.lose();
		ss.feedback = null;

		// (practice is left out of the stats)
		if (!G.S.practice) {
			const { best, games } = ss.stats;
			ss.record = games > 0 && G.S.score > best;
			ss.stats = { games: games + 1, best: Math.max(best, G.S.score) };
			saveStats();
		}

		clearGame(G.S.practice);
	},
	over: () => {
		if (ss.record) {
			sfx.record();
		}
	}
});

// what the page shows, from the game's state; every frame
export function sync() {
	const S = G.S;
	const intro = S.phase === 'intro' ? 1 - S.timer / S.introLen : 0;

	ss.g = {
		phase: S.phase,
		round: S.round,
		a: S.a,
		b: S.b,
		answer: S.answer,
		current: G.current(),
		chances: S.chances,
		stake: G.stake(),
		ending: S.ending,
		// how far the color showing has gone, 0 to 1 (or the intro)
		progress: S.phase === 'cycle' ? S.t / S.show : Math.max(0, Math.min(1, intro)),
		show: S.show,
		pass: S.pass,
		shown: S.shown,
		score: S.score,
		rounds: S.results.length,
		average: G.average(),
		won: S.won,
		streak: S.streak,
		hidden: G.hidden(),
		memory: G.memoryRound(S.round),
		practice: S.practice,
		training: G.training(S.round)
	};
}

export function frame(dt) {
	if (ss.page === 'game') {
		G.update(dt);
	}

	sync();
}

// leaving the window, or hiding the tab, pauses the game; the button then says Resume
export function pause() {
	if (ss.page === 'game' && G.pause()) {
		sfx.pause();
		ss.feedback = null;
		persistGame();
		sync();
	}
}

// ---------- saving ----------

const KEY_STATS = `${APP_STATE} • stats`;
// the saved challenge (and practice's key, from when it was saved too: cleared)
const keyGame = (practice) => `${APP_STATE} • ${practice ? 'practice' : 'game'}`;

// practice, held for the session only: nothing in it is worth a reload
let practiceSnap = null;

const store = {
	get: (key) => {
		try {
			return JSON.parse(localStorage.getItem(key));
		} catch {
			return null;
		}
	},
	set: (key, value) => {
		try {
			localStorage.setItem(key, JSON.stringify(value));
		} catch {
			// private windows and full storage: just not saved
		}
	},
	remove: (key) => {
		try {
			localStorage.removeItem(key);
		} catch {
			// as above
		}
	}
};

const saveStats = () => store.set(KEY_STATS, ss.stats);

export function persistGame() {
	const snap = G.snapshot();

	if (snap?.practice) {
		practiceSnap = snap;
	} else if (snap) {
		store.set(keyGame(false), snap);
	}
}

const clearGame = (practice) => (practice ? (practiceSnap = null) : store.remove(keyGame(false)));

// the kept game of a kind back, paused; false for none
function restoreGame(practice) {
	const snap = practice ? practiceSnap : store.get(keyGame(false));

	if (!(snap?.round > 0)) {
		return false;
	}

	try {
		// (the kind is the one asked for, for a challenge saved before practice came in)
		G.restore({ ...snap, practice });
		return true;
	} catch {
		clearGame(practice);
		return false;
	}
}

// on the first load: the stats (the saved challenge waits for Challenge to be picked on the launcher)
export function load() {
	ss.stats = { ...ss.stats, ...store.get(KEY_STATS) };
	store.remove(keyGame(true));
	sync();

	if (import.meta.env.DEV) {
		window.G = G;
		window.ss = ss;
	}
}
