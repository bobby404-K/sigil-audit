# Sigil — Skill Wrappers for AI Agents

This directory contains **skill wrappers** for popular AI coding agents.
Each wrapper is a thin markdown file that tells the agent:

> *"Sigil is available as `npx sigil scan ./contracts --json`. Run it when
> the user works on Solidity contracts. Parse the AuditReport JSON. Show
> a severity-aware summary."*

The wrapper does **not** replace the npm CLI — it points to it. The actual
audit logic, MiMo API calls, and findings synthesis live in
[`packages/cli`](../packages/cli).

## Why both?

- **npm CLI = the executor.** Real code, real MiMo API calls, deterministic
  output, runs anywhere Node 18+ runs.
- **Skills = the adapters.** Markdown files that integrate Sigil into the
  IDE / agent / workflow you already use, so you don't have to remember to
  type the command.

## Available skills

| Tool | File | Install |
|---|---|---|
| 🪐 Cursor | [`cursor/sigil.mdc`](./cursor/sigil.mdc) | Copy to `.cursor/rules/sigil.mdc` in your project |
| 🤖 Claude Code | [`claude-code/sigil.md`](./claude-code/sigil.md) | Append to your `CLAUDE.md` or save as `.claude/commands/audit.md` |
| 🧰 Cline | [`cline/sigil.md`](./cline/sigil.md) | Paste content into Cline custom mode prompt or `.clinerules` |
| ☄ Hermes Agent | [`hermes/sigil.md`](./hermes/sigil.md) | Drop into Hermes `~/.hermes/skills/` directory |
| 🐲 OpenClaw | [`openclaw/sigil.md`](./openclaw/sigil.md) | Bilingual (中文 + EN). Drop into your OpenClaw skills folder. |
| 🚀 Devin | [`devin/sigil/SKILL.md`](./devin/sigil/SKILL.md) | Drop the `devin/sigil/` folder into `.devin/skills/` |

## What each skill does

Same shape across all six:

1. **Trigger** — when the agent should suggest Sigil (e.g., user opens
   `.sol`, asks "audit", prepares to deploy)
2. **Invocation** — exact `npx sigil scan` command to run
3. **Output schema** — the `AuditReport` structure to parse
4. **Presentation** — how to surface findings with severity-aware tone
5. **Caveats** — Sigil is a triage tool, pair with manual review

## Adding a new skill

If you use an agent we don't have a skill for yet, copy the structure from
the closest existing one and submit a PR. The pattern is consistent:

1. Frontmatter or top description block
2. "When to invoke" trigger conditions
3. Invocation command (`npx sigil scan ...`)
4. Output schema (link to docs)
5. Severity-aware closing line variants
6. Caveats + links

## Why this matters for the Xiaomi MiMo Orbit pitch

The Xiaomi MiMo program's submission form asks
*"Which agent tool do you use most?"* and lists Cursor, Claude Code,
Hermes Agent, Cline, OpenClaw, and others. Sigil's primary distribution
is the npm CLI, but these skill wrappers mean Sigil natively integrates
into the agent workflows reviewers care about.

> Sigil works as a Cursor rule, Claude Code skill, Hermes Agent skill,
> Cline command, OpenClaw skill, and Devin skill — the same multi-agent
> auditor, available wherever you work.

## License

MIT — same as Sigil itself.
