import path from "node:path";
import { SeverityBadge } from "./SeverityBadge";
import type { Finding } from "@/lib/types";

interface Props {
  finding: Finding;
  index: number;
  baseCwd?: string;
}

export function FindingCard({ finding, index, baseCwd = "" }: Props) {
  const rel = baseCwd ? path.relative(baseCwd, finding.file) : finding.file;
  const range = finding.endLine ? `${finding.line}-${finding.endLine}` : `${finding.line}`;

  return (
    <article className="rounded-lg border border-bone-faint/20 bg-ink-2/60 p-5 backdrop-blur transition hover:border-bone-faint/40">
      <header className="mb-3 flex flex-wrap items-baseline gap-3">
        <span className="font-mono text-xs text-bone-faint">{`#${index}`}</span>
        <SeverityBadge severity={finding.severity} />
        <h3 className="text-lg font-serif font-semibold text-bone">{finding.title}</h3>
      </header>

      <div className="mb-3 font-mono text-xs text-bone-faint">
        <span className="break-all">{rel}</span>
        <span className="opacity-60">:</span>
        <span>{range}</span>
        <span className="mx-2 opacity-40">·</span>
        <span>{finding.category}</span>
      </div>

      <p className="mb-4 text-sm leading-relaxed text-bone-dim">{finding.description}</p>

      {finding.codeSnippet && (
        <pre className="mb-4 overflow-x-auto rounded-md border border-bone-faint/15 bg-ink/80 p-4">
          <code className="text-bone">{finding.codeSnippet}</code>
        </pre>
      )}

      {finding.suggestedFix && (
        <div className="mb-4 rounded-md border-l-2 border-teal-soft bg-teal/5 p-3 text-sm">
          <span className="font-mono text-xs uppercase tracking-wider text-teal-soft">→ Fix</span>{" "}
          <span className="text-bone-dim">{finding.suggestedFix}</span>
        </div>
      )}

      {finding.references && finding.references.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {finding.references.map((ref) => (
            <a
              key={ref}
              href={ref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs text-bone-faint underline-offset-2 hover:text-ember-soft hover:underline"
            >
              ↪ {hostname(ref)}
            </a>
          ))}
        </div>
      )}
    </article>
  );
}

function hostname(url: string): string {
  try {
    const u = new URL(url);
    return `${u.hostname}${u.pathname.replace(/\/$/, "")}`;
  } catch {
    return url;
  }
}
