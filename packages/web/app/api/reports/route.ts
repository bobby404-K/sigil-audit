import { NextRequest, NextResponse } from "next/server";
import { reportStore, DEFAULT_TTL_SECONDS } from "@/lib/store";
import { newReportId } from "@/lib/id";
import type { AuditReport } from "@/lib/types";

const MAX_BODY_BYTES = 1_000_000; // 1MB

/**
 * POST /api/reports
 * Body: { report: AuditReport }
 * Response: 201 { id, url }
 *
 * Stores the report under a freshly-generated 12-char id. No auth — the URL
 * itself is the capability. Reports auto-expire after 90 days.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Report too large (max 1MB). Use local file output." },
      { status: 413 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isValidPayload(body)) {
    return NextResponse.json(
      { error: "Body must be { report: AuditReport }" },
      { status: 400 },
    );
  }

  const id = newReportId();
  await reportStore.put(id, body.report, DEFAULT_TTL_SECONDS);

  const origin = new URL(req.url).origin;
  return NextResponse.json(
    { id, url: `${origin}/r/${id}` },
    { status: 201 },
  );
}

function isValidPayload(b: unknown): b is { report: AuditReport } {
  if (!b || typeof b !== "object") return false;
  const obj = b as Record<string, unknown>;
  if (!obj.report || typeof obj.report !== "object") return false;
  const r = obj.report as Record<string, unknown>;
  // Minimal shape check — full validation is V1 (with zod or similar).
  return (
    !!r.meta &&
    Array.isArray(r.findings) &&
    Array.isArray(r.files) &&
    !!r.summary &&
    !!r.usage
  );
}
