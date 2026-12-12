import { drawGreeting } from './card-art.js';

// Flight, drag and flip have separate transforms so a gesture never interrupts the return to the tree.
export function mountPhotoCard(dialog) {
  const tilt = dialog.querySelector('.frame-tilt');
  const front = dialog.querySelectorAll('#photo-preview, #video-preview');
  const video = dialog.querySelector('#video-preview');
  const back = dialog.querySelector('.christmas-card');
  const flip = dialog.querySelector('#flip-photo');
  let design;
  let drag;
  let lastTap;
  let tiltFrame = 0;
  let suppressDoubleClick = false;

  // Older WebViews support a path string but not a responsive inset() motion path.
  if (!CSS.supports('offset-path', 'inset(0 round 16px)')) {
    const orbit = dialog.querySelector('.frame-orbit');
    new ResizeObserver(() => {
      const w = orbit.clientWidth;
      const h = orbit.clientHeight;
      if (!w || !h) return;
      const r = Math.min(16, w / 2, h / 2);
      const path = `M${r} 0 H${w-r} Q${w} 0 ${w} ${r} V${h-r} Q${w} ${h} ${w-r} ${h}
        H${r} Q0 ${h} 0 ${h-r} V${r} Q0 0 ${r} 0Z`;
      orbit.style.setProperty('--track-path', 'path("' + path.replace(/\s+/g, ' ') + '")');
    }).observe(orbit);
  }

  function release() {
    cancelAnimationFrame(tiltFrame);
    tiltFrame = 0;
    if (drag?.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id);
    drag = undefined;
    tilt.removeAttribute('data-dragging');
    tilt.style.removeProperty('transform');
  }

  function face(reversed) {
    if (reversed) {
      video.pause();
      if (!back.hasChildNodes()) drawGreeting(back, design);
      if (document.activeElement === video) flip.focus({ preventScroll: true });
    }
    dialog.toggleAttribute('data-flipped', reversed);
    for (const element of front) element.inert = reversed;
    back.inert = !reversed;
    flip.setAttribute('aria-pressed', String(reversed));
    flip.textContent = reversed ? '双击翻回 · 拖动轻转' : '双击翻面 · 拖动轻转';
  }

  function turn() {
    if (!dialog.open || dialog.hasAttribute('data-returning') || document.fullscreenElement === video) return;
    release();
    face(!dialog.hasAttribute('data-flipped'));
  }

  function onVideoControls(event) {
    if (event.target !== video) return false;
    const box = video.getBoundingClientRect();
    return document.fullscreenElement === video || event.clientY >= box.bottom - Math.min(56, box.height * .34);
  }

  tilt.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || dialog.hasAttribute('data-returning')) return;
    const controls = onVideoControls(event);
    if (event.pointerType !== 'touch' || controls) lastTap = undefined;
    if (controls) return;
    suppressDoubleClick = false;
    const { clientX: x, clientY: y, pointerId: id, target } = event;
    drag = { x, y, id, target, width: tilt.offsetWidth, height: tilt.offsetHeight };
    target.setPointerCapture(id);
  });

  function applyTilt() {
    tiltFrame = 0;
    const yaw = 9 * Math.tanh(drag.dx / (drag.width * .26));
    const pitch = -8 * Math.tanh(drag.dy / (drag.height * .26));
    tilt.style.transform = 'rotateX(' + pitch + 'deg) rotateY(' + yaw + 'deg)';
  }

  tilt.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    drag.dx = event.clientX - drag.x;
    drag.dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(drag.dx, drag.dy) < 5) return;
    drag.moved = true;
    tilt.setAttribute('data-dragging', '');
    if (!tiltFrame) tiltFrame = requestAnimationFrame(applyTilt);
  });

  tilt.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.id) return;
    const dragged = drag.moved;
    // Browsers may synthesize a dblclick even across two consecutive dialogs.
    // Touch is handled exclusively by the two matching taps on this frame.
    suppressDoubleClick = dragged || event.pointerType === 'touch';
    release();
    if (dragged) lastTap = undefined;
    else if (event.pointerType === 'touch') {
      const { clientX: x, clientY: y, timeStamp: time } = event;
      if (lastTap && time - lastTap.time < 360 && Math.hypot(x - lastTap.x, y - lastTap.y) < 25) {
        lastTap = undefined;
        turn();
      } else lastTap = { x, y, time };
    }
  });

  for (const event of ['lostpointercapture', 'pointercancel']) {
    tilt.addEventListener(event, e => { if (e.pointerId === drag?.id) release(); });
  }
  window.addEventListener('blur', release);
  tilt.addEventListener('dblclick', event => {
    if (onVideoControls(event)) return;
    event.preventDefault();
    if (!suppressDoubleClick) turn();
  }, true);
  flip.addEventListener('click', event => { if (event.detail < 2) turn(); });

  return {
    prepare(style) { design = style; },
    release,
    reset() {
      release();
      lastTap = undefined;
      suppressDoubleClick = false;
      face(false);
      back.replaceChildren();
    },
  };
}
