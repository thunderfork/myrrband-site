// The page with all links: the smoke (smoke.js) stops with the button in the footer and for people who turned off animations.
// The button is there only when the smoke can move
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pause = document.getElementById('pause');
let paused = false;
const resting = () => calm.matches || paused;
pause.addEventListener('click', () => { paused = !paused; pause.textContent = paused ? 'Start motion' : 'Pause motion'; });
