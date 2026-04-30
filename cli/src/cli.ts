/**
 * Sigil CLI — commander setup. Routes subcommands to handler modules.
 */

import { Command } from "commander";
import { scanCommand } from "./commands/scan.js";

const VERSION = "0.1.0-alpha.1";

export async function runCli(argv: string[]): Promise<void> {
  const program = new Command();

  program
    .name("sigil")
    .description("◈ AI-powered multi-chain smart contract auditor.")
    .version(VERSION, "-v, --version", "Show version");

  program
    .command("scan")
    .description("Audit Solidity files at <path>")
    .argument("<path>", "Path to a .sol file or directory containing .sol files")
    .option("--mock", "Force mock mode (no MiMo API calls)")
    .option("--out <dir>", "Output directory for reports", "./.sigil")
    .option("--passes <list>", "Comma-separated passes: vulnerability,gas,best-practices")
    .option("--share", "Upload report to sigil.audit and print a public URL")
    .option("--json", "Emit JSON to stdout instead of pretty terminal output")
    .option("--quiet", "Suppress progress output")
    .option("--no-progress", "Disable spinner (useful in CI)")
    .action(async (targetPath: string, opts) => {
      await scanCommand(targetPath, opts);
    });

  program.addHelpText(
    "after",
    `
Examples:
  $ sigil scan ./contracts
  $ sigil scan ./Vault.sol --mock
  $ sigil scan ./contracts --share --out=./reports

Powered by Xiaomi MiMo. Open source — github.com/deranalabs/sigil-audit
`,
  );

  await program.parseAsync(argv);
}
