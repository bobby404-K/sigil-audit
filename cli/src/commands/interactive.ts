/**
 * `sigil` (no subcommand) → Interactive wizard.
 *
 * Mystical-heavy tone: this is meant to feel like consulting the Sigil itself,
 * not filling out a form. Smart defaults reduce friction; copy carries vibe.
 *
 * After the wizard collects inputs, it hands off to the regular `scanCommand`
 * so we don't duplicate audit logic. The wizard's job is presentation.
 */

import path from "node:path";
import * as p from "@clack/prompts";
import chalk from "chalk";
import { playBanner, printDivider } from "../utils/banner.js";
import { detectContractsDir } from "../utils/detect.js";
import { findSolidityFiles } from "../utils/glob.js";
import { scanCommand } from "./scan.js";
import type { AuditPass } from "../types.js";

interface WizardOutcome {
  targetPath: string;
  passes: AuditPass[];
  mock: boolean;
  share: boolean;
}

export async function interactiveWizard(): Promise<void> {
  const cwd = process.env.INIT_CWD ?? process.cwd();

  await playBanner();

  // ----- 1. Path -----
  const defaultPath = await detectContractsDir(cwd);
  const targetInput = await p.text({
    message: chalk.bold("Show me your contracts."),
    placeholder: defaultPath ?? "./contracts",
    initialValue: defaultPath,
    validate(value) {
      if (!value || value.trim() === "") return "A path is required.";
      return undefined;
    },
  });

  if (p.isCancel(targetInput)) {
    return cancel();
  }

  const targetPath = String(targetInput).trim();
  const absPath = path.resolve(cwd, targetPath);

  // Verify files exist before asking more questions — saves user time.
  const files = await findSolidityFiles(absPath).catch(() => [] as string[]);
  if (files.length === 0) {
    p.log.error(`No .sol files found at ${chalk.bold(targetPath)}.`);
    p.log.message(chalk.dim("Tip: try a Hardhat or Foundry project root."));
    p.outro(chalk.italic.dim("The realm is silent."));
    return;
  }
  p.log.success(
    chalk.dim(
      `Found ${chalk.bold.hex("#fbbf24")(String(files.length))} ` +
        `contract${files.length === 1 ? "" : "s"} in this realm.`,
    ),
  );

  // ----- 2. Passes -----
  const passesInput = await p.multiselect({
    message: chalk.bold("Lenses to look through."),
    options: [
      {
        value: "vulnerability" as AuditPass,
        label: "Vulnerability",
        hint: "bugs that bleed funds — reentrancy, access control, oracles",
      },
      {
        value: "gas" as AuditPass,
        label: "Gas",
        hint: "optimization for the patient — loops, storage, custom errors",
      },
      {
        value: "best-practices" as AuditPass,
        label: "Best-practices",
        hint: "patterns of the craft — NatSpec, pragma, events",
      },
    ],
    initialValues: ["vulnerability", "gas", "best-practices"] as AuditPass[],
    required: true,
  });

  if (p.isCancel(passesInput)) {
    return cancel();
  }

  const passes = passesInput as AuditPass[];

  // ----- 3. Mode -----
  const hasKey = !!process.env.MIMO_API_KEY;
  const modeInput = await p.select({
    message: chalk.bold("Mode."),
    options: [
      {
        value: "mock" as const,
        label: "Mock",
        hint: "silent rituals · no key needed · deterministic",
      },
      {
        value: "real" as const,
        label: "Real",
        hint: hasKey
          ? "MiMo's eyes upon your code"
          : "requires MIMO_API_KEY (not set in your shell)",
      },
    ],
    initialValue: hasKey ? ("real" as const) : ("mock" as const),
  });

  if (p.isCancel(modeInput)) {
    return cancel();
  }

  const mock = modeInput === "mock";
  if (modeInput === "real" && !hasKey) {
    p.log.warn(
      chalk.yellow("MIMO_API_KEY not set. Falling back to mock mode."),
    );
  }

  // ----- 4. Share -----
  const shareInput = await p.select({
    message: chalk.bold("Spread the word?"),
    options: [
      {
        value: false,
        label: "Keep it local",
        hint: "report stays on your machine",
      },
      {
        value: true,
        label: "Upload to sigil.audit",
        hint: "public-by-URL · 12-char nanoid · D4 not yet wired",
      },
    ],
    initialValue: false,
  });

  if (p.isCancel(shareInput)) {
    return cancel();
  }

  const share = Boolean(shareInput);

  // ----- 5. Pre-flight summary + final confirm -----
  printPreflight(targetPath, files.length, passes, mock, share);

  const confirm = await p.confirm({
    message: chalk.bold("The marking begins?"),
    initialValue: true,
  });

  if (p.isCancel(confirm) || confirm === false) {
    return cancel();
  }

  // ----- 6. Hand off to scanCommand -----
  // Reuses all of D2's audit pipeline + spinner + summary print.
  // The wizard's job is over once it gathers preferences cleanly.
  printDivider();
  process.stdout.write("\n");

  await scanCommand(targetPath, {
    mock,
    passes: passes.join(","),
    share,
  });

  printOutroForReport(); // brief final flourish
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function cancel(): void {
  p.cancel(chalk.italic.dim("So be it. The contracts go un-marked."));
  process.exit(0);
}

function printPreflight(
  targetPath: string,
  fileCount: number,
  passes: AuditPass[],
  mock: boolean,
  share: boolean,
): void {
  p.log.message(chalk.bold("Ready."));
  p.log.message(
    chalk.dim(
      `  Target ........ ${chalk.bold(targetPath)} ` +
        chalk.dim(`(${fileCount} file${fileCount === 1 ? "" : "s"})`),
    ),
  );
  p.log.message(chalk.dim(`  Passes ........ ${chalk.bold(passes.join(", "))}`));
  p.log.message(
    chalk.dim(
      `  Mode .......... ${
        mock ? chalk.yellow("mock (offline)") : chalk.green("real (MiMo API)")
      }`,
    ),
  );
  p.log.message(
    chalk.dim(`  Share ......... ${share ? chalk.cyan("upload") : "local only"}`),
  );
}

function printOutroForReport(): void {
  process.stdout.write("\n");
  printDivider();
  process.stdout.write(
    "\n" +
      chalk.bold.hex("#fbbf24")("  Sigil has spoken.") +
      "\n\n" +
      chalk.dim.italic(
        "  May your deploys be safe. Pair this with manual review for production.\n",
      ),
  );
}
