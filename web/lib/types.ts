/**
 * Web type re-exports — single source of truth lives in cli/src/types.ts.
 * We import via relative path so the web side never drifts from CLI shape.
 *
 * Note: web/ doesn't import the CLI as a package — both are workspaces and
 * we just borrow the type definitions. No runtime coupling.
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
} from "../../cli/src/types.js";
