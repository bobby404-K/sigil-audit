/**
 * `sigil scan <path>` command — D1 skeleton.
 *
 * D1 acceptance criteria:
 *   - accepts a path (file or directory)
 *   - finds Solidity files
 *   - prints metadata (count, mock mode, etc.)
 *   - says "would audit" — does NOT yet run audits (that's D2)
 *
 * D2 will replace the placeholder with a real call to Auditor.
 */

import path from "node:path";
import chalk from "chalk";
import { findSolidityFiles } from "../utils/glob.js";
import { detectChain } from "../parsers/chainDetect.js";
import { log } from "../utils/logger.js";

export interface ScanCommandOptions {
  mock?: boolean;
  out?: string;
  passes?: string;
  share?: boolean;
  json?: boolean;
  quiet?: boolean;
  progress?: boolean;
}

const DEFAULT_OUT = "./.sigil";

export async function scanCommand(
  targetPath: string,
  options: ScanCommandOptions,
): Promise<void> {
  const target = path.resolve(targetPath);
  const outDir = path.resolve(options.out ?? DEFAULT_OUT);

  let files: string[];
  try {
    files = await findSolidityFiles(target);
  } catch (err) {
    log.error((err as Error).message);
    process.exit(1);
  }

  if (files.length === 0) {
    log.warn(`No Solidity files found at ${path.relative(process.cwd(), target)}`);
    return;
  }

  const isMock = options.mock || !process.env.MIMO_API_KEY;

  printHeader(target, files.length, isMock, outDir);
  printFileList(files);

  // D1 stops here. D2 replaces this block with a real audit run.
  log.info("");
  log.dim("─".repeat(60));
  log.dim(
    `[D1 skeleton] Would run 3 passes × ${files.length} files = ${
      3 * files.length
    } audits.`,
  );
  log.dim("Real audit pipeline lands in D2 — see docs/ROADMAP.md");
  log.dim("─".repeat(60));
}

function printHeader(target: string, fileCount: number, isMock: boolean, out: string): void {
  log.info("");
  log.info(chalk.bold.cyan("◈ Sigil") + chalk.dim(" v0.1.0-alpha.1"));
  log.dim(`  ${path.relative(process.cwd(), target) || "."}`);
  log.info("");
  log.dim(`  Files found:  ${chalk.bold(fileCount)} Solidity file${fileCount === 1 ? "" : "s"}`);
  log.dim(`  Mode:         ${isMock ? chalk.yellow("mock (no MIMO_API_KEY set)") : chalk.green("real (MiMo API)")}`);
  log.dim(`  Output dir:   ${path.relative(process.cwd(), out) || "."}`);
  log.info("");
}

function printFileList(files: string[]): void {
  for (const f of files) {
    const chain = detectChain(f);
    const rel = path.relative(process.cwd(), f);
    log.info(`  ${chalk.cyan("•")} ${rel} ${chalk.dim(`[${chain ?? "unknown"}]`)}`);
  }
}
