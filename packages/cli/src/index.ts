/**
 * Sigil — public library exports for programmatic use.
 *
 *   import { Auditor, MimoClient } from "sigil";
 *
 * Note: most users will use the CLI. The library entry exists so
 * advanced users can embed Sigil in larger workflows (e.g., custom dashboards).
 */

export type {
  Severity,
  Chain,
  FindingCategory,
  Finding,
  FileStats,
  TokenUsage,
  AuditPass,
  AuditReport,
} from "./types.js";

export { Auditor } from "./audit/auditor.js";
export type { AuditOptions, ProgressEvent } from "./audit/auditor.js";

export { MimoClient } from "./mimo/client.js";
export type { MimoClientOptions, ChatMessage, ChatRequest, ChatResponse } from "./mimo/client.js";

export { detectChain, isSupportedChain } from "./parsers/chainDetect.js";
export { parseSolidityFile } from "./parsers/solidity.js";
export { findSolidityFiles } from "./utils/glob.js";
