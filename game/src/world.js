// 潮线守灯人 —— 世界生成：椭圆盐沼孤岛、营地、信标、漂木堆与盐果丛。
import {
  WORLD_WIDTH, WORLD_HEIGHT, WOOD_PER_PILE, FRUIT_PER_BUSH,
} from './config.js';
import { makeRandom } from './random.js';

export const ISLAND_CX = 960;
export const ISLAND_CY = 640;
export const ISLAND_RX = 860;
export const ISLAND_RY = 540;
export const BEACON_X = 960;
export const BEACON_Y = 520;

export function isOnLand(x, y) {
  const dx = (x - ISLAND_CX) / ISLAND_RX;
  const dy = (y - ISLAND_CY) / ISLAND_RY;
  return dx * dx + dy * dy <= 1;
}

export function clampToLand(x, y, margin) {
  const dx = x - ISLAND_CX;
  const dy = y - ISLAND_CY;
  const k = Math.sqrt((dx / ISLAND_RX) ** 2 + (dy / ISLAND_RY) ** 2);
  if (k <= 1 - margin / ISLAND_RX) return { x, y };
  const scale = (1 - margin / ISLAND_RX) / k;
  return { x: ISLAND_CX + dx * scale, y: ISLAND_CY + dy * scale };
}

export function createWorld(seed) {
  const rng = makeRandom(seed);
  const world = {
    seed,
    beacon: { x: BEACON_X, y: BEACON_Y, repaired: false, hp: 60 },
    campfire: { x: 900, y: 600, lit: true },
    piles: [],
    bushes: [],
    debris: [],
    tufts: [],
    stones: [],
  };
  let guard = 0;
  while (world.piles.length < 9 && guard < 400) {
    guard += 1;
    const x = rng.range(220, WORLD_WIDTH - 220);
    const y = rng.range(220, WORLD_HEIGHT - 220);
    if (!isOnLand(x, y)) continue;
    if (Math.hypot(x - BEACON_X, y - BEACON_Y) < 190) continue;
    if (world.piles.some((p) => Math.hypot(p.x - x, p.y - y) < 150)) continue;
    world.piles.push({ x, y, kind: 'driftwood', yield: WOOD_PER_PILE, left: WOOD_PER_PILE, harvested: false });
  }
  guard = 0;
  while (world.bushes.length < 7 && guard < 400) {
    guard += 1;
    const x = rng.range(220, WORLD_WIDTH - 220);
    const y = rng.range(220, WORLD_HEIGHT - 220);
    if (!isOnLand(x, y)) continue;
    if (Math.hypot(x - BEACON_X, y - BEACON_Y) < 190) continue;
    if (world.bushes.some((b) => Math.hypot(b.x - x, b.y - y) < 160)) continue;
    if (world.piles.some((p) => Math.hypot(p.x - x, p.y - y) < 120)) continue;
    world.bushes.push({ x, y, kind: 'saltfruit', yield: FRUIT_PER_BUSH, left: FRUIT_PER_BUSH, harvested: false });
  }
  for (let i = 0; i < 90; i += 1) {
    const x = rng.range(160, WORLD_WIDTH - 160);
    const y = rng.range(160, WORLD_HEIGHT - 160);
    if (isOnLand(x, y)) world.tufts.push({ x, y, sway: rng.range(0, 6.28) });
  }
  for (let i = 0; i < 26; i += 1) {
    const x = rng.range(160, WORLD_WIDTH - 160);
    const y = rng.range(160, WORLD_HEIGHT - 160);
    if (isOnLand(x, y)) world.stones.push({ x, y, r: rng.range(6, 15) });
  }
  return world;
}

export function scatterDebris(world, x, y, count, rng) {
  for (let i = 0; i < count; i += 1) {
    world.debris.push({
      x: x + rng.range(-26, 26),
      y: y + rng.range(-18, 26),
      angle: rng.range(0, 6.28),
      len: rng.range(8, 20),
    });
  }
}
