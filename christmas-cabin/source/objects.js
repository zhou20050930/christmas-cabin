// 小屋中所有可定位道具共享 id、type、name、position 与 appearance。
// 小屋坐标对应底图的 1600×900 画板，树冠挂件使用树本地的三维坐标。
export const ROOM_WIDTH = 1600;
export const ROOM_HEIGHT = 900;

export const windowGlass = { x: 1248, y: 106, width: 250, height: 327 };

function object(id, type, name, x, y, z, appearance = {}) {
  return { id, type, name, position: { x, y, z }, appearance };
}

export const treePlacement = object('christmas-tree', 'tree', '金丝常青圣诞树', 800, 781, 4);
export const treeParts = {
  greenery: object('tree-branches', 'canopy', '分层松枝树冠', 0, 0, 0),
  star: object('tree-star', 'topper', '金色五角星', 0, 6.34, 0),
  ribbon: object('tree-light-ribbon', 'lights', '盘绕树身的暖黄串灯', 0, 0, 0),
};

export const roomObjects = [
  // 这几项已经绘在用户提供的图上。保留定位数据，后续可添加热点。
  object('fireplace', 'backdrop', '石砌壁炉', 225, 530, 0, { width: 435, height: 740 }),
  object('floor', 'backdrop', '实木地板', 800, 800, 0, { width: 1600, height: 210 }),
  object('window', 'backdrop', '雪夜木窗', 1380, 275, 0, { width: 245, height: 370 }),
  object('stocking-red', 'backdrop', '红色针织圣诞袜', 133, 338, 0),
  object('stocking-cream', 'backdrop', '米色针织圣诞袜', 243, 342, 0),
  object('stocking-green', 'backdrop', '绿色针织圣诞袜', 339, 345, 0),
  object('mantel-candles', 'backdrop', '壁炉台蜡烛', 333, 209, 0),
  object('side-chair', 'backdrop', '皮质扶手椅', 1395, 635, 0),

  object('wood-shelf', 'shelf', '松木墙架与书柜', 499, 352, 1),
  object('mantel-wreath', 'wreath', '松枝花环', 192, 137, 1),
  object('mantel-figure', 'figure', '壁炉台迷你雪人', 411, 233, 1),
  object('wall-lights-left', 'stringLights', '左侧暖黄串灯', 467, 59, 1, { width: 238, dip: 44, phase: 0 }),
  object('wall-lights-middle', 'stringLights', '中央暖黄串灯', 705, 59, 1, { width: 234, dip: 49, phase: 2 }),
  object('wall-lights-right', 'stringLights', '右侧暖黄串灯', 939, 60, 1, { width: 232, dip: 44, phase: 4 }),
  object('rug', 'rug', '红色花纹地毯', 800, 800, 2),
  object('fire', 'fire', '炉膛余烬', 190, 660, 2),

  // lidLanding 是相对盒底的水平滑移和落地纵深。
  object('gift-ruby', 'gift', '宝石红礼物盒', 506, 795, 5, { w: 72, h: 56, fill: '#913a32', side: '#52201d', top: '#c4674c', ribbon: '#ebca8d', lidLanding: [-20, 34] }),
  object('gift-gold', 'gift', '金棕色礼物盒', 607, 818, 5, { w: 54, h: 41, fill: '#af7842', side: '#704322', top: '#d7a568', ribbon: '#783c34', lidLanding: [-24, 34] }),
  object('gift-green', 'gift', '松绿礼物盒', 710, 837, 5, { w: 78, h: 46, fill: '#45624b', side: '#293d31', top: '#768d67', ribbon: '#e3bd75', lidLanding: [-30, 35] }),
  object('gift-claret', 'gift', '酒红礼物盒', 845, 839, 5, { w: 76, h: 56, fill: '#77363e', side: '#481f29', top: '#a65b58', ribbon: '#e9cb8d', lidLanding: [61, 25] }),
  object('gift-cream', 'gift', '奶油色礼物盒', 951, 821, 5, { w: 58, h: 39, fill: '#ab8251', side: '#6f533d', top: '#e4bb84', ribbon: '#76332d', lidLanding: [60, 37] }),
  object('gift-blue', 'gift', '雾蓝礼物盒', 1057, 799, 5, { w: 67, h: 50, fill: '#49616b', side: '#30434d', top: '#78909a', ribbon: '#cba771', lidLanding: [74, 29] }),

  object('wood-table', 'table', '扶手椅旁的圣诞茶桌', 1264, 839, 5),
  object('cookie', 'gingerbread', '茶桌姜饼人', 1203, 765, 6),
  object('cookie-shelf', 'gingerbread', '书架姜饼人', 535, 464, 3, { small: true }),
  object('cookie-mantel', 'gingerbread', '壁炉台姜饼人', 117, 222, 3, { small: true }),
  object('cookie-floor', 'gingerbread', '地板姜饼人', 447, 794, 6, { small: true }),
  object('cocoa', 'cocoa', '热可可杯', 1241, 752, 6),
  object('cocoa-berry', 'cocoa', '莓红热可可杯', 1288, 755, 6, { berry: true }),
  object('pine-cone', 'pinecone', '茶桌松果', 1302, 783, 6),
  object('pine-display', 'pinecone', '壁炉台松果摆件', 401, 266, 3),
  object('corner-bow', 'bow', '墙边红蝴蝶结', 484, 567, 3),
  object('shelf-book', 'book', '书架小书', 466, 462, 3),
  object('corner-bell', 'bell', '墙角铃铛', 1130, 179, 3),
  object('rug-stitch', 'stitch', '地毯金线花纹', 1083, 828, 3),
  object('wreath-bell-left', 'bell', '花环左铃', 161, 151, 3, { small: true }),
  object('wreath-bell-right', 'bell', '花环右铃', 220, 145, 3, { small: true }),
  object('window-snowman-left', 'snowman', '左窗雪人', 1315, 421, 3),
  object('window-snowman-right', 'snowman', '右窗雪人', 1415, 398, 3, { red: true }),
  object('music-box', 'musicbox', '八音盒', 1335, 760, 6),
];

const treeHangers = [
  { type: 'bauble', name: '红色彩球', color: 0x9d201a, height: .14, angle: .94, count: 8 },
  { type: 'bauble', name: '金色彩球', color: 0xca913e, height: .20, angle: 1.31, count: 7 },
  { type: 'bow', name: '丝绒蝴蝶结', color: 0x8b201a, height: .15, angle: 1.72, count: 8 },
  { type: 'candy', name: '拐杖糖', color: 0xfbdec1, height: .10, angle: 1.13, count: 7 },
  { type: 'snowflake', name: '雪花吊饰', color: 0xffe7b9, height: .11, angle: 1.65, count: 7 },
];

// 初始朝向下，每个挂件占用独立的树冠位置。
export const treeHotspotPlacements = {
  0x9d201a: { group: 'red-bauble', spots: [[.14, 2.36], [.39, .80], [.57, 2.28], [.81, 1.20]] },
  0xca913e: { group: 'gold-bauble', spots: [[.17, .54], [.33, 1.70], [.60, .78], [.71, 1.83]] },
  0xfbdec1: { group: 'candy', spots: [[.23, 1.33], [.43, 2.56], [.54, 1.37], [.71, .69]] },
};

export function makeTreeObjects(onTree) {
  return treeHangers.flatMap((item) => Array.from({ length: item.count }, (_, index) => {
    const group = treeHotspotPlacements[item.color];
    const spot = group?.spots[index];
    const height = spot?.[0] ?? item.height + index / (item.count - 1) * (.83 - item.height);
    const angle = spot?.[1] ?? (index % 3 === 0 ? item.angle + index * .096 : item.angle + index * 2.29);
    const [x, y, z] = onTree(height, angle, spot ? 1.21 : 1.12);
    const id = spot ? group.group + '-' + (index + 1) : item.type + '-' + item.color + '-' + index;
    return object(id, item.type, item.name, x, y, z, {
      color: item.color,
      size: (1 - height * .59) * ([1, .92, 1.11][index % 3]),
      angle: [-.18, .12, -.06, .31][index % 4],
      hotspot: Boolean(spot),
    });
  }));
}
