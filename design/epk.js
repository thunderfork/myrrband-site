// On a wide screen there is free space beside the covers: the full credits start open. On a phone they start closed
if (matchMedia('(min-width: 821px)').matches) for (const part of document.querySelectorAll('details')) part.open = true;

const copy = document.getElementById('copy');
if (navigator.clipboard) {
  copy.hidden = false;
  const label = copy.textContent;
  let timer;
  copy.addEventListener('click', async () => {
    const text = [...document.querySelectorAll('#bio-text p')].map(p => p.textContent).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'The browser did not allow the copy';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { copy.textContent = label; }, 2500);
  });
}
