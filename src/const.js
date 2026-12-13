export const APP_STATE = 'BMG • Pigment of Imagination';
export const DX = 450;
export const DY = 800;

// the title, and the tagline: the theme, said outright (the designer's call)
export const TITLE = ['Pigment of', 'Imagination'];
export const TAGLINE = 'One button. That’s all there is.';

// The one button, always in the middle of the page, this wide; above and below it, the pages push each other.
export const BUTTON = 290;
export const BUTTON_TOP = (DY - BUTTON) / 2;

// the splash slides off as the page comes in, in this long; the pages push each other in PAGE_SLIDE_MS
export const SPLASH_MS = 2000;
export const SPLASH_SLIDE_MS = 700;
export const PAGE_SLIDE_MS = 500;

// a button with more than one thing to say says each for this long, a ring round its rim running out meanwhile
export const ROTATE_MS = 3000;
// the asides (Home, the sound switches) step aside sooner, the main thing back the quicker; a switch just flipped
// still gets ROTATE_MS, to be flipped back
export const ASIDE_MS = 2000;
// a press this soon after the button changed its words still means the words before
export const ROTATE_GRACE_MS = 220;

// In a round, holding the button this long pauses the game (the press that starts it counting as any press does), a
// ring filling round its rim meanwhile, shown once the hold outlasts a tap
export const HOLD_MS = 600;
export const HOLD_SHOW_MS = 120;

// How a clear part looks on the button: 'checker', as in Mixed Results (transparency's checkerboard), or 'glass', the
// button's own dark face showing through
export const CLEAR_LOOK = 'checker';
