/**
 * Core types for Sigil — AI-powered smart contract auditor.
 */

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export type Chain = "evm" | "solana" | "move";

export type FindingCategory =
  | "vulnerability"
  | "gas-optimization"
  | "best-practice"
  | "code-quality";

/**
 * A single audit finding (issue) detected in a contract.
 */
export interface Finding {
  id: string;
  severity: Severity;
  category: FindingCategory;
  title: string;
  description: string;
  file: string;
  line: number;
  endLine?: number;
  codeSnippet?: string;
  suggestedFix?: string;
  references?: string[];
}

/**
 * Statistics about a single source file processed.
 */
export interface FileStats {
  path: string;
  loc: number;
  contracts: string[];
  functions: number;
}

/**
 * Token usage from the AI provider for billing/transparency.
 */
export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd?: number;
}

/**
 * Audit pass — one analytical lens.
 */
export type AuditPass = "vulnerability" | "gas" | "best-practices";

/**
 * Final audit report.
 */
export interface AuditReport {
  meta: {
    sigilVersion: string;
    project: string;
    chain: Chain;
    timestamp: string;
    durationMs: number;
    model: string;
    passes: AuditPass[];
  };
  files: FileStats[];
  findings: Finding[];
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
  usage: TokenUsage;
}
