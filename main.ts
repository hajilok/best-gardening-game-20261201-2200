// Mossbell Garden — make.fun program/v1 entrypoint.
// Copies game/ and screenshots/ into the output directory and writes
// /output/dossier.json with the kit's buildDossier. Node 22 standard
// library only; deterministic, so two runs write identical bytes.

import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });
// Clear only the entries inside outDir. Never remove, rename, or chmod
// outDir itself: the grader mounts it (root-owned, mode 0777) and
// rmSync(outDir) fails there with EACCES, exiting 1.
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`Mossbell Garden: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
