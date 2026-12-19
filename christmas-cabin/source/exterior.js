import * as THREE from 'three';
import { makeExteriorCabin } from './exterior-cabin.js';
import { glowTexture, makeCrystalGlobe, makeLandscape, seededRandom } from './exterior-landscape.js';
import { makePineEasterEggs } from './exterior-pines.js';
import { pathCenter, terrainHeight } from './exterior-terrain.js';
import { makeSceneDissolve } from './scene-dissolve.js';

const { clamp, damp, smoothstep } = THREE.MathUtils;
const tau = Math.PI * 2;
const windingNotes = [72, 76, 79, 84, 83, 79, 81, 76, 74, 72];
const windingBeat = .268;
const windingDuration = windingNotes.length * windingBeat + .18;
const frostDuration = 6.5;
const knockInterval = 1600;
const dragThreshold = 6;
const fireIsLit = (strength) => strength > .005;

function hitAction(target) {
  if (target?.userData.pineSource) return 'cone';
  if (target?.userData.tree) return 'pine';
  return target?.userData.action;
}

function makeSnow(scene) {
  const random = seededRandom(7129);
  const outdoorCount = 670;
  const globeCount = 490;
  const globeBurstCount = 250;
  const count = Math.max(outdoorCount, globeCount + globeBurstCount);
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const extraFlakes = new Float32Array(count).fill(1, globeCount);
  const flakes = Array.from({ length: count }, (_, i) => {
    sizes[i] = .62 + random() * 1.28;
    return { angle: random() * tau, radius: Math.sqrt(random()), time: random(), speed: .072 + random() * .12 };
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('extraFlake', new THREE.BufferAttribute(extraFlakes, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { dpr: { value: 1 }, extraAlpha: { value: 1 } },
    vertexShader: `
      attribute float size;
      attribute float extraFlake;
      uniform float dpr;
      uniform float extraAlpha;
      varying float alpha;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp(size * 37.0 / max(7.0, -eye.z), 1.0, 5.0) * dpr;
        alpha = (.37 + size * .25) * mix(1.0, extraAlpha, extraFlake);
      }`,
    fragmentShader: `
      varying float alpha;
      void main() {
        float radius = length(gl_PointCoord - .5);
        gl_FragColor = vec4(.79,.88,1.0, alpha * (1.0 - smoothstep(.14,.49,radius)));
      }`,
  });
  const mesh = new THREE.Points(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);

  let lastTime, lastMini, lastShake;
  return (time, mini, shaking, dpr) => {
    material.uniforms.dpr.value = dpr;
    if (time === lastTime && mini === lastMini && shaking === lastShake) return;
    lastTime = time;
    lastMini = mini;
    lastShake = shaking;
    material.uniforms.extraAlpha.value = mini ? smoothstep(shaking, 0, .25) : 1;
    const visibleCount = mini ? globeCount + (shaking > 0 ? globeBurstCount : 0) : outdoorCount;
    geometry.setDrawRange(0, visibleCount);
    for (let i = 0; i < visibleCount; i += 1) {
      const flake = flakes[i];
      const wrapped = ((time * flake.speed + flake.time) % 1 + 1) % 1;
      const angle = flake.angle + time * .025 + shaking * flake.radius;
      const lifted = mini && (i < globeBurstCount || i >= globeCount);
      const burst = lifted ? shaking * (1.15 + 2.8 * flake.radius) : 0;
      const y = .13 + (1 - wrapped) * (mini ? 9.4 : 13.7) + burst * wrapped;
      const radius = mini ? Math.sqrt(Math.max(8, 7.9 ** 2 - (y - 3.55) ** 2)) * .90 : 28;
      positions[i * 3] = Math.cos(angle) * flake.radius * radius + Math.sin(time * .73 + flake.angle) * .19;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(angle) * flake.radius * radius;
    }
    geometry.attributes.position.needsUpdate = true;
  };
}

function makeSmoke(scene, mouth) {
  const ambientMap = glowTexture(64, (ctx) => {
    const cloud = ctx.createRadialGradient(28, 33, 2, 32, 32, 31);
    cloud.addColorStop(0, '#f1f1f1b5');
    cloud.addColorStop(.46, '#d9d9d95d');
    cloud.addColorStop(1, '#c0c0c000');
    ctx.fillStyle = cloud;
    ctx.fillRect(0, 0, 64, 64);
  });
  const burstMap = glowTexture(128, (ctx) => {
    const lobes = [[63, 66, 57], [44, 58, 38], [76, 43, 41], [83, 77, 35], [46, 84, 29]];
    lobes.forEach(([x, y, radius], index) => {
      const cloud = ctx.createRadialGradient(x - 4, y - 5, 3, x, y, radius);
      cloud.addColorStop(0, index === 0 ? '#ffffffc9' : '#ffffffa1');
      cloud.addColorStop(.44, index === 0 ? '#e5e5e592' : '#e5e5e563');
      cloud.addColorStop(1, '#d0d0d000');
      ctx.fillStyle = cloud;
      ctx.fillRect(0, 0, 128, 128);
    });
  });
  function makePuffs(count, map, order) {
    return Array.from({ length: count }, () => {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
      puff.renderOrder = order;
      puff.visible = false;
      scene.add(puff);
      return puff;
    });
  }
  const ambient = makePuffs(8, ambientMap, 5);
  const burst = makePuffs(9, burstMap, 5);
  const travelTime = 3.56;
  const interval = .128;
  const burstDuration = travelTime + (burst.length - 1) * interval;
  const warm = new THREE.Color(0xffce9e);
  const warmFade = new THREE.Color(0xf6dcc4);
  const cool = new THREE.Color(0xacc8eb);
  const coolFade = new THREE.Color(0xd4e2f6);
  ambient.forEach((puff) => puff.material.color.copy(warmFade));
  return (time, strength, burstAge, globe, reduced) => {
    const fireLit = fireIsLit(strength);
    for (const [index, puff] of ambient.entries()) {
      puff.visible = fireLit;
      if (!fireLit) continue;
      const age = (time / 4.5 + index * .123) % 1;
      const scale = (.27 + age * 1.39) * (globe ? .83 : 1);
      puff.scale.set(scale, scale * .85, 1);
      puff.position.set(mouth.x + age * (globe ? 1.09 : 1.62) + .19 * Math.sin(index * 2 + time * 1.39),
        mouth.y + .065 + age * (globe ? 2.05 : 2.82), mouth.z + Math.sin(index * 2.11 + age * 3) * .36 * age);
      puff.material.opacity = Math.sin(age * Math.PI) * (1 - age * .76) * strength * .62 * .53;
    }
    const burstPlaying = burstAge >= 0 && burstAge < burstDuration;
    const burstScale = globe ? .72 : 1;
    for (const [index, puff] of burst.entries()) {
      const seconds = burstAge - index * interval;
      const age = seconds / travelTime;
      puff.visible = burstPlaying && age >= 0 && age < 1;
      if (!puff.visible) continue;
      const spread = reduced ? .13 + index * .046 : age;
      const billow = Math.sin(index * 2.40) * spread;
      const diameter = (.78 + 2.4 * Math.sqrt(spread)) * burstScale;
      puff.scale.set(diameter * (1 + billow * .18), diameter * .88, 1);
      puff.position.set(mouth.x + (spread ** 1.23 * 3.17 + billow * .86) * burstScale,
        mouth.y + .15 + (2.21 * spread ** .74 + billow * .31) * burstScale,
        mouth.z + Math.cos(index * 2.40) * spread * .74 * burstScale);
      puff.material.rotation = index * 1.31 + spread * .49;
      puff.material.color.copy(fireLit ? warm : cool).lerp(fireLit ? warmFade : coolFade, smoothstep(spread, .03, .46));
      puff.material.opacity = smoothstep(seconds, 0, .17) * (1 - smoothstep(age, .28, 1)) * (.55 + .32 * Math.sqrt(strength));
    }
    return burstPlaying;
  };
}

function makeFootprints(scene) {
  const map = glowTexture(64, (ctx) => {
    ctx.filter = 'blur(2px)';
    ctx.fillStyle = '#43608ba6';
    ctx.beginPath();
    ctx.ellipse(32, 26, 11.5, 16, -.14, 0, tau);
    ctx.ellipse(33, 46, 8.6, 8, .16, 0, tau);
    ctx.fill();
  });
  const footprints = Array.from({ length: 15 }, (_, index) => {
    const travel = index / 14;
    const side = index % 2 ? 1 : -1;
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(.54, .67),
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    mark.rotation.set(-Math.PI / 2, 0, .13 * side + .23);
    const z = 12.15 - travel * 6.59;
    const x = pathCenter(z) + side * .15;
    mark.position.set(x, terrainHeight(x, z) + .038, z);
    mark.renderOrder = 2;
    mark.visible = false;
    scene.add(mark);
    return mark;
  });
  return (age, allowed, still) => {
    footprints.forEach((footprint, index) => {
      const lifetime = age - (still ? 0 : index * .14);
      footprint.visible = allowed && lifetime >= 0 && lifetime < 11.5;
      if (footprint.visible) footprint.material.opacity = Math.min(1, lifetime * 10, (11.5 - lifetime) / 5.2);
    });
  };
}

function createOutsideWorld(requestFrame, onConeReady) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x09101c);
  const night = new THREE.FogExp2(0x233550, .023);
  const desk = new THREE.Color(0x0a111e);
  const outdoors = new THREE.Color(0x202e48);
  const camera = new THREE.PerspectiveCamera(39, 1, .09, 200);
  const cabin = makeExteriorCabin(requestFrame);
  const landscape = makeLandscape(scene, requestFrame);
  const globe = makeCrystalGlobe(scene);
  const pineEasterEggs = makePineEasterEggs(scene, landscape.pineGroves, landscape.floor,
    [...cabin.picks, ...landscape.yardDetails], onConeReady);
  const snow = makeSnow(scene);
  const smoke = makeSmoke(scene, cabin.chimney);
  const footprints = makeFootprints(scene);
  scene.add(cabin.group, new THREE.HemisphereLight(0xb4cdff, 0x58464c, 1.91));
  const moon = new THREE.DirectionalLight(0xccddff, 2.05);
  moon.position.set(-8, 14, -6);
  const fill = new THREE.DirectionalLight(0xffcaa3, 1.14);
  fill.position.set(6, 5, 8);
  const rim = new THREE.DirectionalLight(0x8398f9, .94);
  rim.position.set(7, 4, -10);
  scene.add(moon, fill, rim);
  return { scene, camera, cabin, landscape, globe, pineEasterEggs, snow, smoke, footprints, night, desk, outdoors };
}

const names = ['室内', '屋外', '水晶球'];

export function mountExterior({ root, canvas, renderer, preference, roomView, viewport, effects, playSound, discover,
  isUndiscovered, schedule, renderRoom, onLeaveRoom, onSwitch }) {
  const navigation = document.querySelector('#cabin-scene-nav');
  const nearer = document.querySelector('#cabin-scene-nearer');
  const farther = document.querySelector('#cabin-scene-farther');
  const current = document.querySelector('#cabin-scene-name');
  const controls = document.querySelector('#cabin-scene-instructions');
  const announcement = document.querySelector('#cabin-outdoor-hint');
  const eggHints = document.querySelector('#egg-hint-markers');
  const dissolve = makeSceneDissolve(canvas);
  const ray = new THREE.Raycaster();
  const lastGroundRay = new THREE.Ray();
  let groundHitOnPath = false;
  const pointer = new THREE.Vector2();
  const outside = { yaw: .28, pitch: .17, zoom: 1.13, target: 1.13,
    knocks: 0, knockedAt: -Infinity, openedAt: -Infinity, puffedAt: -Infinity };
  const crystal = { yaw: .18, pitch: .105, zoom: 1.08, target: 1.08,
    knocks: 0, knockedAt: -Infinity, openedAt: -Infinity, puffedAt: -Infinity };
  let world;
  let stage = 0;
  let transitioning = false;
  let overflow = 0;
  let lastWheel = -Infinity;
  let movedAt = -Infinity;
  let lastOutside = 0;
  let animationTime = 1.6;
  let globeSnowTime = animationTime;
  let stirredAt = -Infinity;
  let stirredSnowAt = -Infinity;
  let walkedAt = -Infinity;
  let woundAt = -Infinity;
  let windingAngle = 0;
  let frostedAt = -Infinity;
  let frostStart = 0;
  let pointerDown;
  let sceneChangedDuringPress = false;
  let hoverPoint;
  let hintTimer;
  let nextEggHintPaint = 0;
  const fireStrength = () => (effects.fireLeft + effects.fireRight) / 2;

  function updateNav() {
    const instructions = ['滚轮缩小可到屋外', '拖动绕看 · 可敲门，也可点窗户、松树、烟囱和门前雪地',
      '点球面扬雪 · 点玻璃边缘结霜 · 点极光换色 · 转钥匙上弦 · 可点小屋和松树'];
    current.textContent = names[stage];
    current.title = instructions[stage];
    controls.hidden = stage === 0;
    controls.textContent = instructions[stage];
    nearer.hidden = stage === 0;
    farther.hidden = stage === names.length - 1;
    nearer.textContent = stage === 1 ? '进入室内' : '返回屋外';
    farther.textContent = stage === 0 ? '到屋外' : '看水晶球';
    canvas.setAttribute('aria-label', stage === 0
      ? '暖色圣诞小屋中央的常青圣诞树，壁炉边挂着针织圣诞袜'
      : names[stage] + '。' + instructions[stage]);
  }

  function tell(text) {
    clearTimeout(hintTimer);
    announcement.hidden = false;
    announcement.textContent = text;
    hintTimer = setTimeout(() => { announcement.hidden = true; }, 1750);
  }

  function move(next, fromButton) {
    if (next < 0 || next >= names.length || next === stage || transitioning) return;
    const prior = stage;
    // Release the camera before capturing the transition or building the outdoor scene.
    if (prior === 0) onLeaveRoom();
    if (pointerDown) {
      sceneChangedDuringPress = true;
      root.removeAttribute('data-cabin-dragging');
    }
    if (stage) (stage === 2 ? crystal : outside).knocks = 0;
    clearHover();
    movedAt = performance.now();
    overflow = 0;
    if (!preference.matches) {
      const now = performance.now();
      if (stage === 0) renderRoom(now);
      else render(now);
      dissolve.capture(stage === 0);
      transitioning = true;
    }
    if (next > 0 && !world) world = createOutsideWorld(schedule, () => tell('雪地里落下了一颗松果，点它试试。'));
    function change() {
      stage = next;
      lastOutside = 0;
      clearTimeout(hintTimer);
      announcement.hidden = true;
      if (stage === 1) outside.zoom = outside.target = prior === 0 ? 1.14 : .89;
      if (stage === 2) crystal.zoom = crystal.target = 1.09;
      if (stage === 0) roomView.targetZoom = 1;
      root.dataset.cabinStage = String(stage);
      updateNav();
      if (fromButton) {
        const focus = !nearer.hidden ? nearer : farther;
        focus.focus({ preventScroll: true });
      }
      onSwitch();
      schedule();
    }
    change();
    if (transitioning) {
      const now = performance.now();
      if (stage === 0) renderRoom(now);
      else render(now);
      dissolve.play(() => { transitioning = false; });
    }
  }

  function zoom(delta) {
    const now = performance.now();
    if (transitioning || now - movedAt < 280 || delta === 0) return;
    const view = stage === 0 ? roomView : stage === 1 ? outside : crystal;
    const key = stage === 0 ? 'targetZoom' : 'target';
    const min = [1, .79, .72][stage];
    const max = [1.56, 1.46, 1.39][stage];
    const desired = view[key] * Math.exp(-delta * .00152);
    const next = delta > 0 ? stage + 1 : stage - 1;
    if ((delta > 0 && view[key] <= min + .0001) || (delta < 0 && view[key] >= max - .0001)) {
      if (now - lastWheel > 700 || Math.sign(overflow) !== Math.sign(delta)) overflow = 0;
      overflow += Math.sign(delta) * Math.min(Math.abs(delta), 125);
      if (Math.abs(overflow) >= 147) move(next, false);
    } else {
      overflow = 0;
    }
    lastWheel = now;
    view[key] = clamp(desired, min, max);
    schedule();
  }

  function aim(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(pointer, world.camera);
  }

  function pickTargets(mini) {
    const treePicks = world.landscape.pineGroves[mini ? 1 : 0].picks;
    const picks = [...world.cabin.picks, ...treePicks];
    if (!mini) picks.push(...world.pineEasterEggs.coneHits);
    return picks;
  }

  function pick(mini, picks = pickTargets(mini)) {
    if (mini && ray.intersectObject(world.globe.winder.hit, false).length) return { action: 'wind' };
    const objectHit = ray.intersectObjects(picks, false)[0];
    const target = objectHit?.object;
    const action = hitAction(target);
    if (action && action !== 'solid') return { action, target };
    if (mini) {
      const { aurora, glass } = world.globe;
      const ribbon = ray.intersectObjects(aurora, false).find(({ distance, uv }) =>
        distance < (objectHit?.distance ?? Infinity) && uv.x > .04 && uv.x < .96 && uv.y > .03 && uv.y < .82);
      if (ribbon) return { action: 'aurora' };
      const surface = ray.intersectObject(glass, false)[0];
      if (!surface) return null;
      const facing = -surface.normal.dot(ray.ray.direction);
      return { action: facing < .56 ? 'frost' : 'snow' };
    }
    if (target) return null;
    // The snow-covered ground is static, even while the trees and dropped cones animate.
    if (!lastGroundRay.equals(ray.ray)) {
      lastGroundRay.copy(ray.ray);
      const pass = ray.intersectObject(world.landscape.floor, false)[0]?.point;
      groundHitOnPath = Boolean(pass && pass.z > 5.4 && pass.z < 13.1 && Math.abs(pass.x - pathCenter(pass.z)) < 2.45);
    }
    return groundHitOnPath ? { action: 'footprints' } : null;
  }

  function renderEggHints(mini, now) {
    if (!root.hasAttribute('data-egg-hints') || transitioning) return;
    if (!preference.matches && now < nextEggHintPaint) return;
    nextEggHintPaint = now + 160;
    const { camera, globe } = world;
    const group = mini ? 'globe' : 'outside';
    const picks = pickTargets(mini);
    const bounds = canvas.getBoundingClientRect();
    const markers = new Map();
    const point = new THREE.Vector3();
    const missing = (action) => !markers.has(action) && isUndiscovered(group, action);

    // One marker per checklist entry, placed only where the normal scene picker can reach it.
    function mark(action) {
      const { x, y, z } = point.project(camera);
      if (Math.abs(x) >= 1 || Math.abs(y) >= 1 || Math.abs(z) >= 1) return;
      const left = (1 + x) * bounds.width / 2;
      const top = (1 - y) * bounds.height / 2;
      if (document.elementFromPoint(bounds.left + left, bounds.top + top) !== canvas) return;
      pointer.set(x, y);
      ray.setFromCamera(pointer, camera);
      if (pick(mini, picks)?.action !== action) return;
      const marker = document.createElement('span');
      marker.className = 'egg-hint-marker';
      marker.dataset.eggHint = action;
      marker.style.left = left + 'px';
      marker.style.top = top + 'px';
      markers.set(action, marker);
    }

    for (const target of picks) {
      const action = hitAction(target);
      if (missing(action)) {
        point.setFromMatrixPosition(target.matrixWorld);
        mark(action);
      }
    }
    if (!mini) {
      for (const z of [8, 10, 6.5, 12]) {
        if (!missing('footprints')) break;
        const x = pathCenter(z);
        point.set(x, terrainHeight(x, z), z);
        mark('footprints');
      }
    } else {
      if (missing('wind')) {
        point.setFromMatrixPosition(globe.winder.hit.matrixWorld);
        mark('wind');
      }
      for (const ribbon of globe.aurora) {
        const positions = ribbon.geometry.attributes.position;
        const columns = positions.count / 2;
        for (const fraction of [.5, .33, .67, .17, .83]) {
          if (!missing('aurora')) break;
          const column = Math.floor(columns * fraction);
          const lower = column + columns;
          point.set(positions.getX(lower), THREE.MathUtils.lerp(positions.getY(lower), positions.getY(column), .3),
            positions.getZ(lower)).applyMatrix4(ribbon.matrixWorld);
          mark('aurora');
        }
      }
      if (missing('snow') || missing('frost')) {
        const center = new THREE.Vector3().setFromMatrixPosition(globe.glass.matrixWorld);
        const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
        const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
        const radius = globe.glass.geometry.parameters.radius;
        for (const [action, distances] of [['snow', [.45, .65, .24]], ['frost', [1.02, .98, .91]]]) {
          for (const distance of distances) {
            for (const angle of [.75, .25, .5, 0, .875, .125, .625, .375]) {
              if (!missing(action)) break;
              point.copy(center).addScaledVector(right, Math.cos(tau * angle) * distance * radius)
                .addScaledVector(up, Math.sin(tau * angle) * distance * radius);
              mark(action);
            }
          }
        }
      }
    }
    eggHints.replaceChildren(...markers.values());
  }

  function knock(view, group, now) {
    view.knocks = now - view.knockedAt <= knockInterval ? view.knocks + 1 : 1;
    view.knockedAt = now;
    discover(group, 'knock');
    playSound([84, 79], .16, .33);
    if (view.knocks === 3) {
      view.knocks = 0;
      view.openedAt = now;
      tell('门打开了一条缝，暖光透了出来。');
    } else {
      tell(view.knocks === 1 ? '门里响起一声铃，门廊灯亮了。' : '门里又响起一声铃，门廊灯还亮着。');
    }
  }

  function click(event) {
    aim(event);
    const now = performance.now();
    const mini = stage === 2;
    const view = mini ? crystal : outside;
    const group = mini ? 'globe' : 'outside';
    const hit = pick(mini);
    if (!hit) return;
    const { action, target } = hit;
    const pineEggs = world.pineEasterEggs;
    if (action === 'cone') {
      if (pineEggs.collect(target, now, preference.matches)) {
        discover(group, 'cone');
        tell('小松鼠探出头，准备把松果抱回树上。');
      }
      return;
    }
    if (action === 'pine') {
      const squirrel = pineEggs.start(target.userData.tree, mini, now, preference.matches, world.camera);
      if (squirrel !== null) {
        discover(group, 'pine');
        tell(squirrel ? '小松鼠掉了下来，正往另一棵松树跑。' : '松枝晃了晃，抖落一阵积雪。');
      }
      return;
    }
    if (action === 'knock') {
      knock(view, group, now);
    } else if (action === 'window') {
      const light = target.userData.window;
      light.lit = !light.lit;
      discover(group, 'window');
      tell(light.lit ? '窗灯亮了。' : '窗灯熄了。');
    } else if (action === 'smoke') {
      view.puffedAt = now;
      discover(group, 'smoke');
      tell(fireIsLit(fireStrength()) ? '烟囱冒出了一团暖烟。' : '烟囱冒出了一团冷烟。');
    } else if (action === 'snow') {
      stirredAt = now;
      stirredSnowAt = globeSnowTime;
      discover(group, 'snow');
      tell('球里的雪扬起来了。');
    } else if (action === 'aurora') {
      const palette = world.globe.cycleAurora();
      discover(group, 'aurora');
      tell('极光换成了' + palette + '。');
    } else if (action === 'frost') {
      frostStart = world.globe.glass.material.uniforms.frost.value;
      frostedAt = now;
      discover(group, 'frost');
      tell('玻璃蒙上了一层冰雾，霜花正沿边缘散开。');
    } else if (action === 'footprints') {
      walkedAt = now;
      discover(group, 'footprints');
      tell('门前的雪地上出现了新脚印。');
    }
  }

  function wind() {
    const now = performance.now();
    if (now - woundAt < windingDuration * 1000) return;
    windingAngle = world.globe.winder.key.rotation.z % tau;
    woundAt = now;
    discover('globe', 'wind');
    tell('八音盒上了弦，极光随着旋律亮起来。');
    playSound(windingNotes, windingBeat);
  }

  function rememberHover(event) {
    if (event.pointerType === 'touch') return;
    hoverPoint = { clientX: event.clientX, clientY: event.clientY };
    schedule();
  }

  function clearHover() {
    hoverPoint = undefined;
    root.removeAttribute('data-cabin-target');
  }

  function pickHover(mini) {
    if (!hoverPoint || transitioning || document.querySelector('dialog[open]')) return null;
    aim(hoverPoint);
    return pick(mini);
  }

  canvas.addEventListener('pointerenter', (event) => {
    if (stage && !pointerDown) rememberHover(event);
  });
  canvas.addEventListener('pointerleave', () => {
    clearHover();
    if (stage) schedule();
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (pointerDown || event.button !== 0) return;
    sceneChangedDuringPress = false;
    if (!stage || transitioning) return;
    clearHover();
    aim(event);
    const winding = stage === 2 && ray.intersectObject(world.globe.winder.hit, false).length > 0;
    pointerDown = { id: event.pointerId, x: event.clientX, y: event.clientY, movement: 0, winding };
    if (winding) root.setAttribute('data-cabin-dragging', '');
    canvas.setPointerCapture(event.pointerId);
    schedule();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!stage) return;
    if (!pointerDown) {
      rememberHover(event);
      return;
    }
    if (sceneChangedDuringPress || pointerDown.id !== event.pointerId) return;
    const deltaX = event.clientX - pointerDown.x;
    const deltaY = event.clientY - pointerDown.y;
    pointerDown.x = event.clientX;
    pointerDown.y = event.clientY;
    pointerDown.movement += Math.hypot(deltaX, deltaY);
    if (pointerDown.winding) {
      if (performance.now() - woundAt >= windingDuration * 1000 && !preference.matches) {
        const key = world.globe.winder.key;
        key.rotation.z = (key.rotation.z + deltaX * .067 + deltaY * .035) % tau;
        schedule();
      }
      return;
    }
    if (pointerDown.movement < dragThreshold) return;
    const view = stage === 1 ? outside : crystal;
    view.yaw -= deltaX * .0084;
    view.pitch = clamp(view.pitch + deltaY * .0066, .055, stage === 1 ? 1.25 : .84);
    root.setAttribute('data-cabin-dragging', '');
    schedule();
  });
  function release(event) {
    if (!pointerDown || event.pointerId !== pointerDown.id) return;
    const tapped = pointerDown.movement < dragThreshold;
    const winding = pointerDown.winding;
    pointerDown = undefined;
    root.removeAttribute('data-cabin-dragging');
    if (stage && !transitioning && !sceneChangedDuringPress && event.type === 'pointerup') {
      if (stage === 2 && winding) wind();
      else if (tapped && !winding) click(event);
      if (document.elementFromPoint(event.clientX, event.clientY) === canvas) rememberHover(event);
    }
    schedule();
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('click', (event) => {
    // A native click can still follow the pointerup after returning to the indoor scene.
    if (sceneChangedDuringPress && event.detail) event.stopImmediatePropagation();
  }, true);
  nearer.addEventListener('click', () => move(stage - 1, true));
  farther.addEventListener('click', () => move(stage + 1, true));
  navigation.hidden = false;
  updateNav();

  function render(now) {
    const mini = stage === 2;
    const view = mini ? crystal : outside;
    const delta = lastOutside ? Math.min(.1, (now - lastOutside) / 1000) : 1 / 60;
    lastOutside = now;
    if (!preference.matches) animationTime += delta;
    const target = view.target;
    view.zoom = preference.matches ? target : damp(view.zoom, target, 9.4, delta);
    if (Math.abs(view.zoom - target) < .001) view.zoom = target;
    const { scene, camera, cabin, landscape, globe, pineEasterEggs, snow, smoke, footprints, night, desk, outdoors } = world;
    scene.fog = mini ? null : night;
    scene.background = mini ? desk : outdoors;
    globe.group.visible = landscape.miniature.visible = mini;
    landscape.outer.visible = !mini;
    const aspect = viewport.width / viewport.height;
    const narrowFit = mini ? Math.max(1, 1.16 / aspect) : Math.max(1, 1.08 / aspect);
    const distance = (mini ? 31.8 : 21.8) * narrowFit / view.zoom;
    const targetY = mini ? 3.30 : 2.25;
    const windingAge = (now - woundAt) / 1000;
    const windingMoving = windingAge >= 0 && windingAge < windingDuration;
    if (mini && !preference.matches) {
      const suspended = smoothstep(windingAge, 0, .24) * (1 - smoothstep(windingAge, windingDuration, windingDuration + .46));
      globeSnowTime += delta * (1 - .91 * suspended);
    }
    const shakeAge = preference.matches ? (now - stirredAt) / 1000 : globeSnowTime - stirredSnowAt;
    const shake = shakeAge >= 0 && shakeAge < 5.0 ? Math.min(shakeAge * 7, 1) * Math.exp(-shakeAge * .74) : 0;
    const azimuth = view.yaw + (mini && shake > 0 && !preference.matches ? shake * .025 * Math.sin(shakeAge * 16) : 0);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.position.set(distance * Math.sin(azimuth) * Math.cos(view.pitch),
      targetY + distance * Math.sin(view.pitch), distance * Math.cos(azimuth) * Math.cos(view.pitch));
    camera.lookAt(0, targetY, 0);
    camera.updateMatrixWorld();
    const frostAge = (now - frostedAt) / 1000;
    if (mini) {
      const frost = (frostStart + (1 - frostStart) * smoothstep(frostAge, 0, .72)) * (1 - smoothstep(frostAge, 2.8, frostDuration));
      globe.glass.material.uniforms.frost.value = frost;
      if (windingMoving && !preference.matches) globe.winder.key.rotation.z = windingAngle + tau * 2 * smoothstep(windingAge, 0, 1.17);
      let pulse = 0;
      if (windingMoving) {
        const fade = 1 - smoothstep(windingAge, windingDuration - .46, windingDuration);
        pulse = preference.matches ? .63 * smoothstep(windingAge, 0, .35) * fade
          : (.40 + .60 * Math.exp(-5 * (windingAge % windingBeat))) * fade;
      }
      globe.sky(camera, distance);
      globe.updateAurora(animationTime, view.yaw * .75, pulse);
    }
    const hover = pickHover(mini);
    root.toggleAttribute('data-cabin-target', Boolean(hover));
    const walking = (now - walkedAt) / 1000;
    const puffAge = (now - view.puffedAt) / 1000;
    const smokeMoving = smoke(animationTime, fireStrength(), puffAge, mini, preference.matches);
    footprints(walking, !mini, preference.matches);
    const porchMoving = cabin.updatePorch((now - view.knockedAt) / 1000, (now - view.openedAt) / 1000, preference.matches);
    const reducedShake = mini && preference.matches && shakeAge < 1.3;
    const snowShake = preference.matches ? Number(reducedShake) * .44 : shake;
    snow(mini ? globeSnowTime : animationTime, mini, mini ? snowShake : 0, renderer.getPixelRatio());
    const lightsMoving = cabin.updateLights(delta, hover?.target?.userData.window, preference.matches);
    const pineMoving = pineEasterEggs.update(now, mini);
    renderer.render(scene, camera);
    renderEggHints(mini, now);
    return !preference.matches || view.zoom !== target || lightsMoving || walking < 14 || smokeMoving ||
      reducedShake || pineMoving || porchMoving || (mini && (windingMoving || frostAge < frostDuration));
  }

  return { get stage() { return stage; }, zoom, render };
}
