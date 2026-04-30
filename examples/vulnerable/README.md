# Sigil — Vulnerable Examples

> ⚠ **These contracts are intentionally broken.** Do not copy them into production.
> They exist to demonstrate Sigil's findings on well-known vulnerability classes.

| File | Vulnerability class | SWC reference |
|---|---|---|
| `Reentrancy.sol` | Reentrancy via CEI-pattern violation | [SWC-107](https://swcregistry.io/docs/SWC-107) |
| `UncheckedTransfer.sol` | Unchecked ERC20 return + gas-loop issues | [SWC-104](https://swcregistry.io/docs/SWC-104) |
| `AccessControl.sol` | Missing access control on privileged functions | [SWC-105](https://swcregistry.io/docs/SWC-105) |

## Run the audit (mock mode — no MiMo key needed)

```bash
# from repo root
pnpm dev scan ./examples/vulnerable
```

Expected output (D1 skeleton — file listing only):

```
◈ Sigil v0.1.0-alpha.1
  examples/vulnerable

  Files found:  3 Solidity files
  Mode:         mock (no MIMO_API_KEY set)
  Output dir:   .sigil

  • examples/vulnerable/AccessControl.sol [evm]
  • examples/vulnerable/Reentrancy.sol [evm]
  • examples/vulnerable/UncheckedTransfer.sol [evm]

[D1 skeleton] Would run 3 passes × 3 files = 9 audits.
Real audit pipeline lands in D2 — see docs/ROADMAP.md
```

## After D2 (audit pipeline complete)

Each file is expected to surface multiple findings:

| File | Expected findings (mock mode) |
|---|---|
| Reentrancy.sol | 1× critical (reentrancy), 1× info (NatSpec) |
| UncheckedTransfer.sol | 2× high (unchecked transfer x2), 1× medium (loop length cache) |
| AccessControl.sol | 2× high (missing onlyOwner x2) |

These are deterministic in mock mode (see `cli/src/mimo/client.ts → inferMockFindings`).

In **real mode** (with `MIMO_API_KEY`), MiMo will surface additional findings
beyond the curated mock set.
