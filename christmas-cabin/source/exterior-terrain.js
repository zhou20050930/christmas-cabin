import * as THREE from 'three';

const { smoothstep, lerp } = THREE.MathUtils;
const tau = Math.PI * 2;

function hash(x, y) {
  let seed = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
  seed = Math.imul(seed ^ (seed >>> 13), 1274126177);
  return ((seed ^ (seed >>> 16)) >>> 0) / 4294967295;
}

function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z);
  const u = smoothstep(x - i, 0, 1), v = smoothstep(z - j, 0, 1);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) - .5;
}

function drift(x, z, cx, cz, width, length, angle) {
  const dx = x - cx, dz = z - cz;
  const across = (Math.cos(angle) * dx + Math.sin(angle) * dz) / width;
  const along = (Math.cos(angle) * dz - Math.sin(angle) * dx) / length;
  return Math.exp(-(across ** 2 + along ** 2));
}

export const pathCenter = (z) => {
  const t = Math.max(0, z - 5.42);
  return t * .23 + (1 - Math.cos(t * .42)) * .43;
};

function pathInfluence(x, z) {
  return smoothstep(z, 5.36, 6.28) * (1 - smoothstep(Math.abs(x - pathCenter(z)), .29, 1.35));
}

function houseEdge(x, z) {
  const wall = Math.max(Math.abs(x) - 4.68, Math.abs(z) - 3.35);
  const porch = Math.max(Math.abs(x) - 3.08, Math.abs(z - 4.46) - .93);
  return Math.min(wall, porch);
}

export function terrainHeight(x, z) {
  const distance = Math.hypot(x, z);
  const away = smoothstep(houseEdge(x, z), .13, 1.65);
  const rolling = noise(x * .063 - 1.2, z * .063) * 2.45 + noise(x * .16, z * .16 - 4) * .79;
  const grains = noise(x * .46 + .4, z * .43) * .11 + noise(x * .90, z * 1.03 - 2) * .035;
  const banks = .72 * drift(x, z, -7.2, 6.8, 3.3, 5.7, -.45) +
    .73 * drift(x, z, 7.0, 4.9, 3.1, 4.3, .50) +
    .69 * drift(x, z, -3.1, 9.28, 3.1, 1.7, .31) +
    .76 * drift(x, z, 6.12, 9.43, 3.26, 2.08, -.62) +
    .46 * drift(x, z, -4.7, -6.1, 4.0, 2.6, .2) +
    .53 * drift(x, z, 9.0, -6.6, 4.9, 3.1, -.51);
  const far = smoothstep(distance, 13, 35) * (.93 + noise(x * .029 + 2.6, z * .037) * 5.3);
  const height = rolling * smoothstep(distance, 5.2, 18) + grains + banks + far;
  const trail = pathInfluence(x, z);
  return -.028 + away * lerp(height, height * .32 - .092 + grains * .27, trail);
}

export function miniatureHeight(x, z) {
  const away = smoothstep(houseEdge(x, z), .075, 1.30);
  const edge = smoothstep(Math.hypot(x, z), 4.2, 7.15);
  const shape = noise(x * .44, z * .41) * .13 +
    .23 * drift(x, z, -5.51, 2.4, 1.35, 2.86, -.5) + .29 * drift(x, z, 5.48, .6, 1.65, 2.35, .63);
  return .05 + away * (.07 + edge * .23 + shape);
}

export function makeTerrain() {
  const size = 140;
  const grid = new THREE.PlaneGeometry(size, size, 152, 152);
  grid.rotateX(-Math.PI / 2);
  const positions = grid.attributes.position;
  const colors = [];
  const snow = new THREE.Color(0xd2ddec);
  const packed = new THREE.Color(0xbfcce0);
  const shade = new THREE.Color();
  for (let i = 0; i < positions.count; i += 1) {
    const rawX = positions.getX(i), rawZ = positions.getZ(i);
    const x = Math.sign(rawX) * (Math.abs(rawX) / 70) ** 1.58 * 70;
    const z = Math.sign(rawZ) * (Math.abs(rawZ) / 70) ** 1.58 * 70;
    positions.setXYZ(i, x, terrainHeight(x, z), z);
    const hue = 1 + .11 * noise(x * .34, z * .37 - 3) + .10 * noise(x * .086, z * .095);
    shade.copy(snow).lerp(packed, .62 * pathInfluence(x, z)).multiplyScalar(hue);
    colors.push(shade.r, shade.g, shade.b);
    grid.attributes.uv.setXY(i, (x + 70) / 140, (z + 70) / 140);
  }
  grid.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  grid.computeVertexNormals();
  return grid;
}

export function makeMiniSnow() {
  const segments = 94;
  const rings = 23;
  const positions = [0, miniatureHeight(0, 0), 0];
  const index = [];
  for (let ring = 1; ring <= rings + 1; ring += 1) {
    const radius = Math.min(ring / rings, 1) * 7.27;
    for (let step = 0; step < segments; step += 1) {
      const angle = step * tau / segments;
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      positions.push(x, ring <= rings ? miniatureHeight(x, z) : -.16, z);
      const a = 1 + (ring - 1) * segments + step;
      const b = 1 + (ring - 1) * segments + (step + 1) % segments;
      if (ring === 1) index.push(0, b, a);
      else index.push(a, a - segments, b, b, a - segments, b - segments);
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setIndex(index);
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  mesh.computeVertexNormals();
  return mesh;
}

export function addYardDetails(outer, miniature) {
  const rockGeometry = new THREE.SphereGeometry(1, 13, 9);
  const vertices = rockGeometry.attributes.position;
  for (let i = 0; i < vertices.count; i += 1) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const scale = 1 + .23 * Math.sin(x * 8 + z * 6) * Math.cos(y * 6 - z * 4);
    vertices.setXYZ(i, x * scale, y * scale, z * scale);
  }
  rockGeometry.computeVertexNormals();
  const granite = new THREE.MeshStandardMaterial({ color: 0x777e84, roughness: .97 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe7eeff, roughness: .91 });
  const bark = new THREE.MeshStandardMaterial({ color: 0x493227, roughness: .93 });
  const split = new THREE.MeshStandardMaterial({ color: 0x9a734e, roughness: .86 });
  const shrubby = new THREE.MeshStandardMaterial({ color: 0x685443, roughness: .95 });
  const blade = new THREE.CylinderGeometry(.018, .035, 1, 5);
  const log = new THREE.CylinderGeometry(.5,.53,1,11,1);
  const snowCap = new THREE.SphereGeometry(1, 12, 8);
  const axis = new THREE.Vector3(0, 1, 0);

  function stick(group, geom, material, a, b, size) {
    const mesh = new THREE.Mesh(geom, material);
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    mesh.position.copy(start).lerp(end, .5);
    mesh.quaternion.setFromUnitVectors(axis, end.sub(start).normalize());
    mesh.scale.set(size, start.distanceTo(new THREE.Vector3(...b)), size);
    group.add(mesh);
  }

  function rock(group, fn, x, z, size, seed) {
    const y = fn(x, z);
    const stone = new THREE.Mesh(rockGeometry, granite);
    stone.scale.set(size, size * .47, size * .66);
    stone.position.set(x, y + size * .14, z);
    stone.rotation.set(.16 * Math.sin(seed), seed * 2.4, .14 * Math.cos(seed));
    const cap = new THREE.Mesh(rockGeometry, white);
    cap.scale.set(size * .87, size * .24, size * .57);
    cap.position.copy(stone.position);
    cap.position.y += size * .31;
    cap.rotation.copy(stone.rotation);
    group.add(stone, cap);
  }

  function twig(group, fn, x, z, size, seed) {
    const y = fn(x, z);
    const base = [x, y, z];
    for (let i = 0; i < 6; i += 1) {
      const angle = i * 2.39 + seed;
      const tip = [x + Math.sin(angle) * size * .47, y + size * (.44 + hash(seed + i, 3) * .65),
        z + Math.cos(angle) * size * .47];
      stick(group, blade, shrubby, base, tip, size * .69);
      const fork = tip.map((coordinate, j) => lerp(base[j], coordinate, .55));
      stick(group, blade, bark, fork, [tip[0] + Math.sin(angle + 1) * size * .22, tip[1] + size * .12, tip[2]], size * .37);
    }
  }

  const stones = [[-5.3, 3.9, .52], [-4.02, 5.47, .31], [4.06, 5.37, .44], [5.82, 2.69, .59],
    [6.8, -.33, .82], [-5.9, -3.2, .54], [4.8, -4.68, .69]];
  stones.forEach(([x, z, size], i) => {
    rock(outer, terrainHeight, x, z, size, i);
    if (Math.hypot(x, z) < 6.65) rock(miniature, miniatureHeight, x, z, size * .85, i);
  });
  for (let i = 0; i < 23; i += 1) {
    const angle = i * 2.39996, radius = 6.15 + hash(i, 2) * 9.8;
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    if (pathInfluence(x, z) > .20) continue;
    twig(outer, terrainHeight, x, z, .45 + hash(i, 3) * .50, i);
    if (i % 3 === 0) rock(outer, terrainHeight, x + .47, z + .37, .25 + hash(i, 5) * .45, i + 19);
    if (radius < 6.86) twig(miniature, miniatureHeight, x, z, .39, i);
  }

  // Split firewood under the eave and a short fence set into the drift.
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 6 - row; column += 1) {
      const x = 5.16 + row * .036, y = terrainHeight(x, -2.02) + .16 + row * .26;
      const z = -2.43 + column * .274 + row * .13;
      stick(outer, log, bark, [x - .36, y, z], [x + .42, y, z], .249);
      stick(outer, log, split, [x + .412, y, z], [x + .433, y, z], .209);
    }
  }
  const fence = [[-7.95, 4.37], [-7.17, 5.62], [-6.32, 6.87], [-5.43, 7.98]];
  for (const [i, [x, z]] of fence.entries()) {
    const y = terrainHeight(x, z);
    stick(outer, log, bark, [x, y - .06, z], [x + .03, y + .95, z], .15);
    const powder = new THREE.Mesh(snowCap, white);
    powder.scale.set(.095, .048, .11);
    powder.position.set(x + .03, y + .95, z);
    outer.add(powder);
    if (!i) continue;
    const [px, pz] = fence[i - 1];
    const py = terrainHeight(px, pz);
    for (const h of [.31, .62]) stick(outer, log, bark, [px, py + h, pz], [x, y + h, z], .104);
  }
}
