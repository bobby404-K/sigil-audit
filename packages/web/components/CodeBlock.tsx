"use client";

import { useState } from "react";

interface Props {
  code: string;
  language?: string;
  compact?: boolean;
}

export function CodeBlock({ code, language = "shell", compact = false }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // fallback: silently fail; users can manually select
    }
  };

  const padding = compact ? "px-3.5 py-2.5" : "px-5 py-4";
  const fontSize = compact ? "text-[12px]" : "text-sm";
  const buttonRight = compact ? "right-2" : "right-3";
  const buttonPad = compact ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-[11px]";

  return (
    <div className="group relative overflow-hidden rounded border border-bone-faint/20 bg-ink-2/80">
      <pre
        className={`overflow-x-auto ${padding} ${compact ? "pr-14" : "pr-20"} font-mono ${fontSize}`}
      >
        <code className="text-bone">
          <span className="text-bone-faint select-none">$ </span>
          {code}
        </code>
      </pre>
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copy command to clipboard"
        className={`absolute ${buttonRight} top-1/2 -translate-y-1/2 rounded border ${buttonPad} font-mono uppercase tracking-wider transition ${
          copied
            ? "border-teal-soft/50 bg-teal/10 text-teal-soft"
            : "border-bone-faint/30 bg-ink-3 text-bone-faint hover:border-ember/50 hover:text-ember-soft"
        }`}
      >
        {copied ? "✓" : "Copy"}
      </button>
      {language !== "shell" && !compact && (
        <span className="absolute right-3 top-3 hidden font-mono text-[10px] uppercase tracking-wider text-bone-faint sm:inline">
          {language}
        </span>
      )}
    </div>
  );
}
