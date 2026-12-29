// The menu on a phone. The browser opens and closes it with the burger button, Escape and Back. It also closes after a click on
// a link, and when the window becomes wide (a phone turned on its side), where the links are in the header
const menu = document.querySelector('.menu');
const closeMenu = () => { if (menu.matches(':popover-open')) menu.hidePopover(); };
if (menu.showPopover) {
  menu.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  matchMedia('(min-width: 821px)').addEventListener('change', closeMenu);
}
// On a phone on its side the header goes with a movement down and comes back with a movement up (site.css). Very small movements
// and the bounce at the 2 ends of the page do not count
const bar = document.querySelector('.top');
let before = 0;
addEventListener('scroll', () => {
  const now = Math.min(Math.max(scrollY, 0), document.documentElement.scrollHeight - innerHeight);
  if (now > 0 && Math.abs(now - before) < 6) return;
  bar.classList.toggle('away', now > before);
  before = now;
}, { passive: true });
