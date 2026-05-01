/**
 * Storage abstraction for shareable reports.
 *
 * Local dev   → JSON files under SIGIL_REPORTS_DIR (default: ~/.sigil/reports)
 * Production  → Vercel KV (auto-detected via KV_REST_API_URL env var)
 *
 * The interface is intentionally tiny so a real KV swap is a one-file change.
 */

import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { kv } from "@vercel/kv";
import type { AuditReport } from "./types";

export interface ReportStore {
  put(id: string, report: AuditReport, ttlSec: number): Promise<void>;
  get(id: string): Promise<AuditReport | null>;
}

const DEFAULT_DIR = path.join(os.homedir(), ".sigil", "reports");
const KV_PREFIX = "sigil:report:";

class FileReportStore implements ReportStore {
  constructor(private readonly dir: string) {}

  async put(id: string, report: AuditReport, ttlSec: number): Promise<void> {
    await fs.mkdir(this.dir, { recursive: true });
    const file = path.join(this.dir, `${id}.json`);
    const payload = {
      report,
      // TTL is informational only for the file backend — V1 cleanup cron will
      // sweep expired files based on `expiresAt`. For MVP we trust users not
      // to abuse anonymous uploads.
      expiresAt: Date.now() + ttlSec * 1000,
      createdAt: Date.now(),
    };
    await fs.writeFile(file, JSON.stringify(payload), "utf8");
  }

  async get(id: string): Promise<AuditReport | null> {
    if (!isValidId(id)) return null;
    const file = path.join(this.dir, `${id}.json`);
    try {
      const raw = await fs.readFile(file, "utf8");
      const parsed = JSON.parse(raw) as { report: AuditReport; expiresAt: number };
      if (parsed.expiresAt && parsed.expiresAt < Date.now()) {
        // expired — best-effort delete and 404 back to caller
        await fs.unlink(file).catch(() => undefined);
        return null;
      }
      return parsed.report;
    } catch {
      return null;
    }
  }
}

class KvReportStore implements ReportStore {
  async put(id: string, report: AuditReport, ttlSec: number): Promise<void> {
    await kv.set(KV_PREFIX + id, report, { ex: ttlSec });
  }

  async get(id: string): Promise<AuditReport | null> {
    if (!isValidId(id)) return null;
    return (await kv.get<AuditReport>(KV_PREFIX + id)) ?? null;
  }
}

function isValidId(id: string): boolean {
  // 12-char nanoid charset (URL-safe). Reject anything that isn't this shape
  // so we can't be tricked into reading arbitrary paths via "../".
  return /^[A-Za-z0-9_-]{8,32}$/.test(id);
}

function pickStore(): ReportStore {
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    return new KvReportStore();
  }
  return new FileReportStore(process.env.SIGIL_REPORTS_DIR ?? DEFAULT_DIR);
}

export const reportStore: ReportStore = pickStore();

export const DEFAULT_TTL_SECONDS = 90 * 24 * 60 * 60; // 90 days
