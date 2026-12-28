// The header is clear only at the very top of the page. It becomes black with the first movement down
const header = document.querySelector('.top');
const atTop = () => header.classList.toggle('over', scrollY <= 0);
addEventListener('scroll', atTop, { passive: true });
atTop();

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const part = n => Math.min(1, Math.max(0, n));

// On a computer the menu links move apart for the small logo while the page moves (home.css): 0 until the large logo reaches the
// header, 1 where the menu link "Music" stops
const large = document.querySelector('.name'), music = document.getElementById('music');
function openHeader() {
  const start = large.getBoundingClientRect().top - header.offsetHeight, end = music.getBoundingClientRect().top;
  const way = part(-start / (end - start)), open = calm.matches ? Math.round(way) : way * way * (3 - 2 * way);
  header.style.setProperty('--open', open.toFixed(3));
  header.classList.toggle('closed', open < .5);
}
for (const event of ['scroll', 'resize', 'load']) addEventListener(event, openHeader, { passive: true });
openHeader();

// The artwork behind the page: it comes when the first photo goes, moves slowly with the page, and is clear at the contact
const wall = document.querySelector('.wall'), art = wall.firstElementChild, contact = document.getElementById('contact');
function moveWall() {
  const place = contact.getBoundingClientRect();
  const end = part((innerHeight - place.top) / Math.min(place.height, innerHeight));
  wall.style.opacity = part((scrollY / innerHeight - .3) / .5) * (.4 + .6 * end);
  const way = part(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
  art.style.transform = calm.matches ? '' : `translateY(${12 - 12 * way}%)`;
}
for (const event of ['scroll', 'resize', 'load']) addEventListener(event, moveWall, { passive: true });
moveWall();

// The smoke and the painting hand stop with the button in the footer, while the video plays, and for people who turned off
// animations. The button is there only when one of them can move (smoke.js, hand.js)
const pause = document.getElementById('pause');
let paused = false;
const resting = () => calm.matches || paused || document.querySelector('.video iframe');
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
