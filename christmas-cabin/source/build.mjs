import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// 复用第 5 版已经包含的控件样式和手势模型，最终产物仍是一个离线 HTML。
const tree = new URL('../../christmas-tree/', import.meta.url);
const requireTree = createRequire(new URL('package.json', tree));
const { build } = requireTree('esbuild');
const [template, oldOutput, photoDialog, welcome, opening, css, cardCss, hotspotCss, backdrop, stockingSource, wechat, alipay, license, config, script] = await Promise.all([
  readFile(new URL('src/index.html', tree), 'utf8'),
  readFile(new URL('dist/index.html', tree), 'utf8'),
  readFile(new URL('./photo-dialog.html', import.meta.url), 'utf8'),
  readFile(new URL('./welcome.html', import.meta.url), 'utf8'),
  readFile(new URL('./welcome.js', import.meta.url), 'utf8'),
  readFile(new URL('./cabin.css', import.meta.url), 'utf8'),
  readFile(new URL('./photo-card.css', import.meta.url), 'utf8'),
  readFile(new URL('./hotspots.css', import.meta.url), 'utf8'),
  readFile(new URL('./cabin-clean.webp', import.meta.url)),
  readFile(new URL('./cabin.webp', import.meta.url)),
  readFile(new URL('./author-wechat.jpg', import.meta.url)),
  readFile(new URL('./author-alipay.jpg', import.meta.url)),
  readFile(new URL('licenses/mediapipe.txt', tree), 'utf8'),
  readFile(new URL('./animation-config.json', import.meta.url), 'utf8'),
  build({
    entryPoints: [fileURLToPath(new URL('./cabin.js', import.meta.url))],
    nodePaths: [fileURLToPath(new URL('node_modules', tree))],
    write: false, bundle: true, minify: false, format: 'iife', target: 'es2022',
    loader: { '.webp': 'dataurl' },
    legalComments: 'inline',
  }),
]);

const oldStyles = oldOutput.match(/(<style>[\s\S]*?<\/style>)/)?.[1];
const model = oldOutput.match(/<script type="application\/json" id="local-gesture-assets">[\s\S]*?<\/script>/)?.[0];
if (!oldStyles || !model) throw new Error('缺少第 5 版单文件中的样式或手势模型。');
const animationConfig = JSON.parse(config);

function replace(html, marker, replacement) {
  if (!html.includes(marker)) throw new Error('模板缺少定位符 ' + marker);
  return html.replace(marker, () => replacement);
}

const roomPicture = '<img id="room-picture" class="cabin-layer" alt="" src="data:image/webp;base64,' +
  backdrop.toString('base64') + '">';
const roomLayers = roomPicture +
  '\n        <img id="stocking-source" alt="" hidden src="data:image/webp;base64,' + stockingSource.toString('base64') + '">' +
  '\n        <div id="room-back-effects" class="cabin-layer" aria-hidden="true"></div>' +
  '\n        <svg id="background-props" class="cabin-layer" viewBox="0 0 1600 900" aria-hidden="true"></svg>' +
  '\n        <div id="tree-contact-shadow" aria-hidden="true" hidden></div>';
const roomFront = '<svg id="foreground-props" class="cabin-layer" viewBox="0 0 1600 900" aria-hidden="true"></svg>' +
  '\n        <div id="room-front-effects" class="cabin-layer" aria-hidden="true"></div>' +
  '\n        <div class="cabin-edge-light" aria-hidden="true"></div>' +
  '\n        <div id="hotspot-overlay"></div>' +
  '\n        <div id="egg-hint-markers" aria-hidden="true"></div>' +
  '\n        <div id="cabin-room-actions">' +
  '\n          <button id="egg-launcher" class="secondary-button" type="button" aria-haspopup="dialog" aria-keyshortcuts="H" hidden>彩蛋清单</button>' +
  '\n          <button id="cabin-mode" class="cabin-mode secondary-button" type="button" aria-pressed="false" hidden>开启互动</button>' +
  '\n          <button id="view-reset" class="cabin-reset secondary-button" type="button" hidden>重置视角</button>' +
  '\n        </div>' +
  '\n        <nav id="cabin-scene-nav" aria-label="场景切换" hidden>' +
  '\n          <button id="cabin-scene-nearer" class="secondary-button" type="button" hidden></button>' +
  '\n          <span id="cabin-scene-name" aria-live="polite"></span>' +
  '\n          <button id="cabin-scene-farther" class="secondary-button" type="button" hidden></button>' +
  '\n        </nav>' +
  '\n        <p id="cabin-scene-instructions" hidden></p>' +
  '\n        <p id="cabin-outdoor-hint" role="status" hidden></p>' +
  '\n        <div id="cabin-scene-dissolve" aria-hidden="true" inert hidden></div>';
const bundle = script.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const authorPage = 'https://afdian.com/a/zhou20050930';
const authorEmail = 'zhou20261209@163.com';

let result = replace(template, '<title>Merry Christmas</title>', '<title>圣诞小屋</title>\n    <link rel="icon" href="data:,">');
result = replace(result, 'content="#060807"', 'content="#28160f"');
result = replace(result, '用照片和音乐装点圣诞树，挥手旋转，把装点好的树分享为一个 HTML 文件。',
  '暖色第一视角圣诞小屋，保留离线圣诞树互动、相框和分享。');
result = replace(result, 'class="experience relative isolate"', 'class="experience cabin-shell relative isolate" data-cabin-stage="0"');
result = replace(result, '<div class="scene-frame pointer-events-none absolute" aria-hidden="true"></div>', '');
result = replace(result, '<canvas id="scene"', roomLayers + '\n        <canvas id="scene"');
result = replace(result, '暗夜星空下的三维圣诞树，可用照片替换部分灯饰', '暖色圣诞小屋中央的常青圣诞树，壁炉边挂着针织圣诞袜');
const greeting = result.match(/<header class="greeting[\s\S]*?<\/header>/)?.[0];
if (!greeting) throw new Error('模板缺少原来的场景标题。');
result = replace(result, greeting, roomFront + '\n        <h1 id="scene-title" class="sr-only">圣诞小屋</h1>');
result = replace(result, '分享圣诞树</h2>', '分享圣诞小屋</h2>');
result = replace(result, '<p id="share-status" class="resource-status" role="status"></p>', `
          <p id="share-status" class="resource-status" role="status"></p>
          <button id="cabin-author" class="asset-button secondary-button share-button" type="button"
            aria-haspopup="dialog" aria-controls="author-dialog">赞助/联系作者</button>`);
const treeSizeField = '<div class="range-field">\n            <div class="range-heading"><label for="tree-size">';
const brightness = Math.round(animationConfig.lighting.backgroundBrightness * 100);
result = replace(result, treeSizeField, `<div class="range-field">
            <div class="range-heading"><label for="background-brightness">背景亮度</label><output id="background-brightness-value" for="background-brightness">${brightness}%</output></div>
            <input id="background-brightness" type="range" min="25" max="125" value="${brightness}" step="1">
          </div>
          ${treeSizeField}`);
const basePhotoDialog = result.match(/    <dialog id="photo-dialog"[\s\S]*?<\/dialog>/)?.[0];
if (!basePhotoDialog) throw new Error('模板缺少原来的照片预览。');
result = replace(result, basePhotoDialog, `
    <dialog id="egg-dialog" aria-labelledby="egg-title">
      <header class="egg-header">
        <h2 id="egg-title">圣诞小屋彩蛋</h2>
        <button id="egg-close" class="secondary-button" type="button" autofocus>关闭</button>
      </header>
      <p class="egg-shortcuts">清单关闭时按 <kbd>F</kbd>，短暂高亮当前场景中尚未发现且计入进度的彩蛋。<br>按 <kbd>H</kbd> 打开或关闭清单。</p>
      <p id="egg-summary"></p>
      <progress id="egg-progress" aria-label="彩蛋发现进度"></progress>
      <section class="egg-group" aria-labelledby="egg-room-title">
        <div class="egg-group-heading">
          <h3 id="egg-room-title">室内</h3>
          <span id="egg-room-count"></span>
        </div>
        <ul id="egg-categories" class="egg-list"></ul>
      </section>
      <section class="egg-group" aria-labelledby="egg-outside-title">
        <div class="egg-group-heading">
          <h3 id="egg-outside-title">屋外</h3>
          <span id="egg-outside-count"></span>
        </div>
        <ul id="egg-outside-list" class="egg-list"></ul>
      </section>
      <section class="egg-group" aria-labelledby="egg-globe-title">
        <div class="egg-group-heading">
          <h3 id="egg-globe-title">水晶球</h3>
          <span id="egg-globe-count"></span>
        </div>
        <ul id="egg-globe-list" class="egg-list"></ul>
      </section>
      <label class="egg-sound"><input type="checkbox" id="egg-sound"> 播放彩蛋音效</label>
    </dialog>
    <dialog id="author-dialog" aria-labelledby="author-title">
      <header class="author-header">
        <h2 id="author-title">赞助/联系作者</h2>
        <form method="dialog"><button class="secondary-button" type="submit" autofocus>关闭</button></form>
      </header>
      <div class="author-switch" role="group" aria-label="作者菜单">
        <button class="secondary-button" type="button" aria-controls="author-contact" aria-pressed="true">联系作者</button>
        <button class="secondary-button" type="button" aria-controls="author-sponsor" aria-pressed="false">赞助作者</button>
      </div>
      <section id="author-contact" aria-label="联系作者">
        <ul class="author-contacts">
          <li><a href="${authorPage}" target="_blank" rel="noopener noreferrer">爱发电主页 · 联系作者获取定制化内容</a></li>
          <li><a href="mailto:${authorEmail}">${authorEmail}</a></li>
        </ul>
      </section>
      <section id="author-sponsor" aria-label="赞助作者" hidden>
        <a class="secondary-button author-link" href="${authorPage}" target="_blank" rel="noopener noreferrer">通过爱发电赞助</a>
        <div class="author-codes">
          <figure>
            <figcaption>微信收款码</figcaption>
            <img src="data:image/jpeg;base64,${wechat.toString('base64')}" width="1832" height="2320" alt="用微信扫一扫赞助作者">
          </figure>
          <figure>
            <figcaption>支付宝收款码</figcaption>
            <img src="data:image/jpeg;base64,${alipay.toString('base64')}" width="787" height="993" alt="用支付宝扫一扫赞助作者">
          </figure>
        </div>
      </section>
    </dialog>
${photoDialog.trimEnd()}`);
result = replace(result, '<!-- styles -->', oldStyles + '\n    <style>\n' + [css, cardCss, hotspotCss].join('\n') + '\n    </style>');
// The welcome is parsed before the embedded room images, WebGL bundle and gesture model.
result = replace(result, '<body>', '<body>\n' + welcome + '<script>\n' + opening + '</script>');
result = replace(result, '<main class="experience cabin-shell', '<main inert class="experience cabin-shell');
result = replace(result, '<!-- gesture license -->', '<!-- ' + license.replaceAll('--', '- -') + ' -->');
const configBlock = '<script type="application/json" id="cabin-animation-config">\n' +
  JSON.stringify(animationConfig, null, 2).replaceAll('<', '\\u003c') + '\n</script>';
result = replace(result, '<!-- scene -->', configBlock + '\n<script>\n' + bundle + '</script>');
result = replace(result, '<!-- gesture assets -->', model);

const output = process.argv[2]
  ? resolve(process.argv[2])
  : new URL('../index.html', import.meta.url);
await writeFile(output, result, 'utf8');
