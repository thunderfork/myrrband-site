// The menu on a phone. The browser opens and closes it with the burger button, Escape and Back. It also closes after a click on
// a link, and when the window becomes wide, where the links are in the header
const menu = document.querySelector('.menu');
const closeMenu = () => { if (menu.matches(':popover-open')) menu.hidePopover(); };
if (menu.showPopover) {
  menu.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  matchMedia('(min-width: 821px)').addEventListener('change', closeMenu);
}
// A phone turned to the right has its upper end at the right side: the 2 bars change their sides (site.css)
const turn = () => document.documentElement.classList.toggle('turned-right', (screen.orientation?.angle ?? (window.orientation + 360) % 360) === 270);
for (const event of ['resize', 'orientationchange']) addEventListener(event, turn);
screen.orientation?.addEventListener?.('change', turn);
turn();
