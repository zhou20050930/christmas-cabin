import { documentReady } from './controls.js';

const fingers = [5, 9, 13, 17];
const basicInstructions = '张掌停留散开 · 握拳聚合 · 左右挥手旋转';
const palmCenter = [0, ...fingers];

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

function jointCosine(start, joint, end) {
  const dot = (start.x - joint.x) * (end.x - joint.x)
    + (start.y - joint.y) * (end.y - joint.y)
    + (start.z - joint.z) * (end.z - joint.z);
  return dot / (distance(start, joint) * distance(end, joint));
}

function recognize(points) {
  if (points?.length !== 21) return '';
  const wrist = points[0];
  const palm = distance(wrist, points[9]);
  const thumbReach = distance(points[4], points[5]) / palm;
  let straight = 0;
  let curled = 0;

  for (const first of fingers) {
    const [knuckle, middle, outer, tip] = points.slice(first, first + 4);
    const angle = jointCosine(knuckle, middle, outer);
    if (angle < -0.74 && distance(tip, wrist) - distance(middle, wrist) > 0.13 * palm) straight += 1;
    if (angle > -0.52 && distance(tip, knuckle) < 0.83 * palm) curled += 1;
  }

  if (straight === 4 && thumbReach > 0.45) return 'palm';
  if (curled === 4 && thumbReach < 0.88 && distance(points[4], wrist) < 1.33 * palm) return 'fist';
  return '';
}

function makePinchTracker() {
  let closedFrames = 0;
  let openFrames = 0;
  let latched = false;

  return function trackPinch(points, imagePoints, pose) {
    if (points?.length !== 21 || imagePoints?.length !== 21) {
      closedFrames = openFrames = 0;
      return latched ? {} : undefined;
    }

    const palm = distance(points[0], points[9]);
    if (!(palm > .0001)) {
      closedFrames = openFrames = 0;
      return latched ? {} : undefined;
    }
    const gap = distance(points[4], points[8]) / palm;
    if (latched) {
      // Require a deliberate release before accepting another pinch.
      openFrames = gap > .36 ? openFrames + 1 : 0;
      if (openFrames < 2) return {};
      latched = false;
      openFrames = 0;
      return { released: true };
    }

    const indexReach = distance(points[5], points[8]) / palm;
    if (gap > .23 || indexReach < .46 || pose === 'fist') {
      closedFrames = 0;
      return;
    }
    if (++closedFrames < 2) return {};
    closedFrames = 0;
    latched = true;
    const thumb = imagePoints[4];
    const index = imagePoints[8];
    return { point: { x: 1 - (thumb.x + index.x) / 2, y: (thumb.y + index.y) / 2 } };
  };
}

const openedFromFile = location.protocol === 'file:';
let localAssets;
let handsScript;

async function locateAssets() {
  // Blob URLs keep model loading independent of neighboring files, including on HTTPS.
  localAssets ??= (async () => {
    await documentReady;
    const embedded = document.querySelector('#local-gesture-assets');
    const files = Object.entries(JSON.parse(embedded.textContent));
    const entries = await Promise.all(files.map(async ([name, packed]) => {
      const source = await fetch(`data:application/gzip;base64,${packed}`);
      const unpacked = source.body.pipeThrough(new DecompressionStream('gzip'));
      const type = name.endsWith('.js') ? 'text/javascript'
        : name.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream';
      const asset = await new Response(unpacked, { headers: { 'content-type': type } }).blob();
      return [name, asset];
    }));
    const byName = new Map(entries.map(([name, asset]) => [name, URL.createObjectURL(asset)]));
    return (file) => byName.get(file);
  })().catch((error) => {
    localAssets = undefined;
    throw error;
  });
  return localAssets;
}

function makePalmTracker() {
  const swipeWindow = 520;
  let samples = [];
  let hold;
  let swiped = false;
  let offPalmSince;
  let lastSwipe = -Infinity;
  let lastDirection = 0;

  return function track(points, now) {
    if (!points) {
      offPalmSince ??= now;
      hold = undefined;
      if (now - offPalmSince >= 340) {
        samples = [];
        swiped = false;
      }
      return {};
    }

    offPalmSince = undefined;
    const center = {
      // The user sees the action as if looking into a mirror.
      x: 1 - palmCenter.reduce((total, index) => total + points[index].x, 0) / palmCenter.length,
      y: palmCenter.reduce((total, index) => total + points[index].y, 0) / palmCenter.length,
      now,
    };
    if (samples.length && now - samples.at(-1).now > swipeWindow) hold = undefined;
    samples = samples.filter((sample) => now - sample.now <= swipeWindow);

    if (now - lastSwipe >= 310) {
      for (const previous of samples) {
        const dx = center.x - previous.x;
        const dy = center.y - previous.y;
        const elapsed = now - previous.now;
        const direction = Math.sign(dx);
        if (elapsed < 55 || Math.abs(dx) < Math.max(0.115, elapsed * 0.00029, 1.65 * Math.abs(dy))) continue;
        if (direction === lastDirection && now - lastSwipe < 720) continue;
        samples = [center];
        hold = undefined;
        swiped = true;
        lastSwipe = now;
        lastDirection = direction;
        return { direction };
      }
    }

    samples.push(center);
    if (swiped) return {};
    if (!hold || Math.hypot(center.x - hold.x, center.y - hold.y) > 0.042) hold = center;
    return { held: now - hold.now >= 450 };
  };
}

function loadHands(locateFile) {
  handsScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = locateFile('hands.js');
    script.onload = () => {
      if (typeof window.Hands === 'function') resolve(window.Hands);
      else reject(new Error('MediaPipe Hands was not loaded'));
    };
    script.onerror = () => reject(new Error('MediaPipe Hands failed to load'));
    document.head.append(script);
  }).catch((error) => {
    handsScript = undefined;
    throw error;
  });
  return handsScript;
}

function cameraMessage(error) {
  switch (error.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return '请在浏览器中允许访问摄像头，再重试。';
    case 'NotFoundError':
      return '未找到摄像头。';
    case 'NotReadableError':
      return '无法读取摄像头，请检查它是否被其他应用占用。';
    default:
      return '无法打开摄像头，请重试。';
  }
}

export function setupGestures(onScatter, onRotate, preferCpu = false, onPinch, onPinchRelease) {
  const button = document.querySelector('#gesture');
  const label = document.querySelector('#gesture-label');
  const status = document.querySelector('#gesture-status');
  const video = document.querySelector('#gesture-video');
  const sampleInterval = preferCpu ? 140 : 80;
  const frameGap = preferCpu ? 45 : 10;
  const pinchInstructions = ' · 拇指与食指捏合选照片或视频' + (onPinchRelease ? '，照片松开归位' : '');
  const instructions = onPinch ? basicInstructions + pinchInstructions : basicInstructions;
  const selectedMessage = onPinchRelease ? '已选中照片 · 松开两指归位' : '已选中照片 · 张开手指后可再选';
  let session = null;
  let closing = Promise.resolve();

  function stop(message = '', restoreTree = true) {
    const previous = session;
    session = null;
    if (previous) {
      clearTimeout(previous.timer);
      previous.stream?.getTracks().forEach((track) => track.stop());
      video.pause();
      video.srcObject = null;
      if (previous.hands) {
        closing = Promise.resolve(previous.work).catch(() => {}).then(() => previous.hands.close()).catch(() => {});
      }
      if (restoreTree) onPinchRelease?.();
    }
    label.textContent = '启用手势';
    status.textContent = message;
    button.setAttribute('aria-pressed', 'false');
    button.removeAttribute('aria-busy');
    button.removeAttribute('title');
    if (restoreTree) onScatter(false);
  }

  function poll(current, delay = 0) {
    current.timer = setTimeout(async () => {
      if (session !== current) return;
      const started = performance.now();
      try {
        if (!document.hidden && video.readyState >= 2 && video.currentTime !== current.lastFrame) {
          current.lastFrame = video.currentTime;
          current.work = current.hands.send({ image: video });
          await current.work;
          current.work = null;
        }
      } catch {
        if (session === current) stop('手势识别中断，请重新启用。');
        return;
      }
      if (session === current) poll(current, Math.max(frameGap, sampleInterval - (performance.now() - started)));
    }, delay);
  }

  async function enable() {
    if (!navigator.mediaDevices?.getUserMedia) {
      status.textContent = openedFromFile
        ? '当前浏览器无法从本地文件使用摄像头，请用 Chrome 或 Edge 打开。'
        : '请通过 HTTPS 或 localhost 打开页面来启用手势。';
      return;
    }

    const current = { candidate: '', stable: '', count: 0, lastFrame: -1, trackPalm: makePalmTracker(),
      trackPinch: onPinch ? makePinchTracker() : null };
    session = current;
    label.textContent = '正在启用…';
    button.setAttribute('aria-busy', 'true');
    status.textContent = '请允许摄像头访问。';
    try {
      current.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: preferCpu ? 320 : 480 },
          height: { ideal: preferCpu ? 240 : 360 },
          frameRate: preferCpu ? { ideal: 15, max: 20 } : { ideal: 24, max: 30 },
        },
      });
      if (session !== current) {
        current.stream.getTracks().forEach((track) => track.stop());
        return;
      }
    } catch (error) {
      if (session === current) stop(cameraMessage(error));
      return;
    }

    current.stream.getVideoTracks()[0]?.addEventListener('ended', () => {
      if (session === current) stop('摄像头已断开，请重新启用。');
    }, { once: true });
    status.textContent = '正在加载手势模型…';
    try {
      video.srcObject = current.stream;
      const [locateFile] = await Promise.all([locateAssets(), video.play(), closing]);
      if (session !== current) return;
      const Hands = await loadHands(locateFile);
      if (session !== current) return;
      current.hands = new Hands({ locateFile });
      current.hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.60,
        minTrackingConfidence: 0.55,
        ...(preferCpu ? { useCpuInference: true } : {}),
      });
      current.hands.onResults((result) => {
        if (session !== current) return;
        const imagePoints = result.multiHandLandmarks?.[0];
        const points = result.multiHandWorldLandmarks?.[0] ?? imagePoints?.map((point) => ({
          ...point, y: point.y * video.videoHeight / video.videoWidth,
        }));
        const recognized = recognize(points);
        const pinch = current.trackPinch?.(points, imagePoints, recognized);
        const pose = pinch && !pinch.released ? '' : recognized;
        const { direction, held } = current.trackPalm(pose === 'palm' ? imagePoints : null, performance.now());
        current.count = pose === current.candidate ? current.count + 1 : 1;
        current.candidate = pose;
        if (pinch?.point) {
          const picked = onPinch(pinch.point);
          if (picked === 'video') status.textContent = '已打开视频 · 请使用播放器控件';
          else if (picked !== undefined) status.textContent = picked ? selectedMessage : '添加照片或视频后即可捏合查看';
          return;
        }
        if (pinch?.released && onPinchRelease?.()) status.textContent = instructions;
        if (direction) {
          onRotate(direction);
          status.textContent = direction < 0 ? '向左旋转 · 握拳聚合' : '向右旋转 · 握拳聚合';
          return;
        }
        if (!pose || pose === current.stable || current.count < 3) return;
        if (pose === 'palm' && !held) return;
        current.stable = pose;
        onScatter(pose === 'palm');
        status.textContent = pose === 'palm' ? '已散开 · 握拳聚合 · 挥手旋转' : instructions;
      });
      current.work = current.hands.initialize();
      await current.work;
      current.work = null;
      if (session !== current) return;
      label.textContent = '已启用';
      button.setAttribute('aria-pressed', 'true');
      button.removeAttribute('aria-busy');
      button.title = '点击关闭手势';
      status.textContent = instructions;
      poll(current);
    } catch {
      if (session === current) {
        stop(openedFromFile ? '手势模型加载失败，请用最新版 Chrome 或 Edge 重新打开。' : '手势模型加载失败，请重试。');
      }
    }
  }

  button.addEventListener('click', () => {
    if (session) stop();
    else void enable();
  });
  addEventListener('pagehide', () => stop('', false));
  button.closest('.gesture-panel').hidden = false;
  return () => {
    if (session) stop();
  };
}
