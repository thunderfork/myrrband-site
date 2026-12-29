// The press kit as a PDF with 1 page. `sheet` makes the page as HTML, and `makePdf` prints it with Chrome.
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import QRCode from 'qrcode';
import sharp from 'sharp';
import { esc, lineup, paragraphs, releaseWords, secondLabel, singles } from './content.mjs';
import { bare, logo, opening, rows, temporaryCover, tool, words } from './pages.mjs';

const ALL_LINKS = 'https://www.submithub.com/link/myrr';
const SMALLEST = 0.86; // the smallest size of the letters that is easy to read on paper

/** The text of the album without "MYRR’s debut album," before its title: the line above it already says it. Another beginning stays. */
export const withoutLabel = text => text.replace(/^MYRR[’']s debut album, (“[^”]+”|"[^"]+"), /, '$1 ');

/** `covers` has the picture file of each cover: a Map from the file in media/ to the file beside the page. `codes` has the QR codes. */
export function sheet(c, { sprite, url, codes, covers, scale = 1 }) {
  const { biography, album, contact } = c, all = singles(c);
  const cover = r => r.cover ? `<img src="${covers.get(r.cover)}" alt="Cover of ${esc(r.title)}">` : temporaryCover(r.title);
  const record = (r, label, end = '') => `<div class="rec">
    ${r.video ? `<a href="${esc(r.video)}">${cover(r)}</a>` : cover(r)}
    <div><h2>${esc(r.title)}</h2><p class="when">${label}, ${esc(releaseWords(r))}</p>${words(withoutLabel(r.short || r.press))}${end}</div>
  </div>`;
  return `<!doctype html>
<html lang="en" style="--scale:${scale}">
<meta charset="utf-8"><title>MYRR press kit</title><link rel="stylesheet" href="sheet.css">
<body>${sprite}
<header>${logo('MYRR')}</header>
<main>
  <section>${opening(paragraphs(biography.press).slice(0, 2).join('\n\n'))}</section>
  <section class="info">
    ${rows([{ name: 'From', text: biography.from }, { name: 'Genre', text: biography.genre }, { name: 'For fans of', text: biography.fansOf }, { name: 'Label', text: biography.label }])}
    ${rows(lineup(c.members.members).map(([name, people]) => ({ name, text: people.join(', ') })))}
  </section>
  <section class="wide">${record(album, 'Debut album', album.privateLink
    ? `<p>Press and labels can hear the full album before the release: <a href="mailto:${esc(contact.email)}"><b>write to us</b></a>.</p>` : '')}</section>
  <section class="${all.length > 1 ? 'half' : 'wide'}">${all.map(s => record(s, s === c.single ? 'Debut single' : secondLabel(s))).join('\n')}</section>
</main>
<footer>
  <a class="code" href="${ALL_LINKS}">${codes.links}<p>All our links</p></a>
  <div class="contact"><p>Contact</p><p class="mail"><a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></p><div class="icons">${bare(contact.links)}</div>
    <p class="zip"><a href="${esc(url)}files/myrr-press-kit.zip">${tool('download')}<span>Photos and logos (ZIP) in the full press kit</span></a></p></div>
  <a class="code" href="${esc(url)}epk">${codes.kit}<p>Full press kit</p></a>
</footer>`;
}

// Tries smaller letters until everything fits, and writes the result into the page
const FIT = `<script>addEventListener('load', async () => {
  await document.fonts.ready;
  const root = document.documentElement, main = document.querySelector('main');
  const fits = () => main.scrollHeight <= main.clientHeight + 1 && document.body.scrollWidth <= document.body.clientWidth + 1
    && [...document.querySelectorAll('.rec > div, dd, .mail')].every(e => e.scrollWidth <= e.clientWidth + 1);
  let scale = 1;
  for (; scale >= ${SMALLEST}; scale -= .02) { root.style.setProperty('--scale', scale); if (fits()) break; }
  root.dataset.result = scale >= ${SMALLEST} ? scale.toFixed(2) : 'none';
})</script>`;

const CHROME = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];

export class TooLong extends Error {}

/** The PDF as a buffer. Throws TooLong when the texts do not fit on 1 page. */
export async function makePdf(c, { sprite, url }, here) {
  const chrome = CHROME.find(file => file && existsSync(file));
  if (!chrome) throw new Error('Chrome is not installed');
  const folder = mkdtempSync(join(tmpdir(), 'sheet-'));
  const run = (file, ...options) => promisify(execFile)(chrome, ['--headless=new', '--disable-gpu', `--user-data-dir=${join(folder, 'profile')}`,
    '--window-size=794,1122', '--hide-scrollbars', ...options, pathToFileURL(join(folder, file)).href], { timeout: 60000, maxBuffer: 2e7 });
  try {
    cpSync(join(here, 'design/fonts'), join(folder, 'fonts'), { recursive: true });
    for (const file of ['sheet.css', 'first-wide.jpg', 'contact.jpg']) cpSync(join(here, 'design', file), join(folder, file));
    const covers = new Map();
    for (const { cover } of [c.album, ...singles(c)]) {
      if (!cover || covers.has(cover)) continue;
      covers.set(cover, `cover-${covers.size + 1}.jpg`);
      await sharp(readFileSync(join(here, cover))).autoOrient().resize(700, 700).jpeg({ quality: 88 }).toFile(join(folder, covers.get(cover)));
    }
    const code = text => QRCode.toString(text, { type: 'svg', margin: 2, color: { dark: '#000000', light: '#e8e4e1' } });
    const parts = { sprite, url, covers, codes: { links: await code(ALL_LINKS), kit: await code(`${url}epk`) } };

    writeFileSync(join(folder, 'try.html'), sheet(c, parts) + FIT);
    const scale = (await run('try.html', '--virtual-time-budget=10000', '--dump-dom')).stdout.match(/data-result="([\d.]+|none)"/)?.[1];
    if (!scale) throw new Error('Chrome did not measure the page');
    if (scale === 'none') throw new TooLong('the texts are too long for 1 page');

    writeFileSync(join(folder, 'sheet.html'), sheet(c, { ...parts, scale }));
    await run('sheet.html', '--no-pdf-header-footer', `--print-to-pdf=${join(folder, 'sheet.pdf')}`);
    return { data: readFileSync(join(folder, 'sheet.pdf')), scale: Number(scale) };
  } finally {
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
