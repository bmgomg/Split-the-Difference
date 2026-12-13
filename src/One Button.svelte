<script>
	import { untrack } from 'svelte';
	import { BUTTON, BUTTON_TOP, CLEAR_LOOK, DX, HOLD_MS, HOLD_SHOW_MS, PAGE_SLIDE_MS, ROTATE_GRACE_MS, ROTATE_MS } from './const';
	import { COLOR, HUE } from './game';
	import { act, labels, pause, ss } from './shared.svelte';
	import { sfx, wakeAudio } from './sfx';
	import { rise } from './utils';

	// The one button, the game's only input, always here in the middle of the page. It's the game itself while a round
	// is on (three parts split it, the hues nearest their mix taking turns in its center); otherwise it says what a press will do, and
	// when there's more than one thing it could do, it says each in turn, a ring round its rim running out meanwhile:
	// press while it says what you want.

	const R_FACE = 86;
	const R_WELL = 45;
	const R_INNER = 36;
	const R_RING = 41;
	const R_RIM = 93;
	const CIRC_RING = 2 * Math.PI * R_RING;
	const CIRC_RIM = 2 * Math.PI * R_RIM;

	const list = $derived(labels());
	// a switch's words changing (Mute, Unmute) keeps the turn where it is
	const listKey = $derived(list ? list.map((l) => l.act).join('|') : '');
	const game = $derived(!list);
	const g = $derived(ss.g);

	// ---------- the labels, in turn ----------

	let idx = $state(0);
	let since = $state(0);
	// how long the words now shown stay: theirs (ms), or ROTATE_MS
	let dwell = $state(ROTATE_MS);
	const dwellOf = (l) => l?.ms ?? ROTATE_MS;
	let changedAt = 0;
	let now = $state(0);

	$effect(() => {
		void listKey;
		idx = 0;
		ss.confirmReset = false;
		dwell = dwellOf(untrack(() => list)?.[0]);
		since = performance.now();
		changedAt = 0;
	});

	$effect(() => {
		let raf;
		const step = (t) => {
			now = t;

			if (list && list.length > 1 && t - since >= dwell) {
				since = t - Math.min(t - since - dwell, 100);
				idx = (idx + 1) % list.length;
				dwell = dwellOf(list[idx]);
				// Sure? unanswered: the question is let go
				ss.confirmReset = false;
				changedAt = t;
				sfx.flip();
			}

			// held long enough between rounds: paused
			if (holdAt && t - holdAt >= HOLD_MS) {
				holdAt = 0;
				pause();
			}

			raf = requestAnimationFrame(step);
		};

		raf = requestAnimationFrame(step);
		return () => cancelAnimationFrame(raf);
	});

	const label = $derived(list ? list[Math.min(idx, list.length - 1)] : null);
	const rotating = $derived(list && list.length > 1);
	const rimLeft = $derived(rotating ? Math.max(0, 1 - (now - since) / dwell) : 0);

	// ---------- pressing ----------

	let face = $state();
	let spinner = $state();
	let pressed = $state(false);

	// in a round, the button answers only while the colors take turns: not in the opening look (the center dark), nor
	// after a press (the win, the reveal), when a press couldn't count
	const inert = $derived(game && g.phase !== 'cycle');

	// In a round, a hold pauses. The press that starts it counts as it lands, as any press does (a win, or a wrong
	// press and its star), so a hold can't dodge a wrong press: between rounds (the win's moment, the next round's
	// opening look) it costs nothing, while the colors take turns, what that press does. It carries on through a win or
	// a new pass (the pass picks up from the color then showing), and is let go if the game ends.
	const holdable = $derived(game && ['intro', 'hit', 'cycle'].includes(g.phase));
	let holdAt = $state(0);
	const holdFill = $derived(holdAt && now - holdAt >= HOLD_SHOW_MS ? Math.min(1, (now - holdAt) / HOLD_MS) : 0);
	const release = () => (holdAt = 0);

	// the hold let go if the game moves on from a round (paused, over, or the page left)
	$effect(() => {
		if (!game || !['intro', 'hit', 'cycle'].includes(g.phase)) {
			holdAt = 0;
		}
	});

	const press = () => {
		if (holdable) {
			holdAt = performance.now();
		}

		if (inert) {
			return;
		}

		wakeAudio();
		sfx.tap();
		pressed = true;
		setTimeout(() => (pressed = false), 110);

		if (game) {
			act('press');
		} else if (label) {
			// a press just after the words changed still means the words before
			const late = rotating && performance.now() - changedAt < ROTATE_GRACE_MS;
			const meantIdx = late ? (idx + list.length - 1) % list.length : idx;
			const meant = list[meantIdx];

			// a switch flipped stays up, its new words for a whole turn, to be flipped back
			if (meant.act === 'sfx' || meant.act === 'music' || meant.act === 'reset') {
				idx = meantIdx;
				since = performance.now();
				dwell = ROTATE_MS;
			}

			act(meant.act);
		}
	};

	const onPointerDown = (e) => {
		if (e.button > 0) {
			return;
		}

		e.preventDefault();
		press();
	};

	$effect(() => {
		window.addEventListener('pointerup', release);
		window.addEventListener('pointercancel', release);
		return () => {
			window.removeEventListener('pointerup', release);
			window.removeEventListener('pointercancel', release);
		};
	});

	// Space and Enter press it too (the same one input), from anywhere on the page
	$effect(() => {
		const onKey = (e) => {
			if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
				e.preventDefault();
				press();
			}
		};

		const onKeyUp = (e) => {
			if (e.key === ' ' || e.key === 'Enter') {
				release();
			}
		};

		window.addEventListener('keydown', onKey);
		window.addEventListener('keyup', onKeyUp);
		return () => {
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('keyup', onKeyUp);
		};
	});

	// ---------- motion ----------

	const spin = (turn, duration) =>
		spinner?.animate([{ rotate: '0deg' }, { rotate: `${turn}deg` }], { duration, easing: 'cubic-bezier(.6,0,.3,1)' });

	// a page pushed along rolls the button's face round once, the way the page goes
	let lastPage = ss.page;
	$effect(() => {
		const page = ss.page;

		if (page !== lastPage) {
			const order = ['home', 'launcher', 'game'];
			const way = order.indexOf(page) > order.indexOf(lastPage) ? -1 : 1;
			lastPage = page;
			spin(way * 360, PAGE_SLIDE_MS + 100);
		}
	});

	// a round spins its parts in
	let lastRound = ss.roundId;
	$effect(() => {
		if (ss.roundId !== lastRound) {
			lastRound = ss.roundId;
			spin(360, 650);
		}
	});

	// a wrong press shakes the button
	let lastWrong = ss.wrongId;
	$effect(() => {
		if (ss.wrongId !== lastWrong) {
			lastWrong = ss.wrongId;
			face?.animate(
				[
					{ translate: '0 0' },
					{ translate: '-9px 0' },
					{ translate: '8px 0' },
					{ translate: '-5px 0' },
					{ translate: '3px 0' },
					{ translate: '0 0' }
				],
				{ duration: 380, easing: 'ease-out' }
			);
		}
	});

	// a win swells it
	let lastHit = ss.hitId;
	$effect(() => {
		if (ss.hitId !== lastHit) {
			lastHit = ss.hitId;
			face?.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' });
		}
	});

	// ---------- what the center shows ----------

	const center = $derived.by(() => {
		if (!game) {
			return 0;
		}

		if (g.phase === 'cycle') {
			return g.current;
		}

		if (g.phase === 'hit' || g.phase === 'reveal') {
			return g.answer;
		}

		return 0;
	});

	// The parts: three wedges, the first at the top, the others round the button; each a pigment's color, or clear.
	// Hidden, each a gray of its own.
	const R_WEDGE = R_FACE + 2;
	const at = (deg, r = R_WEDGE) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
	const wedge = (i) => {
		const [x1, y1] = at(-150 + i * 120);
		const [x2, y2] = at(-30 + i * 120);
		return `M0 0L${x1} ${y1}A${R_WEDGE} ${R_WEDGE} 0 0 1 ${x2} ${y2}Z`;
	};
	const WEDGES = [0, 1, 2].map(wedge);
	const SEAMS = [0, 1, 2].map((i) => at(-30 + i * 120));
	const GRAYS = ['#35333d', '#2d2b34', '#312f39'];
	const partFill = (p) => (HUE[p] ? COLOR[HUE[p]] : CLEAR_LOOK === 'checker' ? '#d4d2da' : 'transparent');

	// the light the button gives the page round it: the center's color while playing, a slow rainbow otherwise
	const glow = $derived(game ? (center ? COLOR[center] : '#ffffff') : '#ffffff');
	const glowOpacity = $derived(game ? (center ? 0.5 : 0.08) : 0);

	const lines = (text) => text.split(' ');

	// a line of words too wide for the face (Challenge) shrinks to fit it; measured again once the fonts are in
	const FIT_W = 150;

	function fit(node) {
		const run = () => {
			node.style.fontSize = '';
			const w = node.getBBox().width;

			if (w > FIT_W) {
				node.style.fontSize = `${(parseFloat(getComputedStyle(node).fontSize) * FIT_W) / w}px`;
			}
		};

		run();
		document.fonts?.ready.then(run);
	}
</script>

<div class="spot" style="left: {DX / 2 - BUTTON / 2}px; top: {BUTTON_TOP}px; width: {BUTTON}px; height: {BUTTON}px;">
	<!-- the light round it -->
	<div class="halo" class:dim={game}></div>
	<div class="glow" style="background-color: {glow}; opacity: {glowOpacity};"></div>

	<div
		bind:this={face}
		class="button nohi"
		class:pressed
		class:inert
		role="button"
		aria-disabled={inert}
		tabindex="-1"
		aria-label={game ? 'Press when the center is the mix of the parts' : label?.text}
		data-label={label?.text ?? ''}
		onpointerdown={onPointerDown}
	>
		<svg viewBox="-100 -100 200 200">
			<defs>
				<radialGradient id="bezel" cx="0.5" cy="0.3" r="0.75">
					<stop offset="0" stop-color="#3a3846" />
					<stop offset="0.7" stop-color="#1c1b22" />
					<stop offset="1" stop-color="#0c0b0f" />
				</radialGradient>
				<linearGradient id="bezel-edge" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stop-color="#ffffff50" />
					<stop offset="0.5" stop-color="#ffffff08" />
					<stop offset="1" stop-color="#00000080" />
				</linearGradient>
				<radialGradient id="gloss" cx="0.36" cy="0.18" r="0.62">
					<stop offset="0" stop-color="#ffffff" stop-opacity="0.42" />
					<stop offset="0.55" stop-color="#ffffff" stop-opacity="0.06" />
					<stop offset="1" stop-color="#ffffff" stop-opacity="0" />
				</radialGradient>
				<radialGradient id="vignette" cx="0.5" cy="0.5" r="0.5">
					<stop offset="0.7" stop-color="#000" stop-opacity="0" />
					<stop offset="1" stop-color="#000" stop-opacity="0.38" />
				</radialGradient>
				<radialGradient id="inner-gloss" cx="0.38" cy="0.25" r="0.7">
					<stop offset="0" stop-color="#ffffff" stop-opacity="0.5" />
					<stop offset="0.5" stop-color="#ffffff" stop-opacity="0.05" />
					<stop offset="1" stop-color="#000" stop-opacity="0.18" />
				</radialGradient>
				<radialGradient id="text-face" cx="0.5" cy="0.35" r="0.7">
					<stop offset="0" stop-color="#2c2a36" />
					<stop offset="1" stop-color="#16151b" />
				</radialGradient>
				<linearGradient id="rainbow" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stop-color={COLOR[1]} />
					<stop offset="0.2" stop-color={COLOR[3]} />
					<stop offset="0.4" stop-color={COLOR[5]} />
					<stop offset="0.6" stop-color={COLOR[7]} />
					<stop offset="0.8" stop-color={COLOR[9]} />
					<stop offset="1" stop-color={COLOR[11]} />
				</linearGradient>
				<!-- clear: transparency's checkerboard -->
				<pattern id="checker" width="20" height="20" patternUnits="userSpaceOnUse">
					<rect width="20" height="20" fill="#d4d2da" />
					<rect width="10" height="10" fill="#a6a4ae" />
					<rect x="10" y="10" width="10" height="10" fill="#a6a4ae" />
				</pattern>
				<clipPath id="face-clip"><circle r={R_FACE} /></clipPath>
			</defs>

			<!-- the bezel -->
			<circle r="99" fill="url(#bezel)" />
			<circle r="98.5" fill="none" stroke="url(#bezel-edge)" stroke-width="1" />
			<!-- the rim's ring, running out while the words wait to change -->
			<circle r={R_RIM} fill="none" stroke="#ffffff10" stroke-width="3" />
			<circle
				class="rim"
				r={R_RIM}
				fill="none"
				stroke="url(#rainbow)"
				stroke-width="3"
				stroke-linecap="round"
				stroke-dasharray="{CIRC_RIM * rimLeft} {CIRC_RIM}"
				transform="rotate(-90)"
				opacity={rotating ? 0.9 : 0}
			/>
			<!-- a hold in a round, filling it on the way to a pause -->
			<circle
				class="hold"
				r={R_RIM}
				fill="none"
				stroke="url(#rainbow)"
				stroke-width="3"
				stroke-linecap="round"
				stroke-dasharray="{CIRC_RIM * holdFill} {CIRC_RIM}"
				transform="rotate(-90)"
				opacity={holdFill ? 0.9 : 0}
			/>

			<g clip-path="url(#face-clip)">
				<circle r={R_FACE} fill="url(#text-face)" />

				<g bind:this={spinner} class="spinner">
					<!-- the game: the three parts -->
					<g class="layer" style="opacity: {game ? 1 : 0}">
						{#each WEDGES as d, i (i)}
							{@const p = g.parts?.[i]}
							<path class="part" {d} style="fill: {g.hidden ? GRAYS[i] : p ? partFill(p) : '#222'}" />
							{#if p && !HUE[p] && CLEAR_LOOK === 'checker'}
								<path class="layer" {d} fill="url(#checker)" style="opacity: {g.hidden ? 0 : 1}" />
							{/if}
						{/each}
						{#each SEAMS as [x, y], i (i)}
							<line x1="0" y1="0" x2={x} y2={y} stroke="#0000004d" stroke-width="1.5" />
						{/each}
					</g>

					<!-- the words -->
					<g class="layer" style="opacity: {game ? 0 : 1}">
						{#if label}
							{#key label.text}
								{@const ls = lines(label.text)}
								<g class="label" in:rise={{ dy: 22, duration: 300, delay: 120 }} out:rise={{ dy: -22, duration: 220 }}>
									{#each ls as line, i (i)}
										<text y={(i - (ls.length - 1) / 2) * 32 + (label.sub ? -6 : 4)} class="word" class:long={ls.length > 1} use:fit>
											{line}
										</text>
									{/each}
									{#if label.sub}
										<text y={(ls.length - 1) * 16 + 30} class="sub">{label.sub}</text>
									{/if}
								</g>
							{/key}
						{/if}

						<!-- which of the labels this is -->
						{#if rotating}
							{#each list as l, i (l.act)}
								<circle cx={(i - (list.length - 1) / 2) * 11} cy="62" r="2.6" fill={i === idx ? '#ece9e3' : '#ece9e340'} />
							{/each}
						{/if}
					</g>
				</g>

				<!-- the center: a well, a ring for the time left, and the color showing -->
				<g class="layer" style="opacity: {game ? 1 : 0}">
					<circle r={R_WELL} fill="#121116" />
					<circle r={R_WELL} fill="none" stroke="#ffffff22" stroke-width="1" />
					<circle r={R_RING} fill="none" stroke="#ffffff12" stroke-width="2.4" />
					<circle
						r={R_RING}
						fill="none"
						stroke="#ece9e3"
						stroke-opacity={g.phase === 'cycle' ? 0.75 : 0.35}
						stroke-width="2.4"
						stroke-linecap="round"
						stroke-dasharray="{CIRC_RING * (g.phase === 'cycle' || g.phase === 'intro' ? 1 - g.progress : 0)} {CIRC_RING}"
						transform="rotate(-90)"
					/>
					{#key g.shown + '' + center}
						<g class="pop" class:still={!center}>
							<circle r={R_INNER} fill={center ? COLOR[center] : '#1d1c23'} />
							<circle r={R_INNER} fill="url(#inner-gloss)" />
						</g>
					{/key}
					{#if !center && (g.phase === 'intro' || g.phase === 'paused')}
						<text class="ask" y="1">?</text>
					{/if}

					<!-- a win: a ring swelling off the center -->
					{#key ss.hitId}
						{#if ss.hitId}
							<circle class="burst" r={R_INNER} fill="none" stroke="#ffffff" stroke-width="5" />
							<circle class="burst late" r={R_INNER} fill="none" stroke={COLOR[g.answer]} stroke-width="8" />
						{/if}
					{/key}

					<!-- a wrong press: a cross, fading -->
					{#key ss.wrongId}
						{#if ss.wrongId}
							<g class="cross" stroke="#ffffff" stroke-width="7" stroke-linecap="round">
								<path d="M-14 -14 14 14M14 -14-14 14" />
							</g>
						{/if}
					{/key}

					<!-- the game lost: the answer, pulsing -->
					{#if g.phase === 'reveal'}
						<circle class="reveal" r={R_INNER + 3} fill="none" stroke="#ffffff" stroke-width="3" />
					{/if}
				</g>

				<!-- the light on it -->
				<circle r={R_FACE} fill="url(#vignette)" pointer-events="none" />
				<ellipse cx="-14" cy="-44" rx="64" ry="38" fill="url(#gloss)" pointer-events="none" />
			</g>
			<circle r={R_FACE} fill="none" stroke="#00000090" stroke-width="2" />
			<circle r={R_FACE + 1.5} fill="none" stroke="#ffffff14" stroke-width="1" />
		</svg>
	</div>
</div>

<style>
	.spot {
		position: absolute;
		z-index: 5;
		display: grid;
	}

	.halo,
	.glow,
	.button {
		grid-area: 1/1;
	}

	/* a slow rainbow behind the button, blurred, while it's words */
	.halo {
		margin: -34px;
		border-radius: 50%;
		background: conic-gradient(#ff2a1a, #ff8f1a, #ffe600, #6fc24a, #21ad9c, #4d8ef0, #b54fd0, #e83a8e, #ff2a1a);
		filter: blur(34px);
		opacity: 0.3;
		animation: turn 24s linear infinite;
		transition: opacity 0.8s;
		pointer-events: none;
	}

	.halo.dim {
		opacity: 0.07;
	}

	@keyframes turn {
		to {
			rotate: 360deg;
		}
	}

	/* the center's color lighting the page round it */
	.glow {
		margin: -90px;
		border-radius: 50%;
		mask-image: radial-gradient(closest-side, #000 30%, #0006 60%, transparent);
		filter: blur(10px);
		transition:
			background-color 0.25s,
			opacity 0.5s;
		pointer-events: none;
	}

	.button {
		position: relative;
		border-radius: 50%;
		cursor: pointer;
		outline: none;
		filter: drop-shadow(0 18px 26px #000000b0) drop-shadow(0 4px 6px #00000080);
		transition:
			scale 0.11s ease-out,
			filter 0.11s;
		touch-action: manipulation;
	}

	.button.inert {
		cursor: default;
	}

	.button.pressed {
		scale: 0.955;
		filter: drop-shadow(0 8px 12px #000000b0) drop-shadow(0 2px 3px #00000080) brightness(0.92);
	}

	svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	.spinner {
		transform-origin: 0 0;
	}

	.layer {
		transition: opacity 0.45s;
	}

	.part {
		transition: fill 0.5s;
	}

	.rim {
		transition: opacity 0.3s;
	}

	.hold {
		transition: opacity 0.15s;
	}

	.word {
		font-family: UB;
		font-size: 30px;
		font-weight: 500;
		fill: #ece9e3;
		text-anchor: middle;
		dominant-baseline: middle;
		letter-spacing: 0.02em;
	}

	.word.long {
		font-size: 27px;
	}

	.sub {
		font-family: RC;
		font-size: 13px;
		fill: #ece9e399;
		text-anchor: middle;
		dominant-baseline: middle;
		letter-spacing: 0.08em;
	}

	.ask {
		font-family: UB;
		font-size: 30px;
		fill: #ece9e330;
		text-anchor: middle;
		dominant-baseline: middle;
		pointer-events: none;
	}

	.pop {
		transform-origin: 0 0;
		animation: pop 0.32s cubic-bezier(0.3, 1.7, 0.5, 1);
	}

	.pop.still {
		animation: none;
	}

	@keyframes pop {
		from {
			scale: 0.6;
		}
	}

	.burst {
		transform-origin: 0 0;
		animation: burst 0.7s ease-out forwards;
		pointer-events: none;
	}

	.burst.late {
		animation-delay: 0.08s;
		opacity: 0;
	}

	@keyframes burst {
		from {
			scale: 1;
			opacity: 1;
		}
		to {
			scale: 2.7;
			opacity: 0;
		}
	}

	.cross {
		animation: cross 0.6s ease-out forwards;
		transform-origin: 0 0;
	}

	@keyframes cross {
		from {
			opacity: 1;
			scale: 1.3;
		}
		to {
			opacity: 0;
			scale: 1;
		}
	}

	.reveal {
		transform-origin: 0 0;
		animation: reveal 0.9s ease-in-out infinite alternate;
	}

	@keyframes reveal {
		from {
			opacity: 0.9;
			scale: 1;
		}
		to {
			opacity: 0.2;
			scale: 1.12;
		}
	}
</style>
