import sleigh from './santa-sleigh.webp';

// All three designs share a set of small print blocks. Only the selected card is mounted.
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const stamp = (id, x, y, scale = 1, angle = 0) =>
  `<use href="#cc-${id}" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"/>`;

const blocks = `<svg aria-hidden="true" width="0" height="0" class="card-palette">
  <defs>
    <linearGradient id="cc-gold" x2="1" y2=".12">
      <stop stop-color="#6d2d0d"/><stop offset=".07" stop-color="#cb7821"/><stop offset=".16" stop-color="#ffde80"/>
      <stop offset=".29" stop-color="#fff5bf"/><stop offset=".39" stop-color="#edb344"/><stop offset=".62" stop-color="#a95414"/>
      <stop offset=".76" stop-color="#f6b748"/><stop offset=".9" stop-color="#ffeab0"/><stop offset="1" stop-color="#a75a19"/>
    </linearGradient>
    <linearGradient id="cc-velvet" x1=".15" x2=".4" y2="1">
      <stop stop-color="#ff8568"/><stop offset=".16" stop-color="#e63b35"/><stop offset=".38" stop-color="#ad0c26"/>
      <stop offset=".69" stop-color="#64091f"/><stop offset=".82" stop-color="#8d081e"/><stop offset="1" stop-color="#f84c37"/>
    </linearGradient>
    <linearGradient id="cc-leaf" x2=".35" y2="1">
      <stop stop-color="#73a16d"/><stop offset=".35" stop-color="#25634a"/><stop offset="1" stop-color="#032f2b"/>
    </linearGradient>
    <linearGradient id="cc-snow" x2=".23" y2="1">
      <stop stop-color="#fffff3"/><stop offset=".53" stop-color="#f5f7ff"/><stop offset="1" stop-color="#a1bfdb"/>
    </linearGradient>
    <radialGradient id="cc-berry" cx=".28" cy=".26" r=".73">
      <stop stop-color="#fff6bd"/><stop offset=".25" stop-color="#ff6140"/><stop offset=".73" stop-color="#c91323"/><stop offset="1" stop-color="#790e25"/>
    </radialGradient>
    <radialGradient id="cc-halo">
      <stop stop-color="#fff6bb"/><stop offset=".25" stop-color="#ffda76" stop-opacity=".7"/><stop offset="1" stop-color="#ffa43b" stop-opacity="0"/>
    </radialGradient>
    <path id="cc-star" d="M0-17L3-4L14 0L3 4L0 17L-3 4L-14 0L-3-4Z"/>
    <g id="cc-flake" stroke="currentColor" fill="none" stroke-width="2.4" stroke-linecap="round">
      ${repeat(6, i => `<path transform="rotate(${i * 60})" d="M0 0V-35M-8-28L0-20L8-28M-6-17L0-11L6-17"/>`)}
      <circle r="8"/>
    </g>
    <g id="cc-fir">
      <ellipse cy="-1" rx="34" ry="4" fill="currentColor" opacity=".21"/>
      <path d="M-3 0H3L5-33H-5Z" fill="#3c2933"/>
      ${repeat(5, i => `<g transform="translate(0 ${-8-i*21}) scale(${1-i*.16} ${1-i*.095})">
        <path fill="currentColor" d="M0-64Q-6-46-16-34L-11-35Q-18-21-33-15L-28-14Q-32-8-44-4L-35-2L-38 2L-15-1L-17 2L-2-1L13 3L11 0L40 3L35-2L44-3Q30-11 27-21L33-19Q15-37 0-64Z"/>
        <path fill="url(#cc-snow)" d="M0-65Q-9-43-17-38Q-17-34-12-36Q-21-21-31-19L-29-16L-41-9Q-33-4-25-10Q-18-8-12-16L-3-12L8-16Q18-8 27-12Q35-6 40-10Q29-17 23-28L28-26Q12-39 0-65Z"/>
        <path d="M1-59Q2-34 12-29L7-30Q12-20 21-17L15-17Q19-8 33-6L25-7L34-1L3-5Z" fill="#4b7ba9" opacity=".28"/>
        <path d="M-35-10L-23-15L-22-13L-10-21L-8-18L-1-23" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2.4"/>
      </g>`)}
    </g>
    <g id="cc-pine" stroke-linecap="round" fill="none">
      <path d="M0 0Q60-12 132-4" stroke="#89602d" stroke-width="3"/>
      ${repeat(22, i => {
        const length = 31 - i * .72;
        const height = (16 + (i * 19) % 13) * (1 - i / 32);
        return `<path transform="translate(${i*5} ${-7*Math.sin(i*.103)})" stroke="${['#0a3d32','#538158','#1c684d','#849b5e'][i%4]}"
          d="M0 0q${length*.72} ${-height*.38} ${length} ${-height}M2 0q${length*.66} ${height*.3} ${length} ${height}" stroke-width="2.5"/>`;
      })}
    </g>
    <g id="cc-holly">
      <path fill="url(#cc-leaf)" stroke="#c69d49" stroke-width="1" d="M0 0Q18-8 14-21Q40-13 44-31Q63-20 86-21Q65-6 64 11Q45 3 37 24Q27 11 0 0Z"/>
      <path fill="#c9dd92" opacity=".22" d="M4 0Q35-9 84-21Q66-7 64 11Q45 3 37 24Q27 11 4 0Z"/>
      <path stroke="#e5cb7d" d="M4 0Q45-5 82-20M25-4L20-13M41-8L46-19M34-5L38 11M51-10L57 1" fill="none"/>
    </g>
    <g id="cc-fruit" fill="url(#cc-berry)">
      <circle cx="-10" cy="-3" r="10"/><circle cx="9" cy="-6" r="11"/><circle cy="10" r="10"/>
    </g>
  </defs>
</svg>`;

function glimmers() {
  return `<svg class="card-glimmers" viewBox="0 0 900 530" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${repeat(2, group => `<g class="card-twinkle" style="animation-delay:${-group*1.9}s">
      ${repeat(45, i => {
        const x = (i*157 + group*169+17)%897;
        const y = (i*i*83 + group*191+55)%527;
        return `<circle cx="${x}" cy="${y}" r="${(i%4+2)*.29}"/>`;
      })}
      ${[[42,94],[135,198],[194,50],[326,337],[802,185],[855,65]].map(([x,y],i) =>
        stamp('star', x + group*30, y + group*88, i%2 ? .21 : .46)).join('')}
    </g>`)}
  </svg>`;
}

function inscription(first, last, wish) {
  const [line, ending] = wish.split('，');
  return `<div class="card-message">
    <div class="card-title" lang="en">${first} <em>${last}</em></div>
    <svg viewBox="0 0 260 24" aria-hidden="true">
      <g id="cc-flourish">
        <path fill="none" stroke="currentColor" d="M0 12H66C86 12 86 1 80 4C74 7 88 18 115 12C104 21 94 21 94 17"/>
        <path d="M61 12Q75 14 83 20Q69 21 61 12ZM96 4Q110 4 115 11Q104 12 96 4Z"/>
        <circle cx="119" cy="12" r="1.4"/>
      </g>
      <use href="#cc-flourish" transform="translate(260 0) scale(-1 1)"/>
      ${stamp('star',130,12,.67)}
    </svg>
    <p><span>${line}，</span><span>${ending}</span></p>
  </div>`;
}

function forestFringe(color) {
  const trees = [[12,19,61], [28,27,47], [50,16,68], [63,29,36], [86,21,51]];
  const grove = trees.map(([left, floor, height]) => `
    <svg viewBox="-46 -132 92 134" style="left:${left}%;bottom:${floor}%;height:${height}%"><use href="#cc-fir"/></svg>`
  ).join('');
  return `<div class="card-fringe" style="color:${color}" aria-hidden="true">${grove}</div>
    <div class="card-fringe card-fringe-end" style="color:${color}" aria-hidden="true">${grove}</div>`;
}

function village() {
  return `
    <svg class="card-aurora" viewBox="0 0 960 380" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="cc-curtain" x1="0" y1="0" x2=".08" y2="1">
          <stop stop-color="#04c8db" stop-opacity="0"/><stop offset=".47" stop-color="#04c8db" stop-opacity=".02"/>
          <stop offset=".8" stop-color="#49fdd3" stop-opacity=".28"/><stop offset=".97" stop-color="#a0efed" stop-opacity=".46"/>
        </linearGradient>
        <linearGradient id="cc-afterglow" x2="0" y2="1">
          <stop stop-color="#987be1" stop-opacity="0"/><stop offset=".58" stop-color="#ae9eff" stop-opacity=".04"/>
          <stop offset="1" stop-color="#d49aee" stop-opacity=".56"/>
        </linearGradient>
        <path id="cc-ripple" d="M-50 -40H1040V120C720 64 638 358 327 253S65 149-50 196Z"/>
        <path id="cc-wave" d="M-50 -20H1040V307C775 403 651 203 350 275S95 355-50 317Z"/>
      </defs>
      <g fill="url(#cc-curtain)" opacity=".6">
        ${repeat(6, i => stamp('ripple', -i*6, i*5))}
      </g>
      <g fill="url(#cc-afterglow)" opacity=".57">
        ${repeat(5, i => stamp('wave', i*8, -i*6))}
      </g>
    </svg>
    <svg class="card-polar-star" viewBox="0 0 180 180" aria-hidden="true">
      <g stroke="#ffeaba" fill="none">
        <path opacity=".56" d="M8 135L30 94L93 72L127 21L174 12"/>
        <circle cx="93" cy="72" r="36" opacity=".25" stroke-dasharray="2 5"/>
      </g>
      <g fill="#fff8dc">
        <circle cx="8" cy="135" r="2"/><circle cx="30" cy="94" r="3"/><circle cx="174" cy="12" r="2"/>
        ${stamp('star',127,21,.5)}
        <g transform="translate(93 72)">
          <circle class="card-twinkle" r="60" fill="url(#cc-halo)"/>
          ${stamp('star',0,0,.95,45)}
          <path d="M0-44L4-4 28 0 4 4 0 56-4 4-28 0-4-4Z"/>
        </g>
      </g>
    </svg>
    <div class="card-moon"></div>
    <img class="card-sleigh" draggable="false" alt="" src="${sleigh}">
    ${inscription('Silent','Night','愿你平安喜乐，岁岁常欢愉')}
    <svg class="card-mountains" viewBox="0 0 960 300" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="cc-ridge" x2="0" y2="1">
          <stop stop-color="#7489b1"/><stop offset=".55" stop-color="#2d4a7d"/><stop offset="1" stop-color="#142a4a"/>
        </linearGradient>
      </defs>
      <path fill="url(#cc-ridge)" d="M0 47L100 14L180 72L230 48L359 133L465 81L604 114L730 45L789 79L920 0L960 28V300H0Z"/>
      <path fill="#edceca" d="M0 47L100 14L180 72L106 35L105 52L77 33ZM631 98L730 45L788 79L730 62L701 80L699 70ZM789 79L920 0L960 28L918 19L899 44L890 32Z"/>
      <path fill="#223d69" d="M0 95L100 60L342 154L466 99L631 149L688 95L779 121L960 44V300H0Z"/>
      <path fill="#729abe" d="M0 152Q195 115 407 185T960 138V300H0Z"/>
    </svg>
    <div class="card-landscape card-landscape-night">
      <svg class="card-ground" viewBox="0 0 1000 350" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#d2e9f8" d="M0 221Q132 185 300 223T722 211Q866 177 1000 202V350H0Z"/>
        <path fill="#accfe8" d="M0 257Q188 224 385 257T1000 236V350H0Z"/>
        <path fill="#e8f6ff" d="M0 274Q135 242 289 268Q430 289 610 256T1000 274V350H0Z"/>
        <path fill="#c2d8ef" d="M0 303Q125 332 287 299Q412 276 590 309T1000 291V350H0Z"/>
        <path fill="#fffaf1" d="M0 313Q134 331 224 320T477 350H0ZM677 350Q874 327 1000 303V350Z"/>
      </svg>
      ${forestFringe('#2b5275')}
      <svg class="card-village" viewBox="0 0 1000 350" aria-hidden="true">
        <defs>
          <linearGradient id="cc-wood" x2="0" y2="1">
            <stop stop-color="#401f39"/><stop offset=".45" stop-color="#743235"/><stop offset=".9" stop-color="#ae5530"/><stop offset="1" stop-color="#502737"/>
          </linearGradient>
          <linearGradient id="cc-path" x1=".2" y1="0" x2=".3" y2="1">
            <stop stop-color="#eab37d"/><stop offset=".42" stop-color="#998baf"/><stop offset="1" stop-color="#7596be"/>
          </linearGradient>
          <g id="cc-fence">
            <path fill="none" d="M0-10Q69-20 151-6M0-23Q67-33 151-19" stroke="#573a3d" stroke-width="5"/>
            <path fill="none" d="M0-27Q67-37 151-23" stroke="#fff7f0" stroke-width="5" stroke-linecap="round"/>
            ${repeat(5, i => `<g transform="translate(${37*i} ${i*i*.9-2.6*i})">
              <rect x="-4" y="-36" width="8" height="38" rx="2" fill="#643b3b"/>
              <rect x="-7" y="-39" width="14" height="7" rx="3" fill="#fffaf3"/>
              <ellipse rx="13" ry="3" fill="#e2f0ff"/>
            </g>`)}
          </g>
          <g id="cc-lantern">
            <ellipse rx="23" ry="4" fill="#5876a5" opacity=".52"/>
            <path fill="#1a293a" d="M-6 0V-10L-3-13V-70H3V-13L6-10V0ZM-16-91L0-105L16-91Z"/>
            <path fill="#ffd478" stroke="#402634" stroke-width="3" d="M-13-91H13L9-66H-9Z"/>
            <path stroke="#5b3220" stroke-width="2" d="M0-91V-66"/>
            <path stroke="#fff5e2" stroke-width="5" d="M-16-94L0-107L16-94" stroke-linecap="round"/>
            <circle cy="-80" r="53" fill="url(#cc-halo)" class="card-lamplight"/>
            <path d="M-5-84H5L4-71H-4Z" fill="#fffde3"/>
            <path d="M-10-59L10-54L-9-48L9-42" fill="none" stroke="#c85045" stroke-width="4"/>
          </g>
          <g id="cc-window">
            <rect width="24" height="34" fill="#ff9e39" stroke="#321933" stroke-width="4"/>
            <rect class="card-lamplight" width="24" height="34" fill="#fff9bf"/>
            <circle cx="12" cy="19" r="38" fill="url(#cc-halo)" opacity=".85"/>
            <path stroke="#8b3923" stroke-width="3" d="M12 0V34M0 15H24"/>
            <path d="M-5 35H29" stroke="#f6fdff" stroke-width="5" stroke-linecap="round"/>
          </g>
          <g id="cc-lodge">
            <ellipse cx="8" rx="132" ry="12" fill="#526790" opacity=".43"/>
            <path fill="#3e2c46" d="M-95-104L-31-169H91L121-94V0H-95Z"/>
            <path fill="url(#cc-wood)" d="M-95-104L-31-169L28-106V0H-95Z"/>
            <path stroke="#fda258" stroke-opacity=".29" stroke-width="2" d="${repeat(9,i=>`M-93 ${-8-i*11}H27`)}"/>
            <path fill="#332641" d="M57-157V-193H81V-151Z"/>
            <path stroke="#fffbea" stroke-width="9" stroke-linecap="round" d="M52-191H86"/>
            <path fill="#6d9ac5" d="M-32-172H89L137-95H26Z"/>
            <path fill="url(#cc-snow)" d="M-34-174Q-9-182 23-176T86-174Q92-175 100-163L137-102L109-111L86-105L69-112L34-99Z"/>
            <path d="M-109-90L-32-173L37-90H137" stroke="#301f38" stroke-width="10" fill="none"/>
            <path d="M-111-99L-32-179L37-99H137" stroke="#fff8e7" stroke-linejoin="round" stroke-linecap="round" stroke-width="11" fill="none"/>
            ${stamp('window',-43,-114)}${stamp('window',-80,-60)}${stamp('window',-10,-60)}${stamp('window',47,-60)}${stamp('window',85,-60)}
            <rect x="-44" y="-63" width="26" height="63" rx="5" fill="#401d28"/><circle cx="-24" cy="-30" r="2" fill="#ffde85"/>
            <circle cx="-31" cy="-52" r="8" fill="none" stroke="#58a768" stroke-width="5"/>
            <path d="M-39-65L-23-57V-66L-39-57Z" fill="#f64837"/>
            <path d="M-45-2H-15L-6 7H-57Z" fill="#e5c3a8"/>
            <path d="M-90-90L-32-148L18-91M42-90H117" fill="none" stroke="#f1ba76" stroke-width="2"/>
            <path d="M-31-176V-145" stroke="#ecc58b" stroke-width="2"/>
            <g fill="#fff4ab">${stamp('star',-31,-139,.55)}</g>
            ${repeat(14,i=>`<circle cx="${39+i*7.4}" cy="${-85+6*Math.sin(i*.24)}" r="2.4" fill="${i%2?'#ffbd44':'#fa5252'}"/>`)}
            <ellipse class="card-lamplight" cx="-28" cy="-11" rx="91" ry="36" fill="url(#cc-halo)"/>
          </g>
        </defs>
        <g color="#325579" opacity=".8">${repeat(28,i=>stamp('fir',i*38,221+(i%5)*8,.45+((i*17)%34)/40))}</g>
        ${stamp('lodge',197,231,.58)}${stamp('lodge',764,228,.68)}
        <g color="#163450">${[32,116,283,348,649,864,950,996].map((x,i)=>stamp('fir',x,255+i%3*9,[1.7,1.25,1.4,1.08,1.34,1.19,1.56,1.8][i])).join('')}</g>
        <g transform="translate(546 92)" opacity=".7">
          <path class="card-smoke" d="M0 0Q-12-10 0-25T-5-58" fill="none" stroke="#fbf9d7" stroke-width="6" stroke-linecap="round"/>
        </g>
        ${stamp('lodge',490,259,.82)}
        <path fill="url(#cc-path)" d="M461 264Q593 272 493 297T508 350H627Q423 319 534 299T466 264Z"/>
        <path fill="#f7fbff" d="M469 264Q611 272 512 296Q553 284 548 278Q543 267 469 264ZM488 300Q424 317 532 350H504Q414 318 488 300Z"/>
        ${stamp('fence',209,287,.94,-3)}${stamp('fence',686,285,.92,3)}
        ${stamp('lantern',400,300,.82)}${stamp('lantern',742,316,1.04)}
        <ellipse cx="475" cy="263" rx="110" ry="22" fill="url(#cc-halo)" opacity=".78"/>
        <g fill="#5a7797" opacity=".55">
          ${[[528,284],[518,291],[495,302],[479,315],[490,326],[523,336]].map(([x,y],i)=>
            `<ellipse cx="${x}" cy="${y}" rx="${1.8+i*.5}" ry="${1+i*.25}"/>`).join('')}
        </g>
        <g color="#10263f">${[45,153,217,352,669,806,912,978].map((x,i)=>stamp('fir',x,322+i%3*8,[1.45,.94,1.72,.87,.7,1.27,1.57,1.04][i])).join('')}</g>
        <g transform="translate(603 296)">
          <ellipse cx="7" rx="35" ry="5" fill="#7093c5" opacity=".6"/>
          <path d="M-14-26L-36-44M-30-39V-49M15-28L35-42M29-38L40-37" stroke="#71402e" stroke-width="3" stroke-linecap="round" fill="none"/>
          <circle cy="-20" r="22" fill="url(#cc-snow)"/>
          <circle cy="-53" r="17" fill="url(#cc-snow)"/>
          <path fill="#bd1433" d="M-17-44Q-3-39 17-44L18-36L10-34Q10-20 20-18L17-10Q2-11 3-33Q-2-31-18-36Z"/>
          <path d="M-16-38Q-1-34 15-39M8-20L14-23" stroke="#ffe19a" stroke-width="2.5" fill="none"/>
          <path fill="url(#cc-velvet)" d="M-17-59Q-14-83 5-77L25-60Q13-67 16-59Z"/>
          <path d="M-18-58Q-3-55 16-59" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>
          <circle cx="25" cy="-60" r="5" fill="#fff"/>
          <path fill="#e7782b" d="M-4-54L-22-50L-4-48Z"/>
          <g fill="#212235"><circle cx="-11" cy="-56" r="1.8"/><circle cx="2" cy="-56" r="2"/><circle cx="-3" cy="-26" r="2.5"/><circle cx="-3" cy="-16" r="2.5"/></g>
        </g>
      </svg>
    </div>
    <span class="card-snow" aria-hidden="true"></span>`;
}

function bells() {
  return `
    <svg class="card-bough" viewBox="0 0 300 152" aria-hidden="true">
      <defs>
        <g id="cc-bough">
          ${stamp('pine',0,0,1.8,10)}${stamp('pine',0,0,1.4,37)}
          ${stamp('pine',0,0,1.25,58)}${stamp('pine',16,31,1.2,15)}
          ${stamp('holly',31,28,1.42,21)}${stamp('holly',40,29,1.08,74)}
          ${stamp('fruit',48,35,1.1)}${stamp('fruit',80,50,.62,35)}
          <g fill="#ffe6a5">${stamp('star',138,25,.52)}${stamp('star',25,97,.45)}</g>
        </g>
      </defs>
      <use href="#cc-bough"/>
    </svg>
    <svg class="card-bells" viewBox="0 0 450 470" aria-hidden="true">
      <defs>
        <g id="cc-evergreen">
          <path fill="none" stroke="#51351b" stroke-width="7" d="M-4 49Q0 8 29-44"/>
          ${stamp('pine',1,45,.83,-115)}${stamp('pine',5,44,.85,-83)}${stamp('pine',7,39,.74,-55)}
          ${stamp('holly',1,33,.63,-64)}${stamp('holly',-3,19,.62,-116)}
          <path stroke="#d9b060" fill="none" d="M-6 6Q-28-7-29-41M-20-9L-38-14M-26-21L-17-37"/>
          <g fill="url(#cc-gold)">
            <ellipse cx="-30" cy="-40" rx="4" ry="8" transform="rotate(-8 -30 -40)"/>
            <ellipse cx="-38" cy="-14" rx="7" ry="3.5" transform="rotate(26 -38 -14)"/>
            <circle cx="-16" cy="-36" r="4"/>
          </g>
          ${stamp('fruit',4,21,.61)}
        </g>
        <path id="cc-bell-body" d="M-86 173C-57 139-67 102-55 64C-40 11 39 11 55 64C67 102 57 139 86 173Z"/>
        <clipPath id="cc-brass-mask"><use href="#cc-bell-body"/></clipPath>
        <linearGradient id="cc-patina" x1="0" x2=".1" y2="1">
          <stop stop-color="#490918"/><stop offset=".28" stop-color="#803100" stop-opacity=".15"/>
          <stop offset=".55" stop-color="#fffac0" stop-opacity=".35"/><stop offset="1" stop-color="#7a2800" stop-opacity=".62"/>
        </linearGradient>
        <linearGradient id="cc-shine">
          <stop stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#ffffea" stop-opacity=".86"/>
          <stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
        <g id="cc-bell" stroke="#763314" stroke-width="2.2">
          <circle cy="17" r="13" fill="none" stroke="#ecc05c" stroke-width="7"/>
          <use href="#cc-bell-body" fill="url(#cc-gold)"/>
          <use href="#cc-bell-body" fill="url(#cc-patina)"/>
          <g clip-path="url(#cc-brass-mask)" stroke="none">
            <path class="card-sheen" fill="url(#cc-shine)" d="M-162 0H-116L-179 178H-225Z"/>
          </g>
          <path fill="#fffbd8" opacity=".57" stroke="none" d="M-17 42Q-30 73-26 121L-45 123Q-48 67-17 42"/>
          <path d="M-58 65Q0 43 58 65M-58 70Q0 48 58 70M-62 114Q0 94 62 114M-63 122Q0 103 63 122M-68 141Q0 123 68 141" fill="none" stroke="#894117"/>
          <g color="#974613" opacity=".9">${stamp('flake',0,82,.54)}</g>
          <path fill="none" d="M-58 77Q-38 95-21 72M21 72Q38 95 58 77" stroke-width="1.4"/>
          <path fill="none" stroke="#fff2b0" stroke-width="1.2" d="M-59 72Q0 50 59 72M-57 79Q-38 98-21 75M21 75Q38 98 57 79"/>
          <g stroke="none" fill="#ad5818">${stamp('star',-38,96,.34)}${stamp('star',38,96,.34)}</g>
          <path d="M-61 114Q0 96 61 114M-65 139Q0 118 65 139" fill="none" stroke="#ffee9c" stroke-width="3"/>
          <g fill="#953f17" stroke="none">${repeat(9,i=>stamp('star',-54+i*13.5,120+Math.pow(i-4,2)*.44,.34))}</g>
          <path d="M-89 174Q0 131 89 174" fill="none" stroke="url(#cc-gold)" stroke-width="16" stroke-linecap="round"/>
          <ellipse cy="177" rx="96" ry="27" fill="url(#cc-gold)" stroke-width="3"/>
          <ellipse cy="179" rx="84" ry="18" fill="#713119"/>
          <ellipse cy="181" rx="71" ry="14" fill="#492125" stroke="none"/>
          <path d="M-60 190Q0 205 60 190" fill="none" stroke="#fff4c3" stroke-width="2"/>
          <path d="M0 175V198" stroke="#6c330f" stroke-width="14"/>
          <circle cy="198" r="18" fill="url(#cc-gold)" stroke="#b16d2d"/>
          <path stroke="#ffeaae" stroke-width="3" stroke-linecap="round" fill="none" d="M-13 198Q-13 190-6 187"/>
        </g>
        <path id="cc-tail" fill="url(#cc-velvet)" stroke="#ffbf71" stroke-width="1.7"
          d="M-2 4C-78 50-147 42-145 125C-143 171-174 185-198 196L-157 199L-144 237C-76 189-129 109-72 77Q-19 49-2 4Z"/>
        <g id="cc-ribbon" stroke="#ffc569" stroke-width="1.7" stroke-linejoin="round">
          <path fill="url(#cc-velvet)" d="M0 0C-55-70-116-84-130-36Q-155 42-105 42Q-57 45 0 16Z"/>
          <path fill="#610720" d="M-5 17Q-124-21-127 24Q-120 64-5 17Z" stroke-width="1"/>
          <path d="M-124-35Q-97-80-23-12M-23-4L-57-20M-128 8Q-116-8-80 1" fill="none" stroke="#ffae70" stroke-width="3"/>
          <path fill="#ff684e" stroke="none" d="M-14 10C-75-5-95-50-116-25Q-90-41-14 10Z"/>
          <path fill="#530018" stroke="none" opacity=".56" d="M-11 1C-60-44-81-47-100-44Q-68-39-11 1Z"/>
          <path d="M-8 2C-48-56-111-65-126-30M-7 18Q-85 4-116 15" fill="none" stroke="#ffcc6e" stroke-width=".9" stroke-dasharray="1 4"/>
        </g>
      </defs>
      <g transform="translate(225 235)">
        <circle r="218" fill="none" stroke="#efb969" opacity=".65"/>
        <circle r="207" fill="#411324" stroke="#325239" stroke-width="33"/>
        <circle r="181" fill="url(#cc-halo)" opacity=".45"/>
        ${repeat(16, i => `<g transform="rotate(${22.5*i}) translate(-190 0)">
          <use href="#cc-evergreen"/>
        </g>`)}
        <circle r="157" fill="none" stroke="#ffd68c" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round" opacity=".75"/>
        <g class="card-twinkle" fill="#fff4b8">
          ${repeat(16, i => `<g transform="rotate(${22.5*i}) translate(-190 -12)">
            <circle r="24" fill="url(#cc-halo)"/>${stamp('star',0,0,i%2 ? .44 : .65)}
          </g>`)}
        </g>
      </g>
      <g transform="translate(225 151) scale(.82)">
        <g transform="translate(0 40) scale(1.04 .9)">
          <use href="#cc-tail"/><use href="#cc-tail" transform="scale(-1 1)"/>
        </g>
        <g transform="rotate(19) translate(-29 9)"><g class="card-bell-left">${stamp('bell',0,0,1.08)}</g></g>
        <g transform="rotate(-22) translate(29 5)"><g class="card-bell-right">${stamp('bell',0,0,1.09)}</g></g>
        <g transform="scale(1.12)">
          <use href="#cc-ribbon"/><use href="#cc-ribbon" transform="scale(-1 1)"/>
        </g>
        <rect x="-23" y="-19" width="46" height="48" rx="13" fill="url(#cc-velvet)" stroke="#ffc569" stroke-width="2"/>
        ${stamp('holly',-4,5,.66,165)}${stamp('holly',4,2,.65,24)}${stamp('fruit',0,6,.9)}
      </g>
      <g class="card-twinkle" fill="#ffe8ac">${stamp('star',65,178,1.1)}${stamp('star',324,369,1.4)}${stamp('star',135,289,.8)}${stamp('star',380,69,.82)}</g>
    </svg>
    ${inscription('Jingle','Bells','愿美好伴着铃声，如约而至')}
    <svg class="card-bough card-bough-end" viewBox="0 0 300 152" aria-hidden="true">
      <use href="#cc-bough"/>
    </svg>`;
}

function train() {
  return `
    <svg class="card-baubles" viewBox="0 0 330 220" aria-hidden="true">
      <defs>
        <radialGradient id="cc-glass" cx=".31" cy=".25" r=".8">
          <stop stop-color="#f97753"/><stop offset=".29" stop-color="#e92425"/>
          <stop offset=".66" stop-color="#860b20"/><stop offset=".88" stop-color="#560d23"/><stop offset="1" stop-color="#d83e29"/>
        </radialGradient>
        <g id="cc-bauble">
          <path stroke="#a76822" stroke-width="2" d="M0-44V-180"/>
          <circle cy="-54" r="6" fill="none" stroke="#b8731f" stroke-width="2"/>
          <rect x="-11" y="-53" width="22" height="18" fill="url(#cc-gold)" rx="3"/>
          <circle r="41" fill="url(#cc-glass)" stroke="#b87927" stroke-width="2"/>
          <path d="M-36-18Q0-35 36-18M-36 18Q0 35 36 18" stroke="#ffdb8d" stroke-width="1.2" fill="none"/>
          <path d="M-33-22Q0-39 33-22M-33 22Q0 39 33 22" stroke="#ffca6e" stroke-width="3" stroke-dasharray="1 4" fill="none"/>
          ${stamp('flake',0,0,.65)}
          <g fill="#fff1a6">${stamp('star',-28,0,.52)}${stamp('star',28,0,.52)}</g>
          <path fill="#ffedd1" opacity=".6" d="M-36-9Q-31-32-10-35Q-25-26-26-16Z"/>
          <path fill="none" stroke="#fb864c" stroke-width="1.6" d="M-21 31Q19 56 38 5"/>
        </g>
        <g id="cc-string">
          <path d="M2 37Q147 115 319-21M0 0Q56 122 144 93" stroke="#c48a3a" stroke-width="6" stroke-dasharray=".1 10" stroke-linecap="round" fill="none"/>
          ${stamp('bauble',66,154,1.16)}${stamp('bauble',216,51,.61)}
          <path stroke="#a17436" stroke-width="2" d="M144-10V93"/>
          <circle cx="144" cy="93" r="5" fill="url(#cc-gold)"/>
          <g fill="url(#cc-gold)" stroke="#b9741a">${stamp('star',144,117,1.35)}</g>
          ${stamp('pine',-18,30,1.4,12)}${stamp('pine',67,12,1.17,7)}${stamp('pine',169,7,1.1,-6)}
          ${stamp('pine',-16,16,1.1,56)}${stamp('pine',24,21,1.05,35)}
          ${stamp('holly',29,30,1.15,31)}${stamp('holly',29,30,.89,93)}${stamp('fruit',38,32,1.02)}
          <g class="card-twinkle" fill="#fffceb">${stamp('star',40,128,.66)}${stamp('star',203,37,.4)}${stamp('star',106,23,.52)}</g>
        </g>
      </defs>
      ${stamp('string',0,0)}
    </svg>
    <svg class="card-baubles card-baubles-end" viewBox="0 0 330 220" aria-hidden="true">
      <use href="#cc-string"/>
    </svg>
    ${inscription('Merry','Christmas','愿新的一年，满载惊喜与爱')}
    <div class="card-landscape card-landscape-train">
      <svg class="card-ground" viewBox="0 0 1000 275" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="cc-mist" x2="0" y2="1">
            <stop stop-color="#e6c789"/><stop offset=".74" stop-color="#ffedc3"/><stop offset="1" stop-color="#fff9e7"/>
          </linearGradient>
        </defs>
        <path d="M0 95L66 79L113 96L205 69L305 118L385 93L493 124L675 72L779 102L951 56L1000 74V268H0Z" fill="url(#cc-mist)"/>
        <path d="M0 95L66 79L113 96L205 69L305 118L223 87L227 95L203 84L187 91L193 85L113 101L67 89L36 99L40 94ZM493 124L675 72L779 102L951 56L1000 74L958 65L966 74L937 69L895 86L900 82L779 111L708 94L683 93L668 82L613 100L621 93Z" fill="#fff8da"/>
        <path d="M0 102Q155 119 266 153T603 141T1000 112V265H0Z" fill="#d0c79d"/>
        <path d="M0 166Q173 119 356 175T699 159Q881 113 1000 149V275H0Z" fill="#a6b497"/>
        <path d="M0 182Q156 141 376 186T755 184Q904 150 1000 163V275H0Z" fill="#fffbef"/>
        <path d="M0 213Q105 176 284 211T703 219Q876 202 1000 201V235Q911 224 737 242T272 225Q160 200 0 226Z" fill="#dee2d1"/>
      </svg>
      ${forestFringe('#648576')}
      <svg class="card-woods" viewBox="0 0 1000 275" aria-hidden="true">
        <defs>
          <g id="cc-tree">
            <ellipse rx="109" ry="8" fill="#926831" opacity=".18"/>
            <path fill="#704127" d="M-10 0H10V-55H-10Z"/>
            ${repeat(4, i => `<g transform="translate(0 ${-14-i*49}) scale(${1-i*.21} ${1-i*.09})">
              <path fill="url(#cc-leaf)" d="M0-103Q-31-63-73-43L-63-40Q-91-15-107-14L-85-10L-91-6Q-53-5-34-11L-41-4Q-21-4-7-9Q13 0 33-2L27-9Q51-1 91-5L86-11L107-13Q87-18 63-40L73-43Q34-62 0-103Z"/>
              <path fill="#0d3d32" opacity=".56" d="M0-99Q9-62 23-46L9-51Q25-25 57-21L42-29Q68-17 92-17Q52-34 0-99"/>
              <path stroke="#b2bc77" opacity=".77" fill="none" stroke-width="2" d="M-67-22L-49-33L-55-26L-31-40M-22-23L-11-30L-14-23L-6-29"/>
              <path stroke="#f3c967" fill="none" stroke-width="2" d="M-80-31Q-4 9 81-31"/>
              ${repeat(5-i, j => {
                const x = (j / (4-i) - .5)*138;
                return `<ellipse cx="${x}" cy="${-10-x*x/320}" rx="${6.8+i}" ry="7.2" fill="url(#cc-${(j+i)%2?'berry':'gold'})"/>`;
              })}
            </g>`)}
            <path fill="#fffee6" d="M0-239L-23-199L-8-206L-2-200L6-209L16-204Z"/>
            <g class="card-twinkle" fill="#fff1ac">
              ${repeat(13, i=>stamp('star',Math.sin(i*2.7)*(13+i*5),-194+13*i,.26+i%3*.095))}
              <circle cy="-233" r="41" fill="url(#cc-halo)"/>
            </g>
            <g transform="translate(0 -232)">
              <path d="M0-24L7-7L26-6L11 5L16 24L0 13L-16 24L-11 5L-26-6L-7-7Z" fill="url(#cc-gold)" stroke="#b56922" stroke-width="2"/>
              <path d="M0-22V1L23-6L7-6ZM0 1L-15 22L0 12L15 22Z" fill="#fff8c4" opacity=".75"/>
            </g>
          </g>
        </defs>
        <g color="#426a61">${repeat(24,i=>stamp('fir',i*44,213+i%4*4,.39+((i*11)%8)/10))}</g>
        ${stamp('tree',67,218,.83)}${stamp('tree',245,230,.68)}${stamp('tree',768,219,.62)}${stamp('tree',934,237,.89)}
        <g class="card-center-tree">${stamp('tree',495,205,.94)}</g>
      </svg>
    </div>
    <div class="card-track"></div>
    ${express()}`;
}

function express() {
  return `<svg class="card-express" viewBox="0 0 660 154" aria-hidden="true">
      <defs>
        <linearGradient id="cc-enamel" x2="0" y2="1">
          <stop stop-color="#126b5d"/><stop offset=".13" stop-color="#6caa7b"/><stop offset=".29" stop-color="#146452"/>
          <stop offset=".7" stop-color="#063936"/><stop offset=".91" stop-color="#082126"/><stop offset="1" stop-color="#227061"/>
        </linearGradient>
        <linearGradient id="cc-beam">
          <stop stop-color="#fff7bf" stop-opacity=".91"/><stop offset="1" stop-color="#ffdf77" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="cc-window" x2=".2" y2="1">
          <stop stop-color="#d15d20"/><stop offset=".4" stop-color="#ffa63b"/><stop offset="1" stop-color="#fff9cb"/>
        </linearGradient>
        <g id="cc-wheel">
          <circle r="24" fill="#283037" stroke="#251d22" stroke-width="3"/>
          <circle r="19" fill="#531629" stroke="url(#cc-gold)" stroke-width="3.8"/>
          <g class="card-spokes">
            ${repeat(5,i=>`<path transform="rotate(${36*i})" d="M0-17V17" stroke="#efb455" stroke-width="2.9"/>`)}
            <circle cx="-10" r="3" fill="#f9e8ab"/>
          </g>
          <circle r="7" fill="url(#cc-berry)" stroke="#e9ad50" stroke-width="1.8"/>
        </g>
        <g id="cc-boxcar">
          <rect y="3" width="163" height="44" rx="5" fill="url(#cc-enamel)" stroke="#123737" stroke-width="4"/>
          <path d="M0 6H162M0 40H162" stroke="url(#cc-gold)" stroke-width="5"/>
          <path d="M15 8V39M145 8V39M29 16Q53 41 82 16Q108 41 135 16" stroke="#ffcc78" fill="none" stroke-width="2.2"/>
          <g fill="#ffce64">${stamp('star',29,23,.7)}${stamp('star',82,23,.9)}${stamp('star',135,23,.7)}</g>
          ${stamp('wheel',31,53,.85)}${stamp('wheel',131,53,.85)}
        </g>
        <g id="cc-gift">
          <rect x="-26" y="-55" width="52" height="60" rx="2" fill="currentColor"/>
          <path fill="#370f1d" opacity=".23" d="M-26-52H26V0H12V-39H-26Z"/>
          <path fill="none" stroke="#ffe9a1" stroke-width="1.8" d="M-20-8V-39H18V-8Z"/>
          <rect x="-29" y="-57" width="58" height="13" rx="2" fill="currentColor"/>
          <path d="M-28-47H28" stroke="#ffc268" stroke-width="3"/>
          <rect x="-5" y="-58" width="10" height="61" fill="url(#cc-gold)"/>
          <path d="M0-56C-23-91-35-51 0-56C23-91 35-51 0-56" stroke="#ffcc6b" stroke-width="5" fill="none"/>
          <circle cy="-57" r="5" fill="url(#cc-gold)"/>
        </g>
        <path id="cc-plume" d="M-10 4C-21 3-19-8-12-10C-10-17 3-20 6-11C16-13 22 1 12 5C13 15 1 17-3 12Q-15 14-10 4Z"/>
      </defs>
      <path d="M16 115H635" stroke="#522d28" stroke-width="14"/>
      <g color="#b01529">${stamp('gift',51,83,1,-12)}${stamp('gift',148,83,.8,12)}${stamp('gift',277,86,1.19,-8)}</g>
      <g color="#165545">${stamp('gift',100,85,1.14,5)}${stamp('gift',331,80,.9,10)}</g>
      ${stamp('holly',223,72,.84,-68)}${stamp('holly',237,72,.71,-146)}${stamp('fruit',227,68,1.17)}
      ${stamp('boxcar',16,79)}${stamp('boxcar',204,79)}
      <g transform="translate(415 12)">
        <path fill="url(#cc-enamel)" stroke="#0d3332" stroke-width="4" d="M137 64V28L121 4H185L170 28V64Z"/>
        <path stroke="url(#cc-gold)" stroke-width="7" d="M117 4H189M131 24H176"/>
        <path fill="url(#cc-gold)" stroke="#66331e" stroke-width="2" d="M96 50V31Q111 13 126 31V50Z"/>
        <path fill="#f9c263" d="M150 9H159L157 39H151Z"/>
        <rect x="46" y="45" width="159" height="55" rx="18" fill="url(#cc-enamel)" stroke="#0c3231" stroke-width="5"/>
        <path stroke="url(#cc-gold)" stroke-width="7" d="M105 45V100M167 45V100M192 47V99"/>
        <path stroke="#ffe5a3" stroke-width="2" d="M97 59H188M96 85H189"/>
        <g fill="#deb161">${repeat(6,i=>`<circle cx="${113+i*9}" cy="79" r="1.9"/>`)}</g>
        <rect y="5" width="90" height="95" rx="2" fill="url(#cc-velvet)" stroke="#701b22" stroke-width="5"/>
        <path fill="url(#cc-enamel)" stroke="#b27624" stroke-width="3" d="M-13 7Q45-13 103 7V18H-13Z"/>
        <path stroke="url(#cc-gold)" stroke-width="5" d="M-14 16H104M8 21V93M82 21V93"/>
        <rect x="18" y="27" width="54" height="42" rx="7" fill="url(#cc-window)" stroke="#472121" stroke-width="5"/>
        <path fill="#fff5c0" opacity=".58" d="M20 58L37 30H45L22 66H20ZM48 58L65 30H69V37L53 66H48Z"/>
        <path stroke="#82411c" stroke-width="4" d="M45 29V67M20 42H70"/>
        <path fill="url(#cc-velvet)" stroke="#61162b" stroke-width="4" d="M-15 96H205L238 126H204L192 113H-15Z"/>
        <path d="M-13 98H206M211 106L224 124M201 107L214 124" stroke="#fbc985" stroke-width="3"/>
        <path fill="url(#cc-beam)" d="M209 54L352 9V119L209 75Z"/>
        <circle cx="204" cy="65" r="15" fill="url(#cc-gold)" stroke="#713824" stroke-width="3"/>
        <circle cx="204" cy="65" r="39" fill="url(#cc-halo)" class="card-lamplight"/>
        <circle cx="205" cy="65" r="9" fill="#fffddb"/>
        ${stamp('wheel',32,109,1.34)}${stamp('wheel',100,116)}${stamp('wheel',166,116)}
        <g class="card-rod">
          <path d="M32 109L100 116H166" stroke="#59302a" stroke-width="9" stroke-linecap="round" fill="none"/>
          <path d="M32 109L100 116H166" stroke="#ffd779" stroke-width="5" stroke-linecap="round" fill="none"/>
          <g fill="url(#cc-gold)" stroke="#6b331b" stroke-width="1.6">
            <circle cx="32" cy="109" r="6.4"/><circle cx="100" cy="116" r="5.4"/><circle cx="166" cy="116" r="5.4"/>
          </g>
        </g>
      </g>
      <g fill="#fffef3" stroke="#e4c895" stroke-width="1.2" transform="translate(568 6)">
        ${repeat(3,i=>`<g class="card-steam" style="animation-delay:${-i*.65}s">${stamp('plume',0,0,1,i*43)}</g>`)}
      </g>
    </svg>`;
}

export function drawGreeting(back, style) {
  const render = { night: village, bells, train }[style];
  back.dataset.theme = style;
  // Only author-defined artwork enters this markup. User filenames stay on the front.
  back.innerHTML = blocks + glimmers() + render();
}
