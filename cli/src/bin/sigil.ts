#!/usr/bin/env node
/**
 * Sigil CLI entry point. The `bin` field in package.json points here.
 */

import { runCli } from "../cli.js";

runCli(process.argv).catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error(`✖ ${msg}`);
  process.exit(1);
});
