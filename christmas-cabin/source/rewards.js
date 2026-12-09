import { rewardStarArt } from './hotspot-art.js';
import { launchConfetti } from './confetti.js';

const types = ['star', 'ribbons', 'lollipop'];
const messages = {
  star: '一颗发光的小星星弹了出来。',
  ribbons: '飞出了彩带和五彩纸片。',
  lollipop: '掉出了一根棒棒糖。',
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

function transient(item, frames, duration) {
  if (!duration) {
    setTimeout(() => item.remove(), 650);
    return;
  }
  item.animate(frames, { duration, fill: 'both', easing: 'cubic-bezier(.18,.55,.38,1)' })
    .finished.then(() => item.remove(), () => item.remove());
}

export function revealReward(spot, plane, duration, { rewardStarMs, rewardStarFadeStartMs = 4000 }) {
  const [left, top, width, height] = spot.hit;
  const gift = spot.type === 'gift';
  const x = left + width * (gift ? .43 : .45);
  const y = top + height * (gift ? .19 : .78);
  const size = Math.min(34, width * .56, height * .62);
  const variant = spot.reward;
  if (variant === 'star') {
    spot.rewardNode?.remove();
    const dy = gift ? -33 : 17;
    const item = particle(plane, variant, rewardStarArt(spot.id), size * 1.16, x, y + dy);
    spot.rewardNode = item;
    const visible = { opacity: 1, transform: 'translateY(0) scale(1)' };
    const fadeStart = Math.max(0, Math.min(rewardStarFadeStartMs, rewardStarMs));
    const frames = duration ? [
      { transform: 'translateY(' + (-dy) + 'px) scale(.22)', opacity: 0, easing: 'ease-out' },
      { ...visible, offset: Math.min(duration * .55, 340, fadeStart) / rewardStarMs },
    ] : [visible];
    frames.push({ ...visible, offset: fadeStart / rewardStarMs }, { ...visible, opacity: 0, offset: 1 });
    const remove = () => {
      item.remove();
      if (spot.rewardNode === item) delete spot.rewardNode;
    };
    item.animate(frames, { duration: rewardStarMs, fill: 'both' }).finished.then(remove, remove);
  }
  if (variant === 'ribbons') {
    launchConfetti(spot, plane, duration);
  }
  if (variant === 'lollipop') {
    const art = '<path d="M0 1V11" stroke="#f2d9a5" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cy="-4" r="7" fill="#ef746e" stroke="#ffceb3" stroke-width="1"/>' +
      '<path d="M5-5Q3-10-2-8Q-7-6-4-2Q0 2 3-2Q4-6 0-6Q-2-6-2-4" fill="none" stroke="#ffeace" stroke-width="1.5" stroke-linecap="round"/>';
    transient(particle(plane, variant, art, size, x, y), [
      { opacity: 0, transform: 'translateY(-5px) scale(.5)' },
      { opacity: 1, transform: 'translate(-7px,-24px) rotate(-25deg)', offset: .27 },
      { opacity: 1, transform: 'translate(13px,36px) rotate(95deg)', offset: .73 },
      { opacity: .83, transform: 'translate(24px,28px) rotate(120deg)', offset: .85 },
      { opacity: 0, transform: 'translate(29px,44px) rotate(153deg)' },
    ], duration ? duration + 420 : 0);
  }
  return messages[variant];
}
