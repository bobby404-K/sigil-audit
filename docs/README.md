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
- **Domain (planned):** sigil.audit (also sigil.dev)
- **npm package:** `sigil`
- **License:** MIT
- **Stack:** TypeScript · Node 18+ · pnpm · Next.js · Vercel KV
- **Powered by:** Xiaomi MiMo
- **Status:** D0 (architecture complete, code scaffold partial)

---

## What Sigil is

An **open-source, multi-chain smart contract auditor** packaged as:

1. A **CLI** (`npx sigil scan ./contracts`) — primary product
2. A **Web dashboard** at `sigil.audit` — for shareable report URLs
3. A **GitHub Action** — for CI/CD-driven audits on every PR

The MVP supports **Solidity / EVM only**. Anchor (Solana) and Move (Sui/Aptos)
are roadmap items.

The audit engine runs **3 independent passes** per file:
- `vulnerability` (security bugs)
- `gas` (gas optimization)
- `best-practices` (code quality)

Each pass is its own MiMo-Pro chat call, focused on one concern. This produces
deeper findings than a single-pass approach and is the core mechanism that
justifies high token consumption — see TOKEN-BUDGET.md.

---

## What Sigil is NOT

- ❌ A replacement for professional security audits
- ❌ A formal verification tool
- ❌ A "fully autonomous AI agent" — we are a CLI tool
- ❌ A SaaS with logins (MVP is auth-less, public-by-URL)

The README and every report footer will explicitly say: *"Always pair AI audits
with manual review and formal verification for production deployments."*

---

## Folder layout

```
sigil/
├── docs/                  # ← you are here
│   ├── README.md          # this file
│   ├── ARCHITECTURE.md
│   ├── DECISIONS.md
│   ├── ROADMAP.md
│   ├── PROMPT-ENGINEERING.md
│   ├── TOKEN-BUDGET.md
│   └── RISKS.md
├── cli/                   # @sigil/cli — published to npm
├── web/                   # @sigil/web — Next.js dashboard
├── action/                # GitHub Action wrapper
└── examples/              # sample contracts + famous hacks
```

---

## Status of code scaffolding (as of D0)

| Module | State |
|---|---|
| Workspace root (`package.json`, `pnpm-workspace.yaml`, `.gitignore`) | ✅ done |
| `cli/package.json` + `tsconfig.json` + deps installed | ✅ done |
| `cli/src/types.ts` | ✅ written, may revise after review |
| `cli/src/mimo/client.ts` | ✅ written (real + mock), may revise after review |
| `cli/src/parsers/solidity.ts` | ✅ written, may revise after review |
| `cli/src/audit/prompts.ts` | ✅ written, may revise after review |
| `cli/src/audit/auditor.ts` | ✅ written, may revise after review |
| `cli/src/output/{terminal,markdown,json}.ts` | ⬜ pending review |
| `cli/src/commands/scan.ts` | ⬜ pending review |
| `cli/src/cli.ts` + `bin/sigil.ts` | ⬜ pending review |
| `examples/vulnerable/*.sol` | ⬜ pending review |
| `web/` Next.js app | ⬜ pending review |
| `action/` GitHub Action | ⬜ pending review |

After the docs are reviewed and approved, we resume scaffolding. Any
significant change to design requires editing the relevant doc *first*.

---

## Conventions for contributors (and future-self)

1. **Every architectural change starts with a doc edit, not a code change.**
2. Each ADR (in DECISIONS.md) gets a number; never reuse one even if rescinded.
3. Update ROADMAP.md as tasks complete — keep it as the source of truth.
4. When in doubt about scope, default to *deferring* to V1+ rather than expanding MVP.
