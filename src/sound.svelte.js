// The music and the two switches, Home's button's Mute / Unmute sounds and music, saved. The music is one looped track
// in a plain <audio> element ("Evening Dogs" by SuloSounds, CC0), after The Floor Is Rainbow's player: it streams, it first starts with the first game (a press, as
// browsers require), it really pauses while off or out of view, and fades in from silence each time it starts.
import track from '$lib/sounds/music.mp3';
import { APP_STATE } from './const';
import { setSfx, sfx } from './sfx';

const KEY = `${APP_STATE} • sound`;
const VOLUME = 0.2;
const FADE_MS = 5000;

const saved = (() => {
	try {
		return JSON.parse(localStorage.getItem(KEY)) ?? {};
	} catch {
		return {};
	}
})();

export const sound = $state({ sfx: saved.sfx ?? true, music: saved.music ?? true });
setSfx(sound.sfx);

const save = () => {
	try {
		localStorage.setItem(KEY, JSON.stringify(sound));
	} catch {
		// not saved
	}
};

let audio = null;
let started = false;
let away = false;
let fade = 0;

const element = () => {
	if (!audio && typeof Audio !== 'undefined') {
		audio = new Audio(track);
		audio.loop = true;
		audio.volume = 0;

		document.addEventListener('visibilitychange', updateMusic);
		window.addEventListener('blur', () => {
			away = true;
			updateMusic();
		});
		window.addEventListener('focus', () => {
			away = false;
			updateMusic();
		});
	}

	return audio;
};

// from silence to VOLUME, squared so the rise sounds even to the ear
const fadeIn = () => {
	cancelAnimationFrame(fade);
	audio.volume = 0;
	const t0 = performance.now();

	const step = (now) => {
		const t = Math.min((now - t0) / FADE_MS, 1);
		audio.volume = VOLUME * t * t;

		if (t < 1) {
			fade = requestAnimationFrame(step);
		}
	};

	fade = requestAnimationFrame(step);
};

export const updateMusic = () => {
	const a = element();

	if (!a) {
		return;
	}

	if (sound.music && started && !away && !document.hidden) {
		if (a.paused) {
			a.play().then(fadeIn, () => {});
		}
	} else {
		cancelAnimationFrame(fade);
		a.pause();
		a.volume = 0;
	}
};

// from a press, as a game starts or resumes: from here on the music may play
export const startMusic = () => {
	started = true;
	away = false;
	updateMusic();
};

export const toggleSfx = () => {
	if (sound.sfx) {
		sfx.toggle(false);
	}

	sound.sfx = !sound.sfx;
	setSfx(sound.sfx);

	if (sound.sfx) {
		sfx.toggle(true);
	}

	save();
};

export const toggleMusic = () => {
	sound.music = !sound.music;
	sfx.toggle(sound.music);
	// unmuting on Home starts it there and then: the press is the gesture browsers want
	if (sound.music) {
		started = true;
	}
	updateMusic();
	save();
};
