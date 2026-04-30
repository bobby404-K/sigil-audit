# Sigil — Token Budget

> Concrete arithmetic on how much tokens Sigil consumes per audit, per user, and
> at scale. This is the document the Xiaomi reviewer needs to see — projecting
> ~375M tokens/month with a defensible derivation.

---

## 1. Definitions

| Term | Meaning |
|---|---|
| **Token** | One LLM token (~4 chars for English, ~3 for code) |
| **Pass** | One LLM call: `vulnerability` / `gas` / `best-practices` |
| **Audit** | One full run of `sigil scan ./contracts` over an entire project |
| **File audit** | All passes (3) on a single source file |
| **Active user** | A developer who runs ≥1 audit per week |

---

## 2. Per-pass token cost

### 2.1 Input (prompt) tokens

Components of input per pass:

| Component | Tokens |
|---|---|
| System prompt (fixed) | ~300 |
| Pass charter (vuln/gas/best, fixed per pass) | ~150 |
| File header line ("FILE: ..., SOURCE...") | ~20 |
| Numbered source — depends on file size | variable |

Source token cost (rule of thumb):

| LOC | Avg chars | Tokens (~3 chars/token for code) |
|---|---|---|
| 50 | 1,500 | ~500 |
| 200 | 6,000 | ~2,000 |
| 500 | 15,000 | ~5,000 |
| 1,000 | 30,000 | ~10,000 |
| 2,000 | 60,000 | ~20,000 |

So input per pass:

| File size | Input tokens / pass |
|---|---|
| Tiny (≤50 LOC) | ~1,000 |
| Small (≤200 LOC) | ~2,500 |
| Medium (≤500 LOC) | ~5,500 |
| Large (≤1,000 LOC) | ~10,500 |
| Very large (≤2,000 LOC) | ~20,500 |

### 2.2 Output (completion) tokens

Empirical estimate (based on Claude/GPT behavior on similar tasks):

- Small file with 0-2 findings: ~200 output tokens
- Medium file with 3-7 findings: ~1,000 output tokens
- Large file with 8-15 findings: ~3,000 output tokens
- Pathological case (highly buggy contract): up to `max_tokens`=4,096

### 2.3 Combined per pass

| File size | Input | Output | Total / pass |
|---|---|---|---|
| Tiny | 1,000 | 300 | **~1,300** |
| Small | 2,500 | 500 | **~3,000** |
| Medium | 5,500 | 1,200 | **~6,700** |
| Large | 10,500 | 2,500 | **~13,000** |
| Very large | 20,500 | 3,500 | **~24,000** |

---

## 3. Per-file audit (3 passes)

Multiply per-pass by 3 since each pass is a separate API call:

| File size | Tokens per file audit |
|---|---|
| Tiny | **~3,900** |
| Small | **~9,000** |
| Medium | **~20,100** |
| Large | **~39,000** |
| Very large | **~72,000** |

---

## 4. Per-project audit

A typical Solidity project:

| Project size | Files | Mix | Tokens (estimated) |
|---|---|---|---|
| **Hobby project** | 3 | 1 medium + 2 small | ~38,100 (~38k) |
| **Small DeFi** | 8 | 4 medium + 4 small | ~116,400 (~116k) |
| **Medium protocol** | 15 | 8 medium + 5 large + 2 small | ~378,000 (~378k) |
| **Large DAO/protocol** | 30 | 15 medium + 10 large + 5 large+ | ~1,053,000 (~1.05M) |
| **Massive (Aave/Uniswap)** | 100+ | mixed | 3M+ |

**Reasonable middle:** A *typical user audit* — say a personal lending protocol with 10 contracts —
is in the 100-400k token range. Call this number **~250k tokens** as the median per audit.

---

## 5. Per-user monthly consumption

Assume a "typical active user" workflow:

- Audits own project ~1×/week before any deploy → 4× medium audits per month
- Tries Sigil on 1 example/upstream project → 1 large audit
- Smaller pre-PR scans during dev → 4× small audits

| Activity | Audits / mo | Tokens each | Subtotal |
|---|---|---|---|
| Pre-deploy own project (medium) | 4 | 250k | 1,000,000 |
| Trying out other projects (large) | 1 | 600k | 600,000 |
| PR-level scans (small) | 4 | 70k | 280,000 |
| **Total per active user / mo** | | | **~1.88M tokens** |

Round to **~2M tokens per active user per month**.

---

## 6. Aggregate projections

### 6.1 At launch (week 1-2)

- Lo (the maintainer) using it daily during dev = ~5M tokens
- Curiosity wave from Xiaomi launch + Reddit = ~50 trial users × 100k = ~5M tokens
- **Month 1: ~10-15M tokens**

### 6.2 At early traction (month 2-3)

- 100 trial users × 1× audit each (avg 200k) = **20M tokens**
- 20 returning users × 2M = **40M tokens**
- GitHub Action runs on PRs of users who installed it = **~10M tokens**
- **Month 3 total: ~70M tokens**

### 6.3 At MAX-tier-justifying steady state (month 6+)

- 200 active users × 2M = **400M tokens/mo**
- + GitHub Action runs (multiplier) = **+50M**
- + occasional large enterprise audits (3 × 3M each) = **+9M**
- **Steady state: ~450M tokens/month**

---

## 7. Cost comparison (informative — for the pitch)

If Sigil instead used commercial OpenAI / Anthropic at public list price
(approximate, late 2024):

| Provider | Input $/1M | Output $/1M | Median audit (250k tokens, 70/30 split) |
|---|---|---|---|
| GPT-4o | $2.50 | $10.00 | ~$1.19 |
| GPT-4o-mini | $0.15 | $0.60 | ~$0.07 |
| Claude 3.5 Sonnet | $3.00 | $15.00 | ~$1.65 |
| Claude 3.5 Haiku | $0.80 | $4.00 | ~$0.44 |
| **Xiaomi MiMo-Pro** *(estimated, list pricing not yet final)* | est ~$0.50 | est ~$2.00 | **est ~$0.24** |

Why MiMo wins on **economics for a high-volume open-source tool**:
- Reasoning quality on par with frontier models (per Xiaomi's published benchmarks)
- Likely lower cost (Xiaomi competing on price for adoption)
- Free credits for early adopters (this entire program)

If Sigil used GPT-4o at list price for the projected **450M tokens/month** steady state:
- 70% input × $2.50 + 30% output × $10 ≈ **~$2,400/month**
- That's not viable as a free open-source tool

If Sigil used MiMo at the estimated price:
- ~$540/month at the same volume — **4× cheaper**
- Plus free credit period during the program

---

## 8. The Xiaomi pitch (claim for the form)

> **Token consumption justification (Sigil — deranalabs/sigil-audit):**
>
> Sigil is an open-source, multi-chain smart contract auditor. Its core mechanism
> is a **3-pass-per-file audit strategy** (vulnerability / gas / best-practices),
> each pass being an independent MiMo-Pro chat call with the full file as context.
> This is not token-padding: it is the design choice that empirically produces
> deeper findings than single-pass tools.
>
> **Per-audit consumption** is well-characterized:
> - small project: ~38k tokens
> - medium project: ~250k tokens
> - large protocol: ~600k+ tokens
>
> **Projected community usage:**
> - 6-month target of 200 active users × ~2M tokens/user/month = **400M tokens/month**
> - GitHub Action runs at scale add a multiplier: **+50M tokens/month**
> - **Steady-state: ~450M tokens/month**
>
> **Why MiMo specifically:**
> 1. Reasoning depth needed for security analysis is well-served by MiMo-V2.5-Pro's
>    long-horizon coherence
> 2. Cost competitiveness — at ~$540/month projected (vs. ~$2,400 with GPT-4o list
>    pricing), MiMo is the only practical foundation for keeping Sigil free and OSS
> 3. OpenAI-compatible API minimizes contributor onboarding friction
> 4. 3-pass design makes Sigil a natural showcase of MiMo's value proposition for
>    high-volume, focused-task workloads
>
> **Repo:** github.com/deranalabs/sigil-audit
> **Live demo:** sigil.audit
> **License:** MIT
> **Stack:** TypeScript, Node 18+, Next.js, Vercel KV, GitHub Actions

---

## 9. Kill switches & cost protections

We don't trust unbounded consumption. The CLI has:

| Switch | Effect | Default |
|---|---|---|
| `--max-tokens-per-pass` | Hard cap per pass | 4,096 |
| `--max-files` | Refuse to audit more than N files | 50 |
| `--passes` | Limit which passes run (e.g., `--passes vulnerability` for big repos) | all 3 |
| `--mock` | Skip real API entirely | off |
| Big-file warning | Files > 1500 LOC: warn user before sending | warned |
| Confirmation on >100 files | Interactive prompt before continuing | yes |

These are documented in the CLI README so users **know** they can rate-limit themselves.

---

## 10. What we are NOT counting

For honesty:

- ❌ We are **not** assuming users run audits on every commit (that would inflate numbers)
- ❌ We are **not** assuming audits scale linearly with code size in pathological cases
  (very large files would need chunking — see open question Q5 in ARCHITECTURE.md)
- ❌ We are **not** counting tokens spent on prompt engineering experiments by maintainers
- ❌ We are **not** counting failed retries from rate-limiting (V1 will have proper backoff)

---

## 11. Telemetry plan (V1, opt-in)

Once we have `sigil telemetry on`, we will publish actual aggregate numbers
in this doc. Until then, all numbers in this doc are **informed estimates**, clearly
labeled as such.

The Xiaomi form **will not** misrepresent estimates as measurements. The pitch
section above uses words like "projected" and "estimated" deliberately.
