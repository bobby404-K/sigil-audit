# ◈ Sigil

> **A sigil for every smart contract.** AI-powered, multi-chain, open source.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Powered by Xiaomi MiMo](https://img.shields.io/badge/Powered%20by-Xiaomi%20MiMo-orange)](https://mimo.xiaomi.com/)
[![Status: alpha](https://img.shields.io/badge/status-alpha-red)](#status)

Sigil is an open-source CLI that audits smart contracts using a large language model
and produces a developer-friendly report in **terminal, Markdown, and JSON** formats.
Ships with a **web dashboard** for shareable reports and a **GitHub Action** for
CI/CD-driven audits on every PR.

> ⚠ **Sigil is a triage tool, not a substitute for professional audit.**
> Always pair AI audits with manual review and formal verification for production.

---

## Status

🚧 **Pre-alpha.** This is a 7-day MVP build for the [Xiaomi MiMo Orbit creator program](https://100t.xiaomimimo.com/). See [docs/ROADMAP.md](./docs/ROADMAP.md) for the day-by-day plan.

| Phase | State |
|---|---|
| D0: Architecture & decisions | ✅ done — see [docs/](./docs/) |
| D1: CLI scaffold | ✅ done — `pnpm dev scan ./examples/vulnerable` works |
| D2: Audit pipeline e2e | ⬜ pending |
| D3: Output renderers | ⬜ pending |
| D4: Web dashboard | ⬜ pending |
| D5: GitHub Action | ⬜ pending |
| D6: Demo material | ⬜ pending |
| D7: README polish + Xiaomi submission | ⬜ pending |

---

## Quick try (mock mode, no API key needed)

```bash
git clone https://github.com/deranalabs/sigil-audit.git
cd sigil-audit
pnpm install
pnpm dev scan ./examples/vulnerable
```

You'll see something like:

```
◈ Sigil v0.1.0-alpha.1
  examples/vulnerable

  Files found:  3 Solidity files
  Mode:         mock (no MIMO_API_KEY set)
  Output dir:   .sigil

  • examples/vulnerable/AccessControl.sol [evm]
  • examples/vulnerable/Reentrancy.sol [evm]
  • examples/vulnerable/UncheckedTransfer.sol [evm]
```

---

## Documentation

All design and planning docs live in [`docs/`](./docs/). Read [`docs/README.md`](./docs/README.md) first for the recommended reading order.

| Doc | Read for |
|---|---|
| [ARCHITECTURE.md](./docs/ARCHITECTURE.md) | System design + Mermaid diagrams |
| [DECISIONS.md](./docs/DECISIONS.md) | 15 ADRs (why TS, why pnpm, why 3-pass, etc.) |
| [ROADMAP.md](./docs/ROADMAP.md) | D0-D7 plan + post-MVP V1/V2 |
| [PROMPT-ENGINEERING.md](./docs/PROMPT-ENGINEERING.md) | The audit prompts that drive quality |
| [TOKEN-BUDGET.md](./docs/TOKEN-BUDGET.md) | Token consumption math + Xiaomi pitch |
| [RISKS.md](./docs/RISKS.md) | 12 failure modes + mitigations |

---

## License

[MIT](./LICENSE) — Sigil contributors

## Acknowledgments

- Powered by [Xiaomi MiMo](https://mimo.xiaomi.com/) (V2.5-Pro)
- Inspired by [Slither](https://github.com/crytic/slither) and [Aderyn](https://github.com/Cyfrin/aderyn)
- Built with TypeScript, Node 18+, [@solidity-parser/parser](https://github.com/solidity-parser/parser), commander.js
