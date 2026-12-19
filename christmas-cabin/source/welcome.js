// The exporter serializes the light DOM. Keep all transient state (including
// skip, error and animation state) inside the shadow root of this one visit.
(() => {
  const host = document.getElementById('welcome');
  const root = host.attachShadow({ mode: 'open' });
  root.append(document.getElementById('winter-window').content.cloneNode(true));
  const panel = root.querySelector('.window');
  const status = root.querySelector('.status');
  const skip = root.querySelector('.skip');
  const retry = root.querySelector('.retry');
  const canvas = root.querySelector('canvas');
  const began = performance.now();
  const introDuration = 3000;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let small = navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2;
  function simplify() {
    small = true;
    panel.classList.add('lite');
  }
  if (small) simplify();
  let skipped = false;
  let transition;
  let releaseIntroWait;
  let failed = false;

  function skipIntro() {
    skipped = true;
    releaseIntroWait?.();
    panel.classList.add('still');
    skip.hidden = true;
    status.textContent = '正在点亮小屋…';
    transition?.finish();
  }
  function handleKey(event) {
    if (event.key === 'Escape' && !failed) skipIntro();
    if (!event.ctrlKey && !event.metaKey && !event.altKey) event.stopPropagation();
  }
  document.addEventListener('keydown', handleKey, true);
  skip.addEventListener('click', skipIntro);
  retry.addEventListener('click', () => location.reload());

  const slow = setTimeout(() => {
    status.textContent = '小屋仍在加载中';
    retry.hidden = false;
  }, 15000);
  host.fail = error => {
    if (failed) return;
    failed = true;
    releaseIntroWait?.();
    clearTimeout(slow);
    transition?.cancel();
    panel.classList.add('still');
    status.textContent = '小屋启动失败';
    skip.hidden = true;
    retry.hidden = false;
    console.error('Cabin initialization failed', error);
  };

  // The compositor can keep moving the snowfall while shaders and meshes load.
  host.painted = new Promise(resolve => requestAnimationFrame(start => {
    requestAnimationFrame(now => {
      if (now - start > 80) simplify();
      resolve();
    });
  }));
  host.enter = async () => {
    if (failed) return;
    performance.mark('cabin-first-frame');
    clearTimeout(slow);
    const fadeDuration = host.animate ? (small ? 170 : 570) : 0;
    if (!skipped && !reduced.matches) {
      const remaining = introDuration - (performance.now() - began) - fadeDuration;
      if (remaining > 0) {
        await new Promise(resolve => {
          const done = () => {
            clearTimeout(timer);
            reduced.removeEventListener?.('change', done);
            releaseIntroWait = undefined;
            resolve();
          };
          const timer = setTimeout(done, remaining);
          releaseIntroWait = done;
          reduced.addEventListener?.('change', done);
        });
      }
    }
    if (failed) return;
    const remainingFade = Math.min(fadeDuration, introDuration - (performance.now() - began));
    if (!skipped && !reduced.matches && remainingFade > 0) {
      transition = host.animate([
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: small ? 'scale(1)' : 'scale(1.095)' },
      ], { duration: remainingFade, easing: 'cubic-bezier(.55,0,.22,1)', fill: 'forwards' });
      try {
        await transition.finished;
      } catch (error) {
        if (!failed) throw error;
      }
      if (failed) return;
    }
    document.removeEventListener('keydown', handleKey, true);
    observer.disconnect();
    canvas.width = canvas.height = 0;
    root.replaceChildren();
    document.querySelector('.cabin-shell').inert = false;
    host.remove();
    performance.mark('cabin-interactive');
  };

  const observer = new ResizeObserver(() => {
    if (skipped || failed) return;
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt((small ? 640000 : 1600000) / (width * height)));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    if (!ctx) return;
    ctx.scale(canvas.width / width, canvas.height / height);
    paintValley(ctx, width, height);
  });
  observer.observe(host);

  // A single painted layer, regenerated only on resize. Work in CSS pixels so
  // the cottage and trees keep their proportions across different aspect ratios.
  function paintValley(ctx, w, h) {
    let seed = 429;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    function glow(x, y, radius, color) {
      const wash = ctx.createRadialGradient(x, y, 0, x, y, radius);
      wash.addColorStop(0, color);
      wash.addColorStop(1, color.slice(0, 7) + '00');
      ctx.fillStyle = wash;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    function line(path, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke(new Path2D(path));
    }
    function fill(path, color) {
      ctx.fillStyle = color;
      ctx.fill(new Path2D(path));
    }
    const star = new Path2D('M0-1L.12-.16L.65 0L.12.16L0 1L-.12.16L-.65 0L-.12-.16Z');
    function sparkle(x, y, size) {
      glow(x, y, size * 1.45, '#ffbb5099');
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      ctx.fillStyle = '#fff6bf';
      ctx.fill(star);
      ctx.restore();
    }
    const u = Math.min(w, h);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#040f1e');
    sky.addColorStop(.45, '#0c263e');
    sky.addColorStop(.67, '#405878');
    sky.addColorStop(.83, '#d49777');
    sky.addColorStop(1, '#172535');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    glow(w * .5, h * .31, u * .48, '#297e805c');
    for (let i = 0; i < Math.min(630, w * h / 1750); i++) {
      const x = random() * w, y = random() * h * .78;
      const size = .4 + random() ** 3 * 1.65;
      ctx.fillStyle = ['#ffe6a5ce', '#fffceb91', '#cdf1ff9c'][i % 3];
      ctx.fillRect(x, y, size, size);
      if (i % 24 === 0 && Math.abs(x - w / 2) > .26 * u) sparkle(x, y, 3 + size * 4);
    }
    for (const side of [1, -1]) {
      ctx.save();
      if (side < 0) { ctx.translate(w, 0); ctx.scale(-1, 1); }
      for (const [offset, drop, scale] of [[.067,.26,.023],[.132,.155,.015],[.211,.095,.009]]) {
        const x = w * offset, y = h * drop, size = u * scale;
        line('M' + x + ' 0V' + y, '#ffd588a3', 1);
        for (const r of [.5, .85]) sparkle(x, y * r, size * .27);
        sparkle(x, y, size * 1.68);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size, size);
        line('M0-1.7L.74 0L0 1.7L-.74 0Z', '#f8cd7a', .045);
        ctx.restore();
      }
      ctx.restore();
    }
    // Snow-lit ridgelines and overlapping stands of evergreens.
    for (let row = 0; row < 3; row++) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i <= 82; i++) {
        const x = i / 82;
        const slope = Math.abs(.5 - x);
        const y = .785 + row * .035 - slope * .25 + .024 * Math.sin(i * .42 + row) + random() * .016;
        ctx.lineTo(x * w, y * h);
      }
      ctx.lineTo(w, h);
      ctx.fillStyle = ['#707998', '#435878', '#264261'][row];
      ctx.fill();
    }
    // Each bough has a dark underside and an irregular illuminated snow cap.
    const foliage = new Path2D('M0-35L-10-20L-7-21Q-13-12-18-11L-15-10L-23-5L-19-4L-25 0L-10-1L-13 1L0-2L15 2L13-1L25 0L20-4L23-5L13-12L17-11Q7-20 0-35');
    const cap = new Path2D('M0-36L-10-20L-7-21L-16-13L-14-13L-22-7Q-14-6-9-11Q-5-9 0-15Q6-10 11-11Q14-7 22-7L15-12L17-11Q7-20 0-36');
    function pine(x, y, height, near) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(height / 117, height / 117);
      ctx.fillStyle = '#0b1c2e';
      ctx.fillRect(-1.5, -80, 3, 80);
      for (let layer = 0; layer < 8; layer++) {
        ctx.save();
        ctx.translate(0, -7 - layer * 12);
        ctx.scale(1.15 - layer * .128, 1 - layer * .036);
        ctx.fillStyle = near ? '#061627' : '#18334a';
        ctx.fill(foliage);
        ctx.fillStyle = near ? '#4e698b' : '#95acca';
        ctx.fill(cap);
        ctx.restore();
      }
      ctx.restore();
    }
    for (let i = 0; i < 48; i++) {
      const x = w * (i + random()) / 48;
      const edge = Math.abs(x / w - .5);
      pine(x, h * (.87 - .06 * edge), h * (.04 + edge * .32 * random()), false);
    }
    ctx.save();
    ctx.scale(w, h);
    fill('M0 .80Q.25 .89 .5 .83T1 .81V1H0Z', '#9bb4d1');
    fill('M0 .84Q.24 .91 .5 .85T1 .84V1H0Z', '#587194');
    fill('M.50 .836Q.44 .86 .51 .88T.40 1H.61Q.66 .92 .53 .89T.50 .836Z', '#cad7e4');
    fill('M0 .84Q.24 .90 .36 .93Q.41 .95 .29 1H0ZM1 .84Q.72 .90 .64 .96L.62 1H1Z', '#345375');
    fill('M0 .91Q.24 .93 .36 1H0ZM1 .91Q.76 .92 .60 1H1Z', '#142e49');
    ctx.restore();
    ctx.save();
    ctx.translate(w / 2, h * .845);
    const scale = Math.min(w * .0021, h * .00148);
    ctx.scale(scale, scale);
    glow(0, -14, 110, '#ffb95388');
    fill('M-46 0V-43L-16-68L47-47V0Z', '#582b24');
    fill('M-42-3V-39L-16-65L10-39V-3Z', '#9b5131');
    fill('M31-46V-72H40V-46Z', '#482628');
    fill('M-16-70H33L57-35H12Z', '#233448');
    fill('M-16-71H35L57-42Q32-47 9-41Z', '#b1cbe0');
    line('M-51-34L-16-71L17-34M28-72H43', '#f2eee5', 6);
    line('M-46-35V-2H46M10-35V-1M46-35V-1', '#502324', 3);
    fill('M-23 0V-24Q-16-29-9-24V0Z', '#49232a');
    fill('M-20-12V-22H-12V-12Z', '#ffc558');
    line('M-16-67L13-37H55M-16-67L-49-35', '#fff9e6', 2);
    line('M-24-1H-7M-26 2H-5', '#fff8da', 1.8);
    glow(-16, -19, 14, '#ffc453a1');
    for (const [x,y] of [[-16,-45],[-31,-18],[-2,-18],[22,-18],[38,-18]]) {
      glow(x, y, 17, '#ffc63d');
      ctx.fillStyle = '#ffebb0';
      ctx.fillRect(x-4, y-6, 8, 12);
      ctx.fillStyle = '#a55926';
      ctx.fillRect(x-.6, y-6, 1.2, 12);
      ctx.fillRect(x-4, y-1, 8, 1.2);
    }
    for (let i = 0; i < 11; i++) sparkle(-47 + i*6, -36 - (5 - Math.abs(i-5))*6, 2.3);
    glow(-13, -3, 23, '#ffd97191');
    for (let i = 0; i < 9; i++) {
      glow(35 + i * 2.2 + Math.sin(i) * 2, -76 - i * 3.4, 5 + i * 1.35, '#fff9e826');
    }
    ctx.restore();
    for (const side of [1, -1]) {
      for (let i = 0; i < 9; i++) {
        const depth = i / 8;
        const x = w / 2 + side * (w * (.14 + depth * .37) + random() * w * .023);
        const y = h * (.88 + depth * .16);
        const height = u * (.12 + depth * .48) * (.64 + random() * .52);
        pine(x, y, height, true);
        for (let j = 0; j < 7; j++) {
          const t = random() * .8;
          sparkle(x + (random() - .5) * height * (.33 - t * .29), y - height * (t + .1), random() * 4 + 1);
        }
      }
    }
  }
})();
