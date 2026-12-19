import * as THREE from 'three';
import { bindRange, setupMusic, setupPanel } from '../../christmas-tree/src/controls.js';
import { setupGestures } from '../../christmas-tree/src/gestures.js';
import { setupMediaUploads } from '../../christmas-tree/src/photos.js';
import { readShareData, setupSharing } from '../../christmas-tree/src/share.js';
import { ROOM_WIDTH, ROOM_HEIGHT, treeParts, treePlacement } from './objects.js';
import { mountRoom } from './room.js';
import { fireEnergy, mountRoomMotion } from './room-motion.js';
import { makeStar, makeTree, onTree } from './tree-core.js';
import { addCabinDecorations } from './tree-decor.js';
import { mountHotspots } from './hotspots.js';
import { mountPhotoFlight } from './photo-flight.js';
import { mountExterior } from './exterior.js';
import { mountAuthorMenu } from './author-menu.js';

const turn = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;
const cabinRanges = ['background-brightness'];
const nextPaintTime = (deadline, now, interval) =>
  (deadline && now < deadline + interval ? deadline : now) + interval;

const welcome = document.getElementById('welcome');

// Yield between construction batches. Keep the initial template snapshot synchronous
// so the offline exporter appends the large gesture payload exactly once.
const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
const yieldTask = () => window.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0));

async function waitForDraw(gl) {
  // Poll the fence without blocking the main thread with finish() or readPixels().
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!fence) throw new Error('Could not track the first WebGL frame');
  gl.flush();
  try {
    let state;
    do {
      await nextFrame();
      state = gl.clientWaitSync(fence, 0, 0);
    } while (state === gl.TIMEOUT_EXPIRED && !gl.isContextLost());
    if (state === gl.WAIT_FAILED || gl.isContextLost()) throw new Error('First WebGL frame failed');
  } finally {
    gl.deleteSync(fence);
  }
}

async function start() {
  // 分享模板要在创建 SVG、写入控件状态之前采集，接收者会重新创建同一布景。
  const { template, shared } = readShareData(cabinRanges);
  const cabin = document.querySelector('.cabin-shell');
  const canvas = document.querySelector('#scene');
  const status = document.querySelector('#scene-status');
  const modeButton = document.querySelector('#cabin-mode');
  const reset = document.querySelector('#view-reset');
  const motion = document.querySelector('#motion');
  const motionLabel = document.querySelector('#motion-label');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(pointer: coarse), (max-width: 900px)');
  const config = JSON.parse(document.querySelector('#cabin-animation-config').textContent);
  const picture = document.querySelector('#room-picture');
  const back = document.querySelector('#background-props');
  const front = document.querySelector('#foreground-props');
  const backEffects = document.querySelector('#room-back-effects');
  const frontEffects = document.querySelector('#room-front-effects');
  const shadow = document.querySelector('#tree-contact-shadow');
  await welcome.painted;
  const decoded = Promise.all([picture, document.getElementById('stocking-source')].map(image => image.decode()));
  mountRoom(config);
  await Promise.all([decoded, yieldTask()]);
  const drawRoom = mountRoomMotion(cabin, config);
  const defaultBrightness = Number(document.querySelector('#background-brightness').defaultValue);
  bindRange('background-brightness', (value) => {
    cabin.style.setProperty('--cabin-backdrop-light', value / 100);
    cabin.style.setProperty('--cabin-decor-light', value / defaultBrightness);
  });
  let ready = false;
  let wakeHotspots = schedule;
  const hotspots = mountHotspots(cabin, config.hotspots, preference, () => wakeHotspots(), sweepTree);

  const view = { x: 0, y: 0, zoom: 1, targetX: 0, targetY: 0, targetZoom: 1 };
  const viewport = { width: 1, height: 1, fit: 1, groundX: 0, groundY: 0, treeScale: 1 };
  const treeAt = treePlacement.position;
  let interactive = false;
  let paused = true;
  let previousFrame = 0;
  let frameId = 0;
  let roomTime = 1.8;
  let snowTime = 1.8;
  let roomEnergy = 0;
  let nextRoomPaint = 0;
  let nextTreePaint = 0;
  const roomInterval = 1000 / config.quality.roomFps;
  let scatterTarget = 0;
  let scatterVelocity = 0;
  let spinYaw = .07;
  let spinDirection = 1;
  let rotationOffset = 0;
  let rotationTarget = 0;
  let snowSpeed = config.snow.speed;
  let treeSize = 100;
  let sweepStarted = -Infinity;
  let projectionDirty = true;

  function roomFraming(depth) {
    const scale = viewport.fit * view.zoom;
    return {
      scale,
      x: (viewport.width - ROOM_WIDTH * scale) / 2 + view.x * depth,
      y: (viewport.height - ROOM_HEIGHT * scale) / 2 + view.y * depth,
    };
  }

  function fitRoom() {
    viewport.width = Math.max(1, canvas.clientWidth);
    viewport.height = Math.max(1, canvas.clientHeight);
    const widthRatio = viewport.width / ROOM_WIDTH;
    const heightRatio = viewport.height / ROOM_HEIGHT;
    // 较窄的屏幕保留窗户、壁炉和桌面。宽屏延续原布景的铺满构图。
    viewport.fit = viewport.width / viewport.height < 1.55
      ? Math.min(widthRatio, heightRatio) : Math.max(widthRatio, heightRatio) * 1.017;
    projectionDirty = true;
  }

  function layoutRoom() {
    const background = roomFraming(.42);
    const foreground = roomFraming(1.16);
    const transform = ({ x, y, scale }) => 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
    for (const layer of [picture, back, backEffects]) layer.style.transform = transform(background);
    for (const layer of [front, frontEffects]) layer.style.transform = transform(foreground);
    hotspots.layoutRoom(background, foreground, viewport);
  }

  function drawAtmosphere(now) {
    if (paused || now >= nextRoomPaint - 1) {
      nextRoomPaint = nextPaintTime(nextRoomPaint, now, roomInterval);
      const { fireLeft, fireRight } = hotspots.effects;
      const flicker = fireEnergy(roomTime, config.fire);
      roomEnergy = (.4 + .6 * flicker) * (fireLeft + fireRight) / 2;
      drawRoom(roomTime, snowTime, flicker, hotspots.effects);
    }
  }

  function advanceClock(now) {
    const elapsed = previousFrame ? Math.min((now - previousFrame) / 1000, .1) : 0;
    previousFrame = now;
    if (!paused) {
      roomTime += elapsed;
      snowTime += elapsed * snowSpeed;
    }
    return elapsed;
  }

  fitRoom();
  layoutRoom();
  await yieldTask();
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: !compact.matches });
  if (!gl) {
    status.textContent = '当前浏览器需要启用 WebGL 2 才能显示圣诞树和屋外场景。';
    status.hidden = false;
    new ResizeObserver(() => { fitRoom(); layoutRoom(); }).observe(canvas);
    function animateRoom(now) {
      frameId = 0;
      advanceClock(now);
      const animating = hotspots.update(now);
      drawAtmosphere(now);
      if (!paused || animating) scheduleRoom();
      else previousFrame = 0;
    }
    function scheduleRoom() {
      if (!frameId && !document.hidden) frameId = requestAnimationFrame(animateRoom);
    }
    function toggleRoomMotion(value) {
      updateMotion(value);
      scheduleRoom();
    }
    wakeHotspots = scheduleRoom;
    document.addEventListener('visibilitychange', () => toggleRoomMotion(paused));
    preference.addEventListener('change', (event) => toggleRoomMotion(event.matches || !config.autoplay));
    motion.addEventListener('click', () => toggleRoomMotion(!paused));
    motion.hidden = false;
    drawAtmosphere(performance.now());
    cabin.toggleAttribute('data-lit', true);
    await nextFrame();
    await welcome.enter();
    toggleRoomMotion(preference.matches || !config.autoplay);
    return;
  }
  const rendererInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const software = rendererInfo && /swiftshader|llvmpipe|software|basic render driver/i.test(
    gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL),
  );
  await yieldTask();
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: !compact.matches });
  renderer.setClearColor(0x000000, 0);
  renderer.debug.onShaderError = () => { throw new Error('The indoor shaders could not be linked'); };
  const exterior = mountExterior({ root: cabin, canvas, renderer, preference, roomView: view, viewport,
    effects: hotspots.effects, playSound: hotspots.playSound, discover: hotspots.discover, schedule,
    isUndiscovered: hotspots.isUndiscovered,
    renderRoom(now) { drawAtmosphere(now); render(now); },
    onLeaveRoom() {
      photos.pauseVideos();
      stopGestures();
    },
    onSwitch() {
      hotspots.clearHints();
      projectionDirty = true;
      previousFrame = nextTreePaint = nextRoomPaint = 0;
      if (exterior.stage) {
        canvas.style.cursor = '';
        photoFlight.cancelOrbit();
      }
    },
  });
  shadow.hidden = false;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  camera.position.set(0, 4.79, 18);
  camera.lookAt(0, 3.3, 0);
  camera.updateMatrixWorld();
  const groundOffset = new THREE.Vector3(0, .39, 0).applyMatrix4(camera.matrixWorldInverse).y;
  const uniforms = {
    uTime: { value: roomTime }, uScale: { value: 1 }, uDpr: { value: 1 },
    uLightRate: { value: turn / config.treeLights.period },
    uParticlePulse: { value: config.treeLights.particlePulse },
    uScatter: { value: 0 }, uScatterWidth: { value: 1 }, uSweep: { value: -1 },
  };
  await yieldTask();
  const { tree, photos, setDensity, sparkles } = makeTree(uniforms, software, config.treeSparkles);
  tree.name = treePlacement.name;
  tree.userData = treePlacement;
  await yieldTask();
  const decorations = addCabinDecorations(tree, onTree, config.treeLights,
    software ? config.quality.software.needlesPerBranch : 18, config.hotspots, config.lighting.bulbBounce);
  const photoFlight = mountPhotoFlight({ photos, canvas, camera, scene, preference, config: config.photoFlight, requestFrame: schedule });
  hotspots.attachTree(decorations.targets, camera, viewport, photoFlight.pick,
    (point) => decorations.lightAt(camera, viewport, point));
  const star = makeStar(uniforms, config.star);
  star.name = treeParts.star.name;
  star.userData = treeParts.star;
  const starAt = treeParts.star.position;
  star.position.set(starAt.x, starAt.y, starAt.z);
  star.quaternion.copy(camera.quaternion);
  const key = new THREE.DirectionalLight(0xffe0b4, config.lighting.keyIntensity);
  const firelight = new THREE.DirectionalLight(0xffa15e, 0);
  const moonlight = new THREE.DirectionalLight(0xa7c9ff, config.lighting.windowRim);
  key.position.set(-2, 7, 6);
  firelight.position.set(-6.6, -2.1, 2.6);
  moonlight.position.set(6, 3.2, -2.8);
  scene.add(tree, star, new THREE.AmbientLight(config.lighting.ambientColor, config.lighting.ambientIntensity),
    key, firelight, moonlight);
  await yieldTask();
  const compiled = renderer.compileAsync(scene, camera);
  const greenery = tree.getObjectByName(treeParts.greenery.name);
  const pointer = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  let treeInterval = 0;

  function applyProjection() {
    layoutRoom();
    const { width, height } = viewport;
    const framing = roomFraming(.94);
    const scale = Math.min(framing.scale * 91.2, width * .148) * treeSize / 100;
    const groundY = framing.y + treeAt.y * framing.scale;
    const groundX = framing.x + treeAt.x * framing.scale;
    const offsetX = (width / 2 - groundX) / scale;
    const offsetY = groundOffset + (groundY - height / 2) / scale;
    camera.left = offsetX - width / (2 * scale);
    camera.right = offsetX + width / (2 * scale);
    camera.top = offsetY + height / (2 * scale);
    camera.bottom = offsetY - height / (2 * scale);
    camera.updateProjectionMatrix();
    uniforms.uScale.value = scale;
    uniforms.uScatterWidth.value = clamp((width / scale - .65) / 12.65, .16, 1);
    const shadowScale = scale / 91.2;
    shadow.style.transform = 'translate(' + (groundX - 232.5 * shadowScale) + 'px,' +
      (groundY - 57 * shadowScale) + 'px) scale(' + shadowScale + ')';
    Object.assign(viewport, { groundX, groundY, treeScale: scale });
    projectionDirty = false;
  }

  function render(now, playVideos = false) {
    nextTreePaint = nextPaintTime(nextTreePaint, now, treeInterval);
    if (projectionDirty) applyProjection();
    firelight.intensity = roomEnergy * config.lighting.fireResponse;
    uniforms.uTime.value = roomTime;
    const sweep = (now - sweepStarted) / config.treeSparkles.sweepMs;
    uniforms.uSweep.value = !preference.matches && sweep < 1 ? -.18 + clamp(sweep, 0, 1) * 1.36 : -1;
    tree.rotation.y = spinYaw + rotationOffset;
    const scatter = uniforms.uScatter.value;
    const contact = 1 - THREE.MathUtils.smoothstep(scatter, .03, .76);
    shadow.style.opacity = contact;
    shadow.style.setProperty('--fire-shadow', roomEnergy * contact);
    shadow.style.setProperty('--tree-bounce', contact * (.82 + .18 * Math.sin(roomTime * 1.28)));
    decorations.update(roomTime, scatter, now, hotspots.spots, preference.matches, viewport.treeScale);
    photos.update(preference.matches ? 0 : roomTime);
    star.visible = scatter < .99;
    star.scale.setScalar(1 - scatter);
    photoFlight.update(now);
    if (playVideos && !photoFlight.previewing) photos.updateVideos(now, camera);
    renderer.render(scene, camera);
    // 复用本帧渲染时已更新的树和挂件世界矩阵。
    hotspots.layoutTree(scatter);
  }

  function resize() {
    fitRoom();
    const { width, height } = viewport;
    const quality = software ? config.quality.software : compact.matches ? config.quality.touch : config.quality.desktop;
    const dpr = Math.min(devicePixelRatio || 1, quality.maxDpr, Math.sqrt(quality.pixels / (width * height)));
    treeInterval = 1000 / (software && interactive ? quality.interactiveFps : quality.fps);
    uniforms.uDpr.value = dpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    const now = performance.now();
    if (exterior.stage) {
      exterior.render(now);
      return;
    }
    drawAtmosphere(now);
    render(now);
  }

  function advanceScatter(delta) {
    const spread = uniforms.uScatter;
    if (spread.value === scatterTarget && !scatterVelocity) return;
    const response = scatterTarget ? 6.3 : 5.8;
    const offset = spread.value - scatterTarget;
    const velocity = scatterVelocity + response * offset;
    const decay = Math.exp(-response * delta);
    const next = scatterTarget + (offset + velocity * delta) * decay;
    scatterVelocity = (scatterVelocity - response * velocity * delta) * decay;
    if (Math.abs(next - scatterTarget) < .001 && Math.abs(scatterVelocity) < .007) {
      spread.value = scatterTarget;
      scatterVelocity = 0;
    } else spread.value = clamp(next, 0, 1);
  }

  function viewChanging() {
    return view.x !== view.targetX || view.y !== view.targetY || view.zoom !== view.targetZoom;
  }

  function updateView(delta) {
    if (!viewChanging()) return;
    for (const [value, target, tolerance] of [
      ['x', 'targetX', .035], ['y', 'targetY', .035], ['zoom', 'targetZoom', .0005],
    ]) {
      const next = preference.matches || !interactive ? view[target] : damp(view[value], view[target], 9.5, delta);
      view[value] = Math.abs(next - view[target]) < tolerance ? view[target] : next;
    }
    projectionDirty = true;
  }

  let pageHidden = false;
  function schedule() {
    if (ready && !frameId && !pageHidden && !document.hidden) frameId = requestAnimationFrame(animate);
  }

  function sweepTree() {
    if (preference.matches) return;
    sweepStarted = performance.now();
    schedule();
  }

  function animate(now) {
    frameId = 0;
    if (pageHidden || document.hidden) return;
    if (photoFlight.previewing) {
      // 隐藏已取下的挂件后停止连续重绘，关掉预览时由 restorePhoto 恢复调度。
      render(now);
      previousFrame = nextTreePaint = nextRoomPaint = 0;
      return;
    }
    if (exterior.stage) {
      const busy = hotspots.update(now);
      if (now >= nextTreePaint - 1) {
        nextTreePaint = nextPaintTime(nextTreePaint, now, treeInterval);
        if (exterior.render(now) || busy) schedule();
      } else schedule();
      return;
    }
    const elapsed = advanceClock(now);
    if (interactive && !paused) {
      const { spin, spinWithPhotos } = config.interaction;
      spinYaw = (spinYaw + spinDirection * (photos.count ? spinWithPhotos : spin) * elapsed) % turn;
    }
    const step = elapsed || 1 / 60;
    updateView(step);
    advanceScatter(step);
    if (rotationOffset !== rotationTarget) {
      rotationOffset = damp(rotationOffset, rotationTarget, 7.5, step);
      if (Math.abs(rotationOffset - rotationTarget) < .002) rotationOffset = rotationTarget;
    }
    const settling = uniforms.uScatter.value !== scatterTarget || scatterVelocity || rotationOffset !== rotationTarget || viewChanging();
    const animatingHotspots = hotspots.update(now);
    const animatingTree = now - sweepStarted < config.treeSparkles.sweepMs || photoFlight.orbiting;
    // 低性能下限制三维树的重绘，局部二维动画仍可跟随浏览器的刷新节奏。
    drawAtmosphere(now);
    if ((!settling && !animatingHotspots && !animatingTree && paused) || now >= nextTreePaint - 1) render(now, !paused);
    if (settling || animatingHotspots || animatingTree || !paused) schedule();
    else previousFrame = 0;
  }

  function updateMotion(value) {
    if (paused !== value || document.hidden) previousFrame = nextRoomPaint = nextTreePaint = 0;
    paused = value;
    motion.toggleAttribute('data-paused', paused);
    motionLabel.textContent = paused ? '播放动画' : '暂停动画';
    cabin.toggleAttribute('data-running', !paused && !document.hidden);
  }

  function setPaused(value) {
    if (value || document.hidden) photos.pauseVideos();
    updateMotion(value);
    schedule();
  }

  function setScattered(scattered) {
    if (scattered && !scatterTarget) sweepTree();
    scatterTarget = scattered ? 1 : 0;
    if (!interactive || preference.matches) {
      uniforms.uScatter.value = scatterTarget;
      scatterVelocity = 0;
    }
    schedule();
  }

  function rotateTree(direction) {
    if (!interactive) return;
    spinDirection = direction;
    rotationTarget += direction * Math.PI / 3;
    if (preference.matches) rotationOffset = rotationTarget;
    schedule();
  }

  function resetView() {
    view.targetX = 0;
    view.targetY = 0;
    view.targetZoom = 1;
    schedule();
  }

  function setMode(active) {
    interactive = active;
    cabin.toggleAttribute('data-interactive', active);
    modeButton.setAttribute('aria-pressed', String(active));
    modeButton.textContent = active ? '返回静态布景' : '开启互动';
    reset.hidden = !active;
    if (!active) {
      stopGestures();
      document.querySelector('#music-audio').pause();
      const panelToggle = document.querySelector('#panel-toggle');
      if (panelToggle.getAttribute('aria-expanded') === 'true') panelToggle.click();
      spinYaw = .07;
      rotationOffset = rotationTarget = 0;
      setScattered(false);
      resetView();
    }
    setPaused(!active || preference.matches);
    if (software) treeInterval = 1000 / (active ? config.quality.software.interactiveFps : config.quality.software.fps);
  }

  let hoverFrame = 0;
  let hoverX, hoverY;
  canvas.addEventListener('pointermove', (event) => {
    if (exterior.stage || event.pointerType === 'touch' || !photos.count) return;
    hoverX = event.clientX;
    hoverY = event.clientY;
    if (!hoverFrame) hoverFrame = requestAnimationFrame(() => {
      hoverFrame = 0;
      const hovered = !exterior.stage && !photoFlight.previewing && photos.pick(hoverX, hoverY, canvas, camera);
      canvas.style.cursor = hovered ? 'zoom-in' : '';
    });
  });
  canvas.addEventListener('pointerleave', () => {
    cancelAnimationFrame(hoverFrame);
    hoverFrame = 0;
    canvas.style.cursor = '';
  });
  cabin.addEventListener('pointermove', (event) => {
    if (exterior.stage || !interactive || preference.matches || event.pointerType === 'touch') return;
    const { width, height } = viewport;
    view.targetX = -(clamp(event.clientX / width, 0, 1) * 2 - 1) * Math.min(width * .02, 24);
    view.targetY = -(clamp(event.clientY / height, 0, 1) * 2 - 1) * Math.min(height * .022, 15);
    schedule();
  });
  cabin.addEventListener('pointerleave', () => {
    view.targetX = view.targetY = 0;
    schedule();
  });
  cabin.addEventListener('wheel', (event) => {
    if (event.ctrlKey || event.metaKey || document.querySelector('dialog[open]') ||
      event.target.closest('.sidebar, button:not(.hotspot-hit)')) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.height : 1;
    exterior.zoom(event.deltaY * unit);
  }, { passive: false });
  document.addEventListener('keydown', (event) => {
    if ((!interactive && !exterior.stage) || event.ctrlKey || event.metaKey || event.altKey || event.repeat ||
      event.target.closest?.('input, dialog[open]')) return;
    if (event.key === '0' && !exterior.stage) resetView();
    else if (event.key === '+' || event.key === '=' || event.key === '-') {
      exterior.zoom(event.key === '-' ? 103 : -103);
    }
  });
  canvas.addEventListener('click', (event) => {
    if (exterior.stage) return;
    if (photoFlight.pick(event)) return;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    pointer.set((event.clientX - left) / width * 2 - 1, 1 - (event.clientY - top) / height * 2);
    if (uniforms.uScatter.value > .26) {
      if (sparkles.pickSpread(pointer.x, pointer.y, width, height, camera)) sweepTree();
      return;
    }
    if (hotspots.pickTreeLights(event.clientX - left, event.clientY - top)) return;
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.intersectObject(greenery, false).length || raycaster.intersectObject(star.children[0], false).length) sweepTree();
  });

  canvas.addEventListener("dblclick", (event) => {
    if (exterior.stage || !interactive || photoFlight.previewing || event.button !== 0) return;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    pointer.set((event.clientX - left) / width * 2 - 1, 1 - (event.clientY - top) / height * 2);
    raycaster.setFromCamera(pointer, camera);
    const hitsTree = raycaster.intersectObject(greenery, false).length ||
      (star.visible && raycaster.intersectObject(star.children[0], false).length);
    const hitsSpread = scatterTarget && uniforms.uScatter.value > .26 &&
      sparkles.pickSpread(pointer.x, pointer.y, width, height, camera);
    if (!hitsTree && !hitsSpread) return;
    event.preventDefault();
    setScattered(!scatterTarget);
  });
  const stopGestures = setupGestures(setScattered, rotateTree, Boolean(software),
    (point) => exterior.stage ? undefined : photoFlight.pickNearest(point), photoFlight.releasePinch);
  setupMediaUploads(photos, schedule, shared.photos, photoFlight.open);
  const music = setupMusic(shared.music);
  bindRange('particle-density', (value) => { setDensity(value / 100); schedule(); });
  bindRange('snow-speed', (value) => { snowSpeed = config.snow.speed * value / 100; }, (value) => (value / 100).toFixed(1) + '×');
  bindRange('tree-size', (value) => { treeSize = value; projectionDirty = true; schedule(); });
  setupPanel();
  mountAuthorMenu();
  setupSharing(template, photos, music, cabinRanges);
  modeButton.addEventListener('click', () => setMode(!interactive));
  motion.addEventListener('click', () => setPaused(!paused));
  reset.addEventListener('click', resetView);
  preference.addEventListener('change', (event) => setPaused(event.matches || (!interactive && !config.autoplay)));
  await compiled;
  modeButton.hidden = false;
  motion.hidden = false;
  setMode(true);
  resize();
  cabin.toggleAttribute('data-lit', true);
  await waitForDraw(gl);
  renderer.debug.onShaderError = null;
  await welcome.enter();
  ready = true;
  compact.addEventListener('change', resize);
  document.addEventListener('visibilitychange', () => setPaused(paused));
  addEventListener('pagehide', () => {
    pageHidden = true;
    cancelAnimationFrame(frameId);
    previousFrame = frameId = 0;
  });
  addEventListener('pageshow', () => {
    pageHidden = false;
    schedule();
  });
  // ResizeObserver always sends an initial notification, even for an unchanged canvas.
  new ResizeObserver(() => {
    if (canvas.clientWidth !== viewport.width || canvas.clientHeight !== viewport.height) resize();
  }).observe(canvas);
  canvas.addEventListener('webglcontextrestored', schedule);
  // Give the first indoor frame a chance to accept input. Starting the clock
  // here would submit the same scene again with an elapsed time of zero.
  if (!paused) {
    requestAnimationFrame(now => {
      if (paused || frameId) return;
      previousFrame = now;
      schedule();
    });
  } else if (photos.count) {
    // Shared media may have decoded while the opening was still visible.
    schedule();
  }
}

start().catch(welcome.fail);
