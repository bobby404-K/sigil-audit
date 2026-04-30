/**
 * Glob helper — finds Solidity files for a given target.
 * Excludes common noise: node_modules, test files, build artifacts.
 */

import path from "node:path";
import fs from "node:fs/promises";
import fg from "fast-glob";

const DEFAULT_IGNORE = [
  "**/node_modules/**",
  "**/test/**",
  "**/tests/**",
  "**/.sigil/**",
  "**/out/**",
  "**/build/**",
  "**/cache/**",
  "**/dist/**",
];

export async function findSolidityFiles(target: string): Promise<string[]> {
  const stats = await fs.stat(target).catch(() => null);
  if (!stats) {
    throw new Error(`Path not found: ${target}`);
  }

  if (stats.isFile()) {
    return path.extname(target).toLowerCase() === ".sol" ? [target] : [];
  }

  const matches = await fg("**/*.sol", {
    cwd: target,
    absolute: true,
    ignore: DEFAULT_IGNORE,
    onlyFiles: true,
  });

  return matches.sort();
}
