import * as THREE from 'three';

const slots = [
  [0.46, 0.87], [0.22, 0.89], [0.68, 0.72], [0.34, 0.87],
  [0.81, 0.64], [0.55, 0.79], [0.14, 0.89], [0.73, 0.69],
  [0.29, 0.86], [0.62, 0.74], [0.41, 0.83], [0.19, 0.89],
];

function framePhoto(image) {
  const imageWidth = image.naturalWidth || image.width;
  const imageHeight = image.naturalHeight || image.height;
  const ratio = THREE.MathUtils.clamp(imageWidth / imageHeight, 0.48, 2.10);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(512 * Math.min(ratio, 1));
  canvas.height = Math.round(512 / Math.max(ratio, 1));
  const { width, height } = canvas;
  const ctx = canvas.getContext('2d');
  const border = 22;
  const backing = ctx.createLinearGradient(0, 0, width, height);
  backing.addColorStop(0, '#fff0bd');
  backing.addColorStop(0.55, '#e6bf77');
  backing.addColorStop(1, '#a8753b');
  ctx.beginPath();
  ctx.roundRect(1, 1, width - 2, height - 2, 15);
  ctx.fillStyle = backing;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = '#9b243d';
  ctx.lineWidth = 6;
  for (let x = -height; x < width; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height, height);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#18372a';
  ctx.fillRect(9, 9, width - 18, height - 18);
  ctx.strokeStyle = '#b58c53';
  ctx.lineWidth = 2;
  ctx.strokeRect(13, 13, width - 26, height - 26);
  ctx.fillStyle = '#e6bf77';
  ctx.fillRect(border - 2, border - 2, width - 2 * border + 4, height - 2 * border + 4);
  ctx.fillStyle = '#101b14';
  ctx.fillRect(border, border, width - 2 * border, height - 2 * border);

  const scale = Math.min((width - 2 * border) / imageWidth, (height - 2 * border) / imageHeight);
  const photoWidth = imageWidth * scale;
  const photoHeight = imageHeight * scale;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, (width - photoWidth) / 2, (height - photoHeight) / 2, photoWidth, photoHeight);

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

export function makePhotoDisplay(tree, ornaments, onTree, scatterTarget, uniforms) {
  const active = [];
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

  function makeSprite(canvas, slot) {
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
    sprite.renderOrder = 4;
    sprite.frustumCulled = false;
    sprite.visible = false;
    sprite.scale.set(size * canvas.width / longest, size * canvas.height / longest, 1);
    return sprite;
  }

  function replaceParticle(particle, replaced) {
    particle.replacement.setX(particle.index, replaced ? 1 : 0);
    particle.replacement.needsUpdate = true;
  }

  function add(photos) {
    if (!photos.length) return;
    if (!active.length) firstAngle = tree.rotation.y + Math.PI / 2;
    for (const { particle } of active) replaceParticle(particle, false);
    for (const { canvas, src, name, width, height } of photos) {
      const sprite = makeSprite(canvas, active.length);
      tree.add(sprite);
      active.push({ sprite, src, name, width, height });
    }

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

  function clear() {
    for (const { sprite, particle } of active) {
      tree.remove(sprite);
      sprite.material.map.dispose();
      sprite.material.dispose();
      replaceParticle(particle, false);
    }
    active.length = 0;
    lifted = undefined;
  }

  function update() {
    const yaw = tree.rotation.y;
    const cosine = Math.cos(yaw);
    const sine = Math.sin(yaw);
    const spread = uniforms.uScatter.value;
    const width = uniforms.uScatterWidth.value;
    const arc = Math.sin(spread * 3.141593) * 0.13;
    const scattered = THREE.MathUtils.smoothstep(spread, 0.10, 0.52);
    for (const { sprite, particle, target } of active) {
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
    }
  }

  function pick(clientX, clientY, canvas, camera) {
    if (!active.length) return;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    pointer.set((clientX - left) / width * 2 - 1, 1 - (clientY - top) / height * 2);
    raycaster.setFromCamera(pointer, camera);
    const visible = active.filter(({ sprite }) => sprite.visible && sprite.material.opacity >= 0.18);
    tree.updateMatrixWorld();
    const hit = raycaster.intersectObjects(visible.map(({ sprite }) => sprite), false)[0];
    return visible.find(({ sprite }) => sprite === hit?.object);
  }

  const projectedCenter = new THREE.Vector3();
  function nearest(x, y, canvas, camera) {
    if (!active.length) return;
    const { width, height } = canvas.getBoundingClientRect();
    update();
    tree.updateMatrixWorld();
    let best;
    let bestDistance = Infinity;
    let bestVisible = false;
    for (const photo of active) {
      const { sprite } = photo;
      projectedCenter.setFromMatrixPosition(sprite.matrixWorld).project(camera);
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
    add, clear, update, pick, nearest,
    lift(photo) { lifted = photo?.sprite; },
    get count() { return active.length; },
    get sharedPhotos() { return active.map(({ src, name }) => ({ src, name })); },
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

export function setupPhotoUploads(photos, render, sharedPhotos) {
  const input = document.querySelector('#photo-input');
  const button = document.querySelector('#upload-photos');
  const clear = document.querySelector('#clear-photos');
  const status = document.querySelector('#photo-status');
  const limit = slots.length;

  function finish(loaded, errors = 0, skipped = 0) {
    photos.add(loaded);
    render();
    button.disabled = false;
    clear.disabled = false;
    clear.hidden = photos.count === 0;
    const messages = [];
    if (photos.count) messages.push(`树上有 ${photos.count} 张照片，点击可查看`);
    if (errors) messages.push(`${errors} 张无法读取`);
    if (skipped) messages.push(`最多显示 ${limit} 张`);
    status.textContent = messages.join(' · ');
  }

  button.addEventListener('click', () => {
    if (photos.count < limit) input.click();
    else status.textContent = `树上已有 ${limit} 张，清空后可以换一批。`;
  });

  input.addEventListener('change', async () => {
    const files = Array.from(input.files);
    input.value = '';
    if (!files.length) return;
    button.disabled = true;
    clear.disabled = true;
    status.textContent = '正在读取照片…';
    const loaded = [];
    let errors = 0;
    let skipped = 0;
    for (const file of files) {
      if (photos.count + loaded.length >= limit) {
        skipped += 1;
        continue;
      }
      try {
        loaded.push(await readPhoto(file));
      } catch {
        errors += 1;
      }
    }
    finish(loaded, errors, skipped);
  });

  clear.addEventListener('click', () => {
    photos.clear();
    clear.hidden = true;
    status.textContent = '照片已清空';
    render();
    button.focus();
  });

  button.closest('.resources').hidden = false;

  if (Array.isArray(sharedPhotos) && sharedPhotos.length) {
    button.disabled = true;
    clear.disabled = true;
    status.textContent = '正在读取分享照片…';
    return Promise.allSettled(sharedPhotos.slice(0, limit).map(async ({ src, name }) => {
      if (typeof src !== 'string' || !/^data:image\/(webp|png|jpeg);base64,/.test(src)) {
        throw new Error('Invalid shared photo');
      }
      const image = await decodePhoto(src);
      return { src, name, canvas: framePhoto(image), width: image.naturalWidth, height: image.naturalHeight };
    })).then((results) => {
      const loaded = results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);
      finish(loaded, results.length - loaded.length);
    });
  }
}
