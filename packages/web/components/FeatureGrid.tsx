import type { ReactNode } from "react";

interface FeatureItem {
  glyph?: string;
  title: string;
  body: ReactNode;
  accent?: "ember" | "teal" | "rust" | "gold";
}

interface Props {
  items: FeatureItem[];
}

const accentColors = {
  ember: "text-ember-soft",
  teal: "text-teal-soft",
  rust: "text-sev-critical",
  gold: "text-gold",
};

/**
 * Editorial features grid — Hermes pattern.
 * No card borders. Just text in a 3-column grid with horizontal hairlines
 * between rows. Title in mono uppercase, body in sans for readability.
 */
export function FeatureGrid({ items }: Props) {
  // group items into rows of 3 for the row dividers
  const rows: FeatureItem[][] = [];
  for (let i = 0; i < items.length; i += 3) {
    rows.push(items.slice(i, i + 3));
  }

  return (
    <div className="border-y border-bone-faint/15">
      {rows.map((row, rowIdx) => (
        <div
          key={rowIdx}
          className={`grid divide-x divide-bone-faint/15 sm:grid-cols-2 lg:grid-cols-3 ${
            rowIdx > 0 ? "border-t border-bone-faint/15" : ""
          }`}
        >
          {row.map((item, colIdx) => (
            <FeatureCell key={colIdx} {...item} />
          ))}
          {/* fill empty cells in last row to keep dividers consistent */}
          {row.length < 3 &&
            Array.from({ length: 3 - row.length }).map((_, k) => (
              <div key={`empty-${k}`} className="hidden lg:block" aria-hidden />
            ))}
        </div>
      ))}
    </div>
  );
}

function FeatureCell({ glyph, title, body, accent = "ember" }: FeatureItem) {
  return (
    <article className="px-8 py-9">
      <header className="mb-3 flex items-baseline gap-3">
        {glyph && (
          <span
            className={`text-xl ${accentColors[accent]}`}
            aria-hidden
          >
            {glyph}
          </span>
        )}
        <h3 className="font-mono text-sm font-semibold uppercase tracking-[0.18em] text-bone">
          {title}
        </h3>
      </header>
      <p className="text-sm leading-relaxed text-bone-dim">{body}</p>
    </article>
  );
}
