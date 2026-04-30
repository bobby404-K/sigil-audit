/**
 * Share — uploads an AuditReport to the Sigil web API and returns a public URL.
 *
 * Endpoint is configurable via SIGIL_API_URL env var (defaults to localhost:3000
 * for dev). Production users can point at sigil.audit by setting:
 *
 *   export SIGIL_API_URL=https://sigil.audit
 */

import type { AuditReport } from "../types.js";

const DEFAULT_API_URL = "http://localhost:3000";

export interface ShareResult {
  id: string;
  url: string;
}

export async function shareReport(report: AuditReport): Promise<ShareResult> {
  const baseUrl = (process.env.SIGIL_API_URL ?? DEFAULT_API_URL).replace(/\/$/, "");
  const endpoint = `${baseUrl}/api/reports`;

  const resp = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ report }),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => resp.statusText);
    throw new Error(`Upload failed (${resp.status}): ${text}`);
  }

  const data = (await resp.json()) as ShareResult;
  if (!data.id || !data.url) {
    throw new Error("Upload succeeded but response was malformed.");
  }
  return data;
}
