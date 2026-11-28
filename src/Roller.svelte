<script>
	import RollerDigit from './Roller Digit.svelte';

	// Dark Matter's light stand-in for NumberFlow, for a whole number of 0 or more. Its digits roll down as the number
	// shrinks, up as it grows; or always one way, with dir (a clock's seconds roll on from 59 to 00). pad: at least this
	// many digits, with leading zeros (a clock's seconds).
	const { value, pad = 1, dir: fixed } = $props();

	// svelte-ignore state_referenced_locally
	let last = value;

	const dir = $derived.by(() => {
		const d = fixed ?? (Math.sign(value - last) || 1);

		last = value;
		return d;
	});

	const length = $derived(Math.max(pad, String(value).length));
	const places = $derived(Array.from({ length }, (_, i) => length - 1 - i));
</script>

<span class="roller" role="img" aria-label={String(value).padStart(pad, '0')}>
	{#each places as p (p)}
		<RollerDigit digit={Math.floor(value / 10 ** p) % 10} {dir} />
	{/each}
</span>

<style>
	.roller {
		display: inline-grid;
		grid-auto-flow: column;
		font-variant-numeric: tabular-nums;
	}
</style>
