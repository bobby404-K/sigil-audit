/**
 * Solidity parser — extracts file metadata (LOC, contract names, function count)
 * using @solidity-parser/parser. Best-effort: parsing failures fall back to
 * line-counting only, so the CLI never crashes on a single weird file.
 */

import { readFile } from "node:fs/promises";
import { parse, visit } from "@solidity-parser/parser";
import type { FileStats } from "../types.js";

export interface ParsedFile {
  path: string;
  source: string;
  stats: FileStats;
}

export async function parseSolidityFile(filePath: string): Promise<ParsedFile> {
  const source = await readFile(filePath, "utf8");
  const loc = source.split("\n").length;

  const stats: FileStats = {
    path: filePath,
    loc,
    contracts: [],
    functions: 0,
  };

  try {
    const ast = parse(source, { loc: true, tolerant: true });
    visit(ast, {
      ContractDefinition(node) {
        if (node.name) stats.contracts.push(node.name);
      },
      FunctionDefinition() {
        stats.functions += 1;
      },
    });
  } catch {
    // tolerate parsing failure — keep partial stats from line count
  }

  return { path: filePath, source, stats };
}
