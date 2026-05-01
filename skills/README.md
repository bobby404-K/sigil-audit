# Sigil — Skill Wrappers for AI Agents

This directory holds **agent-specific skill wrappers** for the most common
AI coding tools. Each wrapper is a thin markdown file pointing the host
agent at `npx sigil-audit scan ./contracts --json`.

The actual audit logic lives in [`packages/cli`](../packages/cli) — these
files are just adapters.

## Available

| Tool | File | Install |
|---|---|---|
| 🪐 Cursor | [`cursor/sigil.mdc`](./cursor/sigil.mdc) | Copy to `.cursor/rules/sigil.mdc` |
| 🤖 Claude Code | [`claude-code/sigil.md`](./claude-code/sigil.md) | Append to `CLAUDE.md` or save as `.claude/commands/audit.md` |

## Don't see your tool?

Use [`docs/AGENTS.md`](../docs/AGENTS.md) — a universal markdown guide that
works as a system prompt addendum, project context file, or skill body in
**any** agent (Cline, Hermes Agent, OpenClaw, Devin, Aider, Windsurf, custom).

It covers the same content as the per-agent wrappers, formatted to be
agent-agnostic. Paste the body into your agent's preferred location and
you're done.

## Why only two specific wrappers?

Two reasons:

1. **Cursor + Claude Code cover ~70% of agent users.** Adding wrappers for
   every tool in the form (Cline, Hermes, OpenClaw, Devin, etc.) fragmented
   the brand without proportional value — six files to maintain when the CLI
   evolves, instead of one universal AGENTS.md.

2. **AGENTS.md is the converging community pattern.** A single canonical
   integration doc is more future-proof than per-vendor skill formats. The
   per-vendor wrappers exist for ergonomic shorthand on the two largest
   ecosystems; everything else routes through AGENTS.md.

## Adding a new wrapper

PRs welcome. Use one of the existing files as a template. Keep the wrapper
thin — point to AGENTS.md for the canonical content; the wrapper just
adapts trigger phrasing and install paths to that ecosystem's conventions.

## License

MIT — same as Sigil.
