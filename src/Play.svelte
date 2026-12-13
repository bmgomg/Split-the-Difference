<script>
	import { BUTTON, BUTTON_TOP, DY } from './const';
	import { COLOR, HUE, MIXES, NAME, RECIPE, STREAK_FROM } from './game';
	import { ss } from './shared.svelte';
	import Roller from './Roller.svelte';
	import Stars from './Stars.svelte';
	import Swatch from './Swatch.svelte';
	import { rise } from './utils';

	// The game page: above the button, the round, the score and the best, and the stars at stake; below it, before the
	// first round the stars' rules, then a word on each event, a hint, and at the end, how it went.
	const g = $derived(ss.g);

	const over = $derived(g.phase === 'over');

	// the parts, named, in their colors, in the recipe's order (clear, in the checkerboard's light gray)
	const PART_NAME = { r: 'red', y: 'yellow', b: 'blue', c: 'clear' };
	const PART_INK = { r: COLOR[HUE.r], y: COLOR[HUE.y], b: COLOR[HUE.b], c: '#d4d2da' };
	const best = $derived(Math.max(ss.stats.best, over ? 0 : (g.score ?? 0)));
</script>

<div class="top" style="height: {BUTTON_TOP}px;">
	<!-- practice counts nothing: its name in the HUD's place -->
	{#if g.practice}
		<div class="mode">Practice</div>
	{:else}
		<div class="hud">
			<div class="stat">
				<span class="label">Round</span>
				<span class="value">
					{#if g.round}<Roller value={g.round} />{:else}–{/if}
				</span>
			</div>
			<div class="stat main">
				<span class="label">Score</span>
				<span class="value"><Roller value={g.score ?? 0} /></span>
			</div>
			<div class="stat">
				<span class="label">Best</span>
				<span class="value"><Roller value={best} /></span>
			</div>
		</div>
	{/if}

	<!-- practice has no stars at stake: in their place, the colors (the nine mixes), round the wheel, with their recipes, as on the
	     launcher -->
	{#if g.practice}
		<div class="strip">
			{#each MIXES as c (c)}
				<Swatch color={c} size={30} dots />
			{/each}
		</div>
	{:else}
		<div class="stake" class:hidden={over || g.phase === 'reveal'}>
			<Stars />
		</div>
	{/if}
</div>

<div class="bottom" style="top: {BUTTON_TOP + BUTTON}px; height: {DY - BUTTON_TOP - BUTTON}px;">
	{#if over}
		<div class="end" in:rise={{ dy: 20, duration: 400 }}>
			<div class="big">Game over</div>
			<div class="line">
				{g.rounds}
				{g.rounds === 1 ? 'round' : 'rounds'} · <span class="gold">★</span>
				{g.average.toFixed(1)} a round
			</div>
			{#if ss.record}
				<div class="record">Best score!</div>
			{/if}
		</div>
	{:else if g.phase === 'reveal'}
		<div class="end" in:rise={{ dy: 14, duration: 300 }}>
			<div class="line">
				{#each RECIPE[g.answer] as p, i (i)}{#if i}<span class="plus">+</span>{/if}<span style="color: {PART_INK[p]}">
						{PART_NAME[p]}
					</span>{/each}
				makes <b style="color: {COLOR[g.answer]}">{NAME[g.answer]}</b>
			</div>
		</div>
	{:else if g.phase === 'ready' || (g.practice && g.phase === 'paused')}
		<!-- (practice, waiting for Start or Resume, looks the same either way: no "Paused") -->
		<!-- where the hint will be, below the room for the words on each event -->
		<div class="say"></div>
		<div class="end" in:rise>
			{#if g.practice}
				<p class="rules">
					<span class="nw">No rush: the colors go round</span>
					<span class="nw">until you press their mix.</span>
				</p>
			{:else}
				<p class="rules">
					<span class="nw">
						First time round <span class="gold">★★★</span>, second <span class="gold">★★</span>, third <span class="gold">★</span>,
					</span>
					<span class="nw">fourth none. A wrong press costs a star.</span>
					<span class="nw">Miss the fourth time, and it’s over.</span>
				</p>
			{/if}
		</div>
	{:else if g.phase === 'paused'}
		<div class="end" in:rise>
			<div class="big dim">Paused</div>
		</div>
	{:else}
		<div class="say">
			{#if ss.feedback}
				{#key ss.feedback.id}
					<div class="word {ss.feedback.kind}" in:rise={{ dy: 16, duration: 250 }} out:rise={{ dy: -16, duration: 250 }}>
						{ss.feedback.text}
					</div>
				{/key}
			{/if}
		</div>
		<div class="hint">
			{#if g.training}
				Press when the center is the mix of the parts
				<!-- the rule that matters most, said again, as bright as on the launcher -->
				<div class="key">Two parts pull it their way</div>
			{:else if g.streak >= 2 && STREAK_FROM > 0}
				Perfect streak <span class="gold">×{g.streak}</span>
			{:else}
				{g.show?.toFixed(1)} s a color
			{/if}
		</div>
		<!-- the button is the game while a round is on: the way to its menu (Resume · Home) is to pause, holding it
		     (or switching away) -->
		<div class="note">Hold the button to pause</div>
	{/if}
</div>

<style>
	.top,
	.bottom {
		position: absolute;
		left: 0;
		right: 0;
		display: grid;
		justify-items: center;
		box-sizing: border-box;
	}

	.top {
		top: 0;
		align-content: space-between;
		padding: 34px 0 34px;
	}

	.hud {
		display: grid;
		grid-template-columns: 1fr 1.3fr 1fr;
		align-items: end;
		width: 380px;
	}

	/* as tall as the HUD, so the stars below stay put */
	.mode {
		height: 67px;
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 4px;
		font-family: UB;
		font-size: 30px;
		letter-spacing: 0.02em;
		color: var(--ink);
	}

	/* (as tall as the stars, in their place) */
	.strip {
		display: grid;
		grid-template-columns: repeat(9, 44px);
		justify-items: center;
	}

	.note {
		position: absolute;
		bottom: 12px;
		font-family: RC;
		font-size: 14px;
		letter-spacing: 0.06em;
		color: #ece9e380;
	}

	.stat {
		display: grid;
		justify-items: center;
		gap: 2px;
	}

	.label {
		font-family: RC;
		font-size: 14px;
		letter-spacing: 0.25em;
		text-transform: uppercase;
		color: var(--dim);
	}

	.value {
		font-family: UB;
		font-size: 26px;
		color: var(--ink);
		font-variant-numeric: tabular-nums;
	}

	.main .value {
		font-size: 44px;
		line-height: 1.1;
	}

	.stake {
		height: 64px;
		transition: opacity 0.4s;
	}

	.hidden {
		opacity: 0;
	}

	.bottom {
		align-content: start;
		padding-top: 38px;
	}

	.say {
		display: grid;
		height: 40px;
	}

	.word {
		grid-area: 1/1;
		place-self: center;
		font-family: UB;
		font-size: 26px;
		color: var(--ink);
	}

	.word.hit {
		color: var(--gold);
		text-shadow: 0 0 18px #ffcf3a66;
	}

	.word.wrong {
		color: #ff6a5a;
	}

	.hint {
		margin-top: 22px;
		font-size: 16px;
		color: var(--dim);
		text-align: center;
	}

	.key {
		margin-top: 8px;
		font-family: RC;
		font-weight: 500;
		font-size: 16px;
		letter-spacing: 0.04em;
		color: var(--ink);
	}

	.end {
		display: grid;
		justify-items: center;
		gap: 10px;
		text-align: center;
	}

	.big {
		font-family: UB;
		font-size: 30px;
		color: var(--ink);
	}

	.big.dim {
		color: var(--dim);
	}

	.line {
		font-size: 18px;
		color: #ece9e3d0;
	}

	.gold {
		color: var(--gold);
	}

	.plus {
		margin: 0 0.3em;
	}

	.rules {
		/* the hint's margin, less the first line's extra leading, so the two lines sit level */
		margin: 20px 0 0;
		padding: 0 20px;
		font-size: 16.5px;
		line-height: 1.5;
		color: #ece9e3d0;
	}

	.gold.nw,
	.rules .gold {
		letter-spacing: -0.05em;
	}

	/* a line each, as written */
	.nw {
		display: block;
		white-space: nowrap;
	}

	.record {
		margin-top: 4px;
		font-family: UB;
		font-size: 20px;
		color: var(--gold);
		text-shadow: 0 0 18px #ffcf3a88;
		animation: glowing 1s ease-in-out infinite alternate;
	}

	@keyframes glowing {
		to {
			text-shadow: 0 0 4px #ffcf3a44;
		}
	}
</style>
