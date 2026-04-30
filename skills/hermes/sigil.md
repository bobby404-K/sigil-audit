---
name: sigil
description: AI-powered multi-agent smart contract auditor (Solidity, EVM)
tags: [smart-contract, security, audit, solidity, evm, web3]
---

# Sigil — Smart Contract Audit (Hermes Skill)

[Sigil](https://github.com/deranalabs/sigil-audit) is an open-source,
multi-agent smart contract auditor powered by Xiaomi MiMo. It runs three
specialized reasoning agents per file (vulnerability, gas, best-practices)
plus a report synthesizer.

## When to invoke

Trigger this skill when the user:

- Asks to audit, review, or check security of a Solidity contract
- Mentions deploying a smart contract
- Asks about gas optimization or contract best practices
- Pastes Solidity code that includes patterns like `function withdraw`,
  `transfer`, `onlyOwner`, `delegatecall`, etc.

## How to run

From the user's project root, in a sandboxed terminal:

```bash
npx sigil scan ./contracts --json
```

For a single file:

```bash
npx sigil scan ./Vault.sol --json
```

Without `MIMO_API_KEY`, Sigil runs in mock mode (deterministic findings on
the bundled examples, generic-best-effort on user code). For real audits:

```bash
export MIMO_API_KEY=$SIGIL_MIMO_KEY
npx sigil scan ./contracts --json
```

Sigil also writes a Markdown report to `./.sigil/sigil-report-*.md` for
archiving and a JSON copy for tooling.

## Parsing the output

`--json` returns a typed `AuditReport`:

```json
{
  "meta": {
    "sigilVersion": "0.1.0-alpha.1",
    "project": "...",
    "chain": "evm",
    "model": "mimo-v2.5-pro",
    "passes": ["vulnerability", "gas", "best-practices"],
    "durationMs": 7000,
    "timestamp": "..."
  },
  "summary": { "critical": 0, "high": 0, "medium": 0, "low": 0, "info": 0 },
  "findings": [
    {
      "severity": "critical",
      "title": "...",
      "description": "...",
      "file": "...",
      "line": 42,
      "suggestedFix": "...",
      "references": ["https://swcregistry.io/docs/SWC-XXX"]
    }
  ],
  "usage": { "promptTokens": 4924, "completionTokens": 973, "totalTokens": 5897 }
}
```

## How to report findings

After parsing, present to the user:

1. **Summary line** with severity glyphs:
   `◆ {critical}   ⚠ {high}   ▲ {medium}   ○ {low}   · {info}`

2. **Top findings** (max 5): file:line, one-line description, suggested fix.

3. **Severity-aware closing line:**
   - `critical > 0`: "◆ {N} wounds bleed deep. Tend the criticals first. Do not deploy."
   - `high > 0`: "⚠ Wounds run deep — {N} high-severity issues. Patch before you ship."
   - `medium > 0`: "▲ Some cracks. Worth fixing before you grow."
   - `low + info > 0`: "✦ Minor scratches. The structure holds."
   - all zero: "✓ No wounds in this realm. Pair with manual review."

## Persistence note for Hermes memory

Save audit findings to memory keyed by the project's git remote + commit SHA,
so future sessions can reference past audits and track resolution.

## Caveats

- Sigil is a triage tool, **not** a substitute for professional audit
- Always pair AI audits with manual review and formal verification before
  production deployment
- Mock mode produces curated findings on the bundled examples; for novel
  user code in mock mode, expect generic best-effort output

## Links

- Repo: https://github.com/deranalabs/sigil-audit
- Docs: https://github.com/deranalabs/sigil-audit/tree/main/docs
- License: MIT
