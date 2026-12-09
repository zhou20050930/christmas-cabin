import * as THREE from 'three';

const turn = 2 * Math.PI;
const basePose = 'perspective(950px) translate3d(0px,0px,0px) rotateZ(0deg) rotateY(0deg) scale(1,1)';
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;

export function mountPhotoFlight({ photos, canvas, camera, scene, preference, config, requestFrame }) {
  const dialog = document.querySelector('#photo-dialog');
  const eggs = document.querySelector('#egg-dialog');
  const frame = dialog.querySelector('.photo-frame');
  const preview = document.querySelector('#photo-preview');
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

  function removeOrbit() {
    orbit = undefined;
    card.visible = false;
    material.map = null;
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
    if (eggs.open || !photo.sprite.parent) {
      removeOrbit();
      photos.lift();
      requestFrame();
      return;
    }
    selected = photo;
    preview.alt = photo.name || '圣诞树上的照片';
    preview.style.setProperty('--photo-width', photo.width + 'px');
    preview.style.setProperty('--photo-ratio', photo.width / photo.height);
    preview.src = photo.src;
    dialog.showModal();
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

  function start(photo) {
    if (!photo) return false;
    if (orbit || selected || eggs.open) return true;
    photos.lift(photo);
    if (preference.matches) {
      show(photo, false);
      requestFrame();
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
    return start(photos.nearest(x, y, canvas, camera));
  }

  function update(now) {
    if (!orbit) return;
    if (!orbit.photo.sprite.parent) {
      removeOrbit();
      photos.lift();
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
    if (preference.matches || !selected?.sprite.parent) {
      dismiss();
      return;
    }
    returning = true;
    const style = getComputedStyle(frame);
    const start = { transform: style.transform === 'none' ? basePose : style.transform, opacity: style.opacity, offset: 0 };
    animation?.cancel();
    selected.sprite.getWorldPosition(source);
    selected.sprite.getWorldScale(size);
    dialog.setAttribute('data-returning', '');
    animation = frame.animate([
      start,
      { transform: 'perspective(950px) translate3d(0px,-9px,-12px) rotateZ(-3deg) rotateY(10deg) scale(.91,.91)',
        opacity: .96, offset: .23, easing: 'cubic-bezier(.64,.02,.75,.42)' },
      { transform: pose(source, size, -12, 38, -20), opacity: .06, offset: 1 },
    ], { duration: config.returnMs, fill: 'both' });
    animation.finished.then(dismiss, () => {});
  }

  function restorePhoto() {
    if (!selected) return;
    animation?.cancel();
    animation = undefined;
    selected = undefined;
    returning = false;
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
    if (event.key !== 'Escape' || event.defaultPrevented || !orbit) return;
    removeOrbit();
    photos.lift();
    requestFrame();
  });
  canvas.addEventListener('pointermove', (event) => {
    canvas.style.cursor = photos.pick(event.clientX, event.clientY, canvas, camera) ? 'zoom-in' : '';
  });
  return { pick, pickNearest, update, get orbiting() { return Boolean(orbit); } };
}
