# Sigil — Roadmap

> Day-by-day execution plan from D0 (today) → D7 (Xiaomi submission), plus
> V1 / V2 / V3 milestones for life beyond the hackathon.

**Submission deadline:** May 28, 2026 (Xiaomi MiMo Orbit deadline)
**Solo developer, full-time** — assumes 6-8 focused hours/day

---

## Strategy at a glance

```
┌─────────┬─────────────────────────────────────────────────────────────┐
│  D0     │  Architecture & decisions (this document)                    │
│  D1     │  CLI scaffold, types, MiMo client (mock), Solidity parser    │
│  D2     │  Audit orchestrator, 3-pass prompts, end-to-end mock run     │
│  D3     │  Terminal renderer, Markdown + JSON output                   │
│  D4     │  Web dashboard (Next.js): /, /r/[id], API + Vercel KV        │
│  D5     │  GitHub Action wrapper + integration test                    │
│  D6     │  Demo material: audit Curve / Wormhole / Nomad hacks         │
│  D7     │  README, landing page polish, demo video, submit Xiaomi form │
└─────────┴─────────────────────────────────────────────────────────────┘
```

---

## D0 — Architecture & decisions  *(today, ~today)*

**Goal:** Plan-first. No more code until the blueprint is approved.

| Task | Status | Output |
|---|---|---|
| ARCHITECTURE.md (~600 lines, 3 Mermaid diagrams) | ✅ done | `docs/ARCHITECTURE.md` |
| DECISIONS.md (15 ADRs) | ✅ done | `docs/DECISIONS.md` |
| ROADMAP.md (this doc) | ⏳ in progress | `docs/ROADMAP.md` |
| PROMPT-ENGINEERING.md | ⬜ pending | `docs/PROMPT-ENGINEERING.md` |
| TOKEN-BUDGET.md | ⬜ pending | `docs/TOKEN-BUDGET.md` |
| RISKS.md | ⬜ pending | `docs/RISKS.md` |
| User review of all 6 docs | ⬜ pending | sign-off |

**Exit criteria:** all design docs reviewed, scope locked. Any change later requires
amending the corresponding doc *first*, code *second*.

---

## D1 — CLI foundation  *(~6-8h)*

**Goal:** A runnable but stubbed CLI. Mock mode produces output, real mode is wired
but untested.

### Tasks

| # | Task | Files touched | Acceptance |
|---|---|---|---|
| 1.1 | Init workspace (already done) | `package.json`, `pnpm-workspace.yaml` | `pnpm install` succeeds |
| 1.2 | Define core types | `cli/src/types.ts` | exports `Finding`, `AuditReport`, etc. |
| 1.3 | MiMo client (real + mock) | `cli/src/mimo/{client,mockFindings}.ts` | `client.chat({...})` works in both modes |
| 1.4 | Solidity parser wrapper | `cli/src/parsers/solidity.ts` | parses `examples/vulnerable/Reentrancy.sol`, returns LOC + contract names |
| 1.5 | Chain detection | `cli/src/parsers/chainDetect.ts` | maps file extension → chain |
| 1.6 | Bin entry + commander setup | `cli/src/bin/sigil.ts`, `cli.ts` | `npx sigil --help` shows commands |
| 1.7 | `scan` command (skeleton) | `cli/src/commands/scan.ts` | accepts path, lists files, doesn't audit yet |
| 1.8 | Sample vulnerable contracts | `examples/vulnerable/*.sol` | 3 files: Reentrancy, UncheckedTransfer, AccessControl |
| 1.9 | Smoke test in mock mode | run `tsx src/bin/sigil.ts scan ./examples/vulnerable` | finds 3 files, prints "would audit" |

### End of D1 demo
```
$ npx sigil scan ./examples/vulnerable
Found 3 Solidity files (chain: evm).
Mock mode (no MIMO_API_KEY set).
Would run 3 passes × 3 files = 9 audits. Stopping here for D1.
```

---

## D2 — Audit pipeline  *(~7-9h)*

**Goal:** End-to-end audit working in mock mode. Findings appear, sorted, with
snippets extracted from real source.

### Tasks

| # | Task | Files | Acceptance |
|---|---|---|---|
| 2.1 | Prompt templates | `cli/src/audit/prompts.ts` | 3 prompts, system + per-pass user templates |
| 2.2 | Auditor orchestrator | `cli/src/audit/auditor.ts` | runs 3 passes per file, aggregates findings |
| 2.3 | JSON parsing + validation | inside `auditor.ts` | rejects malformed responses, normalizes severity/category |
| 2.4 | Snippet extraction from source | inside `auditor.ts` | `codeSnippet` is real source, not model-claimed |
| 2.5 | Progress events (typed) | `auditor.ts`, `scan.ts` | `onProgress` callback emits per-file/per-pass events |
| 2.6 | Wire `scan` to auditor | `commands/scan.ts` | full audit runs end-to-end |
| 2.7 | Spinner UX (ora) | `commands/scan.ts` | live "Auditing X.sol [vuln/3]..." |

### End of D2 demo (mock mode)
```
$ pnpm dev scan ./examples/vulnerable
✔ Found 3 files (mock mode)
⠋ Auditing Reentrancy.sol [vulnerability]...
✔ Auditing Reentrancy.sol [3/3 passes done] (4 findings)
⠋ Auditing UncheckedTransfer.sol [vulnerability]...
...
✔ Done. 11 findings: 3 critical / 4 high / 2 medium / 2 low
[raw JSON dumped to stdout for now — D3 makes it pretty]
```

---

## D3 — Output renderers  *(~5-7h)*

**Goal:** All three output formats look professional and screenshot-able.

### Tasks

| # | Task | File | Acceptance |
|---|---|---|---|
| 3.1 | Terminal renderer (chalk + boxen) | `output/terminal.ts` | matches mockup in ARCHITECTURE.md §6.5 |
| 3.2 | Markdown renderer | `output/markdown.ts` | GitHub-flavored, renders clean in PR comments |
| 3.3 | JSON renderer | `output/json.ts` | pretty-printed `AuditReport`, schema documented |
| 3.4 | Output flags | `cli.ts` | `--json` to stdout, `--out <dir>` for file location |
| 3.5 | Sample report fixtures | `examples/vulnerable/.sigil-mock/` | committed mock output for testing |
| 3.6 | E2E smoke test | `cli/test/e2e.test.ts` | runs CLI, asserts MD + JSON files exist & contain expected findings |

### End of D3 demo
```
$ pnpm dev scan ./examples/vulnerable

◈ Sigil  v0.1.0-alpha.1
  examples/vulnerable  ·  EVM  ·  mimo-v2.5-pro (mock)

╭─ Audit Summary ────────────────────────────────────╮
│  CRITICAL 3  HIGH 4  MEDIUM 2  LOW 2               │
│                                                    │
│  3 files · 142 LOC · 11 findings · 12.3s           │
│  185,200 tokens used (139,800 in / 45,400 out)     │
╰────────────────────────────────────────────────────╯

✖ CRITICAL  Reentrancy in withdraw()
  examples/vulnerable/Reentrancy.sol:18-22  ·  vulnerability
  ...
```
Plus `./.sigil/sigil-report-2026-04-30T...md` and `./.sigil/sigil-report-2026-04-30T...json`.

---

## D4 — Web dashboard  *(~7-9h)*

**Goal:** Public landing page + report viewer at sigil.audit.

### Tasks

| # | Task | File | Acceptance |
|---|---|---|---|
| 4.1 | Next.js 15 init | `web/` | `pnpm dev` serves at localhost:3000 |
| 4.2 | Tailwind + design tokens | `web/tailwind.config.ts` | dark theme matching CLI aesthetic |
| 4.3 | Landing page (`/`) | `web/app/page.tsx` | hero, "what is Sigil", install command, GitHub link |
| 4.4 | Report viewer (`/r/[id]`) | `web/app/r/[id]/page.tsx` | server component, renders AuditReport |
| 4.5 | API: POST /api/reports | `web/app/api/reports/route.ts` | validates body, stores in KV, returns `{id, url}` |
| 4.6 | API: GET /api/reports/[id] | `web/app/api/reports/[id]/route.ts` | fetches from KV, 404 if missing/expired |
| 4.7 | Vercel KV setup | `web/lib/kv.ts` | wrapper around `@vercel/kv` |
| 4.8 | Rate limiting (IP-based) | inside POST route | upstash/ratelimit, 10 req/h anon |
| 4.9 | Wire `--share` flag in CLI | `cli/src/output/share.ts` | uploads report, prints URL |
| 4.10 | Deploy to Vercel | preview URL | accessible publicly |

### End of D4 demo
```
$ pnpm dev scan ./examples/vulnerable --share
✔ Audit complete. 11 findings.
✔ Uploaded to sigil.audit
🔗 https://sigil.audit/r/abc123def
```
Open URL → see full pretty report in browser.

---

## D5 — GitHub Action  *(~4-6h)*

**Goal:** Any repo can copy-paste a workflow file and get audit checks on every PR.

### Tasks

| # | Task | File | Acceptance |
|---|---|---|---|
| 5.1 | `action.yml` (composite action) | `action/action.yml` | accepts `path`, `fail-on-severity`, `pr-comment`, `share` |
| 5.2 | Entry script | `action/entry.sh` | installs CLI, runs scan, parses summary |
| 5.3 | PR comment template | `action/pr-comment.md.template` | nice summary table + link to web report |
| 5.4 | Test on dummy repo | external test repo | comment posted, fail-on-severity works |
| 5.5 | Action README | `action/README.md` | usage example, inputs/outputs documented |
| 5.6 | Publish to Marketplace | GitHub release | `uses: sigil-audit/action@v0` works |

### End of D5 demo
- Test repo with one critical bug → PR opens → 30 seconds later → bot comment with summary + link → CI status ❌

---

## D6 — Demo material  *(~5-7h)*

**Goal:** Reviewer-friendly proof that Sigil catches real bugs.

### Tasks

| # | Task | Output | Why this hack |
|---|---|---|---|
| 6.1 | Audit Curve `vyper` reentrancy | `examples/famous-hacks/curve-reentrancy/REPORT.md` | $73M loss, 2023, classic reentrancy. Adapted to Solidity equiv. |
| 6.2 | Audit Wormhole bridge bug | `examples/famous-hacks/wormhole-bridge/REPORT.md` | $325M, signature verification flaw |
| 6.3 | Audit Nomad bridge bug | `examples/famous-hacks/nomad-bridge/REPORT.md` | $190M, init function malformed |
| 6.4 | Demo video script | `docs/DEMO-SCRIPT.md` | 60-90 second narrative |
| 6.5 | Record demo video | `assets/demo.mp4` (or asciinema) | terminal screen recording, edited |
| 6.6 | Hero asset for landing | `web/public/og.png` | social card, README banner |

**Demo video outline (90 sec):**
1. (0-10s) "Sigil — A sigil for every smart contract. Open source. AI-powered."
2. (10-30s) `npx sigil scan ./examples/famous-hacks/curve-reentrancy` → terminal lights up with critical finding
3. (30-50s) `--share` produces URL → open in browser → web report
4. (50-70s) GitHub Action: open PR → bot comments with summary
5. (70-90s) "Powered by Xiaomi MiMo. Multi-chain coming. github.com/deranalabs/sigil-audit"

---

## D7 — Launch & submit  *(~4-6h)*

**Goal:** Submit to Xiaomi with all materials ready, repo is launch-quality.

### Tasks

| # | Task | Output |
|---|---|---|
| 7.1 | Polish root README.md | hero, install, usage, screenshots, "powered by MiMo" badge |
| 7.2 | Polish CLI README (npm landing) | install + scan + flags |
| 7.3 | Polish web landing page | OG image, copy, code snippet to copy |
| 7.4 | Final smoke pass on all 3 surfaces | CLI runs, web works, action posts comments |
| 7.5 | Public GitHub repo at `github.com/deranalabs/sigil-audit` | tagged v0.1.0-alpha.1, MIT license, CONTRIBUTING.md |
| 7.6 | Submit Xiaomi MiMo form | full application with project links + token claims |
| 7.7 | (optional) Soft-share on X / Reddit r/ethdev | gauge interest, **not** part of MAX-tier eval |

### Xiaomi form claim (draft)

> *Sigil is an open-source, multi-chain smart contract auditor that uses MiMo-v2.5-Pro
> to run 3 independent analytical passes (vulnerability, gas, best-practices) per
> contract file. Each medium-sized audit (~10 files, ~3000 LOC) consumes
> **150k-500k tokens**. Projected community usage: ~50 audits/day × 250k tokens =
> **12.5M tokens/day, 375M tokens/month**. The 3-pass strategy is core to product
> quality, not a token-padding gimmick — see the documented prompt design.*
>
> *MiMo-Pro is uniquely suitable because: (1) reasoning-heavy security analysis
> benefits from its long-horizon coherence; (2) it is among the most cost-efficient
> reasoning models for high-token-volume use cases; (3) its OpenAI-compatible API
> reduces integration friction for community contributors.*

---

## Beyond MVP

### V0.2 — week 2-3 of post-launch  *(~10-15h)*

| Feature | Why |
|---|---|
| Anchor (Solana) parser + prompts | Multi-chain promise made real |
| Parallel pass execution within file | Speed up audits 3× |
| Severity threshold gating in CLI | `--fail-on critical` for CI |
| Diff-only audit mode | `sigil scan --diff main` audits only changed lines |

### V0.3 — month 2  *(~20-30h)*

| Feature | Why |
|---|---|
| Move (Sui/Aptos) parser + prompts | Complete the multi-chain pitch |
| SARIF output | GitHub Code Scanning integration |
| Plugin system for custom rules | Community contributions |
| Private reports + accounts | Enterprise viability |

### V1.0 — month 3+

| Feature | Why |
|---|---|
| Auto-fix patches (PRs) | Move from advice to action |
| Multi-model support (Claude, GPT, MiMo selectable) | Reduce single-vendor risk |
| Web app dashboard with history | Beyond just shareable URLs |
| VS Code / Cursor extension | Inline highlighting |

### V2.0 — quarter 2+

| Feature | Why |
|---|---|
| Self-hosted inference (run model locally) | Privacy-conscious orgs |
| Continuous monitoring (cron-based re-audits) | Catch regressions |
| Formal verification integration (Halmos, Certora) | Defense in depth |

---

## What we are NOT going to do (to stay focused)

- ❌ Add more chains in week 1 — focus is EVM
- ❌ Auto-fix in MVP — text suggestions only
- ❌ Auth/accounts in MVP — public reports only
- ❌ Mobile UI for web dashboard — desktop is the target
- ❌ Telemetry in MVP — privacy first
- ❌ Custom rules in MVP — fixed prompt set
- ❌ More than 1 LLM provider in MVP — MiMo only
- ❌ "AI agent" framing — we are a CLI tool, not an agent. Honest framing.

---

## Risks to the timeline

See [RISKS.md](./RISKS.md) for full mitigation matrix. Top three calendar risks:

1. **MiMo API access denied or delayed.** Mitigated by mock-first development — D1-D7 can all be done without real API.
2. **Domain registration / DNS delays.** Mitigated by deploying to `*.vercel.app` first; custom domain swap is 1-line config.
3. **GitHub Action testing requires multiple repos.** Mitigated by using a personal test repo + public template.
