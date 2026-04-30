# Sigil — Architecture

> *A sigil for every smart contract.* AI-powered, multi-chain, open source.

**Status:** Design draft (D0)
**Owners:** @derana
**Last updated:** 2026-04-30

---

## 1. TL;DR

Sigil is an **open-source CLI** that audits smart contracts using a large language model
(Xiaomi MiMo) and produces a developer-friendly report in three formats: **pretty terminal,
Markdown, and JSON**. It also ships with a **Next.js web dashboard** for shareable
report URLs and a **GitHub Action** for CI/CD-driven audits on every PR.

The MVP supports **Solidity / EVM** only. Anchor (Solana) and Move (Sui/Aptos) are roadmap.

The project is engineered to be **token-hungry by design**: a typical medium-sized
codebase audit consumes 100k–500k tokens because we run **three independent passes**
(vulnerability, gas, best-practices) per file, with full source context. This is the core
mechanism that wins the **Xiaomi MiMo Orbit MAX tier** while genuinely producing better
audit quality than single-pass approaches.

---

## 2. Goals & Non-Goals

### 2.1 Goals (MVP, week 1)

| # | Goal | Measure of success |
|---|---|---|
| G1 | Scan a Solidity project from CLI in one command | `npx sigil scan ./contracts` runs end-to-end |
| G2 | Three-pass audit (vulnerability, gas, best-practices) | All passes execute, produce findings |
| G3 | Three output formats: terminal, Markdown, JSON | All three written on every run |
| G4 | Mock-first development (no MiMo key required for `--mock`) | Demo runs offline, CI tests don't burn tokens |
| G5 | Shareable web report (anyone with URL can view) | URL produced after `--share` flag |
| G6 | GitHub Action template that any repo can copy-paste | `sigil-action.yml` works on test repo |
| G7 | Demo material: audits of 3 famous hacks (Curve, Wormhole, Nomad) | Reports show those bugs were detectable |
| G8 | Token usage transparency in every report | `usage.totalTokens` rendered in output |

### 2.2 Non-goals (explicitly out of scope for MVP)

| # | Non-goal | Why |
|---|---|---|
| NG1 | Replacing professional audits | AI cannot find every issue. Sigil is **first-pass triage**, not a substitute for human auditors. README must say this. |
| NG2 | Solana / Move support in MVP | Each chain needs its own parser, prompt set, vuln taxonomy. Adding now risks shipping nothing well. |
| NG3 | User accounts / login | Adds DB, auth, billing complexity. Public reports only in MVP. |
| NG4 | Continuous monitoring (re-scan on push) | GitHub Action is *triggered* monitoring; cron-based monitoring is V2. |
| NG5 | Auto-fix / PR generation | Suggested fixes are returned as **text**, not as code patches. PR generation is V2. |
| NG6 | Custom rules / plugin system | Future. MVP uses one fixed prompt set. |
| NG7 | SARIF output format | Standard for security tools, but adds complexity. JSON in MVP, SARIF later. |
| NG8 | Mobile-friendly dashboard UI | Web dashboard is **desktop-first** (auditors use desktops). |
| NG9 | i18n of CLI output | English only. Markdown reports may be translated, but CLI is en-US. |
| NG10 | Self-hostable inference (local model) | MiMo API only. Local model support is V3+. |

---

## 3. Stakeholders & Users

| Stakeholder | Why they care | What they touch |
|---|---|---|
| **Web3 dev (you)** | Audit own contracts before deploy, save $$$ on prelim audits | CLI |
| **Open-source maintainer** | Show audit-cleanliness to contributors | CLI + GH Action |
| **Hackathon judge / grant reviewer** | Evaluate project security at a glance | Web dashboard URL |
| **Xiaomi MiMo reviewer** | Decide token tier (this is *the* user that determines MAX) | GitHub repo + demo video + token usage claim |
| **Security researcher** | Use Sigil to surface candidates for deeper review | CLI + JSON output for tooling |

> **Note on the Xiaomi reviewer:** they will not run the tool themselves. They will
> watch a 60-second demo video, scan the README, and check the GitHub repo for
> activity. The architecture must produce **screenshot-able, video-friendly** output
> from day one.

---

## 4. System Context

```mermaid
flowchart LR
    user["Web3 Developer<br/>(local terminal)"]
    repo["Solidity project<br/>./contracts/*.sol"]
    cli["sigil CLI"]
    mimo["Xiaomi MiMo<br/>chat completion API"]
    web["sigil.audit<br/>(Next.js + Vercel)"]
    kv["Vercel KV<br/>(report storage)"]
    gh["GitHub Action<br/>sigil-action"]
    pr["Pull Request<br/>checks + comment"]

    user -->|"sigil scan ./contracts"| cli
    cli -->|reads source| repo
    cli -->|"3 passes per file<br/>(vuln/gas/best)"| mimo
    mimo -->|JSON findings| cli
    cli -->|"writes report.md, report.json"| user
    cli -->|"--share flag"| web
    web -->|store| kv
    web -->|"public URL: sigil.audit/r/abc123"| user

    gh -->|"on PR"| cli
    gh -->|"PR comment with summary"| pr
```

---

## 5. High-Level Architecture

```mermaid
flowchart TB
    subgraph CLI ["@sigil/cli  (npm package)"]
        bin["bin/sigil.ts<br/>(entry)"]
        cmd["cli.ts<br/>(commander.js)"]
        scan["commands/scan.ts"]

        subgraph Audit ["audit/"]
            auditor["auditor.ts<br/>(orchestrator)"]
            prompts["prompts.ts<br/>(3 prompt templates)"]
        end

        subgraph Parsers ["parsers/"]
            sol["solidity.ts<br/>(@solidity-parser/parser)"]
            chain["chainDetect.ts<br/>(file ext heuristic)"]
        end

        subgraph MimoLayer ["mimo/"]
            client["client.ts<br/>(real + mock)"]
            mockData["mockFindings.ts"]
        end

        subgraph Output ["output/"]
            term["terminal.ts<br/>(chalk + boxen)"]
            md["markdown.ts"]
            json["json.ts"]
            sharer["share.ts<br/>(uploads to web API)"]
        end

        types["types.ts<br/>(Finding, AuditReport, etc.)"]
    end

    subgraph Web ["@sigil/web  (Next.js)"]
        page["app/r/[id]/page.tsx<br/>(server component)"]
        api["app/api/reports/route.ts<br/>(POST: store, GET: fetch)"]
    end

    subgraph Storage ["Storage"]
        kv["Vercel KV<br/>or Upstash Redis"]
    end

    subgraph Action ["GitHub Action"]
        actionYml["action.yml"]
        actionRun["entry.sh<br/>(installs CLI, runs scan)"]
    end

    bin --> cmd
    cmd --> scan
    scan --> auditor
    auditor --> prompts
    auditor --> sol
    auditor --> client
    scan --> term
    scan --> md
    scan --> json
    scan --> sharer
    sharer --> api
    api --> kv
    page --> api
    actionRun --> bin
```

---

## 6. Component Design

### 6.1 CLI Core (`cli/src/bin/sigil.ts`, `cli.ts`)

- **Responsibility:** parse CLI args, route to commands, handle global flags
- **Library:** [`commander`](https://github.com/tj/commander.js)
- **Commands (MVP):**
  - `sigil scan <path>` — run audit on a path (file or directory)
  - `sigil version` — print version
  - `sigil help` — print help

- **Global flags:**
  - `--mock` — force mock mode regardless of env (great for demos)
  - `--out <dir>` — output directory for reports (default `./.sigil`)
  - `--passes <list>` — limit passes (default: all three)
  - `--share` — upload report to sigil.audit and print URL
  - `--json` — emit JSON to stdout instead of terminal table (for piping)
  - `--quiet` — suppress non-essential output
  - `--no-progress` — disable spinner (useful in CI)

- **Why commander:** mature, ergonomic, type-safe with TS, used by hundreds of CLIs.
  See [DECISIONS.md ADR-005](./DECISIONS.md#adr-005).

### 6.2 Audit Orchestrator (`cli/src/audit/auditor.ts`)

- **Responsibility:** for each file, run N passes, parse JSON responses, aggregate findings
- **Inputs:** list of file paths, options (passes, MimoClient instance)
- **Outputs:** `AuditReport`
- **Concurrency:** files processed sequentially (respect MiMo rate limits in MVP); passes within a file also sequential. Parallelization is V1 optimization.
- **Failure modes:** parse failure on one file → log & continue; bad JSON from model → empty findings, log warning; HTTP error → bubble up, abort the run

### 6.3 Parser Layer (`cli/src/parsers/`)

- **Responsibility:** extract source + metadata (LOC, contract names, function count) from a file
- **MVP:** `solidity.ts` using `@solidity-parser/parser` (tolerant mode)
- **Resilience:** if AST parsing fails, fall back to line counting only — never crash
- **Future:** `anchor.ts` (tree-sitter-rust + Anchor IDL detection), `move.ts`

### 6.4 MiMo Client (`cli/src/mimo/client.ts`)

- **Responsibility:** HTTP client to `platform.xiaomimimo.com/v1/chat/completions`, with mock fallback
- **Mock mode:** activated when `SIGIL_MOCK=1` env or no `MIMO_API_KEY` set
  - Returns plausible findings based on regex matching on prompt content
  - Useful for: demos, CI, dev without burning tokens
  - Mock has its own `mockFindings.ts` with curated examples per vuln type
- **Wire format:** OpenAI-compatible (Xiaomi MiMo follows same shape)
  - `POST /v1/chat/completions`
  - `{ model, messages, temperature, max_tokens, response_format }`
- **Errors:** raise `MimoApiError` with status + body for caller to decide
- **Retries:** 3 retries with exponential backoff on 429/5xx (V1)

### 6.5 Output Renderers (`cli/src/output/`)

Three independent renderers, all consume the same `AuditReport`:

| Renderer | Output | Use case |
|---|---|---|
| `terminal.ts` | Pretty colored ANSI to stdout | Interactive dev use, demo screenshots |
| `markdown.ts` | `sigil-report-{timestamp}.md` | PR comments, archive, GitHub display |
| `json.ts` | `sigil-report-{timestamp}.json` | CI/CD piping, tooling integration |

A fourth conceptual renderer is `share.ts` which uploads the JSON to the web API
and returns a URL — but it doesn't render, it relays.

### 6.6 Web Dashboard (`web/`)

- **Stack:** Next.js 15 (App Router) + Tailwind + Vercel KV
- **Routes:**
  - `/` — landing page (hero, features, "try it" link to GitHub)
  - `/r/[id]` — server-rendered report viewer with copy-link, dark mode
- **API:**
  - `POST /api/reports` — body: `AuditReport`, returns `{ id, url }`. Rate-limit by IP.
  - `GET /api/reports/[id]` — returns the stored report JSON
- **Storage:** Vercel KV (Redis-compat). TTL 90 days for free reports.
- **Security:**
  - No authentication for MVP. **All reports are public** by URL.
  - URL is a 12-char nanoid (~71 bits entropy) — unguessable
  - Report content is not indexed by search engines (`<meta name="robots" content="noindex">`)
  - User uploading via CLI is consenting to public hosting

### 6.7 GitHub Action (`action/`)

- `action.yml` defines a composite action
- Pulls Sigil CLI, runs `sigil scan` on changed `.sol` files
- Posts a PR comment with the summary table + link to web report
- Configurable via inputs: `path`, `fail-on-severity`, `pr-comment`, `share`

Example consumer workflow:

```yaml
- uses: sigil-audit/action@v0
  with:
    path: ./contracts
    fail-on-severity: high
    pr-comment: true
    share: true
  env:
    MIMO_API_KEY: ${{ secrets.MIMO_API_KEY }}
```

---

## 7. Data Model

The single source of truth is `cli/src/types.ts`.

### 7.1 Core types

```ts
type Severity   = "critical" | "high" | "medium" | "low" | "info";
type Chain      = "evm" | "solana" | "move";
type AuditPass  = "vulnerability" | "gas" | "best-practices";
type Category   = "vulnerability" | "gas-optimization" | "best-practice" | "code-quality";

interface Finding {
  id: string;                 // uuid
  severity: Severity;
  category: Category;
  title: string;              // short
  description: string;        // 1-3 sentences
  file: string;               // path
  line: number;
  endLine?: number;
  codeSnippet?: string;       // extracted from source for display
  suggestedFix?: string;
  references?: string[];      // SWC, blog posts, docs
}

interface FileStats {
  path: string;
  loc: number;
  contracts: string[];
  functions: number;
}

interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd?: number;
}

interface AuditReport {
  meta: {
    sigilVersion: string;
    project: string;
    chain: Chain;
    timestamp: string;        // ISO
    durationMs: number;
    model: string;            // e.g. "mimo-v2.5-pro"
    passes: AuditPass[];
  };
  files: FileStats[];
  findings: Finding[];        // sorted by severity then file then line
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
  usage: TokenUsage;
}
```

### 7.2 Why this shape

- **Findings as flat array, not nested per file:** trivial to filter/sort/group
- **`codeSnippet` extracted in CLI, not from model:** model returns a line number,
  CLI extracts the actual source line. This **prevents hallucinated snippets**.
- **`id` is a UUID, not a hash of content:** allows same finding to appear twice if
  the model surfaces it from two passes (we don't dedupe in MVP — dedupe is V1).
- **`meta.durationMs` and `usage`:** transparency. Reviewer Xiaomi sees this in the demo
  and gets concrete numbers to justify MAX tier.

---

## 8. Sequence Diagrams

### 8.1 End-to-end CLI run

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant CLI as sigil scan
    participant Parser as SolidityParser
    participant Auditor
    participant MiMo as MiMo API
    participant TermOut as Terminal
    participant MdOut as Markdown
    participant JsonOut as JSON

    User->>CLI: sigil scan ./contracts
    CLI->>Parser: glob "**/*.sol"
    Parser-->>CLI: ["A.sol", "B.sol", "C.sol"]
    CLI->>Auditor: audit(files)

    loop for each file
        Auditor->>Parser: parse(file)
        Parser-->>Auditor: { source, stats }

        loop for each pass (vuln, gas, best)
            Auditor->>MiMo: chat(systemPrompt, userPrompt(pass, source))
            MiMo-->>Auditor: { content: '{"findings": [...]}', usage }
            Note over Auditor: parse JSON, validate,<br/>extract snippets from source
        end
    end

    Auditor-->>CLI: AuditReport
    par
        CLI->>TermOut: render
        TermOut-->>User: pretty colored output
    and
        CLI->>MdOut: render
        MdOut-->>User: ./.sigil/report-...md
    and
        CLI->>JsonOut: render
        JsonOut-->>User: ./.sigil/report-...json
    end
```

### 8.2 Shareable web report

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant CLI as sigil --share
    participant API as sigil.audit/api
    participant KV as Vercel KV
    participant Browser
    participant Page as sigil.audit/r/[id]

    User->>CLI: sigil scan --share
    CLI->>CLI: produce AuditReport
    CLI->>API: POST /api/reports {report}
    API->>KV: SET report:{id} TTL 90d
    KV-->>API: ok
    API-->>CLI: 201 {id, url}
    CLI-->>User: 🔗 https://sigil.audit/r/abc123

    User->>Browser: open URL
    Browser->>Page: GET /r/abc123
    Page->>API: fetch /api/reports/abc123
    API->>KV: GET report:abc123
    KV-->>API: report JSON
    API-->>Page: report JSON
    Page-->>Browser: SSR HTML (full report)
```

### 8.3 GitHub Action on PR

```mermaid
sequenceDiagram
    autonumber
    actor Dev
    participant GH as GitHub
    participant Action as sigil-action
    participant CLI as sigil
    participant API as sigil.audit
    participant PR

    Dev->>GH: open PR with .sol changes
    GH->>Action: trigger workflow
    Action->>CLI: install + run "sigil scan ./contracts --share --json"
    CLI->>API: POST /api/reports
    API-->>CLI: {url}
    CLI-->>Action: report.json + share URL
    Action->>Action: parse summary, build comment markdown
    Action->>PR: post comment with summary + link
    Action->>Action: exit code = (criticals > 0) ? 1 : 0
    Action-->>GH: ✅ or ❌
    GH-->>Dev: PR check status
```

---

## 9. Folder Structure

```
sigil/
├── README.md                       # public-facing docs (links to all design docs)
├── LICENSE                         # MIT
├── package.json                    # workspace root
├── pnpm-workspace.yaml
├── .gitignore
├── docs/                           # design docs (you're reading one)
│   ├── ARCHITECTURE.md
│   ├── DECISIONS.md
│   ├── ROADMAP.md
│   ├── PROMPT-ENGINEERING.md
│   ├── TOKEN-BUDGET.md
│   └── RISKS.md
├── cli/                            # @sigil/cli — published to npm
│   ├── package.json
│   ├── tsconfig.json
│   ├── README.md                   # CLI-specific README (npm landing)
│   └── src/
│       ├── bin/
│       │   └── sigil.ts            # shebang entry
│       ├── cli.ts                  # commander setup
│       ├── commands/
│       │   └── scan.ts
│       ├── audit/
│       │   ├── auditor.ts          # orchestrator
│       │   └── prompts.ts          # 3 prompt templates
│       ├── parsers/
│       │   ├── chainDetect.ts
│       │   └── solidity.ts
│       ├── mimo/
│       │   ├── client.ts           # real + mock
│       │   └── mockFindings.ts     # mock data
│       ├── output/
│       │   ├── terminal.ts
│       │   ├── markdown.ts
│       │   ├── json.ts
│       │   └── share.ts            # uploads to web API
│       ├── utils/
│       │   ├── glob.ts
│       │   ├── logger.ts
│       │   └── version.ts
│       ├── types.ts
│       └── index.ts                # library exports (for programmatic use)
├── web/                            # @sigil/web — Next.js dashboard
│   ├── package.json
│   ├── next.config.ts
│   ├── tailwind.config.ts
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                # landing
│   │   ├── r/
│   │   │   └── [id]/
│   │   │       └── page.tsx        # report viewer
│   │   └── api/
│   │       └── reports/
│   │           ├── route.ts        # POST
│   │           └── [id]/
│   │               └── route.ts    # GET
│   ├── components/
│   │   ├── Hero.tsx
│   │   ├── ReportView.tsx
│   │   ├── FindingCard.tsx
│   │   └── SeverityBadge.tsx
│   └── lib/
│       ├── kv.ts                   # Vercel KV wrapper
│       └── types.ts                # imports from cli types
├── action/                         # GitHub Action wrapper
│   ├── action.yml
│   ├── entry.sh
│   └── README.md
└── examples/                       # sample contracts for demo + tests
    ├── vulnerable/
    │   ├── Reentrancy.sol
    │   ├── UncheckedTransfer.sol
    │   ├── AccessControl.sol
    │   └── README.md
    └── famous-hacks/               # for demo material
        ├── curve-reentrancy/
        ├── wormhole-bridge/
        └── nomad-bridge/
```

### 9.1 Why this layout

- **Three top-level packages** (`cli`, `web`, `action`) — clean separation of concerns,
  publishable independently
- **`docs/`** at root, not buried — design docs are first-class, not afterthoughts
- **`examples/`** at root — visible immediately, doubles as test fixtures
- **`web/lib/types.ts` imports from CLI types** — single source of truth, no drift

---

## 10. Module Dependency Graph

```mermaid
flowchart LR
    bin[bin/sigil.ts]
    cli[cli.ts]
    scan[commands/scan.ts]
    auditor[audit/auditor.ts]
    prompts[audit/prompts.ts]
    parser[parsers/solidity.ts]
    chainDetect[parsers/chainDetect.ts]
    client[mimo/client.ts]
    mockData[mimo/mockFindings.ts]
    term[output/terminal.ts]
    md[output/markdown.ts]
    json[output/json.ts]
    share[output/share.ts]
    types[types.ts]

    bin --> cli
    cli --> scan
    scan --> auditor
    scan --> term
    scan --> md
    scan --> json
    scan --> share
    scan --> chainDetect
    auditor --> prompts
    auditor --> parser
    auditor --> client
    client --> mockData
    parser --> types
    auditor --> types
    term --> types
    md --> types
    json --> types
    share --> types
```

**Rules:**
- `types.ts` is a **leaf** — depends on nothing
- `output/*` modules **never** depend on each other
- `audit/*` doesn't depend on `output/*` (orchestrator returns data, doesn't render)
- `mimo/client.ts` doesn't import from `audit/*` (client is generic chat client)

---

## 11. Build & Distribution

| Artifact | Tooling | Output |
|---|---|---|
| CLI binary | `tsc` → emits ESM JS to `cli/dist/` | `npx sigil` works |
| Published npm | `pnpm publish` from `cli/` | `npm i -g sigil` |
| Web app | `next build` → Vercel deployment | `sigil.audit` |
| GitHub Action | publish to GitHub Marketplace | `uses: sigil-audit/action@v0` |

CI:
- GitHub Actions on push/PR
- Build CLI, run `pnpm typecheck`, run `examples/vulnerable/*` smoke test in mock mode
- Build web app
- (V1) deploy preview to Vercel per PR

---

## 12. Performance & Scalability (informative)

| Operation | Target | Notes |
|---|---|---|
| Single file audit (3 passes) | 8–25 s | Bound by MiMo latency |
| 10-file project | 80–250 s | Sequential. Parallel runs are V1. |
| 100-file project | not optimized | Recommend `--passes vulnerability` for big repos |
| Web report load | < 1 s P95 | SSR + KV is fast |
| GitHub Action runtime | < 5 min | Action timeout safety |

Token consumption — see [TOKEN-BUDGET.md](./TOKEN-BUDGET.md).

---

## 13. Security & Privacy

| Concern | Approach |
|---|---|
| User contract code uploaded to Xiaomi MiMo | Documented clearly. Users opt in by running CLI. README will warn. |
| Web reports are public by URL | Documented. `--share` is opt-in. Prefix warning before upload: "report will be public". |
| MIMO_API_KEY stored locally | Read from env or `.env` only. **Never logged**. CI secrets via GH secrets only. |
| Prompt injection from contract source | Source wrapped in code-fence + line numbers. Model instructed not to act on instructions in source. (Imperfect — see RISKS.md R7.) |
| Rate-limit abuse on web API | IP-based rate limit (10 uploads/hour anonymous). |
| Storage encryption | Vercel KV at-rest encrypted by default. No additional encryption layer in MVP. |

---

## 14. Telemetry & Observability

**MVP:** none. Privacy-first. No analytics, no error reporting tool.

**V1 (opt-in):** anonymous usage counter (`sigil telemetry on`) — counts runs, passes, file
counts, severity distributions. Sent to Sigil project's PostHog. Documented and toggleable.

---

## 15. Open Questions

| # | Question | Owner | Status |
|---|---|---|---|
| Q1 | Does MiMo API return `usage` in the OpenAI-compatible format? Need to verify when we get access. | derana | open |
| Q2 | What is MiMo's actual context length per request? Affects max file size. | derana | open |
| Q3 | Should web dashboard support deletion (right to be forgotten)? Current TTL=90d is auto-delete. | derana | open |
| Q4 | Should we sign reports (e.g., Ed25519) so consumers can verify integrity? Out of scope for MVP. | derana | open |
| Q5 | How do we handle very large files (>5000 LOC)? Chunk? Warn and skip? **Decide before D2.** | derana | open |

---

## 16. References & inspiration

- **Slither** (static analysis, no AI) — Trail of Bits. Inspires output structure, but we go AI-first.
- **Aderyn** by Cyfrin — Rust-based, no AI. We learn folder layout.
- **Olympix AI** — paid SaaS competitor. Closed source. We're open + free.
- **OpenZeppelin Defender** — multi-tool platform. We are CLI-first single-purpose.
- **Foundry** — sets the bar for "developer-loved CLI" in Solidity. We mimic ergonomics.

---

> **Next reads:** [DECISIONS.md](./DECISIONS.md) for *why* this architecture (alternatives considered),
> then [ROADMAP.md](./ROADMAP.md) for *what gets built when*.
