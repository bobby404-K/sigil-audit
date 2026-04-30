interface Props {
  glyph: string;
  title: string;
  body: string;
  accent?: "ember" | "teal" | "rust";
}

export function FeatureCard({ glyph, title, body, accent = "ember" }: Props) {
  const accentColors = {
    ember: "text-ember-soft",
    teal: "text-teal-soft",
    rust: "text-sev-critical",
  };

  return (
    <article className="rounded-md border border-bone-faint/15 bg-ink-2/40 p-6 transition hover:border-bone-faint/30">
      <div className="mb-3 flex items-baseline gap-3">
        <span className={`text-2xl ${accentColors[accent]}`} aria-hidden>
          {glyph}
        </span>
        <h3 className="font-serif text-lg font-semibold text-bone">{title}</h3>
      </div>
      <p className="font-sans text-sm leading-relaxed text-bone-dim">{body}</p>
    </article>
  );
}
