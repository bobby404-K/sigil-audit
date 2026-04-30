/**
 * `sigil scan <path>` command.
 *
 * D1: skeleton — list files only.
 * D2: end-to-end audit pipeline with progress spinner. Prints raw summary
 *     to stdout. Pretty terminal/Markdown/JSON renderers come in D3.
 */

import path from "node:path";
import chalk from "chalk";
import ora from "ora";
import { findSolidityFiles } from "../utils/glob.js";
import { detectChain } from "../parsers/chainDetect.js";
import { log } from "../utils/logger.js";
import { MimoClient } from "../mimo/client.js";
import { Auditor, type ProgressEvent } from "../audit/auditor.js";
import type { AuditPass, AuditReport } from "../types.js";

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
const ALL_PASSES: AuditPass[] = ["vulnerability", "gas", "best-practices"];

export async function scanCommand(
  targetPath: string,
  options: ScanCommandOptions,
): Promise<void> {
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
    return;
  }

  // ----- prepare client + auditor -----
  const passes = parsePasses(options.passes);
  const client = new MimoClient({ mock: options.mock });
  const isMock = client.isMock();

  printHeader(target, files.length, isMock, outDir, passes);
  printFileList(files);
  log.info("");

  // ----- run audit with live spinner -----
  const useSpinner = options.progress !== false && !options.quiet;
  const spinner = useSpinner ? ora({ text: "Initializing...", color: "cyan" }).start() : null;

  const onProgress = (event: ProgressEvent): void => {
    if (!spinner) return;
    switch (event.type) {
      case "file-start": {
        const rel = path.relative(process.cwd(), event.file);
        spinner.text = chalk.cyan(`[${event.index + 1}/${event.total}]`) +
          ` ${rel} ${chalk.dim("· starting...")}`;
        break;
      }
      case "pass-start": {
        const rel = path.relative(process.cwd(), event.file);
        spinner.text = chalk.cyan(`Auditing`) + ` ${rel} ` +
          chalk.dim(`· ${event.pass} pass`);
        break;
      }
      case "pass-done": {
        const rel = path.relative(process.cwd(), event.file);
        const fc = event.findingCount;
        spinner.text = chalk.cyan(`Auditing`) + ` ${rel} ` +
          chalk.dim(`· ${event.pass} done (${fc} finding${fc === 1 ? "" : "s"})`);
        break;
      }
      case "file-done":
        // covered by next file-start or by completion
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

  log.info("");
  printSummary(report);
  log.info("");

  // ----- D2: print raw findings (D3 will replace this with pretty rendering) -----
  if (options.json) {
    log.raw(JSON.stringify(report, null, 2));
    return;
  }

  printFindingsRaw(report);

  // share / persist hooks come in D3+
  if (options.share) {
    log.dim("\n[D4 stub] --share flag: web upload not yet implemented.");
  }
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
  log.info(chalk.bold.cyan("◈ Sigil") + chalk.dim(" v0.1.0-alpha.1"));
  log.dim(`  ${path.relative(process.cwd(), target) || "."}`);
  log.info("");
  log.dim(`  Files found:  ${chalk.bold(fileCount)} Solidity file${fileCount === 1 ? "" : "s"}`);
  log.dim(`  Mode:         ${isMock ? chalk.yellow("mock (no MIMO_API_KEY set)") : chalk.green("real (MiMo API)")}`);
  log.dim(`  Passes:       ${chalk.bold(passes.join(", "))}`);
  log.dim(`  Output dir:   ${path.relative(process.cwd(), out) || "."}`);
}

function printFileList(files: string[]): void {
  log.info("");
  for (const f of files) {
    const chain = detectChain(f);
    const rel = path.relative(process.cwd(), f);
    log.info(`  ${chalk.cyan("•")} ${rel} ${chalk.dim(`[${chain ?? "unknown"}]`)}`);
  }
}

function printSummary(report: AuditReport): void {
  const { summary, usage, files, meta } = report;
  const total = summary.critical + summary.high + summary.medium + summary.low + summary.info;

  log.info(chalk.bold("Summary"));
  log.info(
    `  ${chalk.bgRed.white.bold(" CRITICAL ")} ${chalk.bold(summary.critical)}    ` +
      `${chalk.red.bold("HIGH")} ${chalk.bold(summary.high)}    ` +
      `${chalk.yellow.bold("MEDIUM")} ${chalk.bold(summary.medium)}    ` +
      `${chalk.cyan("LOW")} ${chalk.bold(summary.low)}    ` +
      `${chalk.gray("INFO")} ${chalk.bold(summary.info)}`,
  );
  log.dim(
    `  ${files.length} file${files.length === 1 ? "" : "s"} · ` +
      `${files.reduce((a, f) => a + f.loc, 0)} LOC · ` +
      `${total} finding${total === 1 ? "" : "s"} · ` +
      `${(meta.durationMs / 1000).toFixed(1)}s`,
  );
  log.dim(
    `  ${usage.totalTokens.toLocaleString()} tokens used (${usage.promptTokens.toLocaleString()} in / ${usage.completionTokens.toLocaleString()} out)`,
  );
}

function printFindingsRaw(report: AuditReport): void {
  if (report.findings.length === 0) {
    log.info(chalk.green("✓ No issues found.\n"));
    return;
  }

  const SEV_COLORS = {
    critical: chalk.bgRed.white.bold,
    high: chalk.red.bold,
    medium: chalk.yellow.bold,
    low: chalk.cyan,
    info: chalk.gray,
  } as const;

  log.info(chalk.dim("─".repeat(70)));
  log.dim("[D2 raw output — D3 will make this pretty]");
  log.info(chalk.dim("─".repeat(70)));

  for (const f of report.findings) {
    const sev = SEV_COLORS[f.severity](`[${f.severity.toUpperCase()}]`);
    const rel = path.relative(process.cwd(), f.file);
    const range = f.endLine ? `${f.line}-${f.endLine}` : `${f.line}`;
    log.info("");
    log.info(`${sev}  ${chalk.bold(f.title)}`);
    log.dim(`    ${rel}:${range}  ·  ${f.category}`);
    log.info(`    ${chalk.gray(f.description)}`);
    if (f.suggestedFix) {
      log.info(`    ${chalk.green("→")} ${chalk.green(f.suggestedFix)}`);
    }
  }

  log.info("");
  log.info(chalk.dim("─".repeat(70)));
}
