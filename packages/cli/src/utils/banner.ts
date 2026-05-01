/**
 * Banner animation — line-by-line reveal of the Sigil ASCII art.
 * Cinematic-feeling intro for the interactive wizard. Cheap (no deps),
 * gracefully degrades when stdout is not a TTY.
 */

import chalk from "chalk";
import { SIGIL_VERSION } from "../version.js";

const BANNER_LINES = [
  "",
  chalk.dim("  ◈ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"),
  "",
  chalk.bold.hex("#fbbf24")("       ___ ___ ___ ___ _") +
    chalk.dim("                                "),
  chalk.bold.hex("#fbbf24")("      / __|_ _/ __|_ _| |") +
    chalk.dim("                               "),
  chalk.bold.hex("#fbbf24")("      \\__ \\| | (_ || || |__") +
    chalk.dim("                             "),
  chalk.bold.hex("#fbbf24")("      |___/___\\___|___|____|") +
    chalk.dim(`   v${SIGIL_VERSION}`),
  "",
  chalk.dim.italic("      Show me your contracts, and I will reveal their cracks."),
  "",
  chalk.dim("  ◈ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"),
  "",
];

const FRAME_DELAY_MS = 70;

export async function playBanner(): Promise<void> {
  if (!process.stdout.isTTY) {
    // headless / piped output — print all at once, no animation
    for (const line of BANNER_LINES) {
      process.stdout.write(line + "\n");
    }
    return;
  }

  for (const line of BANNER_LINES) {
    process.stdout.write(line + "\n");
    await delay(FRAME_DELAY_MS);
  }
}

export function printDivider(): void {
  process.stdout.write(
    chalk.dim("  ◈ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━") + "\n",
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
