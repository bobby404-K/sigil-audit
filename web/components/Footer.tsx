export function Footer() {
  return (
    <footer className="border-t border-bone-faint/15">
      <div className="grid grid-cols-1 divide-y divide-bone-faint/15 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <FooterCell label="Sigil v0.1.0-alpha.1" />
        <FooterCell
          label="deranalabs ↗"
          href="https://github.com/deranalabs"
          external
        />
        <FooterCell label="MIT License · 2026" />
      </div>
    </footer>
  );
}

function FooterCell({
  label,
  href,
  external = false,
}: {
  label: string;
  href?: string;
  external?: boolean;
}) {
  const baseClass =
    "flex items-center justify-center px-6 py-6 font-mono text-xs uppercase tracking-[0.18em] text-bone-faint";

  if (href) {
    return (
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className={`${baseClass} transition hover:bg-ink-2/40 hover:text-ember-soft`}
      >
        {label}
      </a>
    );
  }
  return <div className={baseClass}>{label}</div>;
}
