import { NextRequest, NextResponse } from "next/server";
import { reportStore } from "@/lib/store";

/**
 * GET /api/reports/[id]
 * Returns the stored AuditReport JSON, or 404 if missing/expired.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await params;
  const report = await reportStore.get(id);
  if (!report) {
    return NextResponse.json(
      { error: "Report not found or expired" },
      { status: 404 },
    );
  }
  return NextResponse.json(report);
}
