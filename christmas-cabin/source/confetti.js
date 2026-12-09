const turn = Math.PI * 2;
const ribbonSteps = 24;
const palette = [
  ['#f1ad48', '#ffe7a6'], ['#ec7864', '#ffc1a4'], ['#e178a4', '#ffc7db'],
  ['#6ac7a8', '#c4f2de'], ['#70b5e3', '#caeaff'], ['#aa95e6', '#e8d6ff'],
];
const paperShapes = [
  'M0 -.52 .52 -.06 .09 .49 -.49 .12Z',
  'M-.28 -.55 .54 .22 -.50 .41Z',
  'M-.49 -.29 .40 -.48 .47 .31 -.32 .50Z',
].map((shape) => new Path2D(shape));

const random = (min, max) => min + Math.random() * (max - min);
function smoothstep(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function makePieces(count, { heights, fallSpeeds, lifetimes, stagger }, makeArt) {
  const firstColor = Math.floor(random(0, palette.length));
  return Array.from({ length: count }, (_, index) => {
    const side = 2 * index / (count - 1) - 1;
    return {
      color: palette[(firstColor + index) % palette.length],
      phase: random(0, turn),
      delay: random(0, stagger),
      lifetime: random(...lifetimes),
      distance: side * random(154, 208) + random(-16, 16),
      peakHeight: random(...heights) - 14 * Math.abs(side),
      riseTime: random(.92, 1.46),
      fallSpeed: random(...fallSpeeds),
      sway: random(1.55, 2.8),
      ...makeArt(index, side),
    };
  });
}

function drawRibbon(ctx, ribbon, age) {
  const { length, width, bend, waves, phase, angle, color, roll } = ribbon;
  const wavePhase = phase - age * 2.2;
  const twist = phase + age * roll;
  const unfold = 1 - .72 * Math.exp(-7 * age);
  ctx.rotate(angle * (.54 + .46 * Math.exp(-age)) + Math.sin(phase + age * 1.8) * .38);
  ctx.scale(unfold, unfold);

  const sheen = ctx.createLinearGradient(0, -length / 2, 0, length / 2);
  const gleam = Math.sin(twist) * .085;
  sheen.addColorStop(0, color[0]);
  sheen.addColorStop(.22 + gleam, color[1]);
  sheen.addColorStop(.49 + gleam, color[0]);
  sheen.addColorStop(.76 + gleam, color[1]);
  sheen.addColorStop(1, color[0]);
  ctx.fillStyle = sheen;

  ctx.beginPath();
  // Trace both edges of the strip. Twists narrow it without straightening its centerline.
  for (const edge of [1, -1]) {
    for (let i = 0; i <= ribbonSteps; i += 1) {
      const t = edge === 1 ? i / ribbonSteps : 1 - i / ribbonSteps;
      const wave = t * waves * turn + wavePhase;
      const x = bend * (Math.sin(wave) + .21 * Math.sin(1.7 * wave + phase));
      const face = .28 + .72 * Math.abs(Math.cos(t * waves * turn + twist));
      const taper = .40 + .60 * Math.sin(Math.PI * t);
      ctx.lineTo(x + edge * width * .5 * face * taper, (t - .5) * length);
    }
  }
  ctx.closePath();
  ctx.fill();
}

function drawPaper(ctx, piece, age) {
  const { phase, roll, size, color, outline, shape } = piece;
  const flip = Math.cos(phase + age * roll);
  ctx.rotate(phase + age * roll * .37);
  ctx.scale(size * Math.max(.15, Math.abs(flip)), size);
  ctx.fillStyle = color[flip > 0 ? 1 : 0];
  if (outline) {
    ctx.lineWidth = .155;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.stroke(shape);
    ctx.globalAlpha *= .21;
  }
  ctx.fill(shape);
}

function drawGlint(ctx, piece, age) {
  ctx.fillStyle = piece.color[1];
  ctx.globalAlpha *= .65 + Math.sin(piece.phase + age * piece.roll) * .29;
  ctx.beginPath();
  ctx.arc(0, 0, piece.size, 0, turn);
  ctx.fill();
}

export function launchConfetti(spot, plane, duration) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const [left, top, hitWidth, hitHeight] = spot.hit;
  const stocking = spot.type === 'stocking';
  const x = left + hitWidth * (stocking ? .67 : .5);
  const y = top + hitHeight * (stocking ? .11 : .12);
  const flight = stocking
    ? { horizontal: .70, drift: 62, lift: .68, fall: .83, fadeBelow: 54 }
    : { horizontal: 1, drift: 0, lift: 1, fall: 1, fadeBelow: 14 };
  const originX = 320;
  const originY = 250;
  const width = originX * 2;
  const height = originY + 112;
  const displayScale = plane.getBoundingClientRect().width / plane.clientWidth;
  const resolution = Math.max(1, Math.min(2, window.devicePixelRatio * displayScale));
  canvas.width = Math.ceil(width * resolution);
  canvas.height = Math.ceil(height * resolution);
  canvas.className = 'hotspot-reward';
  canvas.dataset.reward = 'ribbons';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { width: width + 'px', height: height + 'px',
    left: x - originX + 'px', top: y - originY + 'px' });
  ctx.setTransform(resolution, 0, 0, resolution, originX * resolution, originY * resolution);

  const pieces = [
    ...makePieces(14, { heights: [80, 201], fallSpeeds: [23, 42], lifetimes: [3.05, 4.55], stagger: .34 }, () => ({
      draw: drawGlint, size: random(1.15, 2.45), roll: random(3.3, 6.4),
    })),
    ...makePieces(23, { heights: [85, 191], fallSpeeds: [34, 53], lifetimes: [3.75, 4.98], stagger: .28 }, (index) => ({
      draw: drawPaper, size: random(5.8, 12), roll: random(3.4, 7.1) * (index % 2 ? -1 : 1),
      shape: paperShapes[index % paperShapes.length], outline: index % 4 === 0,
    })),
    ...makePieces(9, { heights: [128, 184], fallSpeeds: [29, 45], lifetimes: [4.5, 5.08], stagger: .18 }, (_, side) => ({
      draw: drawRibbon, length: random(52, 91), width: random(3.5, 5.3), bend: random(5, 10.7),
      waves: random(.97, 1.72), angle: side * .84 + random(-.46, .46), roll: random(1.55, 2.5),
    })),
  ];

  function draw(elapsed) {
    ctx.clearRect(-originX, -originY, width, height);
    for (const piece of pieces) {
      const age = elapsed - piece.delay;
      if (age <= 0 || age >= piece.lifetime) continue;

      const spread = 1 - Math.exp(-1.58 * age);
      const breeze = Math.sin(piece.phase + age * piece.sway) - Math.sin(piece.phase);
      const dx = spread * (piece.distance * flight.horizontal + flight.drift + age * 4.6 + breeze * 12);
      const lift = Math.sin(Math.min(1, age / piece.riseTime) * Math.PI / 2);
      const afterPeak = Math.max(0, age - piece.riseTime);
      // Ease into a slow terminal fall after the initial lift.
      const fall = piece.fallSpeed * (afterPeak - (1 - Math.exp(-2.4 * afterPeak)) / 2.4);
      const dy = -piece.peakHeight * lift * flight.lift + fall * flight.fall + spread * Math.sin(piece.phase + age * 2.5) * 5;
      const fadeNearEnd = smoothstep((piece.lifetime - age) / 1.16);
      const fadeBelowOrigin = 1 - smoothstep((dy - flight.fadeBelow) / 44);

      ctx.save();
      ctx.translate(dx, dy);
      ctx.globalAlpha = smoothstep(age / .17) * fadeNearEnd * fadeBelowOrigin;
      piece.draw(ctx, piece, age);
      ctx.restore();
    }
  }

  function remove() {
    canvas.remove();
    if (spot.rewardNode === canvas) delete spot.rewardNode;
  }

  spot.rewardNode?.remove();
  spot.rewardNode = canvas;
  plane.append(canvas);
  if (!duration) {
    draw(1.04);
    canvas.animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .6 }, { opacity: 0 }],
      { duration: 1500, fill: 'both' }).finished.then(remove, remove);
    return;
  }

  const start = performance.now() + Math.min(90, duration * .09);
  const lifetime = Math.max(...pieces.map((piece) => piece.delay + piece.lifetime));
  function frame(now) {
    const elapsed = (now - start) / 1000;
    if (elapsed >= lifetime || !canvas.isConnected) {
      remove();
      return;
    }
    if (elapsed > 0) draw(elapsed);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
