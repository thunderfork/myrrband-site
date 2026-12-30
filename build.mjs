// Makes the site in dist/ from content/, media/ and design/. Run: npm run build
// SITE_URL is the public address. The site is hidden from search engines until LAUNCHED is true and that address is myrrband.com.
import { createHash } from 'node:crypto';
import { appendFileSync, cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';
import sharp from 'sharp';
import { checkShows, downloadNames, esc, homeSingles, load, pictureWidths, pressPictures, singles, today, zipPlace } from './content.mjs';
import { TooLong, makePdf } from './sheet.mjs';
import { loadShows } from './shows.mjs';
import { ROT, epk, home, links, listen, notFound, photoTerms, pressText, privacy, status } from './pages.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, 'dist');
const LARGEST = 4500; // the long side of a photo for the press

const read = file => readFileSync(join(HERE, file));
const write = (file, data) => writeFileSync(join(DIST, file), data);
const mark = data => createHash('sha256').update(data).digest('hex').slice(0, 8);

const url = (process.env.SITE_URL || 'http://localhost:8080/').replace(/^http:\/\/(?!localhost)/, 'https://').replace(/\/*$/, '/');
const real = ['myrrband.com', 'www.myrrband.com'].includes(new URL(url).hostname); // false: the test site, or this computer
const LAUNCHED = false; // true: search engines may show the site
const hidden = !LAUNCHED || !real;

// Each version of the site keeps its content in last-good.json. When a part has a mistake, or Bandsintown does not answer, that
// part comes from the version that is online, and everything else is new
const fromOnline = async (file, body) => {
  if (!process.env.CI) return null;
  return fetch(`${url}${file}`, { signal: AbortSignal.timeout(20000) }).then(a => (a.ok ? body(a) : null)).catch(() => null);
};
let online;
const last = () => online ??= fromOnline('last-good.json', a => a.json());
const readable = async file => {
  if (/\.pdf$/i.test(file)) return read(file).subarray(0, 1024).includes('%PDF-');
  try { return !!await sharp(read(file)).resize(100).toBuffer(); } catch { return false; } // an empty file fails at once, others later
};
const { c, raw, problems } = await load(HERE, async () => (await last())?.content, readable);

const key = process.env.BANDSINTOWN_KEY;
if (!key && real) throw new Error('the secret BANDSINTOWN_KEY is missing');
let shows = [], waiting = ''; // waiting: Bandsintown did not answer. The band cannot correct this, so it is not in the problems
if (key) {
  try {
    const answer = await loadShows(key);
    shows = answer.shows;
    problems.push(...answer.problems);
  } catch (e) {
    const old = (await last())?.shows;
    if (!old) throw e;
    shows = checkShows(old, 'shows');
    waiting = `${e.message}. The shows are from the last update`;
  }
}

rmSync(DIST, { recursive: true, force: true });
for (const folder of ['img', 'fonts', 'files']) mkdirSync(join(DIST, folder), { recursive: true });
cpSync(join(HERE, 'design/fonts'), join(DIST, 'fonts'), { recursive: true });

// Pictures for the pages: several widths as WebP. Pictures for the press: JPG or PNG without hidden data
const shown = ['design/first-wide.jpg', 'design/first-phone.jpg', 'design/contact.jpg', 'design/video-frame.webp', ...ROT,
  ...homeSingles(c).map(s => s.videoPicture), ...singles(c).map(s => s.cover).filter(Boolean), c.album.cover, ...c.members.members.flatMap(m => [m.portrait, m.photo]), ...c.press.photos.map(p => p.photo),
  ...c.merch.products.map(p => p.picture)];
const uprights = new Set();
for (const { photo } of c.press.photos) {
  const { autoOrient } = await sharp(read(photo)).metadata();
  if (autoOrient.height > autoOrient.width) uprights.add(photo);
}
const forPress = pressPictures(c, file => uprights.has(file));

async function makePicture(file) {
  const data = read(file);
  const { autoOrient } = await sharp(data).metadata();
  const name = `img/${basename(file, extname(file))}-${mark(data)}`;
  const widths = pictureWidths(autoOrient.width);
  await Promise.all(widths.map(w => sharp(data).autoOrient().resize(w).webp({ quality: 74 }).toFile(join(DIST, `${name}-${w}.webp`))));
  const middle = widths[Math.min(2, widths.length - 1)];
  return [file, {
    name, src: `${name}-${middle}.webp`, srcset: widths.map(w => `${name}-${w}.webp ${w}w`).join(', '),
    large: `${name}-${widths.at(-1)}.webp`, width: autoOrient.width, height: autoOrient.height,
  }];
}

// The photographer's name and the terms go into each photo, where picture editors look for them
const terms = photoTerms(c.press), credit = `Photo: ${c.press.photographer}`;
const byPhotographer = new Set([...c.press.photos, ...c.members.members].map(p => p.photo));
const text = (name, words, list) => `<${name}><rdf:${list}><rdf:li${list === 'Alt' ? ' xml:lang="x-default"' : ''}>${esc(words)}</rdf:li></rdf:${list}></${name}>`;
const XMP = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" photoshop:Credit="${esc(credit)}">${
  text('dc:creator', c.press.photographer, 'Seq')}${text('dc:rights', `© ${c.press.photographer}`, 'Alt')}${text('xmpRights:UsageTerms', terms, 'Alt')}</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
const signed = (picture, file) => byPhotographer.has(file)
  ? picture.withExif({ IFD0: { Artist: c.press.photographer, Copyright: c.press.photographer } }).withXmp(XMP) : picture;

const logos = readdirSync(join(HERE, 'design/files')), names = downloadNames(forPress, logos);
async function makeDownload(file) {
  const name = names.get(file), png = name.endsWith('.png');
  const small = signed(sharp(read(file)).autoOrient().resize(LARGEST, LARGEST, { fit: 'inside', withoutEnlargement: true }), file);
  const { data, info } = await (png ? small.png() : small.jpeg({ quality: 90 })).toBuffer({ resolveWithObject: true });
  write(`files/${name}`, data);
  return [file, { href: `files/${name}`, name, data, width: info.width, height: info.height }];
}

const all = (files, make) => Promise.all([...new Set(files)].map(make)).then(pairs => new Map(pairs));
const [pictures, downloads] = await Promise.all([all(shown, makePicture), all(forPress.map(([file]) => file), makeDownload)]);

const path = file => read(file).toString().match(/<path.*?\/>/s)[0];
const symbols = readdirSync(join(HERE, 'design/icons')).map(f =>
  `<symbol id="i-${basename(f, '.svg')}" viewBox="0 0 24 24">${path(`design/icons/${f}`)}</symbol>`);
const sprite = `<svg class="sprite" aria-hidden="true"><symbol id="logo" viewBox="0 0 735.84 466.07">${path('design/logo.svg')}</symbol>${symbols.join('')}</svg>`;

// The press kit as a PDF. When it cannot be made, the PDF that is online stays
const PDF = 'myrr-press-kit.pdf';
let pdf;
try {
  pdf = (await makePdf(c, { sprite, url }, HERE)).data;
} catch (e) {
  problems.push(e instanceof TooLong
    ? `PDF of the press kit: ${e.message}. Make the biography, or the text of the album or a single, shorter`
    : `PDF of the press kit: ${e.message.split('\n')[0]}. Tell the person who takes care of the site`);
  pdf = await fromOnline(`files/${PDF}`, async a => Buffer.from(await a.arrayBuffer()));
}

// The ZIP: the pictures in folders, and the PDFs and the 2 text files at the top
const kit = Object.fromEntries([...downloads.values()].map(d => [zipPlace(d.name), d.data]));
for (const file of logos) {
  const data = kit[zipPlace(file)] = read(`design/files/${file}`);
  write(`files/${file}`, data);
}
if (pdf) {
  kit[PDF] = pdf;
  write(`files/${PDF}`, pdf);
}
if (c.press.techRider) {
  const name = 'myrr-tech-rider.pdf';
  write(`files/${name}`, kit[name] = read(c.press.techRider));
}
kit['myrr-biography-and-credits.txt'] = Buffer.from(`\ufeff${pressText(c, url)}`); // the mark at the start: old editors then show “ and ý correctly
kit['myrr-photo-credit.txt'] = Buffer.from(['MYRR press kit', '', terms, '', ...[...byPhotographer].map(f => zipPlace(downloads.get(f).name)), '', `Contact: ${c.contact.email}`, ''].join('\r\n'));
const zip = zipSync(kit, { level: 0 });
write('files/myrr-press-kit.zip', zip);

// Styles, scripts and small pictures get a mark in the address, so that a browser never mixes old and new files
const assets = {};
for (const file of ['site.css', 'home.css', 'epk.css', 'menu.js', 'home.js', 'epk.js', 'copy.js', 'smoke.js', 'links.js', 'hand.js', 'rot.js', 'contact-back.webp', 'contact-hand.webp', 'links-hand.webp', 'listen-header.webp', 'listen-background.webp', 'share.jpg', 'share-links.jpg', 'icon.svg', 'icon.png']) {
  const data = read(`design/${file}`);
  write(file, data);
  assets[file] = `${file}?v=${mark(data)}`;
}

const known = (map, file) => map.get(file) ?? (() => { throw new Error(`no picture was made for ${file}`); })();
const site = {
  url, hidden, shows, problems, waiting, day: today(),
  time: new Date().toLocaleString('en-GB', { timeZone: 'Europe/Athens', dateStyle: 'long', timeStyle: 'short' }),
  asset: file => assets[file] ?? (() => { throw new Error(`design/${file} is not in the list of files to publish`); })(),
  picture: file => known(pictures, file),
  download: file => known(downloads, file),
  zipSize: `${Math.round(zip.length / 1e6)} MB`,
  sprite, pdf: !!pdf,
};

for (const [file, make] of Object.entries({ 'index.html': home, 'epk.html': epk, 'privacy.html': privacy, 'status.html': status, '404.html': notFound, 'links.html': links, ...(c.album.privateLink && { 'listen.html': listen }) })) {
  const html = make(c, site);
  if (key && html.includes(key)) throw new Error(`${file} contains the key of Bandsintown`);
  write(file, html);
}
const good = JSON.stringify({ content: raw, shows });
if (key && good.includes(key)) throw new Error('last-good.json contains the key of Bandsintown');
write('last-good.json', good);
// For the workflow: after the publishing, a run with problems fails, so that GitHub sends an email
const report = [...problems, waiting].filter(Boolean);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `problems=${report.join(' | ').replace(/\s+/g, ' ')}\n`);
for (const p of report) console.log(`Problem: ${p}`);
if (!hidden) {
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${
    ['', 'epk', 'privacy'].map(p => `<url><loc>${url}${p}</loc></url>`).join('')}</urlset>\n`);
}
console.log(`Built for ${url}${hidden ? ' (hidden from search engines)' : ''}, press kit ${site.zipSize}, ${key ? `shows from Bandsintown: ${shows.length}` : 'no key: without shows'}`);
