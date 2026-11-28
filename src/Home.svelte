<script>
	import { BUTTON, BUTTON_TOP, DY } from './const';
	import { TAGLINE, TITLE } from './const';
	import { COLORS, COLOR } from './game';

	// Home: the title above the button, the rules below it. The button says Next, and in turn, Mute sounds and Mute music.
</script>

<div class="top" style="height: {BUTTON_TOP}px;">
	<h1>
		{#each TITLE as line (line)}
			<span>{line}</span>
		{/each}
	</h1>
	<div class="row">
		{#each COLORS as c, i (c)}
			<span class="pip" style="background: {COLOR[c]}; animation-delay: {i * 0.12}s;"></span>
		{/each}
	</div>
	<p class="tagline">{TAGLINE}</p>
</div>

<div class="bottom" style="top: {BUTTON_TOP + BUTTON}px; height: {DY - BUTTON_TOP - BUTTON}px;">
	<p>Two colors split the button. In its center, the five others take turns.</p>
	<p>Press when the center shows <b>the mix of the two halves</b>.</p>
	<p class="stars">
		First time round <span class="gold">★★★</span>, second <span class="gold">★★</span>, third <span class="gold">★</span>, fourth none. A
		wrong press costs a star. Miss the fourth time, and it's over.
	</p>
	<p class="one">One button. That’s all there is.</p>
</div>

<style>
	.top,
	.bottom {
		position: absolute;
		left: 0;
		right: 0;
		display: grid;
		justify-items: center;
		align-content: center;
		box-sizing: border-box;
	}

	.top {
		top: 0;
		padding-top: 10px;
	}

	h1 {
		display: grid;
		justify-items: center;
		margin: 0;
		font-family: UB;
		font-weight: 600;
		font-size: 38px;
		line-height: 1.12;
		letter-spacing: 0.01em;
		color: var(--ink);
	}

	h1 span:first-child {
		font-size: 26px;
		font-weight: 400;
		color: var(--dim);
	}

	.row {
		display: flex;
		gap: 9px;
		margin-top: 18px;
	}

	.pip {
		width: 11px;
		height: 11px;
		border-radius: 50%;
		background-image: radial-gradient(circle at 35% 30%, #ffffff70, transparent 60%) !important;
		box-shadow: 0 0 10px currentColor;
		animation: breathe 2.4s ease-in-out infinite alternate;
	}

	@keyframes breathe {
		from {
			opacity: 0.55;
			translate: 0 2px;
		}
		to {
			opacity: 1;
			translate: 0 -2px;
		}
	}

	.tagline {
		margin: 16px 0 0;
		font-size: 17px;
		font-style: italic;
		color: var(--dim);
	}

	.bottom {
		padding: 24px 34px 0;
		align-content: start;
		gap: 9px;
		font-size: 16px;
		line-height: 1.4;
		text-align: center;
		color: #ece9e3d0;
	}

	.bottom p {
		margin: 0;
	}

	b {
		color: var(--ink);
	}

	.gold {
		color: var(--gold);
		letter-spacing: -0.05em;
	}

	.stars {
		font-size: 15px;
		color: var(--dim);
	}

	.one {
		margin-top: 8px !important;
		font-family: RC;
		font-size: 13px;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: #ece9e370;
	}
</style>
