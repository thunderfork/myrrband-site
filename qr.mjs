// The QR codes of the band: sharp squares. Only the 3 large squares and the corners of the card are round.
import QRCode from 'qrcode';

/** The name of a site can be in capitals. That takes less space in the code, so that more of it can repair damage. */
export const capitals = url => url.replace(/^https?:\/\/[^/]+/, start => start.toUpperCase());

/** The code as an SVG: black for the PDF. With `logo` (the content of design/logo.svg), for posters and social networks: the logo in the
 *  middle and a red glow around it. The logo hides a part of the code: level H repairs it. A larger logo leaves no reserve for dirt (tested). */
export function qrCode(url, logo) {
  const { size: n, data } = QRCode.create(capitals(url), { errorCorrectionLevel: 'H' }).modules;
  const wide = 11, high = 7, left = (n - wide) / 2, top = (n - high) / 2, edge = 2, all = n + 2 * edge;
  const corners = [[0, 0], [n - 7, 0], [0, n - 7]];
  const dark = (x, y) => x < n && data[y * n + x] && !corners.some(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7)
    && !(logo && x >= left && x < left + wide && y >= top && y < top + high);
  let squares = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!dark(x, y)) continue;
    const from = x;
    while (dark(x + 1, y)) x++;
    squares += `M${from} ${y}H${x + 1}V${y + 1}H${from}z`;
  }
  const w = wide - .5, h = w * 466.07 / 735.84, colour = logo ? 'url(#glow)' : '#000';
  const glow = `<defs><radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="${n / 2}" cy="${n / 2}" r="${n * .62}"><stop offset=".2" stop-color="#960c18"/><stop offset=".85"/></radialGradient></defs>`;
  const mark = `<svg x="${(n - w) / 2}" y="${(n - h) / 2}" width="${w}" height="${h}" viewBox="0 0 735.84 466.07" fill="#8c0b16">${logo}</svg>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-edge} ${-edge} ${all} ${all}">${logo ? glow : ''}
<rect x="${-edge}" y="${-edge}" width="${all}" height="${all}" rx="2.4" fill="#e8e4e1"/>
<path d="${squares}" fill="${colour}" stroke="${colour}" stroke-width=".03"/>
${corners.map(([x, y]) => `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="1.7" fill="none" stroke="#000"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".9"/>`).join('')}
${logo ? mark : ''}</svg>`;
}
