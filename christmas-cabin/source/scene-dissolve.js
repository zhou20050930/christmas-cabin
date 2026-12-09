const roomLayers = [
  '#room-picture', '#room-back-effects', '#background-props', '#tree-contact-shadow',
  '#scene', '#foreground-props', '#room-front-effects', '.cabin-edge-light',
];

function copyCanvas(from, to) {
  to.width = from.width;
  to.height = from.height;
  to.getContext('2d').drawImage(from, 0, 0);
}

function copyRoomLayer(source) {
  const clone = source.cloneNode(true);
  const canvases = source.querySelectorAll('canvas');
  clone.querySelectorAll('canvas').forEach((canvas, index) => copyCanvas(canvases[index], canvas));
  const ids = new Map();
  clone.querySelectorAll('svg [id], :scope > defs [id]').forEach((element) => {
    const id = element.id;
    ids.set(id, 'dissolve-' + id);
    element.id = ids.get(id);
  });
  if (ids.size) {
    for (const element of clone.querySelectorAll('*')) {
      for (const attr of [...element.attributes]) {
        const value = attr.value.replace(/url\(#([^)]*)\)|^#([\w-]+)$/g, (original, resource, reference) => {
          const id = ids.get(resource || reference);
          if (!id) return original;
          return resource ? 'url(#' + id + ')' : '#' + id;
        });
        if (value !== attr.value) element.setAttribute(attr.name, value);
      }
    }
  }
  return clone;
}

export function makeSceneDissolve(canvas) {
  const overlay = document.querySelector('#cabin-scene-dissolve');
  function capture(fromRoom) {
    const frame = document.createElement('canvas');
    frame.className = 'cabin-dissolve-frame';
    copyCanvas(canvas, frame);
    overlay.dataset.room = fromRoom ? 'true' : 'false';
    if (fromRoom) {
      const card = overlay.parentElement;
      overlay.replaceChildren(...roomLayers.map((selector) => selector === '#scene' ? frame :
        copyRoomLayer(card.querySelector(':scope > ' + selector))));
    } else overlay.replaceChildren(frame);
    overlay.hidden = false;
  }

  function play(done) {
    const animation = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 620, easing: 'cubic-bezier(.36,.04,.32,1)', fill: 'both',
    });
    const finish = () => {
      overlay.hidden = true;
      overlay.replaceChildren();
      animation.cancel();
      done();
    };
    animation.finished.then(finish, finish);
  }

  return { capture, play };
}
