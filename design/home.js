// The header is clear only at the very top of the page. It becomes black with the first movement down
const header = document.querySelector('.top');
// On a computer the small logo comes with the first movement down (not "closed"). On the way up it goes when the whole large logo
// is visible again: at the very top would be too late, because a browser slows down before it stops there
const large = document.querySelector('.name');
let last = 0;
function moveHeader() {
  header.classList.toggle('over', scrollY <= 0);
  if (scrollY > last) header.classList.remove('closed');
  else if (scrollY <= 0 || (scrollY < last && large.getBoundingClientRect().top >= header.offsetHeight)) header.classList.add('closed');
  last = scrollY;
}
addEventListener('scroll', moveHeader, { passive: true });
moveHeader();

// The artwork behind the page: it comes when the first photo goes, moves slowly with the page, and is clear at the contact
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wall = document.querySelector('.wall'), art = wall.firstElementChild, contact = document.getElementById('contact');
const part = n => Math.min(1, Math.max(0, n));
function moveWall() {
  const place = contact.getBoundingClientRect();
  const end = part((innerHeight - place.top) / Math.min(place.height, innerHeight));
  wall.style.opacity = part((scrollY / innerHeight - .3) / .5) * (.4 + .6 * end);
  const way = part(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
  art.style.transform = calm.matches ? '' : `translateY(${12 - 12 * way}%)`;
}
for (const event of ['scroll', 'resize', 'load']) addEventListener(event, moveWall, { passive: true });
moveWall();

// The smoke and the painting hand stop with the button in the footer, while a player is visible, and for people who turned off
// animations. The button is there only when one of them can move (smoke.js, hand.js)
const pause = document.getElementById('pause');
let paused = false;
const resting = () => calm.matches || paused || videoInView();
function videoInView() {
  const place = document.querySelector('.video iframe')?.getBoundingClientRect();
  const above = header.offsetWidth > header.offsetHeight ? header.offsetHeight : 0; // on a phone on its side the header is at the side
  return !!place && place.bottom > above && place.top < innerHeight;
}
pause.addEventListener('click', () => { paused = !paused; pause.textContent = paused ? 'Start motion' : 'Pause motion'; });

// The player of YouTube replaces the picture only after the click. Without this script the link opens YouTube
// Only 1 video plays: a click on the other one gives the first one its picture back
let stop = () => {};
for (const link of document.querySelectorAll('.video .frame')) link.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  stop();
  const player = Object.assign(document.createElement('iframe'), {
    src: `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1`,
    title: link.dataset.title,
    allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture',
    referrerPolicy: 'strict-origin-when-cross-origin',
  });
  const frame = Object.assign(document.createElement('div'), { className: 'frame' });
  frame.append(player);
  link.replaceWith(frame);
  rot(frame.parentElement); // rot.js
  stop = () => frame.replaceWith(link);
  player.focus();
});

// A past show goes away on the next day (in Athens), also when nobody published the site since then
const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Athens' });
for (const show of document.querySelectorAll('[data-date]')) if (show.dataset.date < day) show.remove();
if (!document.querySelector('[data-date]')) document.getElementById('no-shows').hidden = false;

// The arrows of the merch: 1 product for each click. They are there only when some products do not fit
const goods = document.querySelector('.goods');
if (goods) {
  const arrows = document.querySelector('.arrows'), [back, next] = arrows.children;
  const check = () => {
    arrows.hidden = goods.scrollWidth <= goods.clientWidth + 4;
    back.disabled = goods.scrollLeft < 4;
    next.disabled = goods.scrollLeft + goods.clientWidth > goods.scrollWidth - 4;
  };
  const move = way => goods.scrollBy({ left: way * (goods.children[1].offsetLeft - goods.children[0].offsetLeft), behavior: calm.matches ? 'auto' : 'smooth' });
  back.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  goods.addEventListener('scroll', check, { passive: true });
  addEventListener('resize', check);
  check();
}

// The side menu is small again after a click, although the mouse is still on it. It wakes up when the mouse leaves it, or
// when the mouse moves on it after a return from the other tab
const side = document.querySelector('.side');
if (side) {
  const wake = () => side.classList.remove('rest');
  side.addEventListener('click', e => { if (e.detail) side.classList.add('rest'); }); // 0: a click with the keyboard
  side.addEventListener('pointerleave', wake);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) side.addEventListener('pointermove', wake, { once: true }); });
}
