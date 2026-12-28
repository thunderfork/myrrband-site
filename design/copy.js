// The copy buttons: each one copies the text of the element in data-copy. The icon becomes a check mark for a moment. When the
// browser does not allow the copy, the text is selected, so that the visitor can copy it
if (navigator.clipboard) for (const button of document.querySelectorAll('[data-copy]')) {
  const source = document.getElementById(button.dataset.copy), label = button.title, use = button.querySelector('use');
  const show = (icon, words) => { use.setAttribute('href', icon); button.title = words; button.setAttribute('aria-label', words); };
  let timer;
  button.hidden = false;
  button.addEventListener('click', async () => {
    const parts = source.querySelectorAll('p');
    try {
      await navigator.clipboard.writeText(parts.length ? [...parts].map(p => p.textContent).join('\n\n') : source.textContent);
      show('#i-check', 'Copied');
    } catch {
      getSelection().selectAllChildren(source);
      show('#i-copy', 'The browser did not allow the copy. The text is selected');
    }
    clearTimeout(timer);
    timer = setTimeout(() => show('#i-copy', label), 2500);
  });
}
