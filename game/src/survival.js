// 潮线守灯人 —— 生存数值：生命、饥饿、六格背包与漂浮提示。
import {
  PLAYER_MAX_HP, PLAYER_MAX_HUNGER, HUNGER_DRAIN_PER_SECOND,
  STARVE_DAMAGE_PER_SECOND, FRUIT_HUNGER_RESTORE,
  INVENTORY_SLOTS, STACK_LIMIT,
} from './config.js';

export function createSurvival() {
  return {
    hp: PLAYER_MAX_HP,
    hunger: PLAYER_MAX_HUNGER,
    dead: false,
    slots: Array.from({ length: INVENTORY_SLOTS }, () => ({ item: null, count: 0 })),
    floats: [],
  };
}

export function tickSurvival(survival, dt) {
  if (survival.dead) return;
  survival.hunger = Math.max(0, survival.hunger - HUNGER_DRAIN_PER_SECOND * dt);
  if (survival.hunger <= 0) {
    survival.hp = Math.max(0, survival.hp - STARVE_DAMAGE_PER_SECOND * dt);
    if (survival.hp <= 0) survival.dead = true;
  }
  for (const f of survival.floats) {
    f.life -= dt;
    f.y -= 26 * dt;
  }
  survival.floats = survival.floats.filter((f) => f.life > 0);
}

export function addFloat(survival, x, y, text, tone) {
  survival.floats.push({ x, y, text, tone: tone || '#ffd98a', life: 1.6 });
}

export function countItem(survival, item) {
  let total = 0;
  for (const slot of survival.slots) if (slot.item === item) total += slot.count;
  return total;
}

export function addItem(survival, item, amount) {
  let rest = amount;
  for (const slot of survival.slots) {
    if (rest <= 0) break;
    if (slot.item === item && slot.count < STACK_LIMIT) {
      const room = STACK_LIMIT - slot.count;
      const take = Math.min(room, rest);
      slot.count += take;
      rest -= take;
    }
  }
  for (const slot of survival.slots) {
    if (rest <= 0) break;
    if (slot.item === null) {
      slot.item = item;
      slot.count = Math.min(STACK_LIMIT, rest);
      rest -= slot.count;
    }
  }
  return rest === 0;
}

export function spendItem(survival, item, amount) {
  if (countItem(survival, item) < amount) return false;
  let rest = amount;
  for (const slot of survival.slots) {
    if (rest <= 0) break;
    if (slot.item === item) {
      const take = Math.min(slot.count, rest);
      slot.count -= take;
      rest -= take;
      if (slot.count === 0) slot.item = null;
    }
  }
  return true;
}

export function eatFruit(survival) {
  if (countItem(survival, 'saltfruit') <= 0) return false;
  if (survival.hunger >= PLAYER_MAX_HUNGER) return false;
  spendItem(survival, 'saltfruit', 1);
  survival.hunger = Math.min(PLAYER_MAX_HUNGER, survival.hunger + FRUIT_HUNGER_RESTORE);
  return true;
}

export function hurtPlayer(survival, damage) {
  if (survival.dead) return;
  survival.hp = Math.max(0, survival.hp - damage);
  if (survival.hp <= 0) survival.dead = true;
}
