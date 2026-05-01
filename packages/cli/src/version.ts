import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

/**
 * Read the package version from package.json so we have a single source of
 * truth. Avoids the "bumped pkg.json but forgot the hardcoded string" bug.
 */
const __dirname = dirname(fileURLToPath(import.meta.url));

const pkg = JSON.parse(
  readFileSync(join(__dirname, "..", "package.json"), "utf8"),
) as { version: string };

export const SIGIL_VERSION = pkg.version;
