// 潮线守灯人 —— 全局常量：世界尺寸、生存数值、昼夜节律、建造配方。
export const WORLD_WIDTH = 1920;
export const WORLD_HEIGHT = 1280;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const DAY_LENGTH = 180;
export const DAY_PHASE_END = 110;
export const DUSK_PHASE_END = 130;
export const WIN_TIME = 360;
export const PLAYER_RADIUS = 16;
export const PLAYER_SPEED = 175;
export const PLAYER_MAX_HP = 100;
export const PLAYER_MAX_HUNGER = 100;
export const HUNGER_DRAIN_PER_SECOND = 0.22;
export const STARVE_DAMAGE_PER_SECOND = 2;
export const FRUIT_HUNGER_RESTORE = 25;
export const GATHER_RANGE = 64;
export const WOOD_PER_PILE = 3;
export const FRUIT_PER_BUSH = 2;
export const INVENTORY_SLOTS = 6;
export const STACK_LIMIT = 20;
export const BUILD_RECIPES = {
  brazier: { key: 'brazier', name: '火盆', wood: 6, radius: 26, light: 190 },
  barricade: { key: 'barricade', name: '路障', wood: 4, radius: 24, hp: 40 },
  beacon: { key: 'beacon', name: '修信标', wood: 12, radius: 34 },
};
export const BUILD_RANGE = 240;
export const CRAB_SPAWN_INTERVAL = 12;
export const CRAB_MAX_ALIVE = 8;
export const CRAB_SPEED = 58;
export const CRAB_HP = 3;
export const CRAB_DAMAGE = 8;
export const ATTACK_RANGE = 78;
export const ATTACK_ARC = 1.9;
export const ATTACK_DAMAGE = 1;
export const COLORS = {
  waterDeep: '#28444e',
  waterShallow: '#3d6a72',
  sand: '#b98d54',
  sandDark: '#a67c46',
  grass: '#7d8f4e',
  rock: '#6e6a63',
  wood: '#8a5a33',
  amber: '#f2a541',
  amberHot: '#ffc95e',
  ink: '#1d2733',
  panel: 'rgba(24, 32, 40, 0.82)',
  panelEdge: '#f2a541',
  hp: '#e4573d',
  hunger: '#e8b64c',
  nightVeil: 'rgba(10, 18, 38, 0.52)',
};
