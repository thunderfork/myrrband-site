// The pages as HTML. `c` is the checked content. `site` has: url (address of the site, ends with /), hidden (not for
// search engines), day (today), shows, problems, waiting and time (for the status page), pdf (true when the PDF exists), zipSize, asset(file), picture(file) => { name (without the width), src, srcset, large, width, height }, download(file) =>
// { href, width, height }.
import { BANDSINTOWN } from './shows.mjs';
import { ICONS, SERVICES, bandFacts, esc, factsWithRelease, homeSingles, linkReleases, longDate, paragraphs, recordLabel, singles, upcoming, youtubeId } from './content.mjs';

export const logo = (label, box = '0 0 735.84 466.07') =>
  `<svg class="logo" viewBox="${box}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}><use href="#logo"/></svg>`;
const icon = service => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${SERVICES[service]}"/></svg>`;
export const tool = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const play = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0l10 6-10 6z"/></svg>';
// Copies this text (copy.js). Hidden without the script
const copyButton = (text, label) => `<button class="tool" type="button" data-copy="${esc(text)}" aria-label="${label}" title="${label}" hidden>${tool('copy')}</button>`;
/** The title of a section in the press kit, with its copy button beside it. */
const title = (words, text, label, level = 'h2') => `<div class="title"><${level}>${esc(words)}</${level}>${copyButton(text, label)}</div>`;
const out = 'target="_blank" rel="noopener"';
/** The links of the header, in 2 groups: on a computer the logo stands between them. On a phone they are in a menu over the page,
 * behind the burger button (menu.js). */
const menu = (label, ...groups) => `<button class="burger" type="button" popovertarget="menu" aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="lines" d="M2 5h20M2 12h20M2 19h20"/><path class="cross" d="M4 4l16 16M20 4L4 20"/></svg></button>
  <nav class="menu" id="menu" aria-label="${label}" popover>${groups.map(links =>
    `<span>${links.map(([href, words]) => `<a href="${href}">${words}</a>`).join('')}</span>`).join('')}</nav>`;
// The line break stays after <br>, so that a visitor who selects and copies the text gets it too
export const words = text => paragraphs(text).map(p => `<p>${esc(p).replace(/\s*\n\s*/g, '<br>\n')}</p>`).join('\n');
// The first sentence of a text becomes large. The words stay in the same paragraph
export const opening = text => words(text)
  .replace(/^<p>(.+?[.!?])(?=\s+[\p{Lu}“]|<\/p>)/u, (_, first) => `<p><span class="opening">${first.replace(/\S+ \/(?= )/g, '<span class="keep">$&</span>')}</span>`);
/** The picture of a record without a cover: the logo and the title. It is not in the downloads for the press. */
export const temporaryCover = title => `<div class="temp" role="img" aria-label="Temporary artwork for ${esc(title)}">${logo()}<span>${esc(title)}</span><small>Temporary artwork</small></div>`;
export const rows = items => `<dl>${items.map(i => `<dt>${esc(i.name)}</dt><dd>${esc(i.text)}</dd>`).join('\n')}</dl>`;

const named = links => links.length ? `<div class="icons named">${links.map(l =>
  `<a href="${esc(l.url)}" ${out}>${icon(l.service)}${esc(l.service)}</a>`).join('\n')}</div>` : '';
export const bare = links => links.map(l =>
  `<a href="${esc(l.url)}" ${out} aria-label="${esc(l.service)}" title="${esc(l.service)}">${icon(l.service)}</a>`).join('\n');
const social = links => links.length ? `<div class="icons">${bare(links)}</div>` : '';

function image(site, file, alt, sizes, first = false) {
  const p = site.picture(file);
  return `<img src="${p.src}" srcset="${p.srcset}" sizes="${sizes}" width="${p.width}" height="${p.height}" alt="${esc(alt)}"${first ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
}

// A click opens the picture in the viewer of the press kit (epk.js). Without the script, the link opens the picture itself
const zoom = (href, alt, picture) => `<a class="zoom" href="${href}" data-alt="${esc(alt)}" aria-label="Larger picture: ${esc(alt)}">${picture}</a>`;
const zoomImage = (site, file, alt, ...more) => zoom(site.picture(file).large, alt, image(site, file, alt, ...more));

/** The frame of every page. `root` is the start of each address: empty, or the full path for the "not found" page. */
function page(site, { file, title, description, scripts = [], css = [], smoke = false, search = true, root = '', data, share = ['share.jpg', 'The five members of MYRR and the logo of the band'] }, body) {
  const address = site.url + file.replace(/^index\.html$|\.html$/, '');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; frame-src https://www.youtube-nocookie.com; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
${site.hidden || !search ? '<meta name="robots" content="noindex, nofollow">' : `<link rel="canonical" href="${esc(address)}">`}
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="MYRR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(address)}">
<meta property="og:image" content="${esc(site.url + site.asset(share[0]))}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(share[1])}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#000000">
<link rel="icon" href="${root}${site.asset('icon.svg')}" type="image/svg+xml">
<link rel="icon" href="${root}${site.asset('icon.png')}" type="image/png" sizes="180x180">
<link rel="apple-touch-icon" href="${root}${site.asset('icon.png')}">
<link rel="preload" href="${root}fonts/grenze-latin.woff2" as="font" type="font/woff2" crossorigin>
${['site.css', ...css].map(f => `<link rel="stylesheet" href="${root}${site.asset(f)}">`).join('\n')}
${scripts.map(f => `<script src="${root}${site.asset(f)}" defer></script>`).join('\n')}
${data ? `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>` : ''}
</head>
<body>
${site.sprite}
${smoke ? '<canvas id="smoke" aria-hidden="true"></canvas>' : ''}
${body}
</body>
</html>
`;
}

/** What the press may do with the photos: on the press kit, in each photo file and in the ZIP. */
export const photoTerms = press => `Band photos and portraits: free for press use with the credit “Photo: ${press.photographer}”.`;

const linkLines = items => items.map(l => `${l.service}: ${l.url}`);
/** The text of each section of the press kit without its title: for the copy buttons and for the text file in the ZIP. */
export function sectionTexts(c) {
  const { single, second, album, biography, press } = c;
  const facts = items => items.map(i => `${i.name}: ${i.text}`);
  // Groups of lines with an empty line between them. An empty group goes
  const text = (...groups) => groups.map(lines => lines.filter(Boolean).join('\n')).filter(Boolean).join('\n\n');
  const record = (r, own = r.facts) => text([r.press], (r.tracks ?? []).map((t, i) => `${i + 1}. ${t}`), facts([...own, ...r.credits]),
    [r.video && `Watch the video: ${r.video}`, ...linkLines(r.links ?? [])]);
  return {
    biography: paragraphs(biography.press).join('\n\n'),
    facts: text(facts(bandFacts(c).flat())),
    single: record(single), second: record(second, factsWithRelease(second)), album: record(album),
    press: text(...press.articles.map(a => [a.title, a.note, a.url])),
  };
}

/** The texts of the press kit as a plain file for the ZIP. */
export function pressText(c, url) {
  const { single, second, album, press, contact } = c, texts = sectionTexts(c);
  const record = (r, text) => `${recordLabel(c, r).toUpperCase()}: “${r.title}”\n\n${text}`;
  const parts = [
    `MYRR press kit\n${url}epk`,
    `BIOGRAPHY\n\n${texts.biography}`,
    `FACTS\n\n${texts.facts}`,
    record(album, texts.album),
    record(single, texts.single),
    ...(singles(c).includes(second) ? [record(second, texts.second)] : []),
    `PHOTOS\n\n${photoTerms(press)}`,
    ['CONTACT', '', contact.email, ...linkLines([...contact.links, ...contact.streaming])].join('\n'),
  ];
  return `${parts.join('\n\n\n')}\n`.replace(/\r?\n/g, '\r\n');
}

const copyMail = 'Copy the email address';
// The press kit has the copy button beside the title "Contact", the home page has it beside the address
const write = (contact, button = '') => `<div class="mail"><a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>${button}</div>
      ${social(contact.links)}`;

const footer = (site, ...parts) => `<footer><span>© ${site.day.slice(0, 4)} MYRR</span>${parts.join('')}</footer>`;

/** The frame of the video, step by step until it is fully rotten (rot.js). */
export const ROT = [1, 2, 3, 4, 5, 6, 7, 8].map(i => `design/video-frame-rot-${i}.webp`);

/** A single on the home page: the video with the words below it. The title is only for screen readers: the picture shows it. */
const song = (site, s, id) => `<section class="single" id="${id}" aria-label="${esc(s.title)}">
    <div class="video" data-rot="${ROT.map(f => site.picture(f).name).join(' ')}">
      ${image(site, 'design/video-frame.webp', '', '(max-width: 820px) 100vw, 60vw')}
      <a class="frame" href="${esc(s.video)}" ${out} data-video="${youtubeId(s.video)}" data-title="MYRR, ${esc(s.title)}, ${s.kind === 'Lyric video' ? 'lyric' : 'music'} video" aria-label="Play the video ${esc(s.title)}">
        ${image(site, s.videoPicture, '', '(max-width: 820px) 100vw, 60vw')}
        <span class="play">${play}</span>
      </a>
    </div>
    <div class="words">
      ${words(s.home)}
      ${named(s.links)}
    </div>
  </section>`;

/** Is there a section about the merch on the home page? */
const hasMerch = merch => merch.show && (merch.products.length > 0 || merch.text !== '');

export function home(c, site) {
  const { single, biography, press, contact, merch } = c;
  const withMerch = hasMerch(merch);
  const shows = upcoming(site.shows, site.day);
  const wide = site.picture('design/first-wide.jpg'), phone = site.picture('design/first-phone.jpg');
  const songs = homeSingles(c);
  const everywhere = [...contact.links, ...contact.streaming];
  return page(site, {
    file: 'index.html',
    title: 'MYRR | Atmospheric / melodic death metal from Athens',
    description: `MYRR, ${biography.genre.toLowerCase()} from ${biography.from}. Watch the video for “${single.title}”.`,
    scripts: ['menu.js', 'rot.js', 'home.js', 'copy.js', 'smoke.js', 'hand.js'],
    css: ['home.css'],
    smoke: true,
    data: {
      '@context': 'https://schema.org', '@type': 'MusicGroup', name: 'MYRR', url: site.url,
      genre: biography.genre, description: paragraphs(biography.press)[0],
      foundingLocation: { '@type': 'Place', name: biography.from },
      image: site.url + site.asset('share.jpg'), email: contact.email,
      member: c.members.members.map(m => ({ '@type': 'Person', name: m.name })),
      track: songs.map(s => ({ '@type': 'MusicRecording', name: s.title, url: s.video })),
      sameAs: everywhere.map(l => l.url),
      ...(shows.length && { event: shows.map(s => ({
        '@type': 'MusicEvent', name: `MYRR at ${s.venue}`, startDate: s.date, eventStatus: 'https://schema.org/EventScheduled',
        location: { '@type': 'MusicVenue', name: s.venue, address: s.city }, performer: { '@type': 'MusicGroup', name: 'MYRR' },
        image: site.url + site.asset('share.jpg'), ...(s.tickets && { offers: { '@type': 'Offer', url: s.tickets } }),
      })) }),
    },
  }, `<div class="wall" aria-hidden="true" data-back="${site.asset('contact-back.webp')}" data-hand="${site.asset('contact-hand.webp')}"><div>${image(site, 'design/contact.jpg', '', '(max-width: 820px) 290vw, 100vw')}</div></div>
<div class="top over closed">
  <a href="./" aria-label="MYRR, back to the top">${logo()}</a>
  ${menu('Main', [['#music', 'Music'], ...(withMerch ? [['#merch', 'Merch']] : []), ['#shows', 'Shows']], [['#band', 'Band'], ['#contact', 'Contact'], ['epk', 'Press kit']])}
</div>
${everywhere.length ? `<nav class="side" aria-label="MYRR on other services">${bare(everywhere)}</nav>` : ''}
<header class="first">
  <picture>
    <source media="(max-width: 820px)" srcset="${phone.srcset}" sizes="125vw" width="${phone.width}" height="${phone.height}">
    <img src="${wide.src}" srcset="${wide.srcset}" sizes="100vw" width="${wide.width}" height="${wide.height}" alt="The five members of MYRR, faces half in shadow" fetchpriority="high">
  </picture>
  <div class="name">
    <h1>${logo('MYRR')}<span class="shine">${logo()}</span></h1>
  </div>
</header>

<main>
  ${songs.map((s, i) => song(site, s, i ? 'second' : 'music')).join('\n\n  ')}

  ${withMerch ? `<section class="merch" id="merch">
    <div class="merch-head">
      <h2>Merch</h2>${merch.products.length ? `
      <div class="arrows" hidden>
        <button type="button" aria-label="Previous products"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button>
        <button type="button" aria-label="Next products"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg></button>
      </div>` : ''}
    </div>${merch.products.length ? `
    <ul class="goods" tabindex="0" aria-label="Products">
      ${merch.products.map(p => `<li>${image(site, p.picture, '', '(max-width: 820px) 70vw, (max-width: 1100px) 30vw, 23vw')}<p>${esc(p.name)}${p.note ? ` <span>${esc(p.note)}</span>` : ''}</p>${p.url ? `<a class="btn" href="${esc(p.url)}" ${out} aria-label="Buy ${esc(p.name)} on Bandcamp">Buy</a>` : ''}</li>`).join('\n      ')}
    </ul>` : ''}
    <div class="merch-end">
      ${words(merch.text)}
      <a class="btn main" href="${esc(merch.link)}" ${out}>${merch.products.some(p => p.url) ? 'All merch on Bandcamp' : 'Follow us on Bandcamp'}</a>
    </div>
  </section>` : ''}

  <section class="shows" id="shows">
    <h2>Shows</h2>
    <p id="no-shows"${shows.length ? ' hidden' : ''}>No shows are announced at the moment.</p>
    ${shows.length ? `<ul>
      ${shows.map(s => `<li data-date="${s.date}"><time datetime="${s.date}">${longDate(s.date)}</time><strong>${esc(s.venue)}, ${esc(s.city)}</strong>${s.tickets ? `<a class="btn" href="${esc(s.tickets)}" ${out} aria-label="Tickets for ${esc(s.venue)}, ${longDate(s.date)}">Tickets</a>` : ''}</li>`).join('\n      ')}
    </ul>` : ''}
    <a class="btn main" href="${BANDSINTOWN}" ${out}>Follow us on Bandsintown</a>
  </section>

  <section class="band" id="band">
    <h2>The band</h2>
    <div class="five" tabindex="0" role="group" aria-label="Portraits of the members">
      ${c.members.members.map(m => `<figure>${image(site, m.portrait, `${m.name}, portrait`, '(max-width: 820px) 76vw, 20vw')}<figcaption>${esc(m.name)} <span>${esc(m.role)}</span></figcaption></figure>`).join('\n      ')}
    </div>
    <div class="band-words">${words(biography.home)}</div>
  </section>

  <section class="contact" id="contact">
    <div class="words">
      <h2>Connect with us</h2>
      ${write(contact, copyButton(contact.email, copyMail))}
    </div>
  </section>
</main>
${footer(site,
    `<span>Photos: ${press.photographerLink ? `<a href="${esc(press.photographerLink)}" ${out}>${esc(press.photographer)}</a>` : esc(press.photographer)}</span>`,
    '<button id="pause" type="button" hidden>Pause motion</button>', '<a href="privacy">Privacy</a>')}`);
}

/** The notice that the press can get the full album: on the press kit page and in the PDF. */
export const offer = (album, codePage, contact) => album.privateLink
  ? `<p class="offer">Press and labels can listen to the full album before release. <a href="${esc(codePage)}">Enter your code</a>, or <a href="${esc(contact)}">contact us</a> for one.</p>` : '';

/** A record in the press kit: the cover with the links below it, the text, the button for the video, the tracks and the credits beside it. */
const record = (site, { title, cover, alt, links, press, video, facts, tracks = [], credits }) => `<div class="song">
  <div>${cover ? zoomImage(site, cover, alt, '(max-width: 820px) 92vw, 360px') : temporaryCover(title)}${named([...(video ? [{ service: 'YouTube', url: video }] : []), ...links])}</div>
  <div>
    ${words(press)}
    ${video ? `<a class="btn main watch" href="${esc(video)}" ${out} aria-label="Watch the video of “${esc(title)}”">${play}Watch the video</a>` : ''}
    ${facts.length ? rows(facts) : ''}
    ${tracks.length ? `<details><summary>Track listing</summary><ol class="tracks">${tracks.map(t => `<li>${esc(t)}</li>`).join('')}</ol></details>` : ''}
    ${credits.length ? `<details><summary>Full credits</summary>${rows(credits)}</details>` : ''}
  </div>
</div>`;

export function epk(c, site) {
  const { single, second, album, biography, press, contact } = c;
  const members = c.members.members, texts = sectionTexts(c);
  const recordTitle = (r, text, words = `${recordLabel(c, r)}: “${r.title}”`) => title(words, `${words}\n\n${text}`, `Copy the text about “${esc(r.title)}”`);
  const save = (href, label, format = '') => `<a class="tool" href="${href}" download aria-label="Download ${esc(label)}" title="Download ${esc(label)}">${format}${tool('download')}</a>`;
  // A large download button with words beside it. Without a file, the button is grey and does nothing
  const resource = (href, label, words) => `<div class="btns everything">${href
    ? `<a class="btn main" href="${href}" download aria-label="Download ${label}" title="Download ${label}">${tool('download')}</a>`
    : `<button class="btn" type="button" disabled aria-label="Download ${label}">${tool('download')}</button>`}<p>${words}</p></div>`;
  // The words below a picture, with the download icon beside them
  const line = (file, label, words) => `<div class="line"><p>${words}</p>${save(site.download(file).href, label)}</div>`;
  const size = file => `${site.download(file).width} × ${site.download(file).height}`;
  const vertical = file => site.download(file).height > site.download(file).width;
  const cover = record => `<li><div class="box whole">${zoomImage(site, record.cover, `Cover of ${record.title}`, '(max-width: 820px) 45vw, 310px')}</div>${line(record.cover, `the cover of ${record.title}`, `Cover of “${esc(record.title)}”`)}</li>`;
  const logoFile = (name, colour) => `<li><div class="box ${colour === 'white' ? 'on-dark' : 'on-light'}">${zoom(`files/myrr-logo-${colour}.png`, name, logo())}</div><div class="line"><p>${name}</p><span>${['PNG', 'SVG'].map(f => save(`files/myrr-logo-${colour}.${f.toLowerCase()}`, `the ${colour} logo as ${f}`, f)).join('')}</span></div></li>`;
  return page(site, {
    file: 'epk.html',
    title: 'MYRR press kit | Biography, music, photos and logos',
    description: `Press kit of MYRR, ${biography.genre.toLowerCase()} from ${biography.from}: biography, video, album, photos and logos to download, and contact.`,
    scripts: ['menu.js', 'epk.js', 'copy.js'],
    css: ['epk.css'],
  }, `<header class="top">
  <a href="./" aria-label="MYRR, main site">${logo()}</a>
  ${menu('Press kit', [['./', 'Home'], ['#bio', 'Bio'], ['#album', 'Music']], [['#photos', 'Photos'], ['#resources', 'Downloads'], ['#contact', 'Contact']])}
</header>
<main class="kit">
  <section class="intro" id="bio">
    ${title('MYRR press kit', texts.biography, 'Copy the biography', 'h1')}
    <div>
      ${opening(biography.press)}
    </div>
    <figure>${zoomImage(site, 'design/first-wide.jpg', 'The five members of MYRR, faces half in shadow', '(max-width: 820px) 92vw, 640px', true)}</figure>
  </section>

  <section id="facts" aria-label="Facts">
    <div class="two">
      ${bandFacts(c).map(rows).join('\n      ')}
    </div>
    ${copyButton(texts.facts, 'Copy the facts')}
  </section>

  <section id="album">
    ${recordTitle(album, texts.album)}
    ${offer(album, 'listen', '#contact')}
    ${record(site, { ...album, alt: `Cover of the album ${album.title}${album.coverDescription ? `: ${album.coverDescription}` : ''}` })}
  </section>

  <section id="single">
    ${recordTitle(single, texts.single)}
    ${record(site, { ...single, alt: `Cover of the single ${single.title}` })}
  </section>

  ${singles(c).includes(second) ? `<section id="second">
    ${recordTitle(second, texts.second)}
    ${record(site, { ...second, facts: factsWithRelease(second), alt: `Cover of ${second.title}` })}
  </section>` : ''}

  <section id="photos">
    <h2>Photos and logos</h2>
    <p>${esc(photoTerms(press))}</p>
    <ul class="files">
      ${press.photos.map(p => `<li><div class="box${vertical(p.photo) ? ' whole' : ''}">${zoomImage(site, p.photo, p.description, '(max-width: 820px) 45vw, 310px')}</div>${line(p.photo, p.name, `${esc(p.name)}<br><span class="quiet">${size(p.photo)}${vertical(p.photo) ? ', vertical' : ''}</span>`)}</li>`).join('\n      ')}
    </ul>
    <ul class="files faces">
      ${members.map(m => `<li>${zoomImage(site, m.photo, `Portrait of ${m.name}`, '(max-width: 820px) 30vw, 240px')}${line(m.photo, `the portrait of ${m.name}`, `${esc(m.name)}<br><span class="quiet">${size(m.photo)}</span>`)}</li>`).join('\n      ')}
    </ul>
    <ul class="files covers">
      ${singles(c).filter(s => s.cover).map(cover).join('\n      ')}
      ${cover(album)}
      ${logoFile('White logo', 'white')}
      ${logoFile('Black logo', 'black')}
    </ul>
  </section>

  <section id="resources">
    <h2>Download resources</h2>
    ${resource('files/myrr-press-kit.zip', 'everything as a ZIP file', `Complete press kit as a ZIP file (${site.zipSize}): all photos, portraits, covers, logos and texts`)}
    ${site.pdf ? resource('files/myrr-press-kit.pdf', 'the EPK as a PDF file', 'EPK as a PDF file (1 page): biography, facts, music and contact') : ''}
    ${press.techRider ? resource('files/myrr-tech-rider.pdf', 'the tech rider as a PDF file', 'Tech rider as a PDF file')
      : resource('', 'the tech rider: coming soon', 'Tech rider: coming soon')}
  </section>

  <section class="two">
    ${press.articles.length ? `<div id="press">
      ${title('Press', texts.press, 'Copy the articles and their links')}
      ${press.articles.map(a => `<p><a href="${esc(a.url)}" ${out}>${esc(a.title)}</a>${a.note ? `<br><span class="quiet">${esc(a.note)}</span>` : ''}</p>`).join('\n')}
    </div>` : ''}
    <div id="contact">
      ${title('Contact', contact.email, copyMail)}
      ${write(contact)}
    </div>
  </section>
</main>
<dialog class="viewer" aria-label="Larger picture"><button type="button" aria-label="Close" title="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></dialog>
${footer(site, '<a href="./">Main site</a>', '<a href="privacy">Privacy</a>')}`);
}

const plain = (root, body) => `<header class="top"><a href="${root || './'}" aria-label="MYRR, main site">${logo()}</a></header>
<main class="kit text">
${body}
</main>`;

// A change to this text also changes its date at the end
export function privacy(c, site) {
  const mail = `<a href="mailto:${esc(c.contact.email)}">${esc(c.contact.email)}</a>`;
  return page(site, {
    file: 'privacy.html', title: 'Privacy | MYRR', css: ['epk.css'],
    description: 'What data the site of MYRR uses: no cookies, no visitor statistics, and YouTube only after a click.',
  }, `${plain('', `<h1>Privacy</h1>
<p>This site sets no cookies and collects no visitor statistics. The band MYRR, from Athens in Greece, runs it.</p>
<p>Konstantinos Mexis, a member of the band, is responsible for your data (the data controller). Contact: ${mail}.</p>
<h2>When you open a page</h2>
<p>GitHub Pages delivers the site. GitHub receives your IP address and stores it for security. The legal reason is our legitimate interest in a site that is safe and works. The <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" ${out}>privacy statement of GitHub</a> explains this.</p>
<h2>When you play the video</h2>
<p>The video comes from YouTube, a service of Google. Nothing loads from YouTube before you press play. After that, Google receives your IP address and can store data in your browser. The legal reason is your consent: you give it when you press play. The <a href="https://policies.google.com/privacy" ${out}>privacy policy of Google</a> explains this.</p>
<h2>When you follow a link</h2>
<p>Links to Spotify, Instagram and other services open their own sites, with their own rules.</p>
<h2>When you write to us</h2>
<p>We use your address and your message only to answer you and to work with you. The legal reason is our legitimate interest in answering you. Our mailbox is at Gmail, a service of Google.</p>
<p>We delete your messages at most 1 year after our last contact, unless we still work together.</p>
<h2>Data outside the EU</h2>
<p>GitHub and Google are companies from the USA and can process data there. Their privacy pages, linked above, explain how they protect it.</p>
<h2>Your rights</h2>
<p>You can ask us what we know about you and get a copy (access). You can ask us to correct your data (rectification), to delete it (erasure) or to limit how we use it (restriction). Where the law gives you this right, you can also get your data in a file that another service can read (portability).</p>
<p><strong>You can object at any time when our legal reason is a legitimate interest (objection).</strong></p>
<p>You can take back your consent for YouTube at any time: do not press play again, and delete the data of YouTube in your browser.</p>
<p>To use your rights, write to ${mail}. We answer within 1 month. You can also complain to the <a href="https://www.dpa.gr/en" ${out}>Hellenic Data Protection Authority</a>.</p>
<p>Last updated: 30 December 2026.</p>`)}
${footer(site, '<a href="./">Main site</a>', '<a href="epk">Press kit</a>')}`);
}

const CODES = 'https://myrrband.bandcamp.com/yum';

/** For a journalist with a code: the way to the private album on Bandcamp. It exists only while the album is offered to the press. */
export function listen(c, site) {
  const { album, contact } = c;
  return page(site, {
    file: 'listen.html', title: 'Listen to the album | MYRR', scripts: ['copy.js'], css: ['epk.css'], search: false,
    description: 'For the press: the full album of MYRR before the release, with a code.',
  }, `<img class="behind" src="${site.asset('listen-background.webp')}" width="2400" height="1300" alt="">
<header class="banner"><img src="${site.asset('listen-header.webp')}" width="975" height="180" alt="MYRR"></header>
<main class="kit listen">
  ${image(site, album.cover, `Cover of the album ${album.title}`, '(max-width: 820px) 70vw, 340px', true)}
  <h1>${esc(album.title)}</h1>
  <p>Full album for press and labels</p>
  <ol class="steps">
    <li>Copy the code we sent you.</li>
    <li>Press the button below and enter the code (redirects to Bandcamp).</li>
    <li>Stream or download album.</li>
  </ol>
  <a class="btn main" href="${CODES}" ${out}>Enter your code</a>
  <p>Please do not share the album or the code before the release.</p>
  <section id="contact">
    <h2>No code? Contact us</h2>
    ${write(contact, copyButton(contact.email, copyMail))}
  </section>
</main>
${footer(site, '<a href="./">Main site</a>', '<a href="epk">Press kit</a>', '<a href="privacy">Privacy</a>')}`);
}

/** All links of the band on 1 page: for the profiles on social networks, the posters and the QR code in the PDF. The newest release is
 *  open, the older ones open with a tap. The band chooses the parts of the page and their order (links.json). */
export function links(c, site) {
  const { contact, merch } = c;
  const line = name => name ? tool(name).replace('<svg', '<svg class="symbol"') : '<svg class="symbol" aria-hidden="true"></svg>'; // empty: the words stay in the middle
  const head = r => `${r.cover ? image(site, r.cover, '', '96px', true) : temporaryCover(r.title)}<span><strong>${esc(r.title)}</strong> <small>${recordLabel(c, r)}</small></span>`;
  const video = (r, first) => r.video ? `<a class="video" href="${esc(r.video)}" ${out} aria-label="Watch the video of “${esc(r.title)}”">${image(site, r.videoPicture, '', '(max-width: 480px) 92vw, 440px', first)}${first ? `<span class="name"><strong>${esc(r.title)}</strong> <small>${recordLabel(c, r)}</small></span>` : ''}<span class="play">${play}</span></a>` : '';
  // "Apple Music" is too long for 5 services in 1 line on a phone
  const services = r => r.links.length ? `<div class="services">${r.links.map(l =>
    `<a href="${esc(l.url)}" ${out} aria-label="${esc(l.service)}">${icon(l.service)}${esc(l.service.replace(' Music', ''))}</a>`).join('\n')}</div>` : '';
  const [show] = upcoming(site.shows, site.day);
  const next = show ? `<small data-date="${show.date}">Next: ${longDate(show.date).replace(/ \d+$/, '')}, ${esc(show.city)}</small>` : '';
  // What a button opens, with its own icon
  const targets = {
    Shows: ['href="./#shows"', 'shows'], Merch: [`href="${esc(merch.link)}" ${out}`, 'merch'],
    'Main site': ['href="./"', 'site'], 'Press kit': ['href="epk"', 'article'],
  };
  const button = b => {
    const [link, own] = targets[b.opens] ?? [`href="${esc(b.url)}" ${out}`, 'link'];
    const small = (b.opens === 'Shows' && next) || (b.note && `<small>${esc(b.note)}</small>`);
    return `<a class="${b.style.toLowerCase()}" ${link}>${line(b.icon === 'Automatic' ? own : ICONS[b.icon])}<span>${esc(b.text)}${small}</span>${line('open')}</a>`;
  };
  const parts = {
    releases: () => linkReleases(c).map((r, i) => i
      ? `<details class="release"><summary>${head(r)}${line('open')}</summary>${video(r)}${services(r)}</details>`
      : `<section class="release" aria-label="${esc(r.title)}">${video(r, true) || `<div class="head">${head(r)}</div>`}${services(r)}</section>`).join('\n  '),
    group: g => {
      const buttons = g.buttons.filter(b => b.show && (b.opens !== 'Merch' || hasMerch(merch)));
      return buttons.length ? `${g.heading ? `<h2>${esc(g.heading)}</h2>\n  ` : ''}<nav aria-label="${esc(g.heading || 'MYRR')}"${g.layout === 'Full width' ? '' : ' class="half"'}>
    ${buttons.map(button).join('\n    ')}
  </nav>` : '';
    },
    icons: () => `<div class="icons">${bare(contact.links)}
    <a href="mailto:${esc(contact.email)}" aria-label="Email" title="Email">${tool('mail')}</a></div>`,
  };
  return page(site, {
    file: 'links.html', title: 'All links | MYRR', scripts: ['links.js', 'smoke.js'], css: ['epk.css'], smoke: true, search: false,
    share: ['share-links.jpg', 'The logo of MYRR between a woman and a dark figure'],
    description: 'All links of MYRR: music, video, shows, merch and social networks.',
  }, `<div class="blurred"><img src="${site.asset('links-hand.webp')}" width="1400" height="764" alt=""></div>
<main class="links ${c.links.shape.toLowerCase()}">
  <h1><a href="./">${logo('MYRR, main site')}</a></h1>
  ${c.links.parts.filter(p => p.show).map(p => parts[p.part](p)).filter(Boolean).join('\n  ')}
</main>
${footer(site, '<button id="pause" type="button" hidden>Pause motion</button>', '<a href="privacy">Privacy</a>')}`);
}

/** For the band: is the last change online, what is wrong, and how to change the site. No page links to it. */
export function status(c, site) {
  return page(site, {
    file: 'status.html', title: 'Status of the site | MYRR', css: ['epk.css'], search: false,
    description: 'For the band: the last update of the site and how to change it.',
  }, `${plain('', `<h1>Status of the site</h1>
<p>Last update: ${esc(site.time)}, Athens time.</p>
${site.problems.length ? `<h2>Not online yet</h2>
<p>These parts have a mistake. The site shows their last correct version. Correct the mistake, and the change goes online.</p>
<ul class="problems">${site.problems.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
${site.waiting ? `<h2>The shows are not new</h2>
<p>Bandsintown did not answer. The site has the shows from an earlier update, and it tries again each night. You do not need to correct anything. If this message is still here after 3 days, tell the person who takes care of the site.</p>` : ''}
${site.problems.length || site.waiting ? '' : '<p>There are no problems. All changes up to this time are online.</p>'}
<h2>How to change the site</h2>
<ol class="steps">
<li>Open <a href="https://app.pagescms.org" ${out}>Pages CMS</a> and sign in with the email address that got the invitation.</li>
<li>Choose a part, for example “Biography”. Change it and save it.</li>
<li>Wait 2 minutes, then load this page again. The time of the last update is new.</li>
<li>If this page shows a mistake, correct it in the editor and save it again.</li>
<li>If the time does not change in 10 minutes, tell the person who takes care of the site.</li>
</ol>
<h2>Shows</h2>
<p>The shows come from Bandsintown: add and change them there. The site gets them each night, and after each change in the editor.</p>`)}
${footer(site, '<a href="./">Main site</a>', '<a href="epk">Press kit</a>')}`);
}

export function notFound(c, site) {
  const root = new URL(site.url).pathname;
  return page(site, {
    file: '404.html', title: 'Page not found | MYRR', css: ['epk.css'], search: false, root,
    description: 'This page does not exist.',
  }, plain(root, `<h1>This page does not exist</h1>
<p>Go to the <a href="${root}">main site</a> or to the <a href="${root}epk">press kit</a>.</p>`));
}
