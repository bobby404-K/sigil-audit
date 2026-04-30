/**
 * Markdown report writer.
 *
 * Renders an AuditReport as GitHub-flavored Markdown so it renders cleanly
 * when pasted into a PR comment, archived in a repo, or viewed on the web.
 */

import path from "node:path";
import fs from "node:fs/promises";
import type { AuditReport, Finding, Severity } from "../types.js";
import { makeReportFilename } from "./filename.js";

const SEVERITY_EMOJI: Record<Severity, string> = {
  critical: "🔴",
  high: "🟠",
  medium: "🟡",
  low: "🔵",
  info: "⚪",
};

const SEVERITY_LABEL: Record<Severity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
  info: "Info",
};

export async function writeMarkdownReport(
  report: AuditReport,
  outDir: string,
  baseCwd: string,
): Promise<string> {
  await fs.mkdir(outDir, { recursive: true });
  const filename = makeReportFilename(report.meta.timestamp, "md");
  const filepath = path.join(outDir, filename);
  await fs.writeFile(filepath, renderMarkdown(report, baseCwd), "utf8");
  return filepath;
}

export function renderMarkdown(report: AuditReport, baseCwd: string): string {
  const lines: string[] = [];
  lines.push(...renderHeader(report));
  lines.push(...renderSummary(report));
  lines.push(...renderFiles(report, baseCwd));
  lines.push(...renderFindings(report, baseCwd));
  lines.push(...renderFooter(report));
  return lines.join("\n");
}

// ---------------------------------------------------------------------------

function renderHeader(report: AuditReport): string[] {
  const { meta } = report;
  return [
    `# ◈ Sigil Audit Report`,
    "",
    `**Project:** ${meta.project}`,
    `**Chain:** ${meta.chain.toUpperCase()}`,
    `**Date:** ${meta.timestamp}`,
    `**Model:** ${meta.model}`,
    `**Passes:** ${meta.passes.join(" · ")}`,
    `**Duration:** ${(meta.durationMs / 1000).toFixed(1)}s`,
    `**Tokens:** ${report.usage.totalTokens.toLocaleString()} ` +
      `(${report.usage.promptTokens.toLocaleString()} in / ` +
      `${report.usage.completionTokens.toLocaleString()} out)`,
    "",
    "> ⚠ Sigil is a triage tool, not a substitute for professional audit. " +
      "Always pair AI audits with manual review and formal verification " +
      "for production deployments.",
    "",
    "---",
    "",
  ];
}

function renderSummary(report: AuditReport): string[] {
  const s = report.summary;
  const total = s.critical + s.high + s.medium + s.low + s.info;
  return [
    `## Summary`,
    "",
    `| Severity | Count |`,
    `| --- | --- |`,
    `| ${SEVERITY_EMOJI.critical} Critical | ${s.critical} |`,
    `| ${SEVERITY_EMOJI.high} High | ${s.high} |`,
    `| ${SEVERITY_EMOJI.medium} Medium | ${s.medium} |`,
    `| ${SEVERITY_EMOJI.low} Low | ${s.low} |`,
    `| ${SEVERITY_EMOJI.info} Info | ${s.info} |`,
    `| **Total** | **${total}** |`,
    "",
    `${report.files.length} file${report.files.length === 1 ? "" : "s"} · ` +
      `${report.files.reduce((a, f) => a + f.loc, 0)} LOC · ` +
      `${total} finding${total === 1 ? "" : "s"}`,
    "",
    "---",
    "",
  ];
}

function renderFiles(report: AuditReport, baseCwd: string): string[] {
  const lines: string[] = [`## Files audited`, ""];
  for (const f of report.files) {
    const rel = path.relative(baseCwd, f.path);
    const contractPart = f.contracts.length
      ? ` · ${f.contracts.map((c) => `\`${c}\``).join(", ")}`
      : "";
    const fnPart = f.functions ? ` · ${f.functions} function${f.functions === 1 ? "" : "s"}` : "";
    lines.push(`- \`${rel}\` (${f.loc} LOC${contractPart}${fnPart})`);
  }
  lines.push("");
  lines.push("---");
  lines.push("");
  return lines;
}

function renderFindings(report: AuditReport, baseCwd: string): string[] {
  if (report.findings.length === 0) {
    return [`## Findings`, "", "✓ No issues found.", "", "---", ""];
  }

  const lines: string[] = [`## Findings`, ""];
  for (let i = 0; i < report.findings.length; i++) {
    const finding = report.findings[i]!;
    lines.push(...renderFinding(finding, i + 1, baseCwd));
  }
  return lines;
}

function renderFinding(finding: Finding, n: number, baseCwd: string): string[] {
  const lines: string[] = [];
  const emoji = SEVERITY_EMOJI[finding.severity];
  const label = SEVERITY_LABEL[finding.severity];
  const rel = path.relative(baseCwd, finding.file);
  const range = finding.endLine ? `${finding.line}-${finding.endLine}` : `${finding.line}`;

  lines.push(`### ${emoji} ${n}. ${escapeMarkdown(finding.title)}`);
  lines.push("");
  lines.push(`**Severity:** ${label}  `);
  lines.push(`**Category:** \`${finding.category}\`  `);
  lines.push(`**Location:** \`${rel}:${range}\``);
  lines.push("");
  lines.push(finding.description);
  lines.push("");

  if (finding.codeSnippet) {
    lines.push("**Code:**");
    lines.push("");
    lines.push("```solidity");
    lines.push(finding.codeSnippet);
    lines.push("```");
    lines.push("");
  }

  if (finding.suggestedFix) {
    lines.push("**Suggested Fix:**");
    lines.push("");
    lines.push(`> ${finding.suggestedFix}`);
    lines.push("");
  }

  if (finding.references && finding.references.length) {
    lines.push("**References:**");
    lines.push("");
    for (const ref of finding.references) {
      lines.push(`- ${ref}`);
    }
    lines.push("");
  }

  lines.push("---");
  lines.push("");
  return lines;
}

function renderFooter(report: AuditReport): string[] {
  return [
    "",
    `*Report generated by [Sigil](https://github.com/deranalabs/sigil-audit) ` +
      `v${report.meta.sigilVersion} on ${report.meta.timestamp}.*`,
    "",
    `*Powered by Xiaomi MiMo · MIT licensed*`,
    "",
  ];
}

function escapeMarkdown(text: string): string {
  // Don't escape — titles tend to use code spans naturally; keep them legible.
  return text;
}
