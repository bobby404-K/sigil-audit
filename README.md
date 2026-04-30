# ◈ Sigil

> **A sigil for every smart contract.**
> AI-powered, multi-agent smart contract auditor. Open source. Powered by Xiaomi MiMo.

[![npm version](https://img.shields.io/npm/v/sigil.svg)](https://www.npmjs.com/package/sigil)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![CI](https://github.com/deranalabs/sigil-audit/actions/workflows/ci.yml/badge.svg)](https://github.com/deranalabs/sigil-audit/actions/workflows/ci.yml)
[![Powered by Xiaomi MiMo](https://img.shields.io/badge/Powered%20by-Xiaomi%20MiMo-orange)](https://mimo.xiaomi.com/)

Sigil runs **three specialized reasoning agents per file** — vulnerability,
gas, and best-practices — plus a synthesizer that aggregates their findings
into a structured report. Triage your contracts in seconds, not weeks.

> ⚠ **Sigil is a triage tool, not a substitute for professional audit.**
> Always pair AI audits with manual review and formal verification for production.

---

## ⚡ Install

### npm

```bash
npm i -g sigil
# or
pnpm add -g sigil
```

Run with:

```bash
sigil scan ./contracts        # audit a directory
sigil                         # interactive ritual mode
```

### As an AI agent skill

If you use **Cursor** or **Claude Code**, drop a [skill wrapper](./skills)
into your config and the agent will invoke Sigil automatically when you
work on Solidity contracts.

For **any other agent** (Cline, Hermes Agent, OpenClaw, Devin, Aider,
Windsurf, custom), paste [`docs/AGENTS.md`](./docs/AGENTS.md) into your
agent's system prompt or project context file. One canonical guide,
works everywhere.

---

## ⚡ Quick try

```bash
git clone https://github.com/deranalabs/sigil-audit.git
cd sigil-audit
pnpm install
pnpm dev scan ./examples/vulnerable
```

You'll see something like:

```
◈ Sigil v0.1.0-alpha.1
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

Plus a Markdown report and a JSON archive saved to `./.sigil/`.

Want to see Sigil catch real-world bugs? Run it on the
[famous-hacks demo](./examples/famous-hacks) — Solidity ports of the
Curve, Wormhole, and Nomad incidents (~$588M lost between them).

---

## 🪐 Distribution layers

```
┌─────────────────────────────────────────────────────────────────┐
│  PRIMARY     npm package — the actual executor                  │
│              packages/cli  ·  npx sigil scan ./contracts        │
├─────────────────────────────────────────────────────────────────┤
│  AGENT       Skill wrappers (Cursor, Claude Code) + universal   │
│  INTEGRATION docs/AGENTS.md for any other agent                 │
├─────────────────────────────────────────────────────────────────┤
│  WEB         Next.js dashboard for shareable reports            │
│              packages/web  ·  --share flag uploads to web API   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📦 Repo layout

```
sigil-audit/
├── packages/
│   ├── cli/                  Sigil CLI (npm package)
│   │   ├── src/
│   │   │   ├── audit/        the multi-agent orchestrator
│   │   │   ├── parsers/      Solidity AST + chain detection
│   │   │   ├── mimo/         MiMo API client (real + mock)
│   │   │   ├── output/       terminal / Markdown / JSON / share
│   │   │   ├── commands/     scan, interactive wizard
│   │   │   └── ...
│   │   └── test/             e2e mock-mode tests (node:test)
│   └── web/                  Next.js dashboard for shareable reports
├── skills/                   Agent skill wrappers (Cursor, Claude Code)
├── docs/
│   ├── AGENTS.md             Universal agent integration guide
│   ├── ARCHITECTURE.md       System design + diagrams
│   └── ...                   (decisions, roadmap, prompts, risks, …)
├── examples/
│   ├── vulnerable/           Three deliberately-broken sample contracts
│   └── famous-hacks/         Curve / Wormhole / Nomad fixtures + reports
└── README.md
```

---

## 🧪 Status

🚧 **Pre-alpha** — built for the [Xiaomi MiMo Orbit creator program](https://100t.xiaomimimo.com/).
See [`docs/ROADMAP.md`](./docs/ROADMAP.md) for the day-by-day plan.

| Phase | State |
|---|---|
| D0  Architecture & decisions    | ✅ done |
| D1  CLI scaffold                | ✅ done |
| D2  Audit pipeline e2e          | ✅ done |
| D3  Output renderers + tests    | ✅ done |
| D4  Web dashboard + skills      | ✅ done |
| D5  GitHub Action / CI          | ✅ done |
| D6  Demo material (famous hacks)| ✅ done |
| D7  Polish + Xiaomi submission  | 🔄 in progress |

---

## 📚 Documentation

All design and planning docs live in [`docs/`](./docs/). Read
[`docs/README.md`](./docs/README.md) first for the recommended reading order.

| Doc | Read for |
|---|---|
| [ARCHITECTURE.md](./docs/ARCHITECTURE.md)         | System design + Mermaid diagrams |
| [DECISIONS.md](./docs/DECISIONS.md)               | 15 ADRs (why TS, why pnpm, why 3 agents…) |
| [ROADMAP.md](./docs/ROADMAP.md)                   | D0–D7 + post-MVP V1 / V2 |
| [PROMPT-ENGINEERING.md](./docs/PROMPT-ENGINEERING.md) | The audit prompts that drive quality |
| [TOKEN-BUDGET.md](./docs/TOKEN-BUDGET.md)         | Token consumption math + Xiaomi pitch |
| [RISKS.md](./docs/RISKS.md)                       | 12 failure modes + mitigations |

---

## 📜 License

[MIT](./LICENSE) — Sigil contributors

## 🙏 Acknowledgments

- Powered by [Xiaomi MiMo](https://mimo.xiaomi.com/) (V2.5-Pro)
- Layout discipline inspired by [Hermes Agent](https://hermes-agent.nousresearch.com/) (Nous Research)
- Audit recall taxonomy informed by [Slither](https://github.com/crytic/slither),
  [Aderyn](https://github.com/Cyfrin/aderyn), and the SWC Registry
- Built with TypeScript, Node 18+, Next.js, Tailwind, [@solidity-parser/parser](https://github.com/solidity-parser/parser),
  [@clack/prompts](https://github.com/natemoo-re/clack), commander.js
