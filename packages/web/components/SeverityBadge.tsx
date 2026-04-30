import type { Severity } from "@/lib/types";

const SEVERITY_LABEL: Record<Severity, string> = {
  critical: "CRITICAL",
  high: "HIGH",
  medium: "MEDIUM",
  low: "LOW",
  info: "INFO",
};

const SEVERITY_GLYPH: Record<Severity, string> = {
  critical: "◆",
  high: "⚠",
  medium: "▲",
  low: "○",
  info: "·",
};

const SEVERITY_BG: Record<Severity, string> = {
  critical: "bg-sev-critical/15 text-sev-critical border-sev-critical/40",
  high: "bg-sev-high/15 text-sev-high border-sev-high/40",
  medium: "bg-sev-medium/15 text-sev-medium border-sev-medium/40",
  low: "bg-sev-low/15 text-sev-low border-sev-low/40",
  info: "bg-sev-info/15 text-sev-info border-sev-info/40",
};

interface Props {
  severity: Severity;
  showGlyph?: boolean;
  className?: string;
}

export function SeverityBadge({ severity, showGlyph = true, className = "" }: Props) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider ${SEVERITY_BG[severity]} ${className}`}
    >
      {showGlyph && <span aria-hidden>{SEVERITY_GLYPH[severity]}</span>}
      {SEVERITY_LABEL[severity]}
    </span>
  );
}
