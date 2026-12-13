<script>
	import { COLOR, HUE, RECIPE } from './game';

	// A color as a glossy disc (or a part: a pigment, or clear, a checkerboard), and below it, if asked, its recipe:
	// three dots, its parts (a pigment's own hue, a mix of none, none).
	const { color = 0, part = '', size = 40, dots = false } = $props();

	const fill = $derived(part ? COLOR[HUE[part]] : COLOR[color]);
</script>

{#snippet disc(p, fill, size, cls)}
	<div class={cls} class:clear={p === 'c'} style="width: {size}px; height: {size}px; background-color: {fill ?? 'transparent'};"></div>
{/snippet}

<div class="swatch">
	{@render disc(part, fill, size, 'disc')}
	{#if dots && RECIPE[color]}
		<div class="dots">
			{#each RECIPE[color] as p, i (i)}
				{@render disc(p, COLOR[HUE[p]], 6, 'dot')}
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

	/* clear: transparency's checkerboard */
	.clear {
		background-image:
			radial-gradient(circle at 36% 26%, #ffffff60, #ffffff10 45%, #0000002e 100%), repeating-conic-gradient(#a6a4ae 0 25%, #d4d2da 0 50%);
		background-size:
			100% 100%,
			33.4% 33.4%;
	}

	.dots {
		display: flex;
		gap: 3px;
	}

	.dot {
		border-radius: 50%;
	}

	.dot.clear {
		background-image: repeating-conic-gradient(#a6a4ae 0 25%, #d4d2da 0 50%);
		background-size: 3px 3px;
	}
</style>
