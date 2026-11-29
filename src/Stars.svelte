<script>
	import { STARS } from './game';
	import { ss } from './shared.svelte';

	// The stars at stake: those still to be won, the last of them draining as the pass goes on (it's gone when the pass
	// ends); on a win, those won, shining.
	const g = $derived(ss.g);
	const won = $derived(g.phase === 'hit');
	const last = $derived(g.phase === 'cycle' && g.chances === 0);

	const STAR = 'M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.7 5.6 21.2 7 14.1 1.7 9.1l7.2-.9z';
</script>

<div class="stars" class:last>
	{#each { length: STARS }, i (i)}
		{@const state = won ? (i < g.won ? 'won' : 'gone') : i < g.chances - 1 ? 'full' : i === g.chances - 1 ? 'stake' : 'gone'}
		{@const fill = state === 'stake' ? g.stake : state === 'gone' ? 0 : 1}
		<svg class="star {state}" viewBox="0 0 24 24" style="animation-delay: {i * 0.09}s">
			<defs>
				<linearGradient id="gold-{i}" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stop-color="#fff2b0" />
					<stop offset="0.5" stop-color="#ffcf3a" />
					<stop offset="1" stop-color="#e09a12" />
				</linearGradient>
				<clipPath id="drain-{i}"><rect x="0" y={24 - 24 * fill} width="24" height={24 * fill} /></clipPath>
			</defs>
			<path d={STAR} fill="none" stroke="#ece9e333" stroke-width="1.2" stroke-linejoin="round" />
			<path d={STAR} fill="url(#gold-{i})" clip-path="url(#drain-{i})" />
		</svg>
	{/each}
	<div class="warn">last chance</div>
</div>

<style>
	.stars {
		position: relative;
		display: flex;
		gap: 10px;
		justify-content: center;
	}

	.star {
		width: 40px;
		height: 40px;
		overflow: visible;
		transition: opacity 0.3s;
	}

	.star.full,
	.star.stake {
		filter: drop-shadow(0 0 6px #ffcf3a55);
	}

	.star.won {
		filter: drop-shadow(0 0 10px #ffcf3acc);
		animation: shine 0.5s cubic-bezier(0.3, 1.8, 0.5, 1) both;
	}

	@keyframes shine {
		from {
			scale: 0.4;
		}
	}

	.warn {
		position: absolute;
		top: 46px;
		font-family: RC;
		font-size: 14px;
		letter-spacing: 0.3em;
		text-transform: uppercase;
		color: #ff6a5a;
		opacity: 0;
		transition: opacity 0.3s;
	}

	.last .warn {
		opacity: 1;
		animation: blink 0.8s ease-in-out infinite alternate;
	}

	@keyframes blink {
		to {
			opacity: 0.35;
		}
	}
</style>
