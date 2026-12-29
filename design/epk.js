// A click on a picture opens it large. The small picture is behind it until the large one is there. A click anywhere, or Escape,
// closes it
const viewer = document.querySelector('.viewer');
for (const link of document.querySelectorAll('.zoom')) link.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const small = link.querySelector('img'), large = new Image();
  large.alt = link.getAttribute('aria-label').replace('Larger picture: ', '');
  if (small) {
    large.sizes = '100vw';
    large.srcset = small.srcset;
    large.style.backgroundImage = `url("${small.currentSrc}")`;
  } else large.className = link.parentElement.classList.contains('on-light') ? 'logo-large on-light' : 'logo-large';
  large.src = link.href;
  viewer.querySelector('img')?.remove();
  viewer.append(large);
  viewer.showModal();
});
viewer.addEventListener('click', () => viewer.close());
