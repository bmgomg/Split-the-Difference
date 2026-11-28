<script>
	let { children } = $props();
</script>

{@render children()}

<style>
	:global {
		body {
			margin: 0;
			padding: 0;
			height: 100dvh;
			width: 100%;
			font-family: QS;
			overflow: hidden;

			--bg: #141318;
			--ink: #ece9e3;
			--dim: #ece9e399;
			--line: #ece9e322;
			--gold: #ffcf3a;

			background: #0b0a0e;
			color: var(--ink);
		}

		/* lines as full as they go, but never a word alone on the last */
		p {
			text-wrap: pretty;
		}

		.nohi {
			-webkit-tap-highlight-color: transparent;
			-webkit-touch-callout: none;
			-webkit-user-select: none;
			user-select: none;
		}

		/* labels, numbers */
		@font-face {
			font-family: RC;
			src: url('$lib/fonts/Roboto Condensed.ttf');
		}

		/* (a real Medium, for what must stand out: the regular file has no other weight, and a synthesized bold smears) */
		@font-face {
			font-family: RC;
			font-weight: 500 900;
			src: url('$lib/fonts/Roboto Condensed Medium.ttf');
		}

		/* the title, the button's words, the big moments */
		@font-face {
			font-family: UB;
			src: url('$lib/fonts/Unbounded.ttf');
		}

		/* the rules and the hints */
		@font-face {
			font-family: QS;
			src: url('$lib/fonts/Quicksand.ttf');
		}
	}
</style>
