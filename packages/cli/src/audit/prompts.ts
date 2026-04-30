/**
 * Audit prompt templates. Each pass focuses on one analytical lens.
 * The model is asked to return a strict JSON object so we can render it cleanly.
 */

import type { AuditPass } from "../types.js";

const SYSTEM_PROMPT = `You are Sigil, an expert smart-contract security auditor with deep knowledge of:
- EVM internals (gas, storage layout, calldata, opcodes)
- Solidity idioms and footguns (reentrancy, oracle manipulation, access control, integer overflow)
- DeFi attack vectors (price manipulation, sandwich, MEV, flash loans)
- Best practices (CEI pattern, OpenZeppelin standards, NatSpec, testing)

Your job: review one contract file and return findings as STRICT JSON.

OUTPUT FORMAT — return ONLY JSON, no markdown, no prose:
{
  "findings": [
    {
      "severity": "critical" | "high" | "medium" | "low" | "info",
      "category": "vulnerability" | "gas-optimization" | "best-practice" | "code-quality",
      "title": "Short finding title (max 80 chars)",
      "description": "1-3 sentences explaining the issue and its impact",
      "line": 42,
      "endLine": 48,
      "suggestedFix": "Concrete code-level fix instruction (or short corrected snippet)",
      "references": ["https://swcregistry.io/docs/SWC-XXX"]
    }
  ]
}

If no issues are found in this pass, return: {"findings": []}.

Be precise: line numbers MUST match the source you receive.
Be honest: do not invent issues to fill the report. False positives erode trust.`;

const PASS_PROMPTS: Record<AuditPass, string> = {
  vulnerability: `Analyze the file below for SECURITY VULNERABILITIES only.

Focus on:
- Reentrancy (CEI pattern violations)
- Access control gaps (missing onlyOwner, role checks)
- Unchecked external calls / unchecked ERC20 returns
- Oracle / price manipulation
- Integer over/underflow (where unchecked or pre-0.8)
- Front-running / MEV exposure
- Storage collisions, proxy issues
- Signature replay
- Denial of Service
- Incorrect use of tx.origin

Skip gas-only or cosmetic issues — those are separate passes.`,

  gas: `Analyze the file below for GAS OPTIMIZATION opportunities only.

Focus on:
- Storage reads inside loops (cache to local)
- Array .length read in loop condition
- Repeated SLOAD that could be MLOAD
- Use of memory vs calldata for read-only params
- Custom errors vs require strings
- Unchecked math where overflow is impossible
- Bit-packing struct layout
- Constants vs immutables

Skip security & best-practice issues — those are separate passes.`,

  "best-practices": `Analyze the file below for CODE QUALITY & BEST-PRACTICES only.

Focus on:
- Missing NatSpec on public/external functions
- Floating pragma vs locked
- Missing event emission for state changes
- Magic numbers vs named constants
- Function visibility (default vs explicit)
- Missing input validation (zero-address checks, bounds)
- Use of latest stable Solidity / OpenZeppelin versions

Skip security & gas issues — those are separate passes.`,
};

export function buildAuditPrompt(args: {
  pass: AuditPass;
  filePath: string;
  source: string;
}): { system: string; user: string } {
  const numbered = numberLines(args.source);
  const user = `${PASS_PROMPTS[args.pass]}

FILE: ${args.filePath}

SOURCE (line numbers prefixed):
${numbered}`;
  return { system: SYSTEM_PROMPT, user };
}

function numberLines(source: string): string {
  return source
    .split("\n")
    .map((line, i) => `${String(i + 1).padStart(4, " ")} | ${line}`)
    .join("\n");
}
