# Nomad Bridge (August 2022) — ~$190M lost

> Run Sigil on this folder to see how the audit pipeline surfaces the
> bug class before deployment.

## What happened

On 1 August 2022, the Nomad cross-chain bridge was drained for roughly
**$190 million** in a chaotic free-for-all. After the first attacker
demonstrated the exploit on-chain, hundreds of copy-paste attackers
joined, simply replacing the recipient address in the original calldata.
It became one of the most public, "decentralized" bridge exploits ever.

The root cause was disturbingly simple. A routine upgrade of the
`Replica` contract initialized the trusted-root variable
`confirmedRoots` to `bytes32(0)`. The bug was that the message-validation
function pre-marked unseen messages as "proven" by checking against the
default value of the storage mapping (`bytes32(0)`) — and the trusted
root had also become `bytes32(0)`. The `require` clause that was meant
to gate processing passed trivially for **any** message hash.

The exploit was: submit a message with arbitrary recipient and amount.
The require check passed because both sides equaled zero. The bridge
released the funds.

> Real write-ups:
> - samczsun's tweet thread — https://twitter.com/samczsun/status/1554252024723546112
> - Coin Monks deep dive — https://medium.com/coinmonks/the-nomad-bridge-hack-a-deeper-dive-deb05761d27
> - Halborn analysis — https://www.halborn.com/blog/post/explained-the-nomad-hack-august-2022

## What Sigil sees

[`NomadLikeBridge.sol`](./NomadLikeBridge.sol) is a Solidity model of the
same defect — initializer that doesn't lock its state, plus a require
clause that becomes trivially true under specific storage values.

```bash
pnpm dev scan ./examples/famous-hacks/nomad-bridge
```

Severity counts:

```
◆ 2   ⚠ 0   ▲ 0   ○ 1   · 0
```

Findings:

- **`◆ CRITICAL`** `process()` — message proven trivially when
  `confirmedRoot` is zero
  - file: `NomadLikeBridge.sol:53-64`
  - when `confirmedRoot` is `bytes32(0)`, the require check passes
    trivially because `messages[h]` defaults to `bytes32(0)` for unseen
    hashes; ANY message becomes proven
  - exact bug behind the $190M exploit
  - fix: explicit `require(messages[h] != bytes32(0))`; reject any
    state where `confirmedRoot` is zero
- **`◆ CRITICAL`** `initialize()` can be called repeatedly — root reset attack
  - file: `NomadLikeBridge.sol:39-43`
  - never sets `initialized = true`; anyone can re-initialize and
    reset `confirmedRoot` to zero
  - fix: add `require(!initialized)` and set the flag, or use OpenZeppelin
    `Initializable`
- **`○ LOW`** Floating pragma (cosmetic)

The full Markdown + JSON archives are in [`./.sigil/`](./.sigil).

## Why this matters

The Nomad incident is the canonical reminder that **"audited" does not
equal "safe"**. The original codebase had been reviewed by professional
firms. The vulnerability slipped through because it manifested only after
a routine upgrade.

What an AI-driven, on-every-PR audit gives you that a one-shot human
audit cannot: continuous coverage. Every state-changing change to the
bridge would re-run the same battery of pattern checks, including
"unguarded initializer" and "trivially-true require clause."

## How to read the saved report

```bash
cat ./.sigil/sigil-report-*.md
jq . ./.sigil/sigil-report-*.json
```

---

← [Back to famous hacks index](../README.md)
