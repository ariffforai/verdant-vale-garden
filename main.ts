// VERDANT VALE — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ beside it into the
// output directory and writes /output/dossier.json with the kit's
// buildDossier, so the gate can check the entry exactly as submitted.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader MAKEFUN_OUTPUT_DIR stands in for /output. The program
// runs twice in the grader and both runs must write the same bytes: it
// reads only the files it copies, so it does. It never removes the output
// directory itself — the grader runs as a user who may write inside /output
// but may not remove it — it only clears the entries inside it.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this bounty: the dossier text cap, at most 4
// screenshots of 256 KiB each, at most 993 game entries totalling 48 MiB,
// paths under game/ at most 1000 UTF-8 bytes.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearInside(dir) {
  // Clear only the entries inside dir, never dir itself (see header).
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function isImage(file) {
  const head = readFileSync(file).subarray(0, 8);
  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  return isPng || isJpeg;
}

// Every cap or rule the entry breaks, one line each, for the local run to
// read before submitting: buildDossier itself stops at the first refusal,
// so this lists them all. It reads only directory listings, file sizes and
// each screenshot's first bytes.
function listProblems(dir) {
  const problems = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  let entries = 0;
  let bytes = 0;
  const walk = (path, rel) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      entries += 1;
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (Buffer.byteLength(childRel) > 1000) problems.push(`game/${childRel}: path over 1000 bytes`);
      const child = join(path, entry.name);
      if (entry.isDirectory()) walk(child, childRel);
      else if (entry.isFile()) bytes += statSync(child).size;
      else problems.push(`game/${childRel}: not a plain file or directory`);
    }
  };
  if (existsSync(gameDir)) walk(gameDir, '');
  if (entries > 993) problems.push(`game/: ${entries} entries, over the 993 cap`);
  if (bytes > 50331648) problems.push(`game/: ${bytes} bytes, over the 48 MiB cap`);
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/: ${shots.length} images, need 3 or 4`);
    for (const name of shots) {
      const file = join(shotsDir, name);
      const size = statSync(file).size;
      if (size > 262144) problems.push(`screenshots/${name}: ${size} bytes, over 256 KiB`);
      if (!isImage(file)) problems.push(`screenshots/${name}: not a whole PNG or JPEG`);
      if (!/^[A-Za-z0-9._-]+$/.test(name) || name.startsWith('-')) problems.push(`screenshots/${name}: bad file name`);
    }
  }
  return problems;
}

clearInside(outDir);
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, CAPS));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused (${err.limit ?? 'input'}): ${err.message}`);
    for (const p of listProblems(outDir)) console.error(`  - ${p}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
