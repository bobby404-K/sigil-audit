import Link from "next/link";
import { Terminal } from "@/components/Terminal";
import { CodeBlock } from "@/components/CodeBlock";
import { FeatureGrid } from "@/components/FeatureGrid";

const REPO_URL = "https://github.com/deranalabs/sigil-audit";

const FEATURES = [
  {
    glyph: "◆",
    title: "Three-Pass Audit",
    body: "Vulnerability, gas, and best-practices analyzed independently. Token-hungry by design — deeper findings than single-pass tools.",
    accent: "ember" as const,
  },
  {
    glyph: "⚯",
    title: "Multi-Chain Roadmap",
    body: "Solidity / EVM today. Anchor (Solana) and Move (Sui · Aptos) on the way. One CLI, every chain.",
    accent: "ember" as const,
  },
  {
    glyph: "◈",
    title: "Powered by Xiaomi MiMo",
    body: "MiMo-V2.5-Pro for reasoning. OpenAI-compatible API. Bring your key, or run mock mode for free demos and CI.",
    accent: "teal" as const,
  },
  {
    glyph: "✦",
    title: "Mock-First Development",
    body: "Develop, demo, and CI-test without burning a single token. Curated mock findings produce realistic output offline.",
    accent: "teal" as const,
  },
  {
    glyph: "▣",
    title: "Three Outputs",
    body: "Pretty terminal · GitHub-flavored Markdown · pipeable JSON. Every audit writes a Markdown and JSON archive.",
    accent: "ember" as const,
  },
  {
    glyph: "⚠",
    title: "Severity-Aware Voice",
    body: "The CLI changes its closing line based on what it found. Three critical wounds bleed deeper than zero scratches.",
    accent: "rust" as const,
  },
];

export default function Landing() {
  return (
    <main className="animate-fade-in">
      {/* HERO — 2-column: text left, live terminal right */}
      <section className="border-b border-bone-faint/15">
        <div className="mx-auto max-w-7xl px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
            {/* LEFT — text + install */}
            <div>
              <p className="mb-6 font-mono text-[10px] uppercase tracking-[0.4em] text-bone-faint">
                Open Source · MIT License
              </p>

              <h1 className="mb-6 font-serif text-[clamp(36px,5.5vw,68px)] font-bold uppercase leading-[0.95] tracking-tight text-bone">
                A sigil for every smart contract.
              </h1>

              <p className="mb-2 max-w-lg font-serif text-lg text-bone-dim leading-relaxed">
                AI-powered, multi-chain smart contract auditor. Open source. Triage your code in seconds, not weeks.
              </p>
              <p className="mb-10 font-serif text-base italic text-ember-soft">
                Show me your contracts, and I will reveal their cracks.
              </p>

              {/* compact install steps */}
              <div className="space-y-3 max-w-md">
                <CompactInstallStep number={1} title="Install" code="npm i -g sigil-audit" />
                <CompactInstallStep number={2} title="Scan" code="sigil scan ./contracts" />
              </div>
            </div>

            {/* RIGHT — live terminal */}
            <div className="lg:pl-2">
              <Terminal />
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="border-b border-bone-faint/15">
        <div className="mx-auto max-w-7xl px-6 pb-2 pt-20">
          <header className="mb-10 px-2">
            <p className="font-mono text-sm uppercase tracking-[0.3em] text-bone">
              Features
            </p>
          </header>
        </div>
        <FeatureGrid items={FEATURES} />
      </section>

      {/* CTA */}
      <section className="border-b border-bone-faint/15">
        <div className="mx-auto max-w-3xl px-6 py-20 text-center">
          <h2 className="mb-8 font-serif text-4xl font-bold uppercase tracking-tight text-bone">
            The marking begins.
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-sm border border-ember bg-ember/10 px-8 py-4 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-bone transition hover:bg-ember/20"
            >
              ⚯ &nbsp; View on GitHub
            </Link>
            <Link
              href={`${REPO_URL}/tree/main/docs`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-sm border border-bone-faint/30 bg-ink-2 px-8 py-4 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-bone-dim transition hover:border-bone-dim/50 hover:text-bone"
            >
              ◇ &nbsp; Read the Docs
            </Link>
          </div>
          <p className="mt-10 font-serif text-sm italic text-bone-faint">
            Sigil is a triage tool, not a substitute for professional audit.
            Always pair AI audits with manual review and formal verification.
          </p>
        </div>
      </section>
    </main>
  );
}

/**
 * Compact install step — inline label + small code block.
 * Used in hero where space is tight.
 */
function CompactInstallStep({
  number,
  title,
  code,
}: {
  number: number;
  title: string;
  code: string;
}) {
  return (
    <div>
      <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.25em] text-bone-faint">
        {number}. {title}
      </p>
      <CodeBlock code={code} compact />
    </div>
  );
}
