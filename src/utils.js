import { cubicInOut } from 'svelte/easing';
import { DX } from './const';

export const post = (fn, ms) => setTimeout(fn, ms);

// A Svelte transition that slides an element sideways: in from `from` (in `unit`s) off to one side, or out to it. Two
// at once, one out and one in, make a push.
export const slideX = (node, { from, unit = 'vw', duration, delay = 0 }) => ({
	delay,
	duration,
	easing: cubicInOut,
	css: (t) => `translate: ${(1 - t) * from}${unit} 0;`
});

// a push within the page, by its width: `way` 1 on (the new page in from the right), -1 back
export const pushIn = (way, duration) => ({ from: way * DX, unit: 'px', duration });
export const pushOut = (way, duration) => ({ from: -way * DX, unit: 'px', duration });

// a word or a label rising into place, or out of it
export const rise = (node, { dy = 14, duration = 260, delay = 0 } = {}) => ({
	delay,
	duration,
	easing: cubicInOut,
	css: (t) => `opacity: ${t}; translate: 0 ${(1 - t) * dy}px;`
});
