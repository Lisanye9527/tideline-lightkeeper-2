// 潮线守灯人 —— 渲染：岛屿、营地、昼夜光照、HUD 与建造面板。
import {
  WORLD_WIDTH, WORLD_HEIGHT, VIEW_WIDTH, VIEW_HEIGHT,
  DAY_LENGTH, DAY_PHASE_END, DUSK_PHASE_END, WIN_TIME,
  PLAYER_RADIUS,
  COLORS, BUILD_RECIPES, INVENTORY_SLOTS,
} from './config.js';
import { ISLAND_CX, ISLAND_CY, ISLAND_RX, ISLAND_RY } from './world.js';

export function phaseOf(time) {
  const t = time % DAY_LENGTH;
  if (t < DAY_PHASE_END) return 'day';
  if (t < DUSK_PHASE_END) return 'dusk';
  return 'night';
}

export function phaseName(phase) {
  return phase === 'day' ? '白昼' : phase === 'dusk' ? '黄昏' : '夜晚';
}

export function drawGame(ctx, game) {
  const { world, player, survival, build, horde } = game;
  const camX = clampCam(player.x - VIEW_WIDTH / 2, WORLD_WIDTH - VIEW_WIDTH);
  const camY = clampCam(player.y - VIEW_HEIGHT / 2, WORLD_HEIGHT - VIEW_HEIGHT);
  const shakeX = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
  const shakeY = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
  ctx.save();
  ctx.translate(-camX + shakeX, -camY + shakeY);
  drawWater(ctx, game.time);
  drawIsland(ctx, world, game.time);
  drawBeacon(ctx, world, game);
  drawCampfire(ctx, world, game.time);
  drawResources(ctx, world);
  drawStructures(ctx, build);
  drawCrabs(ctx, horde);
  drawPlayer(ctx, game);
  drawFloats(ctx, survival);
  drawAttackArc(ctx, game);
  drawGhost(ctx, game, camX, camY);
  ctx.restore();
  if (game.phase === 'night' || game.phase === 'dusk') drawNightLight(ctx, game, camX, camY);
  drawHud(ctx, game);
  if (build.open) drawBuildPanel(ctx, game);
  if (game.over) drawEndOverlay(ctx, game);
  if (game.started === false) drawTitleOverlay(ctx, game);
}

function clampCam(v, max) {
  return Math.max(0, Math.min(max, v));
}

function drawWater(ctx, time) {
  ctx.fillStyle = COLORS.waterDeep;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  ctx.strokeStyle = 'rgba(140, 190, 200, 0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const y = ((i * 53 + time * 6) % WORLD_HEIGHT);
    const x = (i * 173) % WORLD_WIDTH;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 40, y + Math.sin(time + i) * 6, x + 90, y);
    ctx.stroke();
  }
}

function drawIsland(ctx, world, time) {
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath();
  ctx.ellipse(ISLAND_CX, ISLAND_CY, ISLAND_RX, ISLAND_RY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.sandDark;
  ctx.beginPath();
  ctx.ellipse(ISLAND_CX, ISLAND_CY, ISLAND_RX - 46, ISLAND_RY - 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(125, 143, 78, 0.5)';
  for (const t of world.tufts) {
    ctx.beginPath();
    ctx.ellipse(t.x, t.y, 16, 7, Math.sin(time * 0.7 + t.sway) * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.rock;
  for (const s of world.stones) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const d of world.debris) {
    ctx.strokeStyle = '#7a4e28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(d.x - Math.cos(d.angle) * d.len / 2, d.y - Math.sin(d.angle) * d.len / 2);
    ctx.lineTo(d.x + Math.cos(d.angle) * d.len / 2, d.y + Math.sin(d.angle) * d.len / 2);
    ctx.stroke();
  }
}

function drawBeacon(ctx, world, game) {
  const b = world.beacon;
  ctx.fillStyle = '#5d5348';
  ctx.fillRect(b.x - 22, b.y - 10, 44, 66);
  ctx.fillStyle = '#7a6a58';
  ctx.fillRect(b.x - 30, b.y - 26, 60, 20);
  ctx.fillStyle = '#3a3230';
  ctx.fillRect(b.x - 16, b.y - 52, 32, 28);
  if (b.repaired) {
    const pulse = 0.75 + Math.sin(game.time * 3) * 0.25;
    const glow = ctx.createRadialGradient(b.x, b.y - 38, 4, b.x, b.y - 38, 120);
    glow.addColorStop(0, `rgba(255, 201, 94, ${0.85 * pulse})`);
    glow.addColorStop(1, 'rgba(255, 201, 94, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(b.x, b.y - 38, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.amberHot;
    ctx.beginPath();
    ctx.arc(b.x, b.y - 38, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(b.x, b.y - 38, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#2c2622';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(b.x - 16, b.y - 52);
    ctx.lineTo(b.x + 14, b.y - 30);
    ctx.stroke();
    ctx.fillStyle = '#e8dcc0';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('信标已损坏 · 需 12 木修理', b.x, b.y - 66);
  }
}

function drawCampfire(ctx, world, time) {
  const c = world.campfire;
  ctx.fillStyle = '#4a4038';
  ctx.beginPath();
  ctx.arc(c.x, c.y, 20, 0, Math.PI * 2);
  ctx.fill();
  const flick = 10 + Math.sin(time * 7) * 3 + Math.sin(time * 13) * 2;
  const glow = ctx.createRadialGradient(c.x, c.y - 8, 4, c.x, c.y - 8, 90);
  glow.addColorStop(0, 'rgba(255, 180, 80, 0.8)');
  glow.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.y - 8, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.moveTo(c.x - 9, c.y);
  ctx.quadraticCurveTo(c.x - 4, c.y - 14 - flick, c.x, c.y - 6);
  ctx.quadraticCurveTo(c.x + 5, c.y - 16 - flick, c.x + 9, c.y);
  ctx.closePath();
  ctx.fill();
}

function drawResources(ctx, world) {
  for (const p of world.piles) {
    if (p.harvested) continue;
    ctx.strokeStyle = COLORS.wood;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x - 16, p.y + 8); ctx.lineTo(p.x + 14, p.y - 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 14, p.y - 10); ctx.lineTo(p.x + 16, p.y + 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 18, p.y - 2); ctx.lineTo(p.x + 18, p.y - 2); ctx.stroke();
  }
  for (const b of world.bushes) {
    if (b.harvested) continue;
    ctx.fillStyle = COLORS.grass;
    ctx.beginPath(); ctx.arc(b.x - 10, b.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x + 10, b.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x, b.y - 10, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8b64c';
    for (const [ox, oy] of [[-8, -4], [8, -8], [0, 2]]) {
      ctx.beginPath(); ctx.arc(b.x + ox, b.y + oy, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawStructures(ctx, build) {
  for (const s of build.structures) {
    if (s.kind === 'brazier') {
      ctx.fillStyle = '#4a4038';
      ctx.fillRect(s.x - 14, s.y - 4, 28, 18);
      ctx.fillStyle = COLORS.amber;
      ctx.beginPath();
      ctx.arc(s.x, s.y - 8, 9 + Math.sin(Date.now() / 300) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      const glow = ctx.createRadialGradient(s.x, s.y - 8, 4, s.x, s.y - 8, s.light);
      glow.addColorStop(0, 'rgba(255, 180, 80, 0.55)');
      glow.addColorStop(1, 'rgba(255, 180, 80, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(s.x, s.y - 8, s.light, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(s.x - s.radius, s.y - 10, s.radius * 2, 20);
      ctx.strokeStyle = '#4a3018';
      ctx.lineWidth = 3;
      for (const ox of [-14, 0, 14]) {
        ctx.beginPath(); ctx.moveTo(s.x + ox, s.y - 10); ctx.lineTo(s.x + ox, s.y + 10); ctx.stroke();
      }
      if (s.hp < s.maxHp) {
        ctx.fillStyle = 'rgba(20, 20, 20, 0.7)';
        ctx.fillRect(s.x - 22, s.y - 26, 44, 6);
        ctx.fillStyle = '#e4573d';
        ctx.fillRect(s.x - 22, s.y - 26, 44 * (s.hp / s.maxHp), 6);
      }
    }
  }
}

function drawCrabs(ctx, horde) {
  for (const crab of horde.crabs) {
    if (crab.state === 'dead') continue;
    const flash = crab.flash > 0;
    ctx.fillStyle = flash ? '#ff8a70' : '#8a2f24';
    ctx.beginPath(); ctx.arc(crab.x, crab.y, crab.size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = flash ? '#ffb09a' : '#a83a2c';
    ctx.beginPath(); ctx.arc(crab.x - crab.size - 2, crab.y - 4, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(crab.x + crab.size + 2, crab.y - 4, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d1f16';
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      for (const leg of [-8, 0, 8]) {
        const w = Math.sin(crab.legPhase + leg) * 4;
        ctx.beginPath();
        ctx.moveTo(crab.x + side * crab.size * 0.7, crab.y + leg * 0.8);
        ctx.lineTo(crab.x + side * (crab.size + 12), crab.y + leg * 0.8 + w);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(crab.x - 5, crab.y - 5, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(crab.x + 5, crab.y - 5, 3, 0, Math.PI * 2); ctx.fill();
    if (crab.hp < crab.maxHp) {
      ctx.fillStyle = 'rgba(20, 20, 20, 0.7)';
      ctx.fillRect(crab.x - 18, crab.y - crab.size - 12, 36, 5);
      ctx.fillStyle = '#e4573d';
      ctx.fillRect(crab.x - 18, crab.y - crab.size - 12, 36 * (crab.hp / crab.maxHp), 5);
    }
  }
}

function drawPlayer(ctx, game) {
  const p = game.player;
  const halo = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, 70);
  halo.addColorStop(0, 'rgba(255, 201, 94, 0.30)');
  halo.addColorStop(1, 'rgba(255, 201, 94, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(p.x, p.y, 70, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e4a5a';
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c98a';
  ctx.beginPath(); ctx.arc(p.x, p.y - 4, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e4a5a';
  ctx.fillRect(p.x - 9, p.y - 15, 18, 6);
  ctx.fillStyle = COLORS.amberHot;
  ctx.beginPath(); ctx.arc(p.x + Math.cos(p.facing) * 22, p.y + Math.sin(p.facing) * 22, 5, 0, Math.PI * 2); ctx.fill();
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255, 230, 160, 0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 44, p.facing - 0.9, p.facing + 0.9);
    ctx.stroke();
  }
}

function drawFloats(ctx, survival) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px sans-serif';
  for (const f of survival.floats) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.tone;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawAttackArc(ctx, game) {
  void ctx; void game;
}

function drawGhost(ctx, game, camX, camY) {
  const { build } = game;
  if (!build.open || !build.ghost) return;
  const recipe = BUILD_RECIPES[build.selected];
  const gx = build.ghost.x;
  const gy = build.ghost.y;
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = build.ghostOk ? '#7ddc7d' : '#e4573d';
  ctx.beginPath(); ctx.arc(gx, gy, recipe.radius, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = build.ghostOk ? '#7ddc7d' : '#e4573d';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.arc(gx, gy, recipe.radius + 4, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  void camX; void camY;
}

let nightCanvas = null;

function drawNightLight(ctx, game, camX, camY) {
  if (!nightCanvas) {
    nightCanvas = document.createElement('canvas');
    nightCanvas.width = VIEW_WIDTH;
    nightCanvas.height = VIEW_HEIGHT;
  }
  const nctx = nightCanvas.getContext('2d');
  nctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const veil = game.phase === 'night' ? 0.52 : 0.28;
  nctx.fillStyle = `rgba(10, 18, 38, ${veil})`;
  nctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  nctx.globalCompositeOperation = 'destination-out';
  const lights = [{ x: game.player.x, y: game.player.y, r: 170 }];
  if (game.world.beacon.repaired) lights.push({ x: game.world.beacon.x, y: game.world.beacon.y - 38, r: 260 });
  lights.push({ x: game.world.campfire.x, y: game.world.campfire.y, r: 150 });
  for (const s of game.build.structures) {
    if (s.kind === 'brazier') lights.push({ x: s.x, y: s.y, r: s.light });
  }
  for (const l of lights) {
    const g = nctx.createRadialGradient(l.x - camX, l.y - camY, 10, l.x - camX, l.y - camY, l.r);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    nctx.fillStyle = g;
    nctx.beginPath(); nctx.arc(l.x - camX, l.y - camY, l.r, 0, Math.PI * 2); nctx.fill();
  }
  nctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(nightCanvas, 0, 0);
  if (game.survival.hp <= 30 && !game.over) {
    ctx.strokeStyle = 'rgba(200, 40, 30, 0.55)';
    ctx.lineWidth = 14;
    ctx.strokeRect(4, 4, VIEW_WIDTH - 8, VIEW_HEIGHT - 8);
  }
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(10, 14, 18, 0.75)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + h - 5);
}

function drawHud(ctx, game) {
  const { survival, world } = game;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(12, 12, 300, 86);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 300, 86);
  bar(ctx, 24, 22, 276, 20, survival.hp / 100, COLORS.hp, `生命 ${Math.ceil(survival.hp)}`);
  bar(ctx, 24, 48, 276, 20, survival.hunger / 100, COLORS.hunger, `饥饿 ${Math.ceil(survival.hunger)}`);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  const day = Math.floor(game.time / DAY_LENGTH) + 1;
  ctx.fillText(`第 ${day} 天 · ${phaseName(game.phase)}`, 24, 88);
  const clockX = VIEW_WIDTH - 268;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(clockX, 12, 256, 52);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.strokeRect(clockX, 12, 256, 52);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  const total = Math.floor(game.time);
  ctx.fillText(`时间 ${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')} / 6:00`, clockX + 12, 34);
  ctx.fillStyle = world.beacon.repaired ? '#8fe08f' : '#ffb26b';
  ctx.font = '12px sans-serif';
  ctx.fillText(world.beacon.repaired ? '信标已修好 · 活到第二个黎明' : '目标：修信标（12 木），活到第二黎明', clockX + 12, 54);
  const slotY = VIEW_HEIGHT - 64;
  for (let i = 0; i < INVENTORY_SLOTS; i += 1) {
    const x = 12 + i * 56;
    ctx.fillStyle = COLORS.panel;
    ctx.fillRect(x, slotY, 50, 50);
    ctx.strokeStyle = '#8a97a3';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, slotY, 50, 50);
    const slot = survival.slots[i];
    if (slot.item) {
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = slot.item === 'driftwood' ? '#d8a05e' : '#e8b64c';
      ctx.fillText(slot.item === 'driftwood' ? '漂木' : '盐果', x + 25, slotY + 22);
      ctx.fillStyle = '#fff';
      ctx.fillText(`×${slot.count}`, x + 25, slotY + 40);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('空', x + 25, slotY + 30);
    }
  }
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD 移动 · E 采集 · 鼠标攻击 · B 建造 · 1 吃盐果 · R 重开', 12, VIEW_HEIGHT - 12);
  if (buildMessage(game)) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(buildMessage(game), VIEW_WIDTH / 2, 120);
  }
}

function buildMessage(game) {
  return game.build.message;
}

function drawBuildPanel(ctx, game) {
  const { build, survival } = game;
  const pw = 400;
  const px = VIEW_WIDTH - pw - 12;
  const py = 76;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(px, py, pw, 132);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, 132);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('建造（B 关闭）· 点击地面放置', px + 14, py + 24);
  const wood = survival.slots.reduce((n, s) => n + (s.item === 'driftwood' ? s.count : 0), 0);
  let row = 0;
  for (const key of ['brazier', 'barricade', 'beacon']) {
    const r = BUILD_RECIPES[key];
    const y = py + 46 + row * 26;
    ctx.fillStyle = build.selected === key ? '#f2a541' : '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${row + 1} ${r.name} · ${r.wood} 木`, px + 14, y);
    ctx.fillStyle = wood >= r.wood ? '#8fe08f' : '#ff9a8a';
    ctx.font = '13px sans-serif';
    ctx.fillText(wood >= r.wood ? '够' : '不够', px + 210, y);
    row += 1;
  }
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.fillText(`你有漂木 ${wood} · 修信标请点信标旁`, px + 14, py + 122);
}

function drawEndOverlay(ctx, game) {
  ctx.fillStyle = 'rgba(10, 14, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.won ? '守住了黎明！' : '守灯人倒下了', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 20);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(game.won ? '信标的光越过潮线，第二天亮了。' : '潮水漫过营地……按 R 再守一次。', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 24);
  ctx.font = '16px sans-serif';
  ctx.fillText(`存活 ${Math.floor(game.time)} 秒 · 击退潮蟹 ${game.crabsDefeated} 只`, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 56);
}

function drawTitleOverlay(ctx, game) {
  ctx.fillStyle = 'rgba(10, 16, 24, 0.66)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#f2a541';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('潮线守灯人', VIEW_WIDTH / 2, 250);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText('盐沼孤岛 · 守住信标 · 活到第二个黎明', VIEW_WIDTH / 2, 296);
  ctx.font = '16px sans-serif';
  ctx.fillText('WASD 移动 · E 采集漂木与盐果 · 鼠标攻击潮蟹 · B 建造火盆与路障', VIEW_WIDTH / 2, 340);
  ctx.fillText('点击任意处或按任意键开始', VIEW_WIDTH / 2, 380);
  void game;
}
