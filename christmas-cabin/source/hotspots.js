import { Vector3 } from 'three';
import { hotspots as hotspotDefinitions, hotspotTypes } from './hotspot-data.js';
import { star, heart, giftCharm } from './hotspot-art.js';
import { assignRewards, revealReward } from './rewards.js';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const burst = (progress) => progress < 1 ? Math.sin(Math.PI * progress) ** 1.4 : 0;
const turns = (angles) => angles.map((angle) => ({ transform: 'rotate(' + angle + 'deg)' }));
const decorativeTypes = new Set(['bauble', 'candy']);
const sceneEggs = {
  outside: { knock: '敲门', window: '窗户', smoke: '烟囱', footprints: '脚印', pine: '松树', cone: '松果' },
  globe: { snow: '扬雪', wind: '上弦', aurora: '极光换色', frost: '玻璃结霜',
    window: '球内点窗', knock: '敲门', smoke: '烟囱', pine: '松树' },
};
const lidAtRest = 'translate(var(--lid-slide), var(--lid-fall)) rotate(0deg)';
const lidDrop = [
  { transform: 'translate(0, 0) rotate(0deg)', easing: 'ease-out' },
  { transform: 'translate(calc(var(--lid-slide) * .28), -24px) rotate(var(--lid-tip))', offset: .29, easing: 'ease-in' },
  { transform: 'translate(calc(var(--lid-slide) * .89), calc(var(--lid-fall) - 15px)) rotate(calc(var(--lid-tip) * .29))', offset: .66, easing: 'ease-in' },
  { transform: lidAtRest, offset: .77, easing: 'ease-out' },
  { transform: 'translate(var(--lid-slide), calc(var(--lid-fall) - 5px)) rotate(0deg)', offset: .87, easing: 'ease-in' },
  { transform: lidAtRest },
];

function animate(node, frames, duration, easing = 'ease-in-out') {
  if (node && duration) node.animate(frames, { duration, easing });
}

function soundPlayer() {
  let audio;
  let output;
  async function play(notes = [72, 76, 79, 76, 77, 81, 79, 84], spacing = .154, delay = 0) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audio) {
      audio = new Audio();
      output = audio.createGain();
      output.connect(audio.destination);
    }
    if (audio.state !== 'running') await audio.resume();
    const start = audio.currentTime + .018 + delay;
    notes.forEach((note, index) => {
      const time = start + index * spacing;
      const fundamental = audio.createOscillator();
      const overtone = audio.createOscillator();
      const volume = audio.createGain();
      const frequency = 440 * 2 ** ((note - 69) / 12);
      fundamental.frequency.value = frequency;
      overtone.frequency.value = frequency * 2.006;
      const mix = audio.createGain();
      mix.gain.value = .18;
      overtone.connect(mix).connect(volume);
      fundamental.connect(volume);
      volume.connect(output);
      volume.gain.setValueAtTime(.0001, time);
      volume.gain.exponentialRampToValueAtTime(index === 0 ? .075 : .054, time + .009);
      volume.gain.exponentialRampToValueAtTime(.0001, time + .39);
      for (const oscillator of [fundamental, overtone]) {
        oscillator.start(time);
        oscillator.stop(time + .41);
      }
      fundamental.onended = () => { mix.disconnect(); volume.disconnect(); };
    });
  }
  function mute(value) { if (output) output.gain.value = value ? 0 : 1; }
  return { play, mute };
}

export function mountHotspots(cabin, config, preference, requestFrame, treeSweep) {
  const overlay = document.querySelector('#hotspot-overlay');
  const hintControls = cabin.querySelectorAll('#cabin-scene-nav, .controls > button, .gesture-panel, #cabin-room-actions > button');
  const dialog = document.querySelector('#egg-dialog');
  const launcher = document.querySelector('#egg-launcher');
  const sound = document.querySelector('#egg-sound');
  const summary = document.querySelector('#egg-summary');
  const meter = document.querySelector('#egg-progress');
  const categories = document.querySelector('#egg-categories');
  const markers = document.querySelector('#egg-hint-markers');
  const layers = Object.fromEntries(['back', 'tree', 'front'].map((space) => {
    const layer = document.createElement('div');
    layer.className = 'hotspot-plane';
    layer.dataset.space = space;
    overlay.append(layer);
    return [space, layer];
  }));
  const bubble = document.createElement('div');
  bubble.className = 'hotspot-bubble';
  bubble.setAttribute('role', 'status');
  bubble.hidden = true;
  overlay.append(bubble);
  const active = new Set();
  const treeTargets = [];
  const position = new Vector3();
  const melody = soundPlayer();
  function playSound(notes, spacing, delay) {
    if (sound.checked) melody.play(notes, spacing, delay).catch(() => {});
  }
  const treeFrame = { camera: null, viewport: null, photoClick: null, lightAt: null };
  let pointingAt;
  let bubbleAt;
  let bubbleTimer;
  let overlayWidth = 1;
  let overlayHeight = 1;

  function makeRow(list, label, total) {
    const row = document.createElement('li');
    const name = document.createElement('span');
    const count = document.createElement('span');
    name.textContent = label;
    if (total === null) count.textContent = '不计入进度';
    row.append(name, count);
    list.append(row);
    return { count, total, found: 0 };
  }
  const rows = Object.fromEntries(Object.entries(hotspotTypes).map(([type, label]) =>
    [type, makeRow(categories, label, decorativeTypes.has(type) ? null : 0)]));
  const sceneRows = Object.fromEntries(Object.entries(sceneEggs).map(([scene, eggs]) => {
    const list = document.querySelector('#egg-' + scene + '-list');
    return [scene, Object.fromEntries(Object.entries(eggs).map(([id, label]) => [id, makeRow(list, label, 1)]))];
  }));
  const progressGroups = Object.entries({ room: rows, ...sceneRows }).map(([scene, groupRows]) => ({
    count: document.querySelector('#egg-' + scene + '-count'),
    rows: Object.values(groupRows),
  }));
  const hotspots = hotspotDefinitions.map((definition) => {
    const tree = definition.space === 'tree';
    const element = tree ? null : document.querySelector(definition.feedback === 'fire'
      ? '#hearth-flames' : '[data-scene-id="' + definition.element + '"]');
    if (!tree && !element) throw new Error('缺少彩蛋道具 ' + definition.id);
    const button = document.createElement('button');
    button.className = 'hotspot-hit';
    button.type = 'button';
    button.dataset.hotspot = definition.id;
    button.dataset.type = definition.type;
    const counts = rows[definition.type].total !== null;
    button.toggleAttribute('data-counts-progress', counts);
    button.dataset.shape = definition.shape ?? (tree ? 'oval' : '');
    button.setAttribute('aria-label', definition.label);
    if (definition.feedback === 'fire') button.setAttribute('aria-pressed', 'true');
    button.hidden = true;
    if (definition.outline) button.style.clipPath = 'url(#' + definition.id + '-hit)';
    if (!tree) {
      const [left, top, width, height] = definition.hit;
      Object.assign(button.style, { left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px' });
    }
    const spot = {
      ...definition, element, button, left: 0, top: 0, width: 0, height: 0,
      state: { triggered: false, start: -Infinity, duration: 0, nextAt: -Infinity, variant: false, hovered: false },
    };
    if (counts) rows[spot.type].total += 1;
    layers[spot.space].append(button);
    button.addEventListener('click', (event) => {
      if (tree && event.detail && treeFrame.photoClick?.(event)) return;
      trigger(spot);
    });
    button.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      setHover(spot, true);
      if (spot.trigger === 'hover') spot.dwell = setTimeout(() => trigger(spot), config.hoverDelay);
    });
    button.addEventListener('pointerleave', () => {
      clearTimeout(spot.dwell);
      if (!button.matches(':focus-visible')) setHover(spot, false);
    });
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) setHover(spot, true); });
    button.addEventListener('blur', () => { if (!button.matches(':hover')) setHover(spot, false); });
    return spot;
  });
  assignRewards(hotspots);
  const spots = new Map(hotspots.map((spot) => [spot.id, spot]));
  const treeLights = spots.get('tree-lights');
  sound.checked = config.sound;
  sound.addEventListener('change', () => melody.mute(!sound.checked));
  launcher.hidden = false;
  cabin.style.setProperty('--hot-hover-scale', config.hoverScale);
  cabin.style.setProperty('--hot-candle-duration', config.durations.candle + 'ms');

  function renderProgress() {
    let total = 0;
    let found = 0;
    for (const group of progressGroups) {
      let groupTotal = 0;
      let groupFound = 0;
      for (const row of group.rows) {
        if (row.total === null) continue;
        row.count.textContent = '已触发 ' + row.found + ' · 未触发 ' + (row.total - row.found);
        groupTotal += row.total;
        groupFound += row.found;
      }
      group.count.textContent = '已触发 ' + groupFound + ' / ' + groupTotal;
      total += groupTotal;
      found += groupFound;
    }
    meter.max = total;
    meter.value = found;
    summary.textContent = '已触发 ' + found + ' / ' + total + '　未触发 ' + (total - found);
  }
  renderProgress();

  function discover(scene, id) {
    const row = sceneRows[scene][id];
    if (row.found) return;
    row.found = 1;
    markers.querySelector(`[data-egg-hint="${id}"]`)?.remove();
    renderProgress();
  }

  function isUndiscovered(scene, id) {
    return sceneRows[scene][id]?.found === 0;
  }

  let highlightTimer;
  function clearHints() {
    clearTimeout(highlightTimer);
    cabin.removeAttribute('data-egg-hints');
    markers.replaceChildren();
  }

  function toggleDialog() {
    if (dialog.open) dialog.close();
    else if (!document.querySelector('dialog[open]')) {
      clearHints();
      if (pointingAt) setHover(pointingAt, false);
      dialog.showModal();
    }
  }
  launcher.addEventListener('click', toggleDialog);
  document.querySelector('#egg-close').addEventListener('click', () => dialog.close());
  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented || event.isComposing ||
      event.target.isContentEditable || event.target.closest?.('input, textarea, select')) return;
    const key = event.key.toLowerCase();
    if (key === 'h') {
      event.preventDefault();
      toggleDialog();
    } else if (key === 'f' && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      clearTimeout(highlightTimer);
      cabin.setAttribute('data-egg-hints', '');
      highlightTimer = setTimeout(clearHints, 6000);
      requestFrame();
    }
  });

  function setHover(spot, value) {
    if (spot.hover === false) return;
    if (value && pointingAt && pointingAt !== spot) setHover(pointingAt, false);
    spot.state.hovered = value;
    if (value) pointingAt = spot;
    else {
      if (pointingAt === spot) pointingAt = undefined;
      clearTimeout(spot.dwell);
    }
    if (spot.feedback !== 'fire') spot.element?.toggleAttribute?.('data-hot-hover', value);
    if (spot.space === 'tree' || spot.feedback === 'fire') requestFrame();
  }

  function placeBubble(spot) {
    const gap = 4;
    const bottom = spot.top + spot.height;
    const half = bubble.offsetWidth * .5;
    const height = bubble.offsetHeight;
    const minX = half + 8;
    const maxX = overlayWidth - minX;
    const maxY = Math.max(8, overlayHeight - height - 4);
    const center = clamp(spot.left + spot.width * .5, minX, maxX);
    const aboveY = spot.top - height - 7;
    const preferBelow = spot.hintBelow || aboveY < 8;
    const firstY = clamp(preferBelow ? bottom + 7 : aboveY, 8, maxY);
    const bounds = overlay.getBoundingClientRect();
    const obstacles = [...hintControls].flatMap((control) => {
      const rect = control.getBoundingClientRect();
      if (!rect.width || !rect.height) return [];
      return [{ left: rect.left - bounds.left, right: rect.right - bounds.left,
        top: rect.top - bounds.top, bottom: rect.bottom - bounds.top }];
    });
    if (spot.hintLidBounds) obstacles.push(spot.hintLidBounds);
    obstacles.push({ left: spot.left, right: spot.left + spot.width, top: spot.top, bottom });
    const rows = [firstY, ...obstacles.flatMap((rect) => [rect.top - height - gap, rect.bottom + gap])];
    let best = { x: center, y: firstY };
    let bestDistance = Infinity;
    for (const y of rows) {
      if (y < 8 || y > maxY) continue;
      const crossing = obstacles.filter((rect) => rect.top < y + height + gap && rect.bottom > y - gap + .1);
      const columns = [center, ...crossing.flatMap((rect) => [rect.left - half - gap, rect.right + half + gap])];
      const onPreferredSide = preferBelow ? y + .1 >= bottom + gap : y + height <= spot.top - gap + .1;
      for (const x of columns) {
        const distance = Math.abs(x - center) + .65 * Math.abs(y - firstY) + (onPreferredSide ? 0 : overlayHeight);
        if (x < minX || x > maxX || distance >= bestDistance) continue;
        if (crossing.some((rect) => x + half + gap > rect.left + .1 && x - half - gap < rect.right - .1)) continue;
        best = { x, y };
        bestDistance = distance;
      }
    }
    return best;
  }

  function moveBubble() {
    if (!bubbleAt || bubble.hidden) return;
    bubble.style.visibility = bubbleAt.button.hidden ? 'hidden' : 'visible';
    const { x, y } = placeBubble(bubbleAt);
    bubble.style.left = x + 'px';
    bubble.style.top = y + 'px';
  }

  function showBubble(spot, text) {
    clearTimeout(bubbleTimer);
    bubble.textContent = text;
    bubble.toggleAttribute('data-below', Boolean(spot.hintBelow));
    bubble.hidden = false;
    bubbleAt = spot;
    moveBubble();
    bubbleTimer = setTimeout(() => { bubble.hidden = true; bubbleAt = undefined; }, config.hintMs);
  }

  function emit(spot, art, frames, duration, offsetY = .5) {
    if (!duration) return;
    const particle = document.createElement('span');
    particle.className = 'hotspot-particle';
    particle.setAttribute('aria-hidden', 'true');
    particle.innerHTML = '<svg viewBox="-12 -12 24 24">' + art + '</svg>';
    particle.style.left = spot.left + spot.width / 2 + 'px';
    particle.style.top = spot.top + spot.height * offsetY + 'px';
    overlay.append(particle);
    particle.animate(frames, { duration, easing: 'cubic-bezier(.18,.55,.37,1)', fill: 'both' })
      .finished.then(() => particle.remove(), () => particle.remove());
  }

  function treeLightHearts(spot, duration, origin) {
    const still = spot.state.reduced;
    const count = still ? 3 : 9;
    const colors = ['#ff9aa8', '#ffc1ba', '#fb778d'];
    const lifespan = still ? duration : duration * .23;
    const x = origin?.x ?? spot.left + spot.width * .5;
    const y = origin?.y ?? spot.top + spot.height * .5;
    const { width, height, treeScale } = treeFrame.viewport;
    const spread = Math.min(treeScale * .66, 68);
    for (let index = 0; index < count; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const drift = side * (14 + (index % 3) * 9);
      const rise = 42 + (index % 4) * 9;
      const delay = (duration - lifespan) * index / (count - 1);
      const particle = document.createElement('span');
      particle.className = 'hotspot-particle tree-light-heart';
      particle.setAttribute('aria-hidden', 'true');
      const shift = index === 0 ? 0 : side * spread * (.38 + (index % 3) * .31);
      particle.style.left = clamp(x + shift, 14, width - 14) + 'px';
      particle.style.top = clamp(y - (still ? 24 : (index % 3) * 12), 50, height - 20) + 'px';
      particle.innerHTML = '<svg viewBox="-12 -12 24 24"><path d="' + heart + '" fill="' + colors[index % 3] +
        '" stroke="#ffe8e1" stroke-width=".8" stroke-linejoin="round"/></svg>';
      layers.tree.append(particle);
      const frames = still ? [
        { opacity: 0 }, { opacity: .92, offset: .06 }, { opacity: .92, offset: .88 }, { opacity: 0 },
      ] : [
        { opacity: 0, transform: 'translate(0,0) scale(.36)' },
        { opacity: 1, transform: 'translate(' + drift * .25 + 'px,-14px) scale(.84)', offset: .2 },
        { opacity: .78, transform: 'translate(' + drift * .65 + 'px,' + (-rise * .71) + 'px) scale(.93)', offset: .65 },
        { opacity: 0, transform: 'translate(' + drift + 'px,' + (-rise) + 'px) scale(1.06)' },
      ];
      const remove = () => particle.remove();
      particle.animate(frames, { duration: lifespan, delay, fill: 'both' }).finished.then(remove, remove);
    }
  }

  const effects = { fireLeft: 1, fireRight: 1, fireHoverLeft: 0, fireHoverRight: 0,
    snowLeft: 0, snowRight: 0, windowFlight: null, windowStill: false, cocoa: 0, cocoaBerry: 0, music: 0 };

  const feedback = {
    gift(spot, duration) {
      spot.element.setAttribute('data-gift-open', '');
      animate(spot.element.querySelector('.gift-lid'), lidDrop, duration, 'linear');
      animate(spot.element.querySelector('.gift-lid-shadow'), [
        { opacity: 0 }, { opacity: 0, offset: .65 }, { opacity: .85, offset: .77 },
        { opacity: .65, offset: .87 }, { opacity: .85 },
      ], duration, 'linear');
      animate(spot.element.querySelector('.gift-ribbon'), turns([0, -14, 9, -6, 2, 0]), duration);
      return revealReward(spot, layers[spot.space], duration, config);
    },
    stocking(spot, duration) {
      animate(spot.element.querySelector('.sock-swing'), turns([0, 8, -6, 4, -2, 0]), duration);
      return revealReward(spot, layers[spot.space], duration, config);
    },
    fire(spot) { spot.button.setAttribute('aria-pressed', String(!spot.state.variant)); },
    candle(spot) { spot.element.toggleAttribute('data-candle-off', spot.state.variant); },
    bell(spot, duration) {
      animate(spot.element.querySelector('.bell-body'), turns([0, -22, 19, -12, 7, -3, 0]), duration);
    },
    treeLights: treeLightHearts,
    candy(spot, duration) {
      emit(spot, '<path d="' + star + '" fill="#ffe38b"/>', [
        { opacity: 0, transform: 'scale(.28)' },
        { opacity: 1, transform: 'translate(13px,-14px) scale(.88)', offset: .22 },
        { opacity: .9, transform: 'translate(27px,-20px) rotate(48deg)', offset: .64 },
        { opacity: 0, transform: 'translate(39px,-14px) rotate(108deg) scale(.60)' },
      ], duration);
    },
    bauble(spot, duration) {
      emit(spot, '<path d="M0-11Q1-2 10 0Q1 1 0 11Q-1 2-10 0Q-1-2 0-11Z" fill="#fff0ad"/>', [
        { opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.15)', offset: .32 },
        { opacity: 0, transform: 'scale(.55) translateY(-11px)' },
      ], duration * .7);
    },
    cookie(spot, duration) {
      animate(spot.element.querySelector('.cookie-body'), [
        { transform: 'translateY(0) scale(1)' },
        { transform: 'translateY(-20px) scaleX(.11) rotate(-9deg)', offset: .34 },
        { transform: 'translateY(-13px) scaleX(-1) rotate(-3deg)', offset: .62 },
        { transform: 'translateY(0) scaleX(-1)', offset: .82 },
        { transform: 'translateY(0) scale(1)' },
      ], duration);
      const change = () => spot.element.toggleAttribute('data-cookie-face', spot.state.variant);
      if (duration) setTimeout(change, duration * .36);
      else change();
    },
    snowman(spot, duration) {
      animate(spot.element.querySelector('.snowman-arm'), turns([0, -37, 15, -42, 14, -22, 0]), duration);
    },
    cocoa(spot, duration) {
      emit(spot, giftCharm(3), [
        { opacity: 0, transform: 'translateY(4px) scale(.38)' },
        { opacity: 1, transform: 'translate(-5px,-22px) scale(.91)', offset: .34 },
        { opacity: .74, transform: 'translate(4px,-43px) scale(1)', offset: .72 },
        { opacity: 0, transform: 'translate(10px,-57px) scale(1.13)' },
      ], duration, .19);
    },
    pinecone(spot, duration) {
      const rotating = spot.id === 'pine-display';
      const frames = rotating ? ['none', 'translateY(-8px) scaleX(.24)', 'scaleX(-1)', 'none'] :
        ['none', 'translateY(-20px) rotate(-14deg)', 'translateY(-4px) rotate(7deg)', 'none'];
      animate(spot.element.querySelector('.prop-motion'), frames.map((transform) => ({ transform })), duration);
    },
    bow(spot, duration) {
      animate(spot.element.querySelector('.bow-body'), turns([0, -15, 13, -8, 4, 0]), duration);
    },
    book(spot, duration) {
      animate(spot.element.querySelector('.book-cover'), [
        { transform: 'scaleX(1)' }, { transform: 'scaleX(-.84)', offset: .27 },
        { transform: 'scaleX(-.84)', offset: .71 }, { transform: 'scaleX(1)' },
      ], duration);
      if (preference.matches) spot.element.toggleAttribute('data-book-open');
    },
    stitch(spot, duration) {
      animate(spot.element.querySelector('.prop-motion'), [
        { filter: 'none', transform: 'scale(1)' },
        { filter: 'drop-shadow(0 0 6px #ffbb59) brightness(2.1)', transform: 'scale(1.25)', offset: .44 },
        { filter: 'none', transform: 'scale(1)' },
      ], duration);
    },
  };

  function trigger(spot, origin) {
    const now = performance.now();
    const state = spot.state;
    if (now < state.nextAt || (spot.once && state.triggered) || spot.button.hidden) return;
    state.start = now;
    state.reduced = preference.matches;
    state.duration = state.reduced && spot.feedback !== 'treeLights'
      ? (spot.feedback === 'window' ? config.windowPreviewMs : 0)
      : config.durations[spot.feedback];
    state.nextAt = now + Math.max(config.cooldown, state.duration);
    state.variant = !state.variant;
    if (!state.triggered) {
      state.triggered = true;
      spot.button.dataset.triggered = 'true';
      const row = rows[spot.type];
      if (row.total !== null) {
        row.found += 1;
        renderProgress();
      }
    }
    if (state.duration) {
      active.add(spot);
      if (spot.feedback !== 'fire') spot.element?.setAttribute?.('data-hot-playing', '');
    }
    const rewardText = feedback[spot.feedback]?.(spot, state.duration, origin);
    const text = rewardText ?? (spot.hints ? spot.hints[state.variant ? 'off' : 'on'] : spot.hint);
    showBubble(spot, text);
    if (spot.sound) playSound();
    if (spot.space === 'tree') treeSweep();
    requestFrame();
  }

  function progress(id, now) {
    const state = spots.get(id).state;
    return state.duration ? clamp((now - state.start) / state.duration, 0, 1) : 0;
  }

  function fireLevel(id, now) {
    const { state } = spots.get(id);
    if (!state.triggered) return 1;
    const age = state.duration ? progress(id, now) : 1;
    const eased = age * age * (3 - 2 * age);
    return state.variant ? 1 - eased : eased;
  }

  function update(now) {
    for (const spot of active) {
      if (now < spot.state.start + spot.state.duration) continue;
      if (spot.feedback !== 'fire') spot.element?.removeAttribute?.('data-hot-playing');
      active.delete(spot);
    }
    effects.fireLeft = fireLevel('fire-left', now);
    effects.fireRight = fireLevel('fire-right', now);
    effects.fireHoverLeft = !preference.matches && Number(spots.get('fire-left').state.hovered);
    effects.fireHoverRight = !preference.matches && Number(spots.get('fire-right').state.hovered);
    effects.snowLeft = progress('window-snowman-left', now);
    effects.snowRight = progress('window-snowman-right', now);
    const window = spots.get('window');
    effects.windowFlight = active.has(window) ? progress('window', now) : null;
    effects.windowStill = window.state.reduced;
    effects.cocoa = burst(progress('cocoa', now));
    effects.cocoaBerry = burst(progress('cocoa-berry', now));
    effects.music = progress('music-box', now);
    return active.size > 0;
  }

  function visibility(spot, visible) {
    if (spot.button.hidden === !visible) return;
    spot.button.hidden = !visible;
    if (!visible && spot.state.hovered) setHover(spot, false);
  }

  function layoutRoom(back, front, viewport) {
    overlayWidth = viewport.width;
    overlayHeight = viewport.height;
    for (const [space, frame] of [['back', back], ['front', front]]) {
      layers[space].style.transform = 'translate(' + frame.x + 'px,' + frame.y + 'px) scale(' + frame.scale + ')';
    }
    for (const spot of hotspots) {
      if (spot.space === 'tree') continue;
      const { x, y, scale } = spot.space === 'back' ? back : front;
      const [left, top, width, height] = spot.hit;
      spot.left = x + left * scale;
      spot.top = y + top * scale;
      spot.width = width * scale;
      spot.height = height * scale;
      if (spot.hintLid) {
        const [lidX, lidY, lidWidth, lidHeight] = spot.hintLid;
        spot.hintLidBounds = { left: x + lidX * scale, right: x + (lidX + lidWidth) * scale,
          top: y + lidY * scale, bottom: y + (lidY + lidHeight) * scale };
      }
      visibility(spot, spot.left + spot.width * .8 >= 0 && spot.left + spot.width * .2 <= viewport.width &&
        spot.top + spot.height * .8 >= 0 && spot.top + spot.height * .2 <= viewport.height);
    }
    moveBubble();
  }

  function attachTree(targets, camera, viewport, photoClick, lightAt) {
    Object.assign(treeFrame, { camera, viewport, photoClick, lightAt });
    for (const [id, target] of targets) {
      const spot = spots.get(id);
      spot.element = target.group;
      treeTargets.push({ spot, ...target });
    }
  }

  function layoutTree(scatter) {
    const { camera, viewport, lightAt } = treeFrame;
    for (const { spot, group, size } of treeTargets) {
      position.setFromMatrixPosition(group.matrixWorld);
      const depth = position.z;
      if (scatter > .20 || depth < .10) {
        visibility(spot, false);
        continue;
      }
      const candy = spot.type === 'candy';
      position.y += size * (candy ? -.035 : .04);
      position.project(camera);
      spot.width = Math.max(16, viewport.treeScale * size * (candy ? .35 : .40));
      spot.height = Math.max(18, viewport.treeScale * size * (candy ? .56 : .46));
      spot.left = viewport.width * (1 + position.x) * .5 - spot.width * .5;
      spot.top = viewport.height * (1 - position.y) * .5 - spot.height * .5;
      const onScreen = Math.abs(position.x) < 1 && Math.abs(position.y) < 1;
      visibility(spot, onScreen);
      if (!onScreen) continue;
      const button = spot.button;
      button.style.transform = 'translate(' + spot.left.toFixed(2) + 'px,' + spot.top.toFixed(2) + 'px)';
      button.style.width = spot.width.toFixed(1) + 'px';
      button.style.height = spot.height.toFixed(1) + 'px';
      button.style.zIndex = String(Math.round(depth * 20));
    }
    const bulb = scatter <= .20 ? lightAt() : null;
    visibility(treeLights, Boolean(bulb));
    if (bulb) {
      treeLights.width = treeLights.height = 22;
      treeLights.left = bulb.x - 11;
      treeLights.top = bulb.y - 11;
      treeLights.button.style.width = treeLights.button.style.height = '22px';
      treeLights.button.style.transform = 'translate(' + treeLights.left + 'px,' + treeLights.top + 'px)';
    }
    if (bubbleAt?.space === 'tree') moveBubble();
  }

  function pickTreeLights(x, y) {
    if (treeLights.button.hidden) return false;
    const bulb = treeFrame.lightAt({ x, y });
    if (!bulb) return false;
    trigger(treeLights, bulb);
    return true;
  }

  return { spots, effects, attachTree, layoutRoom, layoutTree, pickTreeLights, playSound, discover,
    isUndiscovered, clearHints, update };
}
