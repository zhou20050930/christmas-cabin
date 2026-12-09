import { rewardLollipopArt, rewardStarArt } from './hotspot-art.js';
import { launchConfetti } from './confetti.js';

const types = ['star', 'ribbons', 'lollipop'];
const messages = {
  star: '一颗发光的小星星弹了出来。',
  ribbons: '飞出了彩带和五彩纸片。',
  lollipop: '蹦出了一根亮晶晶的棒棒糖。',
};

export function assignRewards(spots) {
  for (const type of ['gift', 'stocking']) {
    const group = spots.filter((spot) => spot.type === type);
    const rewards = group.map((_, index) => types[index % types.length]);
    for (let index = rewards.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [rewards[index], rewards[other]] = [rewards[other], rewards[index]];
    }
    group.forEach((spot, index) => { spot.reward = rewards[index]; });
  }
}

function particle(plane, variant, art, size, x, y) {
  const item = document.createElement('span');
  item.className = 'hotspot-reward';
  item.dataset.reward = variant;
  item.setAttribute('aria-hidden', 'true');
  item.innerHTML = '<svg viewBox="-12 -12 24 24">' + art + '</svg>';
  Object.assign(item.style, { width: size + 'px', height: size + 'px', left: x - size / 2 + 'px', top: y - size / 2 + 'px' });
  plane.append(item);
  return item;
}

function playReward(spot, item, frames, duration) {
  spot.rewardNode?.remove();
  spot.rewardNode = item;
  const remove = () => {
    item.remove();
    if (spot.rewardNode === item) delete spot.rewardNode;
  };
  item.animate(frames, { duration, fill: 'both' }).finished.then(remove, remove);
}

export function revealReward(spot, plane, duration, { rewardStarMs, rewardStarFadeStartMs = 4000, rewardLollipopMs = 3400 }) {
  const [left, top, width, height] = spot.hit;
  const gift = spot.type === 'gift';
  const size = Math.min(34, width * .56, height * .62);
  const variant = spot.reward;
  if (variant === 'star') {
    const x = left + width * (gift ? .43 : .45);
    const y = top + height * (gift ? .19 : .78);
    const dy = gift ? -33 : 17;
    const item = particle(plane, variant, rewardStarArt(spot.id), size * 1.16, x, y + dy);
    const visible = { opacity: 1, transform: 'translateY(0) scale(1)' };
    const fadeStart = Math.max(0, Math.min(rewardStarFadeStartMs, rewardStarMs));
    const frames = duration ? [
      { transform: 'translateY(' + (-dy) + 'px) scale(.22)', opacity: 0, easing: 'ease-out' },
      { ...visible, offset: Math.min(duration * .55, 340, fadeStart) / rewardStarMs },
    ] : [visible];
    frames.push({ ...visible, offset: fadeStart / rewardStarMs }, { ...visible, opacity: 0, offset: 1 });
    playReward(spot, item, frames, rewardStarMs);
  }
  if (variant === 'ribbons') {
    launchConfetti(spot, plane, duration);
  }
  if (variant === 'lollipop') {
    const openingX = left + width * (gift ? .5 : .67);
    const openingY = top + height * (gift ? .12 : .11);
    const lift = gift ? 71 : 103;
    const side = gift && openingX < 800 ? -1 : 1;
    const pose = (dx, dy, tilt, scale = 1) => 'translate(' + dx * side + 'px,' + dy + 'px) rotate(' +
      tilt * side + 'deg) scale(' + scale + ')';
    const item = particle(plane, variant, rewardLollipopArt(spot.id), size * 1.32, openingX, openingY);
    item.style.setProperty('--reward-time', rewardLollipopMs + 'ms');
    const rest = { opacity: 1, transform: pose(16, (gift ? -.68 : -.87) * lift, 8) };
    const frames = duration ? [
      { opacity: 0, transform: pose(0, 0, -8, .28), easing: 'cubic-bezier(.18,.72,.26,1)' },
      { opacity: 1, transform: pose(9, -lift, -16, 1.08), offset: .17, easing: 'ease-in-out' },
      { opacity: 1, transform: pose(17, -.84 * lift, 12), offset: .39, easing: 'ease-in-out' },
      { opacity: 1, transform: pose(24, -.72 * lift, -4), offset: .64, easing: 'ease-in' },
      { opacity: 0, transform: pose(38, -.31 * lift, 21, .88) },
    ] : [rest, { ...rest, offset: .64 }, { ...rest, opacity: 0 }];
    playReward(spot, item, frames, rewardLollipopMs);
  }
  return messages[variant];
}
