import { documentReady } from './controls.js';

const rangeIds = ['particle-density', 'snow-speed', 'tree-size', 'music-volume'];
const dataMarker = '<script type="application/json" id="shared-tree-data">';

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function readShareData(additionalRanges = []) {
  const element = document.querySelector('#shared-tree-data');
  const data = element.textContent;
  element.textContent = '';
  // The scene starts before the parser reaches the large model block.
  const html = document.documentElement.outerHTML;
  const position = html.indexOf(dataMarker) + dataMarker.length;
  const end = html.lastIndexOf('</body>');
  const template = [`<!doctype html>\n${html.slice(0, position)}`, html.slice(position, end), html.slice(end)];
  let shared;
  try {
    shared = data ? JSON.parse(data) : {};
  } catch {
    shared = {};
  }
  for (const id of [...rangeIds, ...additionalRanges]) {
    const value = shared?.settings?.[id];
    if (Number.isFinite(value)) document.getElementById(id).value = value;
  }
  return { template, shared: shared || {} };
}

export function setupSharing(template, photos, music, additionalRanges = []) {
  const button = document.querySelector('#share-tree');
  const status = document.querySelector('#share-status');
  const uploadPhotos = document.querySelector('#upload-photos');

  button.addEventListener('click', async () => {
    if (uploadPhotos.disabled) {
      status.textContent = '照片/视频读取完成后即可导出。';
      return;
    }

    button.disabled = true;
    status.textContent = '正在准备分享文件…';
    try {
      const settings = Object.fromEntries([...rangeIds, ...additionalRanges].map((id) => [id, document.getElementById(id).valueAsNumber]));
      const media = photos.items;
      const track = music.sharedTrack;
      const sharedPhotos = [];
      for (const { kind, file, src, name, card } of media) {
        sharedPhotos.push(kind === 'video' ? { kind, name, card, src: await readAsDataURL(file) } : { name, card, src });
      }
      const sharedTrack = track && { name: track.name, src: track.src ?? await readAsDataURL(track.file) };
      // Filenames can contain HTML characters. Script data must not contain a literal closing tag.
      const data = JSON.stringify({ settings, photos: sharedPhotos, music: sharedTrack }).replaceAll('<', '\\u003c');
      await documentReady;
      const assets = document.querySelector('#local-gesture-assets').outerHTML;
      const parts = [template[0], data, template[1], assets, '\n', template[2]];
      const url = URL.createObjectURL(new Blob(parts, { type: 'text/html;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Christmas-Tree.html';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      status.textContent = '已开始下载，可把这个 HTML 文件发给对方。';
    } catch {
      status.textContent = '导出失败，请重新尝试。';
    } finally {
      button.disabled = false;
    }
  });
}
