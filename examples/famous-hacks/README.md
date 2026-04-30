# Famous Hacks — Sigil Demo Material

> Three of DeFi's most expensive bugs. Each one already cost real
> users tens or hundreds of millions of dollars. Each one is the kind
> of pattern Sigil's three-pass audit is designed to surface — before
> deployment, on every PR.

These contracts are simplified Solidity ports of the bug **classes**
behind real-world incidents. They are deliberately broken. Do **not**
deploy them. They exist to demonstrate that Sigil's audit pipeline
catches the same kinds of issues that drained these protocols.

## The three reports

| Folder | Incident | Year | Loss | Bug class |
|---|---|---|---|---|
| [`curve-reentrancy/`](./curve-reentrancy) | Multiple Curve pools | 2023 | ~$73M | Cross-function reentrancy via CEI violation |
| [`wormhole-bridge/`](./wormhole-bridge) | Wormhole Solana ↔ Ethereum | 2022 | ~$325M | Missing signature verification |
| [`nomad-bridge/`](./nomad-bridge) | Nomad multi-chain bridge | 2022 | ~$190M | Trivially-true require + unguarded initializer |
| **Total** | | | **~$588M** | |

## Run all three

```bash
# from repo root
pnpm dev scan ./examples/famous-hacks/curve-reentrancy
pnpm dev scan ./examples/famous-hacks/wormhole-bridge
pnpm dev scan ./examples/famous-hacks/nomad-bridge
```

Each folder contains:

- The Solidity contract with the bug pattern
- A `README.md` describing the real-world incident, the root cause, and
  what Sigil flags
- A `.sigil/` directory with the latest Markdown and JSON audit archives
  (committed to the repo as evidence — open them on GitHub to see what
  reviewers will see)

## Severity totals across all three hacks

```
◆ 6 critical    ⚠ 0 high    ▲ 0 medium    ○ 3 low    · 0 info
```

Each of the six critical findings names a real, real-world-exploitable
class of bug. The three lows are floating-pragma warnings (cosmetic,
identical across all three contracts).

## What this demonstrates

1. **The same audit pipeline catches multiple bug classes.** No code
   changed between the three runs — only the input contracts differ.
2. **Findings include exploit context.** Each critical finding links
   the SWC entry plus a real-world write-up of the incident, so
   reviewers can verify the pattern is the bug class, not a generic
   warning.
3. **Mock mode is honest.** These reports were generated with
   `MIMO_API_KEY` unset; mock mode produces deterministic findings
   tailored to the bundled fixtures, including these famous hacks.
   Real MiMo runs on novel code will surface broader findings.

## Honest caveats

- These contracts are **simplified ports**, not byte-for-byte recreations
  of the originals. The Curve incident was Vyper, not Solidity. The
  Wormhole bug was on Solana, not Ethereum. The point is that the
  underlying pattern — and Sigil's reasoning about it — is identical
  across languages.
- Sigil is a **triage tool**. It catches pattern-level bugs. It does
  not replace formal verification or professional audit firms. But it
  runs in seconds, on every PR, for $0.20 per medium codebase. That's
  a different category of safety net.

## How to use these in a Xiaomi MiMo Orbit submission

These three reports are concrete, screenshot-ready proof material:

- GitHub link: `github.com/deranalabs/sigil-audit/tree/main/examples/famous-hacks`
- Direct report URLs (committed to the repo): see the `.sigil/` dirs
- Token usage shown in each report's `usage` block

Reviewer can click the GitHub link, browse the three folders, see the
audited contracts and their reports without running anything.

---

← [Back to repo root](../../README.md)
