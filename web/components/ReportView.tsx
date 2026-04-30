import path from "node:path";
import type { AuditReport } from "@/lib/types";
import { FindingCard } from "./FindingCard";

interface Props {
  report: AuditReport;
}

const SEVERITY_GLYPH = {
  critical: "◆",
  high: "⚠",
  medium: "▲",
  low: "○",
  info: "·",
} as const;

const SEVERITY_COLOR = {
  critical: "text-sev-critical",
  high: "text-sev-high",
  medium: "text-sev-medium",
  low: "text-sev-low",
  info: "text-sev-info",
} as const;

export function ReportView({ report }: Props) {
  const { meta, summary, usage, files, findings } = report;
  const total = summary.critical + summary.high + summary.medium + summary.low + summary.info;
  const baseCwd = files[0]?.path ? path.dirname(path.dirname(files[0].path)) : "";

  return (
    <article className="mx-auto max-w-4xl px-6 py-12 animate-fade-in relative z-10">
      {/* hero */}
      <header className="mb-12 border-b border-bone-faint/15 pb-10">
        <div className="mb-3 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.3em] text-bone-faint">
          <span>◈</span>
          <span>Sigil Audit Report</span>
        </div>
        <h1 className="mb-4 font-serif text-5xl font-bold text-bone">{meta.project}</h1>
        <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-bone-dim">
          <span>
            <span className="text-bone-faint">chain </span>
            {meta.chain.toUpperCase()}
          </span>
          <span>
            <span className="text-bone-faint">model </span>
            {meta.model}
          </span>
          <span>
            <span className="text-bone-faint">passes </span>
            {meta.passes.join(" · ")}
          </span>
          <span>
            <span className="text-bone-faint">duration </span>
            {(meta.durationMs / 1000).toFixed(1)}s
          </span>
          <span>
            <span className="text-bone-faint">tokens </span>
            {usage.totalTokens.toLocaleString()}
          </span>
          <time dateTime={meta.timestamp} className="text-bone-faint">
            {formatDate(meta.timestamp)}
          </time>
        </div>
      </header>

      {/* summary */}
      <section className="mb-12">
        <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.25em] text-ember-soft">
          Summary
        </h2>
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(["critical", "high", "medium", "low", "info"] as const).map((sev) => (
            <SeverityCounter
              key={sev}
              label={sev}
              count={summary[sev]}
              glyph={SEVERITY_GLYPH[sev]}
              color={SEVERITY_COLOR[sev]}
            />
          ))}
        </div>
        <p className="font-mono text-xs text-bone-faint">
          {files.length} file{files.length === 1 ? "" : "s"} ·{" "}
          {files.reduce((a, f) => a + f.loc, 0)} LOC · {total} finding
          {total === 1 ? "" : "s"}
        </p>
      </section>

      {/* outro line — severity-aware */}
      <section className="mb-12 rounded-lg border border-bone-faint/20 bg-ink-2/40 p-6">
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.25em] text-gold">
          Sigil has spoken
        </p>
        <p className="font-serif text-2xl text-bone">{outroHeadline(summary)}</p>
        <p className="mt-2 font-serif italic text-bone-dim">{outroFollow(summary)}</p>
      </section>

      {/* files */}
      <section className="mb-12">
        <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.25em] text-ember-soft">
          Files audited
        </h2>
        <ul className="space-y-1.5 font-mono text-sm text-bone-dim">
          {files.map((f) => (
            <li key={f.path} className="flex flex-wrap items-baseline gap-2">
              <span className="text-ember-soft">•</span>
              <span className="break-all">{path.relative(baseCwd, f.path) || f.path}</span>
              <span className="text-bone-faint">
                ({f.loc} LOC{f.contracts.length ? ` · ${f.contracts.join(", ")}` : ""})
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* findings */}
      <section className="mb-16">
        <h2 className="mb-6 font-mono text-xs uppercase tracking-[0.25em] text-ember-soft">
          Findings ({findings.length})
        </h2>
        {findings.length === 0 ? (
          <p className="rounded-lg border border-teal-soft/30 bg-teal/5 p-5 font-serif text-lg text-teal-soft">
            ✓ No issues found.
          </p>
        ) : (
          <div className="space-y-4">
            {findings.map((f, i) => (
              <FindingCard key={f.id} finding={f} index={i + 1} baseCwd={baseCwd} />
            ))}
          </div>
        )}
      </section>

      {/* footer disclaimer (universal Sigil footer is in layout.tsx) */}
      <footer className="border-t border-bone-faint/15 pt-8 text-center font-serif text-sm italic text-bone-faint">
        <p>
          Sigil is a triage tool, not a substitute for professional audit.
          <br />
          Always pair AI audits with manual review and formal verification.
        </p>
      </footer>
    </article>
  );
}

function SeverityCounter({
  label,
  count,
  glyph,
  color,
}: {
  label: string;
  count: number;
  glyph: string;
  color: string;
}) {
  return (
    <div className="flex flex-col items-start gap-1 rounded-md border border-bone-faint/15 bg-ink-2/60 p-3">
      <span className={`text-2xl font-bold ${color}`}>
        <span className="mr-1">{glyph}</span>
        {count}
      </span>
      <span className="font-mono text-[10px] uppercase tracking-widest text-bone-faint">
        {label}
      </span>
    </div>
  );
}

function outroHeadline(s: AuditReport["summary"]): string {
  if (s.critical > 0) {
    return s.critical === 1
      ? "1 wound bleeds deep."
      : `${s.critical} wounds bleed deep.`;
  }
  if (s.high > 0) {
    return `Wounds run deep — ${s.high} high-severity issue${s.high === 1 ? "" : "s"} found.`;
  }
  if (s.medium > 0) {
    return `Some cracks — ${s.medium} medium-severity finding${s.medium === 1 ? "" : "s"}.`;
  }
  const minor = s.low + s.info;
  if (minor > 0) {
    return `Minor scratches — ${minor} minor finding${minor === 1 ? "" : "s"}.`;
  }
  return "No wounds in this realm.";
}

function outroFollow(s: AuditReport["summary"]): string {
  if (s.critical > 0) return "Tend the criticals first. Do not deploy.";
  if (s.high > 0) return "Patch before you ship.";
  if (s.medium > 0) return "Worth fixing before you grow.";
  if (s.low + s.info > 0) return "The structure holds.";
  return "Still — pair with manual review before deployment.";
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}
