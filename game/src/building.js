// 潮线守灯人 —— 建造：火盆、路障、修信标；放置前验距离、碰撞与木材。
import { BUILD_RECIPES, BUILD_RANGE } from './config.js';
import { countItem, spendItem } from './survival.js';
import { isOnLand as landCheck } from './world.js';

export function createBuildState() {
  return {
    open: false,
    selected: 'barricade',
    structures: [],
    ghost: null,
    ghostOk: false,
    message: '',
    messageLife: 0,
  };
}

export function placementCheck(build, world, player, kind, x, y, survival) {
  const recipe = BUILD_RECIPES[kind];
  if (!recipe) return { ok: false, why: '没有这种建造' };
  if (kind === 'beacon') {
    const d = Math.hypot(x - world.beacon.x, y - world.beacon.y);
    if (d > 90) return { ok: false, why: '走到信标旁再修' };
    if (world.beacon.repaired) return { ok: false, why: '信标已经修好了' };
  } else {
    if (!landCheck(x, y)) return { ok: false, why: '只能建在陆地上' };
    if (Math.hypot(x - player.x, y - player.y) > BUILD_RANGE) return { ok: false, why: '离你太远了' };
    if (Math.hypot(x - world.beacon.x, y - world.beacon.y) < 70) return { ok: false, why: '别挡住信标' };
    for (const s of build.structures) {
      if (Math.hypot(s.x - x, s.y - y) < s.radius + recipe.radius + 6) return { ok: false, why: '这里已经有东西了' };
    }
    for (const p of world.piles) {
      if (!p.harvested && Math.hypot(p.x - x, p.y - y) < 52) return { ok: false, why: '会压住资源堆' };
    }
    for (const b of world.bushes) {
      if (!b.harvested && Math.hypot(b.x - x, b.y - y) < 52) return { ok: false, why: '会压住果丛' };
    }
  }
  if (countItem(survival, 'driftwood') < recipe.wood) {
    return { ok: false, why: `漂木不够，需要 ${recipe.wood} 木` };
  }
  return { ok: true, why: '' };
}

export function tryPlace(build, world, player, kind, x, y, survival) {
  const check = placementCheck(build, world, player, kind, x, y, survival);
  if (!check.ok) {
    build.message = check.why;
    build.messageLife = 2;
    return false;
  }
  const recipe = BUILD_RECIPES[kind];
  spendItem(survival, 'driftwood', recipe.wood);
  if (kind === 'beacon') {
    world.beacon.repaired = true;
    build.message = '信标修好了！守到黎明就能回家';
  } else if (kind === 'brazier') {
    build.structures.push({ kind, x, y, radius: recipe.radius, light: recipe.light, hp: 30, maxHp: 30 });
    build.message = '火盆点起来了';
  } else {
    build.structures.push({ kind, x, y, radius: recipe.radius, hp: recipe.hp, maxHp: recipe.hp });
    build.message = '路障立好了';
  }
  build.messageLife = 2.5;
  return true;
}

export function blocksMovement(build, x, y, radius) {
  for (const s of build.structures) {
    if (s.kind === 'barricade' && Math.hypot(s.x - x, s.y - y) < s.radius + radius) return s;
  }
  return null;
}

export function updateBuildMessage(build, dt) {
  if (build.messageLife > 0) {
    build.messageLife -= dt;
    if (build.messageLife <= 0) build.message = '';
  }
}
