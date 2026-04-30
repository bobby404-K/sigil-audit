# Wormhole Bridge (February 2022) — ~$325M lost

> Run Sigil on this folder to see how the audit pipeline surfaces the
> bug class before deployment.

## What happened

On 2 February 2022, an attacker minted **120,000 wETH** out of thin air
on Solana through the Wormhole bridge. They then transferred most of it
across to Ethereum, draining backing collateral. Total loss: roughly
**$325 million**, the second-largest DeFi exploit at the time.

The bug lived in a single function on Solana: `verify_signatures`. It
called `load_instruction_at` to fetch the previous instruction in the
transaction, expecting it to be a `secp256k1` signature verification
instruction provided by Solana's runtime. But the legacy version of
`load_instruction_at` did **not** check that the loaded instruction was
issued by the secp256k1 program — so the attacker passed in a regular
`SystemProgram` instruction with crafted bytes that simply *looked* like
a successful signature, and the bridge accepted it.

With the bridge convinced that 120,000 ETH had been locked on Ethereum,
it minted 120,000 wETH on Solana and the attacker withdrew.

> Real write-ups:
> - samczsun's deep dive — https://samczsun.com/the-design-flaw-in-the-wormhole-attack/
> - Extropy post-mortem — https://medium.com/extropy-io/solanas-wormhole-hack-post-mortem-analysis-3b68b9e88e13
> - Trail of Bits "Solana SDK 1.8.0 changelog" trail — https://blog.trailofbits.com/

## What Sigil sees

[`WormholeLikeBridge.sol`](./WormholeLikeBridge.sol) is a Solidity port
of the same class of bug — the cross-chain flow is collapsed into a
single contract, but the missing-signature-check pattern is identical.

```bash
pnpm dev scan ./examples/famous-hacks/wormhole-bridge
```

Severity counts:

```
◆ 2   ⚠ 0   ▲ 0   ○ 1   · 0
```

Findings:

- **`◆ CRITICAL`** Signature verification missing — unlimited mint
  - file: `WormholeLikeBridge.sol:50-65`
  - `complete()` accepts a v/r/s signature triple but never runs
    `ecrecover` or compares the recovered signer to the trusted guardian
  - any address can submit forged values and the bridge mints
  - fix: hash the message, run `ecrecover`, compare to the guardian
    BEFORE minting
- **`◆ CRITICAL`** Missing access control on `setGuardian` — total takeover
  - file: `WormholeLikeBridge.sol:71-73`
  - even if signatures were checked, anyone can rotate the guardian
- **`○ LOW`** Floating pragma (cosmetic)

The full Markdown + JSON archives are in [`./.sigil/`](./.sigil).

## Why this matters

Bridge bugs are catastrophic because the protocol's solvency is the
attacker's loot. The Wormhole bug was a single missing check on a
single function. Sigil's vulnerability-pass charter explicitly looks
for "incorrect signature verification" — exactly the kind of audit
question that would have flagged this contract within seconds.

The lesson is uncomfortable: this code went through formal review, was
audited by Neodyme, and still shipped. AI-driven triage is not a
replacement for those reviews — but it is a cheap, repeatable second
opinion that runs on every PR.

## How to read the saved report

```bash
cat ./.sigil/sigil-report-*.md
jq . ./.sigil/sigil-report-*.json
```

---

← [Back to famous hacks index](../README.md)
