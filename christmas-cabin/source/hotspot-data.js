import { roomObjects, treeHotspotPlacements, windowGlass } from './objects.js';

const rooms = new Map(roomObjects.map((item) => [item.id, item]));
export const hotspotTypes = {
  gift: '礼物盒', bauble: '装饰彩球', candy: '拐杖糖', stocking: '圣诞袜', fire: '壁炉火焰',
  candle: '蜡烛', wreath: '花环铃铛', music: '八音盒', cookie: '姜饼人', snowman: '窗外雪人',
  cocoa: '热可可杯', corner: '地板与角落装饰', window: '窗外雪橇', treeLights: '圣诞树彩灯',
};

function room(id, type, hint, feedback, localHit, options = {}) {
  const item = rooms.get(id);
  const { x, y, z } = item?.position ?? { x: 0, y: 0, z: 0 };
  const [dx, dy, width, height] = localHit;
  return {
    id, element: id, type, label: item?.name ?? id, trigger: 'click', feedback,
    hint, sound: false, once: false, space: z >= 4 ? 'front' : 'back',
    hit: [x + dx, y + dy, width, height], ...options,
  };
}

export const stockings = [
  { id: 'stocking-red', pivot: [125, 262], hit: [78, 260, 107, 167],
    outline: 'M123 261Q127 259 136 265L181 292Q186 296 182 304L172 320Q170 325 166 323L151 363Q147 375 154 389Q165 414 150 422Q137 433 120 418L93 398Q73 385 82 366L109 295Q105 293 111 282L118 267Z' },
  { id: 'stocking-cream', pivot: [232, 268], hit: [190, 267, 98, 157],
    outline: 'M228 267Q233 266 242 270L282 295Q289 298 285 306L275 324Q273 328 269 326L256 363Q249 378 258 391Q267 407 259 418Q250 429 235 421Q225 416 197 386Q186 378 193 365L217 299Q213 299 217 288L223 272Z' },
  { id: 'stocking-green', pivot: [333, 275], hit: [293, 274, 95, 152],
    outline: 'M328 274Q332 274 340 278L382 300Q387 303 384 309L375 327Q373 333 370 331L356 366Q351 380 358 394Q366 411 355 421Q344 430 330 418L302 391Q289 383 296 369L320 306Q316 304 321 291L324 279Z' },
];

export const candles = [
  { id: 'candle-tall', label: '壁炉台高蜡烛', x: 347.5, waxY: 184.4, flame: 14, hit: [337, 167, 19, 32] },
  { id: 'candle-right', label: '壁炉台右蜡烛', x: 367.4, waxY: 199.6, flame: 15, hit: [357, 181, 21, 59] },
  { id: 'candle-front', label: '壁炉台矮蜡烛', x: 345.1, waxY: 207, flame: 7, hit: [332, 199, 25, 39] },
];

const gifts = roomObjects.filter(({ type }) => type === 'gift');
const windowPosition = rooms.get('window').position;
const windowHit = [windowGlass.x - windowPosition.x, windowGlass.y - windowPosition.y,
  windowGlass.width, windowGlass.height];

const tree = Object.values(treeHotspotPlacements).flatMap(({ group, spots }) => spots.map((_, index) => {
  const candy = group === 'candy';
  const id = group + '-' + (index + 1);
  const color = group === 'red-bauble' ? '红' : '金';
  return {
    id, element: id, space: 'tree', type: candy ? 'candy' : 'bauble', trigger: 'click',
    label: (candy ? '拐杖糖' : color + '色彩球') + ' ' + (index + 1),
    feedback: candy ? 'candy' : 'bauble', hint: candy ? '甩出了一颗小星星。' : '彩球换上了新颜色。',
    once: !candy, sound: false,
  };
}));

export const hotspots = [
  ...gifts.map(({ id, position: { x, y }, appearance: { w, h, lidLanding: [lidX, lidY] } }) =>
    room(id, 'gift', '发现了一份惊喜。', 'gift', [-w * .5, -h * 1.28, w * 1.22, h * 1.28], {
      once: true, shape: 'box', hintBelow: true,
      hintLid: [x + lidX - w * .55, y + lidY - h * .62, w * 1.31, h * .62 + 2],
    })),
  ...tree,
  {
    id: 'tree-lights', space: 'tree', type: 'treeLights', trigger: 'click',
    label: '圣诞树彩灯', feedback: 'treeLights', hint: '彩灯亮了，飘出了爱心。', once: false, sound: false,
  },
  ...stockings.map(({ id, hit, outline }) => {
    const { x, y } = rooms.get(id).position;
    return room(id, 'stocking', '发现了一份惊喜。', 'stocking',
      [hit[0] - x, hit[1] - y, hit[2], hit[3]], { outline });
  }),
  room('fire-left', 'fire', '', 'fire', [119, 548, 83, 104], {
    label: '左侧火苗', shape: 'flame', hints: { off: '左侧炉火熄灭了。', on: '左侧炉火重新燃起。' },
  }),
  room('fire-right', 'fire', '', 'fire', [203, 552, 77, 100], {
    label: '右侧火苗', shape: 'flame', hints: { off: '右侧炉火熄灭了。', on: '右侧炉火重新燃起。' },
  }),
  ...candles.map(({ id, label, hit }) => room(id, 'candle', '烛光熄了。', 'candle', hit, {
    label, hints: { on: '烛光又亮了。', off: '烛光熄了。' }, shape: 'candle',
  })),
  room('wreath-bell-left', 'wreath', '左铃轻轻摇起来。', 'bell', [-11, -9, 22, 27], { shape: 'oval' }),
  room('wreath-bell-right', 'wreath', '右铃轻轻摇起来。', 'bell', [-11, -9, 22, 27], { shape: 'oval' }),
  room('music-box', 'music', '八音盒转了一圈。', 'music', [-29, -47, 63, 47], { sound: true, shape: 'box' }),
  ...['cookie', 'cookie-shelf', 'cookie-mantel', 'cookie-floor'].map((id) =>
    room(id, 'cookie', '姜饼人跳了一下，换了表情。', 'cookie', [-20, -34, 40, 40], { shape: 'oval' })),
  room('window', 'window', '圣诞老人乘着驯鹿雪橇飞过。', 'window', windowHit, { shape: 'window', hover: false }),
  ...['left', 'right'].map((side) => room('window-snowman-' + side, 'snowman',
    '雪人挥了挥手，雪飘得更快了。', 'snowman', [-13, -31, 29, 33], { shape: 'oval' })),
  ...['cocoa', 'cocoa-berry'].map((id) =>
    room(id, 'cocoa', '可可冒出了一颗暖暖的爱心。', 'cocoa', [-20, -42, 55, 44], { shape: 'cup', hintBelow: true })),
  room('pine-cone', 'corner', '松果在茶桌上弹了一下。', 'pinecone', [-17, -27, 34, 27], { shape: 'oval' }),
  room('corner-bow', 'corner', '红缎带抖了一下。', 'bow', [-27, -14, 54, 31], { shape: 'oval' }),
  room('pine-display', 'corner', '松果摆件转了半圈。', 'pinecone', [-17, -27, 34, 27], { shape: 'oval' }),
  room('shelf-book', 'corner', '小书翻开了一页。', 'book', [-13, -37, 27, 37]),
  room('corner-bell', 'corner', '墙角的铃铛摇了起来。', 'bell', [-14, -12, 28, 36], { shape: 'oval' }),
  room('rug-stitch', 'corner', '地毯的金线亮了一瞬。', 'stitch', [-20, -11, 40, 22], { shape: 'oval', trigger: 'hover' }),
];
