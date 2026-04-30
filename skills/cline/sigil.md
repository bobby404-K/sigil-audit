# Sigil — Smart Contract Audit (Cline Custom Command)

> Add to your `.clinerules` or as a custom mode prompt in Cline.

[Sigil](https://github.com/deranalabs/sigil-audit) is an open-source,
multi-agent smart contract auditor powered by Xiaomi MiMo. Use it whenever
the user works on Solidity contracts or asks for a security review.

## Trigger conditions

Suggest Sigil when the user:
- Edits or creates a `.sol` file
- Says "audit", "find bugs", "security check", "vulnerability scan"
- Is preparing to deploy (`deploy`, `verify`, `forge create`, `npx hardhat deploy`)
- Asks about gas optimization on a contract

## Invocation

```bash
npx sigil scan ./contracts --json
```

For a single file: `npx sigil scan ./Vault.sol --json`

Without `MIMO_API_KEY`, runs in mock mode (deterministic, good for demos).

## Custom mode prompt for Cline

Paste into your custom mode prompt:

> You are an AI assistant integrated with Sigil, an open-source multi-agent
> smart contract auditor. When the user mentions Solidity, .sol files, or
> security review, offer to run Sigil:
>
>     npx sigil scan ./contracts --json
>
> Parse the AuditReport JSON output. Always show severity-aware summary using
> ◆ ⚠ ▲ ○ · glyphs. Surface the top 3 most severe findings with file:line,
> a one-line description, and the suggested fix. Link to the full Markdown
> report at `./.sigil/sigil-report-*.md`.
>
> Use Sigil's voice for the closing line based on severity:
>   - critical > 0: "◆ N wounds bleed deep. Tend the criticals first."
>   - high > 0:     "⚠ Wounds run deep. Patch before you ship."
>   - medium > 0:   "▲ Some cracks. Worth fixing before you grow."
>   - low only:     "✦ Minor scratches. The structure holds."
>   - 0 findings:   "✓ No wounds in this realm."

## Output format

Returns AuditReport JSON. See https://github.com/deranalabs/sigil-audit/tree/main/docs
for the full schema.

## Notes

- Sigil is a triage tool, not a substitute for professional audit
- Markdown + JSON archives are saved to `./.sigil/`
- Repo: https://github.com/deranalabs/sigil-audit
