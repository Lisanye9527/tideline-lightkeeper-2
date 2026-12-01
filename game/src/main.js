// 潮线守灯人 —— 主循环：输入、移动、采集、攻击、建造、昼夜与胜负。
import {
  WORLD_WIDTH, WORLD_HEIGHT, VIEW_WIDTH, VIEW_HEIGHT,
  PLAYER_RADIUS, PLAYER_SPEED, DAY_LENGTH, WIN_TIME,
  GATHER_RANGE, ATTACK_RANGE, ATTACK_ARC, ATTACK_DAMAGE,
  BUILD_RECIPES, BUILD_RANGE,
} from './config.js';
import { createWorld, isOnLand, clampToLand, scatterDebris, BEACON_X, BEACON_Y } from './world.js';
import { makeRandom } from './random.js';
import {
  createSurvival, tickSurvival, addItem, addFloat, countItem, eatFruit, hurtPlayer,
} from './survival.js';
import { createBuildState, tryPlace, placementCheck, blocksMovement, updateBuildMessage } from './building.js';
import { createCrabHorde, tickCrabs, hitCrabs } from './enemies.js';
import { drawGame, phaseOf } from './render.js';
import { stageShot } from './shots.js';
import { createAudio, enableAudio, playPickup, playHit, playBuild, playHurt } from './audio.js';

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const shotName = params.get('shot') || '';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const game = {
  time: 0,
  phase: 'day',
  started: false,
  over: false,
  won: false,
  shake: 0,
  crabsDefeated: 0,
  seed,
  rng: makeRandom(seed),
  world: createWorld(seed),
  survival: createSurvival(),
  build: createBuildState(),
  horde: createCrabHorde(),
  audio: createAudio(),
  player: {
    x: BEACON_X, y: BEACON_Y + 120,
    facing: -Math.PI / 2, swing: 0, swingTimer: 0,
    gatherTimer: 0, attackTimer: 0,
  },
  keys: {},
  mouse: { x: VIEW_WIDTH / 2, y: VIEW_HEIGHT / 2, worldX: 960, worldY: 640 },
  shotMode: shotName !== '',
};

function worldMouse() {
  const camX = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, game.player.x - VIEW_WIDTH / 2));
  const camY = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, game.player.y - VIEW_HEIGHT / 2));
  return { x: camX + game.mouse.x, y: camY + game.mouse.y };
}

function nearestResource() {
  const p = game.player;
  let best = null;
  let bestD = GATHER_RANGE;
  for (const pile of game.world.piles) {
    if (pile.harvested) continue;
    const d = Math.hypot(pile.x - p.x, pile.y - p.y);
    if (d < bestD) { best = pile; bestD = d; }
  }
  for (const bush of game.world.bushes) {
    if (bush.harvested) continue;
    const d = Math.hypot(bush.x - p.x, bush.y - p.y);
    if (d < bestD) { best = bush; bestD = d; }
  }
  return best;
}

function gatherResource() {
  const target = nearestResource();
  if (!target) return;
  const p = game.player;
  p.facing = Math.atan2(target.y - p.y, target.x - p.x);
  if (target.kind === 'driftwood') {
    addItem(game.survival, 'driftwood', target.yield);
    addFloat(game.survival, target.x, target.y - 24, `+${target.yield} 漂木`, '#ffd98a');
    scatterDebris(game.world, target.x, target.y, 7, game.rng);
    playPickup(game.audio);
  } else {
    addItem(game.survival, 'saltfruit', target.yield);
    addFloat(game.survival, target.x, target.y - 24, `+${target.yield} 盐果`, '#ffe9a8');
    playPickup(game.audio);
  }
  target.harvested = true;
  target.left = 0;
}

function attack() {
  const p = game.player;
  if (p.attackTimer > 0) return;
  p.attackTimer = 0.45;
  p.swing = 0.22;
  const before = game.horde.crabs.filter((c) => c.state === 'dead').length;
  const hits = hitCrabs(game.horde, p.x, p.y, p.facing, ATTACK_RANGE, ATTACK_ARC, ATTACK_DAMAGE, game.survival);
  const after = game.horde.crabs.filter((c) => c.state === 'dead').length;
  game.crabsDefeated += after - before;
  if (hits > 0) playHit(game.audio);
}

function tryBuildAt(wx, wy) {
  const kind = game.build.selected;
  if (kind === 'beacon') {
    const ok = tryPlace(game.build, game.world, game.player, 'beacon', BEACON_X, BEACON_Y, game.survival);
    if (ok) playBuild(game.audio);
    return;
  }
  const ok = tryPlace(game.build, game.world, game.player, kind, wx, wy, game.survival);
  if (ok) playBuild(game.audio);
}

function step(dt) {
  const p = game.player;
  p.attackTimer = Math.max(0, p.attackTimer - dt);
  p.swing = Math.max(0, p.swing - dt);
  p.gatherTimer = Math.max(0, p.gatherTimer - dt);
  game.shake = Math.max(0, game.shake - dt * 22);
  let mx = 0;
  let my = 0;
  if (game.keys['KeyW'] || game.keys['ArrowUp']) my -= 1;
  if (game.keys['KeyS'] || game.keys['ArrowDown']) my += 1;
  if (game.keys['KeyA'] || game.keys['ArrowLeft']) mx -= 1;
  if (game.keys['KeyD'] || game.keys['ArrowRight']) mx += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    const nx = p.x + (mx / len) * PLAYER_SPEED * dt;
    const ny = p.y + (my / len) * PLAYER_SPEED * dt;
    p.facing = Math.atan2(my, mx);
    const onLand = isOnLand(nx, ny);
    const blocked = blocksMovement(game.build, nx, ny, PLAYER_RADIUS);
    if (onLand && !blocked) {
      p.x = nx;
      p.y = ny;
    } else if (onLand) {
      const tryX = isOnLand(nx, p.y) && !blocksMovement(game.build, nx, p.y, PLAYER_RADIUS);
      const tryY = isOnLand(p.x, ny) && !blocksMovement(game.build, p.x, ny, PLAYER_RADIUS);
      if (tryX) p.x = nx;
      else if (tryY) p.y = ny;
    }
    const clamped = clampToLand(p.x, p.y, 30);
    p.x = clamped.x;
    p.y = clamped.y;
  }
  const wm = worldMouse();
  game.mouse.worldX = wm.x;
  game.mouse.worldY = wm.y;
  if (game.build.open) {
    const check = placementCheck(game.build, game.world, p, game.build.selected, wm.x, wm.y, game.survival);
    game.build.ghost = { x: wm.x, y: wm.y };
    game.build.ghostOk = check.ok;
  } else {
    game.build.ghost = null;
  }
  tickSurvival(game.survival, dt);
  if (game.survival.dead && !game.over) {
    game.over = true;
    game.won = false;
    playHurt(game.audio);
  }
  tickCrabs(game.horde, dt, game);
  updateBuildMessage(game.build, dt);
  game.time += dt;
  game.phase = phaseOf(game.time);
  if (!game.over && game.world.beacon.repaired && game.time >= WIN_TIME) {
    game.over = true;
    game.won = true;
  }
}

function resetGame() {
  const keepSeed = game.seed;
  game.world = createWorld(keepSeed);
  game.survival = createSurvival();
  game.build = createBuildState();
  game.horde = createCrabHorde();
  game.rng = makeRandom(keepSeed);
  game.time = 0;
  game.phase = 'day';
  game.over = false;
  game.won = false;
  game.crabsDefeated = 0;
  game.player.x = BEACON_X;
  game.player.y = BEACON_Y + 120;
  game.player.facing = -Math.PI / 2;
  game.started = true;
}

window.addEventListener('keydown', (e) => {
  enableAudio(game.audio);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (!game.started) { game.started = true; return; }
  if (game.over && e.code === 'KeyR') { resetGame(); return; }
  game.keys[e.code] = true;
  if (e.code === 'KeyE' && game.player.gatherTimer <= 0) {
    game.player.gatherTimer = 0.5;
    gatherResource();
  }
  if (e.code === 'KeyB') {
    game.build.open = !game.build.open;
    if (!game.build.open) game.build.ghost = null;
  }
  if (e.code === 'Digit1') {
    if (game.build.open) game.build.selected = 'brazier';
    else if (eatFruit(game.survival)) addFloat(game.survival, game.player.x, game.player.y - 30, '+25 饥饿', '#8fe08f');
  }
  if (e.code === 'Digit2' && game.build.open) game.build.selected = 'barricade';
  if (e.code === 'Digit3' && game.build.open) game.build.selected = 'beacon';
  if (e.code === 'KeyR' && !game.over) resetGame();
  if (e.code === 'Escape') game.build.open = false;
});

window.addEventListener('keyup', (e) => {
  game.keys[e.code] = false;
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  game.mouse.x = (e.clientX - rect.left) * (VIEW_WIDTH / rect.width);
  game.mouse.y = (e.clientY - rect.top) * (VIEW_HEIGHT / rect.height);
});

canvas.addEventListener('mousedown', (e) => {
  enableAudio(game.audio);
  if (!game.started) { game.started = true; return; }
  if (game.over) return;
  if (game.build.open) {
    const wm = worldMouse();
    tryBuildAt(wm.x, wm.y);
    return;
  }
  const wm = worldMouse();
  game.player.facing = Math.atan2(wm.y - game.player.y, wm.x - game.player.x);
  attack();
});

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.started && !game.over && !game.shotMode) step(dt);
  if (game.started && !game.over && game.shotMode) {
    // 截图模式：定格在布景状态，只让漂浮字与火光呼吸，不推进时间。
    for (const f of game.survival.floats) f.life = Math.max(f.life, 1.2);
  }
  drawGame(ctx, game);
  requestAnimationFrame(loop);
}

if (game.shotMode) {
  stageShot(shotName, game);
  game.started = true;
  document.body.style.overflow = 'hidden';
  const wrap = document.getElementById('wrap');
  if (wrap) wrap.style.padding = '0';
  const help = document.getElementById('help');
  if (help) help.style.display = 'none';
  drawGame(ctx, game);
}
requestAnimationFrame(loop);
