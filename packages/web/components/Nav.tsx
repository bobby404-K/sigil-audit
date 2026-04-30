import Link from "next/link";

const REPO_URL = "https://github.com/deranalabs/sigil-audit";

/**
 * Top nav with column-divided structure (Hermes pattern).
 * Stacked serif logo on the left, evenly-spaced columns to the right
 * separated by full-height vertical hairlines.
 */
export function Nav() {
  return (
    <nav className="border-b border-bone-faint/15">
      <div className="grid grid-cols-[auto_1fr_1fr_1fr] divide-x divide-bone-faint/15">
        <Link href="/" className="px-8 py-6 transition hover:bg-ink-2/40">
          <div className="flex items-baseline gap-3">
            <span className="text-3xl text-ember">◈</span>
            <span className="font-serif text-3xl font-bold leading-none tracking-tight text-bone">
              SIGIL
            </span>
          </div>
        </Link>

        <NavLink href={`${REPO_URL}/tree/main/docs`} label="Docs" />
        <NavLink href={REPO_URL} label="GitHub ↗" external />
        <NavLink
          href={`${REPO_URL}/blob/main/LICENSE`}
          label="MIT"
          subLabel="Open Source"
          external
        />
      </div>
    </nav>
  );
}

function NavLink({
  href,
  label,
  subLabel,
  external = false,
}: {
  href: string;
  label: string;
  subLabel?: string;
  external?: boolean;
}) {
  const props = external
    ? { target: "_blank" as const, rel: "noopener noreferrer" }
    : {};
  return (
    <Link
      href={href}
      {...props}
      className="flex flex-col items-center justify-center px-6 py-6 transition hover:bg-ink-2/40"
    >
      {subLabel && (
        <span className="mb-1 font-mono text-[10px] uppercase tracking-[0.25em] text-bone-faint">
          {subLabel}
        </span>
      )}
      <span className="font-mono text-sm uppercase tracking-[0.2em] text-bone-dim transition group-hover:text-bone">
        {label}
      </span>
    </Link>
  );
}
