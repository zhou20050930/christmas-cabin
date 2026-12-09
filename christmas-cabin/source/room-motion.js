import { ROOM_WIDTH, ROOM_HEIGHT, roomObjects, windowGlass } from './objects.js';
import sleighAsset from './santa-sleigh.webp';

const turn = 2 * Math.PI;
const wrap = (value, span) => ((value % span) + span) % span;
const mix = (from, to, amount) => from + (to - from) * amount;

function surface(parent, name, x, y, width, height, resolution = 1) {
  const canvas = document.createElement('canvas');
  canvas.id = name;
  canvas.className = 'room-effect';
  canvas.width = Math.ceil(width * resolution);
  canvas.height = Math.ceil(height * resolution);
  Object.assign(canvas.style, { left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px' });
  parent.append(canvas);
  const context = canvas.getContext('2d');
  context.scale(resolution, resolution);
  return context;
}

function sprite(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  for (const [position, color] of stops) gradient.addColorStop(position, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);
  return canvas;
}

function stamp(ctx, brush, x, y, radius, opacity) {
  ctx.globalAlpha = opacity;
  ctx.drawImage(brush, x - radius, y - radius, radius * 2, radius * 2);
}

function randomSource(seed) {
  return (low = 0, high = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return mix(low, high, seed / 4294967296);
  };
}

function makeWindowFlight() {
  const sleigh = new Image();
  sleigh.src = sleighAsset;
  const glow = sprite([[0, '#fff3bd'], [.36, '#ffd580b8'], [1, '#ffc65a00']]);
  const teamWidth = 186;
  const leftEdge = 1279;
  const rightEdge = 1477;
  const positionX = (progress) => mix(leftEdge - teamWidth, rightEdge + 48, progress);
  const positionY = (progress) => 184 - 22 * Math.sin(Math.PI * progress) - 7 * progress +
    3.2 * Math.sin(progress * turn * 3);

  return (ctx, progress, still) => {
    if (progress === null || !sleigh.naturalWidth) return;
    const width = still ? teamWidth - 12 : teamWidth;
    const height = width * sleigh.naturalHeight / sleigh.naturalWidth;
    if (!still) {
      for (let index = 0; index < 17; index += 1) {
        const trail = progress - (index + 1) * .007;
        if (trail < 0) break;
        const fade = 1 - index / 17;
        stamp(ctx, glow, positionX(trail) - 4, positionY(trail) + 10 + Math.sin(index * 2.4) * 9,
          1.15 + (index % 4) * .51, fade * (.56 + .25 * Math.sin(progress * 130 + index)));
      }
    }
    const left = still ? (leftEdge + rightEdge - width) / 2 : positionX(progress);
    const centerY = positionY(still ? .5 : progress);
    ctx.globalAlpha = still ? Math.min(1, progress * 7, (1 - progress) * 7) : 1;
    ctx.drawImage(sleigh, left, centerY - height / 2, width, height);
  };
}

function makeSnow(parent, { far, near }, moonStrength) {
  const { x, y, width, height } = windowGlass;
  const margin = 16;
  const ctx = surface(parent, 'window-snow', x, y, width, height);
  ctx.canvas.dataset.sceneId = 'window';
  ctx.translate(-x, -y);
  // Six panes in the backdrop, following the curtains, mullions and chair.
  const panes = new Path2D(
    'M1309 110H1371V224H1279Q1296 170 1309 110Z M1385 110H1447Q1459 177 1477 224H1385Z ' +
    'M1274 238H1372V337H1263V269Z M1384 238H1480L1491 270V337H1384Z ' +
    'M1263 350H1372V423Q1355 423 1347 429H1263Z M1384 350H1491V396Q1456 394 1433 408L1384 421Z',
  );
  const skyLight = ctx.createRadialGradient(1406, 123, 5, 1390, 176, 222);
  skyLight.addColorStop(0, '#97c9ff4c');
  skyLight.addColorStop(.4, '#548fdb35');
  skyLight.addColorStop(.76, '#5c9ce315');
  skyLight.addColorStop(1, '#5c9ce300');
  const random = randomSource(14893);
  const flight = makeWindowFlight();
  const crisp = sprite([[0, '#f4faff'], [.48, '#e1efffc6'], [1, '#b2d6ff00']]);
  const soft = sprite([[0, '#f7fbff'], [.36, '#e4f0ffbb'], [.72, '#c4e2ff45'], [1, '#b5dcff00']]);
  const layers = [far, near].map((layer, index) => ({
    brush: index === 0 ? crisp : soft,
    drift: layer.drift,
    flakes: Array.from({ length: layer.count }, () => ({
      x: random(0, width), y: random(0, height + margin), radius: random(...layer.radius),
      speed: random(...layer.fall), opacity: random(...layer.opacity),
      phase: random(0, turn), sway: random(.62, 1.38),
    })),
  }));

  const gustFlakes = Array.from({ length: 18 }, () => ({
    x: random(-37, 34), y: random(), fall: random(.44, 1.28), radius: random(.9, 2.1),
  }));

  return (time, { snowLeft, snowRight, windowFlight, windowStill }) => {
    ctx.clearRect(x, y, width, height);
    ctx.save();
    ctx.clip(panes);
    ctx.globalAlpha = moonStrength;
    ctx.fillStyle = skyLight;
    ctx.fillRect(x, y, width, height);
    for (const [index, { flakes, drift, brush }] of layers.entries()) {
      if (index === 1) flight(ctx, windowFlight, windowStill);
      for (const flake of flakes) {
        const side = Math.sin(time * .46 * flake.sway + flake.phase) * drift + time * drift * .13;
        const left = x + wrap(flake.x + side, width);
        const top = y - margin + wrap(flake.y + time * flake.speed, height + margin * 2);
        stamp(ctx, brush, left, top, flake.radius, flake.opacity);
      }
    }
    for (const [center, base, gust] of [[1315, 421, snowLeft], [1415, 398, snowRight]]) {
      if (gust <= 0 || gust >= 1) continue;
      const fade = Math.sin(gust * Math.PI);
      for (const flake of gustFlakes) {
        const side = center + flake.x + gust * 19;
        const drop = base - 84 + wrap(flake.y + gust * flake.fall * 2.5, 1) * 78;
        stamp(ctx, soft, side, drop, flake.radius, fade * .88);
      }
    }
    ctx.restore();
  };
}

function makeMoonSpill(parent, strength) {
  const x = 944;
  const y = 89;
  const ctx = surface(parent, 'window-reflections', x, y, 656, 811, .85);
  ctx.translate(-x, -y);
  ctx.globalAlpha = strength;

  // Soft grazing light follows the curtain folds, the sill and the top of the armchair.
  const leftCurtain = ctx.createLinearGradient(1178, 0, 1304, 0);
  leftCurtain.addColorStop(0, '#577cba00');
  leftCurtain.addColorStop(.64, '#83a9ea25');
  leftCurtain.addColorStop(1, '#bbdaff70');
  ctx.fillStyle = leftCurtain;
  ctx.filter = 'blur(4px)';
  ctx.fill(new Path2D('M1306 106Q1288 186 1257 254Q1238 286 1217 299Q1229 352 1249 447L1237 471Q1217 385 1198 310Q1236 278 1254 221L1290 107Z'));

  const rightCurtain = ctx.createLinearGradient(1444, 0, 1543, 0);
  rightCurtain.addColorStop(0, '#b7dbff69');
  rightCurtain.addColorStop(.29, '#769fda3d');
  rightCurtain.addColorStop(1, '#587fc000');
  ctx.fillStyle = rightCurtain;
  ctx.fill(new Path2D('M1441 105Q1463 206 1525 301Q1522 331 1510 359L1533 354Q1544 320 1544 291Q1490 224 1466 105Z'));

  const ledgeLight = ctx.createLinearGradient(1388, 404, 1388, 514);
  ledgeLight.addColorStop(0, '#c1dbff57');
  ledgeLight.addColorStop(.35, '#8db9ff30');
  ledgeLight.addColorStop(1, '#668cc700');
  ctx.fillStyle = ledgeLight;
  ctx.fill(new Path2D('M1258 428L1343 428Q1403 408 1444 401Q1460 389 1502 391L1499 430Q1427 448 1396 487Q1354 499 1323 492L1331 457L1258 452Z'));

  // Window bars interrupt the soft projected light on the wood in front of the chair.
  const floorLight = ctx.createLinearGradient(1430, 702, 1110, 892);
  floorLight.addColorStop(0, '#9dc3ff00');
  floorLight.addColorStop(.3, '#9dc3ff3f');
  floorLight.addColorStop(.61, '#8ab1ef34');
  floorLight.addColorStop(1, '#819ee100');
  ctx.fillStyle = floorLight;
  ctx.filter = 'blur(6px)';
  ctx.fill(new Path2D('M1353 765L1424 766L1285 869L1177 862Z M1436 768L1506 769L1379 877L1299 870Z M1164 870L1273 879L1234 908L1121 899Z M1288 881L1366 886L1338 911L1247 909Z'));
}

function makeDust(parent, config) {
  const ctx = surface(parent, 'room-dust', 0, 0, ROOM_WIDTH, ROOM_HEIGHT, .5);
  const random = randomSource(1254);
  const glow = sprite([[0, '#ffeab4'], [.30, '#ffd791ba'], [.64, '#ffb45d36'], [1, '#ffb45d00']]);
  const dust = Array.from({ length: config.count }, () => ({
    x: random(142, 1130), y: random(),
    radius: random(...config.radius), speed: random(...config.rise),
    phase: random(0, turn), opacity: random(.36, 1),
  }));
  const top = 124;
  const height = 635;
  return (time) => {
    ctx.clearRect(0, 0, ROOM_WIDTH, ROOM_HEIGHT);
    for (const mote of dust) {
      const travel = wrap(mote.y - time * mote.speed / height, 1);
      const x = mote.x + config.drift * Math.sin(time * .27 + mote.phase);
      const opacity = Math.sin(travel * Math.PI) * (.68 + .32 * Math.sin(time * .8 + mote.phase));
      stamp(ctx, glow, x, top + travel * height, mote.radius, opacity * mote.opacity * config.opacity);
    }
  };
}

export function fireEnergy(time, config) {
  const [slow, middle, fast] = config.flicker;
  const t = time * config.speed;
  return .58 + .24 * Math.sin(t * slow * turn) +
    .12 * Math.sin(t * middle * turn + .92) + .06 * Math.sin(t * fast * turn + 2.15);
}

function makeFire(parent, config) {
  const pools = ['left', 'right'].map((side) => {
    const spill = document.createElement('div');
    spill.className = 'room-effect fire-spill fire-spill-' + side;
    parent.append(spill);
    return spill;
  });
  const ctx = surface(parent, 'hearth-flames', 83, 425, 232, 236);
  ctx.translate(0, 39);
  const hearth = new Path2D('M0 197V58Q0 12 34-12Q72-37 114-35Q177-38 220 12L232 58V197Z');
  const bed = ctx.createRadialGradient(118, 182, 4, 118, 182, 113);
  bed.addColorStop(0, '#ff973a8c');
  bed.addColorStop(.42, '#e4491556');
  bed.addColorStop(1, '#b72d0800');
  const outer = ctx.createLinearGradient(0, 181, 0, 38);
  outer.addColorStop(0, '#ff9134');
  outer.addColorStop(.38, '#ff6f21fa');
  outer.addColorStop(.72, '#e24013b5');
  outer.addColorStop(1, '#bf2d1010');
  const inner = ctx.createLinearGradient(0, 181, 0, 64);
  inner.addColorStop(0, '#fff4c4');
  inner.addColorStop(.28, '#ffd072');
  inner.addColorStop(.58, '#ff9629e8');
  inner.addColorStop(.83, '#ff6d2460');
  inner.addColorStop(1, '#ff562000');
  const core = ctx.createRadialGradient(116, 180, 2, 116, 180, 36);
  core.addColorStop(0, '#fff5ce');
  core.addColorStop(.32, '#ffce5ec5');
  core.addColorStop(1, '#ff842000');
  const ember = sprite([[0, '#fff1a3'], [.33, '#ffc05bc0'], [.66, '#f969222e'], [1, '#ff601400']]);
  const random = randomSource(603);
  const tongues = [
    [52, 28, 94, .81, 1.22], [93, 27, 129, 1.21, .36],
    [137, 35, 154, .97, 2.73], [181, 23, 100, 1.39, 1.72],
    [72, 19, 63, 1.32, 3.05], [116, 24, 91, 1.11, 2.42],
    [157, 23, 72, 1.44, 4.13],
  ];
  const sparks = Array.from({ length: config.embers }, () => ({
    phase: random(), period: random(1.18, 2.45), x: random(50, 180),
    radius: random(1.5, 3.0), rise: random(39, 116), drift: random(-24, 24),
  }));

  return (time, energy, left, right, hoverLeft, hoverRight) => {
    const t = time * config.speed;
    const fuel = (left + right) / 2;
    [left, right].forEach((level, index) => {
      const drift = .90 + .10 * Math.sin(t * (index ? 7.1 : 5.3) + index * 2.3);
      pools[index].style.opacity = config.glowIntensity * mix(1 - config.glowBreathing, 1, energy) * drift * level;
    });
    ctx.clearRect(0, -39, 232, 236);
    if (!fuel) return;
    ctx.save();
    ctx.clip(hearth);
    ctx.globalAlpha = mix(.67, 1, energy) * fuel;
    ctx.fillStyle = bed;
    ctx.fillRect(0, 0, 232, 197);
    for (const [index, [x, width, height, rate, phase]] of tongues.entries()) {
      const base = 188 - 2.5 * Math.cos(phase);
      const [level, hover] = x < 118 ? [left, hoverLeft] : [right, hoverRight];
      if (level <= .001) continue;
      const lift = height * config.height * (.79 + .13 * energy + .15 * Math.sin(t * rate * turn + phase) + .08 * hover) *
        (.28 + .72 * level);
      const tip = x + config.sway * (Math.sin(t * rate * 3.1 + phase) + .48 * Math.sin(t * 6.3 + phase));
      const neck = tip + width * .59 * Math.sin(t * 3.8 + phase + 1);
      ctx.globalAlpha = config.flameOpacity * Math.min(1, .74 + .24 * energy + .05 * hover) * level;
      ctx.fillStyle = index < 4 ? outer : inner;
      ctx.beginPath();
      ctx.moveTo(x - width, base);
      ctx.bezierCurveTo(x - width * 1.11, base - lift * .34, neck - width, base - lift * .41, tip, base - lift);
      ctx.bezierCurveTo(tip + width * .71, base - lift * .76, neck + width * .28, base - lift * .46, neck + width * .30, base - lift * .36);
      ctx.bezierCurveTo(x + width * 1.22, base - lift * .23, x + width * .99, base - 13, x + width, base);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = (.3 + .31 * energy) * fuel;
    ctx.fillStyle = core;
    ctx.fillRect(78, 143, 76, 55);
    for (const spark of sparks) {
      const age = wrap(t / spark.period + spark.phase, 1);
      const x = spark.x + spark.drift * age + 6 * Math.sin(age * 7 + spark.phase * turn);
      stamp(ctx, ember, x, 181 - spark.rise * age, spark.radius,
        Math.sin(age * Math.PI) * (1 - age) * (spark.x < 118 ? left : right));
    }
    ctx.restore();
  };
}

function makeSteam(parent, config, cup, id) {
  const ctx = surface(parent, id, cup.x - 51, cup.y - 144, 104, 112);
  const mist = sprite([[0, '#fff5dcb3'], [.45, '#fff3df61'], [.72, '#ffefda24'], [1, '#ffefda00']]);

  return (time, strength) => {
    ctx.clearRect(0, 0, 104, 112);
    for (let plume = 0; plume < config.count; plume += 1) {
      for (let bead = 0; bead < 11; bead += 1) {
        const age = wrap(time / config.lifetime + plume / config.count - bead * .019, 1);
        const phase = plume * 2.38;
        const x = 51 + Math.cos(phase) * 7 + Math.sin(age * 8.9 + time * .78 + phase) * config.drift * age;
        const y = 110 - config.rise * age * (1 + strength * .17);
        const opacity = Math.min(age * 18, 1) * (1 - age) ** 1.6 * (1 - bead * .036);
        stamp(ctx, mist, x, y, (2.5 + age * 9 + bead * .09) * (1 + strength * .32),
          Math.min(1, opacity * config.opacity * (1 + strength * .9)));
      }
    }
  };
}

export function mountRoomMotion(cabin, config) {
  const back = document.querySelector('#room-back-effects');
  const front = document.querySelector('#room-front-effects');
  makeMoonSpill(back, config.lighting.moonSpill);
  const snow = makeSnow(back, config.snow, config.lighting.moonSpill);
  const fire = makeFire(back, config.fire);
  const dust = makeDust(front, config.dust);
  const cups = roomObjects.filter(({ type }) => type === 'cocoa');
  const steam = makeSteam(front, config.steam, cups[0].position, 'cocoa-steam');
  const berrySteam = makeSteam(front, config.steam, cups[1].position, 'cocoa-steam-berry');
  const musicTurn = document.querySelector('#music-turn');
  const musicGlint = document.querySelector('#music-glint');
  cabin.style.setProperty('--wall-light-period', config.wallLights.period + 's');
  cabin.style.setProperty('--wall-light-min', config.wallLights.min);
  cabin.style.setProperty('--wall-light-max', config.wallLights.max);
  cabin.style.setProperty('--shadow-opacity', config.lighting.shadowOpacity);
  let drawnTime = -1;
  let drawnSnowTime = -1;
  const previous = {};

  return (time, snowTime, energy, effects) => {
    const moving = drawnTime !== time;
    if (drawnSnowTime !== snowTime || previous.snowLeft !== effects.snowLeft || previous.snowRight !== effects.snowRight ||
      previous.windowFlight !== effects.windowFlight || previous.windowStill !== effects.windowStill) {
      snow(snowTime, effects);
    }
    if (moving || previous.fireLeft !== effects.fireLeft || previous.fireRight !== effects.fireRight ||
      previous.fireHoverLeft !== effects.fireHoverLeft || previous.fireHoverRight !== effects.fireHoverRight) {
      fire(time, energy, effects.fireLeft, effects.fireRight, effects.fireHoverLeft, effects.fireHoverRight);
    }
    if (moving) dust(time);
    if (moving || previous.cocoa !== effects.cocoa) steam(time, effects.cocoa);
    if (moving || previous.cocoaBerry !== effects.cocoaBerry) berrySteam(time + .93, effects.cocoaBerry);
    if (moving || previous.music !== effects.music) {
      const angle = (time / config.musicBox.period + effects.music) * turn;
      const frontView = Math.cos(angle);
      musicTurn.setAttribute('transform', 'translate(2 -33) skewY(' + (7 * Math.sin(angle)) +
        ') scale(' + Math.max(.08, Math.abs(frontView)) + ' 1)');
      musicGlint.setAttribute('cx', 2 + config.musicBox.depth * Math.sin(angle));
      musicGlint.setAttribute('opacity', .36 + .42 * (.5 + .5 * frontView));
    }
    drawnTime = time;
    drawnSnowTime = snowTime;
    Object.assign(previous, effects);
  };
}
