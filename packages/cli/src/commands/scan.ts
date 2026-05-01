/**
 * `sigil scan <path>` command.
 *
 * D1: skeleton — list files only.
 * D2: end-to-end audit pipeline with progress spinner. Prints findings via
 *     shared output helpers.
 *
 * When called from the interactive wizard, pass `silent: true` to suppress
 * the duplicate header (the wizard has already shown it).
 */

import path from "node:path";
import chalk from "chalk";
import ora from "ora";
import { findSolidityFiles } from "../utils/glob.js";
import { detectChain } from "../parsers/chainDetect.js";
import { log } from "../utils/logger.js";
import { MimoClient } from "../mimo/client.js";
import { Auditor, type ProgressEvent } from "../audit/auditor.js";
import { SIGIL_VERSION } from "../version.js";
import {
  printSummary,
  printFindings,
  printOutro,
  writeMarkdownReport,
  writeJsonReport,
  shareReport,
} from "../output/index.js";
import type { AuditPass, AuditReport } from "../types.js";

export interface ScanCommandOptions {
  mock?: boolean;
  out?: string;
  passes?: string;
  share?: boolean;
  json?: boolean;
  quiet?: boolean;
  progress?: boolean;
  /** Wizard already printed banner + summary — skip our own header. */
  silent?: boolean;
}

const DEFAULT_OUT = "./.sigil";
const ALL_PASSES: AuditPass[] = ["vulnerability", "gas", "best-practices"];

export async function scanCommand(
  targetPath: string,
  options: ScanCommandOptions,
): Promise<AuditReport | undefined> {
  // Honor INIT_CWD when set (pnpm/npm script case): resolve paths relative
  // to where the user actually typed the command, not where the script ran.
  const baseCwd = process.env.INIT_CWD ?? process.cwd();
  const target = path.resolve(baseCwd, targetPath);
  const outDir = path.resolve(baseCwd, options.out ?? DEFAULT_OUT);

  let files: string[];
  try {
    files = await findSolidityFiles(target);
  } catch (err) {
    log.error((err as Error).message);
    process.exit(1);
  }

  if (files.length === 0) {
    log.warn(`No Solidity files found at ${path.relative(process.cwd(), target)}`);
    return undefined;
  }

  const passes = parsePasses(options.passes);
  const client = new MimoClient({ mock: options.mock });
  const isMock = client.isMock();

  // JSON mode → silent header (output is meant to be piped to jq/CI tools).
  // Wizard mode → silent header (already shown by wizard).
  const showHeader = !options.silent && !options.json;

  if (showHeader) {
    printHeader(target, files.length, isMock, outDir, passes);
    printFileList(files, baseCwd);
    log.info("");
  }

  const useSpinner = options.progress !== false && !options.quiet && !options.json;
  const spinner = useSpinner ? ora({ text: "Initializing...", color: "cyan" }).start() : null;

  const onProgress = (event: ProgressEvent): void => {
    if (!spinner) return;
    switch (event.type) {
      case "file-start": {
        const rel = path.relative(baseCwd, event.file);
        spinner.text =
          chalk.cyan(`[${event.index + 1}/${event.total}]`) +
          ` ${rel} ${chalk.dim("· starting...")}`;
        break;
      }
      case "pass-start": {
        const rel = path.relative(baseCwd, event.file);
        spinner.text =
          chalk.cyan("Auditing") + ` ${rel} ` +
          chalk.dim(`· ${event.pass} pass`);
        break;
      }
      case "pass-done": {
        const rel = path.relative(baseCwd, event.file);
        const fc = event.findingCount;
        spinner.text =
          chalk.cyan("Auditing") + ` ${rel} ` +
          chalk.dim(`· ${event.pass} done (${fc} finding${fc === 1 ? "" : "s"})`);
        break;
      }
      case "file-done":
        break;
    }
  };

  const projectName = path.basename(target);
  const auditor = new Auditor({ client, passes, onProgress });

  let report: AuditReport;
  try {
    report = await auditor.auditFiles(files, projectName);
    spinner?.succeed(chalk.green("Audit complete."));
  } catch (err) {
    spinner?.fail(chalk.red("Audit failed."));
    log.error((err as Error).message);
    process.exit(1);
  }

  // ---- output ----
  if (options.json) {
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
    return report;
  }

  printSummary(report, baseCwd);
  printFindings(report, baseCwd);

  // Persist Markdown + JSON to outDir (always — independent of --json stdout flag).
  // Wizard mode also gets these files; that's part of the value of using Sigil.
  let mdPath: string | undefined;
  let jsonPath: string | undefined;
  try {
    [mdPath, jsonPath] = await Promise.all([
      writeMarkdownReport(report, outDir, baseCwd),
      writeJsonReport(report, outDir),
    ]);
  } catch (err) {
    log.warn(`Could not write report files: ${(err as Error).message}`);
  }

  if (mdPath && jsonPath && !options.silent) {
    log.dim("");
    log.dim(`  ${chalk.green("✓")} Saved ${chalk.underline(path.relative(baseCwd, mdPath))}`);
    log.dim(`  ${chalk.green("✓")} Saved ${chalk.underline(path.relative(baseCwd, jsonPath))}`);
  } else if (mdPath && jsonPath && options.silent) {
    log.dim("");
    log.dim(`  ${chalk.green("✓")} ${path.relative(baseCwd, mdPath)}`);
    log.dim(`  ${chalk.green("✓")} ${path.relative(baseCwd, jsonPath)}`);
  }

  // Wizard prints its own outro (severity-aware). Script mode prints here.
  if (!options.silent) {
    printOutro(report);
  }

  if (options.share) {
    try {
      const result = await shareReport(report);
      log.info("");
      log.info(
        `  ${chalk.cyan("⚯")} Shared: ${chalk.bold.underline(result.url)}`,
      );
    } catch (err) {
      log.warn(
        `Could not upload report: ${(err as Error).message}. ` +
          `Local files saved to ${path.relative(baseCwd, outDir) || outDir}.`,
      );
    }
  }

  return report;
}

// --------------------------------------------------------------------------
// helpers
// --------------------------------------------------------------------------

function parsePasses(input?: string): AuditPass[] {
  if (!input) return ALL_PASSES;
  const requested = input.split(",").map((s) => s.trim()) as AuditPass[];
  const valid = requested.filter((p) => ALL_PASSES.includes(p));
  if (valid.length === 0) {
    log.warn(`No valid passes in "${input}". Using all passes.`);
    return ALL_PASSES;
  }
  return valid;
}

function printHeader(
  target: string,
  fileCount: number,
  isMock: boolean,
  out: string,
  passes: AuditPass[],
): void {
  log.info("");
  log.info(chalk.bold.cyan("◈ Sigil") + chalk.dim(` v${SIGIL_VERSION}`));
  log.dim(`  ${path.relative(process.cwd(), target) || "."}`);
  log.info("");
  log.dim(`  Files found:  ${chalk.bold(fileCount)} Solidity file${fileCount === 1 ? "" : "s"}`);
  log.dim(
    `  Mode:         ${
      isMock ? chalk.yellow("mock (no MIMO_API_KEY set)") : chalk.green("real (MiMo API)")
    }`,
  );
  log.dim(`  Passes:       ${chalk.bold(passes.join(", "))}`);
  log.dim(`  Output dir:   ${path.relative(process.cwd(), out) || "."}`);
}

function printFileList(files: string[], baseCwd: string): void {
  log.info("");
  for (const f of files) {
    const chain = detectChain(f);
    const rel = path.relative(baseCwd, f);
    log.info(`  ${chalk.cyan("•")} ${rel} ${chalk.dim(`[${chain ?? "unknown"}]`)}`);
  }
}
