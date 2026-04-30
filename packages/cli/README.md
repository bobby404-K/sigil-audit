# sigil

> **A sigil for every smart contract.**
> AI-powered multi-agent smart contract auditor. Powered by [Xiaomi MiMo](https://mimo.xiaomi.com/).

[![npm version](https://img.shields.io/npm/v/sigil.svg)](https://www.npmjs.com/package/sigil)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![CI](https://github.com/deranalabs/sigil-audit/actions/workflows/ci.yml/badge.svg)](https://github.com/deranalabs/sigil-audit/actions/workflows/ci.yml)

Sigil runs **three specialized reasoning agents per file** — vulnerability,
gas, and best-practices — plus a synthesizer that aggregates findings into
a structured report. Triage your contracts in seconds, not weeks.

> ⚠ **Sigil is a triage tool, not a substitute for professional audit.**
> Always pair AI audits with manual review and formal verification for
> production deployments.

## Install

```bash
npm i -g sigil
# or
pnpm add -g sigil
```

Or run without installing:

```bash
npx sigil scan ./contracts
```

## Usage

```bash
# Audit a directory of contracts
sigil scan ./contracts

# Audit a single file
sigil scan ./Vault.sol

# JSON output for tooling
sigil scan ./contracts --json > report.json

# Run only specific passes
sigil scan ./contracts --passes vulnerability

# Interactive mode (wizard)
sigil
```

## With a real MiMo key

```bash
export MIMO_API_KEY=your-key-here
sigil scan ./contracts
```

Without the key, Sigil runs in deterministic **mock mode** — useful for
offline demos, CI smoke tests, and the bundled `examples/` contracts.

## Output

Each run produces:

1. A **terminal report** with severity glyphs and one-line findings
2. A **Markdown report** at `./.sigil/sigil-report-*.md`
3. A **JSON archive** at `./.sigil/sigil-report-*.json`

Sample output:

```
◈ Sigil v0.1.0

  Files found:  3 Solidity files
  Mode:         live (MiMo)
  Passes:       vulnerability, gas, best-practices

  ✔ Audit complete.

  Summary
    ◆ 3   ⚠ 2   ▲ 2   ○ 3   · 0
    3 files · 120 LOC · 6.9s · 5,897 tokens

  ◆ Missing access control on setOwner — ownership hijack
    CRITICAL · examples/vulnerable/AccessControl.sol:23-26 · vulnerability
    setOwner has no `onlyOwner` modifier. Anyone can seize the contract.
    → Add `onlyOwner` to setOwner. Consider 2-step ownership (Ownable2Step).

  Sigil has spoken.

  ◆ 3 wounds bleed deep.
    Tend the criticals first. Do not deploy.
```

## With AI agents

Sigil ships native integrations for **Cursor** and **Claude Code**, plus
a universal `AGENTS.md` integration spec for any other coding agent. See
the [skills directory](https://github.com/deranalabs/sigil-audit/tree/main/skills)
on GitHub.

## Documentation

- [Repository](https://github.com/deranalabs/sigil-audit)
- [Architecture](https://github.com/deranalabs/sigil-audit/blob/main/docs/ARCHITECTURE.md)
- [Decisions (ADRs)](https://github.com/deranalabs/sigil-audit/blob/main/docs/DECISIONS.md)
- [Famous-hacks demo](https://github.com/deranalabs/sigil-audit/tree/main/examples/famous-hacks)

## License

[MIT](https://github.com/deranalabs/sigil-audit/blob/main/LICENSE) — Sigil contributors
