// The header is clear only at the very top of the page. It becomes black with the first movement down
const header = document.querySelector('.top');
const atTop = () => header.classList.toggle('over', scrollY <= 0);
addEventListener('scroll', atTop, { passive: true });
atTop();

// The artwork behind the page: it comes when the first photo goes, moves slowly with the page, and is clear at the contact
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wall = document.querySelector('.wall'), art = wall.firstElementChild, contact = document.getElementById('contact');
const part = n => Math.min(1, Math.max(0, n));
function moveWall() {
  const place = contact.getBoundingClientRect();
  const end = part((innerHeight - place.top) / Math.min(place.height, innerHeight));
  wall.style.opacity = part((scrollY / innerHeight - .3) / .5) * (.4 + .6 * end);
  const way = part(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
  art.style.transform = calm.matches ? '' : `translateY(${-8 * way}%)`;
}
for (const event of ['scroll', 'resize', 'load']) addEventListener(event, moveWall, { passive: true });
moveWall();

// The large logo is disturbed for a moment, at random times: thin strips of 2 copies jump to the side
const logo = document.querySelector('.first h1 svg');
const ghosts = ['red', 'bone'].map(colour => {
  const ghost = logo.cloneNode(true);
  ghost.removeAttribute('role');
  ghost.removeAttribute('aria-label');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.classList.add('ghost', colour);
  logo.after(ghost);
  return ghost;
});
const random = (from, to) => from + Math.random() * (to - from);
function glitch() {
  if (!calm.matches && !document.hidden && scrollY < innerHeight / 2) {
    const steps = Math.round(random(3, 6)), duration = steps * 75;
    for (const ghost of ghosts) {
      const frames = Array.from({ length: steps }, () => {
        const top = random(0, 88);
        return { opacity: random(.5, .9), transform: `translateX(${random(-2.2, 2.2)}%)`, clipPath: `inset(${top}% -5% ${100 - top - random(4, 12)}% -5%)`, easing: 'steps(1, end)' };
      });
      ghost.animate([...frames, { opacity: 0, transform: 'none', clipPath: 'inset(0)' }], duration);
    }
    logo.animate([{ transform: 'none' }, { transform: `translateX(${random(-.5, .5)}%)` }, { transform: 'none' }], { duration, easing: 'steps(3, end)' });
  }
  setTimeout(glitch, random(5000, 13000));
}
setTimeout(glitch, 4500);

// The player of YouTube replaces the picture only after the click. Without this script the link opens YouTube
document.querySelector('.video .frame').addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const link = e.currentTarget;
  const player = Object.assign(document.createElement('iframe'), {
    src: `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1`,
    title: link.dataset.title,
    allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture',
    referrerPolicy: 'strict-origin-when-cross-origin',
  });
  const frame = Object.assign(document.createElement('div'), { className: 'frame' });
  frame.append(player);
  link.replaceWith(frame);
  player.focus();
});

// A past show goes away on the next day (in Athens), also when nobody published the site since then
const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Athens' });
for (const show of document.querySelectorAll('[data-date]')) if (show.dataset.date < day) show.remove();
if (!document.querySelector('[data-date]')) document.getElementById('no-shows').hidden = false;

// The side menu is small again after a click, although the mouse is still on it. It wakes up when the mouse leaves it, or
// when the mouse moves on it after a return from the other tab
const side = document.querySelector('.side');
if (side) {
  const wake = () => side.classList.remove('rest');
  side.addEventListener('click', e => { if (e.detail) side.classList.add('rest'); }); // 0: a click with the keyboard
  side.addEventListener('pointerleave', wake);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) side.addEventListener('pointermove', wake, { once: true }); });
}
