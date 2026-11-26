// Maple — a household budget site, handed in by this program.
//
// The site itself is plain static files in app/ beside this file: one HTML
// shell, one stylesheet, and small ES modules with one job each (seed data,
// stored state, charts, views, routing). Nothing it runs, styles or shows
// comes from the network, so it opens from any static server with app/ at
// the root, on a desktop and on a phone.
//
// This program does the hand-in only. It copies app/ and screenshots/ from
// beside this file into the output directory and writes dossier.json there
// with the vendored make.fun library, which is the summary the judge reads:
// the screenshots, the first load's files and bytes, and the source text.
// vendor/makefun-frontend.ts stays exactly as the kit shipped it: the gate
// rebuilds the dossier with its own copy and compares the two byte for byte.
//
// Run it outside the grader with MAKEFUN_OUTPUT_DIR standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It is deterministic: two runs write the same bytes.
// Determinism note: no timestamps, random values or environment-dependent
// data enter the output — the same inputs always produce the same bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(from: string, to: string): void {
  if (!existsSync(from)) return;
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyTree(join(repoRoot, 'app'), join(outDir, 'app'));
copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));

// The gate's caps, as the kit states them: at most 4 screenshots, each at
// most 256 KiB; app/ at most 993 files and directories and 16 MiB; the
// dossier text at most 160 KiB. buildDossier refuses anything past them,
// so a bad hand-in fails here instead of silently passing the gate.
writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
