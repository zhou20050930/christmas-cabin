import * as THREE from 'three';
import { mountPhotoCard } from './photo-card.js';

const turn = 2 * Math.PI;
const basePose = 'perspective(950px) translate3d(0px,0px,0px) rotateZ(0deg) rotateY(0deg) scale(1,1)';
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;

export function mountPhotoFlight({ photos, canvas, camera, scene, preference, config, requestFrame }) {
  const dialog = document.querySelector('#photo-dialog');
  const frame = dialog.querySelector('.photo-stage');
  const photoCard = mountPhotoCard(dialog);
  const preview = document.querySelector('#photo-preview');
  const video = document.querySelector('#video-preview');
  const material = new THREE.MeshBasicMaterial({
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  card.renderOrder = 8;
  card.visible = false;
  card.frustumCulled = false;
  scene.add(card);
  dialog.style.setProperty('--photo-return-time', config.returnMs + 'ms');

  const screen = new THREE.Vector3();
  const source = new THREE.Vector3();
  const size = new THREE.Vector3();
  let orbit;
  let selected;
  let animation;
  let returning = false;
  let openedWithPinch = false;

  function removeOrbit() {
    orbit = undefined;
    card.visible = false;
    material.map = null;
  }

  function cancelOrbit() {
    if (!orbit) return;
    removeOrbit();
    openedWithPinch = false;
    photos.lift();
    photos.update();
    requestFrame();
  }

  function pose(position, dimensions, roll = 0, yaw = 0, bump = 0) {
    const canvasBox = canvas.getBoundingClientRect();
    const frameBox = frame.getBoundingClientRect();
    screen.copy(position).project(camera);
    const x = canvasBox.left + (screen.x + 1) * canvasBox.width / 2 - frameBox.left - frameBox.width / 2;
    const y = canvasBox.top + (1 - screen.y) * canvasBox.height / 2 - frameBox.top - frameBox.height / 2;
    const sx = dimensions.x * canvasBox.width / (camera.right - camera.left) / frameBox.width;
    const sy = dimensions.y * canvasBox.height / (camera.top - camera.bottom) / frameBox.height;
    return 'perspective(950px) translate3d(' + x + 'px,' + y + 'px,' + bump + 'px) rotateZ(' +
      roll + 'deg) rotateY(' + yaw + 'deg) scale(' + sx + ',' + sy + ')';
  }

  function show(photo, fromOrbit) {
    if (document.querySelector('dialog[open]') || !photo.sprite.parent) {
      cancelOrbit();
      return;
    }
    photos.pauseVideos();
    selected = photo;
    photoCard.prepare(photo.card);
    const isVideo = photo.kind === 'video';
    const media = isVideo ? video : preview;
    preview.hidden = isVideo;
    video.hidden = !isVideo;
    if (isVideo) video.setAttribute('aria-label', photo.name || '圣诞树上的视频');
    else preview.alt = photo.name || '圣诞树上的照片';
    media.style.setProperty('--photo-width', (isVideo ? Math.max(320, photo.width) : photo.width) + 'px');
    media.style.setProperty('--photo-ratio', photo.width / photo.height);
    media.src = photo.src;
    dialog.showModal();
    // The preview player is independent of the muted tree ornament.
    if (isVideo) video.play().catch(() => {});
    if (fromOrbit && !preference.matches) {
      const start = pose(card.position, card.scale);
      animation = frame.animate([
        { transform: start, opacity: .93, offset: 0, easing: 'ease-out' },
        { transform: start, opacity: 1, offset: .12, easing: 'cubic-bezier(.57,.02,.71,.48)' },
        { transform: 'perspective(950px) translate3d(0px,-4px,14px) rotateZ(.7deg) rotateY(0deg) scale(1.018,1.018)',
          opacity: 1, offset: .82, easing: 'ease-out' },
        { transform: basePose, opacity: 1, offset: 1 },
      ], { duration: config.arrivalMs, fill: 'both' });
    }
    removeOrbit();
    requestFrame();
  }

  function start(photo, viaPinch = false, direct = false) {
    if (!photo?.sprite.parent) return false;
    if (orbit || selected || document.querySelector('dialog[open]')) return true;
    openedWithPinch = viaPinch && photo.kind !== 'video';
    photos.lift(photo);
    if (preference.matches || direct || (viaPinch && photo.kind === 'video')) {
      show(photo, false);
      return true;
    }
    photo.sprite.getWorldPosition(source);
    photo.sprite.getWorldScale(size);
    const radius = Math.hypot(source.x, source.z);
    const visibleWidth = camera.right - camera.left;
    orbit = {
      photo, start: performance.now(), y: source.y,
      width: size.x, height: size.y, angle: Math.atan2(source.x, source.z),
      radius, outer: Math.min(visibleWidth * .42, Math.max(radius + .52, 3.1)),
    };
    card.position.copy(source);
    card.quaternion.copy(camera.quaternion);
    card.rotateZ(photo.sprite.material.rotation);
    card.scale.copy(size);
    material.color.setScalar(1);
    material.opacity = 1;
    material.map = photo.sprite.material.map;
    material.needsUpdate = true;
    card.visible = true;
    requestFrame();
    return true;
  }

  function pick(event) {
    return start(photos.pick(event.clientX, event.clientY, canvas, camera));
  }

  function pickNearest({ x, y }) {
    if (orbit?.returnFrom) cancelOrbit();
    if (openedWithPinch && returning) dismiss();
    if (orbit || selected || document.querySelector('dialog[open]')) return;
    const item = photos.nearest(x, y, canvas, camera);
    const opened = start(item, true);
    return opened && item.kind === 'video' ? 'video' : opened;
  }

  function releasePinch() {
    if (!openedWithPinch || returning || orbit?.returnFrom) return false;
    if (!orbit) {
      close();
      return true;
    }
    if (preference.matches) cancelOrbit();
    else {
      orbit.returnFrom = {
        time: performance.now(), position: card.position.clone(), rotation: card.quaternion.clone(),
        scale: card.scale.clone(), light: material.color.r, opacity: material.opacity,
      };
      requestFrame();
    }
    return true;
  }

  function updateReturn(photo, from, now) {
    const progress = clamp((now - from.time) / config.returnMs, 0, 1);
    if (progress >= 1 || preference.matches) {
      cancelOrbit();
      return;
    }
    const ease = progress * progress * (3 - 2 * progress);
    photo.sprite.getWorldPosition(source);
    photo.sprite.getWorldScale(size);
    card.position.lerpVectors(from.position, source, ease);
    card.position.y += Math.sin(progress * Math.PI) * .14;
    card.scale.lerpVectors(from.scale, size, ease);
    card.quaternion.copy(camera.quaternion);
    card.rotateZ(photo.sprite.material.rotation);
    card.quaternion.slerp(from.rotation, 1 - ease);
    material.color.setScalar(lerp(from.light, 1, ease));
    material.opacity = lerp(from.opacity, photo.sprite.material.opacity, ease);
  }

  function update(now) {
    if (!orbit) return;
    if (!orbit.photo.sprite.parent) {
      cancelOrbit();
      return;
    }
    if (orbit.returnFrom) {
      updateReturn(orbit.photo, orbit.returnFrom, now);
      return;
    }
    const age = clamp((now - orbit.start) / config.orbitMs, 0, 1);
    const launch = clamp(age / .13, 0, 1);
    const step = launch * launch * (3 - 2 * launch);
    const angle = orbit.angle + age * turn;
    const radius = lerp(orbit.radius, orbit.outer, step);
    const depth = .5 + .5 * Math.cos(angle);
    card.position.set(Math.sin(angle) * radius, orbit.y + Math.sin(age * Math.PI) * .48 +
      Math.sin(age * turn) * .23, Math.cos(angle) * radius);
    card.quaternion.copy(camera.quaternion);
    card.rotateY(age * turn);
    card.rotateZ(orbit.photo.sprite.material.rotation * (1 - age) + .15 * Math.sin(age * turn));
    const scale = lerp(1, .74 + depth * .59, step);
    card.scale.set(orbit.width * scale, orbit.height * scale, 1);
    material.color.setScalar(lerp(1, .62 + depth * .38, step));
    material.opacity = lerp(1, .78 + depth * .22, step);
    if (age >= 1 || preference.matches) show(orbit.photo, !preference.matches);
  }

  function close() {
    if (!dialog.open || returning) return;
    if (selected?.kind === 'video') video.pause();
    if (preference.matches || !selected?.sprite.parent) {
      dismiss();
      return;
    }
    const arriving = animation?.playState === 'running';
    returning = true;
    photoCard.release();
    const style = getComputedStyle(frame);
    const start = { transform: style.transform === 'none' ? basePose : style.transform, opacity: style.opacity, offset: 0 };
    animation?.cancel();
    selected.sprite.getWorldPosition(source);
    selected.sprite.getWorldScale(size);
    dialog.setAttribute('data-returning', '');
    const finish = { transform: pose(source, size, -12, 38, -20), opacity: .06, offset: 1 };
    const pullBack = { transform: 'perspective(950px) translate3d(0px,-9px,-12px) rotateZ(-3deg) rotateY(10deg) scale(.91,.91)',
      opacity: .96, offset: .23, easing: 'cubic-bezier(.64,.02,.75,.42)' };
    const frames = arriving ? [{ ...start, easing: 'ease-in-out' }, finish] : [start, pullBack, finish];
    animation = frame.animate(frames, { duration: config.returnMs, fill: 'both' });
    animation.finished.then(dismiss, () => {});
  }

  function restorePhoto() {
    if (!selected) return;
    if (selected.kind === 'video') {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    animation?.cancel();
    animation = undefined;
    photoCard.reset();
    selected = undefined;
    returning = false;
    openedWithPinch = false;
    dialog.removeAttribute('data-returning');
    preview.removeAttribute('src');
    photos.lift();
    requestFrame();
  }

  function dismiss() {
    dialog.close();
    restorePhoto();
  }

  document.querySelector('#close-photo').addEventListener('click', close);
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    close();
  });
  dialog.addEventListener('close', () => {
    if (!dialog.open) restorePhoto();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return;
    cancelOrbit();
  });
  addEventListener('pagehide', () => video.pause());
  return { pick, pickNearest, releasePinch, cancelOrbit, update,
    open(photo) { cancelOrbit(); return start(photo, false, true); },
    get previewing() { return dialog.open; },
    get orbiting() { return Boolean(orbit); } };
}
