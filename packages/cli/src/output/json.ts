/**
 * JSON report writer — persists an AuditReport to disk for tooling integration.
 *
 * Different from `--json` flag, which streams the report to stdout for
 * piping. This writer always saves to outDir even when terminal mode is on,
 * so users have a machine-readable archive.
 */

import path from "node:path";
import fs from "node:fs/promises";
import type { AuditReport } from "../types.js";
import { makeReportFilename } from "./filename.js";

export async function writeJsonReport(
  report: AuditReport,
  outDir: string,
): Promise<string> {
  await fs.mkdir(outDir, { recursive: true });
  const filename = makeReportFilename(report.meta.timestamp, "json");
  const filepath = path.join(outDir, filename);
  await fs.writeFile(filepath, JSON.stringify(report, null, 2), "utf8");
  return filepath;
}
