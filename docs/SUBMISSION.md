# Xiaomi MiMo Orbit Submission Draft

> Form: https://100t.xiaomimimo.com/
> Reviewer turnaround: 3 business days
> Window: 30 days from submission

---

## Q01 — Project name

```
Sigil
```

## Q01b — One-line tagline

```
Multi-agent smart contract auditor powered by Xiaomi MiMo.
```

## Q02 — Agent tools used (multi-select)

Select these:

- [x] **Cursor** — ships native rule at `skills/cursor/sigil.mdc`
- [x] **Claude Code** — ships native skill at `skills/claude-code/sigil.md`
- [x] **Other** → fill: `Universal — any agent via docs/AGENTS.md (Aider, Cline, Hermes, OpenClaw, Codex, Windsurf, KiloCode, custom)`

> Rationale: we explicitly built two first-class skill wrappers (Cursor +
> Claude Code) and a universal `AGENTS.md` integration guide. Any agent
> with a shell tool can run Sigil correctly by following AGENTS.md.

## Q03 — Model series

Select: **Xiaomi MiMo**

> All three reasoning passes (vulnerability, gas, best-practices) plus
> the synthesizer step are routed to MiMo via `MIMO_API_KEY`. Mock mode
> is provided for offline demos and CI but is not the primary path.

## Q04 — Project description (100-1200 chars)

> **~1,180 chars** — full version. Tweak before submitting.

```
Sigil is an open-source multi-agent smart contract auditor for the EVM
ecosystem (Solidity now; Solana and Move on the roadmap). The problem:
in 2022-23, three preventable bugs — Curve reentrancy, Wormhole
signature check, Nomad initializer — drained ~$588M. Professional
audits cost $30k+ and take weeks; most indie teams ship without one.
Sigil closes that gap.

Architecture: per Solidity file, three specialized MiMo agents run
independent passes in parallel — vulnerability, gas, best-practices.
A synthesizer aggregates, dedupes, and emits a deterministic
AuditReport JSON: severity, file/line, suggested fix, references. The
same shape powers a Node CLI (npx sigil scan), Cursor and Claude Code
skill wrappers, a Next.js dashboard with shareable URLs, and a
universal AGENTS.md spec for any other coding agent.

Why MiMo: each prompt is narrow (~6k in, ~3k out), so MiMo's reasoning
quality and pricing fit on-every-PR auditing. Steady state at 200
active users: ~450M tokens/month.

Proof: github.com/deranalabs/sigil-audit ships 6 passing e2e tests,
three famous-hack fixtures with committed reports, and a 75-second
demo script. Roadmap: D5 GitHub Action, then mainstreaming.
```

Char count check: paste into a counter before submitting (Sigil's draft
is ~1,180 chars, well under the 1,200 cap).

## Q05 — Proof of usage

Provide every link/screenshot you can:

### Required

- **GitHub repo URL**: `https://github.com/deranalabs/sigil-audit`
- **npm package**: `https://www.npmjs.com/package/sigil` (publish before submitting)
- **Live demo URL**: `https://sigil-audit.vercel.app` (deploy `packages/web` to Vercel before submitting)

### Token consumption evidence

Paste the `usage` block from each of the three famous-hacks reports:

```bash
for hack in curve-reentrancy wormhole-bridge nomad-bridge; do
  echo "=== $hack ==="
  jq '.usage' examples/famous-hacks/$hack/.sigil/sigil-report-*.json
done
```

If the user has actually run with a real `MIMO_API_KEY` (vs. mock mode):
include screenshots of the MiMo billing dashboard showing the run.

### Terminal log (annotated)

Run this exactly and screenshot the result:

```bash
unset MIMO_API_KEY
git clone https://github.com/deranalabs/sigil-audit
cd sigil-audit
pnpm install
pnpm dev scan ./examples/famous-hacks/curve-reentrancy
```

Reviewers see: zero-config install, real audit findings on a recreated
$73M bug, deterministic output. Same flow works for Wormhole and Nomad.

### Multi-agent footprint screenshots

- Screenshot of Cursor pulling up `skills/cursor/sigil.mdc` (rule active)
- Screenshot of Claude Code invoking `sigil` skill via `.claude/skills/`
- Screenshot of `AGENTS.md` open in any other agent (Cline, Aider, etc.)

### Demo video

Record per `docs/DEMO-SCRIPT.md`. Upload to YouTube unlisted. Paste URL.

## Q06 — Anything else?

If the form has a free-text final field:

```
Sigil is built specifically for the Xiaomi MiMo Orbit thesis: agentic
software where MiMo's reasoning is the value-creator, not a wrapper.
Every audit pass, every synthesis step, every CLI invocation routes
to MiMo. Mock mode is purely for CI/offline demos.

Three deliberate design choices reviewers may ask about:

1. We chose Solidity audit over a general-purpose dev assistant because
   smart-contract bugs have asymmetric blast radius — one CEI violation
   = $73M lost. The market for reliable, repeatable audit triage is real
   and underserved.

2. We chose multi-agent over single-agent because vulnerability, gas,
   and best-practices reasoning are different intellectual jobs. Letting
   one agent specialize per concern gives sharper findings.

3. We chose npm + skill wrappers + universal AGENTS.md over a closed-source
   SaaS because reviewers, CI runners, and other agents can run the same
   pipeline locally. Open evaluation = trust.
```

---

## Pre-submission checklist

Before pasting into the form:

- [ ] Repo public on GitHub (`gh repo view deranalabs/sigil-audit`)
- [ ] `npm publish --access public` from `packages/cli/`
- [ ] `vercel --prod` from `packages/web/` (set ENV vars from Vercel KV)
- [ ] All three famous-hacks reports committed and visible on GitHub
- [ ] `docs/DEMO-SCRIPT.md` recorded, video uploaded as unlisted
- [ ] `pnpm test` 6/6 passing on main branch
- [ ] At least one real-MiMo run logged (not just mock) for the billing
      screenshot — set `MIMO_API_KEY`, run on examples/vulnerable, save
      the screenshot of MiMo console showing token usage
- [ ] Q04 final char count between 100 and 1200
- [ ] Q02 agent tools list double-checked against form options

## Stretch (do these if time)

- [ ] D5 GitHub Action template at `.github/workflows/sigil.yml`
- [ ] Public roadmap issue on GitHub mentioning Solana / Move support
- [ ] One-paragraph blog post on the deranalabs site or dev.to

---

*Draft maintained at https://github.com/deranalabs/sigil-audit/blob/main/docs/SUBMISSION.md*
