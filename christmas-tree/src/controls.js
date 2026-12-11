export const documentReady = document.readyState === 'loading'
  ? new Promise((resolve) => document.addEventListener('DOMContentLoaded', resolve, { once: true }))
  : Promise.resolve();

export function bindRange(id, onChange, format = (value) => `${value}%`) {
  const input = document.getElementById(id);
  const output = document.getElementById(`${id}-value`);

  function update() {
    const value = input.valueAsNumber;
    const progress = (value - Number(input.min)) / (Number(input.max) - Number(input.min));
    const label = format(value);
    input.style.setProperty('--range-fill', `${progress * 100}%`);
    input.setAttribute('aria-valuetext', label);
    output.value = label;
    onChange(value);
  }

  input.addEventListener('input', update);
  update();
}

export function setupPanel() {
  const toggle = document.querySelector('#panel-toggle');
  const panel = document.querySelector('#tree-panel');

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '关闭面板' : '参数面板';
  }

  toggle.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || panel.hidden || document.querySelector('dialog[open]') || event.defaultPrevented) return;
    setOpen(false);
    toggle.focus();
  });
  toggle.hidden = false;
}

export function setupMusic(sharedTrack) {
  const input = document.querySelector('#music-input');
  const upload = document.querySelector('#upload-music');
  const remove = document.querySelector('#remove-music');
  const audio = document.querySelector('#music-audio');
  const player = document.querySelector('#music-player');
  const toggle = document.querySelector('#music-toggle');
  const trackName = document.querySelector('#track-name');
  const status = document.querySelector('#music-status');
  let track;
  let url;

  function syncButton() {
    const playing = !audio.paused && !audio.ended;
    toggle.toggleAttribute('data-playing', playing);
    toggle.setAttribute('aria-label', playing ? '暂停音乐' : '播放音乐');
  }

  function clearTrack(message) {
    if (!url) return;
    const previous = url;
    url = undefined;
    track = undefined;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (previous.startsWith('blob:')) URL.revokeObjectURL(previous);
    player.hidden = true;
    remove.disabled = true;
    trackName.textContent = '';
    trackName.removeAttribute('title');
    syncButton();
    status.textContent = message;
  }

  const unavailable = () => clearTrack('无法播放此文件，请选择浏览器支持的音频格式。');

  function play() {
    const source = url;
    audio.play().catch((error) => {
      if (url !== source || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') status.textContent = '点击播放按钮开始音乐。';
      else unavailable();
    });
  }

  function loadTrack(next, autoplay) {
    const previous = url;
    track = next;
    url = next.src ?? URL.createObjectURL(next.file);
    audio.src = url;
    if (previous?.startsWith('blob:')) URL.revokeObjectURL(previous);
    trackName.textContent = next.name;
    trackName.title = next.name;
    status.textContent = autoplay ? '' : '点击播放按钮开始音乐。';
    player.hidden = false;
    remove.disabled = false;
    if (autoplay) play();
  }

  upload.addEventListener('click', () => input.click());
  remove.addEventListener('click', () => {
    clearTrack('已去除音乐。');
    upload.focus();
  });
  input.addEventListener('change', () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;

    loadTrack({ file, name: file.name }, true);
  });

  toggle.addEventListener('click', () => {
    if (audio.paused) play();
    else audio.pause();
  });
  audio.addEventListener('playing', () => {
    status.textContent = '';
    syncButton();
  });
  audio.addEventListener('pause', syncButton);
  audio.addEventListener('ended', syncButton);
  audio.addEventListener('error', unavailable);
  bindRange('music-volume', (value) => { audio.volume = value / 100; });

  if (typeof sharedTrack?.src === 'string' && /^data:[^,]*;base64,/.test(sharedTrack.src)) {
    loadTrack(sharedTrack, false);
  }

  addEventListener('pagehide', (event) => {
    audio.pause();
    if (url?.startsWith('blob:') && !event.persisted) URL.revokeObjectURL(url);
  });

  return { get sharedTrack() { return track; } };
}
