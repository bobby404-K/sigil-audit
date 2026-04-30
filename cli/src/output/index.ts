/**
 * Output renderers — placeholders for D1.
 * D3 fills in the actual implementations (terminal/markdown/json).
 *
 * Keeping this stub here means commands/scan.ts can already import them
 * without TS errors, and we won't have to refactor imports in D3.
 */

import type { AuditReport } from "../types.js";

export function renderReport(_report: AuditReport): string {
  return "[D1 stub] Terminal renderer not yet implemented — see ROADMAP.md D3.";
}

export function writeMarkdownReport(
  _report: AuditReport,
  _outDir: string,
): Promise<string> {
  return Promise.resolve("[D1 stub] Markdown renderer pending D3.");
}

export function writeJsonReport(
  _report: AuditReport,
  _outDir: string,
): Promise<string> {
  return Promise.resolve("[D1 stub] JSON renderer pending D3.");
}
