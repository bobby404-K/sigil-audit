/**
 * Auditor — orchestrates parsing, prompt assembly, MiMo calls, and finding aggregation.
 */

import { randomUUID } from "node:crypto";
import { parseSolidityFile, type ParsedFile } from "../parsers/solidity.js";
import { MimoClient } from "../mimo/client.js";
import { buildAuditPrompt } from "./prompts.js";
import { SIGIL_VERSION } from "../version.js";
import type {
  AuditPass,
  AuditReport,
  Finding,
  TokenUsage,
} from "../types.js";

export interface AuditOptions {
  passes?: AuditPass[];
  client?: MimoClient;
  onProgress?: (event: ProgressEvent) => void;
}

export type ProgressEvent =
  | { type: "file-start"; file: string; index: number; total: number }
  | { type: "pass-start"; file: string; pass: AuditPass }
  | { type: "pass-done"; file: string; pass: AuditPass; findingCount: number }
  | { type: "file-done"; file: string };

const DEFAULT_PASSES: AuditPass[] = [
  "vulnerability",
  "gas",
  "best-practices",
];

export class Auditor {
  private client: MimoClient;
  private passes: AuditPass[];
  private onProgress?: (event: ProgressEvent) => void;

  constructor(options: AuditOptions = {}) {
    this.client = options.client ?? new MimoClient();
    this.passes = options.passes ?? DEFAULT_PASSES;
    this.onProgress = options.onProgress;
  }

  async auditFiles(filePaths: string[], projectName: string): Promise<AuditReport> {
    const startedAt = Date.now();
    const allFindings: Finding[] = [];
    const fileStatsList = [];
    const usage: TokenUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

    for (let i = 0; i < filePaths.length; i++) {
      const filePath = filePaths[i]!;
      this.onProgress?.({
        type: "file-start",
        file: filePath,
        index: i,
        total: filePaths.length,
      });

      const parsed = await parseSolidityFile(filePath);
      fileStatsList.push(parsed.stats);

      for (const pass of this.passes) {
        this.onProgress?.({ type: "pass-start", file: filePath, pass });
        const found = await this.runPass(parsed, pass, usage);
        allFindings.push(...found);
        this.onProgress?.({
          type: "pass-done",
          file: filePath,
          pass,
          findingCount: found.length,
        });
      }

      this.onProgress?.({ type: "file-done", file: filePath });
    }

    const summary = summarize(allFindings);

    return {
      meta: {
        sigilVersion: SIGIL_VERSION,
        project: projectName,
        chain: "evm",
        timestamp: new Date().toISOString(),
        durationMs: Date.now() - startedAt,
        model: this.client.getModel() + (this.client.isMock() ? " (mock)" : ""),
        passes: this.passes,
      },
      files: fileStatsList,
      findings: sortFindings(allFindings),
      summary,
      usage,
    };
  }

  private async runPass(
    parsed: ParsedFile,
    pass: AuditPass,
    usageAccum: TokenUsage,
  ): Promise<Finding[]> {
    const { system, user } = buildAuditPrompt({
      pass,
      filePath: parsed.path,
      source: parsed.source,
    });

    const resp = await this.client.chat({
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.2,
      maxTokens: 4096,
      responseFormat: "json_object",
    });

    usageAccum.promptTokens += resp.usage.promptTokens;
    usageAccum.completionTokens += resp.usage.completionTokens;
    usageAccum.totalTokens += resp.usage.totalTokens;

    return parseFindings(resp.content, parsed.path, parsed.source);
  }
}

function parseFindings(json: string, filePath: string, source: string): Finding[] {
  let raw: unknown;
  try {
    // strip optional ``` or ```json fences if a model emits them despite instructions
    const cleaned = json.trim().replace(/^```(?:json)?\s*|\s*```$/gi, "").trim();
    raw = JSON.parse(cleaned);
  } catch {
    return [];
  }

  if (!raw || typeof raw !== "object" || !("findings" in raw)) return [];
  const list = (raw as { findings: unknown }).findings;
  if (!Array.isArray(list)) return [];

  const sourceLines = source.split("\n");

  return list
    .filter((f): f is Record<string, unknown> => typeof f === "object" && f !== null)
    .map((f) => {
      const line = clampLine(toNumber(f.line) ?? 1, sourceLines.length);
      const endLine = f.endLine
        ? Math.max(line, clampLine(toNumber(f.endLine) ?? line, sourceLines.length))
        : undefined;

      return {
        id: randomUUID(),
        severity: normalizeSeverity(f.severity),
        category: normalizeCategory(f.category),
        title: String(f.title ?? "Untitled finding").slice(0, 200),
        description: String(f.description ?? ""),
        file: filePath,
        line,
        endLine,
        codeSnippet: extractSnippet(sourceLines, line, endLine),
        suggestedFix: f.suggestedFix ? String(f.suggestedFix) : undefined,
        references: Array.isArray(f.references)
          ? f.references.filter((r): r is string => typeof r === "string")
          : undefined,
      } satisfies Finding;
    });
}

function toNumber(v: unknown): number | undefined {
  if (typeof v === "number") return Number.isFinite(v) ? Math.trunc(v) : undefined;
  if (typeof v === "string") {
    const n = parseInt(v, 10);
    return Number.isNaN(n) ? undefined : n;
  }
  return undefined;
}

function clampLine(line: number, max: number): number {
  return Math.min(Math.max(1, line), max);
}

function extractSnippet(
  lines: string[],
  start: number,
  end?: number,
): string {
  const s = Math.max(0, start - 1);
  const e = Math.min(lines.length, (end ?? start));
  return lines.slice(s, e).join("\n");
}

function normalizeSeverity(s: unknown): Finding["severity"] {
  const allowed: Finding["severity"][] = ["critical", "high", "medium", "low", "info"];
  return (allowed.includes(s as Finding["severity"]) ? s : "info") as Finding["severity"];
}

function normalizeCategory(c: unknown): Finding["category"] {
  const allowed: Finding["category"][] = [
    "vulnerability",
    "gas-optimization",
    "best-practice",
    "code-quality",
  ];
  return (allowed.includes(c as Finding["category"]) ? c : "code-quality") as Finding["category"];
}

const SEVERITY_ORDER: Record<Finding["severity"], number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

function sortFindings(list: Finding[]): Finding[] {
  return [...list].sort((a, b) => {
    const sev = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (sev !== 0) return sev;
    if (a.file !== b.file) return a.file.localeCompare(b.file);
    return a.line - b.line;
  });
}

function summarize(findings: Finding[]): AuditReport["summary"] {
  const summary = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const f of findings) summary[f.severity] += 1;
  return summary;
}
