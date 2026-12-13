// The sound effects, all made here with Web Audio (after The Floor Is Rainbow's): oscillators and band-passed noise. No
// files, nothing to license or load. The music is sound.svelte.js's.

const SFX_VOLUME = 2.2;

const kitFor = (ctx) => {
	const out = ctx.createGain();
	out.gain.value = SFX_VOLUME;

	// a soft limiter, so that sounds landing together can't clip
	const limit = ctx.createDynamicsCompressor();
	limit.threshold.value = -6;
	limit.knee.value = 6;
	limit.ratio.value = 12;
	limit.attack.value = 0.002;
	limit.release.value = 0.15;
	out.connect(limit).connect(ctx.destination);

	// a second of white noise, for whooshes, played from a random point
	const rate = ctx.sampleRate;
	const noiseBuffer = ctx.createBuffer(1, rate, rate);
	const nd = noiseBuffer.getChannelData(0);

	for (let i = 0; i < nd.length; i++) {
		nd[i] = Math.random() * 2 - 1;
	}

	// at: seconds from now; vol: the peak, reached after attack, from which it dies away over the rest of dur;
	// pan: -1 left to 1 right, moving to panTo
	const envelope = ({ at, dur, vol, attack, pan = 0, panTo = pan }) => {
		const t = ctx.currentTime + at;
		const g = ctx.createGain();

		g.gain.setValueAtTime(0, t);
		g.gain.linearRampToValueAtTime(vol, t + attack);
		g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.01));

		const p = ctx.createStereoPanner();
		p.pan.setValueAtTime(pan, t);
		p.pan.linearRampToValueAtTime(panTo, t + dur);
		g.connect(p).connect(out);

		return { g, t, end: t + dur + 0.05 };
	};

	// a note: f, gliding to f × slide over its length
	const tone = ({ f, slide = 1, type = 'sine', dur, vol = 0.05, at = 0, attack = 0.004, pan, panTo }) => {
		const { g, t, end } = envelope({ at, dur, vol, attack, pan, panTo });
		const o = ctx.createOscillator();

		o.type = type;
		o.frequency.setValueAtTime(f, t);

		if (slide !== 1) {
			o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
		}

		o.connect(g);
		o.start(t);
		o.stop(end);
	};

	// a rush of noise through a band-pass filter, its center gliding from f to `to`
	const noise = ({ f, to = f, q = 1.2, dur, vol = 0.05, at = 0, attack = dur / 2, pan, panTo }) => {
		const { g, t, end } = envelope({ at, dur, vol, attack, pan, panTo });
		const src = ctx.createBufferSource();
		const bp = ctx.createBiquadFilter();

		src.buffer = noiseBuffer;
		src.loop = true;
		bp.type = 'bandpass';
		bp.Q.value = q;
		bp.frequency.setValueAtTime(f, t);
		bp.frequency.exponentialRampToValueAtTime(to, t + dur);
		src.connect(bp).connect(g);
		src.start(t, Math.random() * 0.5);
		src.stop(end);
	};

	return { tone, noise };
};

// C major pentatonic and its neighbors, bright and consonant together: each color has its own note, rising round the
// wheel, so the center's turns are a tune (neighbors on the wheel, neighbors in pitch), and a round's parts a chord.
const G3 = 196;
const C4 = 262;
const E4 = 330;
const G4 = 392;
const A4 = 440;
const C5 = 523;
const D5 = 587;
const E5 = 659;
const G5 = 784;
const A5 = 880;
const C6 = 1047;
const E6 = 1319;
const D6 = 1175;
const G6 = 1568;
const C7 = 2093;

// red E, round the wheel to red-purple G''
export const NOTE = { 1: E4, 2: G4, 3: A4, 4: C5, 5: D5, 6: E5, 7: G5, 8: A5, 9: C6, 10: D6, 11: E6, 12: G6 };
// a part's note: its pigment's (clear has none)
const PART_NOTE = { r: NOTE[1], y: NOTE[5], b: NOTE[9] };

const bell = (tone, f, { vol = 0.05, dur = 0.6, at = 0, pan } = {}) => {
	tone({ f, type: 'sine', dur, vol, at, attack: 0.004, pan });
	tone({ f: f * 2, type: 'sine', dur: dur * 0.45, vol: vol * 0.3, at, attack: 0.002, pan });
	tone({ f: f * 3.01, type: 'sine', dur: dur * 0.2, vol: vol * 0.12, at, attack: 0.002, pan });
};

export const voices = {
	// ---------- the page ----------
	// the button pressed: a soft, low thock
	tap: ({ tone, noise }) => {
		tone({ f: 180, slide: 0.6, type: 'sine', dur: 0.09, vol: 0.12 });
		noise({ f: 1800, q: 0.8, dur: 0.03, vol: 0.03, attack: 0.002 });
	},
	// a switch: up a fifth for on, down for off
	toggle: ({ tone }, on) => {
		tone({ f: on ? C5 : G5, type: 'triangle', dur: 0.08, vol: 0.04 });
		tone({ f: on ? G5 : C5, type: 'triangle', dur: 0.1, vol: 0.04, at: 0.07 });
	},
	// the button changing its words
	flip: ({ tone }) => tone({ f: G6, type: 'triangle', dur: 0.05, vol: 0.012 }),
	// a question asked (Sure?), and the stats wiped
	question: ({ tone }) => tone({ f: G5, slide: A5 / G5, type: 'sine', dur: 0.16, vol: 0.04 }),
	reset: ({ noise, tone }) => {
		noise({ f: 2000, to: 300, dur: 0.35, vol: 0.05 });
		tone({ f: G4, slide: 0.5, type: 'triangle', dur: 0.3, vol: 0.04, at: 0.05 });
	},
	// a page pushed in: dir 1 on, -1 back
	slide: ({ noise }, ms = 500, dir = 1) =>
		noise({ f: dir > 0 ? 500 : 900, to: dir > 0 ? 1600 : 400, dur: ms / 1000, vol: 0.045, pan: dir * 0.6, panTo: -dir * 0.6 }),

	// ---------- the game ----------
	// a round: the parts spin in, their chord (a clear, a breath)
	round: ({ tone, noise }, parts) => {
		noise({ f: 300, to: 2400, q: 1.5, dur: 0.45, vol: 0.03 });
		parts.forEach((p, i) => {
			const at = 0.25 + i * 0.06;
			const pan = [0, 0.4, -0.4][i];

			if (PART_NOTE[p]) {
				bell(tone, PART_NOTE[p], { vol: 0.035, dur: 1.1, at, pan });
			} else {
				noise({ f: 4000, to: 6000, q: 2, dur: 0.5, vol: 0.015, at, pan });
			}
		});
	},
	// the center's next color, its note
	show: ({ tone }, color) => bell(tone, NOTE[color], { vol: 0.035, dur: 0.5 }),
	// a win: a run up, a note for each star, then a sparkle
	// (a streak's bonus: a high C on top)
	hit: ({ tone, noise }, stars, bonus = 0) => {
		const run = [C5, E5, G5, C6].slice(0, stars + 1);
		run.forEach((f, i) => bell(tone, f, { vol: 0.06, dur: 0.5, at: i * 0.08 }));
		if (bonus) {
			bell(tone, C7 / 2, { vol: 0.05, dur: 0.8, at: 0.36 });
		}
		if (stars === 3) {
			[E6, G6, C7].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.25, vol: 0.015, at: 0.3 + i * 0.05 }));
			noise({ f: 6000, to: 9000, q: 3, dur: 0.5, vol: 0.02, at: 0.3 });
		}
	},
	// a wrong press: a dull double buzz
	wrong: ({ tone }) => {
		tone({ f: 110, type: 'square', dur: 0.09, vol: 0.03 });
		tone({ f: 104, type: 'square', dur: 0.12, vol: 0.03, at: 0.11 });
	},
	// a pass over, a star gone
	lost: ({ tone }) => tone({ f: E5, slide: C5 / E5, type: 'triangle', dur: 0.25, vol: 0.035 }),
	// the game lost: down the scale, slowly
	lose: ({ tone }) => [G4, E4, C4, G3].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.45, vol: 0.05, at: i * 0.16 })),
	// a best score: up two octaves
	record: ({ tone }) => [C5, E5, G5, C6, E6, G6].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.2, vol: 0.035, at: i * 0.06 })),
	start: ({ tone }) => [C5, G5, C6].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.14, vol: 0.04, at: i * 0.06 })),
	pause: ({ tone }) => tone({ f: C5, slide: G4 / C5, type: 'triangle', dur: 0.18, vol: 0.04 }),
	resume: ({ tone }) => tone({ f: G4, slide: C5 / G4, type: 'triangle', dur: 0.18, vol: 0.04 })
};

// ---------- playing them ----------

let ac = null;
let kit = null;

// The context starts on a tap or a key, as browsers require; till then, and while it's suspended, nothing plays.
export function wakeAudio() {
	if (!ac) {
		try {
			ac = new (window.AudioContext || window.webkitAudioContext)();
			kit = kitFor(ac);
		} catch {
			ac = null;
		}
	}

	if (ac && ac.state !== 'running') {
		ac.resume().catch(() => {});
	}
}

// the sounds' switch (sound.svelte.js keeps it, and saves it)
let on = true;
export const setSfx = (value) => (on = value);

export function play(name, ...args) {
	if (!on || !kit || ac.state !== 'running') {
		return;
	}

	voices[name](kit, ...args);
}

// the effects by name, played only with the sounds on: sfx.tap(), sfx.show(color), ...
export const sfx = Object.fromEntries(Object.keys(voices).map((name) => [name, (...args) => play(name, ...args)]));
