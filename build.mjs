// Test page only: puts the text from content/test.json into 1 HTML page in dist/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const { message } = JSON.parse(readFileSync('content/test.json', 'utf8'));
if (typeof message !== 'string' || !message.trim()) throw new Error('content/test.json: the message is empty');

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const text = message.replace(/[&<>"']/g, c => entities[c]);

mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Test page</title>
</head>
<body>
<p>${text}</p>
</body>
</html>
`);
