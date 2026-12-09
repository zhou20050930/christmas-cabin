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

function makeSnow(scene) {
  const random = seededRandom(7129);
  const count = 670;
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const flakes = Array.from({ length: count }, (_, i) => {
    sizes[i] = .62 + random() * 1.28;
    return { angle: random() * tau, radius: Math.sqrt(random()), time: random(), speed: .072 + random() * .12 };
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { dpr: { value: 1 } },
    vertexShader: `
      attribute float size;
      uniform float dpr;
      varying float alpha;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp(size * 37.0 / max(7.0, -eye.z), 1.0, 5.0) * dpr;
        alpha = .37 + size * .25;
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

  return (time, mini, shaking, dpr) => {
    geometry.setDrawRange(0, mini ? 490 : count);
    material.uniforms.dpr.value = dpr;
    for (let i = 0; i < (mini ? 490 : count); i += 1) {
      const flake = flakes[i];
      const wrapped = ((time * flake.speed + flake.time) % 1 + 1) % 1;
      const angle = flake.angle + time * .025 + shaking * flake.radius;
      const burst = mini && i < 250 ? shaking * (1.15 + 2.8 * flake.radius) : 0;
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
    cloud.addColorStop(0, '#dce5f3b5');
    cloud.addColorStop(.46, '#b2c4df5d');
    cloud.addColorStop(1, '#9cabcf00');
    ctx.fillStyle = cloud;
    ctx.fillRect(0, 0, 64, 64);
  });
  const burstMap = glowTexture(128, (ctx) => {
    const lobes = [[63, 66, 57], [44, 58, 38], [76, 43, 41], [83, 77, 35], [46, 84, 29]];
    lobes.forEach(([x, y, radius], index) => {
      const cloud = ctx.createRadialGradient(x - 4, y - 5, 3, x, y, radius);
      cloud.addColorStop(0, index === 0 ? '#eff5ffc9' : '#f7f8ffa1');
      cloud.addColorStop(.44, index === 0 ? '#c8d5ed92' : '#ccd8ed63');
      cloud.addColorStop(1, '#a5b6d500');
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
  const warm = new THREE.Color(0xffe0bc);
  const cool = new THREE.Color(0xe2edff);
  return (time, strength, burstAge, globe, reduced) => {
    const fireLit = strength > .005;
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
    const burstPlaying = fireLit && !globe && burstAge >= 0 && burstAge < burstDuration;
    for (const [index, puff] of burst.entries()) {
      const seconds = burstAge - index * interval;
      const age = seconds / travelTime;
      puff.visible = burstPlaying && age >= 0 && age < 1;
      if (!puff.visible) continue;
      const spread = reduced ? .13 + index * .046 : age;
      const billow = Math.sin(index * 2.40) * spread;
      const diameter = .78 + 2.4 * Math.sqrt(spread);
      puff.scale.set(diameter * (1 + billow * .18), diameter * .88, 1);
      puff.position.set(mouth.x + spread ** 1.23 * 3.17 + billow * .86,
        mouth.y + .15 + 2.21 * spread ** .74 + billow * .31, mouth.z + Math.cos(index * 2.40) * spread * .74);
      puff.material.rotation = index * 1.31 + spread * .49;
      puff.material.color.copy(warm).lerp(cool, smoothstep(spread, .03, .46));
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

export function mountExterior({ root, canvas, renderer, preference, roomView, viewport, effects, playSound, schedule, renderRoom, onSwitch }) {
  const navigation = document.querySelector('#cabin-scene-nav');
  const nearer = document.querySelector('#cabin-scene-nearer');
  const farther = document.querySelector('#cabin-scene-farther');
  const current = document.querySelector('#cabin-scene-name');
  const controls = document.querySelector('#cabin-scene-instructions');
  const announcement = document.querySelector('#cabin-outdoor-hint');
  const dissolve = makeSceneDissolve(canvas);
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const outside = { yaw: .28, pitch: .17, zoom: 1.13, target: 1.13 };
  const crystal = { yaw: .18, pitch: .105, zoom: 1.08, target: 1.08 };
  let world;
  let stage = 0;
  let transitioning = false;
  let overflow = 0;
  let lastWheel = -Infinity;
  let movedAt = -Infinity;
  let lastOutside = 0;
  let animationTime = 1.6;
  let stirredAt = -Infinity;
  let walkedAt = -Infinity;
  let puffedAt = -Infinity;
  let knockedAt = -Infinity;
  let woundAt = -Infinity;
  let windingAngle = 0;
  let pointerDown;
  let hintTimer;

  function updateNav() {
    const instructions = ['滚轮缩小可到屋外', '拖动绕看 · 可敲门，也可点窗户、松树、烟囱和门前雪地',
      '点球面扬雪 · 点松树找彩蛋 · 转动底座钥匙上弦'];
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

  function setCursor(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(pointer, world.camera);
  }

  function click(event) {
    setCursor(event);
    const now = performance.now();
    const mini = stage === 2;
    const treePicks = world.landscape.pineGroves[mini ? 1 : 0].picks;
    const pineEggs = world.pineEasterEggs;
    const picks = [...world.cabin.picks, ...treePicks];
    if (!mini) picks.push(...pineEggs.coneHits);
    const target = ray.intersectObjects(picks, false)[0]?.object;
    if (target?.userData.pineSource) {
      if (pineEggs.collect(target, now, preference.matches)) tell('小松鼠探出头，准备把松果抱回树上。');
      return;
    }
    if (target?.userData.tree) {
      const squirrel = pineEggs.start(target.userData.tree, mini, now, preference.matches, world.camera);
      if (squirrel !== null) tell(squirrel ? '小松鼠掉了下来，正往另一棵松树跑。' : '松枝晃了晃，抖落一阵积雪。');
      return;
    }
    if (stage === 2) {
      if (ray.intersectObject(world.globe.glass, false).length) {
        stirredAt = now;
        tell('球里的雪扬起来了。');
      }
      return;
    }
    if (target?.userData.action === 'knock') {
      if (now - knockedAt >= 3150) {
        knockedAt = now;
        tell('门里响起一声铃，门廊灯亮了。');
        playSound([84, 79], .16, .33);
      }
    } else if (target?.userData.action === 'window') {
      const light = target.userData.window;
      light.lit = !light.lit;
      tell(light.lit ? '窗灯亮了。' : '窗灯熄了。');
    } else if (target?.userData.action === 'smoke') {
      if (effects.fireLeft + effects.fireRight > .03) {
        puffedAt = now;
        tell('烟囱冒出了一团暖烟。');
      } else tell('屋里的炉火已经熄了。');
    } else if (!target) {
      const pass = ray.intersectObject(world.landscape.floor, false)[0]?.point;
      if (pass && pass.z > 5.4 && pass.z < 13.1 && Math.abs(pass.x - pathCenter(pass.z)) < 2.45) {
        walkedAt = now;
        tell('门前的雪地上出现了新脚印。');
      }
    }
  }

  function wind() {
    const now = performance.now();
    if (now - woundAt < windingDuration * 1000) return;
    windingAngle = world.globe.winder.key.rotation.z % tau;
    woundAt = now;
    tell('八音盒上了弦，极光随着旋律亮起来。');
    playSound(windingNotes, windingBeat);
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (!stage || transitioning || pointerDown || event.button !== 0) return;
    setCursor(event);
    const winding = stage === 2 && ray.intersectObject(world.globe.winder.hit, false).length > 0;
    pointerDown = { id: event.pointerId, x: event.clientX, y: event.clientY, movement: 0, winding };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!stage || !pointerDown || pointerDown.id !== event.pointerId) return;
    const deltaX = event.clientX - pointerDown.x;
    const deltaY = event.clientY - pointerDown.y;
    pointerDown.x = event.clientX;
    pointerDown.y = event.clientY;
    pointerDown.movement += Math.hypot(deltaX, deltaY);
    if (pointerDown.winding) {
      if (woundAt === -Infinity && !preference.matches) {
        const key = world.globe.winder.key;
        key.rotation.z = (key.rotation.z + deltaX * .067 + deltaY * .035) % tau;
        schedule();
      }
      return;
    }
    if (pointerDown.movement < 5) return;
    const view = stage === 1 ? outside : crystal;
    view.yaw -= deltaX * .0084;
    view.pitch = clamp(view.pitch + deltaY * .0066, .055, stage === 1 ? 1.25 : .84);
    root.setAttribute('data-cabin-dragging', '');
    schedule();
  });
  function release(event) {
    if (!pointerDown || event.pointerId !== pointerDown.id) return;
    const tapped = pointerDown.movement < 6 && event.type === 'pointerup';
    const winding = pointerDown.winding;
    pointerDown = undefined;
    root.removeAttribute('data-cabin-dragging');
    if (stage && !transitioning && event.type === 'pointerup') {
      if (stage === 2 && winding) wind();
      else if (tapped && !winding) click(event);
    }
    schedule();
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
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
    const shakeAge = (now - stirredAt) / 1000;
    const shake = shakeAge >= 0 && shakeAge < 5.0 ? Math.min(shakeAge * 7, 1) * Math.exp(-shakeAge * .74) : 0;
    const azimuth = view.yaw + (mini && shake > 0 && !preference.matches ? shake * .025 * Math.sin(shakeAge * 16) : 0);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.position.set(distance * Math.sin(azimuth) * Math.cos(view.pitch),
      targetY + distance * Math.sin(view.pitch), distance * Math.cos(azimuth) * Math.cos(view.pitch));
    camera.lookAt(0, targetY, 0);
    camera.updateMatrixWorld();
    const strength = (effects.fireLeft + effects.fireRight) / 2;
    const walking = (now - walkedAt) / 1000;
    const puffAge = Math.max(0, (now - puffedAt) / 1000);
    const smokeMoving = smoke(animationTime, strength, puffAge, mini, preference.matches);
    footprints(walking, !mini, preference.matches);
    const porchMoving = cabin.updatePorch(mini ? Infinity : (now - knockedAt) / 1000, preference.matches);
    const reducedShake = mini && preference.matches && shakeAge < 1.3;
    snow(animationTime, mini, preference.matches ? Number(reducedShake) * .44 : shake, renderer.getPixelRatio());
    const windingAge = (now - woundAt) / 1000;
    const windingMoving = windingAge >= 0 && windingAge < windingDuration;
    if (windingAge >= windingDuration) woundAt = -Infinity;
    if (mini) {
      if (windingMoving && !preference.matches) globe.winder.key.rotation.z = windingAngle + tau * 2 * smoothstep(windingAge, 0, 1.17);
      let pulse = 0;
      if (windingMoving) {
        const fade = 1 - smoothstep(windingAge, windingDuration - .46, windingDuration);
        pulse = preference.matches ? .63 * smoothstep(windingAge, 0, .35) * fade
          : (.40 + .60 * Math.exp(-5 * (windingAge % windingBeat))) * fade;
      }
      for (const ribbon of globe.aurora) {
        ribbon.rotation.y = view.yaw * .75;
        ribbon.material.uniforms.time.value = animationTime;
        ribbon.material.uniforms.pulse.value = pulse;
      }
    }
    const lightsMoving = cabin.updateLights(preference.matches ? 1 : delta);
    const pineMoving = pineEasterEggs.update(now, mini);
    renderer.render(scene, camera);
    return !preference.matches || view.zoom !== target || lightsMoving || walking < 14 || smokeMoving ||
      reducedShake || pineMoving || porchMoving || (mini && windingMoving);
  }

  return { get stage() { return stage; }, zoom, render };
}
