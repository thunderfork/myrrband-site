// The shows come from Bandsintown while the site is built, so a visitor never contacts Bandsintown.
import { checkShow } from './content.mjs';

const ARTIST = '15681086'; // MYRR. The number, because other artists have the same name
export const BANDSINTOWN = `https://www.bandsintown.com/a/${ARTIST}`;

/** Bandsintown writes the key into its links. It must never reach the site. */
function withoutKey(address) {
  const url = new URL(address);
  url.protocol = 'https:';
  url.searchParams.delete('app_id');
  return url.href;
}

/** The events of Bandsintown in the form of the site. An event that is not complete stays away, and is in the problems. */
export function toShows(events) {
  if (!Array.isArray(events)) throw new Error('Bandsintown did not send a list of shows');
  const shows = [], problems = [];
  for (const [i, { datetime, venue, offers }] of events.entries()) {
    try {
      const tickets = offers?.find(o => o.type === 'Tickets' && o.status === 'available' && o.url);
      shows.push(checkShow({
        date: datetime?.slice(0, 10), venue: venue?.name,
        city: [venue?.city, venue?.country === 'Greece' ? '' : venue?.country].filter(Boolean).join(', '),
        tickets: tickets && withoutKey(tickets.url),
      }, `Bandsintown, show ${i + 1}`));
    } catch (e) { problems.push(`${e.message}. This show is not on the site`); }
  }
  return { shows, problems };
}

/** Tries again with a growing pause. After the last try it fails, and the build uses the shows that are online. */
export async function loadShows(key, { get = fetch, pause = 2000, tries = 5 } = {}) {
  for (let i = 1; ; i++) {
    let problem;
    try {
      const answer = await get(`https://rest.bandsintown.com/artists/id_${ARTIST}/events?app_id=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(20000) });
      if (answer.ok) return toShows(await answer.json());
      problem = `answer ${answer.status}`;
    } catch (e) { problem = e.message; }
    if (i === tries) throw new Error(`Bandsintown: ${problem}`);
    await new Promise(done => setTimeout(done, pause * 2 ** (i - 1)));
  }
}
