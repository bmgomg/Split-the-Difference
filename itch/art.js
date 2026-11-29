// Shared by the itch.io art pages: the game's button drawn as an SVG string (after src/One Button.svelte, without
// Svelte), and the loop the animated images play, two rounds won perfectly.
import { COLOR, PIGMENTS } from '../src/game.js';

export { COLOR };

const R_FACE = 86;
const R_WELL = 45;
const R_INNER = 36;
const R_RING = 41;
const R_RIM = 93;
const CIRC_RING = 2 * Math.PI * R_RING;
const CIRC_RIM = 2 * Math.PI * R_RIM;
const GRAY_A = '#35333d';
const GRAY_B = '#2d2b34';

let ids = 0;

// The button, `size` px wide. a, b: the halves (0 for words); center: the color showing (0 for none); ring: the time
// left on it, 1 to 0; spin: the halves' turn, in degrees; pop: the center's swell, 0 to 1; burst: a win's ring, 0 to 1
// (null for none); dots: the pigments on the halves; hidden: the halves gray; label, sub: words instead of the halves;
// rim: the words' ring, 1 to 0; press: the button pressed, 0 to 1.
export function button({
	size,
	a = 0,
	b = 0,
	center = 0,
	ring = 0,
	spin = 0,
	pop = 1,
	burst = null,
	dots = false,
	hidden = false,
	label,
	sub,
	rim = 0,
	press = 0
}) {
	const id = `b${ids++}`;
	const game = !label;
	// on a panel bent round the center, halfway between the well and the rim; side: -1 left, 1 right
	const dotsFor = (color, side) => {
		const r = 66;
		const step = 16 / r;
		const end = 18 / r;
		const x = side * r * Math.cos(end);
		const y = r * Math.sin(end);
		return (
			`<path d="M ${x} ${-y} A ${r} ${r} 0 0 ${side > 0 ? 1 : 0} ${x} ${y}" fill="none" stroke="#0d0c10b8" stroke-width="18" stroke-linecap="round"/>` +
			PIGMENTS.map(
				(p, i) =>
					`<circle cx="${side * r * Math.cos((i - 1) * step)}" cy="${r * Math.sin((i - 1) * step)}" r="5" fill="${color & p ? COLOR[p] : 'none'}" stroke="${color & p ? '#0006' : '#ffffff40'}" stroke-width="${color & p ? 1 : 1.2}"/>`
			).join('')
		);
	};

	const halves = game
		? `<g transform="rotate(${spin})">` +
			`<rect x="${-R_FACE}" y="${-R_FACE}" width="${R_FACE}" height="${R_FACE * 2}" fill="${hidden ? GRAY_A : COLOR[a]}"/>` +
			`<rect x="0" y="${-R_FACE}" width="${R_FACE}" height="${R_FACE * 2}" fill="${hidden ? GRAY_B : COLOR[b]}"/>` +
			`<line x1="0" y1="${-R_FACE}" x2="0" y2="${R_FACE}" stroke="#0000004d" stroke-width="1.5"/>` +
			(dots && !hidden ? dotsFor(a, -1) + dotsFor(b, 1) : '') +
			'</g>'
		: '';

	const well = game
		? `<circle r="${R_WELL}" fill="#121116"/><circle r="${R_WELL}" fill="none" stroke="#ffffff22" stroke-width="1"/>` +
			`<circle r="${R_RING}" fill="none" stroke="#ffffff12" stroke-width="2.4"/>` +
			`<circle r="${R_RING}" fill="none" stroke="#ece9e3" stroke-opacity="0.75" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="${CIRC_RING * ring} ${CIRC_RING}" transform="rotate(-90)"/>` +
			`<g transform="scale(${0.6 + 0.4 * pop})"><circle r="${R_INNER}" fill="${center ? COLOR[center] : '#1d1c23'}"/><circle r="${R_INNER}" fill="url(#${id}-inner)"/></g>` +
			(center ? '' : `<text y="2" class="ask">?</text>`) +
			(burst === null
				? ''
				: `<circle r="${R_INNER}" fill="none" stroke="#fff" stroke-width="5" opacity="${1 - burst}" transform="scale(${1 + 1.7 * burst})"/>` +
					`<circle r="${R_INNER}" fill="none" stroke="${COLOR[center] ?? '#fff'}" stroke-width="8" opacity="${Math.max(0, 1 - burst * 1.15)}" transform="scale(${1 + 1.5 * burst})"/>`)
		: '';

	const lines = game ? [] : label.split(' ');
	const words = game
		? ''
		: lines.map((line, i) => `<text class="word" y="${(i - (lines.length - 1) / 2) * 32 + (sub ? -6 : 4)}">${line}</text>`).join('') +
			(sub ? `<text class="sub" y="${(lines.length - 1) * 16 + 30}">${sub}</text>` : '');

	return (
		`<svg viewBox="-100 -100 200 200" width="${size}" height="${size}" style="overflow: visible">` +
		'<defs>' +
		`<radialGradient id="${id}-bezel" cx="0.5" cy="0.3" r="0.75"><stop offset="0" stop-color="#3a3846"/><stop offset="0.7" stop-color="#1c1b22"/><stop offset="1" stop-color="#0c0b0f"/></radialGradient>` +
		`<linearGradient id="${id}-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff50"/><stop offset="0.5" stop-color="#ffffff08"/><stop offset="1" stop-color="#00000080"/></linearGradient>` +
		`<radialGradient id="${id}-gloss" cx="0.36" cy="0.18" r="0.62"><stop offset="0" stop-color="#fff" stop-opacity="0.42"/><stop offset="0.55" stop-color="#fff" stop-opacity="0.06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
		`<radialGradient id="${id}-vignette" cx="0.5" cy="0.5" r="0.5"><stop offset="0.7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.38"/></radialGradient>` +
		`<radialGradient id="${id}-inner" cx="0.38" cy="0.25" r="0.7"><stop offset="0" stop-color="#fff" stop-opacity="0.5"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.05"/><stop offset="1" stop-color="#000" stop-opacity="0.18"/></radialGradient>` +
		`<radialGradient id="${id}-face" cx="0.5" cy="0.35" r="0.7"><stop offset="0" stop-color="#2c2a36"/><stop offset="1" stop-color="#16151b"/></radialGradient>` +
		`<linearGradient id="${id}-rainbow" x1="0" y1="0" x2="1" y2="1">` +
		[4, 6, 2, 3, 1, 5].map((c, i) => `<stop offset="${i / 5}" stop-color="${COLOR[c]}"/>`).join('') +
		'</linearGradient>' +
		`<clipPath id="${id}-clip"><circle r="${R_FACE}"/></clipPath>` +
		'</defs>' +
		`<g transform="scale(${1 - 0.045 * press})">` +
		`<circle r="99" fill="url(#${id}-bezel)"/><circle r="98.5" fill="none" stroke="url(#${id}-edge)" stroke-width="1"/>` +
		`<circle r="${R_RIM}" fill="none" stroke="#ffffff10" stroke-width="3"/>` +
		(rim > 0
			? `<circle r="${R_RIM}" fill="none" stroke="url(#${id}-rainbow)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${CIRC_RIM * rim} ${CIRC_RIM}" transform="rotate(-90)" opacity="0.9"/>`
			: '') +
		`<g clip-path="url(#${id}-clip)">` +
		`<circle r="${R_FACE}" fill="url(#${id}-face)"/>` +
		halves +
		words +
		well +
		`<circle r="${R_FACE}" fill="url(#${id}-vignette)"/>` +
		`<ellipse cx="-14" cy="-44" rx="64" ry="38" fill="url(#${id}-gloss)"/>` +
		'</g>' +
		`<circle r="${R_FACE}" fill="none" stroke="#00000090" stroke-width="2"/><circle r="${R_FACE + 1.5}" fill="none" stroke="#ffffff14" stroke-width="1"/>` +
		'</g></svg>'
	);
}

// a gold star, `size` px; fill: how much of it is gold, from the bottom
export function star(size, fill = 1, scale = 1) {
	const id = `s${ids++}`;
	const d = 'M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.7 5.6 21.2 7 14.1 1.7 9.1l7.2-.9z';
	return (
		`<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="overflow: visible; filter: drop-shadow(0 0 ${size / 6}px #ffcf3a${fill ? '88' : '00'})">` +
		`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2b0"/><stop offset="0.5" stop-color="#ffcf3a"/><stop offset="1" stop-color="#e09a12"/></linearGradient>` +
		`<clipPath id="${id}c"><rect x="0" y="${24 - 24 * fill}" width="24" height="${24 * fill}"/></clipPath></defs>` +
		`<g transform="translate(12 12) scale(${scale}) translate(-12 -12)">` +
		`<path d="${d}" fill="none" stroke="#ece9e333" stroke-width="1.2" stroke-linejoin="round"/>` +
		`<path d="${d}" fill="url(#${id})" clip-path="url(#${id}c)"/></g></svg>`
	);
}

// ---------- the loop ----------

// Two rounds, each won in its first pass: the halves spin in, a moment's look, the colors take turns, the press on the
// mix, the win. The second ends where the first begins, so the loop is seamless.
const ROUNDS = [
	{ a: 4, b: 1, order: [3, 6, 5] },
	{ a: 2, b: 1, order: [4, 7, 3] }
];
const SPIN = 0.6;
const LOOK = 0.6;
const SHOW = 0.8;
// the press, this far into the answer's turn
const PRESS_AT = 0.45;
const HIT = 1.15;
const ROUND = SPIN + LOOK + (ROUNDS[0].order.length - 1) * SHOW + PRESS_AT + HIT;
export const LOOP = ROUND * ROUNDS.length;

const clamp = (x) => Math.max(0, Math.min(1, x));
const inOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const outCubic = (k) => 1 - (1 - k) ** 3;
// overshoots a little and settles, as the center's pop does
const outBack = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

// The state at t seconds into the loop: the button's (for button()), and the stars won and the word below.
export function stateAt(t) {
	t = ((t % LOOP) + LOOP) % LOOP;
	const n = Math.floor(t / ROUND);
	const { a, b, order } = ROUNDS[n];
	let u = t - n * ROUND;
	const s = { a, b, center: 0, ring: 0, spin: 0, pop: 1, burst: null, press: 0, stars: 0, word: '' };

	if (u < SPIN) {
		s.spin = -360 * (1 - inOut(u / SPIN));
		return s;
	}

	u -= SPIN;

	if (u < LOOK) {
		s.ring = 1 - u / LOOK;
		return s;
	}

	u -= LOOK;
	const pressAt = (order.length - 1) * SHOW + PRESS_AT;

	if (u < pressAt) {
		const i = Math.floor(u / SHOW);
		const v = u - i * SHOW;
		s.center = order[i];
		s.ring = 1 - v / SHOW;
		s.pop = outBack(clamp(v / 0.25));
		return s;
	}

	// the win
	const w = u - pressAt;
	s.center = order[order.length - 1];
	s.ring = 1 - PRESS_AT / SHOW;
	s.press = w < 0.12 ? Math.sin((w / 0.12) * Math.PI) : 0;
	s.burst = w < 0.75 ? outCubic(w / 0.75) : null;
	s.stars = Math.min(3, Math.floor(w / 0.09) + 1);
	s.word = 'Perfect!';
	return s;
}

// The moment the GIFs start at, and the stills show: round one's mix in the center, a moment before the press (red |
// blue, purple between, as the icon). A GIF's first frame is what shows while it's still, so not the round's start, its
// center empty.
export const FIRST = SPIN + LOOK + (ROUNDS[0].order.length - 1) * SHOW + 0.3;

// the loop's frames, `step` seconds apart, from FIRST round to FIRST again, for cover-gif.mjs
export const frames = (step) => Array.from({ length: Math.round(LOOP / step) }, (_, i) => ({ t: FIRST + i * step, ms: step * 1000 }));
