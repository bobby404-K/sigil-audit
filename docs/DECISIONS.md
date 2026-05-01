# Sigil — Decision Log (ADR)

> An Architecture Decision Record (ADR) captures *why* we chose a path,
> what alternatives we considered, and the trade-offs accepted. Future-you
> reading this in 6 months will thank present-you for documenting it now.

| # | Title | Status |
|---|---|---|
| ADR-001 | Implementation language | accepted |
| ADR-002 | JS runtime | accepted |
| ADR-003 | Package manager | accepted |
| ADR-004 | Solidity AST parser | accepted |
| ADR-005 | CLI argument parser | accepted |
| ADR-006 | AI client architecture (mock-first) | accepted |
| ADR-007 | Multi-pass audit strategy | accepted |
| ADR-008 | Output format set | accepted |
| ADR-009 | Web dashboard stack | accepted |
| ADR-010 | Storage backend for shareable reports | accepted |
| ADR-011 | Authentication strategy | accepted (none for MVP) |
| ADR-012 | License | accepted |
| ADR-013 | Multi-chain support strategy | accepted |
| ADR-014 | Error-handling philosophy | accepted |
| ADR-015 | Testing strategy | accepted |

---

## ADR-001: Implementation language → **TypeScript**

**Status:** accepted | **Date:** 2026-04-30

### Context
Sigil is a CLI distributed via npm + a Next.js web app + a GitHub Action.
We need a language whose toolchain is comfortable across all three surfaces and
whose ecosystem covers Solidity parsing, HTTP clients, and CLI ergonomics.

### Options considered

| Option | Pros | Cons |
|---|---|---|
| **TypeScript** | Same lang as Next.js & GH Actions; rich npm ecosystem (`@solidity-parser/parser`, `commander`, `chalk`); fast iteration | Single-threaded; npm bloat; type erasure at runtime |
| Rust | Blazing fast; strong type system; would build trust in security-tool space | Slow iteration; need WASM bridge for web; few mature LLM client libs at the time of writing; team unfamiliarity |
| Go | Single binary distribution; simple concurrency | Less rich crypto/AST library ecosystem; heavier integration friction with Next.js; nobody on team using it |
| Python | Strong AI/ML adjacency; Slither and Mythril are Python | Distribution as CLI is awful for end users; web app duplication overhead |

### Decision
**TypeScript** for all three packages. Single language. Fast to ship MVP in 7 days.

### Consequences
- ✅ Code reuse: types defined in `cli/types.ts` are imported by `web/`
- ✅ Single dev install: `pnpm install` covers everything
- ⚠ Performance: parsing huge codebases will be slower than Rust. Acceptable for V1.
  Consider rewriting hot paths in Rust → WASM if perf becomes a bottleneck.
- ⚠ Distribution: requires Node ≥ 18 on user machines. Node is ubiquitous
  among Web3 devs, so acceptable.

---

## ADR-002: JS runtime → **Node.js (≥ 18)**

**Status:** accepted | **Date:** 2026-04-30

### Context
TypeScript runs on multiple runtimes. We need one that's universally available
on dev machines, CI runners, and Vercel.

### Options considered

| Option | Pros | Cons |
|---|---|---|
| **Node.js 18+** | Universal, GH Actions has it preinstalled, Vercel uses it, npm publishing trivial | Slowest of the three; older performance |
| Bun | Fastest startup; built-in test runner; native TS support | Newer; less stable on some Linux distros; Vercel support is partial; some npm packages have edge cases |
| Deno | Secure permissions model; modern JS APIs | Different module resolution; npm compatibility imperfect; smaller market share |

### Decision
**Node.js 18+** as the runtime target. We compile TS → JS via `tsc` and ship ESM.

### Consequences
- Users only need a recent Node install (very common)
- We can adopt Bun later for dev (`pnpm dev` could shell out to `bun src/...`)
  without changing distribution

---

## ADR-003: Package manager → **pnpm**

**Status:** accepted | **Date:** 2026-04-30

### Options considered

| Option | Pros | Cons |
|---|---|---|
| **pnpm** | Fast, strict, excellent workspaces, content-addressed cache | Some old packages have peer-dep quirks |
| npm | Universal | Slow workspaces; lockfile churn |
| yarn berry | PnP is fast | PnP breaks some deps; ecosystem regression |

### Decision
**pnpm 9+** with workspaces (`cli`, `web`, eventually `action` is shell, no pkg).

### Consequences
- Contributors need `pnpm` installed (`npm i -g pnpm` is well-known)
- CI builds 2-3× faster than npm equivalents

---

## ADR-004: Solidity parser → **`@solidity-parser/parser` (tolerant mode)**

**Status:** accepted | **Date:** 2026-04-30

### Context
We need to extract metadata (LOC, contract names, function count) from `.sol` files.
We do **not** need to do static analysis ourselves — the LLM does that.

### Options considered

| Option | Pros | Cons |
|---|---|---|
| **`@solidity-parser/parser`** | JS-native, tolerant mode handles partial files, used by MythX/Solhint | Slightly behind latest Solidity syntax (newest assembly features) |
| `tree-sitter-solidity` | Universal grammar engine, supports incremental parsing | Heavier setup, native bindings, build pain |
| Spawn `solc --ast-compact-json` | Always up-to-date with compiler | Requires solc binary on user machine; slow startup; compilation errors fail entire run |
| Roll our own regex | Zero deps | Brittle, embarrassing |

### Decision
**`@solidity-parser/parser`** in `tolerant: true` mode. Parsing failures degrade
gracefully (line count only) rather than crashing.

### Consequences
- Users don't need `solc` installed
- Some bleeding-edge Solidity features (e.g., named return value assembly) may not parse
  → fallback ensures CLI still completes

---

## ADR-005: CLI argument parser → **commander.js**

**Status:** accepted | **Date:** 2026-04-30

### Options considered

| Option | Pros | Cons |
|---|---|---|
| **commander** | Mature, ergonomic, type-safe with TS, used by hundreds of CLIs | Slightly verbose subcommand wiring |
| yargs | Good plugin ecosystem | API is sprawling, types are awkward |
| clipanion | Excellent TS-first design (Yarn uses it) | Smaller community; learning curve |
| sade | Minimal | Too minimal for our future subcommand growth |
| oclif | Plugin system, good for big CLIs | Overkill for our scope |

### Decision
**commander v12+**. Industry default. Boring choice. Boring is a feature.

---

## ADR-006: AI client architecture → **mock-first with capability-driven fallback**

**Status:** accepted | **Date:** 2026-04-30

### Context
We don't have a Xiaomi MiMo API key on day 1. We need to develop, demo, and
test without burning tokens or blocking on credentials.

### Decision
The `MimoClient` class checks at construction time:
1. If `SIGIL_MOCK=1` env → mock mode (force).
2. Else if no `MIMO_API_KEY` → mock mode (graceful default).
3. Else → real HTTP mode.

The mock returns plausible findings keyed off regex matches on the prompt content.
Curated mock findings live in `mimo/mockFindings.ts`.

### Why this matters

- **Zero-friction onboarding:** anyone can clone repo and run `npx sigil-audit scan ./examples/vulnerable` immediately
- **Demo videos:** can be shot deterministically without internet
- **CI:** unit/integration tests don't burn tokens
- **Trust:** users can inspect mock data to understand what real output looks like before signing up for a key

### Consequences
- Mock data needs maintenance — add new mock findings as we add new vuln categories
- We must clearly mark mock output (`model: "mimo-v2.5-pro (mock)"`)
- Reviewer Xiaomi will see **real** runs in demo, but mock is the path for any contributor

---

## ADR-007: Audit strategy → **3 independent passes per file**

**Status:** accepted | **Date:** 2026-04-30

### Context
We could ask the model "find all problems in this contract" in one prompt. Or we
could split by concern.

### Options considered

| Approach | Token cost (per file) | Quality | Reasoning |
|---|---|---|---|
| **Single prompt, all concerns** | ~30k | Mediocre | Model spreads attention thin; misses subtle issues |
| Two passes (sec + non-sec) | ~50k | Good | Better focus, but "non-sec" is too broad |
| **Three passes (vuln/gas/best)** | **~75k** | **Best** | Each pass has narrow brief; quality compounds. **Token-hungry by design = MAX tier.** |
| Per-vulnerability pass (~20 prompts) | ~300k | Marginally better than 3-pass | Diminishing returns |

### Decision
**Three passes** is the sweet spot:
- `vulnerability` — security only (reentrancy, oracles, access control, etc.)
- `gas` — gas optimization only
- `best-practices` — NatSpec, pragma, magic numbers, etc.

### Why this strategically wins Xiaomi review

- 3× the token consumption of a naive single-pass tool
- Concrete justification: *"each pass is bounded to one concern, prevents attention dilution"*
- **Defensible quality story** (not just "we burn tokens for the sake of it")

---

## ADR-008: Output format set → **Terminal + Markdown + JSON (no SARIF for MVP)**

**Status:** accepted | **Date:** 2026-04-30

### Options considered

| Format | Use case | Decision |
|---|---|---|
| Pretty terminal (chalk + boxen) | Interactive dev, demo screenshots | **Yes — default** |
| Markdown | Archive, PR comments, GH-rendered | **Yes — written every run** |
| JSON | CI/CD piping, tooling integration | **Yes — written every run** |
| HTML | Standalone shareable | No — web dashboard fills this |
| SARIF | GitHub Code Scanning, industry standard | **V1, not MVP** — adds complexity, low priority for indie devs |
| PDF | Auditor-style deliverables | No — overkill |

### Decision
Three formats. Always written. SARIF deferred to V1 (well-defined adapter).

### Consequences
- Users get all three by default. No flag required.
- File names: `.sigil/sigil-report-{ISO-timestamp}.{md,json}`
- Terminal output is for the eyes; MD and JSON are for archival + machines

---

## ADR-009: Web dashboard stack → **Next.js 15 (App Router) + Tailwind + Vercel**

**Status:** accepted | **Date:** 2026-04-30

### Options considered

| Option | Pros | Cons |
|---|---|---|
| **Next.js 15 + Vercel** | Same lang as CLI; SSR free; deploy in one command; KV in same dashboard | Vercel vendor lock for free tier |
| Astro | Lightweight | API routes less mature; no streaming SSR for tables |
| Remix | Solid SSR | Smaller community; less Vercel synergy |
| Plain HTML + S3 | Cheapest | We need server logic for ID gen + KV access |

### Decision
**Next.js 15 App Router**. Server components for the report viewer (no client JS
needed for read-only views). Tailwind for fast styling. Deploy to Vercel.

### Consequences
- Free tier is enough for low-traffic MVP
- If Vercel becomes problematic, we can migrate to self-hosted Node easily

---

## ADR-010: Storage backend for shareable reports → **Vercel KV (Upstash Redis)**

**Status:** accepted | **Date:** 2026-04-30

### Context
Web dashboard needs to store JSON reports keyed by short ID, retrieve by ID, expire after 90 days.

### Options considered

| Option | Pros | Cons |
|---|---|---|
| **Vercel KV (Upstash Redis)** | Free tier 10k req/day, native TTL, integrates with Vercel | Limited key size (1MB); reports >1MB would need chunking |
| Vercel Blob | Up to 5MB free, shareable URLs | No native TTL; need cleanup cron |
| Postgres (Neon/Supabase) | Relational, queryable | Overkill; longer setup; query language for one read-by-id is silly |
| GitHub Gists | Free, public, dev-friendly | Rate limited; not really "ours"; UX awkward |
| Self-hosted Redis | Full control | Infra cost; not free |

### Decision
**Vercel KV** in MVP. Reports >1MB rejected with friendly error
("Report too large for sharing — use local file output").

### Consequences
- 90-day TTL means free reports auto-expire (no GDPR delete-request burden)
- Migration path: if we hit free-tier limits, swap to S3 + DynamoDB without changing data model

---

## ADR-011: Authentication → **None for MVP, public reports only**

**Status:** accepted | **Date:** 2026-04-30

### Context
Should the web dashboard have user accounts? Should reports be private?

### Options considered

| Option | Pros | Cons |
|---|---|---|
| **No auth, public reports** | Zero friction; no DB; ship faster | Anyone with URL can see; not for proprietary code |
| OAuth (GitHub) | Login flow familiar to devs | Adds ~3 days of dev work; sessions, JWT, etc. |
| Magic link email | Simple but auth | Adds email service dep |

### Decision
**No auth, all reports public-by-URL.** URL is 12-char nanoid (~71 bits) — unguessable.
Reports auto-expire after 90 days. Documented prominently.

### Consequences
- Devs auditing private/proprietary contracts must NOT use `--share` flag
- README, CLI prompt before upload, and web landing all have a "PUBLIC" warning
- V1 will add private reports + accounts; for MVP this is the right call

---

## ADR-012: License → **MIT**

**Status:** accepted | **Date:** 2026-04-30

### Options considered

| Option | Notes |
|---|---|
| **MIT** | Permissive; broad adoption; easy commercial use |
| Apache 2.0 | Adds patent grant; slightly more complex; preferred by some enterprises |
| GPL | Copyleft; would scare adopters |
| AGPL | Strong copyleft; required if running it as a SaaS |
| BUSL | Source-available; not OSI |

### Decision
**MIT.** Maximize adoption; we don't have a competitive moat to protect via license terms.

---

## ADR-013: Multi-chain strategy → **EVM-first, plugin-pattern for V1+**

**Status:** accepted | **Date:** 2026-04-30

### Context
Sigil pitches as multi-chain. MVP must support EVM. We need a plan for adding Solana and Move that doesn't require rewriting.

### Decision
- MVP supports `evm` chain via `parsers/solidity.ts` + EVM-specific prompts
- Chain detection lives in `parsers/chainDetect.ts` (file ext heuristic):
  - `.sol` → `evm`
  - `*.rs` in `programs/` or alongside `Anchor.toml` → `solana`
  - `.move` or `Move.toml` → `move`
- **The `Auditor` is generic** — it accepts any parser + any prompt set
- V1: add `parsers/anchor.ts` + `audit/prompts-solana.ts`
- V2: add `parsers/move.ts` + `audit/prompts-move.ts`

### Consequences
- We can ship EVM in 7 days without painting ourselves into a corner
- `prompts.ts` becomes `prompts/evm.ts`, `prompts/solana.ts` later — small refactor
- Marketing: "multi-chain" is **future-honest** — we say "EVM today, Solana + Move soon"

---

## ADR-014: Error-handling philosophy → **Graceful degradation, never crash mid-audit**

**Status:** accepted | **Date:** 2026-04-30

### Principles

1. **Per-file isolation:** parser failure on one file doesn't abort the run.
2. **Per-pass isolation:** API error on one pass doesn't abort other passes.
3. **JSON parse failure:** model returns garbage → 0 findings + warning, continue.
4. **Show the user what failed:** spinner ends with `⚠ skipped: foo.sol (parser error)`.
5. **Don't silently swallow:** the report meta should record skipped files.
6. **Hard errors only when no data can be produced:** e.g., `MIMO_API_KEY` invalid → exit 1.

### Why
A 10-file audit that fails on file 7 should still emit findings for files 1-6
plus a clear note that file 7 was skipped. Trust in the tool depends on
predictable, debuggable behavior.

---

## ADR-015: Testing strategy → **E2E mock-mode tests + targeted unit tests**

**Status:** accepted | **Date:** 2026-04-30

### Decision

| Test type | What it covers | Tool |
|---|---|---|
| **E2E (mock)** | `examples/vulnerable/*` audited end-to-end with `SIGIL_MOCK=1`, output is asserted to contain expected findings | `node:test` (built-in, zero deps) |
| Unit (utility) | Severity sorting, snippet extraction, line clamping | `node:test` |
| Type-check | All TS compiles | `tsc --noEmit` |
| Lint | None for MVP (TS strict mode is enough) | — |
| Web component tests | Skipped for MVP | — |

### Why no Vitest / Jest?
`node:test` is built into Node 18+. Zero deps. Fast. The project doesn't need
fancy mocking or snapshot tools at MVP stage. We can adopt Vitest later if needed.

### Coverage target
None at MVP. Quality gate is: "smoke test passes." This is intentional:
shipping fast for the Xiaomi deadline > comprehensive coverage on day 7.

---

## Decision summary table

| ADR | Choice | One-line rationale |
|---|---|---|
| 001 | TypeScript | Single lang across CLI + web + action |
| 002 | Node.js 18+ | Universal runtime |
| 003 | pnpm | Fast workspaces |
| 004 | @solidity-parser/parser | Tolerant, JS-native |
| 005 | commander.js | Boring + battle-tested |
| 006 | Mock-first AI client | Demo + dev without API key |
| 007 | 3-pass audit | Quality + token-hungry by design |
| 008 | Terminal + MD + JSON | All three always written |
| 009 | Next.js 15 + Vercel | Same TS, free deploy |
| 010 | Vercel KV | Native TTL, cheap |
| 011 | No auth, public-by-URL | Ship fast, document loudly |
| 012 | MIT | Max adoption |
| 013 | EVM-first, plugin-shaped | Multi-chain ready, ship now |
| 014 | Graceful degradation | Trust through predictability |
| 015 | E2E mock + unit | Cover what matters; ship |
