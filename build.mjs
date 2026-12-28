// Makes the site in dist/ from content/, media/ and design/. Run: npm run build
// SITE_URL is the public address. The site is hidden from search engines until that address is myrrband.com.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';
import sharp from 'sharp';
import { load, today } from './content.mjs';
import { loadShows } from './shows.mjs';
import { epk, home, notFound, privacy } from './pages.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, 'dist');
const WIDTHS = [400, 800, 1200, 1800, 2800];
const LARGEST = 4500; // the long side of a photo for the press

const read = file => readFileSync(join(HERE, file));
const write = (file, data) => writeFileSync(join(DIST, file), data);
const mark = data => createHash('sha256').update(data).digest('hex').slice(0, 8);

const c = load(HERE);
const key = process.env.BANDSINTOWN_KEY;
if (!key && process.env.CI) throw new Error('the secret BANDSINTOWN_KEY is missing');
const shows = key ? await loadShows(key) : [];
const url = (process.env.SITE_URL || 'http://localhost:8080/').replace(/^http:\/\/(?!localhost)/, 'https://').replace(/\/*$/, '/');
const hidden = !['myrrband.com', 'www.myrrband.com'].includes(new URL(url).hostname);

rmSync(DIST, { recursive: true, force: true });
for (const folder of ['img', 'fonts', 'files']) mkdirSync(join(DIST, folder), { recursive: true });
cpSync(join(HERE, 'design/fonts'), join(DIST, 'fonts'), { recursive: true });

// Pictures for the pages: several widths as WebP. Pictures for the press: JPG or PNG without hidden data
const shown = ['design/first-wide.jpg', 'design/first-phone.jpg', 'design/contact.jpg', c.single.videoPicture, c.single.cover,
  c.album.cover, ...c.members.members.flatMap(m => [m.portrait, m.photo]), ...c.press.photos.map(p => p.photo)];
const forPress = [...c.press.photos.map(p => p.photo), ...c.members.members.map(m => m.photo), c.single.cover, c.album.cover];

async function makePicture(file) {
  const data = read(file);
  const { autoOrient } = await sharp(data).metadata();
  const name = `img/${basename(file, extname(file))}-${mark(data)}`;
  const widths = [...WIDTHS.filter(w => w < autoOrient.width), Math.min(autoOrient.width, WIDTHS.at(-1))];
  await Promise.all(widths.map(w => sharp(data).autoOrient().resize(w).webp({ quality: 74 }).toFile(join(DIST, `${name}-${w}.webp`))));
  const middle = widths[Math.min(2, widths.length - 1)];
  return [file, {
    src: `${name}-${middle}.webp`, srcset: widths.map(w => `${name}-${w}.webp ${w}w`).join(', '),
    width: autoOrient.width, height: autoOrient.height,
  }];
}

async function makeDownload(file) {
  const png = extname(file).toLowerCase() === '.png';
  const name = `${basename(file, extname(file))}.${png ? 'png' : 'jpg'}`;
  const small = sharp(read(file)).autoOrient().resize(LARGEST, LARGEST, { fit: 'inside', withoutEnlargement: true });
  const { data, info } = await (png ? small.png() : small.jpeg({ quality: 90 })).toBuffer({ resolveWithObject: true });
  write(`files/${name}`, data);
  return [file, { href: `files/${name}`, name, data, width: info.width, height: info.height }];
}

const all = (files, make) => Promise.all([...new Set(files)].map(make)).then(pairs => new Map(pairs));
const [pictures, downloads] = await Promise.all([all(shown, makePicture), all(forPress, makeDownload)]);

const kit = Object.fromEntries([...downloads.values()].map(d => [d.name, d.data]));
for (const file of readdirSync(join(HERE, 'design/files'))) {
  kit[file] = read(`design/files/${file}`);
  write(`files/${file}`, kit[file]);
}
const zip = zipSync(kit, { level: 0 });
write('files/myrr-press-kit.zip', zip);

// Styles, scripts and small pictures get a mark in the address, so that a browser never mixes old and new files
const assets = {};
for (const file of ['site.css', 'home.css', 'epk.css', 'home.js', 'epk.js', 'smoke.js', 'share.jpg', 'icon.svg', 'icon.png']) {
  const data = read(`design/${file}`);
  write(file, data);
  assets[file] = `${file}?v=${mark(data)}`;
}

const path = file => read(file).toString().match(/<path.*?\/>/s)[0];
const symbols = readdirSync(join(HERE, 'design/icons')).map(f =>
  `<symbol id="i-${basename(f, '.svg')}" viewBox="0 0 24 24">${path(`design/icons/${f}`)}</symbol>`);

const known = (map, file) => map.get(file) ?? (() => { throw new Error(`no picture was made for ${file}`); })();
const site = {
  url, hidden, shows, day: today(),
  asset: file => assets[file],
  picture: file => known(pictures, file),
  download: file => known(downloads, file),
  zipSize: `${Math.round(zip.length / 1e6)} MB`,
  sprite: `<svg class="sprite" aria-hidden="true"><symbol id="logo" viewBox="0 0 735.84 466.07">${path('design/logo.svg')}</symbol>${symbols.join('')}</svg>`,
};

for (const [file, make] of Object.entries({ 'index.html': home, 'epk.html': epk, 'privacy.html': privacy, '404.html': notFound })) {
  const html = make(c, site);
  if (key && html.includes(key)) throw new Error(`${file} contains the key of Bandsintown`);
  write(file, html);
}
if (!hidden) {
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${
    ['', 'epk', 'privacy'].map(p => `<url><loc>${url}${p}</loc></url>`).join('')}</urlset>\n`);
}
console.log(`Built for ${url}${hidden ? ' (hidden from search engines)' : ''}, press kit ${site.zipSize}, ${key ? `shows from Bandsintown: ${shows.length}` : 'no key: without shows'}`);
