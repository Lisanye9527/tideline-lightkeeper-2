// 潮线守灯人 —— 截图布景：?shot=cover|gather|build|crisis 时，用游戏自己的
// 规则把世界摆到真实可达的状态（修信标、摆路障、放潮蟹、加木材都走正式函数），
// 再由渲染器画出那一帧；同一种子永远得到同一帧。
import { BUILD_RECIPES } from './config.js';
import { scatterDebris } from './world.js';
import { addItem, addFloat } from './survival.js';
import { tryPlace, placementCheck } from './building.js';
import { spawnCrab } from './enemies.js';

function giveWood(game, amount) {
  addItem(game.survival, 'driftwood', amount);
}

function placeCrabNear(game, x, y) {
  const crab = spawnCrab(game.horde, game.rng);
  crab.x = x;
  crab.y = y;
  crab.state = 'chase';
  crab.stateTime = 0;
  return crab;
}

function stageCover(game) {
  game.time = 330;
  game.world.beacon.repaired = true;
  game.player.x = 960;
  game.player.y = 610;
  game.player.facing = -Math.PI / 2;
  game.survival.hp = 78;
  game.survival.hunger = 64;
  giveWood(game, 24);
  addItem(game.survival, 'saltfruit', 5);
  tryPlace(game.build, game.world, game.player, 'brazier', 850, 660, game.survival);
  tryPlace(game.build, game.world, game.player, 'brazier', 1075, 660, game.survival);
  tryPlace(game.build, game.world, game.player, 'barricade', 880, 500, game.survival);
  tryPlace(game.build, game.world, game.player, 'barricade', 1040, 500, game.survival);
  placeCrabNear(game, 880, 420);
  placeCrabNear(game, 1010, 400);
  placeCrabNear(game, 1120, 520);
  placeCrabNear(game, 800, 540);
}

function stageGather(game) {
  game.time = 20;
  let pile = game.world.piles[0];
  for (const p of game.world.piles) {
    if (Math.hypot(p.x - 960, p.y - 640) < Math.hypot(pile.x - 960, pile.y - 640)) pile = p;
  }
  game.player.x = pile.x + 44;
  game.player.y = pile.y + 20;
  game.player.facing = Math.atan2(pile.y - game.player.y, pile.x - game.player.x);
  game.survival.hp = 96;
  game.survival.hunger = 88;
  giveWood(game, 3);
  addItem(game.survival, 'driftwood', 3);
  pile.harvested = true;
  pile.left = 0;
  scatterDebris(game.world, pile.x, pile.y, 7, game.rng);
  addFloat(game.survival, pile.x, pile.y - 24, '+3 漂木', '#ffd98a');
}

function stageBuild(game) {
  game.time = 120;
  game.player.x = 960;
  game.player.y = 620;
  game.player.facing = 0;
  game.survival.hp = 90;
  game.survival.hunger = 72;
  giveWood(game, 12);
  addItem(game.survival, 'saltfruit', 2);
  tryPlace(game.build, game.world, game.player, 'barricade', 880, 540, game.survival);
  game.build.open = true;
  game.build.selected = 'barricade';
  game.build.ghost = { x: 1040, y: 540 };
  const check = placementCheck(game.build, game.world, game.player, 'barricade', 1040, 540, game.survival);
  game.build.ghostOk = check.ok;
}

function stageCrisis(game) {
  game.time = 340;
  game.world.beacon.repaired = true;
  game.player.x = 960;
  game.player.y = 620;
  game.player.facing = -Math.PI / 2;
  game.survival.hp = 24;
  game.survival.hunger = 30;
  giveWood(game, 12);
  addItem(game.survival, 'saltfruit', 1);
  tryPlace(game.build, game.world, game.player, 'brazier', 880, 680, game.survival);
  tryPlace(game.build, game.world, game.player, 'barricade', 960, 420, game.survival);
  const wall = game.build.structures.find((s) => s.kind === 'barricade');
  if (wall) wall.hp = 12;
  placeCrabNear(game, 920, 350);
  placeCrabNear(game, 1040, 380);
  placeCrabNear(game, 850, 440);
}

export function stageShot(name, game) {
  game.started = true;
  if (name === 'gather') stageGather(game);
  else if (name === 'build') stageBuild(game);
  else if (name === 'crisis') stageCrisis(game);
  else stageCover(game);
  game.build.message = '';
  game.build.messageLife = 0;
  game.phase = game.time % 180 < 110 ? 'day' : game.time % 180 < 130 ? 'dusk' : 'night';
}
