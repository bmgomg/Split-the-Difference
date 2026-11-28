<script>
	import { SPLASH_SLIDE_MS } from './const';
	import { slideX } from './utils';

	// the studio's mark, for a moment, before Home pushes it off (nothing to press: the button is the only input)
</script>

<div class="splash" out:slideX={{ from: -100, duration: SPLASH_SLIDE_MS }}>
	<div class="bmg"></div>
</div>

<style>
	.splash {
		position: absolute;
		background: #8a0000;
		background-image: radial-gradient(transparent, black 100%);
		z-index: 300;
	}

	.bmg {
		width: 100dvw;
		height: 100dvh;
		background-image: url($lib/images/BMG.webp);
		background-size: calc(min(300px, min(100dvh, 100dvw) * 0.6));
		background-repeat: no-repeat;
		background-attachment: fixed;
		background-position: center;
	}
</style>
