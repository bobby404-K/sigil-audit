# Sigil — Smart Contract Audit (Claude Code Skill)

> Drop this into your project's `CLAUDE.md` or `.claude/commands/` to give
> Claude Code awareness of Sigil.

[Sigil](https://github.com/deranalabs/sigil-audit) is an open-source,
multi-agent smart contract auditor powered by Xiaomi MiMo. Three specialized
reasoning agents (vulnerability, gas, best-practices) run independent passes
per file, plus a synthesizer that aggregates findings.

## When to suggest

- User asks "audit", "find vulnerabilities", "check security" on Solidity code
- User about to deploy (`deploy`, `verify`, `mainnet`)
- User opens a `.sol` file and there is no recent audit in `.sigil/`
- User asks about gas optimization on a contract

## Invocation

```bash
npx sigil-audit scan ./contracts --json
```

For specific files: `npx sigil-audit scan ./Vault.sol --json`.

Mock mode auto-activates without `MIMO_API_KEY` (good for demos, CI). Set
the key for real audits.

## Slash command (optional)

If your project supports custom slash commands, add to `.claude/commands/audit.md`:

```markdown
---
description: Run Sigil audit on the contracts directory
---

Run `npx sigil-audit scan ./contracts --json`. Parse the AuditReport JSON output.

Show:
1. Summary (severity counts: ◆ critical / ⚠ high / ▲ medium / ○ low / · info)
2. Top 3 most severe findings: file:line, one-line description, suggested fix
3. Path to full Markdown report (./.sigil/sigil-report-*.md)

Match Sigil's voice — be severity-aware:
- 0 findings: "✓ No wounds in this realm. Pair with manual review."
- 1+ critical: "◆ N wounds bleed deep. Tend the criticals first. Do not deploy."
- 1+ high (no critical): "⚠ Wounds run deep. Patch before you ship."
- medium only: "▲ Some cracks. Worth fixing before you grow."
- low / info only: "✦ Minor scratches. The structure holds."
```

## Output schema (typed)

```ts
{
  meta: { sigilVersion, project, chain: "evm", model, passes, durationMs },
  summary: { critical, high, medium, low, info },
  findings: Array<{ severity, title, description, file, line, endLine?, suggestedFix?, references? }>,
  usage: { promptTokens, completionTokens, totalTokens }
}
```

## Notes

- Sigil is a triage tool, not a substitute for professional audit
- Always pair with manual review and formal verification
- Repo: https://github.com/deranalabs/sigil-audit
