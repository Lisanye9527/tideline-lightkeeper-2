// 潮线守灯人 —— 交卷程序（Node 22，仅标准库）：把本仓库的 game/ 与
// screenshots/ 拷到 /output（本地用 MAKEFUN_OUTPUT_DIR 代替），再用 kit 原件
// vendor/makefun-game.ts 的 buildDossier 写出 /output/dossier.json。
// 两次运行写出完全相同的字节；单次运行远不到 10 秒。
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// 与门禁同一口径的上限：正文 160 KiB；截图最多 4 张、每张 256 KiB；
// game/ 最多 993 个条目、48 MiB；game 内路径最长 1000 字节。
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier 被拒绝：${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
