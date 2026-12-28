// On a phone the header moves like the address bar of the browser: it goes up with the page when the visitor scrolls down, and
// comes back at the speed of the finger when the visitor scrolls up. When the scroll stops half way, it goes to the nearest end
const header = document.querySelector('.top');
const phone = matchMedia('(max-width: 820px), (hover: none) and (max-height: 500px)');
let up = 0, last = 0, timer; // up: how many pixels of the header are hidden
const place = (pixels, soft) => {
  up = pixels;
  header.classList.toggle('soft', soft);
  header.style.setProperty('--up', `${up}px`);
};
// The header of the home page is clear at the very top of the page. On a phone it stays clear until it is hidden, and comes
// back black
const colour = () => {
  if (last <= 0) header.classList.add('over');
  else if (!phone.matches || up >= header.offsetHeight) header.classList.remove('over');
};
function settle() {
  const height = header.offsetHeight;
  if (up <= 0 || up >= height || last < height) return; // near the top of the page the header is a part of the page
  place(up > height / 2 ? height : 0, true);
  colour();
}
function moved() {
  // Without the part where the page jumps back at its ends (iPhone)
  const now = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
  if (phone.matches) place(Math.max(0, Math.min(header.offsetHeight, now, up + now - last)), false);
  else if (up) place(0, false);
  last = now;
  colour();
  clearTimeout(timer);
  timer = setTimeout(settle, 150);
}
addEventListener('scroll', moved, { passive: true });
phone.addEventListener('change', moved);
last = Math.max(0, scrollY); // a page that opens at a section shows the header
colour();
if (last > 0) header.classList.remove('over');

// The menu on a phone. The browser opens and closes it with the burger button, Escape and Back. It also closes after a click on
// a link, and when the window becomes wide (a phone turned on its side), where the links are in the header
const menu = document.querySelector('.menu');
if (menu?.showPopover) {
  const closeMenu = () => { if (menu.matches(':popover-open')) menu.hidePopover(); };
  menu.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  matchMedia('(min-width: 821px)').addEventListener('change', closeMenu);
}
