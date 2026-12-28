// The copy buttons: each one copies the text in data-copy. The icon becomes a check mark for a moment. When the browser does not
// allow the copy, the section is selected, so that the visitor can copy it
if (navigator.clipboard) for (const button of document.querySelectorAll('[data-copy]')) {
  const label = button.title, use = button.querySelector('use');
  const show = (icon, words) => { use.setAttribute('href', icon); button.title = words; button.setAttribute('aria-label', words); };
  let timer;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      show('#i-check', 'Copied');
    } catch {
      getSelection().selectAllChildren(button.closest('[id]'));
      show('#i-copy', 'The browser did not allow the copy. The text is selected');
    }
    clearTimeout(timer);
    timer = setTimeout(() => show('#i-copy', label), 2500);
  });
}
