import * as THREE from 'three';
import cabinReference from './cabin-exterior-reference.webp';

const halfTurn = Math.PI;
const box = new THREE.BoxGeometry();
const cylinder = new THREE.CylinderGeometry(.5, .5, 1, 14);
const endGrain = new THREE.CylinderGeometry(.5, .5, 1, 18);
const pane = new THREE.PlaneGeometry();

function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (paint) paint(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { context, texture };
}

function referenceTextures(refresh) {
  const samples = {
    wood: [241, 888, 109, 22, '#80614f'],
    stone: [241, 930, 205, 32, '#8c8880'],
    chimney: [203, 108, 37, 59, '#8e908e'],
    snow: [1542, 761, 142, 106, '#efeff0'],
  };
  const reference = new Image();
  const maps = {};
  reference.addEventListener('load', () => {
    for (const [name, [x, y, width, height]] of Object.entries(samples)) {
      const { context, texture } = maps[name];
      context.drawImage(reference, x, y, width, height, 0, 0, 256, 128);
      texture.needsUpdate = true;
    }
    refresh();
  }, { once: true });
  for (const [name, sample] of Object.entries(samples)) {
    maps[name] = canvasTexture(256, 128, (ctx) => {
      ctx.fillStyle = sample[4];
      ctx.fillRect(0, 0, 256, 128);
    });
    maps[name].texture.anisotropy = 4;
  }
  reference.src = cabinReference;
  return maps;
}

function batchSolids(group) {
  const byGeometry = new Map();
  const cursor = new THREE.Object3D();
  function add(geometry, material, position, scale, rotation = [0, 0, 0]) {
    if (!byGeometry.has(geometry)) byGeometry.set(geometry, new Map());
    const byMaterial = byGeometry.get(geometry);
    if (!byMaterial.has(material)) byMaterial.set(material, []);
    cursor.position.fromArray(position);
    cursor.scale.fromArray(scale);
    cursor.rotation.set(...rotation);
    cursor.updateMatrix();
    byMaterial.get(material).push(cursor.matrix.clone());
  }
  function finish() {
    for (const [geometry, byMaterial] of byGeometry) {
      for (const [material, matrices] of byMaterial) {
        const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
        matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
        mesh.instanceMatrix.needsUpdate = true;
        group.add(mesh);
      }
    }
  }
  return { add, finish };
}

function lightMap() {
  return canvasTexture(96, 96, (ctx) => {
    const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    gradient.addColorStop(0, 'rgba(255,200,118,.96)');
    gradient.addColorStop(.35, 'rgba(255,162,78,.46)');
    gradient.addColorStop(1, 'rgba(255,162,78,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
  }).texture;
}

function snowCap(length, depth) {
  const geometry = new THREE.PlaneGeometry(length, depth, 20, 20);
  geometry.rotateX(-halfTurn / 2);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    positions.setXYZ(i, x + .027 * Math.sin(z * 14.3), .04 * Math.cos(x * 5 - z * 2) +
      .018 * Math.sin(z * 10 + x * 6) + .012 * Math.cos(x * 13 + z * 15), z + .048 * Math.sin(x * 16));
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function makeExteriorCabin(requestFrame) {
  const group = new THREE.Group();
  group.name = '雪夜木屋';
  const { add, finish } = batchSolids(group);
  const maps = referenceTextures(requestFrame);
  const wood = [0xcf9b72, 0xbe8c67, 0xb07c58, 0xd2a071].map((color) =>
    new THREE.MeshStandardMaterial({ color, map: maps.wood.texture, roughness: .87 }));
  const beam = new THREE.MeshStandardMaterial({ color: 0xae7953, map: maps.wood.texture, roughness: .91 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x956444, map: maps.wood.texture, roughness: .75 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xcbd0d7, map: maps.stone.texture, roughness: .96 });
  const masonry = new THREE.MeshStandardMaterial({ color: 0xc9cdd2, map: maps.chimney.texture, roughness: .96 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2020, roughness: .87 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc79249, metalness: .56, roughness: .33 });
  const roofSnow = new THREE.MeshStandardMaterial({ color: 0xe4efff, map: maps.snow.texture, roughness: .79, side: THREE.DoubleSide });
  const wreathMat = new THREE.MeshStandardMaterial({ color: 0x285344, roughness: .94 });
  const red = new THREE.MeshStandardMaterial({ color: 0x9f2c39, roughness: .6 });
  const picks = [];
  const windows = [];
  const glow = lightMap();
  const litGlass = canvasTexture(80, 80, (ctx) => {
    const gradient = ctx.createRadialGradient(46, 57, 5, 37, 44, 60);
    gradient.addColorStop(0, '#fff0cd');
    gradient.addColorStop(.42, '#d2ac7c');
    gradient.addColorStop(.83, '#846443');
    gradient.addColorStop(1, '#4b392f');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 80, 80);
  }).texture;
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const glassColor = new THREE.Color(0x22273a);
  const warmColor = new THREE.Color(0xffbf6e);
  const glassGlow = new THREE.Color(0xffa43a);
  const wallWidth = 9.15;
  const wallDepth = 6.55;
  const frontZ = wallDepth * .5;
  const halfWidth = wallWidth * .5;

  function solidHit(name, position, size) {
    const object = new THREE.Mesh(box, invisible);
    object.position.fromArray(position);
    object.scale.fromArray(size);
    object.userData.action = name;
    group.add(object);
    picks.push(object);
    return object;
  }

  function plank(material, position, size, angle = 0) {
    add(box, material, position, size, [0, 0, angle]);
  }

  function addWindow(id, side, offset, y, width, height, lit = false) {
    const windowGroup = new THREE.Group();
    const edges = [frontZ, halfWidth, frontZ, halfWidth];
    const angle = side * halfTurn / 2;
    windowGroup.rotation.y = angle;
    windowGroup.position.set(Math.cos(angle) * offset + Math.sin(angle) * (edges[side] + .15), y,
      -Math.sin(angle) * offset + Math.cos(angle) * (edges[side] + .15));
    group.add(windowGroup);
    const parts = batchSolids(windowGroup);
    parts.add(box, dark, [0, 0, .019], [width + .14, height + .14, .11]);
    for (const x of [-width / 2, width / 2]) parts.add(box, trim, [x, 0, .15], [.12, height + .15, .16]);
    for (const py of [-height / 2, height / 2]) parts.add(box, trim, [0, py, .15], [width + .14, .12, .16]);
    parts.add(box, beam, [0, -height / 2 - .07, .19], [width + .30, .085, .30]);
    const columns = width > 1.30 ? 3 : 2;
    for (let i = 1; i < columns; i += 1) parts.add(box, trim, [(i / columns - .5) * width, 0, .135], [.053, height, .094]);
    parts.add(box, trim, [0, height * .035, .136], [width, .06, .095]);
    parts.finish();
    const glass = new THREE.MeshStandardMaterial({ color: glassColor, emissive: glassGlow, emissiveMap: litGlass, emissiveIntensity: 0,
      roughness: .26, metalness: .17 });
    const glazed = new THREE.Mesh(pane, glass);
    glazed.position.z = .105;
    glazed.scale.set(width, height, 1);
    windowGroup.add(glazed);
    const halo = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0 }));
    halo.scale.set(width * 2.2, height * 2.25, 1);
    halo.position.z = .23;
    windowGroup.add(halo);
    const groundLight = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0 }));
    groundLight.rotation.x = -halfTurn / 2;
    groundLight.position.set(0, .085 - y, 1.04);
    groundLight.scale.set(1.8 + width, 2.55, 1);
    windowGroup.add(groundLight);
    const hit = new THREE.Mesh(pane, invisible);
    hit.position.z = .26;
    hit.scale.set(width + .22, height + .19, 1);
    windowGroup.add(hit);
    hit.userData.action = 'window';
    hit.userData.window = { id, lit, level: Number(lit), hover: 0, glass, halo, groundLight };
    windows.push(hit.userData.window);
    picks.push(hit);
  }

  for (const side of [-1, 1]) {
    plank(stone, [0, .29, side * frontZ], [wallWidth + .02, .55, .30]);
    plank(stone, [side * halfWidth, .29, 0], [.30, .55, wallDepth + .12]);
    for (let row = 0; row < 10; row += 1) {
      const y = .62 + row * .256;
      const face = wood[(row + Number(side > 0)) % wood.length];
      add(cylinder, face, [0, y, side * frontZ], [.282, wallWidth + .39, .264], [0, 0, halfTurn / 2]);
      add(cylinder, face, [side * halfWidth, y, 0], [.282, wallDepth + .36, .263], [halfTurn / 2, 0, 0]);
      for (const cap of [-1, 1]) {
        add(endGrain, wood[(row + 2) % wood.length], [cap * (halfWidth + .206), y, side * frontZ],
          [.224, .028, .221], [0, 0, halfTurn / 2]);
        add(endGrain, wood[(row + 2) % wood.length], [side * halfWidth, y, cap * (frontZ + .186)],
          [.224, .028, .221], [halfTurn / 2, 0, 0]);
      }
    }
  }
  for (const z of [-frontZ - .028, frontZ + .028]) {
    for (let row = 0; row < 8; row += 1) {
      const y = 3.07 + row * .277;
      const span = wallWidth * (1 - (y - 3.00) / 2.46);
      plank(wood[row % wood.length], [0, y, z], [span, .278, .26]);
    }
    plank(beam, [0, 3.10, z + Math.sign(z) * .18], [wallWidth + .13, .24, .17]);
  }

  function roof(centerZ, width, depth, eave, ridge) {
    const run = width / 2;
    const slope = Math.atan2(ridge - eave, run);
    const span = Math.hypot(run, ridge - eave);
    const snow = snowCap(span + .11, depth + .12);
    for (const side of [-1, 1]) {
      const y = (eave + ridge) / 2;
      const roll = -side * slope;
      plank(beam, [side * run / 2, y, centerZ], [span, .24, depth], roll);
      solidHit('solid', [side * run / 2, y + .07, centerZ], [span, .31, depth]).rotation.z = roll;
      const snowSurface = new THREE.Mesh(snow, roofSnow);
      snowSurface.position.set(side * run / 2, y + .25, centerZ);
      snowSurface.rotation.z = roll;
      group.add(snowSurface);
      add(cylinder, roofSnow, [side * (run - .026), eave + .15, centerZ], [.19, depth - .055, .21], [halfTurn / 2, 0, 0]);
      for (const edge of [-1, 1]) {
        plank(beam, [side * run / 2, y - .12, centerZ + edge * (depth / 2 + .025)],
          [span + .12, .22, .17], roll);
      }
    }
    add(cylinder, roofSnow, [0, ridge + .20, centerZ], [.21, depth - .22, .24], [halfTurn / 2, 0, 0]);
  }

  roof(0, 10.2, 7.34, 2.97, 5.48);
  roof(frontZ + .80, 6.56, 2.73, 2.82, 4.92);
  const porchZ = frontZ + 1.60;
  for (const side of [-1, 1]) {
    const x = side * 2.72;
    plank(stone, [x, .29, porchZ], [.67, .57, .68]);
    plank(beam, [x, 1.68, porchZ], [.24, 2.27, .27]);
    plank(beam, [x - side * .23, 2.57, porchZ], [.15, .74, .16], -side * .56);
    plank(beam, [x - side * 1.36, .46, porchZ - .64], [2.7, .12, .20]);
  }
  plank(beam, [0, 2.81, porchZ], [5.73, .24, .26]);
  plank(stone, [0, .21, porchZ - .32], [5.87, .40, 1.58]);
  for (let step = 0; step < 3; step += 1) {
    plank(stone, [0, .068 + step * .103, porchZ + .71 - step * .28], [1.99, .135 + step * .205, .46]);
    plank(roofSnow, [0, .14 + step * .204, porchZ + .75 - step * .28], [2, .024, .20]);
  }
  plank(dark, [0, 1.4, frontZ + .182], [1.28, 2.0, .18]);
  const hingeX = -.56;
  const door = new THREE.Group();
  door.position.set(hingeX, 0, frontZ + .29);
  const doorParts = batchSolids(door);
  for (let i = 0; i < 7; i += 1) {
    doorParts.add(box, wood[i % wood.length], [(i - 3) * .158 - hingeX, 1.4, 0], [.152, 1.93, .07]);
  }
  for (const x of [-.64, .64]) plank(trim, [x, 1.4, frontZ + .28], [.14, 2.13, .19]);
  plank(trim, [0, 2.45, frontZ + .28], [1.4, .14, .19]);
  doorParts.add(box, beam, [-hingeX, 1.37, .063], [.105, 1.16, .034], [0, 0, -.81]);
  const knocker = new THREE.Group();
  knocker.position.set(.34 - hingeX, 1.52, .094);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.075, .016, 9, 22), brass);
  ring.position.y = -.075;
  knocker.add(ring);
  door.add(knocker);
  doorParts.add(endGrain, brass, [.34 - hingeX, 1.52, .099], [.123, .032, .10], [halfTurn / 2, 0, 0]);
  solidHit('knock', [0, 1.43, frontZ + .36], [1.14, 1.99, .13]);

  const seam = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ color: 0xffc97a }));
  seam.position.set(.55, 1.40, frontZ + .335);
  seam.scale.set(.026, 1.89, 1);
  const opening = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ color: 0xffce8b, transparent: true }));
  opening.position.set(.35, 1.40, frontZ + .278);
  opening.scale.set(.46, 1.92, 1);
  const sillGlow = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ map: glow, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending }));
  sillGlow.position.set(0, .424, frontZ + .78);
  sillGlow.rotation.x = -halfTurn / 2;
  sillGlow.scale.set(2.26, 1.94, 1);
  const lampX = -.94;
  const lampZ = frontZ + .46;
  const lampY = 2.35;
  const lampGlass = new THREE.MeshStandardMaterial({ color: 0x746258, emissive: 0xffac48, emissiveIntensity: 0, roughness: .36 });
  plank(dark, [lampX, lampY + .11, lampZ - .18], [.078, .058, .37]);
  plank(lampGlass, [lampX, lampY, lampZ], [.235, .259, .176]);
  for (const x of [-.106, .106]) plank(dark, [lampX + x, lampY, lampZ + .078], [.025, .27, .034]);
  plank(dark, [lampX, lampY - .125, lampZ], [.272, .044, .218]);
  add(new THREE.ConeGeometry(1, 1, 4), dark, [lampX, lampY + .15, lampZ], [.198, .11, .172], [0, halfTurn / 4, 0]);
  const lampHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending }));
  lampHalo.position.set(lampX, lampY, lampZ + .13);
  lampHalo.scale.set(1.48, 1.52, 1);
  const porchLight = new THREE.PointLight(0xffad59, 0, 5.5);
  porchLight.position.set(lampX, lampY - .08, lampZ + .32);
  seam.visible = opening.visible = sillGlow.visible = lampHalo.visible = false;
  group.add(door, seam, opening, sillGlow, lampHalo, porchLight);

  const wreath = new THREE.Mesh(new THREE.TorusGeometry(.224, .071, 7, 22), wreathMat);
  wreath.position.set(-hingeX, 1.91, .101);
  door.add(wreath);
  const berry = new THREE.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 7; i += 1) {
    const a = i * 2.39;
    doorParts.add(berry, red, [.219 * Math.cos(a) - hingeX, 1.91 + .219 * Math.sin(a), .17], [.030, .03, .027]);
  }
  doorParts.finish();

  const chimney = new THREE.Vector3(-2.43, 5.96, -.75);
  plank(masonry, [chimney.x, 4.97, chimney.z], [.76, 1.93, .70]);
  plank(masonry, [chimney.x, 5.93, chimney.z], [.91, .20, .84]);
  plank(dark, [chimney.x, 6.04, chimney.z], [.48, .03, .43]);
  for (const x of [-.36, .36]) plank(roofSnow, [chimney.x + x, 6.06, chimney.z], [.22, .071, .87]);
  solidHit('solid', [0, 1.68, 0], [wallWidth + .12, 3.38, wallDepth + .11]);
  solidHit('smoke', [chimney.x, 5.45, chimney.z], [1.01, 1.35, .95]);

  addWindow('front-porch-left', 0, -1.64, 1.74, .88, .96);
  addWindow('front-porch-right', 0, 1.62, 1.72, 1.37, 1.26, true);
  addWindow('front-outer-left', 0, -3.74, 1.70, .69, .82);
  addWindow('front-outer-right', 0, 3.73, 1.70, .68, .82, true);
  addWindow('front-attic', 0, 0, 4.19, .60, .68);
  addWindow('back-wide', 2, -.84, 1.83, 1.62, .98, true);
  addWindow('back-small', 2, 2.45, 1.78, .72, .84);
  addWindow('back-attic', 2, 0, 4.15, .58, .64);
  for (const side of [1, 3]) {
    for (let i = 0; i < 3; i += 1) addWindow('side-' + side + '-' + i, side, (i - 1) * 1.95, 1.79,
      i === 1 ? 1.02 : .78, .88, i === 1 && side === 1);
  }
  finish();

  function updateLights(delta, hovered, reduced) {
    let settling = false;
    for (const light of windows) {
      const target = Number(light.lit);
      if (light.level !== target) {
        light.level = reduced ? target : THREE.MathUtils.damp(light.level, target, 12, delta);
        if (Math.abs(light.level - target) < .013) light.level = target;
        settling ||= light.level !== target;
      }
      const hoverTarget = Number(light === hovered);
      if (light.hover !== hoverTarget) {
        light.hover = THREE.MathUtils.damp(light.hover, hoverTarget, hoverTarget ? 17 : 6, delta);
        if (Math.abs(light.hover - hoverTarget) < .012) light.hover = hoverTarget;
        settling ||= light.hover !== hoverTarget;
      }
      light.glass.color.copy(glassColor).lerp(warmColor, light.level + (1 - light.level) * .23 * light.hover);
      light.glass.emissiveIntensity = 1.36 * light.level + .32 * light.hover;
      light.halo.material.opacity = .23 * light.level + .09 * light.hover;
      light.groundLight.material.opacity = .45 * light.level;
      light.groundLight.visible = light.level > .001;
      light.halo.visible = light.groundLight.visible || light.hover > .001;
    }
    return settling;
  }

  function updatePorch(age, openAge, reduced) {
    const active = age >= 0 && age < 3.15;
    const doorActive = openAge >= 0 && openAge < 4.1;
    const { smoothstep } = THREE.MathUtils;
    const light = active ? smoothstep(age, .30, .65) * (1 - smoothstep(age, 2.28, 3.15)) : 0;
    const gap = doorActive ? smoothstep(openAge, .15, .58) * (1 - smoothstep(openAge, 3.45, 4.1)) : 0;
    const swing = reduced ? Number(doorActive) : gap;
    door.rotation.y = -.38 * swing;
    knocker.rotation.x = active && !reduced ? -.49 * Math.abs(Math.sin(age * 19)) * (1 - smoothstep(age, .04, .37)) : 0;
    porchLight.intensity = light * 16;
    lampGlass.emissiveIntensity = light * 2.6;
    seam.visible = light > 0 && swing < .025;
    opening.visible = gap > 0;
    opening.material.opacity = Math.min(1, gap * 2.5);
    lampHalo.visible = light > 0;
    sillGlow.visible = light > 0 || gap > 0;
    sillGlow.scale.set(2.26 + gap * .63, 1.94 + gap * .87, 1);
    sillGlow.material.opacity = Math.max(light * .69, gap * .90);
    lampHalo.material.opacity = light * .57;
    return active || doorActive;
  }

  return { group, chimney, picks, updateLights, updatePorch };
}
