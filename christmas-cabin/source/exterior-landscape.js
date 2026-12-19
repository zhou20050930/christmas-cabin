import { makeGlobeSky } from './globe-sky.js';
import * as THREE from 'three';
import skyReference from './cabin-night-sky.webp';
import { addYardDetails, makeMiniSnow, makeTerrain, miniatureHeight, terrainHeight } from './exterior-terrain.js';
import { makePineGrove, makeDistantPine } from './exterior-pines.js';

export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const tau = 2 * Math.PI;
const auroraPalettes = [
  { name: '薄荷蓝', colors: [0x51fbc8, 0x76ccff, 0xb496fa] },
  { name: '玫瑰紫', colors: [0xfcb1ff, 0xec79e8, 0x8a89ff] },
  { name: '暖金色', colors: [0xffdb7e, 0xff9d58, 0xef738d] },
];

export function glowTexture(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function makeLandscape(scene, requestFrame) {
  const outer = new THREE.Group();
  const miniature = new THREE.Group();
  const texture = glowTexture(128, (ctx) => {
    const random = seededRandom(92070);
    const image = ctx.createImageData(128, 128);
    for (let i = 0; i < image.data.length; i += 4) {
      const shade = 226 + Math.floor(random() * 29);
      image.data[i] = image.data[i + 1] = image.data[i + 2] = shade;
      image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(44, 44);
  const floor = new THREE.Mesh(makeTerrain(), new THREE.MeshStandardMaterial({ map: texture, roughness: .93, vertexColors: true }));
  outer.add(floor);

  const baseSnow = new THREE.Mesh(makeMiniSnow(), new THREE.MeshStandardMaterial({ color: 0xe6edf7, roughness: .91 }));
  miniature.add(baseSnow);
  const iceRim = new THREE.Mesh(new THREE.TorusGeometry(7.30, .042, 8, 100),
    new THREE.MeshStandardMaterial({ color: 0xe5eeff, roughness: .7 }));
  iceRim.rotation.x = Math.PI / 2;
  iceRim.position.y = -.18;
  miniature.add(iceRim);

  const skyMap = new THREE.TextureLoader().load(skyReference, requestFrame);
  skyMap.colorSpace = THREE.SRGBColorSpace;
  skyMap.wrapS = THREE.MirroredRepeatWrapping;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 42, 22), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { skyMap: { value: skyMap } },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D skyMap;
      varying vec3 direction;
      void main() {
        vec3 ray = normalize(direction);
        float turn = atan(ray.z, ray.x) / 6.2831853;
        float altitude = smoothstep(-.02, .77, ray.y);
        vec3 high = vec3(.003, .009, .026);
        vec3 low = vec3(.027, .050, .098);
        vec3 stars = texture2D(skyMap, vec2(turn * 4.0 + 2.0, altitude)).rgb;
        vec3 color = mix(low, high, altitude) * .76 + stars * (.65 + altitude * .55);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -2;
  outer.add(sky);

  const pine = makeDistantPine();
  const pineWood = new THREE.CylinderGeometry(.09, .14, 1, 7);
  const pineMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .93, side: THREE.DoubleSide });
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x473329, roughness: .96 });
  const cursor = new THREE.Object3D();
  const random = seededRandom(6403);

  function grove(parent, trees) {
    const trunks = new THREE.InstancedMesh(pineWood, trunkMaterial, trees.length);
    const needles = new THREE.InstancedMesh(pine, pineMaterial, trees.length);
    const shade = new THREE.Color();
    trees.forEach((tree, index) => {
      const { x, z, y, height } = tree;
      const yaw = random() * tau;
      cursor.rotation.set(0, yaw, 0);
      cursor.position.set(x, y + height * .17, z);
      cursor.scale.set(height * .18, height * .36, height * .18);
      cursor.updateMatrix();
      trunks.setMatrixAt(index, cursor.matrix);
      const depth = height * (.86 + random() * .20);
      tree.bend = (pitch, roll) => {
        cursor.position.set(x, y, z);
        cursor.rotation.set(pitch, yaw, roll, 'YXZ');
        cursor.scale.set(height, height, depth);
        cursor.updateMatrix();
        needles.setMatrixAt(index, cursor.matrix);
        needles.instanceMatrix.needsUpdate = true;
      };
      tree.bend(0, 0);
      shade.set(0xe1ecff).multiplyScalar(.75 + random() * .23);
      needles.setColorAt(index, shade);
    });
    parent.add(trunks, needles);
  }

  const trees = [];
  for (let i = 0; i < 137; i += 1) {
    const angle = i * 2.39996;
    const radius = 29 + random() ** 1.28 * 30;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (z > 5 && Math.abs(x) < 7) continue;
    trees.push({ x, z, y: terrainHeight(x, z) - .07, height: 2.7 + random() * 5.4 });
  }
  grove(outer, trees);
  const groups = [
    { parent: outer, heightAt: terrainHeight, sites: [[-6.83, 2.52, 5.25], [6.82, 1.95, 4.92], [-8.7, -3.91, 6.24],
      [7.6, -4.9, 5.71], [-5.4, -6.31, 4.55], [2.71, -7.5, 5.15], [8.40, 4.30, 3.92], [-8.85, 4.15, 3.95]] },
    { parent: miniature, heightAt: miniatureHeight, sites: [[-5.86, 2.0, 3.66], [5.89, 1.60, 3.94],
      [5.13, -3.52, 2.57], [-4.7, -4.11, 3.12], [1.1, -5.72, 2.26]] },
  ];
  const pineGroves = makePineGrove(groups, trees);
  const detailsStart = outer.children.length;
  addYardDetails(outer, miniature);
  const yardDetails = outer.children.slice(detailsStart);
  const shadowMap = glowTexture(96, (ctx) => {
    const fade = ctx.createRadialGradient(48, 48, 16, 48, 48, 48);
    fade.addColorStop(0, '#152244ca');
    fade.addColorStop(.62, '#1522447b');
    fade.addColorStop(1, '#15224400');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 96, 96);
  });
  const shadowGeometry = new THREE.PlaneGeometry(13.7, 11, 31, 26).rotateX(-Math.PI / 2);
  for (let i = 0; i < shadowGeometry.attributes.position.count; i += 1) {
    const x = shadowGeometry.attributes.position.getX(i), z = shadowGeometry.attributes.position.getZ(i);
    shadowGeometry.attributes.position.setY(i, terrainHeight(x + .72, z + .18) + .023);
  }
  const shadow = new THREE.Mesh(shadowGeometry,
    new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }));
  shadow.position.set(.72, 0, .18);
  const miniShadow = new THREE.Mesh(new THREE.PlaneGeometry(12.1, 8.3), shadow.material);
  miniShadow.rotation.x = -Math.PI / 2;
  miniShadow.position.set(.57, .086, .12);
  miniature.add(miniShadow);
  outer.add(shadow);
  scene.add(outer, miniature);
  return { outer, miniature, floor, pineGroves, yardDetails };
}

function walnutTexture() {
  const grain = glowTexture(384, (ctx) => {
    const random = seededRandom(3651);
    const image = ctx.createImageData(384, 384);
    for (let y = 0; y < 384; y += 1) {
      for (let x = 0; x < 384; x += 1) {
        const u = x / 384 * tau;
        const warp = y + 5.2 * Math.sin(u * 3 + y / 75) + 2.8 * Math.cos(u * 9 + y / 41);
        const fiber = Math.sin(warp * .57) * 3.3 + Math.sin(warp * 1.87 + u * 11) * 3;
        const grain = Math.sin(warp * .101 + 1.11 * Math.sin(u * 6)) * 10 +
          Math.sin(warp * .193 + u * 8) * 7.5 + fiber + (random() - .5) * 7;
        const i = (y * 384 + x) * 4;
        image.data[i] = 97 + grain * 1.19;
        image.data[i + 1] = 59 + grain * .82;
        image.data[i + 2] = 39 + grain * .62;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  });
  grain.wrapS = THREE.RepeatWrapping;
  grain.repeat.x = 2;
  grain.anisotropy = 6;
  return grain;
}

function makeWalnutBase(group) {
  const profile = [
    [0, -2.93], [7.79, -2.93], [7.91, -2.89], [7.985, -2.79], [8.005, -2.66], [7.98, -2.51],
    [7.88, -2.40], [7.72, -2.35], [7.67, -2.29], [7.59, -1.99], [7.37, -1.27], [7.21, -.76],
    [7.18, -.56], [7.20, -.48], [7.40, -.42], [7.49, -.34], [7.48, -.21], [7.40, -.10], [7.28, -.037], [0, -.037],
  ];
  const walnut = new THREE.MeshStandardMaterial({ map: walnutTexture(), roughness: .46, metalness: .07 });
  group.add(new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 144), walnut));
  const metal = new THREE.MeshStandardMaterial({ color: 0xd0a466, metalness: .56, roughness: .35 });
  const edge = new THREE.MeshStandardMaterial({ color: 0xe8c180, metalness: .45, roughness: .33 });
  for (const [y, radius] of [[-.527, 7.235], [-2.354, 7.759]]) {
    const band = new THREE.LatheGeometry([
      [radius - .019, -.063], [radius + .036, -.045], [radius + .046, .001],
      [radius + .038, .054], [radius - .012, .073],
    ].map(([r, dy]) => new THREE.Vector2(r, y + dy)), 144);
    group.add(new THREE.Mesh(band, metal));
    const lip = new THREE.Mesh(new THREE.TorusGeometry(radius + .038, .015, 6, 144), edge);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = y + .048;
    group.add(lip);
  }
  const emblem = new THREE.Shape();
  for (let i = 0; i < 16; i += 1) {
    const angle = i * Math.PI / 8;
    const r = [.57, .455, .278, .455][i % 4];
    if (i === 0) emblem.moveTo(r, 0);
    else emblem.lineTo(r * Math.cos(angle), r * Math.sin(angle));
  }
  emblem.closePath();
  const raised = new THREE.ExtrudeGeometry(emblem, { depth: .097, bevelEnabled: true, bevelSize: .040, bevelThickness: .050, bevelSegments: 2 });
  const inset = new THREE.ExtrudeGeometry(emblem, { depth: .031, bevelEnabled: true, bevelSize: .024, bevelThickness: .033, bevelSegments: 2 });
  const plaque = new THREE.Mesh(raised, new THREE.MeshStandardMaterial({ color: 0x603620, roughness: .51 }));
  const carving = new THREE.Mesh(inset, new THREE.MeshStandardMaterial({ color: 0x492c21, roughness: .57 }));
  const frontAngle = .18;
  plaque.position.set(Math.sin(frontAngle) * 7.38, -1.431, Math.cos(frontAngle) * 7.38);
  plaque.rotation.set(-.266, frontAngle, 0, 'YXZ');
  carving.scale.set(.65, .65, .72);
  carving.position.z = .125;
  plaque.add(carving);
  group.add(plaque);

  const key = new THREE.Group();
  key.position.z = .28;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.13, .17, .24, 20), metal);
  stem.rotation.x = Math.PI / 2;
  stem.position.z = -.04;
  key.add(stem);
  const wing = new THREE.Shape();
  wing.moveTo(.02, -.084);
  wing.bezierCurveTo(.19, -.081, .23, -.255, .43, -.232);
  wing.bezierCurveTo(.65, -.205, .66, .22, .448, .24);
  wing.bezierCurveTo(.237, .284, .166, .068, .02, .087);
  wing.closePath();
  const hole = new THREE.Path();
  hole.absellipse(.432, 0, .101, .116, 0, tau, true);
  wing.holes.push(hole);
  const grip = new THREE.ExtrudeGeometry(wing, {
    depth: .067, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 2,
  });
  const left = new THREE.Mesh(grip, edge);
  const right = new THREE.Mesh(grip, edge);
  left.rotation.z = Math.PI;
  key.add(left, right);
  const face = new THREE.Mesh(new THREE.SphereGeometry(.142, 20, 12), edge);
  face.scale.z = .34;
  face.position.z = .074;
  key.add(face);
  plaque.add(key);
  const hit = new THREE.Mesh(new THREE.PlaneGeometry(1.39, .87), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.z = .43;
  plaque.add(hit);
  return { key, hit };
}

export function makeCrystalGlobe(scene) {
  const group = new THREE.Group();
  group.name = '水晶球';
  const radius = 8.1;
  const centerY = 3.55;
  const cap = Math.acos(-centerY / radius);
  const globeGeometry = new THREE.SphereGeometry(radius, 80, 48, 0, tau, 0, cap);
  const glass = new THREE.Mesh(globeGeometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide,
    uniforms: { frost: { value: 0 } },
    vertexShader: `
      varying vec3 viewNormal;
      varying vec3 viewPosition;
      varying vec3 glassPoint;
      void main() {
        glassPoint = normalize(position);
        viewNormal = normalize(normalMatrix * normal);
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        viewPosition = -eye.xyz;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform float frost;
      varying vec3 viewNormal;
      varying vec3 viewPosition;
      varying vec3 glassPoint;
      float grain(vec3 cell) {
        vec3 p = fract(cell * .3183099 + vec3(.11, .37, .23)) * 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float low = mix(mix(grain(i), grain(i + vec3(1,0,0)), f.x),
          mix(grain(i + vec3(0,1,0)), grain(i + vec3(1,1,0)), f.x), f.y);
        float high = mix(mix(grain(i + vec3(0,0,1)), grain(i + vec3(1,0,1)), f.x),
          mix(grain(i + vec3(0,1,1)), grain(i + vec3(1,1,1)), f.x), f.y);
        return mix(low, high, f.z);
      }
      void main() {
        vec3 n = normalize(viewNormal);
        float facing = clamp(dot(n, normalize(viewPosition)), 0.0, 1.0);
        float edge = pow(1.0 - facing, 3.5);
        float band = exp(-8.0 * pow((n.x + .69 + .24 * n.y) * 2.2, 2.0))
          * smoothstep(.08, .64, n.y) * facing;
        float ring = pow(1.0 - facing, 2.0) * smoothstep(-.37, .79, n.y);
        float shine = exp(-18.0 * distance(n.xy, vec2(-.55, .67))) * .6;
        float tint = .024 + edge * .66 + band * .23 + ring * .19 + shine;
        vec3 color = mix(vec3(.39,.65,.87), vec3(.85,.96,1.0), ring + band + shine);
        if (frost > 0.0) {
          float mist = noise(glassPoint * 7.0);
          float rim = pow(1.0 - facing, 1.5);
          float deposits = smoothstep(.58 - .22 * frost, .88, .76 * rim + .58 * mist);
          float crystals = smoothstep(.52, .92, noise(glassPoint * 66.0));
          float ice = frost * (.18 + .16 * mist + deposits * (.37 + .21 * crystals));
          color = mix(color, mix(vec3(.69,.81,.91), vec3(.93,.98,1.0), crystals), clamp(ice * 3.0, 0.0, 1.0));
          tint += (1.0 - tint) * ice;
        }
        gl_FragColor = vec4(color, clamp(tint, 0.0, .89));
        #include <colorspace_fragment>
      }`,
  }));
  glass.position.y = centerY;
  glass.renderOrder = 12;
  group.add(glass);

  const winder = makeWalnutBase(group);

  const aurora = [];
  let palette = 0;
  for (let index = 0; index < 3; index += 1) {
    const geometry = new THREE.PlaneGeometry(10.4 - index * 1.08, 2.22 - index * .20, 68, 1);
    geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { time: { value: -1 }, phase: { value: index * 1.51 }, pulse: { value: 0 },
        tint: { value: new THREE.Color(auroraPalettes[0].colors[index]) } },
      vertexShader: `
        varying vec2 ribbon;
        void main() {
          ribbon = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float time;
        uniform float phase;
        uniform float pulse;
        uniform vec3 tint;
        varying vec2 ribbon;
        void main() {
          float edge = pow(sin(ribbon.x * 3.14159), .65);
          float light = pow(1.0 - ribbon.y, 1.6) * smoothstep(0.0, .16, ribbon.y);
          float rays = .57 + .24 * sin(ribbon.x * 93.0 + phase + time * .31)
                         + .14 * sin(ribbon.x * 189.0 - time * .39);
          gl_FragColor = vec4(tint, max(0.0, edge * light * rays * (.68 + pulse * .83)));
          #include <colorspace_fragment>
        }`,
    });
    const ribbon = new THREE.Mesh(geometry, material);
    ribbon.position.set(0, 8.94 + index * .31, -1.24 - index * .86);
    ribbon.frustumCulled = false;
    ribbon.renderOrder = 8;
    aurora.push(ribbon);
    group.add(ribbon);
  }

  function updateAurora(time, angle, pulse) {
    for (const ribbon of aurora) {
      const { geometry, material: { uniforms } } = ribbon;
      if (uniforms.time.value !== time) {
        // Keep the shape used for picking aligned with the visible ribbons.
        const positions = geometry.attributes.position;
        const columns = geometry.parameters.widthSegments + 1;
        const halfHeight = geometry.parameters.height / 2;
        const phase = uniforms.phase.value;
        for (let i = 0; i < columns; i += 1) {
          const x = positions.getX(i);
          const sway = Math.sin(x * .78 + time * .43 + phase);
          const y = .85 * Math.sin(x * .44 + time * .31 + phase) + sway * .23 - .035 * x * x;
          const z = 1.13 * sway + .39 * Math.cos(x * 1.45 + time * .43);
          positions.setXYZ(i, x, y + halfHeight, z);
          positions.setXYZ(i + columns, x, y - halfHeight, z);
        }
        positions.needsUpdate = true;
        geometry.computeBoundingSphere();
        uniforms.time.value = time;
      }
      ribbon.rotation.y = angle;
      ribbon.updateWorldMatrix(true, false);
      uniforms.pulse.value = pulse;
    }
  }

  function cycleAurora() {
    palette = (palette + 1) % auroraPalettes.length;
    const { colors, name } = auroraPalettes[palette];
    aurora.forEach((ribbon, index) => ribbon.material.uniforms.tint.value.setHex(colors[index]));
    return name;
  }

  scene.add(group);
  const sky = makeGlobeSky(group, radius);
  return { group, glass, aurora, winder, cycleAurora, updateAurora, sky };
}
