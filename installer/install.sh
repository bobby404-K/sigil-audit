#!/usr/bin/env bash
#
# Sigil — bash installer
# https://github.com/deranalabs/sigil-audit
#
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/deranalabs/sigil-audit/main/installer/install.sh | bash
#
# What this does:
#   1. Verify Node.js >= 18 is installed
#   2. Install `sigil` globally via pnpm (preferred) or npm
#   3. Print a quick-start hint
#
# This installer is a thin wrapper around `npm i -g sigil`. The actual audit
# tool lives at packages/cli and is published to npm. Power users can skip
# this script entirely:
#
#   npm i -g sigil

set -euo pipefail

# ---------------------------------------------------------------------------
# colors (disable if not a TTY)
# ---------------------------------------------------------------------------
if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
  EMBER='\033[38;5;208m'
  BONE='\033[38;5;230m'
  DIM='\033[2m'
  GREEN='\033[32m'
  RED='\033[31m'
  RESET='\033[0m'
else
  EMBER=''
  BONE=''
  DIM=''
  GREEN=''
  RED=''
  RESET=''
fi

# ---------------------------------------------------------------------------
# pretty banner
# ---------------------------------------------------------------------------
printf '\n'
printf "${EMBER}  ◈ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}\n"
printf '\n'
printf "${BONE}        Sigil${RESET} ${DIM}— a sigil for every smart contract.${RESET}\n"
printf '\n'
printf "${EMBER}  ◈ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}\n"
printf '\n'

# ---------------------------------------------------------------------------
# require Node >= 18
# ---------------------------------------------------------------------------
if ! command -v node >/dev/null 2>&1; then
  printf "${RED}✖ Node.js is not installed.${RESET}\n"
  printf "  Sigil requires Node.js 18 or newer.\n"
  printf "  Install from ${BONE}https://nodejs.org${RESET} and re-run this script.\n\n"
  exit 1
fi

NODE_MAJOR=$(node -v | sed 's/^v//' | cut -d. -f1)
if [ "$NODE_MAJOR" -lt 18 ]; then
  printf "${RED}✖ Node.js %s detected; Sigil requires Node 18+.${RESET}\n" "$(node -v)"
  printf "  Upgrade from ${BONE}https://nodejs.org${RESET} and re-run.\n\n"
  exit 1
fi

printf "  ${GREEN}✓${RESET} Node.js $(node -v) detected\n"

# ---------------------------------------------------------------------------
# pick package manager
# ---------------------------------------------------------------------------
if command -v pnpm >/dev/null 2>&1; then
  PM="pnpm add -g"
  PM_NAME="pnpm"
elif command -v npm >/dev/null 2>&1; then
  PM="npm install -g"
  PM_NAME="npm"
else
  printf "${RED}✖ Neither pnpm nor npm found. Reinstall Node.js from nodejs.org.${RESET}\n\n"
  exit 1
fi

printf "  ${GREEN}✓${RESET} Using %s\n\n" "$PM_NAME"

# ---------------------------------------------------------------------------
# install
# ---------------------------------------------------------------------------
printf "  ${DIM}Installing sigil globally...${RESET}\n\n"
if ! $PM sigil; then
  printf "\n${RED}✖ Install failed.${RESET}\n"
  printf "  Try manually: ${BONE}%s sigil${RESET}\n\n" "$PM"
  exit 1
fi

# ---------------------------------------------------------------------------
# verify + quickstart
# ---------------------------------------------------------------------------
printf '\n'
if command -v sigil >/dev/null 2>&1; then
  SIGIL_VERSION=$(sigil --version 2>/dev/null || printf "unknown")
  printf "  ${GREEN}✓${RESET} Installed sigil ${SIGIL_VERSION}\n\n"
  printf "${EMBER}  ◈ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}\n"
  printf '\n'
  printf "  ${BONE}Sigil has spoken.${RESET}\n\n"
  printf "  Quickstart:\n\n"
  printf "    ${EMBER}sigil scan ./contracts${RESET}     ${DIM}# audit any Solidity directory${RESET}\n"
  printf "    ${EMBER}sigil${RESET}                      ${DIM}# interactive ritual mode${RESET}\n"
  printf "    ${EMBER}sigil --help${RESET}               ${DIM}# all options${RESET}\n\n"
  printf "  ${DIM}Repo: https://github.com/deranalabs/sigil-audit${RESET}\n"
  printf "  ${DIM}Docs: https://github.com/deranalabs/sigil-audit/tree/main/docs${RESET}\n\n"
else
  printf "${RED}✖ Install completed but \`sigil\` is not on PATH.${RESET}\n"
  printf "  Check that your global bin directory is in PATH.\n\n"
  exit 1
fi
