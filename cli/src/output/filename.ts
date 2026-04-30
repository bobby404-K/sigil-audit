/**
 * Filename generator for persisted reports.
 * Produces FS-safe timestamped filenames so multiple runs don't collide.
 *
 *   sigil-report-2026-04-30T11-50-16-253.md
 */

export function makeReportFilename(
  timestamp: string,
  ext: "md" | "json",
): string {
  // Replace colons (forbidden on Windows) and dots in fractional seconds
  // with dashes. The Z suffix stays.
  const safe = timestamp.replace(/[:.]/g, "-");
  return `sigil-report-${safe}.${ext}`;
}
