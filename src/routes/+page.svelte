<script>
	import Home from '../Home.svelte';
	import Launcher from '../Launcher.svelte';
	import OneButton from '../One Button.svelte';
	import Play from '../Play.svelte';
	import Splash from '../Splash.svelte';
	import { DX, DY, PAGE_SLIDE_MS, SPLASH_MS, SPLASH_SLIDE_MS } from '../const';
	import { frame, load, pause, persistGame, ss, way } from '../shared.svelte';
	import { sfx } from '../sfx';
	import { untrack } from 'svelte';
	import { post, pushIn, pushOut, slideX } from '../utils';

	// the 450 × 800 page scales to fit the window (itch's 720 × 1280 frame among them), up to MAX_SCALE
	const MAX_SCALE = 1.6;

	$effect(() => untrack(setup));

	function setup() {
		load();

		const onResize = () => {
			ss.scale = Math.min(MAX_SCALE, window.innerWidth / DX, window.innerHeight / DY);
		};

		const onVisibility = () => {
			if (document.hidden) {
				pause();
			}
		};

		const disable = (e) => e.preventDefault();

		// the frame loop: the game runs only on its page, and never more than a tenth of a second at a time
		let raf;
		let last = performance.now();

		const step = (t) => {
			frame(Math.min(0.1, (t - last) / 1000));
			last = t;
			raf = requestAnimationFrame(step);
		};

		raf = requestAnimationFrame(step);
		onResize();

		window.addEventListener('resize', onResize);
		window.addEventListener('blur', pause);
		window.addEventListener('contextmenu', disable);
		window.addEventListener('dblclick', disable);
		document.addEventListener('visibilitychange', onVisibility);
		window.addEventListener('pagehide', persistGame);

		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('resize', onResize);
			window.removeEventListener('blur', pause);
			window.removeEventListener('contextmenu', disable);
			window.removeEventListener('dblclick', disable);
			document.removeEventListener('visibilitychange', onVisibility);
			window.removeEventListener('pagehide', persistGame);
		};
	}

	let splash = $state(true);
	post(() => {
		splash = false;
		sfx.slide(SPLASH_SLIDE_MS, 1);
	}, SPLASH_MS);

	const pageWay = $derived.by(() => {
		void ss.page;
		return way;
	});
</script>

<div id="app" class="nohi">
	{#if splash}
		<Splash />
	{:else}
		<div id="app-content" in:slideX={{ from: 100, duration: SPLASH_SLIDE_MS }} style="width: {DX}px; height: {DY}px; scale: {ss.scale};">
			<div class="pages">
				{#key ss.page}
					<div class="page" in:slideX={pushIn(pageWay, PAGE_SLIDE_MS)} out:slideX={pushOut(pageWay, PAGE_SLIDE_MS)}>
						{#if ss.page === 'home'}
							<Home />
						{:else if ss.page === 'launcher'}
							<Launcher />
						{:else}
							<Play />
						{/if}
					</div>
				{/key}
			</div>
			<OneButton />
		</div>
	{/if}
</div>

<style>
	#app {
		position: relative;
		height: 100dvh;
		display: grid;
		place-content: center;
		overflow: hidden;
		background: radial-gradient(ellipse 80% 60% at 50% 45%, #1a1822, #09080b);
	}

	/* a faint dot grid round the page, fading out to the edges */
	#app::before {
		content: '';
		position: absolute;
		inset: 0;
		background-image: radial-gradient(#ffffff 1px, transparent 1.5px);
		background-size: 22px 22px;
		mask-image: radial-gradient(ellipse 60% 55% at 50% 50%, #0003, transparent);
		pointer-events: none;
	}

	#app-content {
		position: relative;
		z-index: 1;
		grid-area: 1/1;
		place-self: center;
		overflow: hidden;
		touch-action: none;
		background: radial-gradient(ellipse at 50% 50%, #24222e, #141318 70%);
		box-shadow:
			0 0 0 1px var(--line),
			0 20px 60px #000000a0;
	}

	.pages {
		position: absolute;
		inset: 0;
		display: grid;
	}

	.page {
		grid-area: 1/1;
		position: relative;
	}

	@media (min-width: 451px) and (min-height: 801px) {
		#app-content {
			border-radius: 18px;
		}
	}
</style>
