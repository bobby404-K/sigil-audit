/**
 * Logger utility — thin wrapper around chalk so we can swap it out (or silence
 * via `--quiet`) from one place.
 */

import chalk from "chalk";

let isQuiet = false;

export function setQuiet(quiet: boolean): void {
  isQuiet = quiet;
}

export const log = {
  info: (msg: string): void => {
    if (!isQuiet) console.log(msg);
  },
  dim: (msg: string): void => {
    if (!isQuiet) console.log(chalk.dim(msg));
  },
  success: (msg: string): void => {
    if (!isQuiet) console.log(chalk.green(`✔ ${msg}`));
  },
  warn: (msg: string): void => {
    if (!isQuiet) console.warn(chalk.yellow(`⚠ ${msg}`));
  },
  error: (msg: string): void => {
    console.error(chalk.red(`✖ ${msg}`));
  },
  raw: (msg: string): void => {
    console.log(msg);
  },
};
