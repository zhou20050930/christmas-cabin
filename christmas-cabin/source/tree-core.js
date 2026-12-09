import * as THREE from 'three';
import { makePhotoDisplay } from '../../christmas-tree/src/photos.js';

// 沿用第 5 版的粒子、金色丝带、照片挂件与手势散开路径。
const { PI, sin, cos, pow, sqrt, min, max } = Math;
const turn = PI * 2;
let seed = 1202;

function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

const between = (low, high) => low + (high - low) * random();
const choose = (items) => items[Math.floor(random() * items.length)];
const golds = [0xffce79, 0xffeab2, 0xf3b455, 0xffe2a1];
const greens = [0x0c7353, 0x128259, 0x1a9b65, 0x41d696, 0x195c43];
const reds = [0xab1e35, 0xd12e43, 0xf44a4d, 0x8e2236];

function radiusAt(height, angle) {
  const edge = 0.93 + 0.10 * cos(height * turn * 5.4 + 0.75) + 0.05 * cos(angle * 5 + height * 12);
  return (0.065 + 2.78 * pow(1 - height, 0.94)) * edge;
}

function onTree(height, angle, spread) {
  const radius = radiusAt(height, angle) * spread;
  return [radius * cos(angle), 0.63 + height * 5.47, radius * sin(angle)];
}

const scatterShader = `
  attribute vec3 aScatterTarget;
  uniform float uScatter;
  uniform float uScatterWidth;

  vec3 scatterPosition(vec3 home) {
    vec3 destination = aScatterTarget;
    destination.xz *= uScatterWidth;
    vec3 travel = destination - home;
    float arc = sin(uScatter * 3.141593) * 0.13;
    return mix(home, destination, uScatter) + vec3(-travel.z, abs(travel.y) * 0.32, travel.x) * arc;
  }
`;

function makeScatterTargets() {
  let state = 94817;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const targets = new WeakMap();
  return (position) => {
    if (!targets.has(position)) {
      const [x, y, z] = position;
      const angle = Math.atan2(z, x) + (next() - 0.5) * 2;
      const reach = 0.38 + sqrt(next()) * 5.94;
      const elevation = Math.tanh(((y - 2.80) * 0.46 + (next() - 0.5) * 5.15) / 2.45);
      const radius = reach * sqrt(1 - 0.94 * elevation * elevation);
      targets.set(position, [cos(angle) * radius, 3.25 + 2.94 * elevation, sin(angle) * radius]);
    }
    return targets.get(position);
  };
}

function ornaments(shape, placements, uniforms, scatterTargets) {
  const material = new THREE.MeshPhongMaterial({
    color: 0xffffff,
    shininess: 24,
    specular: 0x71522f,
    emissive: 0x120c05,
  });
  const targets = placements.flatMap(({ position }) => scatterTargets(position));
  shape.setAttribute('aScatterTarget', new THREE.InstancedBufferAttribute(new Float32Array(targets), 3));
  const replacement = new THREE.InstancedBufferAttribute(new Float32Array(placements.length), 1);
  replacement.setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('aPhotoReplacement', replacement);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uScatter = uniforms.uScatter;
    shader.uniforms.uScatterWidth = uniforms.uScatterWidth;
    const projectVertex = THREE.ShaderChunk.project_vertex.replace(
      'mvPosition = modelViewMatrix * mvPosition;',
      'mvPosition.xyz += scatterPosition(instanceMatrix[3].xyz) - instanceMatrix[3].xyz;\n' +
      'mvPosition = modelViewMatrix * mvPosition;',
    );
    shader.vertexShader = `attribute float aPhotoReplacement;\n${scatterShader}` + shader.vertexShader.replace('#include <project_vertex>',
      `${projectVertex}\nif (aPhotoReplacement > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
  };
  const mesh = new THREE.InstancedMesh(shape, material, placements.length);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  placements.forEach(({ position, size, tint }, index) => {
    dummy.position.fromArray(position);
    dummy.scale.setScalar(size);
    dummy.rotation.set(between(0, PI), between(0, PI), between(0, PI));
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    mesh.setColorAt(index, color.setHex(tint));
  });

  return mesh;
}

function lightPoints(points, uniforms, scatterTargets) {
  const positions = [];
  const colors = [];
  const styles = [];
  const color = new THREE.Color();

  for (const { position, tint, size, power, flare = 0 } of points) {
    positions.push(...position);
    colors.push(...color.setHex(tint));
    styles.push(size, power, flare, between(0, turn));
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('aStyle', new THREE.Float32BufferAttribute(styles, 4));
  if (scatterTargets) {
    const targets = points.flatMap(({ position }) => scatterTargets(position));
    geometry.setAttribute('aScatterTarget', new THREE.Float32BufferAttribute(targets, 3));
  }
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime;
      uniform float uScale;
      uniform float uDpr;
      uniform float uLightRate;
      uniform float uParticlePulse;
      attribute vec3 aColor;
      attribute vec4 aStyle;
      varying vec3 vColor;
      varying vec3 vStyle;
      ${scatterTargets ? scatterShader : ''}

      void main() {
        float pulse = 0.5 + 0.5 * sin(uTime * uLightRate * (0.9 + 0.04 * aStyle.w) + aStyle.w * 7.4);
        vColor = aColor;
        vStyle = vec3(aStyle.y, aStyle.z, 1.0 - uParticlePulse * (1.0 - pulse));
        vec3 particle = position;
        float glowBoost = 1.0;
        ${scatterTargets ? 'particle = scatterPosition(position); glowBoost += 0.38 * sin(uScatter * 3.141593);' : ''}
        gl_Position = projectionMatrix * modelViewMatrix * vec4(particle, 1.0);
        gl_PointSize = max(1.5, aStyle.x * uScale * uDpr * (0.85 + 0.18 * pulse) * glowBoost);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying vec3 vStyle;

      void main() {
        vec2 p = 2.0 * gl_PointCoord - 1.0;
        float radius = dot(p, p);
        float core = exp(-radius * 28.0);
        float halo = exp(-radius * 5.2) * 0.31;
        float cross = exp(-abs(p.x) * 32.0 - abs(p.y) * 3.5)
                    + exp(-abs(p.y) * 32.0 - abs(p.x) * 3.5);
        float opacity = (core + halo + 0.48 * vStyle.y * cross) * vStyle.x * vStyle.z;
        opacity *= 1.0 - smoothstep(0.60, 1.0, radius);
        gl_FragColor = vec4(mix(vColor, vec3(1.0, 0.87, 0.67), core * 0.45), opacity);
        #include <colorspace_fragment>
      }
    `,
  });

  const lights = new THREE.Points(geometry, material);
  lights.frustumCulled = !scatterTargets;
  lights.renderOrder = 2;
  return lights;
}

function shuffleParticles(items, state) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const swap = Math.floor(state / 4294967296 * (index + 1));
    [items[index], items[swap]] = [items[swap], items[index]];
  }
}

function makeSparkles(uniforms, softwareRenderer, config, scatterTargets) {
  const { brightness, sweepGain } = config;
  const count = softwareRenderer ? config.softwareCount : config.count;
  const starCount = softwareRenderer ? config.softwareStarCount : config.starCount;
  const accentCount = (softwareRenderer ? config.softwareAccentCount : config.accentCount) ?? 0;
  const points = Array.from({ length: count + accentCount }, (_, index) => {
    if (index >= count) {
      const step = index - count;
      const height = .07 + .85 * (step + random()) / accentCount;
      const position = onTree(height, .52 + step * 2.39996, between(1.13, 1.33));
      return { position, target: scatterTargets(position), style: [between(0, turn), between(.74, 1.30), 2] };
    }
    const height = .025 + .94 * (index + random()) / count;
    const position = onTree(height, index * 2.39996, between(1.06, 1.42));
    const star = Math.floor(index * starCount / count) !== Math.floor((index + 1) * starCount / count);
    return { position, target: scatterTargets(position), style: [between(0, turn), between(.55, 1.35), star ? 1 : 0] };
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(({ position }) => position), 3));
  geometry.setAttribute('aScatterTarget', new THREE.Float32BufferAttribute(points.flatMap(({ target }) => target), 3));
  geometry.setAttribute('aSpark', new THREE.Float32BufferAttribute(points.flatMap(({ style }) => style), 3));
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uSparkleBrightness: { value: brightness }, uSweepGain: { value: sweepGain } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime;
      uniform float uScale;
      uniform float uDpr;
      uniform float uSweep;
      uniform float uSweepGain;
      uniform float uSparkleBrightness;
      attribute vec3 aSpark;
      varying vec3 vSpark;
      ${scatterShader}
      void main() {
        vec3 p = scatterPosition(position);
        float height = (p.y - .35) / 5.9;
        float band = pow(max(0.0, 1.0 - abs(height - uSweep) * 6.4), 1.7);
        float accent = step(1.5, aSpark.z);
        float wave = .5 + .5 * sin(uTime * (2.0 + aSpark.y * mix(2.8, 1.5, accent)) + aSpark.x * 3.0);
        float twinkle = pow(wave, mix(5.0, 7.0, accent));
        float envelope = mix(.14 + .59 * twinkle, .075 + .94 * twinkle, accent);
        vSpark = vec3((envelope + 1.14 * band * uSweepGain) * uSparkleBrightness, aSpark.z, aSpark.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        float diameter = mix(.035 + .124 * min(aSpark.z, 1.0), .275, accent);
        gl_PointSize = clamp(uScale * uDpr * diameter * aSpark.y *
          (.83 + .21 * twinkle + .75 * band * sqrt(uSweepGain)), 1.1, 33.0);
      }
    `,
    fragmentShader: `
      varying vec3 vSpark;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float c = cos(vSpark.z), s = sin(vSpark.z);
        vec2 axes = abs(mat2(c, s, -s, c) * p);
        float d = length(p);
        float core = exp(-d * d * 21.0);
        float rays = exp(-axes.x * 22.0 - axes.y * 2.8) + exp(-axes.y * 22.0 - axes.x * 2.8);
        float accent = step(1.5, vSpark.y);
        float tips = 1.0 - smoothstep(.82, 1.03, pow(axes.x, .55) + pow(axes.y, .55));
        float shape = mix(rays * min(vSpark.y, 1.0) * .75, .88 * tips, accent);
        float alpha = (core + exp(-d * d * 5.0) * .18 + shape) *
          (1.0 - smoothstep(.63, 1.0, d)) * vSpark.x;
        vec3 gold = mix(vec3(1.0, .58, .16), vec3(1.0, .96, .77), core * .72 + .18);
        vec3 glint = mix(vec3(1.0, .81, .49), vec3(.89, .95, 1.0), step(.70, fract(vSpark.z * 1.49)));
        gl_FragColor = vec4(mix(gold, mix(glint, vec3(1.0), core * .78), accent), alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Points(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  const projected = new THREE.Vector3();
  function pickSpread(x, y, width, height, camera) {
    const spread = uniforms.uScatter.value;
    const opening = uniforms.uScatterWidth.value;
    const arc = Math.sin(spread * Math.PI) * .13;
    const radiusX = 24 / width;
    const radiusY = 24 / height;
    return points.some(({ position: [px, py, pz], target: [tx, ty, tz] }) => {
      const dx = tx * opening - px, dy = ty - py, dz = tz * opening - pz;
      projected.set(px + dx * spread - dz * arc, py + dy * spread + Math.abs(dy) * .32 * arc,
        pz + dz * spread + dx * arc).applyMatrix4(mesh.matrixWorld).project(camera);
      return Math.abs(projected.x - x) < radiusX && Math.abs(projected.y - y) < radiusY;
    });
  }
  return { mesh, pickSpread };
}

function makeTree(uniforms, softwareRenderer, sparkleConfig) {
  const tree = new THREE.Group();
  const balls = [];
  const cubes = [];
  const lights = [];

  for (let i = 0; i < 2800; i += 1) {
    const height = pow(random(), 1.45);
    const angle = between(0, turn);
    const position = onTree(height, angle, 0.55 + 0.51 * pow(random(), 0.32));
    position[1] += between(-0.055, 0.055);
    const tint = choose(greens);
    const size = between(0.018, 0.068) * (1 - 0.45 * height);
    const pieces = random() < 0.36 ? cubes : balls;
    pieces.push({ position, size, tint });

    if (i % 3 === 0) {
      lights.push({ position, tint, size: between(0.037, 0.106), power: between(0.30, 0.73) });
    }
  }

  for (let i = 0; i < 310; i += 1) {
    const height = 0.02 + 0.96 * pow(random(), 1.26);
    const position = onTree(height, between(0, turn), between(0.76, 1.08));
    const palette = i % 5 < 2 ? reds : i % 5 < 4 ? golds : greens;
    const tint = choose(palette);
    const size = between(0.033, 0.111) * (1 - 0.48 * height);
    const pieces = i % 4 === 0 ? cubes : balls;
    pieces.push({ position, size, tint });
    lights.push({ position, tint, size: size * 4.25, power: 0.82, flare: i % 15 === 0 ? 0.55 : 0 });
  }

  // Keep the ribbon smooth over the irregular edges of the branches.
  for (let i = 0; i < 670; i += 1) {
    const t = i / 669;
    const height = 0.025 + 0.96 * t;
    const angle = turn * 5.65 * t + 0.28;
    const radius = 0.11 + 2.82 * pow(1 - height, 1.05);
    const position = [radius * cos(angle), 0.59 + 5.48 * height, radius * sin(angle)];
    position[1] += 0.055 * sin(angle * 1.05) + between(-0.022, 0.022);
    const tint = choose(golds);
    const accent = i % 31 === 0;
    const size = between(0.012, 0.034) * (1 - 0.35 * t);
    balls.push({ position, tint, size });
    lights.push({ position, tint, size: accent ? 0.39 : size * 5.8, power: accent ? 1.32 : 0.90, flare: accent ? 0.92 : 0 });
  }

  for (let i = 0; i < 170; i += 1) {
    const height = pow(random(), 1.7);
    const position = onTree(height, between(0, turn), between(1.05, 1.44));
    lights.push({ position, tint: choose(golds), size: between(0.045, 0.14), power: between(0.23, 0.72) });
  }

  const scatterTargets = makeScatterTargets();
  // Keep the scatter path attached to each particle as the visible count changes.
  for (const layer of [balls, cubes, lights]) {
    for (const { position } of layer) scatterTargets(position);
    shuffleParticles(layer, layer.length);
  }
  const sphere = softwareRenderer ? new THREE.SphereGeometry(1, 5, 3) : new THREE.SphereGeometry(1, 7, 5);
  const spheres = ornaments(sphere, balls, uniforms, scatterTargets);
  const boxes = ornaments(new THREE.BoxGeometry(1.5, 1.5, 1.5), cubes, uniforms, scatterTargets);
  const glows = lightPoints(lights, uniforms, scatterTargets);
  const sparkles = makeSparkles(uniforms, softwareRenderer, sparkleConfig, scatterTargets);
  tree.add(spheres, boxes, glows, sparkles.mesh);

  function setDensity(ratio) {
    spheres.count = Math.round(balls.length * ratio);
    boxes.count = Math.round(cubes.length * ratio);
    glows.geometry.setDrawRange(0, Math.round(lights.length * ratio));
  }

  return { tree, setDensity, sparkles, photos: makePhotoDisplay(tree, [[spheres, balls], [boxes, cubes]], onTree, scatterTargets, uniforms) };
}

function makeStar(uniforms, config) {
  const star = new THREE.Group();
  const vertices = [];
  const colors = [];
  const outline = Array.from({ length: 10 }, (_, index) => {
    const angle = PI / 2 + index * turn / 10;
    const radius = index % 2 === 0 ? 0.53 : 0.233;
    return [cos(angle) * radius, sin(angle) * radius, 0];
  });

  outline.forEach((point, index) => {
    const next = outline[(index + 1) % outline.length];
    const tip = new THREE.Color(index % 2 === 0 ? 0xe8b759 : 0xb07630);
    const center = new THREE.Color(index % 2 === 0 ? 0xffe8ad : 0xffd391);
    vertices.push(0, 0, 0.055, ...point, ...next);
    colors.push(...center, ...tip, ...tip);
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  star.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true })));

  const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.85, 3.85), new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uStarRate: { value: turn / config.period },
      uStarGlow: { value: config.glowIntensity },
      uStarPulse: { value: config.pulse },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uStarRate;
      uniform float uStarGlow;
      uniform float uStarPulse;
      varying vec2 vUv;
      void main() {
        vec2 p = abs((vUv - 0.5) * 2.0);
        float d = length(p);
        float aureole = exp(-d * d * 13.0) * 0.17 + exp(-d * d * 175.0) * 0.78;
        float rays = exp(-p.x * 105.0 - p.y * 4.3) + exp(-p.y * 120.0 - p.x * 6.0);
        float pulse = uStarGlow * (1.0 + uStarPulse * sin(uTime * uStarRate));
        gl_FragColor = vec4(1.0, 0.58, 0.18, (aureole + rays * 0.62) * pulse * (1.0 - smoothstep(0.58, 1.0, d)));
        #include <colorspace_fragment>
      }
    `,
  }));
  glow.position.z = 0.08;
  glow.renderOrder = 3;
  star.add(glow);
  return star;
}

export { onTree, makeTree, makeStar };
