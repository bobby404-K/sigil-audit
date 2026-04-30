/**
 * Chain detection by file extension.
 *
 * MVP: only EVM (.sol) is supported for actual auditing.
 * Other chains return their identifier so we can skip with a clear message
 * (instead of pretending they're EVM).
 */

import path from "node:path";
import type { Chain } from "../types.js";

export function detectChain(filePath: string): Chain | null {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".sol":
      return "evm";
    case ".rs":
      return "solana"; // best-effort heuristic (V1 will inspect Anchor.toml)
    case ".move":
      return "move";
    default:
      return null;
  }
}

export function isSupportedChain(chain: Chain | null): boolean {
  return chain === "evm";
}
