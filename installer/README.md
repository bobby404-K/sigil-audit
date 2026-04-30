# Sigil — Installer

A one-line bash installer that wraps `npm i -g sigil`. Hermes Agent–style.

## Usage

```bash
curl -fsSL https://raw.githubusercontent.com/deranalabs/sigil-audit/main/installer/install.sh | bash
```

Once published to npm and the GitHub repo is public, users can install with
that single line. The installer:

1. Verifies Node.js ≥ 18 is on the PATH
2. Installs `sigil` globally via `pnpm` (preferred) or `npm`
3. Verifies the install and prints a quick-start hint

## Why a bash installer if npm already works?

- **Zero-thought UX.** Some users prefer copy-paste a single line over
  remembering the package name + flag.
- **Consistency with the OSS dev-tool norm.** Foundry, Bun, Hermes Agent,
  Rustup, oh-my-zsh — all use the `curl | bash` pattern for the entry point.
- **Friendly hand-holding.** The installer prints what it's doing, verifies
  the result, and shows the next command.

## What it is *not*

This is **not** the audit logic. The actual tool — Solidity parsing, MiMo
API calls, multi-pass orchestration, output rendering — lives in
[`packages/cli`](../packages/cli) and is published to npm. The installer
is just a thin wrapper.

## Power users

You can always skip the installer:

```bash
npm i -g sigil
# or
pnpm add -g sigil
```
