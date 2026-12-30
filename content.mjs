// Reads and checks the content that the band edits. A part with a mistake keeps its last good version, and the status page
// shows the mistake.
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

export const SERVICES = {
  Spotify: 'spotify', 'Apple Music': 'applemusic', Bandcamp: 'bandcamp', Deezer: 'deezer', Tidal: 'tidal',
  YouTube: 'youtube', Instagram: 'instagram', Facebook: 'facebook', TikTok: 'tiktok',
};

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = text => String(text).replace(/[&<>"']/g, c => entities[c]);

/** An empty line starts a new paragraph. */
export const paragraphs = text => text.split(/\r?\n\s*\r?\n/).map(p => p.trim()).filter(Boolean);

/** '2027-03-12' becomes '12 March 2027'. */
export const longDate = day => new Date(`${day}T00:00:00Z`)
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** The date in Athens, as '2027-03-12'. */
export const today = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: 'Europe/Athens' });

/** Shows from today on, the first one first. A show stays on the site on its own day. */
export const upcoming = (shows, day) =>
  shows.filter(s => s.date >= day).sort((a, b) => a.date.localeCompare(b.date));

/** The widths in which a picture is saved, each one 1 time: never wider than the picture itself. */
export function pictureWidths(width) {
  const widths = [400, 800, 1200, 1800, 2800];
  return [...new Set([...widths.filter(w => w < width), Math.min(width, widths.at(-1))])];
}

/** 'Drink from the Cup of Ruin' becomes 'drink-from-the-cup-of-ruin'. */
const slug = words => words.normalize('NFKD').replace(/[\u0300-\u036f’']/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The singles that the press kit shows. The second one can be off. */
export const singles = c => (c.second.show ? [c.single, c.second] : [c.single]);
/** The singles on the home page: the second one comes when it has a video. */
export const homeSingles = c => singles(c).filter(s => s.video);
/** The releases on the page with all links, the newest first. The second single comes when it has a video or a link. The album
 *  is not here before its release. */
export const linkReleases = c => singles(c).filter(s => s === c.single || s.video || s.links.length).reverse();
/** What a record is: on the press kit page, in the PDF and in the text file. */
export const recordLabel = (c, record) =>
  (record === c.album ? 'Debut album' : record === c.single ? 'Debut single' : record.kind === 'Lyric video' ? 'Lyric video' : 'Second single');

const releaseFact = record => record.facts.find(f => /^release/i.test(f.name));
/** The release for the line below a title: '10 December 2026' or 'date to be announced'. */
export const releaseWords = record => (releaseFact(record)?.text.split(',')[0] ?? 'date to be announced').replace(/^Date/, 'date');
/** The facts of a record, always with the release. */
export const factsWithRelease = record => (releaseFact(record) ? record.facts : [{ name: 'Release', text: 'Date to be announced' }, ...record.facts]);

/** The pictures for the press, each with the start of its file name: [['media/a.jpg', 'myrr-member-bass-person-a']].
 *  `upright(file)` tells if a photo is higher than wide. */
export function pressPictures(c, upright) {
  const count = { portrait: 0, landscape: 0 }, name = (...parts) => ['myrr', ...parts.map(slug)].filter(Boolean).join('-');
  return [
    ...[...new Set(c.press.photos.map(p => p.photo))].map(file => {
      const kind = upright(file) ? 'portrait' : 'landscape';
      return [file, name('band-photo', kind, String(++count[kind]))];
    }),
    ...c.members.members.map(m => [m.photo, name('member', m.role, m.name)]),
    ...[...singles(c), c.album].filter(record => record.cover).map(record => [record.cover, name('cover', record.title)]),
  ];
}

/** The full name of each picture for the press, always JPG or PNG. 2 pictures never get the same name: the second one gets -2.
 *  `taken` has the names that other files use. */
export function downloadNames(pictures, taken = []) {
  const used = new Set(taken.map(name => name.toLowerCase())), names = new Map();
  for (const [file, start] of pictures) {
    if (names.has(file)) continue;
    const end = extname(file).toLowerCase() === '.png' ? '.png' : '.jpg';
    let name = start + end;
    for (let i = 2; used.has(name.toLowerCase()); i++) name = `${start}-${i}${end}`;
    used.add(name.toLowerCase());
    names.set(file, name);
  }
  return names;
}

/** The place of a picture or logo in the ZIP: 'myrr-cover-a.jpg' becomes 'covers/myrr-cover-a.jpg'. */
export const zipPlace = name =>
  `${{ 'band-photo': 'band-photos', member: 'portraits', cover: 'covers', logo: 'logos' }[name.match(/^myrr-(band-photo|member|cover|logo)[-.]/)[1]]}/${name}`;

export function youtubeId(url) {
  const id = url.match(/^https:\/\/(?:youtu\.be\/|(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})(?![\w-])/)?.[1];
  if (!id) throw new Error(`not a link to a YouTube video: ${url}`);
  return id;
}

/** Members with the same role together: [['Vocals', ['A']], ['Guitars', ['B', 'C']]]. */
export function lineup(members) {
  const order = ['Vocals', 'Guitars', 'Bass', 'Drums'];
  const place = role => (order.indexOf(role) + 1) || order.length + 1;
  const roles = new Map();
  for (const m of members) roles.set(m.role, [...(roles.get(m.role) ?? []), m.name]);
  return [...roles].sort(([a], [b]) => place(a) - place(b));
}

/** The 2 lists of facts about the band: on the press kit page, in the PDF and in the text file. */
export const bandFacts = ({ biography: b, members }) => [
  [{ name: 'From', text: b.from }, { name: 'Genre', text: b.genre }, { name: 'For fans of', text: b.fansOf }, { name: 'Label', text: b.label }],
  lineup(members.members).map(([name, people]) => ({ name, text: people.join(', ') })),
];

// Each check gets a value and the place of the value for the message, and returns the clean value.
const text = (v, at) => {
  if (typeof v !== 'string' || !v.trim()) throw new Error(`${at} is empty`);
  return v.trim();
};
const optional = check => (v, at) => (v == null || v === '' ? '' : check(v, at));
const link = (v, at) => {
  const url = text(v, at);
  if (!/^https:\/\/[^\s/]+\.[^\s]+$/.test(url)) throw new Error(`${at} must be a link that starts with https://`);
  return url;
};
const email = (v, at) => {
  const address = text(v, at);
  if (!/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(address)) throw new Error(`${at} is not an email address`);
  return address;
};
const date = (v, at) => {
  const day = text(v, at);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || new Date(`${day}T00:00:00Z`).toJSON()?.slice(0, 10) !== day) throw new Error(`${at} is not a date`);
  return day;
};
const video = (v, at) => {
  const url = link(v, at);
  try { youtubeId(url); } catch (e) { throw new Error(`${at} is ${e.message}`); }
  return url;
};
const service = (v, at) => {
  if (!SERVICES[v]) throw new Error(`${at} is not a known service`);
  return v;
};
const kind = (v, at) => {
  if (!['Single', 'Lyric video'].includes(v)) throw new Error(`${at} is not “Single” or “Lyric video”`);
  return v;
};
const yes = v => v === true;
const notOff = v => v !== false; // on, also when the editor saved nothing
/** 1 of the words of a list in the editor. Without a word, it is the first one. */
const choice = (...words) => (v, at) => {
  if (v == null || v === '') return words[0];
  if (!words.includes(v)) throw new Error(`${at} is not in the list of the editor`);
  return v;
};
const list = (check, min = 0) => (v, at) => {
  const items = v ?? [];
  if (!Array.isArray(items)) throw new Error(`${at} is not a list`);
  if (items.length < min) throw new Error(`${at} is empty`);
  return items.map((item, i) => check(item, `${at} ${i + 1}`));
};
// The words for a field in a message, as the editor names it
const LABELS = {
  home: 'Text on the home page', press: 'Text in the press kit', short: 'Short text in the PDF', url: 'Link', fansOf: 'For fans of', label: 'Record label',
  videoPicture: 'Picture of the video', coverDescription: 'What the cover shows', portrait: 'Portrait on the home page',
  photo: 'Photo', photographerLink: 'Link to the photographer', photos: 'Band photos', articles: 'Articles about the band',
  description: 'What the photo shows', email: 'Email address', streaming: 'Music services', credits: 'Full credits',
  link: 'Link to Bandcamp', note: 'Small text', techRider: 'Tech rider',
};
const capital = word => word[0].toUpperCase() + word.slice(1);
const fields = checks => (v, at) => {
  if (!v || typeof v !== 'object') throw new Error(`${at} is empty`);
  return Object.fromEntries(Object.entries(checks).map(([name, check]) => [name, check(v[name], `${at}, ${LABELS[name] ?? capital(name)}`)]));
};

const links = list(fields({ service, url: link }));
const details = list(fields({ name: text, text }));
export const checkShow = fields({ date, venue: text, city: text, tickets: optional(link) });
export const checkShows = list(checkShow);

/** The icons for the buttons on the page with all links, as the editor names them, with their files in design/icons. */
export const ICONS = { Automatic: '', 'No icon': '', Article: 'article', Calendar: 'shows', Globe: 'site', Link: 'link', Merch: 'merch', Music: 'music', Star: 'star', Ticket: 'ticket', Video: 'video' };
const button = (v, at) => {
  const b = fields({ text, note: optional(text), opens: choice('Own link', 'Shows', 'Merch', 'Main site', 'Press kit'), url: optional(link), icon: choice(...Object.keys(ICONS)), style: choice('Glass', 'Red', 'Outline', 'Light'), show: notOff })(v, at);
  if (b.opens === 'Own link' && !b.url) throw new Error(`${at}, Link is empty`);
  return b;
};
// The parts of the page with all links
const PARTS = {
  releases: fields({ show: notOff }),
  group: fields({ show: notOff, heading: optional(text), layout: choice('Full width', '2 side by side'), buttons: list(button) }),
  icons: fields({ show: notOff }),
};
const part = (v, at) => {
  if (!Object.hasOwn(PARTS, v?.part)) throw new Error(`${at} is not a known part`);
  return { part: v.part, ...PARTS[v.part](v, at) };
};

/** The checks of each content file. They add each picture and PDF, with its place, to `files`. */
function checksFor(folder, files) {
  const stored = (form, what, word) => (v, at) => {
    const path = normalize(text(v, at)).replaceAll('\\', '/');
    if (!form.test(path)) throw new Error(`${at} is not ${what}`);
    if (!existsSync(join(folder, path))) throw new Error(`${at}: the ${word} ${path} does not exist`);
    files.push({ file: path.slice(1), at, word });
    return path.slice(1);
  };
  const picture = stored(/^\/media\/.+\.(jpe?g|png|webp)$/i, 'a picture (JPG, PNG or WebP) from the media folder', 'picture');
  const pdf = stored(/^\/documents\/.+\.pdf$/i, 'a PDF from the documents folder', 'file');
  return {
    biography: { home: text, press: text, from: text, genre: text, fansOf: text, label: text },
    single: { title: text, video, videoPicture: picture, cover: picture, home: optional(text), press: text, short: optional(text), links, facts: details, credits: details },
    second: { show: yes, kind: optional(kind), title: optional(text), video: optional(video), videoPicture: optional(picture), cover: optional(picture), home: optional(text), press: optional(text), short: optional(text), links, facts: details, credits: details },
    album: { title: text, cover: picture, coverDescription: optional(text), press: text, short: optional(text), links, tracks: list(text), facts: details, credits: details, privateLink: yes },
    members: { members: list(fields({ name: text, role: text, portrait: picture, photo: picture }), 1) },
    press: { photographer: text, photographerLink: optional(link), photos: list(fields({ photo: picture, name: text, description: text }), 1), articles: list(fields({ title: text, url: link, note: optional(text) })), techRider: optional(pdf) },
    contact: { email, links, streaming: links },
    merch: { show: yes, text: optional(text), link, products: list(fields({ name: text, picture, note: optional(text), url: optional(link) })) },
    links: { shape: choice('Rounded', 'Square', 'Pill'), parts: list(part) },
  };
}

// The name of a part in a message, as the editor names it
const partName = name => ({ second: 'Second single', links: 'Links page' })[name] ?? capital(name);
function checkPart(name, value, folder, files = []) {
  const part = fields(checksFor(folder, files)[name])(value, partName(name));
  if (name === 'second' && part.show && !part.title) throw new Error('Second single, Title is empty');
  if (name === 'second' && part.show && part.video && !part.videoPicture) throw new Error('Second single, Picture of the video is empty');
  return part;
}
export const check = (raw, folder) => Object.fromEntries(CONTENT_FILES.map(name => [name, checkPart(name, raw[name], folder)]));

export const CONTENT_FILES = ['biography', 'single', 'second', 'album', 'members', 'press', 'contact', 'merch', 'links'];

/** The checked content `c`, the same content as written (`raw`), and the problems. `last` gives the content that is online: a
 *  part with a mistake comes from there. Without it, a mistake stops the build. `readable(file)` tells if a picture or PDF can be opened. */
export async function load(folder, last, readable = async () => true) {
  const c = {}, raw = {}, problems = [];
  const checked = async name => {
    const files = [], part = checkPart(name, raw[name], folder, files);
    for (const { file, at, word } of files) if (!await readable(file)) throw new Error(`${at}: the ${word} /${file} is damaged. Upload it again`);
    return part;
  };
  for (const name of CONTENT_FILES) {
    try {
      try {
        raw[name] = JSON.parse(readFileSync(join(folder, 'content', `${name}.json`), 'utf8'));
      } catch { throw new Error(`${partName(name)}: the file content/${name}.json is missing or damaged`); }
      c[name] = await checked(name);
    } catch (mistake) {
      raw[name] = (await last())?.[name];
      if (!raw[name]) throw mistake;
      c[name] = await checked(name);
      problems.push(mistake.message);
    }
  }
  return { c, raw, problems };
}
