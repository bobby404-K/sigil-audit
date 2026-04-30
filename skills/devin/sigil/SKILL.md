# Sigil — Smart Contract Audit (Devin Skill)

> Drop this folder into `.devin/skills/sigil/` of any project. Devin will
> auto-load it and offer to run Sigil when the user works on smart contracts.

## Description

Sigil is an open-source, multi-agent smart contract auditor powered by
Xiaomi MiMo. Three specialized reasoning agents (vulnerability, gas,
best-practices) run independent passes per file, plus a synthesizer that
aggregates findings into a structured report.

## When to use this skill

Invoke this skill when:

- The user creates or edits a `.sol` file
- The user explicitly asks to "audit", "review", "find vulnerabilities" on
  Solidity code
- The user is preparing to deploy a contract (looks for keywords: `deploy`,
  `verify`, `forge create`, `npx hardhat deploy`, `mainnet`)
- The user asks about gas optimization or best practices on a contract

## How to invoke

From the project root:

```bash
npx sigil scan ./contracts --json
```

For a single file:

```bash
npx sigil scan ./path/to/Vault.sol --json
```

Without `MIMO_API_KEY` set, Sigil falls back to deterministic mock mode —
this is fine for offline demos and CI tests. For real audits:

```bash
export MIMO_API_KEY=...
npx sigil scan ./contracts --json
```

## Output

`--json` returns an `AuditReport` to stdout. Sigil also writes:

- `./.sigil/sigil-report-{timestamp}.md` — GitHub-flavored Markdown
- `./.sigil/sigil-report-{timestamp}.json` — JSON archive

## How Devin should present findings

1. **Summary line** using glyphs (match Sigil's CLI voice):

   ```
   ◆ {critical}   ⚠ {high}   ▲ {medium}   ○ {low}   · {info}
   ```

2. **Top 3 most severe findings**, each with:
   - file:line and category
   - one-line description
   - suggested fix (one sentence)

3. **Severity-aware closing line:**
   - `critical > 0` → `◆ {N} wounds bleed deep. Tend the criticals first. Do not deploy.`
   - `high > 0` → `⚠ Wounds run deep. Patch before you ship.`
   - `medium > 0` → `▲ Some cracks. Worth fixing before you grow.`
   - `low + info > 0` → `✦ Minor scratches. The structure holds.`
   - 0 findings → `✓ No wounds in this realm. Pair with manual review.`

4. **Path to the Markdown report** at `./.sigil/sigil-report-*.md` so the
   user can read the full version.

## Output schema (TypeScript)

```ts
interface AuditReport {
  meta: {
    sigilVersion: string;
    project: string;
    chain: "evm" | "solana" | "move";
    timestamp: string;
    durationMs: number;
    model: string;
    passes: ("vulnerability" | "gas" | "best-practices")[];
  };
  files: Array<{ path: string; loc: number; contracts: string[]; functions: number }>;
  findings: Array<{
    id: string;
    severity: "critical" | "high" | "medium" | "low" | "info";
    category: "vulnerability" | "gas-optimization" | "best-practice" | "code-quality";
    title: string;
    description: string;
    file: string;
    line: number;
    endLine?: number;
    codeSnippet?: string;
    suggestedFix?: string;
    references?: string[];
  }>;
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
}
```

## Caveats Devin should communicate to the user

- Sigil is a **triage tool**, not a substitute for professional audit
- Always pair AI audits with manual review and formal verification before
  production deployment
- Mock mode is curated for the bundled `examples/vulnerable/*` contracts;
  for novel user code in mock mode, expect generic best-effort output

## Links

- Repo: https://github.com/deranalabs/sigil-audit
- Docs: https://github.com/deranalabs/sigil-audit/tree/main/docs
- npm: https://www.npmjs.com/package/sigil
- License: MIT
