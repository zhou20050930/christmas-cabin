import sleigh from './santa-sleigh.webp';

// All three designs share a set of small print blocks. Only the selected card is mounted.
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const stamp = (id, x, y, scale = 1, angle = 0) =>
  `<use href="#cc-${id}" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"/>`;

const blocks = `<svg aria-hidden="true" width="0" height="0" class="card-palette">
  <defs>
    <linearGradient id="cc-gold">
      <stop stop-color="#8e481c"/><stop offset=".16" stop-color="#e99b36"/><stop offset=".35" stop-color="#fff0a5"/>
      <stop offset=".53" stop-color="#e4a749"/><stop offset=".84" stop-color="#a55619"/><stop offset="1" stop-color="#ffe59a"/>
    </linearGradient>
    <linearGradient id="cc-velvet" x2=".36" y2="1">
      <stop stop-color="#ff6854"/><stop offset=".3" stop-color="#db232b"/><stop offset=".8" stop-color="#8a0924"/><stop offset="1" stop-color="#ff5543"/>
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
      <path d="M-4 0H4V-38H-4Z" fill="#53342a"/>
      <path fill="currentColor" d="M0-132Q-7-100-23-81L-15-83Q-18-70-32-54L-20-58Q-26-39-42-19L-25-22L-33-11Q0-4 38-14L27-22L42-20Q26-39 21-57L33-53Q16-76 15-84L24-80Q10-100 0-132Z"/>
      <path d="M0-132L-23-81L-5-93L3-88L9-92L24-80ZM-15-81L-32-54L-12-65L-4-60L5-68L26-61L12-77L6-75L-3-80Z
        M-21-56L-42-19L-18-32L-12-27L0-36L24-28L18-39L4-47L-10-44Z" fill="#fffdfa" opacity=".88"/>
    </g>
    <g id="cc-pine">
      <path d="M0 0Q62-9 132-2" fill="none" stroke="#866024" stroke-width="3"/>
      ${repeat(24, i => `<path transform="translate(${i*4.6} -3) rotate(${i*.9-9})" d="M0 0l${21+i%5} -${11+(i*13)%20}M1 0l${22+i%4} ${10+(i*7)%20}"
        fill="none" stroke="${['#195842','#5f9354','#2d7652','#95a652'][i%4]}" stroke-width="3" stroke-linecap="round"/>`)}
    </g>
    <g id="cc-holly">
      <path fill="#18634c" stroke="#bdac58" stroke-width="1.5" d="M0 0Q18-8 14-21Q40-13 44-31Q63-20 86-21Q65-6 64 11Q45 3 37 24Q27 11 0 0Z"/>
      <path stroke="#b8ba5c" d="M4 0Q45-5 82-20M25-4L20-13M41-8L46-19M34-5L38 11M51-10L57 1" fill="none"/>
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
        return i%5 ? `<circle cx="${x}" cy="${y}" r="${(i%4+3)*.32}"/>` : stamp('star', x, y, .23+(i%3)*.13);
      })}
    </g>`)}
  </svg>`;
}

function inscription(first, last, wish) {
  const [line, ending] = wish.split('，');
  return `<div class="card-message">
    <div class="card-title" lang="en">${first} <em>${last}</em></div>
    <svg viewBox="0 0 230 22" aria-hidden="true">
      <path fill="none" stroke="currentColor" d="M0 11H84Q98 11 96 6Q93 2 89 7Q86 13 102 12M230 11H146Q132 11 134 6Q137 2 141 7Q144 13 128 12"/>
      ${stamp('star',115,11,.62)}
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
    <div class="card-moon"></div>
    <img class="card-sleigh" draggable="false" alt="" src="${sleigh}">
    ${inscription('Silent','Night','愿你平安喜乐，岁岁常欢愉')}
    <svg class="card-mountains" viewBox="0 0 960 300" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#456498" d="M0 47L100 14L180 72L230 48L359 133L465 81L604 114L730 45L789 79L920 0L960 28V300H0Z"/>
      <path fill="#98b7d2" d="M0 47L100 14L180 72L106 35L105 52L77 33ZM631 98L730 45L788 79L730 62L701 80L699 70ZM789 79L920 0L960 28L918 19L899 44L890 32Z"/>
      <path fill="#223d69" d="M0 95L100 60L342 154L466 99L631 149L688 95L779 121L960 44V300H0Z"/>
      <path fill="#a7c7e0" d="M0 152Q195 115 407 185T960 138V300H0Z"/>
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
          <g id="cc-window">
            <rect width="24" height="34" fill="#ff9e39" stroke="#321933" stroke-width="4"/>
            <rect class="card-lamplight" width="24" height="34" fill="#fff69d"/>
            <path stroke="#8b3923" stroke-width="3" d="M12 0V34M0 15H24"/>
            <path d="M-5 35H29" stroke="#f6fdff" stroke-width="5" stroke-linecap="round"/>
          </g>
          <g id="cc-lodge">
            <path fill="#3e2c46" d="M-95-104L-31-169H91L121-94V0H-95Z"/>
            <path fill="#813533" d="M-95-104L-31-169L28-106V0H-95Z"/>
            <path stroke="#fda258" stroke-opacity=".29" stroke-width="2" d="${repeat(9,i=>`M-93 ${-8-i*11}H27`)}"/>
            <path fill="#332641" d="M57-157V-193H81V-151Z"/>
            <path stroke="#fffbea" stroke-width="9" stroke-linecap="round" d="M52-191H86"/>
            <path fill="#6d9ac5" d="M-32-172H89L137-95H26Z"/>
            <path fill="#daefff" d="M-34-174Q-9-182 23-176T86-174Q92-175 100-163L137-102L109-111L86-105L69-112L34-99Z"/>
            <path d="M-109-90L-32-173L37-90H137" stroke="#301f38" stroke-width="10" fill="none"/>
            <path d="M-111-99L-32-179L37-99H137" stroke="#fff8e7" stroke-linejoin="round" stroke-linecap="round" stroke-width="11" fill="none"/>
            ${stamp('window',-43,-114)}${stamp('window',-80,-60)}${stamp('window',-10,-60)}${stamp('window',47,-60)}${stamp('window',85,-60)}
            <rect x="-44" y="-63" width="26" height="63" rx="5" fill="#401d28"/><circle cx="-24" cy="-30" r="2" fill="#ffde85"/>
            <circle cx="-31" cy="-52" r="8" fill="none" stroke="#579e52" stroke-width="5"/>
            ${repeat(14,i=>`<circle cx="${39+i*7.4}" cy="${-85+6*Math.sin(i*.24)}" r="2.4" fill="${i%2?'#ffbd44':'#fa5252'}"/>`)}
            <ellipse class="card-lamplight" cx="-28" cy="-11" rx="91" ry="36" fill="url(#cc-halo)"/>
          </g>
        </defs>
        <g color="#27537a">${repeat(28,i=>stamp('fir',i*38,221+(i%5)*8,.45+((i*17)%34)/40))}</g>
        ${stamp('lodge',197,231,.58)}${stamp('lodge',764,228,.68)}
        <g color="#163450">${[32,116,283,348,649,864,950,996].map((x,i)=>stamp('fir',x,255+i%3*9,[1.7,1.25,1.4,1.08,1.34,1.19,1.56,1.8][i])).join('')}</g>
        <g transform="translate(546 92)" opacity=".7">
          <path class="card-smoke" d="M0 0Q-12-10 0-25T-5-58" fill="none" stroke="#fbf9d7" stroke-width="6" stroke-linecap="round"/>
        </g>
        ${stamp('lodge',490,259,.82)}
        <path fill="#86a9d5" d="M461 264Q593 272 493 297T508 350H627Q423 319 534 299T466 264Z"/>
        <g color="#10263f">${[45,153,217,352,669,806,912,978].map((x,i)=>stamp('fir',x,322+i%3*8,[1.45,.94,1.72,.87,.7,1.27,1.57,1.04][i])).join('')}</g>
        <g transform="translate(593 296)">
          <ellipse rx="35" ry="5" fill="#a8c7e6"/>
          <path d="M-14-26L-36-44M-30-39V-49M15-28L35-42M29-38L40-37" stroke="#71402e" stroke-width="3" stroke-linecap="round" fill="none"/>
          <circle cy="-20" r="22" fill="#cee7ff"/><circle cx="-3" cy="-22" r="19" fill="#fff"/>
          <circle cy="-53" r="17" fill="#fff"/>
          <path fill="#c42932" d="M-17-59Q-14-83 5-77L25-60Q13-67 16-59ZM-17-44Q-3-39 17-44L18-36L12-34V-16L4-17L5-34Q-5-32-18-36Z"/>
          <circle cx="25" cy="-60" r="5" fill="#fff"/>
          <path fill="#e7782b" d="M-4-54L-22-50L-4-48Z"/>
          <g fill="#212235"><circle cx="-11" cy="-56" r="1.8"/><circle cx="2" cy="-56" r="2"/><circle cx="-3" cy="-26" r="2.5"/><circle cx="-3" cy="-16" r="2.5"/></g>
        </g>
      </svg>
    </div>
    <span class="card-snow"></span>`;
}

function bells() {
  const sprig = `${stamp('pine',0,0,1,-8)}${stamp('pine',0,0,.92,16)}${stamp('pine',0,0,.85,41)}
    ${stamp('holly',14,-3,.9,5)}${stamp('holly',11,5,.85,53)}${stamp('fruit',30,24,.78)}`;
  return `
    <svg class="card-bough" viewBox="0 0 300 152" aria-hidden="true">
      <g transform="translate(14 14) scale(1.6)">${sprig}</g>
      <g transform="translate(0 6) rotate(49)">${sprig}</g>
    </svg>
    <svg class="card-bells" viewBox="0 0 450 470" aria-hidden="true">
      <defs>
        <g id="cc-bell" stroke="#763314" stroke-width="2.2">
          <circle cy="17" r="13" fill="none" stroke="#ecc05c" stroke-width="7"/>
          <path fill="url(#cc-gold)" d="M-86 173C-57 139-67 102-55 64C-40 11 39 11 55 64C67 102 57 139 86 173Z"/>
          <path fill="#fffbd8" opacity=".57" stroke="none" d="M-17 42Q-30 73-26 121L-45 123Q-48 67-17 42"/>
          <path d="M-58 75Q0 52 58 75M-62 114Q0 94 62 114M-63 122Q0 103 63 122M-68 141Q0 123 68 141" fill="none" stroke="#894117"/>
          <path d="M-61 114Q0 96 61 114M-65 139Q0 118 65 139" fill="none" stroke="#ffee9c" stroke-width="3"/>
          <g fill="#953f17" stroke="none">${repeat(9,i=>stamp('star',-54+i*13.5,120+Math.pow(i-4,2)*.44,.34))}</g>
          <path d="M-89 174Q0 131 89 174" fill="none" stroke="url(#cc-gold)" stroke-width="16" stroke-linecap="round"/>
          <ellipse cy="177" rx="96" ry="27" fill="url(#cc-gold)" stroke-width="3"/>
          <ellipse cy="179" rx="84" ry="18" fill="#713119"/>
          <ellipse cy="181" rx="71" ry="14" fill="#492125" stroke="none"/>
          <path d="M-60 190Q0 205 60 190" fill="none" stroke="#fff4c3" stroke-width="2"/>
          <circle cy="192" r="21" fill="url(#cc-gold)" stroke="#cf8124"/>
        </g>
        <g id="cc-ribbon" stroke="#ffc569" stroke-width="1.7" stroke-linejoin="round">
          <path fill="url(#cc-velvet)" d="M0 4C-62 19-116 22-121 102C-124 148-153 153-184 176L-148 168L-139 206C-54 145-119 66-25 46Z"/>
          <path fill="url(#cc-velvet)" d="M0 0C-55-70-116-84-130-36Q-155 42-105 42Q-57 45 0 16Z"/>
          <path fill="#6a0920" d="M-5 17Q-124-21-127 24Q-120 64-5 17Z" stroke-width="1"/>
          <path d="M-124-35Q-97-80-23-12M-23-4L-57-20M-133 152Q-107 126-109 92" fill="none" stroke="#ff9770" stroke-width="3"/>
        </g>
      </defs>
      <g stroke="#ffe8a5" fill="none" opacity=".6">
        <circle cx="225" cy="240" r="208"/><circle cx="225" cy="240" r="196" stroke-width="4" stroke-dasharray="1 10" stroke-linecap="round"/>
      </g>
      <g transform="translate(225 136)">
        <g transform="translate(-32 -11) rotate(180) scale(1.3)">${sprig}</g>
        <g transform="translate(33 -9) scale(1.3 -1.3)">${sprig}</g>
        <g transform="rotate(23) translate(-12 13)"><g class="card-bell-left">${stamp('bell',0,0,1.19)}</g></g>
        <g transform="rotate(-24) translate(14 12)"><g class="card-bell-right">${stamp('bell',0,0,1.24)}</g></g>
        ${stamp('ribbon',0,0)}
        <use href="#cc-ribbon" transform="scale(-1 1)"/>
        <rect x="-23" y="-19" width="46" height="48" rx="13" fill="url(#cc-velvet)" stroke="#ffc569" stroke-width="2"/>
        ${stamp('holly',-4,5,.66,165)}${stamp('holly',4,2,.65,24)}${stamp('fruit',0,6,.9)}
      </g>
      <g class="card-twinkle" fill="#ffe8ac">${stamp('star',65,178,1.1)}${stamp('star',324,369,1.4)}${stamp('star',135,289,.8)}${stamp('star',380,69,.82)}</g>
    </svg>
    ${inscription('Jingle','Bells','愿美好伴着铃声，如约而至')}
    <svg class="card-bough card-bough-end" viewBox="0 0 300 152" aria-hidden="true">
      <g transform="translate(14 14) scale(1.5)">${sprig}</g>
      <g transform="rotate(50)">${sprig}</g>
    </svg>`;
}

function train() {
  return `
    <svg class="card-baubles" viewBox="0 0 330 220" aria-hidden="true">
      <defs>
        <g id="cc-bauble">
          <path stroke="#ab753d" stroke-width="3" d="M0-44V-170"/>
          <rect x="-11" y="-53" width="22" height="18" fill="url(#cc-gold)" rx="3"/>
          <circle r="41" fill="url(#cc-velvet)" stroke="#b87927" stroke-width="2"/>
          ${stamp('flake',0,0,.82)}
          <path d="M-32-21Q0-34 32-21M-32 21Q0 34 32 21" stroke="#ffdb8d" fill="none"/>
        </g>
        <g id="cc-string">
          ${stamp('bauble',70,157,1.14)}${stamp('bauble',219,57,.63)}
          <path stroke="#a17436" stroke-width="3" d="M155-10V84"/>${stamp('star',155,99,1.65)}
          ${stamp('pine',-14,31,1.31,-1)}${stamp('pine',102,22,1.25,-8)}${stamp('pine',211,4,1.04,-7)}
          ${stamp('holly',34,24,1.1,35)}${stamp('holly',40,18,1.05,141)}${stamp('fruit',56,47)}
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
        <path d="M0 158Q88 229 238 155T709 175Q867 142 1000 187V275H0Z" fill="#d5d8b5"/>
        <path d="M0 202Q119 172 310 211T795 202Q902 179 1000 189V275H0Z" fill="#fffbef"/>
      </svg>
      ${forestFringe('#82a088')}
      <svg class="card-woods" viewBox="0 0 1000 275" aria-hidden="true">
        <defs>
          <g id="cc-tree">
            <path fill="#945024" d="M-10 0H10V-55H-10Z"/>
            <path fill="#144839" d="M0-229L-63-132L-39-137L-85-74L-55-78L-109-17Q0 6 109-17L55-78L85-74L39-137L63-132Z"/>
            <path fill="#247453" d="M0-229L-63-132Q-13-155 18-155ZM-40-135L-84-74Q-30-95 20-94ZM-55-74L-106-19Q-54-33 22-36Z"/>
            <path fill="none" stroke="#eabb58" stroke-width="3" d="M-35-176Q-6-146 45-156M-59-111Q-3-88 58-113M-81-52Q0-18 81-52"/>
            <g fill="#fff7d9"><path d="M0-229L-31-181L-9-195L2-190L12-199L24-191Z"/>
              <path d="M-84-75Q-12-59 79-76L63-87Q38-76 21-82Q-28-73-71-90Z"/></g>
            ${repeat(4,row=>repeat(row+2,i=>`<circle cx="${(i-(row+1)*.5)*31}" cy="${-171+row*43+Math.sin(i*6+row)*7}" r="7" fill="${(row+i)%2?'url(#cc-berry)':'url(#cc-gold)'}"/>`))}
            <g class="card-twinkle" fill="#ffeb90">
              ${repeat(12,i=>`<circle cx="${Math.sin(i*2.7)*(18+i*5)}" cy="${-180+13*i}" r="4"/>`)}
              <circle cy="-233" r="41" fill="url(#cc-halo)"/>
            </g>
            <path transform="translate(0 -232)" d="M0-24L7-7L26-6L11 5L16 24L0 13L-16 24L-11 5L-26-6L-7-7Z" fill="url(#cc-gold)" stroke="#b56922" stroke-width="2"/>
          </g>
        </defs>
        <g color="#80a28b">${repeat(24,i=>stamp('fir',i*44,231,.36+((i*11)%8)/10))}</g>
        ${stamp('tree',63,218,.83)}${stamp('tree',245,234,.68)}${stamp('tree',768,217,.64)}${stamp('tree',944,245,.9)}
        <g class="card-center-tree">${stamp('tree',470,202,.96)}</g>
      </svg>
    </div>
    <div class="card-track"></div>
    <svg class="card-express" viewBox="0 0 660 160" aria-hidden="true">
      <defs>
        <g id="cc-wheel">
          <circle r="24" fill="#203337" stroke="#151e24" stroke-width="3"/>
          <circle r="18" fill="#ad2426" stroke="#e9b254" stroke-width="3"/>
          <g class="card-spokes">${repeat(4,i=>`<path transform="rotate(${45*i})" d="M0-18V18" stroke="#fdd479" stroke-width="3"/>`)}
            <circle cx="8" r="4" fill="#fff5d5"/></g>
          <circle r="6" fill="url(#cc-gold)"/>
        </g>
        <g id="cc-boxcar">
          <rect width="163" height="51" rx="6" fill="#206b55" stroke="#0e3c37" stroke-width="5"/>
          <path d="M0 6H162M0 41H162" stroke="#edbe67" stroke-width="4"/>
          <g fill="#efbd66">${stamp('star',32,24,.7)}${stamp('star',82,24,.7)}${stamp('star',131,24,.7)}</g>
          ${stamp('wheel',31,53,.85)}${stamp('wheel',131,53,.85)}
        </g>
        <g id="cc-gift">
          <rect x="-26" y="-55" width="52" height="60" rx="2" fill="currentColor"/><rect x="-29" y="-57" width="58" height="13" fill="currentColor"/>
          <path d="M0 0V-57C-31-89-29-41 0-57C28-89 31-41 0-57" stroke="#ffd47b" stroke-width="6" fill="none"/>
        </g>
      </defs>
      <path d="M16 115H635" stroke="#522d28" stroke-width="14"/>
      <g color="#bf2934">${stamp('gift',51,83,1.03,-12)}${stamp('gift',148,83,.8,12)}${stamp('gift',279,86,1.22,4)}</g>
      <g color="#1f513e">${stamp('gift',100,85,1.14,5)}${stamp('gift',330,80,.9,10)}</g>
      ${stamp('fruit',226,78,2)}
      ${stamp('boxcar',16,79)}${stamp('boxcar',204,79)}
      <path fill="#274845" d="M545 77V38L532 17H607L595 38V77Z"/>
      <path stroke="#d7a445" stroke-width="8" d="M533 16H607M539 35H601"/>
      <g transform="translate(415 12)">
        <rect x="46" y="45" width="159" height="55" rx="18" fill="#1c5042" stroke="#0c3231" stroke-width="5"/>
        <path stroke="#f4b659" stroke-width="9" d="M105 45V100M171 45V100M197 47V99"/>
        <rect y="5" width="90" height="95" fill="url(#cc-velvet)" stroke="#882127" stroke-width="5"/>
        <path fill="#263b39" stroke="#d79d40" stroke-width="5" d="M-13 7Q45-11 103 7V18H-13Z"/>
        <rect x="19" y="28" width="53" height="38" rx="6" fill="#ffdd85" stroke="#382f2a" stroke-width="5"/>
        <path stroke="#754026" stroke-width="4" d="M45 30V66"/>
        <path fill="#ae2432" stroke="#6b1427" stroke-width="4" d="M-15 96H205L238 126H204L192 113H-15Z"/>
        <circle cx="204" cy="65" r="13" fill="#ffdf8a" stroke="#c5812e" stroke-width="4"/>
        ${stamp('wheel',32,109,1.34)}${stamp('wheel',100,116)}${stamp('wheel',166,116)}
      </g>
      <g fill="#fff" stroke="#dac397" stroke-width="1.5" transform="translate(568)">
        <circle class="card-steam" r="12"/><circle class="card-steam" r="9" style="animation-delay:-.65s"/><circle class="card-steam" r="11" style="animation-delay:-1.3s"/>
      </g>
    </svg>`;
}

export function drawGreeting(back, style) {
  const render = { night: village, bells, train }[style];
  back.dataset.theme = style;
  // Only author-defined artwork enters this markup. User filenames stay on the front.
  back.innerHTML = blocks + glimmers() + render();
}
