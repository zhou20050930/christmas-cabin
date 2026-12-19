import * as THREE from 'three';

const slots = [
  [0.46, 0.87], [0.22, 0.89], [0.68, 0.72], [0.34, 0.87],
  [0.81, 0.64], [0.55, 0.79], [0.14, 0.89], [0.73, 0.69],
  [0.29, 0.86], [0.62, 0.74], [0.41, 0.83], [0.19, 0.89],
];

const frameBorder = 28;
const frameSize = 512;
const videoScale = .5; // A 256px thumbnail uploads one quarter as many pixels as a photo.
const cardStyles = ['night', 'bells', 'train'];

function chooseCard(items) {
  // Balance the collection while keeping each existing pairing stable after removals.
  const counts = cardStyles.map(style => items.filter(item => item.card === style).length);
  const least = Math.min(...counts);
  const options = cardStyles.filter((_, index) => counts[index] === least);
  return options[Math.floor(Math.random() * options.length)];
}

function imageRect(width, height, imageWidth, imageHeight) {
  const scale = Math.min((width - 2 * frameBorder) / imageWidth, (height - 2 * frameBorder) / imageHeight);
  const w = imageWidth * scale, h = imageHeight * scale;
  return [(width - w) / 2, (height - h) / 2, w, h];
}

function framePhoto(image) {
  const video = image instanceof HTMLVideoElement;
  const imageWidth = video ? image.videoWidth : image.naturalWidth || image.width;
  const imageHeight = video ? image.videoHeight : image.naturalHeight || image.height;
  const ratio = THREE.MathUtils.clamp(imageWidth / imageHeight, 0.48, 2.10);
  const canvas = document.createElement('canvas');
  const scale = video ? videoScale : 1;
  canvas.width = Math.round(frameSize * scale * Math.min(ratio, 1));
  canvas.height = Math.round(frameSize * scale / Math.max(ratio, 1));
  const width = canvas.width / scale, height = canvas.height / scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const border = frameBorder;
  const backing = ctx.createLinearGradient(0, 0, width, height);
  backing.addColorStop(0, '#fff2bb');
  backing.addColorStop(.28, '#be813c');
  backing.addColorStop(.48, '#fff0ae');
  backing.addColorStop(.74, '#b67734');
  backing.addColorStop(1, '#ffd981');
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(1, 1, width - 2, height - 2, 15);
  else ctx.rect(1, 1, width - 2, height - 2);
  ctx.fillStyle = backing;
  ctx.fill();
  ctx.fillStyle = '#711f2d';
  ctx.fillRect(7, 7, width - 14, height - 14);
  ctx.fillStyle = '#103c2e';
  ctx.fillRect(12, 12, width - 24, height - 24);
  ctx.strokeStyle = backing;
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, width - 24, height - 24);
  ctx.fillStyle = backing;
  ctx.fillRect(border - 5, border - 5, width - 2 * border + 10, height - 2 * border + 10);
  ctx.fillStyle = '#101b14';
  ctx.fillRect(border, border, width - 2 * border, height - 2 * border);

  const rect = imageRect(width, height, imageWidth, imageHeight);
  ctx.imageSmoothingQuality = 'high';
  if (!video || image.readyState >= image.HAVE_CURRENT_DATA) {
    ctx.drawImage(image, ...rect);
  }
  if (video) {
    // Keep the poster icon inside even a very wide or tall video.
    ctx.save();
    ctx.translate(width / 2, height / 2);
    const iconScale = Math.min(1, rect[2] / 100, rect[3] / 100);
    ctx.scale(iconScale, iconScale);
    ctx.fillStyle = '#101914dc';
    ctx.beginPath();
    ctx.arc(0, 0, 47, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe4a9';
    ctx.beginPath();
    ctx.moveTo(-13, -23);
    ctx.lineTo(25, 0);
    ctx.lineTo(-13, 23);
    ctx.fill();
    ctx.restore();
  }

  // Paint the brass star into the shared thumbnail and flying card texture only once.
  ctx.save();
  ctx.translate(width / 2, 21);
  ctx.fillStyle = '#852338';
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f8ce74';
  ctx.stroke();
  ctx.fillStyle = '#fff3b1';
  ctx.beginPath();
  for (let i = 0; i < 4; i += 1) {
    ctx.lineTo(0, -18);
    ctx.lineTo(4, -4);
    ctx.rotate(Math.PI / 2);
  }
  ctx.fill();
  ctx.restore();

  for (const [x, y, angle] of [[15, 15, 0], [width - 15, height - 15, Math.PI]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    for (const [leafX, leafY, rotation] of [[16, 5, -0.25], [5, 16, 1.8]]) {
      ctx.save();
      ctx.translate(leafX, leafY);
      ctx.rotate(rotation);
      ctx.fillStyle = '#43895b';
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.quadraticCurveTo(-4, -10, 19, -2);
      ctx.quadraticCurveTo(6, 9, -16, 0);
      ctx.fill();
      ctx.strokeStyle = '#86ae75';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(13, -2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#d3465c';
    for (const [berryX, berryY] of [[7, 9], [17, 15], [6, 21]]) {
      ctx.beginPath();
      ctx.arc(berryX, berryY, 4.5, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }
  return canvas;
}

async function decodePhoto(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  if (!image.naturalWidth || !image.naturalHeight) throw new Error('Empty image');
  return image;
}

async function readPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = await decodePhoto(url);
    const scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
    const preview = document.createElement('canvas');
    preview.width = Math.max(1, Math.round(image.naturalWidth * scale));
    preview.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = preview.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, preview.width, preview.height);
    return {
      canvas: framePhoto(preview), src: preview.toDataURL('image/webp', 0.91), name: file.name,
      width: preview.width, height: preview.height,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

const videoTypes = new Map([['mp4', 'video/mp4'], ['m4v', 'video/mp4'], ['mov', 'video/quicktime'],
  ['webm', 'video/webm'], ['ogv', 'video/ogg']]);
const videoMime = /^video\/[a-z0-9.+-]+$/i;

function releaseVideo(video, src) {
  video.pause();
  video.removeAttribute('src');
  video.load();
  URL.revokeObjectURL(src);
}

function makeVideoLoop(video, canvas, src) {
  const width = canvas.width / videoScale, height = canvas.height / videoScale;
  const rect = imageRect(width, height, video.videoWidth, video.videoHeight);
  const ctx = canvas.getContext('2d');
  // The star and two berries overlap the picture. Exclude them once, then
  // draw only the fitted video, leaving the original decorative frame intact.
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  for (const [x, y, radius] of [[width / 2, 21, 21], [32, 30, 5], [width - 32, height - 30, 5]]) {
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  }
  ctx.clip('evenodd');
  ctx.imageSmoothingQuality = 'medium';
  let session;
  let blocked = false;
  let lastTick = -1;
  let lastTime = -1;

  function pause() {
    if (!session) return;
    session = undefined;
    video.pause();
  }

  async function start() {
    const current = { playing: false };
    session = current;
    lastTick = -1;
    try {
      await video.play();
      current.playing = true;
    } catch {
      // Pausing a pending play() rejects it too. Ignore stale attempts.
      if (session !== current) return;
      blocked = true;
      pause();
    }
  }

  function update(tick, texture) {
    if (blocked) return;
    if (!session) void start();
    if (!session?.playing || tick === lastTick || video.paused || video.readyState < video.HAVE_CURRENT_DATA ||
        video.currentTime === lastTime) return;
    try {
      ctx.drawImage(video, ...rect);
    } catch {
      // A bad frame must not stop the rest of the scene.
      blocked = true;
      pause();
      return;
    }
    texture.needsUpdate = true;
    lastTime = video.currentTime;
    lastTick = tick;
  }

  function dispose() {
    session = undefined;
    blocked = true;
    releaseVideo(video, src);
  }

  return { update, pause, dispose };
}

async function readVideo(file, name) {
  const video = document.createElement('video');
  video.preload = 'auto';
  video.defaultMuted = video.muted = true;
  video.playsInline = true;
  video.loop = true;
  const src = URL.createObjectURL(file);
  try {
    await new Promise((resolve, reject) => {
      let previewTimer;
      function finish(error) {
        clearTimeout(previewTimer);
        video.onloadedmetadata = video.onloadeddata = video.onerror = null;
        if (error) reject(error);
        else resolve();
      }
      video.onloadedmetadata = () => {
        if (!video.videoWidth || !video.videoHeight) finish(new Error('Video has no picture'));
        // Some mobile browsers supply metadata without decoding a frame in the background.
        else previewTimer = setTimeout(finish, 1000);
      };
      video.onloadeddata = () => finish();
      video.onerror = () => finish(new Error('Video could not be decoded'));
      video.src = src;
    });
    const canvas = framePhoto(video);
    return { kind: 'video', file, name, src, canvas, loop: makeVideoLoop(video, canvas, src),
      width: video.videoWidth, height: video.videoHeight };
  } catch (error) {
    releaseVideo(video, src);
    throw error;
  }
}

function readMedia(file) {
  const type = videoMime.test(file.type) ? file.type : videoTypes.get(file.name.split('.').pop().toLowerCase());
  if (!type) return readPhoto(file);
  const video = file.type === type ? file : file.slice(0, file.size, type);
  return readVideo(video, file.name);
}

async function readSharedMedia({ src, name, kind, card }) {
  if (typeof src !== 'string') throw new Error('Invalid shared media');
  if (kind === 'video') {
    if (!/^data:video\/[a-z0-9.+-]+;base64,/i.test(src)) throw new Error('Invalid shared video');
    const response = await fetch(src);
    return { ...await readVideo(await response.blob(), name), card };
  }
  if (!/^data:image\/(webp|png|jpeg);base64,/.test(src)) throw new Error('Invalid shared photo');
  const image = await decodePhoto(src);
  return { src, name, card, canvas: framePhoto(image), width: image.naturalWidth, height: image.naturalHeight };
}

export function makePhotoDisplay(tree, ornaments, onTree, scatterTarget, uniforms) {
  const active = [];
  let videos = [];
  const visibleVideos = [];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let firstAngle = 0;
  let lifted;

  function chooseParticle(target, photoWidth, photoHeight, neighbors) {
    const spreadWidth = Math.min(0.62, uniforms.uScatterWidth.value);
    let best;
    let lowest = Infinity;
    for (const [mesh, placements] of ornaments) {
      const replacement = mesh.geometry.getAttribute('aPhotoReplacement');
      for (let index = 0; index < placements.length; index += 1) {
        if (replacement.getX(index)) continue;
        const { position } = placements[index];
        const dx = position[0] - target[0];
        const dy = position[1] - target[1];
        const dz = position[2] - target[2];
        let score = dx * dx + 2.2 * dy * dy + dz * dz;
        if (score >= lowest) continue;
        const destination = scatterTarget(position);
        for (const { target: other, sprite } of neighbors) {
          const gapX = (photoWidth + sprite.scale.x) / 2 + 0.16;
          const gapY = (photoHeight + sprite.scale.y) / 2 + 0.16;
          const lateral = Math.hypot(other[0] - destination[0], other[2] - destination[2]) * spreadWidth;
          const overlapX = Math.max(0, 1 - lateral / gapX);
          const overlapY = Math.max(0, 1 - Math.abs(other[1] - destination[1]) / gapY);
          score += 0.55 * overlapX * overlapY;
        }
        if (score >= lowest) continue;
        lowest = score;
        best = { position, replacement, index, destination };
      }
    }
    return best;
  }

  function makeOrnament(canvas, slot) {
    const [, size] = slots[slot];
    const longest = Math.max(canvas.width, canvas.height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texture,
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
      rotation: [0.055, 0.105, -0.08, -0.04][slot % 4],
    }));
    // Light the rim in the existing sprite draw without repainting the frame.
    const glint = { value: -1 };
    sprite.material.onBeforeCompile = (shader) => {
      shader.uniforms.uGlint = glint;
      shader.fragmentShader = 'uniform float uGlint;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        vec2 sizePx = vec2(textureSize(map, 0));
        sizePx *= ${frameSize}.0 / max(sizePx.x, sizePx.y);
        vec2 edge = min(vMapUv, 1.0 - vMapUv) * sizePx;
        float rim = 1.0 - smoothstep(${frameBorder - 5}.0, ${frameBorder}.0, min(edge.x, edge.y));
        // Measure clockwise from the upper left, wrapping smoothly across the seam.
        vec2 p = vec2(vMapUv.x, 1.0 - vMapUv.y) * sizePx;
        float halfLap = sizePx.x + sizePx.y;
        float along = edge.y < edge.x
          ? (vMapUv.y > 0.5 ? p.x : halfLap + sizePx.x - p.x)
          : (vMapUv.x > 0.5 ? sizePx.x + p.y : 2.0 * halfLap - p.y);
        float d = abs(along - uGlint * 2.0 * halfLap);
        float shine = uGlint < 0.0 ? 0.0 : 1.0 - smoothstep(0.0, 96.0, min(d, 2.0 * halfLap - d));
        diffuseColor.rgb += vec3(1.0, 0.72, 0.32) * (rim * shine);
      `);
    };
    sprite.renderOrder = 4;
    sprite.frustumCulled = false;
    sprite.visible = false;
    sprite.scale.set(size * canvas.width / longest, size * canvas.height / longest, 1);
    return { sprite, glint, tilt: sprite.material.rotation, phase: slot * 2.4 };
  }

  function replaceParticle(particle, replaced) {
    particle.replacement.setX(particle.index, replaced ? 1 : 0);
    particle.replacement.needsUpdate = true;
  }

  function placeMedia() {
    videos = active.filter(item => item.loop);
    if (!active.length) return;
    const placed = [];
    const step = Math.PI * 2 / active.length;
    active.forEach((photo, index) => {
      const { sprite } = photo;
      const [height] = slots[index];
      const anchor = onTree(height, firstAngle + step * index, 0.99);
      const particle = chooseParticle(anchor, sprite.scale.x, sprite.scale.y, placed);
      replaceParticle(particle, true);
      photo.particle = particle;
      photo.target = particle.destination;
      placed.push(photo);
    });
  }

  function add(media) {
    if (!media.length) return;
    if (!active.length) firstAngle = tree.rotation.y + Math.PI / 2;
    for (const { particle } of active) replaceParticle(particle, false);
    for (const { canvas, ...item } of media) {
      if (!cardStyles.includes(item.card)) item.card = chooseCard(active);
      const ornament = makeOrnament(canvas, active.length);
      if (item.loop) {
        const texture = ornament.sprite.material.map;
        texture.generateMipmaps = false;
        texture.minFilter = THREE.LinearFilter;
      }
      tree.add(ornament.sprite);
      active.push({ ...item, ...ornament });
    }
    placeMedia();
  }

  function remove(items) {
    const removing = new Set(items);
    for (const { particle } of active) replaceParticle(particle, false);
    for (let index = active.length - 1; index >= 0; index -= 1) {
      const item = active[index];
      if (!removing.has(item)) continue;
      const { sprite } = item;
      item.loop?.dispose();
      tree.remove(sprite);
      sprite.material.map.dispose();
      sprite.material.dispose();
      if (lifted === sprite) lifted = undefined;
      active.splice(index, 1);
    }
    placeMedia();
  }

  function update(time) {
    if (!active.length) return;
    const yaw = tree.rotation.y;
    const cosine = Math.cos(yaw);
    const sine = Math.sin(yaw);
    const spread = uniforms.uScatter.value;
    const width = uniforms.uScatterWidth.value;
    const arc = Math.sin(spread * 3.141593) * 0.13;
    const scattered = THREE.MathUtils.smoothstep(spread, 0.10, 0.52);
    for (const { sprite, particle, target, tilt, phase, glint } of active) {
      const [x, y, z] = particle.position;
      const dx = target[0] * width - x;
      const dy = target[1] - y;
      const dz = target[2] * width - z;
      // Match the arc and the destination of the particle this photo replaced.
      sprite.position.set(x + dx * spread - dz * arc, y + dy * spread + Math.abs(dy) * 0.32 * arc, z + dz * spread + dx * arc);
      const facing = (z * cosine - x * sine) / Math.max(0.001, Math.hypot(x, z));
      const front = THREE.MathUtils.smoothstep(facing, -0.04, 0.40);
      sprite.material.opacity = THREE.MathUtils.lerp(front, 1, scattered);
      sprite.visible = sprite !== lifted && sprite.material.opacity > 0.005;
      // Only the scene clock drives the sway. Picking and cancelling a flight keep the current pose.
      if (time !== undefined) {
        sprite.material.rotation = tilt + (time ? .055 * Math.sin(time * 1.65 + phase) : 0);
        glint.value = time ? ((time + phase) % 7) / 7 : -1;
      }
    }
  }

  const candidates = [];
  const hits = [];
  function pick(clientX, clientY, canvas, camera) {
    if (!active.length) return;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    pointer.set((clientX - left) / width * 2 - 1, 1 - (clientY - top) / height * 2);
    raycaster.setFromCamera(pointer, camera);
    // Use the on-screen matrices, including the current tilt. Avoid walking the entire tree on hover.
    for (const { sprite } of active) {
      if (sprite.visible && sprite.material.opacity >= .18) candidates.push(sprite);
    }
    const hit = raycaster.intersectObjects(candidates, false, hits)[0];
    candidates.length = hits.length = 0;
    if (hit) return active.find(({ sprite }) => sprite === hit.object);
  }

  const projectedCenter = new THREE.Vector3();
  function updateVideos(now, camera) {
    if (!videos.length) return;
    tree.updateWorldMatrix(true, false);
    for (const item of videos) {
      const { sprite } = item;
      projectedCenter.copy(sprite.position).applyMatrix4(tree.matrixWorld).project(camera);
      const diameter = Math.hypot(sprite.scale.x, sprite.scale.y);
      if (sprite.visible && Math.abs(projectedCenter.x) <= 1 + diameter / (camera.right - camera.left) &&
          Math.abs(projectedCenter.y) <= 1 + diameter / (camera.top - camera.bottom)) {
        visibleVideos.push(item);
      } else item.loop.pause();
    }
    // Share the tree's render clock: at most 20 fps per ornament, about
    // 72 texture uploads/s total, without timers or individual frame loops.
    const count = visibleVideos.length;
    const tick = now / Math.max(50, count * 1000 / 72);
    for (let i = 0; i < count; i++) {
      const { loop, sprite } = visibleVideos[i];
      // Stagger uploads instead of refreshing every visible video in the same frame.
      loop.update(Math.floor(tick + i / count), sprite.material.map);
    }
    visibleVideos.length = 0;
  }

  function pauseVideos() {
    for (const { loop } of videos) loop.pause();
  }

  addEventListener('pagehide', (event) => {
    for (const { loop } of videos) {
      if (event.persisted) loop.pause();
      else loop.dispose();
    }
  });

  function nearest(x, y, canvas, camera) {
    if (!active.length) return;
    const { width, height } = canvas.getBoundingClientRect();
    update();
    let best;
    let bestDistance = Infinity;
    let bestVisible = false;
    for (const photo of active) {
      const { sprite } = photo;
      projectedCenter.copy(sprite.position).applyMatrix4(tree.matrixWorld).project(camera);
      const visible = sprite.visible && sprite.material.opacity >= .18 &&
        Math.abs(projectedCenter.x) <= 1 && Math.abs(projectedCenter.y) <= 1;
      const dx = ((projectedCenter.x + 1) / 2 - x) * width;
      const dy = ((1 - projectedCenter.y) / 2 - y) * height;
      const distance = dx * dx + dy * dy;
      if (bestVisible && !visible) continue;
      if (visible === bestVisible && distance >= bestDistance) continue;
      best = photo;
      bestDistance = distance;
      bestVisible = visible;
    }
    return best;
  }

  return {
    add, remove, update, pick, nearest, updateVideos, pauseVideos,
    lift(photo) {
      lifted = photo?.sprite;
      photo?.loop?.pause();
    },
    get count() { return active.length; },
    get items() { return [...active]; },
  };
}

function flyPhoto(frame, photo, canvas, camera) {
  const source = photo.sprite.getWorldPosition(new THREE.Vector3()).project(camera);
  const { left, top, width, height } = canvas.getBoundingClientRect();
  const destination = frame.getBoundingClientRect();
  const x = left + (source.x + 1) * width / 2 - destination.left - destination.width / 2;
  const y = top + (1 - source.y) * height / 2 - destination.top - destination.height / 2;
  const scale = photo.sprite.getWorldScale(new THREE.Vector3());
  const scaleX = scale.x * width * camera.zoom / (camera.right - camera.left) / destination.width;
  const scaleY = scale.y * height * camera.zoom / (camera.top - camera.bottom) / destination.height;
  const tilt = -THREE.MathUtils.radToDeg(photo.sprite.material.rotation);
  const side = x < 0 ? -1 : 1;
  const pose = (x, y, depth, roll, pitch, yaw, sx, sy) =>
    `perspective(950px) translate3d(${x}px, ${y}px, ${depth}px) rotateZ(${roll}deg) rotateX(${pitch}deg) rotateY(${yaw}deg) scale(${sx}, ${sy})`;
  return frame.animate([
    {
      transform: pose(x, y, 0, tilt, 0, 0, scaleX, scaleY),
      opacity: 0.9, filter: 'blur(0.4px) brightness(0.84)', offset: 0, easing: 'cubic-bezier(.36,.1,.56,.82)',
    },
    {
      transform: pose(x * 0.58 - side * 17, y * 0.52 - 32, -40, tilt - side * 8, -9, side * 20,
        THREE.MathUtils.lerp(scaleX, 1, 0.49), THREE.MathUtils.lerp(scaleY, 1, 0.49)),
      opacity: 1, filter: 'blur(1.1px) brightness(0.96)', offset: 0.37, easing: 'cubic-bezier(.16,.76,.35,1)',
    },
    { transform: pose(0, -4, 16, 0.6 * side, 1, 0, 1.012, 1.012), opacity: 1, filter: 'blur(0px) brightness(1.06)', offset: 0.82 },
    { transform: pose(0, 0, 0, 0, 0, 0, 1, 1), opacity: 1, filter: 'blur(0px) brightness(1)', offset: 1 },
  ], { duration: 680 });
}

export function setupPhotoViewer(photos, canvas, camera, motionPreference, render) {
  const dialog = document.querySelector('#photo-dialog');
  const frame = dialog.querySelector('.photo-frame');
  const preview = document.querySelector('#photo-preview');
  const getPhoto = (event) => photos.pick(event.clientX, event.clientY, canvas, camera);
  let arrival;

  canvas.addEventListener('pointermove', (event) => {
    canvas.style.cursor = getPhoto(event) ? 'zoom-in' : '';
  });
  canvas.addEventListener('click', (event) => {
    const photo = getPhoto(event);
    if (!photo) return;
    arrival?.cancel();
    preview.alt = photo.name || '圣诞树上的照片';
    preview.style.setProperty('--photo-width', `${photo.width}px`);
    preview.style.setProperty('--photo-ratio', photo.width / photo.height);
    preview.src = photo.src;
    dialog.showModal();
    photos.lift(photo);
    render();
    if (!motionPreference.matches) arrival = flyPhoto(frame, photo, canvas, camera);
  });
  document.querySelector('#close-photo').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    arrival?.cancel();
    arrival = undefined;
    preview.removeAttribute('src');
    photos.lift();
    render();
  });
}

export function setupMediaUploads(photos, render, sharedPhotos, openPreview) {
  const input = document.querySelector('#photo-input');
  const add = document.querySelector('#upload-photos');
  const manage = document.querySelector('#remove-photos');
  const status = document.querySelector('#photo-status');
  const dialog = document.querySelector('#media-dialog');
  const list = document.querySelector('#media-list');
  const removeSelected = document.querySelector('#remove-selected-media');
  const clear = document.querySelector('#clear-photos');
  const limit = slots.length;

  function updateStatus(messages = []) {
    if (photos.count) messages.unshift(`树上有 ${photos.count} 项照片/视频，点击挂件可查看`);
    status.textContent = messages.join(' · ');
  }

  async function load(items, read, message) {
    if (add.disabled) return;
    add.disabled = manage.disabled = true;
    status.textContent = message;
    const loaded = [];
    let errors = 0;
    let skipped = 0;
    for (const item of items) {
      if (photos.count + loaded.length >= limit) {
        skipped += 1;
        continue;
      }
      try {
        loaded.push(await read(item));
      } catch {
        errors += 1;
      }
    }
    photos.add(loaded);
    render();
    add.disabled = false;
    manage.disabled = photos.count === 0;
    const messages = [];
    if (errors) messages.push(`${errors} 项无法读取，请检查文件格式或浏览器支持`);
    if (skipped) messages.push(`最多显示 ${limit} 项`);
    updateStatus(messages);
  }

  function updateSelection() {
    removeSelected.disabled = !list.querySelector('input:checked');
  }

  function populateList() {
    list.replaceChildren(...photos.items.map((item) => {
      const row = document.createElement('li');
      const label = document.createElement('label');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.addEventListener('change', updateSelection);
      const name = document.createElement('span');
      const video = item.kind === 'video';
      name.textContent = (video ? '视频 · ' : '照片 · ') + (item.name || '未命名');
      label.append(check, name);
      const preview = document.createElement('button');
      preview.className = 'secondary-button';
      preview.type = 'button';
      preview.textContent = video ? '播放' : '查看';
      preview.setAttribute('aria-label', preview.textContent + ' ' + (item.name || '未命名'));
      preview.addEventListener('click', () => {
        dialog.close();
        openPreview(item);
      });
      row.append(label, preview);
      return row;
    }));
    updateSelection();
  }

  function remove(items) {
    if (!items.length) return;
    photos.remove(items);
    updateStatus([`已删除 ${items.length} 项`]);
    render();
    if (photos.count) {
      populateList();
      list.querySelector('input')?.focus();
    } else {
      dialog.close();
      manage.disabled = true;
      add.focus();
    }
  }

  add.addEventListener('click', () => {
    if (photos.count < limit) input.click();
    else updateStatus([`最多显示 ${limit} 项，请先删减`]);
  });
  input.addEventListener('change', () => {
    const files = Array.from(input.files);
    input.value = '';
    if (files.length) void load(files, readMedia, '正在读取照片/视频…');
  });
  manage.addEventListener('click', () => {
    populateList();
    dialog.showModal();
  });
  removeSelected.addEventListener('click', () => {
    const items = photos.items;
    remove([...list.querySelectorAll('input')].flatMap((check, index) => check.checked ? [items[index]] : []));
  });
  clear.addEventListener('click', () => remove(photos.items));
  dialog.addEventListener('close', () => {
    if (!dialog.open) list.replaceChildren();
  });

  add.closest('.resources').hidden = false;
  if (Array.isArray(sharedPhotos) && sharedPhotos.length) {
    void load(sharedPhotos, readSharedMedia, '正在读取分享的照片/视频…');
  }
}
