/**
 * Sigil CLI — commander setup. Routes subcommands to handler modules.
 *
 * Behavior:
 *   - `sigil` (no args) and TTY → interactive wizard
 *   - `sigil interactive` → interactive wizard (explicit)
 *   - `sigil scan <path>` → scan in script mode (D2 pipeline)
 */

import { Command } from "commander";
import { scanCommand } from "./commands/scan.js";
import { interactiveWizard } from "./commands/interactive.js";

import { SIGIL_VERSION } from "./version.js";

export async function runCli(argv: string[]): Promise<void> {
  const program = new Command();

  program
    .name("sigil")
    .description("◈ AI-powered multi-chain smart contract auditor.")
    .version(SIGIL_VERSION, "-v, --version", "Show version")
    .option("-i, --interactive", "Force interactive wizard")
    // When called with no subcommand, run the wizard (TTY only).
    .action(async (opts: { interactive?: boolean }) => {
      if (opts.interactive || process.stdin.isTTY) {
        await interactiveWizard();
      } else {
        program.help();
      }
    });

  program
    .command("interactive")
    .alias("wizard")
    .description("Open the interactive audit wizard")
    .action(async () => {
      await interactiveWizard();
    });

  program
    .command("scan")
    .description("Audit Solidity files at <path> (script mode)")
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
  $ sigil                                  # interactive wizard
  $ sigil scan ./contracts                 # script mode
  $ sigil scan ./Vault.sol --mock
  $ sigil scan ./contracts --share --out=./reports

Powered by Xiaomi MiMo. Open source — github.com/deranalabs/sigil-audit
`,
  );

  await program.parseAsync(argv);
}
