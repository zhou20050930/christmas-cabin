import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeTreeObjects, treeParts, treePlacement } from './objects.js';

function createNeedles(onTree, needlesPerBranch) {
  let seed = 3271;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const positions = [];
  const colors = [];
  const forest = [0x1a3824, 0x24462c, 0x325535, 0x3d643e, 0x496b3b, 0x314b2d]
    .map((color) => new THREE.Color(color));
  const tipColor = new THREE.Color(0x718458);

  function triangle(a, b, c, color, shadeA, shadeB, tipMix) {
    positions.push(...a, ...b, ...c);
    colors.push(color.r * shadeA, color.g * shadeA, color.b * shadeA,
      color.r * shadeB, color.g * shadeB, color.b * shadeB,
      THREE.MathUtils.lerp(color.r, tipColor.r, tipMix),
      THREE.MathUtils.lerp(color.g, tipColor.g, tipMix),
      THREE.MathUtils.lerp(color.b, tipColor.b, tipMix));
  }

  // 每层松枝向中心收拢，枝尖分叉，松针共享一块顶点几何体。
  for (let tier = 0; tier < 27; tier += 1) {
    const height = .024 + tier * .035;
    const branches = Math.round(30 - tier * .81);
    for (let index = 0; index < branches; index += 1) {
      const angle = index / branches * Math.PI * 2 + tier * .88 + random() * .27;
      const [x, y, z] = onTree(height, angle, .91 + random() * .245);
      const radius = Math.hypot(x, z);
      const sine = Math.sin(angle);
      const cosine = Math.cos(angle);
      const depth = .17 + radius * .095;
      const color = forest[Math.floor(random() * forest.length)];
      const at = (reach, offset, rise) => [
        x * reach - sine * offset, y + rise, z * reach + cosine * offset,
      ];
      const root = at(.18, 0, .18);
      const ridge = at(.64, 0, .085);
      const tip = at(1.035, 0, -.16);
      triangle(root, at(.67, -depth, -.011), ridge, color, .41, .68, .12);
      triangle(root, ridge, at(.67, depth, -.018), color, .44, .96, .03);
      triangle(at(.45, -depth * .83, -.04), ridge, tip, color, .62, .96, .27);
      triangle(ridge, at(.45, depth * .79, -.06), tip, color, .96, .64, .24);
      for (let needle = 0; needle < 18; needle += 1) {
        const reach = .35 + random() * .6;
        const side = (needle % 2 ? 1 : -1) * (random() * .7 + .3);
        const length = .08 + random() * .13;
        const lift = (random() - .72) * .16;
        const spread = 1.03 + random() * .51;
        const tint = .22 + random() * .36;
        if (needle < needlesPerBranch) {
          triangle(at(reach, side * depth * .2, lift), at(reach + .022, side * depth * .33, lift + .012),
            at(reach + length, side * depth * spread, lift - .075), color, .49 + reach * .23, .72, tint);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshPhongMaterial({
    vertexColors: true, side: THREE.DoubleSide, shininess: 12, specular: 0x263428, emissive: 0x070d08,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = treeParts.greenery.name;
  mesh.userData = treeParts.greenery;
  return mesh;
}

function velvetShape(points) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const curve of points.slice(1)) shape.bezierCurveTo(...curve);
  return new THREE.ExtrudeGeometry(shape, { depth: .018, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: .012, bevelThickness: .012, curveSegments: 7 });
}

function makeCandyGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    [-.07, -.277], [-.07, -.13], [-.07, .02], [-.06, .158], [.006, .223], [.094, .21], [.142, .133], [.13, .08],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const steps = 56;
  const sides = 8;
  const geometry = new THREE.TubeGeometry(curve, steps, .033, sides, false);
  const tints = [];
  const ivory = new THREE.Color(0xfff2d6);
  const red = new THREE.Color(0xa22a28);
  for (let step = 0; step <= steps; step += 1) {
    for (let side = 0; side <= sides; side += 1) {
      const tint = Math.sin(step * .85 + side * Math.PI * 2 / sides) > .06 ? ivory : red;
      tints.push(tint.r, tint.g, tint.b);
    }
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  return geometry;
}

function snowflakeGeometry() {
  const path = new THREE.Shape();
  path.moveTo(-.011, -.013);
  path.lineTo(.011, -.013);
  path.lineTo(.011, .085);
  path.lineTo(.058, .126);
  path.lineTo(.074, .106);
  path.lineTo(.083, .119);
  path.lineTo(.02, .176);
  path.lineTo(.011, .216);
  path.lineTo(-.011, .216);
  path.lineTo(-.022, .174);
  path.lineTo(-.083, .119);
  path.lineTo(-.073, .106);
  path.lineTo(-.058, .126);
  path.lineTo(-.011, .085);
  const arm = new THREE.ShapeGeometry(path);
  return mergeGeometries(Array.from({ length: 6 }, (_, index) => arm.clone().rotateZ(index * Math.PI / 3)));
}

function makeBulbHalos(bulbs) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 48;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
  glow.addColorStop(0, '#fff7d2dc');
  glow.addColorStop(.21, '#ffd48d78');
  glow.addColorStop(.54, '#ff908935');
  glow.addColorStop(1, '#ff908900');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 48, 48);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(bulbs.flatMap(({ position }) => position), 3));
  const material = new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: false,
  });
  material.map.colorSpace = THREE.SRGBColorSpace;
  const halos = new THREE.Points(geometry, material);
  halos.visible = false;
  halos.renderOrder = 4;
  return halos;
}

export function addCabinDecorations(tree, onTree, lights, needlesPerBranch, hotspotConfig, bounceStrength) {
  const layer = new THREE.Group();
  layer.name = treePlacement.name + '的实体装饰';
  layer.add(createNeedles(onTree, needlesPerBranch));
  const velvet = new THREE.MeshPhongMaterial({ color: 0x9f211c, side: THREE.DoubleSide, shininess: 14, emissive: 0x1b0905 });
  const velvetEdge = new THREE.MeshPhongMaterial({ color: 0xc64d36, side: THREE.DoubleSide, shininess: 18 });
  const cap = new THREE.MeshPhongMaterial({ color: 0xe2b26b, shininess: 44 });
  const frosted = new THREE.MeshPhongMaterial({ color: 0xffe6c0, emissive: 0x282015, side: THREE.DoubleSide, shininess: 47 });
  const candyFinish = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 45, emissive: 0x17120b });
  const sphere = new THREE.SphereGeometry(.145, 16, 12);
  const crown = new THREE.CylinderGeometry(.04, .055, .038, 10);
  const hook = new THREE.TorusGeometry(.024, .007, 5, 12);
  const candy = makeCandyGeometry();
  const snowflake = snowflakeGeometry();
  const bowLoop = velvetShape([
    [0, 0], [-.024, .112, -.209, .171, -.263, .117],
    [-.288, .064, -.267, -.087, -.235, -.087],
    [-.129, -.082, -.072, -.047, 0, 0],
  ]);
  const bowTail = velvetShape([
    [-.028, .019], [-.063, -.033, -.117, -.094, -.151, -.224],
    [-.119, -.201, -.089, -.22, -.077, -.231],
    [-.055, -.138, -.016, -.081, .001, -.011],
  ]);
  const bow = mergeGeometries([1, -1].flatMap((side) => [
    bowLoop.clone().scale(side, 1, 1).rotateY(.18 * side),
    bowTail.clone().scale(side, 1, 1).translate(0, 0, -.021),
  ]));
  const bowKnot = new THREE.SphereGeometry(.058, 11, 8);
  const bulbCount = 152;
  const lightRibbon = new THREE.InstancedMesh(
    new THREE.SphereGeometry(.032, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbCount,
  );
  lightRibbon.name = treeParts.ribbon.name;
  lightRibbon.userData = treeParts.ribbon;
  lightRibbon.frustumCulled = false;
  layer.add(lightRibbon);

  const batches = new Map();
  const baubleFinishes = new Map();
  const targets = new Map();
  for (const record of makeTreeObjects(onTree)) {
    const { type, name, position, appearance } = record;
    const hanger = new THREE.Group();
    hanger.name = name;
    hanger.userData = record;
    hanger.position.set(position.x, position.y - .09, position.z);
    hanger.rotation.y = Math.atan2(position.x, position.z);
    hanger.rotation.z = appearance.angle;
    hanger.scale.setScalar(appearance.size);
    if (type === 'bauble') {
      if (!baubleFinishes.has(appearance.color)) {
        baubleFinishes.set(appearance.color, new THREE.MeshPhongMaterial({
          color: appearance.color, specular: 0xffe6bf, shininess: 77, emissive: 0x140905,
        }));
      }
      hanger.add(new THREE.Mesh(sphere, baubleFinishes.get(appearance.color)));
      const collar = new THREE.Mesh(crown, cap);
      collar.position.y = .153;
      const wire = new THREE.Mesh(hook, cap);
      wire.position.y = .189;
      hanger.add(collar, wire);
    }
    if (type === 'bow') {
      const knot = new THREE.Mesh(bowKnot, velvetEdge);
      knot.scale.set(1, 1.02, .66);
      knot.position.z = .032;
      hanger.add(new THREE.Mesh(bow, velvet), knot);
    }
    if (type === 'candy') hanger.add(new THREE.Mesh(candy, candyFinish));
    if (type === 'snowflake') hanger.add(new THREE.Mesh(snowflake, frosted));
    if (appearance.hotspot) {
      const shell = hanger.children[0];
      shell.material = shell.material.clone();
      targets.set(record.id, {
        group: hanger, size: appearance.size, material: shell.material, type,
        yaw: hanger.rotation.y, tilt: hanger.rotation.z,
        color: shell.material.color.clone(), emissive: shell.material.emissive.clone(),
        newColor: new THREE.Color(record.id.startsWith('red') ? 0x58bcb5 : 0xd981b5),
      });
      layer.add(hanger);
      continue;
    }
    hanger.updateMatrixWorld();
    for (const part of hanger.children) {
      if (!batches.has(part.material)) batches.set(part.material, { geometries: [], records: new Set() });
      const batch = batches.get(part.material);
      batch.geometries.push(part.geometry.clone().applyMatrix4(part.matrixWorld));
      batch.records.add(record);
    }
  }

  // 吊饰随整棵树一起转动，沿用原位姿并合批，减少每帧绘制调用。
  for (const [material, { geometries, records }] of batches) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.userData.objects = [...records];
    layer.add(mesh);
    for (const geometry of geometries) geometry.dispose();
  }

  const bulbs = Array.from({ length: bulbCount }, (_, index) => {
    const angle = 5.55 * Math.PI * 2 * index / (bulbCount - 1) + .36;
    const height = .024 + .956 * index / (bulbCount - 1);
    return {
      position: onTree(height, angle, 1.15), height,
      phase: Math.PI * 2 * (index % lights.groups) / lights.groups,
    };
  });
  const bounceLights = [10, 57, 117].map((index) => {
    const source = bulbs[index];
    const light = new THREE.PointLight(0xffc473, 0, 1.58, 2);
    light.position.fromArray(source.position);
    layer.add(light);
    return { light, phase: source.phase };
  });

  const materials = new Set();
  layer.traverse((item) => {
    if (item.material) materials.add(item.material);
  });
  const halos = makeBulbHalos(bulbs);
  layer.add(halos);
  tree.add(layer);
  const warm = new THREE.Color(0xffcc82);
  const colors = [0xff886d, 0xffcd76, 0xff93b9, 0xffeed2].map((color) => new THREE.Color(color));
  const bulbColor = new THREE.Color();
  const bulbTransform = new THREE.Object3D();
  const projectedBulb = new THREE.Vector3();
  const pulseRate = Math.PI * 2 / lights.period;
  const hotGlow = new THREE.Color(0xffa844);
  let previousOpacity = 1;
  for (const [index, { position, height }] of bulbs.entries()) {
    bulbTransform.position.fromArray(position);
    bulbTransform.scale.setScalar(1 - height * .28);
    bulbTransform.updateMatrix();
    lightRibbon.setMatrixAt(index, bulbTransform.matrix);
  }
  lightRibbon.instanceMatrix.needsUpdate = true;

  function update(time, scatter, now, spots, reducedMotion, treeScale) {
    const opacity = 1 - THREE.MathUtils.smoothstep(scatter, .03, .68);
    const { start, duration } = spots.get('tree-lights').state;
    const age = duration ? THREE.MathUtils.clamp((now - start) / duration, 0, 1) : 1;
    const glow = Math.min(1, age * 20, (1 - age) * 7);
    halos.visible = glow > .001;
    halos.material.opacity = .72 * glow * opacity;
    halos.material.size = Math.max(13, treeScale * .30);
    layer.visible = opacity > .018;
    for (const { light, phase } of bounceLights) {
      const pulse = .5 + .5 * Math.sin(time * pulseRate + phase);
      light.intensity = bounceStrength * (.18 + .38 * pulse) * opacity * (1 + .65 * glow);
    }
    if (!layer.visible) return;
    if (opacity !== previousOpacity) {
      for (const material of materials) {
        material.opacity = opacity;
        if (material.transparent !== (opacity < .998)) {
          material.transparent = opacity < .998;
          material.depthWrite = opacity >= .998;
        }
      }
      previousOpacity = opacity;
    }
    for (const [id, target] of targets) {
      const { group, size, material, type, yaw, tilt, color, emissive, newColor } = target;
      const state = spots.get(id).state;
      const age = state.duration ? Math.min(1, Math.max(0, (now - state.start) / state.duration)) : 1;
      const playing = age < 1;
      const hovering = state.hovered;
      group.scale.setScalar(size * (hovering && !reducedMotion ? hotspotConfig.hoverScale : 1));
      material.emissive.copy(emissive);
      if (type === 'bauble') {
        const ease = 1 - (1 - age) ** 2;
        group.rotation.y = playing ? yaw + Math.PI * 2 * ease : yaw;
        if (state.variant) material.color.copy(age >= .42 ? newColor : color);
        if (playing) material.emissive.lerp(hotGlow, Math.sin(age * Math.PI) * .42);
      } else {
        group.rotation.z = tilt + (playing ? Math.sin(age * Math.PI * 5) * (1 - age) * .54 : 0);
      }
      if (hovering) material.emissive.lerp(hotGlow, .28);
    }
    for (let index = 0; index < bulbs.length; index += 1) {
      const { phase } = bulbs[index];
      const pulse = .5 + .5 * Math.sin(time * pulseRate + phase);
      bulbColor.copy(warm).lerp(colors[index % colors.length], glow * .78)
        .multiplyScalar(THREE.MathUtils.lerp(lights.min, lights.max, pulse) * (1 + .82 * glow));
      lightRibbon.setColorAt(index, bulbColor);
    }
    lightRibbon.instanceColor.needsUpdate = true;
  }

  function lightAt(camera, viewport, pointer) {
    const desired = pointer ?? { x: viewport.groundX, y: viewport.groundY - viewport.treeScale * 3.15 };
    const radius = Math.max(10, Math.min(17, viewport.treeScale * .15));
    let bestDistance = pointer ? radius ** 2 : Infinity;
    let best;
    const stride = pointer ? 1 : 4;
    for (let index = 0; index < bulbs.length; index += stride) {
      projectedBulb.fromArray(bulbs[index].position).applyMatrix4(lightRibbon.matrixWorld);
      if (projectedBulb.z < .13) continue;
      projectedBulb.project(camera);
      const x = viewport.width * (1 + projectedBulb.x) * .5;
      const y = viewport.height * (1 - projectedBulb.y) * .5;
      if (x < 10 || x > viewport.width - 10 || y < 10 || y > viewport.height - 10) continue;
      const distance = (x - desired.x) ** 2 + (y - desired.y) ** 2;
      if (distance >= bestDistance) continue;
      bestDistance = distance;
      best = { x, y };
    }
    return best;
  }

  return { update, targets, lightAt };
}
