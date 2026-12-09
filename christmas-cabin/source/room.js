import { roomObjects } from './objects.js';
import { backdropHotspots, bell, book, bow, hotDefs, snowman, stitch } from './hotspot-art.js';

function softShadow(id) {
  return '<radialGradient id="' + id + '"><stop stop-color="#150a06" style="stop-opacity:calc(.77 * var(--shadow-opacity))"/>' +
    '<stop offset=".64" stop-color="#150a06" style="stop-opacity:calc(.34 * var(--shadow-opacity))"/>' +
    '<stop offset="1" stop-color="#150a06" stop-opacity="0"/></radialGradient>';
}

// 照片中的石材、门窗、地板和针织袜直接作为远景，新增摆件与底图共用画板。
const defs = "" +
  '<linearGradient id="oak" x2=".26" y2="1"><stop stop-color="#b77740"/><stop offset=".32" stop-color="#794526"/><stop offset="1" stop-color="#32190f"/></linearGradient>' +
  '<linearGradient id="red-rug" x2=".15" y2="1"><stop stop-color="#741f23"/><stop offset=".54" stop-color="#611d24"/><stop offset="1" stop-color="#431620"/></linearGradient>' +
  '<linearGradient id="table-top" x2=".2" y2="1"><stop stop-color="#b57844"/><stop offset=".42" stop-color="#754425"/><stop offset="1" stop-color="#462617"/></linearGradient>' +
  '<linearGradient id="gift-shadow" x2=".75" y2="1"><stop stop-color="#ffd08b" stop-opacity=".16"/><stop offset=".56" stop-color="#42221a" stop-opacity="0"/><stop offset="1" stop-color="#1b0e0e" stop-opacity=".41"/></linearGradient>' +
  '<linearGradient id="ivory" x2=".72" y2=".8"><stop stop-color="#fff1d2"/><stop offset=".55" stop-color="#e9c59a"/><stop offset="1" stop-color="#9c633e"/></linearGradient>' +
  softShadow('cabin-shadow') +
  '<radialGradient id="gold-light"><stop stop-color="#fff3b1" stop-opacity=".95"/><stop offset=".25" stop-color="#ffd078" stop-opacity=".43"/><stop offset="1" stop-color="#ffd078" stop-opacity="0"/></radialGradient>' +
  '<pattern id="carpet-weave" width="7" height="5" patternUnits="userSpaceOnUse"><path d="M0 1h7M0 4h7" stroke="#ffd297" stroke-opacity=".13" stroke-width=".55"/><path d="M1 0v5m3-5v5" stroke="#260c14" stroke-opacity=".2" stroke-width=".68"/></pattern>' +
  '<path id="cabin-leaf" d="M0 0Q8-7 27-2Q21 0 12 5Q5 5 0 0Z"/>' + hotDefs;

function rug() {
  const emblems = Array.from({ length: 28 }, (_, index) => {
    const angle = index / 28 * Math.PI * 2;
    const x = Math.round(Math.cos(angle) * 302);
    const y = Math.round(Math.sin(angle) * 58);
    return '<path transform="translate(' + x + ' ' + y + ')" d="M-8 0l8-3 8 3-8 3ZM-6-4l6 2 6-2M-6 4l6-2 6 2" fill="#d49763" stroke="#dca975" stroke-width=".8" opacity=".69"/>';
  }).join('');
  return '<ellipse cy="4" rx="369" ry="84" fill="url(#cabin-shadow)"/>' +
    '<ellipse rx="339" ry="75" fill="#401318" stroke="#411913" stroke-width="4"/>' +
    '<ellipse rx="332" ry="71" fill="url(#red-rug)" stroke="#dbb37e" stroke-width="2.3"/>' +
    '<ellipse rx="325" ry="66" fill="url(#carpet-weave)" stroke="#b97450" stroke-width="1.2"/>' +
    '<ellipse rx="285" ry="54" fill="none" stroke="#d99965" stroke-width="1.1" opacity=".82"/>' +
    '<ellipse rx="276" ry="51" fill="none" stroke="#dc9e60" stroke-width=".9" stroke-dasharray="2 5" opacity=".65"/>' +
    emblems + '<ellipse cy="-18" rx="205" ry="33" fill="url(#cabin-shadow)" opacity=".66"/>';
}

function gift({ w, h, fill, side, top, ribbon, lidLanding: [lidX, floorY] }) {
  const x = -w / 2;
  const y = -h;
  const d = w * .214;
  const rise = h * .26;
  const tip = x + w;
  const opening = 'M' + [x, y] + 'L' + [x + d, y - rise] + 'H' + (tip + d) + 'L' + [tip, y] + 'Z';
  const lidY = floorY - y - 4;
  const lidTilt = Math.sign(lidX) * 47;
  return '<ellipse cx="3" cy="2" rx="' + w * .79 + '" ry="' + h * .31 + '" fill="url(#cabin-shadow)"/>' +
    '<ellipse class="gift-lid-shadow" cx="' + (lidX + d * .5) + '" cy="' + (floorY - rise * .28) + '" rx="' +
    w * .68 + '" ry="' + (rise * .57 + 3) + '" fill="url(#cabin-shadow)"/>' +
    '<path d="' + opening + '" fill="#49271f" stroke="' + top + '" stroke-width="2.2"/>' +
    '<path d="M' + [tip, y] + 'L' + [tip + d, y - rise] + 'V' + (-rise) + 'L' + [tip, 0] + 'Z" fill="' + side + '"/>' +
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2" fill="' + fill + '" stroke="#31171360"/>' +
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2" fill="url(#gift-shadow)"/>' +
    '<path d="M0 0V' + y + 'M' + [x + 1, y + h * .27] + 'H' + (tip - 1) + '" fill="none" stroke="' + ribbon + '" stroke-width="' + Math.max(w * .08, 4.8) + '"/>' +
    '<g class="gift-lid" style="--lid-slide:' + lidX + 'px;--lid-fall:' + lidY + 'px;--lid-tip:' + lidTilt +
    'deg"><path d="' + opening +
    '" fill="' + top + '" stroke="#3d1d13a0"/><path d="M' + [x, y] + 'H' + tip + 'v4H' + x + 'Z" fill="' + top +
    '" stroke="#3d1d1360"/><path d="M0 ' + y + 'L' + [d, y - rise] + '" stroke="' + ribbon + '" stroke-width="' + Math.max(w * .08, 4.8) + '"/>' +
    '<g transform="translate(' + (d * .62) + ' ' + (y - rise * .55) + ')"><path class="gift-ribbon" d="M0 0C-20 2-31-18-21-20Q-12-21 0 0C8-16 20-23 24-16Q28-5 0 0M0 0Q-9 6-13 12M0 0Q9 4 12 10" fill="none" stroke="' + ribbon + '" stroke-width="2.8" stroke-linecap="round"/></g></g>';
}

function shelf() {
  const books = [
    [-55, -53, 12, '#803b2c'], [-41, -49, 11, '#7b5e37'], [-28, -58, 12, '#414e3f'],
    [-14, -45, 8, '#965737'], [-3, -50, 14, '#6c3933'], [13, -55, 10, '#b07745'],
    [-54, 60, 11, '#443d46'], [-42, 54, 8, '#9a643f'], [-31, 63, 13, '#723a33'],
    [-15, 55, 11, '#48604c'], [-1, 57, 11, '#ac7444'], [11, 65, 13, '#503e39'],
  ].map(([x, y, w, color]) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (y < 0 ? 6 - y : 112 - y) +
    '" rx="1.8" fill="' + color + '" stroke="#190e0a" stroke-width="1"/><path d="M' + [x + 3, y + 13] + 'h' + (w - 6) +
    'm' + (6 - w) + ' 4h' + (w - 6) + '" stroke="#d9ac6d90" fill="none"/>').join('');
  return '<ellipse cx="7" cy="23" rx="90" ry="146" fill="url(#cabin-shadow)" opacity=".48"/>' +
    '<rect x="-64" y="-77" width="128" height="211" rx="6" fill="url(#oak)" stroke="#482616" stroke-width="2.4"/>' +
    '<rect x="-56" y="-67" width="112" height="190" rx="2" fill="#342015"/>' + books +
    '<g fill="url(#oak)" stroke="#c98f536f" stroke-width="1"><rect x="-70" y="-75" width="140" height="13" rx="3"/>' +
    '<rect x="-66" y="6" width="132" height="12" rx="3"/><rect x="-69" y="112" width="138" height="14" rx="3"/></g>' +
    '<g transform="translate(40 -12)"><ellipse cy="14" rx="12" ry="4" fill="#d49654"/><path d="M-9 12L-7-1H7l2 13Z" fill="#a65f36"/>' +
    '<path d="M0-15v20m-6-16L0-4l7-7m-9-6 2 7 5-6" fill="none" stroke="#64844f" stroke-width="1.6"/></g>';
}

function wreath() {
  const stems = Array.from({ length: 24 }, (_, index) =>
    '<g transform="rotate(' + index * 15 + ') translate(0 -39) rotate(14)">' +
    '<use href="#cabin-leaf" fill="' + ['#233920', '#3c5430', '#475e32', '#2e4228'][index % 4] + '"/>' +
    '<path d="M-2 0h27M5 0l5-5m0 5 5 5m0-5 6-5" stroke="#849250" stroke-width=".8" opacity=".74"/>' +
    (index % 3 === 0 ? '<circle cx="10" cy="4" r="2.8" fill="#aa3431"/><circle cx="13" cy="2" r="2.5" fill="#d25d40"/>' : '') + '</g>').join('');
  return '<ellipse cx="3" cy="6" rx="54" ry="52" fill="url(#cabin-shadow)"/>' +
    '<circle r="39" fill="none" stroke="#313722" stroke-width="11"/>' + stems +
    '<path d="M0 40l-16-8 1 16 13-4-8 13 7-3 4-12 7 13 7-4-12-10 16 5-3-17Z" fill="#ad4a37" stroke="#d58553" stroke-width=".7"/>';
}

function miniature() {
  return '<ellipse cy="1" rx="15" ry="4" fill="url(#cabin-shadow)"/><circle cy="-11" r="10" fill="url(#ivory)"/>' +
    '<circle cy="-23" r="7" fill="url(#ivory)"/><path d="M-8-26H8M-4-28v-6h9l2 7" stroke="#422823" stroke-width="2.4"/>' +
    '<path d="M-5-18h10l-1 5" stroke="#a94b3c" stroke-width="2" fill="none"/><circle cy="-11" r="1.2" fill="#4c2e26"/>';
}

function table() {
  return '<ellipse cy="1" rx="128" ry="30" fill="url(#cabin-shadow)"/>' +
    '<path d="M-75-63l-7 61h10l18-59M66-61L76 2h12l-3-65M-29-61l-1 38 7 2 10-41" fill="url(#oak)" stroke="#371f14" stroke-width="2"/>' +
    '<path d="M-99-78Q-1-58 99-78V-65Q8-42-99-64Z" fill="url(#oak)" stroke="#3d2016" stroke-width="2"/>' +
    '<ellipse cy="-78" rx="100" ry="27" fill="url(#table-top)" stroke="#ce925b" stroke-width="2"/>' +
    '<path d="M-93-79q79-20 181 0M-90-69q79-18 165-1M-70-63q65-13 124-1" fill="none" stroke="#f2b97933"/>';
}

function gingerbread({ small }) {
  return '<g transform="scale(' + (small ? '.86' : '1') + ')"><ellipse cy="2" rx="22" ry="6" fill="#a5744d" stroke="#d2a676" stroke-width="1.4"/>' +
    '<g class="prop-motion cookie-body"><path d="M-4-12Q-11-20-6-26Q0-31 6-25Q10-20 4-13L13-8Q16-3 10-2L4-5l2 8q-3 4-7 0l-2-5-3 4q-5 4-8-1l4-9-6 3q-5-1-2-5Z" fill="#b57843" stroke="#784322" stroke-width="1.7"/>' +
    '<path d="M-4-23h.1m6 0h.1M-1-11h.1m-1 4h.1" stroke="#fff1cf" stroke-width="1.9" stroke-linecap="round"/>' +
    '<path class="cookie-smile" d="M-4-20q3 3 6 0" stroke="#fff0c4" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
    '<ellipse class="cookie-surprise" cx="-1" cy="-19" rx="1.7" ry="1.9" fill="#fff0c4"/></g></g>';
}

function cocoa({ berry }) {
  return '<ellipse cy="0" rx="31" ry="7" fill="url(#cabin-shadow)"/><path d="M18-31Q42-34 32-15Q27-10 18-12" stroke="' + (berry ? '#bb6658' : '#d2a67a') + '" stroke-width="4" fill="none"/>' +
    '<path d="M-19-34l3 28q16 11 34 0l4-28Z" fill="' + (berry ? '#a84b42' : 'url(#ivory)') + '" stroke="#70432b" stroke-width="1"/>' +
    '<ellipse cy="-34" rx="21" ry="7" fill="' + (berry ? '#e4a581' : '#eed3ac') + '"/><ellipse cy="-33" rx="17" ry="5" fill="#573323"/>' +
    '<path d="M-8-31l4-4 4 3 5-3 6 2-4 3" stroke="#f9e5b9" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M-10-16h20m-16-8 12 16m0-16L-6-8" stroke="' + (berry ? '#ffca98' : '#9d4939') + '" stroke-width="1.2"/>';
}

function pinecone() {
  return '<ellipse cy="1" rx="20" ry="5" fill="url(#cabin-shadow)"/><g class="prop-motion"><g transform="rotate(-24)"><ellipse cy="-10" rx="13" ry="19" fill="#6a421f"/>' +
    '<path d="M-8-21q8 9 16 0m-20 5q12 10 24 0m-24 6q12 11 24 0m-21 5q9 9 18 0" fill="none" stroke="#ba8550" stroke-width="2.1"/>' +
    '</g></g>';
}

function musicbox() {
  return '<ellipse cy="1" rx="27" ry="7" fill="url(#cabin-shadow)"/><rect x="-27" y="-23" width="51" height="22" rx="3" fill="url(#oak)" stroke="#49291a"/>' +
    '<path d="M-27-23l11-7h48l-8 7Z" fill="#9f6035" stroke="#cd975e"/><path d="M24-23l8-7v21l-8 9" fill="#4d2b1b"/>' +
    '<ellipse cx="2" cy="-28" rx="12" ry="3.8" fill="#6d3c22" stroke="#e0a565" stroke-width="1"/>' +
    '<ellipse id="music-glint" cx="2" cy="-28" rx="4" ry="1.4" fill="#ffe2a0"/>' +
    '<path d="M-11-17h18v10h-18zM-4-17v5q-4-1-4 2m4-7 5-1v5q-4-1-4 2" stroke="#d7aa62" fill="none" stroke-width="1.1"/>' +
    '<g id="music-turn" transform="translate(2 -33)"><path d="M0 4v-13" stroke="#e4af64" stroke-width="2"/>' +
    '<path d="M0-24l3.1 6.4 7.3 1-5.3 5.1 1.3 7.1L0-8l-6.4 3.6 1.3-7.1-5.3-5.1 7.3-1z" fill="url(#ivory)" stroke="#ad6d35" stroke-width="1.1"/></g>';
}

function fire() {
  return '<g transform="translate(-190 -660)" stroke-linecap="round">' +
    '<path d="M121 654l117-12m-63 16 104-10" stroke="#381e15" stroke-width="13"/>' +
    '<path d="M128 651l98-10m-55 14 100-10" stroke="#a14c27" stroke-width="3"/>' +
    '<path d="M144 650l12-2m55 4 15-2m13-4 12-1" stroke="#f29947" stroke-width="2"/></g>';
}

function stringLights({ width, dip, phase }, config) {
  return '<path class="background-prop" d="M0 0Q' + [width / 2, dip * 2] + ' ' + [width, 0] + '" fill="none" stroke="#57432b" stroke-width="1.25"/>' +
    Array.from({ length: 11 }, (_, i) => {
      const t = (i + .45) / 11;
      const x = width * t;
      const h = dip * 4 * t * (1 - t);
      const group = (i + phase) % config.wallLights.groups;
      const delay = -config.wallLights.period * group / config.wallLights.groups;
      return '<g class="cabin-bulb" style="--delay:' + delay + 's" transform="translate(' + [x, h] + ')">' +
        '<circle r="11.4" fill="url(#gold-light)"/><path d="M0 0v4" stroke="#a67f4f" stroke-width="1.2"/><ellipse cy="5" rx="2.4" ry="3" fill="#ffe0a1"/></g>';
    }).join('');
}

const renderers = { rug, gift, shelf, wreath, figure: miniature, table, gingerbread, cocoa, pinecone, musicbox, fire,
  stringLights, bell, book, bow, snowman, stitch };

export function mountRoom(config) {
  const backgroundProps = document.querySelector('#background-props');
  const foregroundProps = document.querySelector('#foreground-props');
  const groups = [...roomObjects].sort((a, b) => a.position.z - b.position.z)
    .filter(({ type }) => renderers[type])
    .map(({ id, name, type, position: { x, y, z }, appearance }) => {
      const shade = z < 4 && type !== 'stringLights' ? ' class="background-prop"' : '';
      return {
        depth: z,
        markup: '<g' + shade + ' data-scene-id="' + id + '" aria-label="' + name + '" transform="translate(' + [x, y] + ')"><g class="prop-art">' +
          renderers[type](appearance, config, id) + '</g></g>',
      };
    });
  backgroundProps.innerHTML = '<defs>' + defs + '</defs>' +
    groups.filter(({ depth }) => depth < 4).map(({ markup }) => markup).join('') + backdropHotspots();
  foregroundProps.innerHTML = '<defs>' + softShadow('foreground-shadow') + '</defs>' +
    groups.filter(({ depth }) => depth >= 4).map(({ markup }) => markup.replaceAll('url(#cabin-shadow)', 'url(#foreground-shadow)')).join('');
  backgroundProps.querySelector('#stocking-backdrop').setAttribute('href', document.querySelector('#stocking-source').src);
}
