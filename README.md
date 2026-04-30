# ◈ Sigil

> **A sigil for every smart contract.**
> AI-powered smart contract auditor. Open source.

[![npm version](https://img.shields.io/npm/v/sigil.svg)](https://www.npmjs.com/package/sigil)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![CI](https://github.com/deranalabs/sigil-audit/actions/workflows/ci.yml/badge.svg)](https://github.com/deranalabs/sigil-audit/actions/workflows/ci.yml)
[![Powered by Xiaomi MiMo](https://img.shields.io/badge/Powered%20by-Xiaomi%20MiMo-orange)](https://mimo.xiaomi.com/)

Sigil runs three specialized reasoning passes over every Solidity file —
**vulnerability**, **gas**, and **best-practices** — plus a synthesizer
that aggregates findings into a structured report. Triage your contracts
in seconds, not weeks.

> ⚠ Sigil is a **triage tool**, not a substitute for professional audit.
> Always pair AI audits with manual review and formal verification before
> production deployment.

---

## Install

```bash
npm i -g sigil      # or: pnpm add -g sigil
```

Or run without installing:

```bash
npx sigil scan ./contracts
```

## Quick try

```bash
git clone https://github.com/deranalabs/sigil-audit.git
cd sigil-audit
pnpm install
pnpm dev scan ./examples/vulnerable
```

You'll see something like:

```
◈ Sigil v0.1.0
  ./examples/vulnerable

  Files found:  3 Solidity files
  Mode:         mock (no MIMO_API_KEY set)
  Passes:       vulnerability, gas, best-practices

  ✔ Audit complete.

  Summary
    ◆ 3   ⚠ 2   ▲ 2   ○ 3   · 0
    3 files · 120 LOC · 6.9s · 5,897 tokens

  ◆ Missing access control on setOwner — ownership hijack
    CRITICAL · examples/vulnerable/AccessControl.sol:23-26 · vulnerability
    setOwner has no `onlyOwner` modifier. Anyone can seize the contract.
    → Add `onlyOwner` to setOwner. Consider 2-step ownership (Ownable2Step).

  ... (10 findings total)

  Sigil has spoken.

  ◆ 3 wounds bleed deep.
    Tend the criticals first. Do not deploy.
```

A Markdown report and JSON archive are saved to `./.sigil/`.

Without `MIMO_API_KEY`, Sigil runs in deterministic **mock mode** —
useful for offline demos and CI. Set `MIMO_API_KEY` for real audits.

---

## Famous hacks demo

Run Sigil against Solidity ports of three of DeFi's most expensive bugs:

| Hack | Year | Loss | Bug class |
|---|---|---|---|
| [Curve pools](./examples/famous-hacks/curve-reentrancy)   | 2023 | ~$73M  | Cross-function reentrancy |
| [Wormhole bridge](./examples/famous-hacks/wormhole-bridge) | 2022 | ~$325M | Missing signature verification |
| [Nomad bridge](./examples/famous-hacks/nomad-bridge)       | 2022 | ~$190M | Trivially-true require + unguarded init |

```bash
pnpm dev scan ./examples/famous-hacks/wormhole-bridge
```

Reports for each are committed in `.sigil/` alongside the contracts —
see [`examples/famous-hacks/`](./examples/famous-hacks).

---

## With AI agents

Sigil ships native skill wrappers for two coding agents, plus a
universal integration spec for everything else.

| Tool | Path | Install |
|---|---|---|
| Cursor       | [`skills/cursor/sigil.mdc`](./skills/cursor/sigil.mdc) | Copy to `.cursor/rules/sigil.mdc` |
| Claude Code  | [`skills/claude-code/sigil.md`](./skills/claude-code/sigil.md) | Append to `CLAUDE.md` or save as `.claude/commands/audit.md` |
| Anything else | [`docs/AGENTS.md`](./docs/AGENTS.md) | Paste into your agent's system prompt or project context |

When the wrapper is installed, the agent will suggest running Sigil
automatically while you edit `.sol` files.

---

## How it works

1. **Parse.** Sigil walks each input directory, collects Solidity files,
   and extracts AST metadata (contracts, functions, line counts) using
   `@solidity-parser/parser`.
2. **Three independent passes.** For each file, Sigil sends three
   focused prompts to Xiaomi MiMo — one for security vulnerabilities,
   one for gas optimization, one for best-practice / code-quality. Each
   pass operates on the same source but with a different lens.
3. **Synthesize.** A fourth pass aggregates findings, deduplicates,
   normalizes severities, and emits a deterministic `AuditReport` JSON.
4. **Render.** The same JSON powers the terminal output, Markdown
   report, optional shareable web URL, and the agent skill wrappers.

This is the same shape regardless of how Sigil is invoked — CLI flag,
agent skill, or programmatic. See
[`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for the full design.

---

## Repo layout

```
sigil-audit/
├── packages/
│   ├── cli/                  Sigil CLI — published to npm as `sigil`
│   └── web/                  Next.js dashboard for shareable reports
├── skills/                   Cursor + Claude Code skill wrappers
├── docs/                     Architecture, ADRs, prompt engineering, risks
└── examples/
    ├── vulnerable/           Synthetic broken fixtures
    └── famous-hacks/         Curve / Wormhole / Nomad recreations + reports
```

---

## Documentation

| Doc | Read for |
|---|---|
| [ARCHITECTURE.md](./docs/ARCHITECTURE.md)             | System design + Mermaid diagrams |
| [DECISIONS.md](./docs/DECISIONS.md)                   | 15 ADRs (why TS, why pnpm, why 3 passes…) |
| [ROADMAP.md](./docs/ROADMAP.md)                       | Milestones + post-MVP scope |
| [PROMPT-ENGINEERING.md](./docs/PROMPT-ENGINEERING.md) | The prompts that drive audit quality |
| [RISKS.md](./docs/RISKS.md)                           | Failure modes + mitigations |
| [AGENTS.md](./docs/AGENTS.md)                         | Universal agent integration guide |

---

## Contributing

PRs welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for local setup,
test commands, and PR conventions.

## Security

Found a vulnerability in Sigil? Please email `security@derana.dev` —
do not open a public issue. See [SECURITY.md](./SECURITY.md) for scope
and disclosure policy.

## License

[MIT](./LICENSE) — Sigil contributors.

Powered by [Xiaomi MiMo-V2.5-Pro](https://mimo.xiaomi.com/). Built with
TypeScript, Node 18+, [@solidity-parser/parser](https://github.com/solidity-parser/parser),
and [@clack/prompts](https://github.com/natemoo-re/clack). Audit recall
taxonomy informed by [Slither](https://github.com/crytic/slither),
[Aderyn](https://github.com/Cyfrin/aderyn), and the
[SWC Registry](https://swcregistry.io/).
