<script>
	import { COLOR, PIGMENTS } from './game';

	// A color as a glossy disc, and below it, if asked, its pigments: three dots, red, yellow, blue, each filled if
	// the color has it.
	const { color, size = 40, dots = false } = $props();
</script>

<div class="swatch">
	<div class="disc" style="width: {size}px; height: {size}px; background-color: {COLOR[color]};"></div>
	{#if dots}
		<div class="dots">
			{#each PIGMENTS as p (p)}
				<span class="dot" class:on={color & p} style="--c: {COLOR[p]}"></span>
			{/each}
		</div>
	{/if}
</div>

<style>
	.swatch {
		display: grid;
		justify-items: center;
		gap: 6px;
	}

	.disc {
		border-radius: 50%;
		background-image: radial-gradient(circle at 36% 26%, #ffffff80, #ffffff10 45%, #0000002e 100%);
		box-shadow:
			0 3px 8px #00000080,
			inset 0 0 0 1px #00000030;
	}

	.dots {
		display: flex;
		gap: 3px;
	}

	.dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		box-sizing: border-box;
		border: 1px solid #ece9e340;
	}

	.dot.on {
		border: none;
		background: var(--c);
	}
</style>
