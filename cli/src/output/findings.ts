/**
 * Shared output helpers — pretty rendering for findings, summary, and
 * severity-aware outros. Used by both `sigil scan` (script mode) and the
 * interactive wizard so output looks identical regardless of entry point.
 */

import path from "node:path";
import chalk from "chalk";
import type { AuditReport, Severity } from "../types.js";

const GLYPH: Record<Severity, string> = {
  critical: "◆",
  high: "⚠",
  medium: "▲",
  low: "○",
  info: "·",
};

const COLOR: Record<Severity, (s: string) => string> = {
  critical: chalk.bold.hex("#f87171"),
  high: chalk.bold.hex("#fb923c"),
  medium: chalk.bold.hex("#fbbf24"),
  low: chalk.cyan,
  info: chalk.gray,
};

const LABEL: Record<Severity, string> = {
  critical: "CRITICAL",
  high: "HIGH",
  medium: "MEDIUM",
  low: "LOW",
  info: "INFO",
};

// ---------------------------------------------------------------------------
// summary line — one block, glyph + counts + meta
// ---------------------------------------------------------------------------

export function printSummary(report: AuditReport, cwdForRel?: string): void {
  const { summary, usage, files, meta } = report;
  const out = process.stdout;

  out.write("\n");
  out.write(chalk.bold("  Summary\n"));
  out.write(
    "    " +
      [
        COLOR.critical(`${GLYPH.critical} ${summary.critical}`),
        COLOR.high(`${GLYPH.high} ${summary.high}`),
        COLOR.medium(`${GLYPH.medium} ${summary.medium}`),
        COLOR.low(`${GLYPH.low} ${summary.low}`),
        COLOR.info(`${GLYPH.info} ${summary.info}`),
      ].join("   ") +
      "\n",
  );

  const totalLoc = files.reduce((a, f) => a + f.loc, 0);
  const filesText = files.length === 1 ? "1 file" : `${files.length} files`;
  out.write(
    chalk.dim(
      `    ${filesText} · ${totalLoc} LOC · ${(meta.durationMs / 1000).toFixed(1)}s · ` +
        `${usage.totalTokens.toLocaleString()} tokens\n`,
    ),
  );

  // bonus context line for orientation
  if (cwdForRel) {
    out.write(
      chalk.dim(
        `    ${meta.model} · ${meta.passes.length}-pass audit\n`,
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// findings — glyph-led, indented, severity-colored
// ---------------------------------------------------------------------------

export function printFindings(report: AuditReport, baseCwd: string): void {
  if (report.findings.length === 0) {
    process.stdout.write("\n  " + chalk.green("✓ No issues found.") + "\n");
    return;
  }

  const out = process.stdout;
  out.write("\n");

  for (const f of report.findings) {
    const glyph = COLOR[f.severity](GLYPH[f.severity]);
    const sevLabel = COLOR[f.severity](LABEL[f.severity]);
    const rel = path.relative(baseCwd, f.file);
    const range = f.endLine ? `${f.line}-${f.endLine}` : `${f.line}`;

    out.write(`  ${glyph} ${chalk.bold(f.title)}\n`);
    out.write(
      `    ${chalk.dim(`${sevLabel} · ${rel}:${range} · ${f.category}`)}\n`,
    );
    out.write(`    ${chalk.gray(f.description)}\n`);
    if (f.suggestedFix) {
      out.write(`    ${chalk.green("→")} ${chalk.green(f.suggestedFix)}\n`);
    }
    if (f.references && f.references.length) {
      for (const ref of f.references) {
        out.write(`    ${chalk.dim("↪")} ${chalk.dim.underline(ref)}\n`);
      }
    }
    out.write("\n");
  }
}

// ---------------------------------------------------------------------------
// severity-aware outro — 5 variants, mystical-heavy tone
// ---------------------------------------------------------------------------

export interface OutroLine {
  glyph: string;
  headline: string;
  follow: string;
  color: (s: string) => string;
}

export function getOutroLine(report: AuditReport): OutroLine {
  const { critical, high, medium, low, info } = report.summary;
  const total = critical + high + medium + low + info;

  if (total === 0) {
    return {
      glyph: "✓",
      headline: "No wounds in this realm.",
      follow: "Still — pair with manual review before deployment.",
      color: chalk.green.bold,
    };
  }

  if (critical > 0) {
    const word = critical === 1 ? "wound bleeds deep" : `${critical} wounds bleed deep`;
    return {
      glyph: GLYPH.critical,
      headline: `${word}.`,
      follow: "Tend the criticals first. Do not deploy.",
      color: COLOR.critical,
    };
  }

  if (high > 0) {
    return {
      glyph: GLYPH.high,
      headline: `Wounds run deep — ${high} high-severity issue${high === 1 ? "" : "s"} found.`,
      follow: "Patch before you ship.",
      color: COLOR.high,
    };
  }

  if (medium > 0) {
    return {
      glyph: GLYPH.medium,
      headline: `Some cracks — ${medium} medium-severity finding${medium === 1 ? "" : "s"}.`,
      follow: "Worth fixing before you grow.",
      color: COLOR.medium,
    };
  }

  return {
    glyph: "✦",
    headline: `Minor scratches — ${low + info} minor finding${low + info === 1 ? "" : "s"}.`,
    follow: "The structure holds.",
    color: chalk.cyan,
  };
}

export function printOutro(report: AuditReport): void {
  const line = getOutroLine(report);
  const out = process.stdout;

  out.write("\n");
  out.write(chalk.bold.hex("#fbbf24")("  Sigil has spoken.\n"));
  out.write("\n");
  out.write(`  ${line.color(line.glyph)} ${line.color(line.headline)}\n`);
  out.write(`    ${chalk.dim.italic(line.follow)}\n`);
  out.write("\n");
}
