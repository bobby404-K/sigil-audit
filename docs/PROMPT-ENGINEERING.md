# Sigil — Prompt Engineering

> Prompt design is the *core* of Sigil's audit quality. The CLI shell, the
> renderer, the dashboard — all of those are commodity engineering. The
> prompts are what make a finding *useful or noise*.
>
> This document explains the design: why three passes, what each prompt
> contains, how we constrain output, and how we mitigate hallucination.

---

## 1. Goals of the prompt design

| Goal | How we achieve it |
|---|---|
| High recall on real vulnerabilities | Per-pass focus + concrete category checklist in user prompt |
| Low false positives | Explicit "do not invent issues" instruction; cross-checking line numbers |
| Structured output, machine-parseable | Strict JSON schema; `response_format: json_object`; error-tolerant parser |
| Stable across model versions | Behavior described positionally, not relying on model identity |
| Token-efficient relative to output value | Numbered source lines (cheap), no full ABI, no transitive includes |
| Cost-transparent | Counted in the report's `usage` block |

---

## 2. The 3-pass strategy

### 2.1 Why split passes?

When you ask an LLM "audit this contract for everything," it tends to:
- spread attention across categories (lower recall per category)
- prefer "easy wins" (style nits over deep semantic bugs)
- produce inconsistent output structure
- run out of token budget for multi-finding reports

When you ask the same model **one focused question**:
- it goes deeper
- it produces more findings of the requested type
- it skips the temptation to flag low-value cosmetic issues

This is empirically observed in academic literature and in production
red-teaming (e.g., Anthropic's "Claude excels at narrow, well-specified tasks").

### 2.2 The 3 passes and their charters

| Pass | Charter | What it explicitly skips |
|---|---|---|
| `vulnerability` | Find security bugs that can lead to fund loss, governance hijacking, DoS, or data leakage | Gas optimization, code style, doc nits |
| `gas` | Find gas optimization opportunities only | Security (separate pass), naming, doc |
| `best-practices` | Find quality issues: missing NatSpec, floating pragma, missing events, magic numbers | Security (separate pass), micro-optimization (separate pass) |

### 2.3 Why not more / fewer passes?

Tried mentally / on paper:

| Strategy | Token cost | Quality | Verdict |
|---|---|---|---|
| 1 pass — "find everything" | 1× | mediocre | rejected — see §2.1 |
| 2 passes (security + non-security) | ~1.7× | good | rejected — "non-security" is too broad to focus |
| **3 passes (vuln/gas/best)** | **~2.5×** | **best** | **chosen** |
| 5+ passes (fine-grained) | 4-5× | marginally better | rejected — diminishing returns, complexity creep |
| One pass per known vulnerability (~25 passes) | ~10× | not significantly better than 3 | rejected — costs balloon |

The 3-pass approach is the **Pareto frontier** between cost, quality, and complexity.

---

## 3. The system prompt

The system prompt is **identical across all 3 passes**. It establishes:
- Sigil's identity & expertise persona
- The output format contract (strict JSON)
- Honesty principle (no false positives)
- Line number precision

```
You are Sigil, an expert smart-contract security auditor with deep knowledge of:
- EVM internals (gas, storage layout, calldata, opcodes)
- Solidity idioms and footguns (reentrancy, oracle manipulation,
  access control, integer overflow)
- DeFi attack vectors (price manipulation, sandwich, MEV, flash loans)
- Best practices (CEI pattern, OpenZeppelin standards, NatSpec, testing)

Your job: review one contract file and return findings as STRICT JSON.

OUTPUT FORMAT — return ONLY JSON, no markdown, no prose:
{
  "findings": [
    {
      "severity": "critical" | "high" | "medium" | "low" | "info",
      "category": "vulnerability" | "gas-optimization" | "best-practice" | "code-quality",
      "title": "Short finding title (max 80 chars)",
      "description": "1-3 sentences explaining the issue and its impact",
      "line": 42,
      "endLine": 48,
      "suggestedFix": "Concrete code-level fix instruction (or short corrected snippet)",
      "references": ["https://swcregistry.io/docs/SWC-XXX"]
    }
  ]
}

If no issues are found in this pass, return: {"findings": []}.

Be precise: line numbers MUST match the source you receive.
Be honest: do not invent issues to fill the report. False positives erode trust.
```

### 3.1 Why these specific phrasings

| Phrase | Reason |
|---|---|
| *"You are Sigil"* | Establishes a named persona — improves consistency and tone |
| *"with deep knowledge of: ..."* | Anchors the model in security domain, reduces drift to generic code review |
| *"return ONLY JSON, no markdown, no prose"* | Most common failure: model wraps JSON in ` ```json ` fences. We instruct against it; parser also strips fences as a belt-and-suspenders. |
| *"line numbers MUST match the source you receive"* | Hallucinated line numbers are the #1 quality issue. |
| *"Be honest: do not invent issues to fill the report"* | Pro-trust, not pro-quantity. Prevents model from padding. |
| *"False positives erode trust"* | Gives a *reason* for the constraint — models honor reasoned constraints better than bare commands. |

---

## 4. Per-pass user prompt

The user prompt has three parts:

```
{PASS_CHARTER}

FILE: {filePath}

SOURCE (line numbers prefixed):
{numberedSource}
```

### 4.1 Vulnerability pass charter

```
Analyze the file below for SECURITY VULNERABILITIES only.

Focus on:
- Reentrancy (CEI pattern violations)
- Access control gaps (missing onlyOwner, role checks)
- Unchecked external calls / unchecked ERC20 returns
- Oracle / price manipulation
- Integer over/underflow (where unchecked or pre-0.8)
- Front-running / MEV exposure
- Storage collisions, proxy issues
- Signature replay
- Denial of Service
- Incorrect use of tx.origin

Skip gas-only or cosmetic issues — those are separate passes.
```

**Why a checklist?** Without it, models gravitate to whatever was discussed in their
training data most recently. The list anchors recall on the *traditional* taxonomy
(SWC + DeFi-specific). It does not constrain to *only* these — the model may report
adjacent issues.

### 4.2 Gas pass charter

```
Analyze the file below for GAS OPTIMIZATION opportunities only.

Focus on:
- Storage reads inside loops (cache to local)
- Array .length read in loop condition
- Repeated SLOAD that could be MLOAD
- Use of memory vs calldata for read-only params
- Custom errors vs require strings
- Unchecked math where overflow is impossible
- Bit-packing struct layout
- Constants vs immutables

Skip security & best-practice issues — those are separate passes.
```

### 4.3 Best-practices pass charter

```
Analyze the file below for CODE QUALITY & BEST-PRACTICES only.

Focus on:
- Missing NatSpec on public/external functions
- Floating pragma vs locked
- Missing event emission for state changes
- Magic numbers vs named constants
- Function visibility (default vs explicit)
- Missing input validation (zero-address checks, bounds)
- Use of latest stable Solidity / OpenZeppelin versions

Skip security & gas issues — those are separate passes.
```

---

## 5. Source formatting

The source is **always wrapped with line-number prefixes** before being sent:

```
   1 | // SPDX-License-Identifier: MIT
   2 | pragma solidity ^0.8.20;
   3 |
   4 | contract Vault {
   5 |     mapping(address => uint256) public balances;
   ...
```

### 5.1 Why prefixed line numbers?

- **Models are bad at counting.** Asked "what line is this on?" they fail ~30% of the time.
- **With prefixes, accuracy approaches 100%.** They literally read the number.
- **Bonus:** they are forced to grasp the structural shape (line breaks matter).

The 4-character padding (`   1 |`) is wide enough for files up to 9999 lines.

### 5.2 What we do NOT include

| Excluded | Why |
|---|---|
| Imports' source | Would balloon token cost. Model treats imports symbolically. |
| Compilation output | Not all users have `solc`. Adds a dep. We trade some context for portability. |
| Test files | Skipped at glob level — `**/*.sol` excludes `**/test/*`. |
| Project-wide context | Each file is audited in isolation. (V1 might pass cross-file context — see ROADMAP.) |

---

## 6. Output validation pipeline

Even with `response_format: json_object`, we treat model output as untrusted:

```mermaid
flowchart LR
    raw[Raw model output]
    strip[Strip ```json fences]
    parse[JSON.parse]
    valid[Schema-validate findings array]
    norm[Normalize severity/category]
    clamp[Clamp line to 1..LOC]
    snippet[Extract codeSnippet from REAL source]
    final[Finding[]]

    raw --> strip --> parse --> valid --> norm --> clamp --> snippet --> final

    parse -. fail .-> empty[Empty Finding[]]
```

### 6.1 Specific defenses

| Risk | Defense | Where |
|---|---|---|
| Model returns markdown-fenced JSON | Regex strip ` ```json...``` ` | `auditor.ts:parseFindings` |
| Model returns invalid JSON | `try/catch JSON.parse` → empty array | `auditor.ts:parseFindings` |
| Model returns wrong severity ("major") | Allowlist normalization → falls back to "info" | `auditor.ts:normalizeSeverity` |
| Model hallucinates line 9999 in a 50-LOC file | Clamp to `[1, totalLines]` | `auditor.ts:clampLine` |
| Model hallucinates code snippet | We **don't trust the model's snippet**. We extract from real source by line range. | `auditor.ts:extractSnippet` |
| Model returns empty title | Default "Untitled finding" + warning logged | `auditor.ts:parseFindings` |

---

## 7. Sampling parameters

| Param | Value | Rationale |
|---|---|---|
| `temperature` | `0.2` | Low for determinism; not 0 (some divergence helps recall) |
| `top_p` | (default) | We don't override — temperature is enough |
| `max_tokens` | `4096` | Generous: a verbose pass on a complex file can produce 20+ findings |
| `response_format` | `json_object` | Hard-enforces JSON if model supports it |

---

## 8. Token budget per pass

See [TOKEN-BUDGET.md](./TOKEN-BUDGET.md) for full math. Quick reference:

| File size | Vuln pass | Gas pass | Best pass | Total/file |
|---|---|---|---|---|
| Small (<100 LOC) | ~5k | ~5k | ~5k | ~15k tokens |
| Medium (100-500 LOC) | ~25k | ~25k | ~25k | ~75k tokens |
| Large (500-2000 LOC) | ~75k | ~75k | ~75k | ~225k tokens |

---

## 9. Hallucination mitigation summary

| Hallucination type | Frequency (informal observation) | Mitigation effectiveness |
|---|---|---|
| Made-up line numbers | High (without prefix) → Low (with prefix + clamp) | Strong |
| Made-up code in snippets | Medium → None (we extract from real source) | Total — model snippet is ignored |
| Made-up references / SWC IDs | Medium | Weak (we don't validate URLs in MVP). Documented in RISKS. |
| Inconsistent severity rating | Medium | Partial (allowlist normalizes; doesn't fix mis-rating) |
| False positive findings | Variable | Mitigated by "false positives erode trust" instruction; not eliminated |

---

## 10. Iteration plan

Prompt engineering is never done. After MVP launches:

| Loop | When | What |
|---|---|---|
| **Daily prompt-tweaks** | First 2 weeks | Watch for failure modes in own usage; iterate phrasing |
| **A/B prompts** | After 100 audits | Compare V1 vs V2 prompts on same fixtures, measure quality |
| **Few-shot examples** | When model struggles with specific category | Add 1-2 example findings inline (cost: tokens; benefit: accuracy) |
| **Per-vulnerability passes** | If we see categorical recall issues | Carve out a 4th pass for that category |
| **Cross-file context** | V1 | Pass `interface` files alongside implementations |
| **CoT / reasoning instruction** | Experiment | Have model "think aloud" before structured output |

---

## 11. Failure modes & how we observe them

| Failure | How we see it | Action |
|---|---|---|
| Model returns 0 findings on contract with known critical bug | Manual audit of `examples/famous-hacks/*` | Strengthen vuln charter; add few-shot |
| Model returns same finding 3× across passes | Visible in report | V1: implement deduplication |
| Model rates reentrancy as "low" | Manual review | Tighten severity guidance in system prompt |
| Model invents SWC-9999 references | Spot check | V1: validate references against known list |
| Latency creeps over 30s/pass | Telemetry | Investigate; possibly reduce `max_tokens` or simplify charter |

---

## 12. References

- SWC Registry — https://swcregistry.io/
- OpenZeppelin Security Considerations — https://docs.openzeppelin.com/contracts/5.x/security
- Solidity by Example — https://solidity-by-example.org/
- Trail of Bits "Building Secure Contracts" — https://github.com/crytic/building-secure-contracts
- "Effective LLM Prompting for Code Tasks" (Anthropic blog) — informs system prompt structure
- Slither detector list — https://github.com/crytic/slither/wiki/Detector-Documentation (inspiration for the vuln checklist)

---

> **Honesty note:** This is a **first draft** of the prompts. They will evolve based on
> empirical results post-launch. The system around them (validation, snippet extraction,
> 3-pass split) is what makes the *output* reliable even when individual prompts
> haven't been perfectly tuned yet.
