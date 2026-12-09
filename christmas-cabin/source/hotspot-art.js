import { candles, stockings } from './hotspot-data.js';

export const star = 'M0-9 2.6-2.9 9-2.5 4 1.7 5.7 8 0 4.5-5.7 8-4 1.7-9-2.5-2.6-2.9Z';
export const heart = 'M0 7C-13-1-9-11-3-8L0-5 3-8C9-11 13-1 0 7Z';

const starRays = [
  [-7, 20, 30], [37, 19, 27], [78, 22, 32], [128, 19, 28],
  [171, 21, 31], [215, 20, 29], [259, 22, 31], [307, 19, 27],
].map(([angle, inner, outer], index) =>
  `<g transform="rotate(${angle})"><path class="reward-star-ray" style="--ray-delay:${index * -.23}s"
    d="M0 -${inner - 1}Q-1.1 -${inner + 1} 0 -${outer}Q1.1 -${inner + 1} 0 -${inner - 1}Z"
    fill="${index % 3 === 0 ? '#fff5ce' : '#ffc76b'}"/></g>`).join('');

export function rewardStarArt(id) {
  const aura = 'reward-aura-' + id;
  const metal = 'reward-metal-' + id;
  return `<defs>
    <radialGradient id="${aura}">
      <stop stop-color="#ffe9a7" stop-opacity=".48"/>
      <stop offset=".58" stop-color="#ffc562" stop-opacity=".26"/>
      <stop offset="1" stop-color="#ffad44" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${metal}" x2=".8" y2="1">
      <stop stop-color="#fff5c4"/>
      <stop offset=".52" stop-color="#ffc657"/>
      <stop offset="1" stop-color="#e99236"/>
    </linearGradient>
  </defs>
  <circle r="23" fill="url(#${aura})"/>
  <circle r="16.3" fill="none" stroke="#ffe0a0" stroke-width=".58" opacity=".57"/>
  <g transform="rotate(-27)" fill="none" stroke-linecap="round">
    <ellipse rx="21" ry="7.5" stroke="#ffcb76" stroke-width=".67" opacity=".66"/>
    <ellipse class="reward-star-orbit-glint" rx="21" ry="7.5" pathLength="100"
      stroke="#fff4c9" stroke-width="1.08" stroke-dasharray="17 83"/>
  </g>
  <g class="reward-star-face">
    <path d="${star}" fill="url(#${metal})" stroke="#ffedb9" stroke-width=".82" stroke-linejoin="round"/>
    <path d="M0-9 0 .4 9-2.5 2.6-2.9ZM0 .4-5.7 8 0 4.5 5.7 8Z" fill="#fff5d0" opacity=".69"/>
  </g>
  <path d="M21 0A21 7.5 0 0 1-21 0" transform="rotate(-27)" fill="none" stroke="#fff0b8"
    stroke-width=".8" stroke-linecap="round" opacity=".9"/>
  ${starRays}`;
}

const candySpiral = Array.from({ length: 97 }, (_, index) => {
  const fraction = index / 96;
  const radius = .48 + 7.12 * fraction;
  const angle = -.66 + Math.PI * 4.45 * fraction;
  const x = (Math.cos(angle) * radius).toFixed(2);
  const y = (Math.sin(angle) * radius).toFixed(2);
  return (index ? 'L' : 'M') + x + ' ' + y;
}).join('');

const candyRays = [[-83, 21], [-45, 18], [-11, 23], [32, 20], [79, 22], [119, 19], [148, 21], [228, 20]].map(([angle, tip], index) =>
  `<g transform="rotate(${angle})"><path class="reward-candy-ray" d="M-.62-11Q-.4-15 .28-${tip}Q.34-15 .58-11Q0-10-.62-11Z"
    fill="${index % 3 ? '#ffc272' : '#fff3c6'}"/></g>`).join('');

const sugarGrains = [
  [-95, 13, .63], [-66, 20, .47], [-39, 25, .55], [-21, 15, .71], [9, 25, .57], [40, 16, .81], [58, 24, .63],
  [93, 17, .57], [121, 25, .67], [141, 14, .62], [162, 21, .62], [198, 19, .57], [246, 24, .51], [268, 16, .70],
].map(([angle, radius, size], index) =>
  `<g transform="rotate(${angle})"><circle class="reward-candy-sugar" cy="-${radius}" r="${size}"
    style="--sugar-delay:${65 + (index * 71) % 365}ms" fill="${['#fff1bc', '#ffb9c3', '#ffd489'][index % 3]}"/></g>`).join('');

export function rewardLollipopArt(id) {
  const candy = 'reward-candy-' + id;
  const light = 'reward-candy-light-' + id;
  return `<defs>
    <linearGradient id="${candy}" x1=".18" y1="0" x2=".83" y2="1">
      <stop stop-color="#ffb7a2"/><stop offset=".46" stop-color="#f46f7c"/><stop offset="1" stop-color="#bd3b59"/>
    </linearGradient>
    <radialGradient id="${light}">
      <stop stop-color="#ffd398" stop-opacity=".58"/><stop offset=".62" stop-color="#fba16e" stop-opacity=".23"/>
      <stop offset="1" stop-color="#ffac64" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g transform="translate(0 -4.2)">
    <circle r="17" fill="url(#${light})"/>
    ${candyRays}${sugarGrains}
    <g class="reward-candy-body">
      <path d="M-1.25 6Q0 4.8 1.25 6V18.8Q.2 19.8-1.25 18.8Z" fill="#edcc97" stroke="#a76354" stroke-width=".48"/>
      <path d="M-.5 7V18.6" fill="none" stroke="#fff0cc" stroke-width=".52" stroke-linecap="round"/>
      <circle r="8.65" fill="url(#${candy})" stroke="#ffd4ad" stroke-width=".58"/>
      <path d="${candySpiral}" fill="none" stroke="#aa3453" stroke-width="1.7" stroke-linecap="round" opacity=".47"/>
      <path d="${candySpiral}" fill="none" stroke="#ffedc9" stroke-width="1.15" stroke-linecap="round"/>
      <path class="reward-candy-gloss" d="M-7.25-2.9Q-6.5-5.6-3.75-7" fill="none" stroke="#fff2d5"
        stroke-width="1" stroke-linecap="round"/>
    </g>
  </g>`;
}

export function giftCharm(index) {
  const marks = [
    '<path d="' + star + '" fill="#ffd57e"/>',
    '<path d="M-9 5Q-5 3-5-4Q0-13 5-4Q5 3 9 5ZM-2 6Q0 12 2 6" fill="#f1bc66"/>',
    '<path d="M0-12 7-2H4L10 6H2V10H-2V6H-10L-4-2H-7Z" fill="#81aa6c"/>',
    '<path d="' + heart + '" fill="#e87577"/>',
    '<path d="M0-10V10M-8-5 8 5M8-5-8 5M-3-7 0-4 3-7M-3 7 0 4 3 7" fill="none" stroke="#d2efff" stroke-width="2"/>',
    '<path d="M-8-5H8V8H-8Z" fill="#d88d70"/><path d="M0 8V-5M-9-2H9M0-5Q-12-8-6-11Q-2-12 0-5Q2-12 6-11Q12-8 0-5" fill="none" stroke="#ffe2a0" stroke-width="2"/>',
  ];
  return '<g stroke="#70402a" stroke-width=".65" stroke-linejoin="round">' + marks[index % marks.length] + '</g>';
}

export function bell({ small } = {}) {
  return '<g transform="scale(' + (small ? '.73' : '1') + ')"><path d="M0-13v12" stroke="#b63730" stroke-width="3" stroke-linecap="round"/>' +
    '<g class="prop-motion bell-body"><path d="M0-3Q9-3 9 8L14 15Q0 19-14 15L-9 8Q-9-3 0-3Z" fill="url(#bell-gold)" stroke="#6f3c24" stroke-width="1.5"/>' +
    '<ellipse cy="15" rx="13" ry="3" fill="#8c5628" stroke="#d4a259"/><circle cy="18" r="3.5" fill="#e7b057"/>' +
    '<path d="M-5 9Q-6 2-2 0" fill="none" stroke="#fff0b0" stroke-width="1.6" stroke-linecap="round"/></g></g>';
}

export function bow() {
  return '<g class="prop-motion bow-body" stroke="#643323" stroke-width="1.35" stroke-linejoin="round">' +
    '<path d="M-2 0Q-8 10-19 19L-8 17-3 21 3 4Q8 14 16 19L14 13 21 12 5 0Z" fill="#96382f"/>' +
    '<path d="M0 0Q-15-18-24-11Q-31-2-21 7Q-15 10 0 1Q15 10 21 7Q31-2 24-11Q15-18 0 0Z" fill="#bb4a3b"/>' +
    '<path d="M-19-5Q-13 2-3 1M19-5Q13 2 3 1" fill="none" stroke="#e08468"/><ellipse rx="4.5" ry="5" fill="#dc795b"/></g>';
}

export function book() {
  return '<g class="prop-motion"><path d="M-7-36H11V0H-7Z" fill="#904635" stroke="#3e2520" stroke-width="1.4"/>' +
    '<g class="book-pages"><path d="M-7-34Q1-37 14-32V-2Q0-5-7-2Z" fill="#efcf94" stroke="#a66c40"/>' +
    '<path d="M-4-28Q1-30 9-27M-4-23Q2-25 10-22M-4-18Q2-20 10-17M-4-13Q2-15 9-12" fill="none" stroke="#a67d54"/></g>' +
    '<g class="book-cover"><path d="M-8-36H11V-1H-8Z" fill="#8b4939" stroke="#542d23"/>' +
    '<path d="M-5-31H8M-5-27H8M-5-6H8M1-19l3 3-3 3-3-3Z" fill="none" stroke="#e2ad6a" stroke-width="1.5"/></g></g>';
}

export function stitch() {
  return '<g class="prop-motion" fill="none" stroke="#dbaa70" stroke-width="1.15">' +
    '<path d="M-18 0-9-4 0 0 9-4 18 0 9 4 0 0-9 4Z M0 0-5-5 0-10 5-5 0 0 5 5 0 10-5 5Z"/>' +
    '<path d="M-12-2-9 0-12 2M12-2 9 0 12 2" stroke="#f5c487"/></g>';
}

export function snowman({ red }) {
  return '<g fill="#dceeff" stroke="#aecfed" stroke-width=".7">' +
    '<ellipse rx="13" ry="2.5" fill="#789fc8" opacity=".55" stroke="none"/><ellipse cy="-7.4" rx="9.2" ry="8.1"/>' +
    '<path d="M-7-9l-6-6m3 3-2-5" fill="none" stroke="#634b3e" stroke-width="1.3" stroke-linecap="round"/>' +
    '<g transform="translate(7 -11)"><path class="snowman-arm prop-motion" d="M0 0l6-3m-1 1 2-4m-1 3 3 0" fill="none" stroke="#665044" stroke-width="1.4" stroke-linecap="round"/></g>' +
    '<circle cy="-18.5" r="6.5"/><path d="M-7-23H7L4-25 3-29H-4L-5-25Z" fill="#35364c" stroke="#24283b"/>' +
    '<path d="M-6-14Q0-11 6-14L4-11 4-7 1-10Q-3-11-6-12" fill="' + (red ? '#bc5752' : '#478f94') + '" stroke="none"/>' +
    '<path d="M-2.1-19h.1m3.8 0h.1M.4-8h.1m0 3h.1" stroke="#413b41" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M1-17l5 1.5-5 .6Z" fill="#ed9c62" stroke="none"/></g>';
}

export const hotDefs = '<linearGradient id="bell-gold"><stop stop-color="#a9652e"/>' +
  '<stop offset=".45" stop-color="#f6ce76"/><stop offset=".7" stop-color="#d4a058"/><stop offset="1" stop-color="#9d5f2a"/></linearGradient>' +
  '<radialGradient id="candle-aura"><stop stop-color="#ffd580" stop-opacity=".53"/>' +
  '<stop offset=".44" stop-color="#ffad52" stop-opacity=".22"/><stop offset="1" stop-color="#ff9b44" stop-opacity="0"/></radialGradient>';

export function backdropHotspots() {
  const sockParts = stockings.map(({ id, pivot: [x, y], hit: [left, top, width, height], outline }) =>
    '<clipPath id="' + id + '-art"><path d="' + outline + '"/></clipPath>' +
    '<clipPath id="' + id + '-hit" clipPathUnits="objectBoundingBox"><path transform="scale(' +
    1 / width + ' ' + 1 / height + ') translate(' + -left + ' ' + -top + ')" d="' + outline + '"/></clipPath>').join('');
  const sockArt = stockings.map(({ id, pivot: [x, y] }, index) =>
    '<g data-scene-id="' + id + '">' +
    '<g transform="translate(' + x + ' ' + y + ')"><path class="background-prop" d="M-1-25q-3 2-2 10" fill="none" stroke="#c69c69" stroke-width="2" stroke-linecap="round"/>' +
    '<g class="sock-swing prop-motion"><path class="background-prop" d="M0 2Q-7-9-3-18Q2-20 3-14L2 3" fill="none" stroke="' +
    ['#a93227', '#a5382b', '#96824e'][index] + '" stroke-width="3.1"/><g transform="translate(' + -x + ' ' + -y + ')" clip-path="url(#' +
    id + '-art)"><use class="sock-texture" href="#stocking-backdrop"/></g></g></g></g>').join('');
  const candleArt = candles.map(({ id, x, waxY, flame }, i) => {
    const height = flame;
    const mask = ['#a26739', '#634028', '#e1a85b'][i];
    return '<g data-scene-id="' + id + '" transform="translate(' + x + ' ' + waxY + ')">' +
      '<path class="candle-cover background-prop" d="M-3 .7Q-4-3-2.7-' + (height - 1) + 'L.4-' + (height + 2) +
      'Q3.9-' + (height - 1) + ' 3.2 .6Z" fill="' + mask + '"/>' +
      '<path class="background-prop" d="M0 1 .15-3" stroke="#583720" stroke-width=".95" stroke-linecap="round"/>' +
      '<g class="candle-light prop-motion"><ellipse cy="-5" rx="' + (i === 2 ? 17 : 24) +
      '" ry="' + (i === 2 ? 22 : 29) + '" fill="url(#candle-aura)"/>' +
      '<path d="M0 .1C-4.1-1.4-2.4-5.5 .1-' + height +
      'Q4-5.3 2.2-1.1Z" fill="#ffd072"/><path d="M0-.3Q-1.55-2.5 .3-' + (height * .62) +
      'Q1.6-1.6 0-.3Z" fill="#fff2bd"/></g></g>';
  }).join('');
  return '<defs><image id="stocking-backdrop" width="1600" height="900" preserveAspectRatio="none"/>' +
    sockParts + '</defs>' + sockArt + candleArt;
}
