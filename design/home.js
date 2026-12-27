// The header is clear while the first screen is visible
const header = document.querySelector('.top');
new IntersectionObserver(seen => header.classList.toggle('over', seen.at(-1).isIntersecting), { rootMargin: '-64px 0px 0px' })
  .observe(document.querySelector('.first'));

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
if (!document.querySelector('[data-date]')) for (const part of document.querySelectorAll('[data-shows]')) part.remove();
