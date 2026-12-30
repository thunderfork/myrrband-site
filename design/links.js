// The page with all links: the smoke (smoke.js) stops with the button in the footer and for people who turned off animations.
// The button is there only when the smoke can move
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pause = document.getElementById('pause');
let paused = false;
const resting = () => calm.matches || paused;
// A past show goes away on the next day (in Athens), also when nobody published the site since then
const next = document.querySelector('[data-date]');
if (next && next.dataset.date < new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Athens' })) next.remove();
pause.addEventListener('click', () => { paused = !paused; pause.textContent = paused ? 'Start motion' : 'Pause motion'; });
