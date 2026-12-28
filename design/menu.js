// The menu on a phone. The browser opens and closes it with the burger button, Escape and Back. It also closes after a click on
// a link, and when the window becomes wide (a phone turned on its side), where the links are in the header
const menu = document.querySelector('.menu');
const closeMenu = () => { if (menu.matches(':popover-open')) menu.hidePopover(); };
if (menu.showPopover) {
  menu.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  matchMedia('(min-width: 821px)').addEventListener('change', closeMenu);
}
