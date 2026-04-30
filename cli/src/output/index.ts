/**
 * Barrel re-exports for output renderers.
 *
 * D3 will add Markdown / JSON file writers here. For now, only terminal
 * helpers are real — see output/findings.ts.
 */

export { printSummary, printFindings, printOutro, getOutroLine } from "./findings.js";
export type { OutroLine } from "./findings.js";
