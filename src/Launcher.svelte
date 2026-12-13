<script>
	import { BUTTON, BUTTON_TOP, DY } from './const';
	import { COLORS, mix } from './game';
	import Swatch from './Swatch.svelte';

	// The launcher, between Home and the game: the colors, round the wheel, and their recipes above the button, how
	// parts mix below it, the music's credit at the foot. The button says Challenge, Practice and Home in turn.

	const MIXES = [
		{ parts: ['r', 'r', 'c'], text: 'clear adds nothing' },
		{ parts: ['r', 'y', 'c'], text: 'two pigments meet halfway' },
		// the rule that matters most, and surprises most: it stands out (the designer's call)
		{ parts: ['r', 'r', 'y'], text: 'two parts pull it their way', key: true }
	];
</script>

{#snippet plus()}
	<svg class="op" viewBox="0 0 14 16" aria-label="plus"><path d="M7 3.5v9M2.5 8h9" /></svg>
{/snippet}

{#snippet arrow()}
	<svg class="op arrow" viewBox="0 0 20 16" aria-label="makes"><path d="M2.5 8h14.5M12.5 3.5 17 8l-4.5 4.5" /></svg>
{/snippet}

<div class="top" style="height: {BUTTON_TOP}px;">
	<div class="heading">The colors</div>
	<div class="colors">
		{#each COLORS as c (c)}
			<Swatch color={c} size={28} dots />
		{/each}
	</div>
	<p class="intro">
		Each is three parts: <b class="r">red</b>, <b class="y">yellow</b>, <b class="b">blue</b>, or <b class="c">clear</b>.
	</p>
</div>

<div class="bottom" style="top: {BUTTON_TOP + BUTTON}px; height: {DY - BUTTON_TOP - BUTTON}px;">
	<div class="heading">Mixing</div>
	<div class="mixes">
		{#each MIXES as { parts, text, key } (text)}
			<div class="sum">
				{#each parts as p, i (i)}
					{#if i}{@render plus()}{/if}
					<Swatch part={p} size={22} />
				{/each}
				{@render arrow()}
				<Swatch color={mix(parts)} size={22} />
			</div>
			<div class="caption" class:key>{text}</div>
		{/each}
	</div>

	<!-- the music's author asks for credit (CC0, so not required); plain words, as the button is the only thing to press -->
	<div class="credit">Music by SuloSounds</div>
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
		padding-top: 8px;
	}

	.heading {
		font-family: RC;
		font-size: 14px;
		letter-spacing: 0.3em;
		text-transform: uppercase;
		color: var(--dim);
		margin-bottom: 18px;
	}

	.colors {
		display: grid;
		grid-template-columns: repeat(12, 35px);
		justify-items: center;
	}

	.intro {
		margin: 20px 0 0;
		font-size: 17px;
		color: #ece9e3d0;
	}

	.r {
		color: #ff5a4a;
	}
	.y {
		color: #ffe600;
	}
	.b {
		color: #6fa4ff;
	}
	.c {
		color: #d4d2da;
	}

	.bottom {
		align-content: start;
		padding-top: 46px;
	}

	.mixes {
		display: grid;
		grid-template-columns: auto auto;
		align-items: center;
		gap: 12px 16px;
	}

	.sum {
		display: flex;
		align-items: center;
		gap: 4px;
	}

	.op {
		width: 10.5px;
		height: 12px;
		fill: none;
		stroke: var(--dim);
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.arrow {
		width: 15px;
	}

	.caption {
		font-family: RC;
		font-size: 18px;
		color: var(--dim);
	}

	.caption.key {
		font-weight: 500;
		color: var(--ink);
	}

	.credit {
		position: absolute;
		bottom: 10px;
		font-family: RC;
		font-size: 13px;
		letter-spacing: 0.06em;
		color: #ece9e366;
	}
</style>
