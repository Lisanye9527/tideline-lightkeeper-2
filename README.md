# 潮线守灯人 · Tideline Lightkeeper

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) [![rank](https://make.fun/badge/best-survival-game-20261130-2200/Lisanye9527/tideline-lightkeeper-2/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) [![reward](https://make.fun/badge/best-survival-game-20261130-2200/Lisanye9527/tideline-lightkeeper-2/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

盐沼孤岛上的守灯人：白天采集漂木与盐果，黄昏前筑起火盆与路障，夜里击退一波波潮蟹，修好信标，活到第二个黎明。

## 玩法

- **移动** WASD / 方向键；**攻击** 鼠标点击；**采集** E；**建造** B 打开面板（1 火盆 6 木 / 2 路障 4 木 / 3 修信标 12 木），点击地面放置；**吃盐果** 1（+25 饥饿）；**重开** R。
- **生存**：生命 100，饥饿 100；饥饿每秒 −0.22，归零后每秒 −2 生命。盐果恢复 25 饥饿。
- **资源**：漂木堆产 3 木，盐果丛产 2 果；六格背包，单格堆叠上限 20。
- **昼夜**：每 180 秒一轮（白昼 110 / 黄昏 20 / 夜晚 50）。夜间每 12 秒生成一只潮蟹，最多 8 只。
- **胜负**：修好信标并活到第二个黎明（360 秒）获胜；生命归零失败；结算后按 R 重开。
- **光照**：夜间半透明遮罩 + 玩家、火盆、信标的径向光晕；火盆与修好的信标发光。

## 本地运行

纯静态文件，无构建、无网络请求。用任意静态服务器打开 `game/` 即可，例如：

```sh
node serve.ts
# 打开 http://localhost:8080
```

截图约定：`game/index.html?shot=cover|gather|build|crisis&seed=7` 会用游戏自己的规则摆出对应场景并定格。

## 结构

- `game/src/config.js` —— 常量：世界、生存数值、昼夜、配方
- `game/src/random.js` —— 确定性随机数（同种同岛）
- `game/src/world.js` —— 岛屿、营地、信标与资源生成
- `game/src/survival.js` —— 生命、饥饿、背包与漂浮提示
- `game/src/building.js` —— 建造放置校验（距离 / 碰撞 / 木材）
- `game/src/enemies.js` —— 潮蟹：追逐 / 攻击 / 受击 / 死亡
- `game/src/render.js` —— 画布渲染、昼夜光照、HUD、建造面板
- `game/src/audio.js` —— 程序合成音（首次输入后启用）
- `game/src/shots.js` —— 四张截图的布景
- `game/src/main.js` —— 主循环与输入

本作品参加 [make.fun 最佳生存游戏竞赛](https://make.fun/bounty/best-survival-game-20261130-2200)。
