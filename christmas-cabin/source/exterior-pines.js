import * as THREE from 'three';

const tau = Math.PI * 2;
const { lerp, clamp, smoothstep } = THREE.MathUtils;

function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function makeDistantPine() {
  const positions = [];
  const colors = [];
  const random = randomSource(12671);
  const green = new THREE.Color(0x243b33);
  const light = new THREE.Color(0x5c786c);
  const snow = new THREE.Color(0xbbcfdf);
  function face(a, b, c, color, tip = color) {
    positions.push(...a, ...b, ...c);
    colors.push(color.r, color.g, color.b, color.r, color.g, color.b, tip.r, tip.g, tip.b);
  }
  for (let tier = 0; tier < 9; tier += 1) {
    const level = tier / 8;
    const count = tier > 5 ? 5 : 8;
    for (let i = 0; i < count; i += 1) {
      const angle = tau * i / count + tier * 1.5 + random() * .39;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const length = (.287 * (1 - level) ** .9 + .034) * (.79 + random() * .34);
      const y = .20 + level * .748 + (random() - .5) * .059;
      const point = (t, w, h) => [cos * length * t - sin * length * w,
        y + h + .056 * t * t - .03 * Math.sin(t * Math.PI), sin * length * t + cos * length * w];
      for (const sign of [-1, 1]) {
        face(point(.12, sign * .07, .008), point(.76, sign * .29, -.023), point(1.09, 0, .01), green, light);
        face(point(.18, sign * .07, .030), point(.76, 0, .033), point(.80, sign * .29, -.016), snow, green);
        for (let sprig = 0; sprig < 4; sprig += 1) {
          const reach = .26 + sprig * .15;
          face(point(reach, 0, -.009), point(reach + .14, sign * .098, -.005),
            point(reach + .26, sign * (.43 - sprig * .067), -.009), green, light);
        }
      }
    }
  }
  const pine = new THREE.BufferGeometry();
  pine.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  pine.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  pine.computeVertexNormals();
  return pine;
}

function buildPine(seed) {
  const random = randomSource(seed);
  const coordinates = [];
  const colors = [];
  const snow = [];
  const height = 13;
  const pineColors = [0x273b2d, 0x304737, 0x3f5844, 0x466253, 0x516a56].map((value) => new THREE.Color(value));
  const bark = new THREE.Color(0x443428);
  const twig = new THREE.Color(0x66513a);
  function triangle(a, b, c, base, tip = base) {
    coordinates.push(...a, ...b, ...c);
    colors.push(base.r, base.g, base.b, base.r, base.g, base.b, tip.r, tip.g, tip.b);
  }
  for (let tier = 0; tier < height; tier += 1) {
    const level = tier / (height - 1);
    const y = .173 + level * .748;
    const count = 8 - Math.floor(level * 4);
    for (let i = 0; i < count; i += 1) {
      const azimuth = tau * i / count + tier * 1.57 + random() * .39;
      const length = (.31 * (1 - level) ** .83 + .035) * (.79 + random() * .29);
      const sag = .051 * (.64 + random() * .52) * (1 - level);
      const tipRise = .035 + random() * .060;
      const branchY = y + (random() - .5) * .046;
      const sin = Math.sin(azimuth), cos = Math.cos(azimuth);
      const p = (t, lateral, vertical) => {
        const rise = (-Math.sin(t * Math.PI) * sag + t * t * tipRise) * (1 - level * .45);
        return [cos * (t * length) - sin * lateral, branchY + vertical + rise, sin * (t * length) + cos * lateral];
      };
      triangle(p(.04, -.005, .006), p(.04, .005, .006), p(.92, 0, -.006), bark, twig);
      for (let sprig = 0; sprig < 8; sprig += 1) {
        const reach = .26 + sprig * .092;
        const direction = sprig % 2 ? 1 : -1;
        const spread = direction * (1 - reach * .64) * length * (.30 + random() * .13);
        const taper = .066 * (1 - level * .55) * (.78 + random() * .25);
        triangle(p(reach - .045, 0, 0), p(reach + .025, 0, .002),
          p(reach + .18, spread, .017), bark, twig);
        for (let needle = 0; needle < 20; needle += 1) {
          const progress = (needle + .5) / 20;
          const side = needle % 2 ? -1 : 1;
          const a = reach + progress * .30;
          const b = progress * spread;
          const length = taper * (.50 + random() * .44) * (1 - progress * .59);
          const tone = pineColors[Math.floor(random() * pineColors.length)];
          triangle(p(a, b, .001), p(a + .015, b + side * .0049, .004),
            p(a + .034 + random() * .09, b + side * length, (random() - .42) * .055), tone, pineColors[4]);
        }
      }
      for (let cover = 0; cover < 4; cover += 1) {
        if (cover === 3 && random() < .47) continue;
        const reach = .31 + .17 * cover + random() * .11;
        const side = (random() - .5) * length * .35;
        snow.push({ position: p(reach, side, .013 + (1 - level) * .016),
          scale: [length * (.15 + random() * .14), (.020 + random() * .017) * (1 - level * .53),
            length * (.115 + random() * .17)], angle: -azimuth + (random() - .5) * .56,
          loose: cover >= 2 && random() > .30 });
      }
    }
  }
  const needles = new THREE.BufferGeometry();
  needles.setAttribute('position', new THREE.Float32BufferAttribute(coordinates, 3));
  needles.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  needles.computeVertexNormals();
  return { needles, snow };
}

export function makePineGrove(groups, distant) {
  const variants = [4927, 7816, 3197].map(buildPine);
  const softSnow = new THREE.SphereGeometry(1, 8, 6);
  const vertices = softSnow.attributes.position;
  for (let i = 0; i < vertices.count; i += 1) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const grain = 1 + .14 * Math.sin(x * 13 + y * 5 + z * 8) * Math.cos(z * 8.3 + x * 7);
    vertices.setXYZ(i, x * grain, y * grain, z * grain);
  }
  softSnow.computeVertexNormals();
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe7eef8, roughness: .88 });
  const needleMat = new THREE.MeshStandardMaterial({ color: 0xd9e8dc, vertexColors: true, roughness: .91, side: THREE.DoubleSide });
  const trunk = new THREE.CylinderGeometry(.010, .039, .965, 12, 4);
  trunk.translate(0, .464, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x624935, roughness: .93, flatShading: true });
  const hit = new THREE.ConeGeometry(.38, 1, 12);
  const invisible = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  const cursor = new THREE.Object3D();
  const random = randomSource(20122);
  const groupsOfTrees = groups.map(({ parent, heightAt, sites }) => {
    const trees = [];
    const picks = [];
    function register(x, z, height, detailed) {
      const y = heightAt(x, z);
      const record = { x, y, z, height, detailed, yaw: random() * tau, snowSince: -Infinity };
      trees.push(record);
      const proxy = new THREE.Mesh(hit, invisible);
      proxy.position.set(x, y + height * .48, z);
      proxy.scale.set(height * 1.18, height * 1.10, height * 1.18);
      proxy.userData.tree = record;
      parent.add(proxy);
      picks.push(proxy);
      if (!detailed) return record;
      const tree = new THREE.Group();
      tree.position.set(x, y, z);
      tree.scale.setScalar(height);
      tree.rotation.y = record.yaw;
      parent.add(tree);
      record.bend = (pitch, roll) => {
        tree.rotation.x = pitch;
        tree.rotation.z = roll;
      };
      const variant = variants[(trees.length - 1) % variants.length];
      tree.add(new THREE.Mesh(trunk, trunkMat), new THREE.Mesh(variant.needles, needleMat));
      for (const loose of [false, true]) {
        const patches = variant.snow.filter((patch) => patch.loose === loose);
        const cover = new THREE.InstancedMesh(softSnow, snowMat, patches.length);
        patches.forEach((patch, index) => {
          cursor.position.fromArray(patch.position);
          cursor.rotation.set(0, patch.angle, .10);
          cursor.scale.fromArray(patch.scale);
          cursor.updateMatrix();
          cover.setMatrixAt(index, cursor.matrix);
        });
        cover.instanceMatrix.needsUpdate = true;
        tree.add(cover);
        if (loose) {
          record.loose = cover;
          record.snowCount = patches.length;
        }
      }
      return record;
    }
    for (const [x, z, height] of sites) register(x, z, height, true);
    return { trees, picks, heightAt, register };
  });
  const outer = groupsOfTrees[0];
  for (const tree of distant) outer.register(tree.x, tree.z, tree.height, false).bend = tree.bend;
  return groupsOfTrees;
}

function makeSquirrel(form, palette) {
  const materials = Object.fromEntries(Object.entries(palette).map(([name, material]) => [name, material.clone()]));
  const { fur, back, belly, eyes, glint } = materials;
  const squirrel = new THREE.Group();
  squirrel.name = '小松鼠';
  const torso = new THREE.Group();
  squirrel.add(torso);
  function shape(parent, material, position, size, angle = 0) {
    const mesh = new THREE.Mesh(form, material);
    mesh.position.fromArray(position);
    mesh.scale.fromArray(size);
    mesh.rotation.x = angle;
    parent.add(mesh);
    return mesh;
  }
  shape(torso, fur, [0, .23, -.038], [.155, .159, .236], -.29);
  shape(torso, belly, [0, .161, .046], [.123, .091, .167], -.15);
  shape(torso, fur, [0, .307, .194], [.119, .108, .117], -.24);
  shape(torso, belly, [0, .272, .280], [.077, .063, .095]);
  shape(torso, eyes, [0, .295, .358], [.040, .028, .023]);
  for (const side of [-1, 1]) {
    shape(torso, fur, [side * .076, .423, .154], [.038, .085, .042], -.25);
    shape(torso, belly, [side * .080, .447, .173], [.016, .043, .020], -.25);
    shape(torso, eyes, [side * .089, .343, .251], [.033, .035, .031]);
    shape(torso, glint, [side * .108, .354, .269], [.008, .009, .008]);
  }
  const feet = [-1, 1].flatMap((side) => [
    shape(torso, back, [side * .102, .093, .156], [.043, .055, .106]),
    shape(torso, fur, [side * .102, .103, -.168], [.074, .076, .117]),
  ]);
  const tail = new THREE.Group();
  tail.position.set(0, .219, -.198);
  torso.add(tail);
  shape(tail, back, [0, .113, -.103], [.103, .202, .106], -.59);
  shape(tail, fur, [0, .274, -.222], [.162, .275, .159], -.39);
  shape(tail, fur, [0, .387, -.335], [.118, .177, .133], -1.03);
  shape(tail, belly, [0, .440, -.469], [.075, .089, .086], -1.03);
  squirrel.visible = false;
  return { squirrel, torso, feet, tail, materials: Object.values(materials) };
}

function makePineCone() {
  const cone = new THREE.Group();
  cone.name = '松果';
  const scale = new THREE.SphereGeometry(1, 10, 7);
  const core = new THREE.Mesh(scale, new THREE.MeshStandardMaterial({ color: 0x4e2d22, roughness: .88, alphaHash: true }));
  core.scale.set(.145, .263, .145);
  cone.add(core);
  const shades = [0x805032, 0xab673e, 0x905637].map((color) => new THREE.Color(color));
  const scales = new THREE.InstancedMesh(scale, new THREE.MeshStandardMaterial({ roughness: .83, alphaHash: true }), 38);
  const bract = new THREE.Object3D();
  let index = 0;
  for (const [row, count] of [6, 8, 8, 7, 5, 4].entries()) {
    const height = row / 5;
    const width = .77 + .30 * Math.sin(height * Math.PI) - height * .37;
    for (let i = 0; i < count; i += 1) {
      const angle = tau * (i + row * .45) / count;
      bract.position.set(Math.sin(angle) * width * .153, -.165 + height * .37, Math.cos(angle) * width * .153);
      bract.rotation.set(-.54, angle, 0, 'YXZ');
      bract.scale.set(.079 * width, .111 * width, .049 * width);
      bract.updateMatrix();
      scales.setMatrixAt(index, bract.matrix);
      scales.setColorAt(index, shades[(i + 2 * row) % shades.length]);
      index += 1;
    }
  }
  cone.add(scales);
  return cone;
}

const pickupTiming = { down: .68, reach: 1.35, grab: 1.55, turned: 1.86, root: 2.59, end: 3.38 };
const squirrelClimb = { start: 3.64, end: 4.65 };
const branchReach = .28;

export function makePineEasterEggs(scene, grove, floor, blockers, onConeReady) {
  const squirrelShape = new THREE.SphereGeometry(1, 18, 12);
  const squirrelMaterials = {
    fur: new THREE.MeshStandardMaterial({ color: 0xac4c22, roughness: .94, alphaHash: true }),
    back: new THREE.MeshStandardMaterial({ color: 0x76361d, roughness: .92, alphaHash: true }),
    belly: new THREE.MeshStandardMaterial({ color: 0xf0cd9d, roughness: .86, alphaHash: true }),
    eyes: new THREE.MeshStandardMaterial({ color: 0x21121a, roughness: .35, alphaHash: true }),
    glint: new THREE.MeshBasicMaterial({ color: 0xecebf4, alphaHash: true }),
  };
  const snowShape = new THREE.IcosahedronGeometry(1, 0);
  const snowMaterial = new THREE.MeshStandardMaterial({ color: 0xe5f0ff, roughness: .87 });
  const chunkCount = 74;
  const conePrototype = makePineCone();
  const conePickShape = new THREE.SphereGeometry(1, 10, 7);
  const conePickMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const coneLayer = new THREE.Group();
  scene.add(coneLayer);
  const freeSquirrels = [];
  const freeSnow = [];
  const freeCones = [];
  const activeTrees = new Map();
  const activePickups = new Set();
  const readyCones = new Map();
  const tmp = new THREE.Object3D();
  const screen = new THREE.Vector3();
  const dropPoint = new THREE.Vector3();
  const dropRay = new THREE.Raycaster();
  const groundRay = new THREE.Raycaster();
  const dropObstacles = [floor, ...blockers, ...grove[0].picks];

  function takeSquirrel() {
    if (freeSquirrels.length) return freeSquirrels.pop();
    const rig = makeSquirrel(squirrelShape, squirrelMaterials);
    scene.add(rig.squirrel);
    return rig;
  }

  function takeSnow() {
    if (freeSnow.length) return freeSnow.pop();
    const mesh = new THREE.InstancedMesh(snowShape, snowMaterial, chunkCount);
    mesh.name = '抖落的积雪';
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  }

  function takeCone() {
    if (freeCones.length) {
      const drop = freeCones.pop();
      for (const material of drop.materials) material.opacity = 1;
      return drop;
    }
    const cone = conePrototype.clone();
    const materials = cone.children.map((mesh) => {
      mesh.material = mesh.material.clone();
      return mesh.material;
    });
    const hit = new THREE.Mesh(conePickShape, conePickMaterial);
    hit.scale.set(.48, .42, .48);
    cone.add(hit);
    coneLayer.add(cone);
    return { cone, hit, materials };
  }

  function retireCone({ cone, hit, materials }) {
    cone.visible = false;
    delete hit.userData.pineSource;
    freeCones.push({ cone, hit, materials });
  }

  function start(tree, mini, now, reduced, camera) {
    const playing = activeTrees.get(tree);
    if (playing && now < playing.endsAt) return null;
    if (playing) finishTree(playing, true);
    const random = randomSource(Math.round(now * 100));
    const group = grove[mini ? 1 : 0];
    const fromAngle = Math.atan2(tree.z, tree.x);
    const near = group.trees.filter((other) => other !== tree && (tree.detailed ? other.detailed : true));
    const eye = camera.position;
    const viewLength = Math.hypot(eye.x, eye.z) || 1;
    const score = (other) => {
      screen.set(other.x, other.y + other.height * .25, other.z).project(camera);
      const offScreen = Math.max(0, Math.abs(screen.x) - .88, Math.abs(screen.y) - .83);
      return Math.hypot(other.x - tree.x, other.z - tree.z) + 22 * offScreen -
        .34 * (other.x * eye.x + other.z * eye.z) / viewLength;
    };
    near.sort((left, right) => score(left) - score(right));
    const destination = near[0];
    const isSquirrel = Boolean(destination) && Math.random() < .5;
    const endAngle = destination ? Math.atan2(destination.z, destination.x) : fromAngle;
    let turn = endAngle - fromAngle;
    if (turn > Math.PI) turn -= tau;
    if (turn < -Math.PI) turn += tau;
    const facing = Math.atan2(eye.z - tree.z, eye.x - tree.x);
    const action = { tree, mini, now, endsAt: now + (isSquirrel ? squirrelClimb.end * 1000 : 2450),
      reduced, ground: group.heightAt };
    if (isSquirrel) {
      const branchFacing = Math.atan2(eye.z - destination.z, eye.x - destination.x);
      Object.assign(action, { rig: takeSquirrel(), destination, fromAngle, turn, facing, branchFacing, camera });
    } else {
      action.snow = takeSnow();
      action.chunks = Array.from({ length: chunkCount }, () => ({
        angle: tau * random(), radial: .056 + random() * .22, level: .32 + random() * .52,
        size: .035 + random() ** 2 * .106, delay: random() * .49, throw: .36 + random() * 1.16,
      }));
      tree.snowSince = now;
    }
    activeTrees.set(tree, action);
    return isSquirrel;
  }

  function placeCone(tree, camera, ground) {
    const inFront = Math.atan2(camera.position.z - tree.z, camera.position.x - tree.x);
    const occupied = [...readyCones.values(), ...activePickups];
    let reachable;
    let fallback;
    for (const distance of [2.45, 3.18]) {
      for (const turn of [0, -.62, .62, -.99, .99, -1.56, 1.56, Math.PI]) {
        const angle = inFront + turn;
        const dx = Math.cos(angle), dz = Math.sin(angle);
        const x = tree.x + distance * dx;
        const z = tree.z + distance * dz;
        if (occupied.some((other) => Math.hypot(x - other.x, z - other.z) < .88)) continue;
        const y = ground(x, z);
        const spot = { tree, x, y, z, ground };
        fallback ??= spot;
        const rootX = tree.x + dx * .24, rootZ = tree.z + dz * .24;
        groundRay.ray.origin.set(rootX, ground(rootX, rootZ) + .33, rootZ);
        groundRay.ray.direction.set(x - rootX, y + .33 - groundRay.ray.origin.y, z - rootZ);
        groundRay.far = groundRay.ray.direction.length();
        groundRay.ray.direction.normalize();
        if (groundRay.intersectObjects(blockers, false).length) continue;
        reachable ??= spot;
        dropPoint.set(x, y + .24, z);
        screen.copy(dropPoint).project(camera);
        if (Math.abs(screen.x) > .93 || Math.abs(screen.y) > .88 || Math.abs(screen.z) > 1) continue;
        dropRay.ray.origin.copy(camera.position);
        dropRay.ray.direction.subVectors(dropPoint, camera.position).normalize();
        dropRay.far = camera.position.distanceTo(dropPoint) - .18;
        if (!dropRay.intersectObjects(dropObstacles, false).length) return spot;
      }
    }
    return reachable ?? fallback;
  }

  function finishTree(action, completed) {
    activeTrees.delete(action.tree);
    action.tree.bend?.(0, 0);
    if (!action.rig) {
      action.snow.visible = false;
      freeSnow.push(action.snow);
      return;
    }
    action.rig.squirrel.visible = false;
    freeSquirrels.push(action.rig);
    if (!completed || action.mini) return;
    const old = readyCones.get(action.tree);
    if (old) {
      readyCones.delete(action.tree);
      retireCone(old);
    }
    const spot = placeCone(action.destination, action.camera, action.ground);
    if (!spot) return;
    const drop = { ...spot, ...takeCone() };
    drop.hit.userData.pineSource = action.tree;
    drop.cone.position.set(drop.x, drop.y + .22, drop.z);
    drop.cone.rotation.set(0, .51, .41);
    drop.cone.visible = true;
    drop.cone.updateWorldMatrix(true, true);
    readyCones.set(action.tree, drop);
    onConeReady();
  }

  function collect(hit, now, reduced) {
    const source = hit.userData.pineSource;
    const drop = readyCones.get(source);
    if (drop?.hit !== hit) return false;
    readyCones.delete(source);
    activePickups.add({ ...drop, rig: takeSquirrel(), now, reduced });
    return true;
  }

  function drawPickup(pickup, age) {
    const { tree, x, z, cone, ground, reduced, rig } = pickup;
    const { squirrel, torso, feet, tail } = rig;
    const { down, reach, grab, turned, root, end } = pickupTiming;
    const heading = Math.atan2(x - tree.x, z - tree.z);
    const directionX = Math.sin(heading), directionZ = Math.cos(heading);
    const runOut = smoothstep(age, down, reach);
    const runBack = smoothstep(age, turned, root);
    const along = runOut * (1 - runBack);
    const downFromBranch = 1 - smoothstep(age, 0, down);
    const upTrunk = smoothstep(age, root, end);
    const elevation = (downFromBranch + upTrunk) * tree.height * .64;
    const turn = smoothstep(age, grab, turned);
    // Stay near the canopy edge while fading, then tuck in among the branches.
    const trunkOffset = lerp(.24, tree.height * branchReach, runBack * (1 - upTrunk ** 3));
    const px = lerp(tree.x + directionX * trunkOffset, x - directionX * .27, along);
    const pz = lerp(tree.z + directionZ * trunkOffset, z - directionZ * .27, along);
    const stride = 4 * (runOut * (1 - runOut) + runBack * (1 - runBack));
    const hop = reduced ? 0 : Math.abs(Math.sin(age * 25)) * .095 * stride;
    squirrel.visible = true;
    squirrel.scale.setScalar(1.13);
    squirrel.position.set(px, ground(px, pz) + .02 + hop + elevation, pz);
    squirrel.rotation.y = heading + turn * Math.PI;
    const opacity = 1 - upTrunk;
    for (const material of rig.materials) material.opacity = opacity;
    for (const material of pickup.materials) material.opacity = opacity;
    const lean = smoothstep(age, reach - .10, grab) * (1 - smoothstep(age, grab, turned));
    torso.rotation.x = .48 * (1 - smoothstep(age, down - .16, down)) - .81 * smoothstep(age, root, root + .18) + .32 * lean;
    tail.rotation.x = reduced ? 0 : Math.sin(age * 15) * .17;
    for (const [index, foot] of feet.entries()) {
      foot.rotation.x = reduced ? 0 : Math.sin(age * 31 + index * 2.2) * (.25 + .36 * stride);
    }
    if (age >= grab) {
      cone.position.copy(squirrel.position);
      cone.position.x += .27 * Math.sin(squirrel.rotation.y);
      cone.position.y += .23;
      cone.position.z += .27 * Math.cos(squirrel.rotation.y);
      cone.rotation.set(.16, squirrel.rotation.y, .49);
    }
  }

  function drawTreeAction(action, age) {
    const { tree, mini, destination, ground, rig, snow } = action;
    if (tree.bend && !action.reduced) {
      const sway = Math.sin(age * 19) * Math.exp(-age * 2.15) * (rig ? .035 : .20);
      tree.bend(sway * .43, sway);
    }
    if (snow) {
      snow.visible = true;
      for (const [i, flake] of action.chunks.entries()) {
        const fall = Math.max(0, age - flake.delay);
        const reach = tree.height * flake.radial + fall * flake.throw;
        const x = tree.x + Math.cos(flake.angle) * reach;
        const z = tree.z + Math.sin(flake.angle) * reach;
        const startY = tree.y + flake.level * tree.height;
        const floor = ground(x, z);
        const high = Math.max(floor + .035, startY - fall * fall * 4.45);
        const fade = 1 - smoothstep(fall, 1.25, 2.04);
        const size = flake.size * fade * (mini ? .82 : 1);
        tmp.position.set(x, action.reduced ? Math.max(floor, startY - .86) : high, z);
        tmp.rotation.set(fall * 3 + flake.angle, fall * 5, fall * 2);
        tmp.scale.set(size, size * .72, size * .85);
        tmp.updateMatrix();
        snow.setMatrixAt(i, tmp.matrix);
      }
      snow.instanceMatrix.needsUpdate = true;
      return;
    }

    const { squirrel, torso, tail, feet } = rig;
    squirrel.visible = true;
    const delta = mini ? .78 : 1;
    squirrel.scale.setScalar(delta * 1.13);
    const run = clamp((age - .8) / (squirrelClimb.start - .8), 0, 1);
    const climb = smoothstep(age, squirrelClimb.start, squirrelClimb.end);
    for (const material of rig.materials) material.opacity = 1 - climb;
    const angle = action.fromAngle + action.turn * run;
    const distance = lerp(Math.hypot(tree.x, tree.z), Math.hypot(destination.x, destination.z), run);
    let x = Math.cos(angle) * distance;
    let z = Math.sin(angle) * distance;
    if (age < .8) {
      x = tree.x + Math.cos(action.facing) * (.18 + age * .66) * delta;
      z = tree.z + Math.sin(action.facing) * (.18 + age * .66) * delta;
    } else {
      const land = .708 * delta * (1 - run) ** 3;
      const edge = destination.height * branchReach * smoothstep(run, .72, 1) * (1 - climb ** 3);
      x += Math.cos(action.facing) * land + Math.cos(action.branchFacing) * edge;
      z += Math.sin(action.facing) * land + Math.sin(action.branchFacing) * edge;
    }
    let y = ground(x, z) + .014;
    if (age < .8) y += tree.height * .52 * (1 - (age / .8) ** 2);
    else if (run < 1) y += Math.abs(Math.sin(age * 19)) * .12 * delta;
    else y += climb * destination.height * .72;
    squirrel.position.set(x, y, z);
    squirrel.rotation.y = age < .8 ? Math.PI / 2 - action.facing : -angle + (action.turn < 0 ? Math.PI : 0);
    torso.rotation.x = age < .8 ? Math.sin(age * 4) * .59 : run >= 1 ? -.78 : 0;
    tail.rotation.x = Math.sin(age * 17) * .26;
    feet.forEach((foot, index) => { foot.rotation.x = Math.sin(age * 27 + index * 2.2) * (run < 1 ? .57 : .29); });
  }

  function update(now, mini) {
    let snowSettling = false;
    for (const tree of grove[mini ? 1 : 0].trees) {
      if (!tree.loose) continue;
      const age = (now - tree.snowSince) / 1000;
      if (age <= .22 || age > 28) tree.loose.count = tree.snowCount;
      else if (age < 2) tree.loose.count = Math.round(tree.snowCount * (1 - .86 * smoothstep(age, .22, .93)));
      else tree.loose.count = Math.round(tree.snowCount * (.14 + .86 * smoothstep(age, 19, 28)));
      snowSettling ||= age < 28;
    }
    coneLayer.visible = !mini;
    for (const action of activeTrees.values()) {
      const sameScene = action.mini === mini;
      if (!sameScene || now >= action.endsAt) finishTree(action, sameScene);
      else drawTreeAction(action, Math.max(0, (now - action.now) / 1000));
    }
    for (const pickup of activePickups) {
      const age = Math.max(0, (now - pickup.now) / 1000);
      if (!mini && age < pickupTiming.end) {
        drawPickup(pickup, age);
      } else {
        pickup.rig.squirrel.visible = false;
        freeSquirrels.push(pickup.rig);
        retireCone(pickup);
        activePickups.delete(pickup);
      }
    }
    return snowSettling || activeTrees.size > 0 || activePickups.size > 0;
  }
  return { start, collect, update, get coneHits() { return Array.from(readyCones.values(), ({ hit }) => hit); } };
}
