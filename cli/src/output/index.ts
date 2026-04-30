/**
 * Barrel re-exports for output renderers + writers.
 */

export {
  printSummary,
  printFindings,
  printOutro,
  getOutroLine,
} from "./findings.js";
export type { OutroLine } from "./findings.js";

export { writeMarkdownReport, renderMarkdown } from "./markdown.js";
export { writeJsonReport } from "./json.js";
export { makeReportFilename } from "./filename.js";
export { shareReport } from "./share.js";
export type { ShareResult } from "./share.js";
