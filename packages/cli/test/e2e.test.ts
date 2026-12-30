/**
 * End-to-end smoke test (mock mode) — exercises the full CLI pipeline:
 * file discovery → audit → report rendering → file persistence.
 *
 * Uses Node's built-in test runner (zero external deps). Run with:
 *
 *   pnpm test
 *
 * Tests run against the bundled examples/vulnerable contracts so the
 * expected counts are deterministic.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { MimoClient } from "../src/mimo/client.js";
import { Auditor } from "../src/audit/auditor.js";
import { findSolidityFiles } from "../src/utils/glob.js";
import {
  writeMarkdownReport,
  writeJsonReport,
  renderMarkdown,
} from "../src/output/index.js";
import type { AuditPass } from "../src/types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// test/ → packages/cli/ → packages/ → repo root
const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");
const EXAMPLES_DIR = path.join(REPO_ROOT, "examples", "vulnerable");

test("audit pipeline (mock mode) — examples/vulnerable produces expected findings", async () => {
  // force mock mode regardless of env
  process.env.SIGIL_MOCK = "1";

  const files = await findSolidityFiles(EXAMPLES_DIR);
  assert.equal(files.length, 3, "should find 3 sample contracts");

  const client = new MimoClient({ mock: true });
  assert.equal(client.isMock(), true, "client should be in mock mode");

  const auditor = new Auditor({ client });
  const report = await auditor.auditFiles(files, "vulnerable");

  // Summary should match the curated mock fixture.
  assert.equal(report.summary.critical, 3, "expected 3 critical findings");
  assert.equal(report.summary.high, 2, "expected 2 high findings");
  assert.equal(report.summary.medium, 2, "expected 2 medium findings");
  assert.equal(report.summary.low, 3, "expected 3 low findings (floating pragma)");
  assert.equal(report.summary.info, 0, "expected 0 info findings");
  assert.equal(report.findings.length, 10, "expected 10 total findings");

  // Findings must be sorted by severity (critical first).
  assert.equal(report.findings[0]!.severity, "critical");
  assert.equal(report.findings[report.findings.length - 1]!.severity, "low");

  // Token usage must be tracked.
  assert.ok(report.usage.totalTokens > 0, "should track token usage");
  assert.equal(
    report.usage.promptTokens + report.usage.completionTokens,
    report.usage.totalTokens,
    "promptTokens + completionTokens must equal totalTokens",
  );

  // Meta must include all 3 passes by default.
  assert.deepEqual(report.meta.passes, ["vulnerability", "gas", "best-practices"]);

  // Each Finding's codeSnippet must be extracted from real source — never null.
  for (const f of report.findings) {
    assert.ok(f.codeSnippet && f.codeSnippet.length > 0, `finding ${f.id} should have codeSnippet`);
  }
});

test("audit pipeline — line numbers are clamped to file length", async () => {
  process.env.SIGIL_MOCK = "1";
  const files = await findSolidityFiles(EXAMPLES_DIR);
  const client = new MimoClient({ mock: true });
  const auditor = new Auditor({ client });
  const report = await auditor.auditFiles(files, "vulnerable");

  for (const f of report.findings) {
    const fileStat = report.files.find((s) => s.path === f.file);
    assert.ok(fileStat, "finding file must exist in report.files");
    assert.ok(f.line >= 1, `line ${f.line} must be >= 1`);
    assert.ok(f.line <= fileStat.loc, `line ${f.line} must be <= file LOC ${fileStat.loc}`);
  }
});

test("Markdown writer — produces valid file with expected sections", async () => {
  process.env.SIGIL_MOCK = "1";
  const files = await findSolidityFiles(EXAMPLES_DIR);
  const auditor = new Auditor({ client: new MimoClient({ mock: true }) });
  const report = await auditor.auditFiles(files, "vulnerable");

  const tmpOut = await fs.mkdtemp(path.join(tmpdir(), "sigil-test-"));
  try {
    const mdPath = await writeMarkdownReport(report, tmpOut, REPO_ROOT);

    assert.ok(mdPath.endsWith(".md"), "output filename should end with .md");
    const content = await fs.readFile(mdPath, "utf8");

    assert.match(content, /^# ◈ Sigil Audit Report/m);
    assert.match(content, /\*\*Project:\*\* vulnerable/);
    assert.match(content, /\*\*Chain:\*\* EVM/);
    assert.match(content, /## Summary/);
    assert.match(content, /## Files audited/);
    assert.match(content, /## Findings/);
    assert.match(content, /Reentrancy in withdraw/, "should include reentrancy finding");
    assert.match(content, /Missing access control on setOwner/, "should include access control");
    assert.match(content, /SWC-107/, "should include SWC reference");
    assert.match(content, /```solidity/, "should include code blocks");
  } finally {
    await fs.rm(tmpOut, { recursive: true, force: true });
  }
});

test("JSON writer — produces parseable JSON file", async () => {
  process.env.SIGIL_MOCK = "1";
  const files = await findSolidityFiles(EXAMPLES_DIR);
  const auditor = new Auditor({ client: new MimoClient({ mock: true }) });
  const report = await auditor.auditFiles(files, "vulnerable");

  const tmpOut = await fs.mkdtemp(path.join(tmpdir(), "sigil-test-"));
  try {
    const jsonPath = await writeJsonReport(report, tmpOut);

    assert.ok(jsonPath.endsWith(".json"));
    const content = await fs.readFile(jsonPath, "utf8");
    const parsed = JSON.parse(content);

    assert.equal(parsed.meta.project, "vulnerable");
    assert.equal(parsed.summary.critical, 3);
    assert.ok(Array.isArray(parsed.findings));
    assert.equal(parsed.findings.length, 10);
  } finally {
    await fs.rm(tmpOut, { recursive: true, force: true });
  }
});

test("renderMarkdown — empty findings produces clean report", async () => {
  const emptyReport = {
    meta: {
      sigilVersion: "0.0.0-test",
      project: "empty",
      chain: "evm" as const,
      timestamp: "2026-01-01T00:00:00.000Z",
      durationMs: 100,
      model: "test (mock)",
      passes: ["vulnerability"] as AuditPass[],
    },
    files: [],
    findings: [],
    summary: { critical: 0, high: 0, medium: 0, low: 0, info: 0 },
    usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
  };

  const md = renderMarkdown(emptyReport, REPO_ROOT);
  assert.match(md, /✓ No issues found/);
  assert.match(md, /\*\*Total\*\* \| \*\*0\*\*/);
});

test("subset passes — --passes vulnerability runs only that pass", async () => {
  process.env.SIGIL_MOCK = "1";
  const files = await findSolidityFiles(EXAMPLES_DIR);
  const client = new MimoClient({ mock: true });
  const auditor = new Auditor({ client, passes: ["vulnerability"] });
  const report = await auditor.auditFiles(files, "vulnerable");

  assert.deepEqual(report.meta.passes, ["vulnerability"]);
  // Only vulnerability findings should show up; floating pragma (best-practices) skipped.
  assert.equal(report.summary.low, 0, "low (floating pragma) should not appear when only running vuln pass");
});

test("parseFindings — handles bare code fences and inverted endLine", async () => {
  const files = await findSolidityFiles(EXAMPLES_DIR);
  const targetFile = files[0]!;
  const mockClient = new MimoClient({ mock: true });
  mockClient.chat = async () => ({
    content: [
      "```",
      JSON.stringify({
        findings: [
          {
            severity: "high",
            category: "vulnerability",
            title: "Fence and range test",
            description: "Verifies bare fences and inverted endLine handling.",
            line: 5,
            endLine: 2,
          },
        ],
      }),
      "```",
    ].join("\n"),
    model: "mock",
    usage: { promptTokens: 10, completionTokens: 10, totalTokens: 20 },
  });

  const auditor = new Auditor({ client: mockClient, passes: ["vulnerability"] });
  const report = await auditor.auditFiles([targetFile], "edge-case");

  assert.equal(report.findings.length, 1);
  const finding = report.findings[0]!;
  assert.equal(finding.line, 5);
  assert.equal(finding.endLine, 5);
  assert.ok(finding.codeSnippet && finding.codeSnippet.length > 0);
});
