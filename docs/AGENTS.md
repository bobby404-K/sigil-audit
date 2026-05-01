# AGENTS.md — Universal AI Agent Integration Guide for Sigil

> Paste the content below as a system prompt addendum, project context file,
> or skill body in **any** AI agent (Cursor, Claude Code, Cline, Hermes Agent,
> OpenClaw, Devin, Aider, Windsurf, custom). The agent will then know what
> Sigil is, when to invoke it, and how to present its output to you.

For agent-specific shorthand wrappers, see [`/skills`](../skills) — currently
[Cursor rule](../skills/cursor) and [Claude Code skill](../skills/claude-code).
PRs welcome for other agents.

---

## What Sigil is

Sigil is an open-source, multi-agent smart contract auditor powered by
Xiaomi MiMo. Three specialized reasoning agents run **independent passes**
per Solidity file (vulnerability, gas, best-practices), plus a synthesizer
that aggregates findings into a structured `AuditReport`.

- Repo: https://github.com/deranalabs/sigil-audit
- npm: https://www.npmjs.com/package/sigil-audit
- License: MIT

## When to invoke Sigil

You (the agent) should suggest running Sigil when the user:

- Edits or creates a `.sol` file
- Asks "audit", "review", "check security", "find vulnerabilities"
- Is preparing to deploy a contract (mentions `deploy`, `verify`,
  `forge create`, `npx hardhat deploy`, `mainnet`)
- Asks about gas optimization or best practices on a Solidity contract

## How to invoke

From the user's project root, in your shell tool:

```bash
npx sigil-audit scan ./contracts --json
```

For a single file:

```bash
npx sigil-audit scan ./Vault.sol --json
```

Without `MIMO_API_KEY` env var, Sigil runs in deterministic mock mode —
useful for offline demos and CI. For real audits:

```bash
export MIMO_API_KEY=...
npx sigil-audit scan ./contracts --json
```

Sigil also writes a Markdown report to `./.sigil/sigil-report-*.md` and a
JSON archive for tooling.

## Output schema (TypeScript)

`--json` returns this structure to stdout:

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
  files: Array<{
    path: string;
    loc: number;
    contracts: string[];
    functions: number;
  }>;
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
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}
```

## How to present findings to the user

After parsing the AuditReport JSON, show:

1. **Summary line** with severity glyphs (match Sigil's CLI voice):

   ```
   ◆ {critical}   ⚠ {high}   ▲ {medium}   ○ {low}   · {info}
   ```

2. **Top 3 most severe findings**, each with:

   - file:line and category
   - one-line description
   - suggested fix (one sentence)

3. **Severity-aware closing line** — pick based on what was found:

   | Trigger | Closing |
   |---|---|
   | `critical > 0` | `◆ {N} wounds bleed deep. Tend the criticals first. Do not deploy.` |
   | `high > 0` (no critical) | `⚠ Wounds run deep — {N} high-severity issues. Patch before you ship.` |
   | `medium > 0` (no higher) | `▲ Some cracks. {N} medium-severity. Worth fixing before you grow.` |
   | `low + info > 0` (no higher) | `✦ Minor scratches. The structure holds.` |
   | All zero | `✓ No wounds in this realm. Pair with manual review.` |

4. **Path to the full Markdown report** at `./.sigil/sigil-report-*.md`
   so the user can read the long version.

## Caveats to communicate to the user

- Sigil is a **triage tool**, not a substitute for professional audit
- Always pair AI audits with **manual review and formal verification**
  before production deployment
- Mock mode (no `MIMO_API_KEY`) is curated for the bundled
  `examples/vulnerable/*` contracts; for novel user code in mock mode,
  expect generic best-effort output

## Persistence note (for agents with memory)

If your agent has persistent memory, store audit findings keyed by:

```
project: {git remote URL}
commit: {git rev-parse HEAD}
findings: {array of finding IDs + status (open/fixed/wontfix)}
```

So future sessions can reference past audits and track resolution.

## What Sigil is NOT

- A code generator
- A formal verifier (use Halmos, Certora, or Foundry's invariant tests)
- A replacement for manual security audits (Trail of Bits, OpenZeppelin,
  Cyfrin, Code4rena, etc.)
- A linter (use Slither for static analysis, this is AI-driven triage)

---

*Maintained at https://github.com/deranalabs/sigil-audit/blob/main/docs/AGENTS.md*
