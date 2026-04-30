# Sigil — Design Documents

> *"Plan twice, code once."* — these documents are the blueprint for Sigil.
> Every code change should be traceable to a design decision recorded here.

---

## Reading order

If you read all 6 docs in order, you will fully understand:
- *what* Sigil is and *why* it exists (ARCHITECTURE)
- *why* the technical choices are what they are (DECISIONS)
- *when* each piece gets built (ROADMAP)
- *how* the LLM is actually prompted (PROMPT-ENGINEERING)
- *how much* it costs and what we're claiming (TOKEN-BUDGET)
- *what could go wrong* and *what we'll do about it* (RISKS)

| # | Doc | Length | Read for |
|---|---|---|---|
| 1 | [ARCHITECTURE.md](./ARCHITECTURE.md) | ~600 lines | System design, components, data model, sequence diagrams |
| 2 | [DECISIONS.md](./DECISIONS.md) | ~400 lines | 15 ADRs — why TypeScript, why pnpm, why 3-pass, etc. |
| 3 | [ROADMAP.md](./ROADMAP.md) | ~250 lines | D0–D7 plan, post-MVP scope |
| 4 | [PROMPT-ENGINEERING.md](./PROMPT-ENGINEERING.md) | ~350 lines | The prompts that drive audit quality |
| 5 | [TOKEN-BUDGET.md](./TOKEN-BUDGET.md) | ~250 lines | Token consumption math + Xiaomi pitch |
| 6 | [RISKS.md](./RISKS.md) | ~300 lines | Failure modes + mitigations |

---

## Quick facts

- **Name:** Sigil
- **Tagline:** *"A sigil for every smart contract."*
- **npm package:** `sigil`
- **License:** MIT
- **Stack:** TypeScript · Node 18+ · pnpm · Next.js · Vercel KV
- **Powered by:** Xiaomi MiMo

---

## What Sigil is

An **open-source, multi-chain smart contract auditor** packaged as:

1. A **CLI** (`npx sigil scan ./contracts`) — primary product
2. A **Web dashboard** for shareable report URLs (Next.js)
3. **Skill wrappers** for Cursor and Claude Code, plus a universal
   `AGENTS.md` integration spec for any other agent

The MVP supports **Solidity / EVM only**. Anchor (Solana) and Move
(Sui/Aptos) are roadmap items.

The audit engine runs **3 independent passes** per file:
- `vulnerability` (security bugs)
- `gas` (gas optimization)
- `best-practices` (code quality)

Each pass is its own MiMo chat call, focused on one concern. This
produces deeper findings than a single-pass approach and is the core
mechanism that justifies high token consumption — see TOKEN-BUDGET.md.

---

## What Sigil is NOT

- A replacement for professional security audits
- A formal verification tool
- A fully autonomous AI agent (it is a CLI tool)
- A SaaS with logins (the web dashboard is auth-less, public-by-URL)

The README and every report footer says: *"Always pair AI audits with
manual review and formal verification for production deployments."*

---

## Folder layout

```
sigil/
├── docs/              # ← you are here (design + decision docs)
├── packages/
│   ├── cli/           # `sigil` — published to npm
│   └── web/           # Next.js dashboard
├── skills/            # Cursor + Claude Code wrappers
└── examples/
    ├── vulnerable/    # synthetic broken fixtures
    └── famous-hacks/  # Curve / Wormhole / Nomad recreations + reports
```

---

## Conventions for contributors

1. Every architectural change starts with a doc edit, not a code change.
2. Each ADR (in DECISIONS.md) gets a number; never reuse one even if rescinded.
3. Update ROADMAP.md as tasks complete — keep it as the source of truth.
4. When in doubt about scope, default to *deferring* to V1+ rather than expanding MVP.
