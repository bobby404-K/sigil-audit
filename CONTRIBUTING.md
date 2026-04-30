# Contributing to Sigil

Thanks for considering a contribution! Sigil is a small, focused project
and we want to keep it that way. Please read this guide before opening
a PR.

## Ground rules

- **Discuss first, code second.** For non-trivial changes, open an issue
  describing what you want to do and why. We don't want either of us to
  waste effort on a PR that gets rejected.
- **Keep PRs small.** One concern per PR. If your branch is touching
  more than ~300 lines of source, consider whether it should be split.
- **Match existing style.** Mimic the surrounding code's framework
  choices, naming, error handling, and tone. The repo has a deliberate
  voice — terse, mystical-flavored CLI output, no emojis in source.
- **Don't add dependencies casually.** If you need a new dep, justify
  it in the PR description. We aim for a small, vetted dependency tree.

## Local setup

```bash
git clone https://github.com/deranalabs/sigil-audit
cd sigil-audit
pnpm install
pnpm test          # 6 e2e tests
pnpm dev scan ./examples/vulnerable
```

Requires Node.js 18+ and pnpm 9+. We use `corepack enable` to pin the
pnpm version.

### Project layout

```
packages/
  cli/            The Sigil CLI — published to npm as `sigil`
  web/            Next.js dashboard for shareable reports
skills/           Cursor + Claude Code skill wrappers
docs/             Architecture, ADRs, prompt engineering, risks
examples/
  vulnerable/     Synthetic deliberately-broken fixtures
  famous-hacks/   Curve / Wormhole / Nomad recreations + reports
```

### Common commands

| Command | Effect |
|---|---|
| `pnpm dev scan <path>` | Run the CLI without building |
| `pnpm test` | Run the 6 e2e tests (mock mode) |
| `pnpm typecheck` | TypeScript check across all packages |
| `pnpm build` | Build the CLI to `packages/cli/dist/` |
| `pnpm web` | Run the Next.js dashboard locally |

## Adding a finding rule

Most external contributions will fall into one of two buckets:

1. **New synthetic fixture** in `examples/vulnerable/` — a contract that
   isolates a single bug pattern. Update `packages/cli/src/mimo/client.ts`
   `inferMockFindings()` so mock mode produces curated output for it,
   then add an e2e assertion in `packages/cli/test/e2e.test.ts`.

2. **Famous-hack recreation** in `examples/famous-hacks/` — a Solidity
   port of a real-world incident. Follow the existing three (Curve,
   Wormhole, Nomad) as templates. Each folder needs the contract, a
   README with the incident story, and a committed `.sigil/` report.

## Testing

```bash
pnpm test
```

Tests run against the deterministic mock client. They MUST stay green
on every PR. CI will block the merge otherwise.

If you change the mock client, also update the test assertions — these
are deliberate snapshots, not flaky.

## Commit style

We follow conventional-style headers loosely. Examples from history:

```
feat(cli): interactive audit wizard with mystical tone
fix(cli): resolve paths from INIT_CWD when run via pnpm/npm script
chore(distribution): focused strategy
```

Body should explain *why*, not *what* — the diff already shows what.

## PR checklist

- [ ] `pnpm test` green
- [ ] `pnpm typecheck` green
- [ ] If you changed CLI behaviour: `examples/` still produce sensible output
- [ ] If you added/removed dependencies: justified in PR body
- [ ] No emojis in source code
- [ ] No comments added/removed without a stated reason

## Code of Conduct

This project follows the [Contributor Covenant 2.1](./CODE_OF_CONDUCT.md).
By participating you agree to abide by its terms. Report violations to
`security@derana.dev` (also our security contact).

## License

By contributing you agree that your contribution will be licensed under
the [MIT License](./LICENSE) and that you have the right to submit it
under that license.
