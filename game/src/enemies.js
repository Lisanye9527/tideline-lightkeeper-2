// 潮线守灯人 —— 潮蟹：夜间生成，追逐、攻击、受击、死亡四种状态。
import {
  CRAB_SPAWN_INTERVAL, CRAB_MAX_ALIVE, CRAB_SPEED, CRAB_HP, CRAB_DAMAGE,
  WORLD_WIDTH, WORLD_HEIGHT,
} from './config.js';
import { isOnLand, ISLAND_CX, ISLAND_CY, ISLAND_RX, ISLAND_RY } from './world.js';
import { hurtPlayer } from './survival.js';

export const CRAB_CHASE = 'chase';
export const CRAB_ATTACK = 'attack';
export const CRAB_HURT = 'hurt';
export const CRAB_DEAD = 'dead';

export function createCrabHorde() {
  return { crabs: [], spawnTimer: 4, totalSpawned: 0 };
}

export function spawnCrab(horde, rng) {
  const angle = rng.next() * Math.PI * 2;
  const x = ISLAND_CX + Math.cos(angle) * (ISLAND_RX + 60);
  const y = ISLAND_CY + Math.sin(angle) * (ISLAND_RY + 60);
  const crab = {
    x, y, hp: CRAB_HP, maxHp: CRAB_HP,
    state: CRAB_CHASE, stateTime: 0,
    attackTimer: 0, target: 'player', flash: 0,
    legPhase: rng.next() * 6.28, size: 15 + rng.next() * 5,
  };
  horde.crabs.push(crab);
  horde.totalSpawned += 1;
  return crab;
}

export function tickCrabs(horde, dt, game) {
  const { world, build, player, survival, rng } = game;
  const isNight = game.phase === 'night';
  if (isNight) {
    horde.spawnTimer -= dt;
    if (horde.spawnTimer <= 0) {
      horde.spawnTimer = CRAB_SPAWN_INTERVAL;
      if (horde.crabs.filter((c) => c.state !== CRAB_DEAD).length < CRAB_MAX_ALIVE) {
        spawnCrab(horde, rng);
      }
    }
  }
  for (const crab of horde.crabs) {
    if (crab.state === CRAB_DEAD) continue;
    crab.stateTime += dt;
    crab.flash = Math.max(0, crab.flash - dt);
    if (crab.state === CRAB_HURT) {
      if (crab.stateTime > 0.25) { crab.state = CRAB_CHASE; crab.stateTime = 0; }
      continue;
    }
    // 选目标：最近的路障若挡在去玩家的路上就先啃路障，否则追玩家。
    let tx = player.x;
    let ty = player.y;
    let target = 'player';
    let targetStruct = null;
    for (const s of build.structures) {
      if (s.kind !== 'barricade') continue;
      const dCrab = Math.hypot(s.x - crab.x, s.y - crab.y);
      const dPlayer = Math.hypot(s.x - player.x, s.y - player.y);
      if (dCrab < 90 && dPlayer < Math.hypot(player.x - crab.x, player.y - crab.y)) {
        tx = s.x; ty = s.y; target = 'barricade'; targetStruct = s;
      }
    }
    const dx = tx - crab.x;
    const dy = ty - crab.y;
    const dist = Math.hypot(dx, dy) || 1;
    const reach = (target === 'player' ? 26 : 30) + crab.size;
    if (dist <= reach) {
      crab.state = CRAB_ATTACK;
      crab.attackTimer -= dt;
      if (crab.attackTimer <= 0) {
        crab.attackTimer = 1.1;
        if (target === 'player') {
          hurtPlayer(survival, CRAB_DAMAGE);
          game.shake = 5;
        } else if (targetStruct) {
          targetStruct.hp -= CRAB_DAMAGE;
          if (targetStruct.hp <= 0) {
            build.structures = build.structures.filter((s) => s !== targetStruct);
          }
        }
      }
    } else {
      crab.state = CRAB_CHASE;
      const step = CRAB_SPEED * dt;
      let nx = crab.x + (dx / dist) * step;
      let ny = crab.y + (dy / dist) * step;
      const blocker = build.structures.find(
        (s) => s.kind === 'barricade' && s !== targetStruct && Math.hypot(s.x - nx, s.y - ny) < s.radius + crab.size - 4,
      );
      if (blocker) {
        const bx = nx - blocker.x;
        const by = ny - blocker.y;
        const bd = Math.hypot(bx, by) || 1;
        nx = blocker.x + (bx / bd) * (blocker.radius + crab.size - 4);
        ny = blocker.y + (by / bd) * (blocker.radius + crab.size - 4);
      }
      crab.x = Math.max(20, Math.min(WORLD_WIDTH - 20, nx));
      crab.y = Math.max(20, Math.min(WORLD_HEIGHT - 20, ny));
      crab.legPhase += dt * 9;
    }
  }
  horde.crabs = horde.crabs.filter((c) => c.state !== CRAB_DEAD || c.stateTime < 0.6);
}

export function hitCrabs(horde, x, y, facing, range, arc, damage, survival) {
  let hits = 0;
  for (const crab of horde.crabs) {
    if (crab.state === CRAB_DEAD) continue;
    const dx = crab.x - x;
    const dy = crab.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist > range + crab.size) continue;
    let angle = Math.atan2(dy, dx) - facing;
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;
    if (Math.abs(angle) > arc / 2 && dist > 30) continue;
    crab.hp -= damage;
    crab.flash = 0.18;
    crab.x += (dx / (dist || 1)) * 14;
    crab.y += (dy / (dist || 1)) * 14;
    hits += 1;
    if (crab.hp <= 0) {
      crab.state = CRAB_DEAD;
      crab.stateTime = 0;
      addFloatNear(survival, crab.x, crab.y, '潮蟹被打退了');
    } else {
      crab.state = CRAB_HURT;
      crab.stateTime = 0;
    }
  }
  return hits;
}

function addFloatNear(survival, x, y, text) {
  survival.floats.push({ x, y, text, tone: '#ffd98a', life: 1.2 });
}
