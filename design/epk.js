// On a wide screen there is free space beside the covers: the full credits start open. On a phone they start closed
if (matchMedia('(min-width: 821px)').matches) for (const part of document.querySelectorAll('details')) part.open = true;
