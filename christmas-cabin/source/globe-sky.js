import * as THREE from 'three';

// Paint a reusable backdrop only when the globe is first visited. Its central
// vignette follows the apparent size of the glass, including on portrait screens.
export function makeGlobeSky(group, radius) {
  const canvas = document.createElement('canvas');
  const map = new THREE.CanvasTexture(canvas);
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: {
      sky: { value: map },
      aspect: { value: 1 },
      rim: { value: 0 },
      night: { value: new THREE.Color(0x0a111e) },
    },
    vertexShader: `
      varying vec2 point;
      void main() {
        point = uv;
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }`,
    fragmentShader: `
      varying vec2 point;
      uniform sampler2D sky;
      uniform float aspect;
      uniform float rim;
      uniform vec3 night;
      void main() {
        float distance = length((point - 0.5) * vec2(aspect, 1.0));
        float visibility = smoothstep(rim, rim + 0.095, distance);
        gl_FragColor = vec4(mix(night, texture2D(sky, point).rgb, visibility), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  sky.frustumCulled = false;
  sky.renderOrder = -3;
  group.add(sky);

  return (camera, distance) => {
    const aspect = camera.aspect;
    const { uniforms } = material;
    uniforms.aspect.value = aspect;
    // The camera targets a point slightly below the sphere's centre.
    uniforms.rim.value = .5 * camera.projectionMatrix.elements[5] *
      (radius + .26) / Math.sqrt(distance * distance - radius * radius);
    // Quantize the short edge so small mobile browser bar movements reuse the texture.
    const width = Math.max(48, 48 * Math.round(30 * Math.min(1, aspect)));
    const height = Math.max(48, 48 * Math.round(30 / Math.max(1, aspect)));
    if (canvas.width === width && canvas.height === height) return;
    map.dispose();
    canvas.width = width;
    canvas.height = height;
    paintSky(canvas.getContext('2d', { alpha: false, willReadFrequently: true }), width, height);
    map.needsUpdate = true;
  };
}

function paintSky(ctx, w, h) {
  let seed = 1225;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const shortEdge = Math.min(w, h);
  const horizon = ctx.createLinearGradient(0, 0, 0, h);
  horizon.addColorStop(0, '#030816');
  horizon.addColorStop(.49, '#0b1933');
  horizon.addColorStop(.81, '#102948');
  horizon.addColorStop(1, '#050e22');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, 0, w, h);
  function glow(x, y, size, color) {
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, size);
    cloud.addColorStop(0, color);
    cloud.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = cloud;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
  function star(x, y, size, warm) {
    const color = warm ? '#ffcc82' : '#91d6ff';
    glow(x, y, size * 3.5, color + '49');
    glow(x, y, size * 1.2, color + 'a6');
    ctx.fillStyle = warm ? '#fff2c8' : '#f5fcff';
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    for (let i = 1; i <= 8; i++) {
      const radius = i % 2 ? size * .22 : size;
      ctx.lineTo(x + Math.sin(i * Math.PI / 4) * radius * .78, y - Math.cos(i * Math.PI / 4) * radius);
    }
    ctx.fill();
  }

  // Two bands of faint, irregular dust across the sky, with sparse bright cores.
  for (let i = 0; i < 76; i++) {
    const x = random();
    const y = .74 - x * .6 + .16 * Math.sin(x * 5.6) + (random() - .5) * .22;
    glow(x * w, y * h, shortEdge * (.05 + random() * .25), i % 2 ? '#60489214' : '#218caf12');
  }
  for (let i = 0; i < w * h / 680; i++) {
    const x = random() * w;
    const y = random() * h;
    const r = .5 + 1.6 * random() ** 5;
    ctx.fillStyle = ['#9ed7ff9e', '#fff5e1bf', '#bdd3ff68', '#88abef77'][i % 4];
    ctx.fillRect(x, y, r, r);
    if (i % 51 === 0) star(x, y, 2 + random() * 4, i % 3 === 0);
  }
  function constellation(cx, cy, points) {
    const scale = Math.min(w * .18, h * .17);
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(cx * w + x * scale, cy * h + y * scale);
    ctx.strokeStyle = '#a1ccff4d';
    ctx.lineWidth = 1;
    ctx.stroke();
    points.forEach(([x, y], i) => star(cx * w + x * scale, cy * h + y * scale, i === 0 ? 8 : 4.8, i === 0));
  }
  const tall = h > w;
  constellation(tall ? .29 : .12, tall ? .17 : .26,
    [[-.54,.23],[-.34,.12],[-.19,-.1],[.02,-.1],[.2,-.42],[.57,-.36],[.46,.02],[.02,-.1]]);
  constellation(tall ? .8 : .88, tall ? .81 : .68,
    [[-.52,-.11],[-.24,.24],[0,-.07],[.33,.12],[.48,-.32]]);
}
