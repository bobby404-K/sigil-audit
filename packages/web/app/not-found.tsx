import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative z-10 mx-auto flex min-h-[80vh] max-w-md flex-col items-center justify-center px-6 text-center animate-fade-in">
      <p className="mb-4 font-mono text-xs uppercase tracking-[0.4em] text-bone-faint">
        ━━━ The realm is silent ━━━
      </p>
      <h1 className="mb-3 font-serif text-5xl font-bold text-bone">404</h1>
      <p className="mb-8 font-serif text-xl italic text-bone-dim">
        This sigil has faded. <br />
        The report may have expired or never existed.
      </p>
      <Link
        href="/"
        className="rounded-md border border-ember bg-ember/10 px-6 py-3 font-mono text-sm font-semibold uppercase tracking-wider text-bone transition hover:bg-ember/20"
      >
        ◈ &nbsp; Back to Sigil
      </Link>
    </main>
  );
}
