import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CONTENT_FILES, ICONS, check, checkShows, downloadNames, esc, lineup, load, longDate, paragraphs, pictureWidths, pressPictures, releaseWords, today, upcoming, youtubeId, zipPlace } from './content.mjs';
import { epk, home, links, listen, notFound, opening, photoTerms, pressText, privacy, sectionTexts, status } from './pages.mjs';
import { capitals, qrCode } from './qr.mjs';
import { sheet, withoutLabel } from './sheet.mjs';
import { BANDSINTOWN, loadShows, toShows } from './shows.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
// Pictures of its own: the band can delete each picture in media/
const HERE = mkdtempSync(join(tmpdir(), 'site-'));
mkdirSync(join(HERE, 'media'));
mkdirSync(join(HERE, 'content'));
for (const name of ['photo', 'portrait-a']) writeFileSync(join(HERE, `media/${name}.jpg`), '');
after(() => rmSync(HERE, { recursive: true }));
const VIDEO = 'https://youtu.be/abcdefghijk';
const PICTURE = '/media/photo.jpg';

const example = () => ({
  biography: { home: 'Home text.', press: 'Press text.\n\nSecond part.', from: 'Athens, Greece', genre: 'Metal', fansOf: 'Band A', label: 'Independent' },
  single: { title: 'Song', video: VIDEO, videoPicture: PICTURE, cover: PICTURE, home: 'About.', press: 'About.', links: [{ service: 'Spotify', url: 'https://example.com/song' }], facts: [], credits: [] },
  second: { show: false },
  album: { title: 'Secret Album', cover: PICTURE, press: 'Album text.', tracks: ['Track one'], facts: [], credits: [], privateLink: true },
  members: { members: [{ name: 'Person A', role: 'Bass', portrait: PICTURE, photo: PICTURE }] },
  press: { photographer: 'Person P', photos: [{ photo: PICTURE, name: 'Photo', description: 'A photo' }], articles: [] },
  contact: { email: 'band@example.com', links: [], streaming: [{ service: 'Spotify', url: 'https://example.com/band' }] },
  merch: { show: true, text: 'Merch text.', link: 'https://example.com/shop', products: [{ name: 'Shirt', picture: PICTURE, note: 'Coming soon' }] },
  links: { parts: [{ part: 'releases' }, { part: 'group', buttons: [{ text: 'Shows and tickets', opens: 'Shows' }, { text: 'Merch', opens: 'Merch' }, { text: 'Visit our site', opens: 'Main site' }] }, { part: 'icons' }] },
});
const site = {
  url: 'https://example.com/test/', hidden: true, day: '2027-03-12', zipSize: '1 MB', sprite: '', shows: [], problems: [], time: '12 March 2027 at 10:00',
  asset: f => f, picture: () => ({ name: 'a', src: 'a.webp', srcset: 'a.webp 1w', large: 'a-large.webp', width: 3, height: 2 }),
  download: () => ({ href: 'files/a.jpg', width: 3, height: 2 }),
};
const changed = change => { const raw = example(); change(raw); return raw; };
const fails = (change, message) => assert.throws(() => check(changed(change), HERE), message);
const show = (date, more) => ({ date, venue: 'Venue', city: 'City', ...more });

test('small functions', () => {
  assert.equal(esc(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
  assert.deepEqual(paragraphs('One.\nStill one.\r\n\r\nTwo.\n\n\n'), ['One.\nStill one.', 'Two.']);
  assert.equal(longDate('2027-03-02'), '2 March 2027');
  assert.equal(today(new Date('2027-03-01T22:30:00Z')), '2027-03-02'); // after midnight in Athens
});

test('a picture is saved 1 time in each width, and never larger than it is', () => {
  assert.deepEqual(pictureWidths(300), [300]);
  assert.deepEqual(pictureWidths(800), [400, 800]);
  assert.deepEqual(pictureWidths(1400), [400, 800, 1200, 1400]);
  for (const width of [2800, 7008]) assert.deepEqual(pictureWidths(width), [400, 800, 1200, 1800, 2800]);
});

test('2 pictures for the press never get the same name', () => {
  const names = pictures => [...downloadNames(pictures, ['logo.png']).values()];
  assert.deepEqual(names([['media/1.jpg', 'a'], ['media/2.PNG', 'b'], ['media/1.jpg', 'c']]), ['a.jpg', 'b.png']);
  assert.deepEqual(names([['media/1.jpg', 'a'], ['media/2.webp', 'A'], ['media/3.jpeg', 'a'], ['media/4.png', 'logo']]), ['a.jpg', 'A-2.jpg', 'a-3.jpg', 'logo-2.png']);
});

test('the pictures for the press have names that say what they show', () => {
  const photo = file => ({ photo: file });
  const c = {
    press: { photos: [photo('1'), photo('2'), photo('2'), photo('3'), photo('4')] },
    members: { members: [{ photo: '5', role: 'Bass', name: 'José O’Neil' }, { photo: '6', role: 'Vocals, guitars', name: 'Άννα' }] },
    single: { cover: '7', title: 'For a Ghost' }, second: { show: false, cover: '9', title: 'Off' }, album: { cover: '8', title: ' What? “Yes”!' },
  };
  assert.deepEqual(pressPictures(c, file => file === '2').map(([, name]) => name), ['myrr-band-photo-landscape-1', 'myrr-band-photo-portrait-1',
    'myrr-band-photo-landscape-2', 'myrr-band-photo-landscape-3', 'myrr-member-bass-jose-oneil', 'myrr-member-vocals-guitars', 'myrr-cover-for-a-ghost', 'myrr-cover-what-yes']);
});

test('the text file for the press has all texts of the press kit', () => {
  const c = check(example(), HERE), words = pressText(c, site.url);
  for (const part of ['https://example.com/test/epk', 'Second part.', 'Bass: Person A', '“Song”', VIDEO, 'Secret Album', '1. Track one', photoTerms(c.press), 'band@example.com', 'Spotify: https://example.com/band']) assert.ok(words.includes(part), part);
  assert.doesNotMatch(words, /undefined|[^\r]\n/);
});

test('no names are below the band photo, in the PDF and on the press kit page', () => {
  const c = check(example(), HERE);
  assert.match(pdf(c), /<\/header>\s*<main>/);
  assert.doesNotMatch(epk(c, site), /<figcaption/);
});

test('the ZIP has a folder for each kind of picture', () => {
  assert.deepEqual(['myrr-band-photo-portrait-1.jpg', 'myrr-member-bass-person-a.jpg', 'myrr-cover-logo-2.png', 'myrr-logo-black.svg'].map(zipPlace),
    ['band-photos/myrr-band-photo-portrait-1.jpg', 'portraits/myrr-member-bass-person-a.jpg', 'covers/myrr-cover-logo-2.png', 'logos/myrr-logo-black.svg']);
  // A Greek title has no letters for a file name
  const greek = { press: { photos: [] }, members: { members: [{ photo: '1', role: 'Φωνή', name: 'Άννα' }] }, single: { cover: '2', title: 'Σκιά' }, second: { show: false }, album: { cover: '3', title: 'Φως' } };
  assert.deepEqual([...downloadNames(pressPictures(greek, () => false)).values()].map(zipPlace), ['portraits/myrr-member.jpg', 'covers/myrr-cover.jpg', 'covers/myrr-cover-2.jpg']);
});

test('each section of the press kit has a copy button beside its title, but not the photos', () => {
  const c = check(changed(r => {
    r.press.articles = [{ title: 'Article "A"', url: 'https://example.com/a', note: 'In Greek' }, { title: 'Article B', url: 'https://example.com/b' }];
    r.album.credits = [{ name: 'Mixing', text: 'Person M' }];
    r.second = { show: true, title: 'Next' };
  }), HERE);
  const html = epk(c, site);
  assert.deepEqual([...html.matchAll(/<div class="title"><h\d>(.*?)<\/h\d><button[^>]*data-copy="([^"]+)"/g)].map(m => m[1]),
    ['MYRR press kit', 'Debut album: “Secret Album”', 'Debut single: “Song”', 'Second single: “Next”', 'Press', 'Contact']);
  assert.equal(html.match(/data-copy=/g).length, 7);
  assert.match(html, /<h2>Photos and logos<\/h2>/);
  assert.match(html, /<\/dl>\s*<\/div>\s*<button[^>]*data-copy="From: [^>]*aria-label="Copy the facts"/); // the facts have no title: the button is below them
  const texts = sectionTexts(c);
  assert.equal(texts.biography, 'Press text.\n\nSecond part.');
  assert.equal(texts.album, 'Album text.\n\n1. Track one\n\nMixing: Person M');
  assert.equal(texts.second, 'Release: Date to be announced');
  assert.equal(texts.press, 'Article "A"\nIn Greek\nhttps://example.com/a\n\nArticle B\nhttps://example.com/b');
});

test('the track listing is above the full credits, and both start closed', () => {
  const html = epk(check(changed(r => { r.album.credits = [{ name: 'Mixing', text: 'Person M' }]; }), HERE), site);
  assert.match(html, /<details><summary>Track listing<\/summary>[^]*Track one[^]*<details><summary>Full credits/);
  assert.doesNotMatch(readFileSync(join(ROOT, 'design/epk.js'), 'utf8'), /\.open = true/);
  assert.doesNotMatch(epk(check(changed(r => { r.album.tracks = []; }), HERE), site), /Track listing/);
});

test('each picture of the press kit opens large, also the logos', () => {
  const html = epk(check(example(), HERE), site);
  assert.equal(html.match(/<a class="zoom" href="a-large\.webp"/g).length, html.match(/<img /g).length);
  assert.equal(html.match(/<a class="zoom" href="files\/myrr-logo-(white|black)\.png"/g).length, 2);
});

test('only the first sentence of the biography is large, and no word changes', () => {
  const large = text => opening(text).match(/<span class="opening">(.*?)<\/span>(?=\s|<\/p>)/)?.[1];
  assert.equal(large('A band from No. 5 street. They play.\n\nMore.'), 'A band from No. 5 street.');
  assert.equal(large('One sentence.\n\nMore. Text.'), 'One sentence.');
  assert.equal(large('No full stop'), undefined);
  const text = 'A dark / slow band. They play.';
  assert.match(opening(text), /<span class="keep">dark \/<\/span> slow/);
  assert.equal(opening(text).replace(/<[^>]+>/g, ''), text);
});

const withSecond = (more, contact = {}) => check(changed(r => { r.second = { show: true, kind: 'Single', title: 'Next <b> song', ...more }; Object.assign(r.contact, contact); }), HERE);
const pdf = c => sheet(c, { sprite: '', url: site.url, codes: { links: '', kit: '' }, covers: new Map([['media/photo.jpg', 'cover-1.jpg']]) });

test('each video on the home page has the 8 pictures of its rotten frame, and the script for them comes before its caller', () => {
  const both = home(withSecond({ video: VIDEO, videoPicture: PICTURE }), { ...site, picture: f => ({ ...site.picture(), name: f }) });
  assert.equal(both.match(/data-rot="design\/video-frame-rot-1\.webp (\S+ ){6}design\/video-frame-rot-8\.webp"/g).length, 2);
  assert.match(both, /src="rot\.js"[^]*src="home\.js"/);
});

test('the second single: hidden when it is off, and on the home page when it has a video', () => {
  const off = check(changed(r => { r.second = { show: false, title: 'Hidden song', video: VIDEO }; }), HERE);
  for (const words of [home(off, site), epk(off, site), pressText(off, site.url), pdf(off)]) assert.doesNotMatch(words, /Hidden song|Second single/i);
  const on = withSecond();
  assert.match(epk(on, site), /Second single: “Next &lt;b&gt; song”[^]*Temporary artwork[^]*Date to be announced/);
  assert.match(pressText(on, site.url), /SECOND SINGLE: “Next <b> song”/);
  assert.doesNotMatch(epk(on, site) + pressText(on, site.url) + pdf(on), /undefined/);
  assert.ok(!home(on, site).includes('Next &lt;'));
  assert.ok(!pressPictures(on, () => false).some(([, name]) => name.includes('next'))); // the temporary cover is not for the press
  const ready = withSecond({ kind: 'Lyric video', cover: '/media/portrait-a.jpg', video: VIDEO, videoPicture: PICTURE, home: 'About the next.', facts: [{ name: 'Released', text: '1 May 2027' }] });
  assert.match(epk(ready, site), /Lyric video: “/);
  assert.doesNotMatch(epk(ready, site), /Temporary artwork/);
  assert.ok(pressPictures(ready, () => false).some(([, name]) => name === 'myrr-cover-next-b-song'));
  assert.match(home(ready, site), /class="single" id="music"[^]*class="single" id="second" aria-label="Next &lt;b&gt; song"[^]*lyric video"[^]*<p>About the next\.[^]*id="merch"/);
  assert.doesNotMatch(home(ready, site), /undefined/);
  fails(r => { r.second = { show: true, title: 'A', video: VIDEO }; }, /Second single, Picture of the video is empty/);
  fails(r => { r.second = { show: true }; }, /Second single, Title is empty/);
  fails(r => { r.second = { show: true, title: 'A', kind: 'Other' }; }, /Second single, Kind is not/);
});

test('the short texts are only in the PDF, and a single needs no text on the home page', () => {
  const c = check(changed(r => {
    Object.assign(r.single, { home: '', press: 'Long song text.', short: 'Short song text.' });
    Object.assign(r.album, { press: 'Long album text.', short: 'Short album text.' });
    r.second = { show: true, title: 'Next', press: 'Long next text.', short: 'Short next text.' };
  }), HERE);
  for (const name of ['song', 'album', 'next']) {
    assert.ok(pdf(c).includes(`Short ${name} text.`) && !pdf(c).includes(`Long ${name} text.`));
    assert.ok(epk(c, site).includes(`Long ${name} text.`) && !epk(c, site).includes(`Short ${name} text.`));
  }
  assert.match(pdf(check(example(), HERE)), /<p>Album text\.<\/p>/); // without a short text
  assert.match(home(c, site), /<div class="words">\s*<div class="icons named">/);
});

test('only the PDF leaves out "MYRR’s debut album," before the title', () => {
  const text = 'MYRR’s debut album, “Secret, Album”, tells a story. MYRR’s debut album, “B”, ends.';
  assert.equal(withoutLabel(text), '“Secret, Album” tells a story. MYRR’s debut album, “B”, ends.');
  assert.equal(withoutLabel('MYRR\'s debut album, "A", tells.'), '"A" tells.');
  for (const other of ['', 'Our first album, “A”, tells.', 'MYRR’s debut album tells.']) assert.equal(withoutLabel(other), other);
  const c = check(changed(r => { r.album.press = text; }), HERE);
  assert.ok(pdf(c).includes('<p>“Secret, Album” tells') && epk(c, site).includes('MYRR’s debut album, “Secret, Album”, tells'));
});

test('the PDF: 1 single has the full width, 2 singles have half the width each', () => {
  const one = pdf(check(example(), HERE)), two = pdf(withSecond());
  assert.match(one, /Debut album, date to be announced/);
  assert.match(one, /class="offer"/);
  assert.ok(one.includes(`href="${site.url}files/myrr-press-kit.zip"`) && one.includes(`href="${site.url}epk"`));
  assert.doesNotMatch(one, /class="half"|Photo: Person P|undefined/);
  assert.match(two, /class="half"[^]*Debut single[^]*Second single, date to be announced/);
  assert.doesNotMatch(pdf(check(changed(r => { r.album.privateLink = false; }), HERE)), /class="offer"/);
  assert.ok(!epk(check(example(), HERE), site).includes('press-kit.pdf'));
  assert.ok(epk(check(example(), HERE), { ...site, pdf: true }).includes('files/myrr-press-kit.pdf'));
});

test('the downloads are in 1 section, and the tech rider waits for its file', () => {
  const part = raw => epk(check(raw, HERE), { ...site, pdf: true }).match(/<section id="resources">[^]*?<\/section>/)[0];
  const files = html => [...html.matchAll(/href="([^"]+)" download/g)].map(m => m[1]);
  assert.deepEqual(files(part(example())), ['files/myrr-press-kit.zip', 'files/myrr-press-kit.pdf']);
  assert.match(part(example()), /<button class="btn" type="button" disabled[^]*Tech rider: coming soon/);
  mkdirSync(join(HERE, 'documents'), { recursive: true });
  writeFileSync(join(HERE, 'documents/rider.pdf'), '%PDF-');
  const ready = part(changed(r => { r.press.techRider = '/documents/rider.pdf'; }));
  assert.equal(files(ready)[2], 'files/myrr-tech-rider.pdf');
  assert.doesNotMatch(ready, /disabled|coming soon/);
  fails(r => { r.press.techRider = '/media/photo.jpg'; }, /Press, Tech rider is not a PDF/);
  fails(r => { r.press.techRider = '/documents/missing.pdf'; }, /Press, Tech rider: the file .* does not exist/);
});

test('the links of the album are below its cover', () => {
  const html = epk(check(changed(r => { r.album.links = [{ service: 'Tidal', url: 'https://example.com/album' }]; }), HERE), site);
  assert.match(html, /id="album"[^]*<div class="icons named"><a href="https:\/\/example\.com\/album"/);
});

test('the release in the line below a title', () => {
  const words = text => releaseWords({ facts: text ? [{ name: 'Release', text }] : [] });
  assert.equal(words('Date to be announced, on CD and streaming'), 'date to be announced');
  assert.equal(words('March 2027'), 'March 2027');
  assert.equal(words(), 'date to be announced');
});

test('copy and download are icons with a name for screen readers', () => {
  const c = check(example(), HERE);
  for (const html of [home(c, site), epk(c, site)]) {
    assert.match(html, /<button class="tool" type="button" data-copy="band@example\.com" aria-label="Copy the email address"/);
    assert.doesNotMatch(html, />(Download|Copy)\b[^<]*<(?!\/h2>)/); // the title “Download resources” and the menu link “Downloads” are not buttons
    for (const [link] of html.matchAll(/<a [^>]*\bdownload\b[^>]*>/g)) assert.match(link, /aria-label="Download /);
  }
});

test('YouTube links', () => {
  for (const url of [VIDEO, `${VIDEO}?si=x`, 'https://www.youtube.com/watch?v=abcdefghijk&t=5', 'https://youtube.com/watch?a=1&v=abcdefghijk', 'https://www.youtube.com/shorts/abcdefghijk'])
    assert.equal(youtubeId(url), 'abcdefghijk');
  for (const url of ['https://www.youtube.com/@band', 'https://example.com/watch?v=abcdefghijk', 'https://youtu.be/abc'])
    assert.throws(() => youtubeId(url));
});

test('shows: past ones go, today stays, the first one first', () => {
  const shows = [show('2027-05-01'), show('2027-03-11'), show('2027-03-12')];
  assert.deepEqual(upcoming(shows, '2027-03-12').map(s => s.date), ['2027-03-12', '2027-05-01']);
});

test('the lineup groups the roles, and unknown roles come last', () => {
  assert.deepEqual(lineup([{ name: 'A', role: 'Keys' }, { name: 'B', role: 'Guitars' }, { name: 'C', role: 'Vocals' }, { name: 'D', role: 'Guitars' }]),
    [['Vocals', ['C']], ['Guitars', ['B', 'D']], ['Keys', ['A']]]);
});

test('a mistake in the editor is found, with its place', () => {
  fails(r => { r.single.title = ' '; }, /Single, Title is empty/);
  fails(r => { delete r.contact.email; }, /Contact, Email address is empty/);
  fails(r => { r.contact.email = 'band'; }, /not an email address/);
  assert.throws(() => checkShows([show('2027-02-30')], 'shows'), /shows 1, Date is not a date/);
  assert.throws(() => checkShows([show('2027-03-12', { tickets: 'www.example.com' })], 'shows'), /Tickets must be a link/);
  fails(r => { r.single.links[0].url = 'javascript:alert(1)'; }, /must be a link/);
  fails(r => { r.single.links[0].service = 'Other'; }, /not a known service/);
  fails(r => { r.single.video = 'https://example.com/v'; }, /Video is not a link to a YouTube video/);
  fails(r => { r.album.cover = '/media/missing.jpg'; }, /does not exist/);
  fails(r => { r.album.cover = '/media/../package.json'; }, /not a picture/);
  fails(r => { r.members.members = []; }, /Members, Members is empty/);
});

test('a part with a mistake keeps the version that is online, the other parts are new', async () => {
  const save = raw => { for (const name of CONTENT_FILES) writeFileSync(join(HERE, `content/${name}.json`), JSON.stringify(raw[name])); };
  const never = () => assert.fail('the version that is online is not necessary');
  save(example());
  assert.deepEqual((await load(HERE, never)).problems, []);
  save(changed(r => { r.contact.email = 'band'; r.single.title = 'New song'; }));
  const { c, raw, problems } = await load(HERE, async () => example());
  assert.equal(c.contact.email, 'band@example.com');
  assert.equal(raw.contact.email, 'band@example.com');
  assert.equal(c.single.title, 'New song');
  assert.deepEqual(problems, ['Contact, Email address is not an email address']);
  await assert.rejects(load(HERE, async () => null), /not an email address/);
  writeFileSync(join(HERE, 'content/album.json'), '{');
  const damaged = await load(HERE, async () => example());
  assert.equal(damaged.c.album.title, 'Secret Album');
  assert.ok(damaged.problems.includes('Album: the file content/album.json is missing or damaged'));
});

test('a part with a damaged picture keeps the version that is online', async () => {
  const raw = changed(r => { r.album.cover = '/media/portrait-a.jpg'; });
  for (const name of CONTENT_FILES) writeFileSync(join(HERE, `content/${name}.json`), JSON.stringify(raw[name]));
  const readable = async file => file !== 'media/portrait-a.jpg';
  const { c, problems } = await load(HERE, async () => example(), readable);
  assert.equal(c.album.cover, 'media/photo.jpg');
  assert.deepEqual(problems, ['Album, Cover: the picture /media/portrait-a.jpg is damaged. Upload it again']);
  await assert.rejects(load(HERE, async () => null, readable), /is damaged/);
});

test('the status page shows the problems', () => {
  const c = check(example(), HERE);
  assert.match(status(c, site), /There are no problems/);
  const html = status(c, { ...site, hidden: false, problems: ['Contact, <b> is empty'] });
  assert.match(html, /<li>Contact, &lt;b&gt; is empty<\/li>/);
  assert.match(html, /noindex/);
  assert.doesNotMatch(html, /There are no problems|Bandsintown did not answer/);
  const waiting = status(c, { ...site, waiting: 'Bandsintown: answer 503' }); // nothing that the band can correct
  assert.match(waiting, /Bandsintown did not answer/);
  assert.doesNotMatch(waiting, /There are no problems|Correct the mistake/);
});

test('the press kit gives the terms for the photos', () => {
  const c = check(example(), HERE);
  assert.ok(epk(c, site).includes(photoTerms(c.press)));
});

test('empty optional fields are fine in every form', () => {
  for (const empty of [undefined, null, '']) {
    assert.equal(check(changed(r => { r.press.photographerLink = empty; }), HERE).press.photographerLink, '');
    assert.equal(checkShows([show('2027-03-12', { tickets: empty })], 'shows')[0].tickets, '');
  }
  for (const empty of [undefined, null]) assert.deepEqual(check(changed(r => { r.contact.links = empty; }), HERE).contact.links, []);
});

test('the shows section is always there, with the shows from today on or a sentence', () => {
  const page = shows => home(check(example(), HERE), { ...site, shows });
  for (const none of [[], [show('2027-03-11')]]) {
    assert.match(page(none), /href="#shows"/);
    assert.match(page(none), /<p id="no-shows">/);
    assert.doesNotMatch(page(none), /data-date|MusicEvent/);
    assert.ok(page(none).includes(BANDSINTOWN));
  }
  const html = page([show('2027-03-12', { venue: 'A <b> venue', tickets: 'https://example.com/t' }), show('2027-04-01')]);
  assert.match(html, /<p id="no-shows" hidden>/);
  assert.match(html, /12 March 2027/);
  assert.match(html, /A &lt;b&gt; venue/);
  assert.equal(html.match(/>Tickets</g).length, 1);
  const { event } = JSON.parse(html.match(/ld\+json">(.*?)<\/script>/)[1]);
  assert.deepEqual(event.map(e => [e.startDate, e.location.name, e.offers?.url]), [['2027-03-12', 'A <b> venue', 'https://example.com/t'], ['2027-04-01', 'Venue', undefined]]);
});

test('a single line break in a text shows as a new line', () => {
  const html = home(check(changed(r => { r.biography.home = 'One <b>.\r\nTwo.\n\nThree.'; }), HERE), site);
  assert.ok(html.includes('<p>One &lt;b&gt;.<br>\nTwo.</p>\n<p>Three.</p>'));
});

test('the sections and the menu have the same order', () => {
  const html = home(check(example(), HERE), site), menu = html.match(/<nav class="menu"[^]*?<\/nav>/)[0];
  const order = ['music', 'merch', 'shows', 'band', 'contact'];
  assert.deepEqual([...html.matchAll(/<section[^>]* id="(\w+)"/g)].map(m => m[1]), order);
  assert.deepEqual([...menu.matchAll(/href="#(\w+)"/g)].map(m => m[1]), order);
  assert.match(menu, />Shows<\/a><\/span><span><a href="#band"/); // the logo stands between these 2 on a computer
});

test('press kit: each menu link opens a section, and a record with a video has the button', () => {
  const kit = change => epk(check(changed(change), HERE), site), html = kit(() => {});
  const links = [...html.match(/<nav class="menu"[^]*?<\/nav>/)[0].matchAll(/href="#(\w+)"/g)].map(m => m[1]);
  assert.deepEqual(links, ['bio', 'album', 'photos', 'resources', 'contact']);
  assert.deepEqual([...html.matchAll(/ id="(\w+)"/g)].map(m => m[1]).filter(id => links.includes(id)), links);
  assert.equal(html.match(/>Watch the video</g).length, 1); // the single, not the album
});

test('merch: a product with a link has a button, no products leave only the text, and the section goes when it is off or empty', () => {
  const page = change => home(check(changed(r => change(r.merch)), HERE), site);
  const soon = page(() => {});
  assert.match(soon, /Coming soon/);
  assert.match(soon, /href="https:\/\/example\.com\/shop"[^>]*>Follow us on Bandcamp</);
  assert.doesNotMatch(soon, />Buy</);
  const sale = page(m => { m.products[0] = { name: 'A <b> shirt', picture: PICTURE, url: 'https://example.com/shirt' }; m.text = ''; });
  assert.match(sale, /href="https:\/\/example\.com\/shirt"[^>]*aria-label="Buy A &lt;b&gt; shirt on Bandcamp">Buy</);
  assert.match(sale, />All merch on Bandcamp</);
  for (const none of [[], null]) {
    const message = page(m => { m.products = none; });
    assert.match(message, /href="#merch"[^]*id="merch"[^]*<p>Merch text\.[^]*>Follow us on Bandcamp</);
    assert.doesNotMatch(message, /class="goods"|class="arrows"/);
  }
  for (const off of [m => { m.show = false; }, m => { m.products = []; m.text = ''; }]) assert.doesNotMatch(page(off), /id="merch"|#merch/);
  fails(r => { r.merch.link = 'bandcamp'; }, /Merch, Link to Bandcamp must be a link/);
  fails(r => { r.merch.products[0].name = ''; }, /Merch, Products 1, Name is empty/);
});

// The form of an event: the description of the Bandsintown service, version 3.0.0
const event = more => ({
  id: '1', datetime: '2027-03-12T21:00:00', lineup: ['MYRR'], url: 'https://www.bandsintown.com/e/1?app_id=SECRET',
  venue: { name: 'Venue', city: 'Athens', region: '', country: 'Greece' },
  offers: [{ type: 'Tickets', status: 'available', url: 'http://www.bandsintown.com/t/1?app_id=SECRET&came_from=267' }], ...more,
});

test('Bandsintown: a show in the form of the site, without the key', () => {
  assert.deepEqual(toShows([event()]), { shows: [{ date: '2027-03-12', venue: 'Venue', city: 'Athens', tickets: 'https://www.bandsintown.com/t/1?came_from=267' }], problems: [] });
  assert.equal(toShows([event({ venue: { name: 'Club', city: 'Sofia', country: 'Bulgaria' } })]).shows[0].city, 'Sofia, Bulgaria');
  assert.equal(toShows([event({ offers: [] })]).shows[0].tickets, '');
  assert.equal(toShows([event({ offers: [{ type: 'Tickets', status: 'sold out', url: 'https://example.com' }] })]).shows[0].tickets, '');
  assert.deepEqual(toShows([]), { shows: [], problems: [] });
  assert.throws(() => toShows({ errors: [] }), /did not send a list/);
  const { shows, problems } = toShows([event({ datetime: '' }), event()]); // the complete show stays
  assert.equal(shows.length, 1);
  assert.match(problems[0], /^Bandsintown, show 1, Date is empty/);
});

test('Bandsintown: tries again, then stops without the key in the message', async () => {
  const answers = [() => { throw new Error('no connection'); }, () => ({ ok: false, status: 503 }), () => ({ ok: true, json: () => [event()] })];
  let calls = 0;
  assert.equal((await loadShows('SECRET', { pause: 1, get: async () => answers[calls++]() })).shows.length, 1);
  assert.equal(calls, 3);
  await assert.rejects(loadShows('SECRET', { pause: 1, tries: 2, get: async () => ({ ok: false, status: 403 }) }),
    e => /answer 403/.test(e.message) && !e.message.includes('SECRET'));
});

test('a journalist with a code: from the press kit to the page, and from there to Bandcamp', () => {
  const c = check(example(), HERE), html = listen(c, { ...site, hidden: false });
  const notice = 'Press and labels can listen to the full album before release. Enter your code, or contact us for one.';
  const box = page => page.match(/<p class="offer">.*?<\/p>/)[0];
  for (const page of [epk(c, site), pdf(c)]) assert.equal(box(page).replace(/<[^>]+>/g, ''), notice); // the same words in both
  assert.match(epk(c, site), /<h2>Debut album[^]*?<\/button><\/div>\s*<p class="offer">[^]*href="listen"[^]*href="#contact"/);
  assert.ok(box(pdf(c)).includes(`href="${site.url}listen"`) && box(pdf(c)).includes('href="mailto:band@example.com"'));
  assert.match(html, /href="https:\/\/myrrband\.bandcamp\.com\/yum" target="_blank" rel="noopener">Enter your code</);
  assert.ok(html.includes('Secret Album') && html.includes('mailto:band@example.com'));
  assert.match(html, /src="copy\.js"[^]*No code\? Contact us[^]*data-copy="band@example\.com"/);
  assert.match(html, /<footer>[^]*<a href="\.\/">Main site</); // the page has no logo with a link
  assert.match(html, /noindex/);
  assert.doesNotMatch(epk(check(changed(r => { r.album.privateLink = false; }), HERE), site), /href="listen"/); // the page does not exist then
});

test('the page with all links: the newest release is open, an older one is closed, and the QR code of the PDF leads to it', () => {
  const one = links(check(example(), HERE), site);
  assert.match(one, /<section class="release" aria-label="Song">[^]*href="https:\/\/youtu\.be\/abcdefghijk"[^]*class="name"><strong>Song<[^]*class="play"[^]*example\.com\/song[^]*#shows[^]*href="https:\/\/example\.com\/shop" target="_blank"[^]*href="\.\/"[^]*mailto:band@example\.com/);
  assert.doesNotMatch(one, /Next:/); // no show
  const shows = [show('2027-05-01', { city: 'Later' }), show('2027-03-01', { city: 'Past' }), show('2027-03-14', { city: 'A <b>' })];
  assert.match(links(check(example(), HERE), { ...site, shows }), /<small data-date="2027-03-14">Next: 14 March, A &lt;b&gt;<\/small>/);
  assert.match(one, /id="smoke"[^]*id="pause"/); // the motion can be stopped
  assert.match(one, /src="links\.js"[^]*src="smoke\.js"/); // smoke.js uses its names
  assert.doesNotMatch(one, /<details/);
  assert.ok(!links(withSecond(), site).includes('Next &lt;')); // no video and no links yet
  assert.ok(!links(check(changed(r => { r.second = { show: false, title: 'Hidden song', video: VIDEO }; }), HERE), site).includes('Hidden song'));
  const two = links(withSecond({ links: [{ service: 'Spotify', url: 'https://example.com/next' }] }), site);
  assert.match(two, /<section class="release" aria-label="Next &lt;b&gt; song">[^]*example\.com\/next[^]*<details class="release"><summary>[^]*Song[^]*example\.com\/song/);
  assert.ok(!links(check(changed(r => { r.merch.show = false; }), HERE), site).includes('>Merch<'));
  assert.ok(pdf(check(example(), HERE)).includes(`href="${site.url}links"`));
});

test('the page with all links: the band chooses the parts, their order, the groups and the look of the buttons', () => {
  const make = (page, more = {}) => links(check(changed(r => { r.links = page; Object.assign(r, more); }), HERE), site);
  const own = { text: 'Interview <b>', note: 'A & B', opens: 'Own link', url: 'https://example.com/a?b=1&c=2', style: 'Red' };
  const html = make({ shape: 'Pill', parts: [
    { part: 'icons' },
    { part: 'group', heading: 'Press <i>', layout: '2 side by side', buttons: [own, { text: 'Kit', opens: 'Press kit', icon: 'Star', style: 'Light' }, { text: 'Not now', opens: 'Shows', show: false }] },
    { part: 'releases' },
  ] });
  assert.match(html, /<main class="links pill">[^]*class="icons"[^]*<h2>Press &lt;i&gt;<\/h2>\s*<nav aria-label="Press &lt;i&gt;" class="half">[^]*class="release"/);
  assert.match(html, /<a class="red" href="https:\/\/example\.com\/a\?b=1&amp;c=2" target="_blank" rel="noopener">[^\n]*#i-link[^\n]*Interview &lt;b&gt;<small>A &amp; B<\/small>/);
  assert.match(html, /<a class="light" href="epk">[^\n]*#i-star/);
  assert.ok(!html.includes('Not now'));
  // Nothing to show: no empty group and no heading
  const empty = make({ parts: [{ part: 'releases', show: false }, { part: 'icons', show: false }, { part: 'group', heading: 'Alone', buttons: [{ ...own, show: false }] }, { part: 'group' }] });
  assert.doesNotMatch(empty, /<nav|class="release"|class="icons"|Alone|undefined/);
  assert.match(make({}), /<main class="links rounded">/);
  const wrong = (part, message) => fails(r => { r.links = { parts: [part] }; }, message);
  wrong({ part: 'group', buttons: [{ text: 'A' }] }, /^Error: Links page, Parts 1, Buttons 1, Link is empty$/);
  wrong({ part: 'group', buttons: [{ ...own, url: 'javascript:alert(1)' }] }, /Link must be a link/);
  wrong({ part: 'group', buttons: [{ ...own, style: 'Blue' }] }, /Style is not in the list/);
  for (const part of ['other', 'toString', undefined]) wrong({ part }, /Parts 1 is not a known part/);
  for (const [name, file] of Object.entries(ICONS)) if (file) assert.ok(existsSync(`${ROOT}/design/icons/${file}.svg`), name);
});

test('a QR code: only the name of the site is in capitals, the code stays small, and only the picture for posters has the logo', () => {
  assert.equal(capitals('https://example.com/Test/links'), 'HTTPS://EXAMPLE.COM/Test/links'); // the rest of an address is not the same in capitals
  const plain = qrCode('https://myrrband.com/links'), poster = qrCode('https://myrrband.com/links', '<path id="mark"/>');
  for (const svg of [plain, poster]) {
    assert.match(svg, /viewBox="-2 -2 33 33"/); // 29 squares: more squares are harder to read
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
  assert.ok(poster.includes('fill="url(#glow)"') && poster.includes('id="mark"'));
  assert.doesNotMatch(plain, /glow|mark|viewBox="0 0/);
});

test('the album is only in the press kit and on the page for the codes', () => {
  const c = check(example(), HERE);
  assert.ok(epk(c, site).includes('Secret Album'));
  for (const make of [home, links, privacy, status, notFound]) assert.ok(!make(c, site).includes('Secret Album'));
});

test('the side menu opens the pages of the band, and the press kit shows the photo that it offers', () => {
  const c = check(changed(r => {
    r.contact.links = [{ service: 'Instagram', url: 'https://example.com/social' }];
    r.members.members[0].portrait = '/media/portrait-a.jpg';
  }), HERE);
  const own = { ...site, picture: file => ({ src: file, srcset: file, width: 3, height: 2 }) };
  const side = home(c, own).match(/<nav class="side"[^]*?<\/nav>/)[0];
  assert.deepEqual([...side.matchAll(/href="(https[^"]+)"/g)].map(m => m[1]), ['https://example.com/social', 'https://example.com/band']);
  assert.ok(home(c, own).includes('media/portrait-'));
  assert.ok(!epk(c, own).includes('media/portrait-'));
  assert.ok(!home(check(changed(r => { r.contact.streaming = []; }), HERE), own).includes('class="side"'));
});

test('no page loads anything from another site, and search engines wait for the launch', () => {
  const c = check(example(), HERE);
  for (const make of [home, epk, links, listen, privacy, status, notFound]) {
    const html = make(c, site);
    assert.doesNotMatch(html, /<(img|script|iframe|source)[^>]+(src|srcset)="https?:/);
    assert.doesNotMatch(html, /<link rel="(stylesheet|icon|preload)"[^>]+href="https?:/);
    assert.doesNotMatch(html, / style="|undefined|\[object/);
    assert.match(html, /noindex/);
  }
  assert.doesNotMatch(home(c, { ...site, hidden: false }), /noindex/);
  assert.match(notFound(c, { ...site, hidden: false }), /noindex/);
  assert.match(notFound(c, site), /href="\/test\/site\.css"/);
});

test('an icon never shares its class with another element: the pages use the same styles', () => {
  const c = check(example(), HERE), icons = new Set(), others = new Set();
  for (const make of [home, epk, links, listen, privacy, status, notFound]) {
    for (const [, tag, names] of make(c, site).matchAll(/<(\w+)\b[^>]*? class="([^"]*)"/g)) {
      for (const name of names.split(' ')) (tag === 'svg' ? icons : others).add(name);
    }
  }
  assert.ok(icons.size > 1);
  assert.deepEqual([...icons].filter(name => others.has(name)), []);
});

test('the content files are all in the editor', () => {
  const editor = readFileSync(`${ROOT}/.pages.yml`, 'utf8');
  for (const name of CONTENT_FILES) assert.ok(editor.includes(`path: content/${name}.json`), name);
});
