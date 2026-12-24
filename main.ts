/**
 * Lantern Archipelago — make.fun bounty submission entrypoint.
 *
 * Lantern Archipelago is an offline, static 2D dusk open-world exploration game
 * built with HTML5 Canvas and vanilla JavaScript. Players sail between five
 * procedural islands to complete a three-part quest chain and relight the Great
 * Lighthouse. The playable game lives in `game/` (open `game/index.html` in a
 * desktop browser to play) and rendered gameplay captures live in `screenshots/`.
 *
 * How to run this entrypoint (Node 22+, no install or build step required):
 *   node main.ts
 *   MAKEFUN_OUTPUT_DIR=./out node main.ts
 *
 * It stages `game/` and `screenshots/` into the target output directory
 * (defaulting to `/output`) and generates `dossier.json` via the vendored
 * make.fun game library.
 */

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const rootDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(rootDir, 'game'), join(outputDir, 'game'), {
  recursive: true,
  force: true,
});
cpSync(join(rootDir, 'screenshots'), join(outputDir, 'screenshots'), {
  recursive: true,
  force: true,
});

try {
  const dossierBytes = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
} catch (err: unknown) {
  if (err instanceof DossierError) {
    const limitNote = err.limit !== null ? ` [limit: ${err.limit}]` : '';
    console.error(`Refused to build dossier${limitNote}: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
