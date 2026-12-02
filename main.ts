// Wordweave hand-in for the make.fun word-game bounty.
//
// What this program does, in plain terms: it takes the finished game and its
// screenshots out of this repository and lays them down in the output
// directory the grader reads, then asks the house dossier library to describe
// exactly what was laid down. The dossier is the entry the judge sees, so the
// copy has to be faithful: every file under game/, every screenshot, nothing
// added, nothing renamed, nothing left behind.
//
// The game itself is plain static files. It needs no build step, no network
// and no install: a browser opens game/index.html straight from disk or from
// any static server. The screenshots are renders of that same game, taken by
// its maker while playing it. This program never touches either of them; it
// only moves them and writes the dossier that inventories them.
//
// Where the output goes: the grader sets MAKEFUN_OUTPUT_DIR. Outside the
// grader, /output is the stand-in. Either way the layout handed in is the
// same three things side by side: game/, screenshots/ and dossier.json.
//
// Wordweave is a 90-second chain game: each word played melts into the last
// one, sharing at least two letters, and the chain itself becomes one long
// word the player forged. That is the whole game, and this file is only its
// courier.

import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

// The repository root is the directory this file lives in, whatever the
// working directory happens to be when the grader runs it.
const repoRoot = fileURLToPath(new URL(".", import.meta.url));

// The grader tells us where to hand in through the environment; /output is
// the stand-in when it says nothing.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The dossier caps are the bounty's own gate caps: the text the judge reads
// is capped, at most four screenshots of at most 256 KiB each, the game tree
// at most 993 entries and 48 MiB, no path longer than 1000 bytes. Passing
// them here means this program refuses exactly where the scorer would.
const dossierCaps = {
  game_max_bytes: 50_331_648,
  game_max_files: 993,
  game_path_max_bytes: 1000,
  screenshots: { max: 4, max_bytes: 262_144 },
  text_max_bytes: 163_840,
};

// Copy one directory tree onto another, file by file, keeping the shape.
// Directories are made as they are met; anything that is neither a plain
// file nor a directory is left out rather than followed.
function copyTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  for (const entry of readdirSync(sourceDir, { withFileTypes: true })) {
    const from = join(sourceDir, entry.name);
    const to = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      copyTree(from, to);
    } else if (entry.isFile()) {
      copyFileSync(from, to);
    }
  }
}

// Lay the game and its screenshots down in the output directory first, so
// the dossier is written from exactly what was handed in, not from the
// repository beside it.
copyTree(join(repoRoot, "game"), join(outDir, "game"));
copyTree(join(repoRoot, "screenshots"), join(outDir, "screenshots"));

// The dossier is canonical bytes from the house library: the same directory
// always writes the same bytes, and the gate rebuilds them to compare.
const dossier = buildDossier(outDir, dossierCaps);
writeFileSync(join(outDir, "dossier.json"), dossier);
