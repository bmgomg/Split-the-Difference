import { beforeEach, describe, expect, it } from 'vitest';
import * as G from './game';

const { S } = G;
const STREAK_ROUNDS = G.STREAK_FROM + 2;

// runs the game on in small steps
const run = (seconds, step = 0.05) => {
	for (let t = 0; t < seconds - 1e-9; t += step) {
		G.update(step);
	}
};

// on to the moment the center shows `color` (or the pass's end)
const until = (pred, limit = 200) => {
	for (let i = 0; i < limit * 20 && !pred(); i++) {
		G.update(0.05);
	}
};

let events;

beforeEach(() => {
	events = [];
	G.setHooks(
		new Proxy(
			{},
			{
				get:
					(_, name) =>
					(...args) =>
						events.push([name, ...args])
			}
		)
	);
	G.newGame();
	G.start();
});

describe('a new game', () => {
	it('waits, ready, for a press before its first round', () => {
		G.newGame();
		expect(S.phase).toBe('ready');
		run(10);
		expect(S.phase).toBe('ready');
		expect(S.round).toBe(0);
		expect(G.press()).toBe(null);
		expect(G.snapshot()).toBe(null);
		G.start();
		expect(S.phase).toBe('intro');
		expect(S.round).toBe(1);
	});
});

describe('a round', () => {
	it('mixes the halves by XOR into a third color', () => {
		for (let i = 0; i < 50; i++) {
			G.newGame();
			G.start();
			expect(S.a).not.toBe(S.b);
			expect(S.answer).toBe(S.a ^ S.b);
			expect([S.a, S.b]).not.toContain(S.answer);
			expect(G.COLORS).toContain(S.answer);
		}
	});

	it('opens with the halves alone, then shows the five others, the answer not first', () => {
		expect(S.phase).toBe('intro');
		expect(G.current()).toBe(0);
		run(G.INTRO + 0.05);
		expect(S.phase).toBe('cycle');
		expect(S.order).toHaveLength(5);
		expect(S.order).not.toContain(S.a);
		expect(S.order).not.toContain(S.b);
		expect(S.order).toContain(S.answer);
		expect(S.order[0]).not.toBe(S.answer);
	});

	it('gives 3 stars for the first pass', () => {
		until(() => G.current() === S.answer);
		expect(G.press()).toBe('hit');
		expect(S.results).toEqual([3]);
		expect(S.score).toBe(3);
		run(G.HIT + 0.05);
		expect(S.round).toBe(2);
		expect(S.phase).toBe('intro');
	});

	it('loses a star at the end of a pass, not when the answer goes by', () => {
		until(() => G.current() === S.answer);
		const lostBefore = events.filter((e) => e[0] === 'lost').length;
		until(() => G.current() !== S.answer && S.grace <= 0);
		expect(S.chances).toBe(S.idx === 0 ? 2 : 3);
		until(() => S.pass === 2);
		expect(S.chances).toBe(2);
		expect(events.filter((e) => e[0] === 'lost').length).toBe(lostBefore + 1);
		until(() => G.current() === S.answer);
		G.press();
		expect(S.results).toEqual([2]);
	});

	it('counts a press just after the answer went by', () => {
		until(() => G.current() === S.answer);
		until(() => G.current() !== S.answer);
		expect(S.grace).toBeGreaterThan(0);
		expect(G.press()).toBe('hit');
		expect(S.results[0]).toBe(3);
	});

	it('takes a star for a wrong press, and starts a new pass', () => {
		until(() => S.phase === 'cycle');
		const wrong = G.current();
		expect(wrong).not.toBe(S.answer);
		expect(G.press()).toBe('wrong');
		expect(S.chances).toBe(2);
		expect(S.pass).toBe(2);
		expect(S.idx).toBe(0);
		expect(G.current()).not.toBe(wrong);
	});

	it('ends the game when the fourth pass is lost', () => {
		until(() => S.phase === 'reveal');
		expect(S.pass).toBe(4);
		expect(S.results).toEqual([]);
		run(G.REVEAL + 0.05);
		expect(S.phase).toBe('over');
		expect(events.some((e) => e[0] === 'over')).toBe(true);
	});

	it('ends the game on a fourth wrong press', () => {
		for (let i = 0; i < 4; i++) {
			until(() => S.phase === 'cycle' && G.current() !== S.answer && S.grace <= 0);
			G.press();
		}

		expect(S.phase).toBe('reveal');
	});

	it('speeds up, round by round', () => {
		expect(G.showFor(1)).toBe(G.START_SHOW);
		expect(G.showFor(5)).toBeLessThan(G.showFor(4));
		expect(G.showFor(100)).toBe(G.MIN_SHOW);
	});
});

// wins rounds on to the start of round n: perfectly, or with `stars` stars
const winTo = (n, stars = 3) => {
	while (S.round < n) {
		until(() => G.current() === S.answer && S.pass === 4 - stars && S.grace <= 0);
		G.press();
		until(() => S.phase === 'intro');
	}
};

describe('hidden halves', () => {
	it('hide from MEMORY_FROM on, once the colors take turns, after a longer look', () => {
		winTo(G.MEMORY_FROM - 1);
		until(() => S.phase === 'cycle');
		expect(G.hidden()).toBe(false);
		winTo(G.MEMORY_FROM);
		expect(S.phase).toBe('intro');
		expect(S.timer).toBe(G.MEMORY_INTRO);
		expect(G.hidden()).toBe(false);
		until(() => S.phase === 'cycle');
		expect(G.hidden()).toBe(true);
		until(() => G.current() === S.answer);
		G.press();
		expect(G.hidden()).toBe(false);
	});
});

describe('practice', () => {
	beforeEach(() => {
		G.newGame(true);
		G.start();
	});

	it('is training rounds only: the dots throughout, the halves never hidden', () => {
		winTo(G.MEMORY_FROM + 1);
		expect(G.training(S.round)).toBe(true);
		expect(S.timer).toBe(G.INTRO);
		until(() => S.phase === 'cycle');
		expect(G.hidden()).toBe(false);
	});

	it('has no stars to lose: the passes go round until the mix is pressed', () => {
		until(() => S.pass === 6);
		expect(S.phase).toBe('cycle');
		expect(S.chances).toBe(G.STARS);
		expect(events.some((e) => e[0] === 'lost' || e[0] === 'lose')).toBe(false);
		until(() => G.current() === S.answer && S.grace <= 0);
		expect(G.press()).toBe('hit');
	});

	it('lets a wrong press go: no star taken, the pass going on', () => {
		for (let i = 0; i < 6; i++) {
			until(() => S.phase === 'cycle' && G.current() !== S.answer && S.grace <= 0);
			const { pass, idx } = S;
			expect(G.press()).toBe('wrong');
			expect([S.pass, S.idx, S.chances]).toEqual([pass, idx, G.STARS]);
			until(() => S.idx !== idx);
		}

		expect(S.phase).toBe('cycle');
	});

	it('keeps no streak', () => {
		winTo(STREAK_ROUNDS);
		expect(S.streak).toBe(0);
		expect(S.bonus).toBe(0);
	});

	it('speeds up no further than the last training round', () => {
		winTo(G.TRAINING_ROUNDS + 3);
		expect(S.show).toBe(G.showFor(G.TRAINING_ROUNDS));
	});

	it('is kept when saved, and a new game is a challenge again', () => {
		until(() => S.phase === 'cycle');
		const snap = JSON.parse(JSON.stringify(G.snapshot()));
		G.newGame();
		expect(S.practice).toBe(false);
		expect(G.training(G.TRAINING_ROUNDS + 1)).toBe(false);
		G.restore(snap);
		expect(S.practice).toBe(true);
	});
});

describe('a perfect streak', () => {
	it('earns a bonus star a round from its STREAK_FROMth round on', () => {
		winTo(G.STREAK_FROM);
		expect(S.score).toBe(3 * (G.STREAK_FROM - 1));
		winTo(G.STREAK_FROM + 1);
		expect(S.streak).toBe(G.STREAK_FROM);
		expect(S.score).toBe(3 * G.STREAK_FROM + 1);
		expect(G.average()).toBe(3);
	});

	it('is broken by a round won with less than 3 stars', () => {
		winTo(G.STREAK_FROM + 1);
		winTo(G.STREAK_FROM + 2, 2);
		expect(S.streak).toBe(0);
		expect(S.bonus).toBe(0);
	});
});

describe('pausing and saving', () => {
	it('carries the pass on where it stopped', () => {
		until(() => S.phase === 'cycle' && S.idx === 2);
		const color = G.current();
		expect(G.pause()).toBe(true);
		run(10);
		expect(S.phase).toBe('paused');
		G.resume();
		run(G.RESUME + 0.05);
		expect(S.idx).toBe(2);
		expect(G.current()).toBe(color);
	});

	it('saves and restores a game', () => {
		until(() => G.current() === S.answer);
		G.press();
		run(G.HIT + G.INTRO + 0.5);
		const snap = JSON.parse(JSON.stringify(G.snapshot()));
		const { a, b, round, score } = S;
		G.newGame();
		G.start();
		G.restore(snap);
		expect(S.phase).toBe('paused');
		expect([S.a, S.b, S.round, S.score]).toEqual([a, b, round, score]);
		G.resume();
		run(G.RESUME + 0.05);
		expect(S.phase).toBe('cycle');
	});

	it('has nothing to save once over', () => {
		until(() => S.phase === 'over');
		expect(G.snapshot()).toBe(null);
	});
});
