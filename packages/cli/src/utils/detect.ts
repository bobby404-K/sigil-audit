/**
 * Auto-detect a likely contracts directory based on common conventions.
 *
 * Order of preference:
 *   1. ./contracts           (Hardhat, OpenZeppelin, Truffle convention)
 *   2. ./src                 (Foundry default)
 *   3. ./src/contracts       (some monorepo setups)
 *   4. ./packages            (workspace projects — fallback)
 *
 * If the folder contains at least one .sol, we surface it as the suggestion.
 * If nothing matches, we return undefined and the user types it themselves.
 */

import path from "node:path";
import fs from "node:fs/promises";

const CANDIDATES = [
  "./contracts",
  "./src",
  "./src/contracts",
  "./packages",
];

export async function detectContractsDir(cwd: string): Promise<string | undefined> {
  for (const candidate of CANDIDATES) {
    const abs = path.resolve(cwd, candidate);
    if (await hasSolFiles(abs)) return candidate;
  }
  return undefined;
}

async function hasSolFiles(dir: string): Promise<boolean> {
  try {
    const stat = await fs.stat(dir);
    if (!stat.isDirectory()) return false;
    return await scanForSol(dir, 3); // depth-limited scan to keep it fast
  } catch {
    return false;
  }
}

async function scanForSol(dir: string, depth: number): Promise<boolean> {
  if (depth < 0) return false;
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return false;
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    if (entry.name === "node_modules") continue;
    if (entry.isFile() && entry.name.endsWith(".sol")) return true;
    if (entry.isDirectory()) {
      const sub = path.join(dir, entry.name);
      if (await scanForSol(sub, depth - 1)) return true;
    }
  }
  return false;
}
