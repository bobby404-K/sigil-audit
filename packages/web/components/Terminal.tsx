"use client";

/**
 * Animated terminal hero — runs through the actual Sigil flow.
 *
 * Design notes:
 *   - Each useEffect mount has its OWN cancelled flag (works under React
 *     StrictMode where effect runs twice). The ref-based approach was buggy
 *     because both mounts shared the same ref.
 *   - replaceLast / append guard against stale state via the functional
 *     setState form.
 */

import { useEffect, useRef, useState } from "react";

type Span = { text: string; cls?: string };
type Line = Span[];

interface Step {
  type: "cmd" | "out" | "spinner" | "wait";
  text?: string;
  spans?: Line;
  frames?: string[];
  duration?: number;
}

const SCRIPT: Step[] = [
  { type: "wait", duration: 400 },
  { type: "cmd", text: "npm i -g sigil-audit" },
  { type: "wait", duration: 350 },
  { type: "out", spans: [{ text: "added 12 packages in 1.4s", cls: "text-bone-faint" }] },
  { type: "out", spans: [] },
  { type: "cmd", text: "sigil scan ./contracts" },
  { type: "wait", duration: 350 },
  { type: "out", spans: [] },
  {
    type: "out",
    spans: [
      { text: "◈ Sigil", cls: "text-ember-soft font-bold" },
      { text: " v0.1.0-alpha.3", cls: "text-bone-faint" },
    ],
  },
  { type: "out", spans: [{ text: "  ./contracts", cls: "text-bone-faint" }] },
  { type: "out", spans: [] },
  {
    type: "out",
    spans: [
      { text: "  Files found:  ", cls: "text-bone-faint" },
      { text: "3 Solidity files", cls: "text-bone font-semibold" },
    ],
  },
  {
    type: "out",
    spans: [
      { text: "  Mode:         ", cls: "text-bone-faint" },
      { text: "real", cls: "text-emerald-400" },
      { text: " (MiMo API)", cls: "text-bone-faint" },
    ],
  },
  {
    type: "out",
    spans: [
      { text: "  Passes:       ", cls: "text-bone-faint" },
      { text: "vulnerability, gas, best-practices", cls: "text-bone" },
    ],
  },
  { type: "out", spans: [] },
  {
    type: "spinner",
    frames: [
      "⠋ Auditing AccessControl.sol · vulnerability pass",
      "⠙ Auditing AccessControl.sol · gas pass",
      "⠹ Auditing AccessControl.sol · best-practices pass",
      "⠸ Auditing Reentrancy.sol · vulnerability pass",
      "⠼ Auditing Reentrancy.sol · gas pass",
      "⠴ Auditing UncheckedTransfer.sol · vulnerability pass",
      "⠦ Auditing UncheckedTransfer.sol · gas pass",
      "⠧ Auditing UncheckedTransfer.sol · best-practices pass",
    ],
  },
  {
    type: "out",
    spans: [
      { text: "✔", cls: "text-emerald-400" },
      { text: " Audit complete.", cls: "text-bone" },
    ],
  },
  { type: "out", spans: [] },
  { type: "out", spans: [{ text: "  Summary", cls: "text-bone font-bold" }] },
  {
    type: "out",
    spans: [
      { text: "    " },
      { text: "◆ 3", cls: "text-sev-critical font-bold" },
      { text: "   " },
      { text: "⚠ 2", cls: "text-sev-high font-bold" },
      { text: "   " },
      { text: "▲ 4", cls: "text-sev-medium font-bold" },
      { text: "   " },
      { text: "○ 6", cls: "text-sev-low" },
      { text: "   " },
      { text: "· 8", cls: "text-sev-info" },
    ],
  },
  {
    type: "out",
    spans: [
      { text: "    3 files · 120 LOC · 32.4s · ", cls: "text-bone-faint" },
      { text: "22,761 tokens", cls: "text-bone-dim" },
    ],
  },
  {
    type: "out",
    spans: [
      { text: "    mimo-v2.5-pro · 3-pass audit", cls: "text-bone-faint" },
    ],
  },
  { type: "out", spans: [] },
  {
    type: "out",
    spans: [
      { text: "  ◆", cls: "text-sev-critical font-bold" },
      {
        text: " Missing access control on setOwner — ownership hijack",
        cls: "text-bone font-bold",
      },
    ],
  },
  {
    type: "out",
    spans: [
      {
        text: "    CRITICAL · AccessControl.sol:23-26 · vulnerability",
        cls: "text-bone-faint",
      },
    ],
  },
  {
    type: "out",
    spans: [
      {
        text: "    setOwner has no `onlyOwner` modifier. Anyone can seize the contract.",
        cls: "text-bone-dim",
      },
    ],
  },
  {
    type: "out",
    spans: [
      { text: "    → ", cls: "text-emerald-400" },
      {
        text: "Add `onlyOwner` modifier or use Ownable2Step.",
        cls: "text-emerald-400/90",
      },
    ],
  },
  { type: "out", spans: [] },
  {
    type: "out",
    spans: [{ text: "  Sigil has spoken.", cls: "text-gold font-bold" }],
  },
  { type: "out", spans: [] },
  {
    type: "out",
    spans: [
      { text: "  ◆", cls: "text-sev-critical font-bold" },
      { text: " 3 wounds bleed deep.", cls: "text-sev-critical font-bold" },
    ],
  },
  {
    type: "out",
    spans: [
      {
        text: "    Tend the criticals first. Do not deploy.",
        cls: "text-bone-faint italic",
      },
    ],
  },
  { type: "wait", duration: 5000 },
];

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function Terminal() {
  const [lines, setLines] = useState<Line[]>([]);
  const [showCursor, setShowCursor] = useState(true);
  const bodyRef = useRef<HTMLDivElement>(null);

  // blinking cursor
  useEffect(() => {
    const id = setInterval(() => setShowCursor((c) => !c), 530);
    return () => clearInterval(id);
  }, []);

  // auto-scroll to bottom whenever new content arrives, so the layout
  // stays fixed (the terminal never grows the page) and viewers always
  // see the latest output.
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [lines]);

  // animation loop — uses local `cancelled` flag so StrictMode double-mount
  // does NOT spawn two competing loops writing to the same state.
  useEffect(() => {
    let cancelled = false;

    const replaceLast = (newLine: Line) =>
      setLines((prev) => [...prev.slice(0, -1), newLine]);

    const append = (line: Line) => setLines((prev) => [...prev, line]);

    async function run() {
      while (!cancelled) {
        setLines([]);
        for (const step of SCRIPT) {
          if (cancelled) return;

          if (step.type === "cmd" && step.text) {
            append([{ text: "$ ", cls: "text-ember-soft font-semibold" }]);
            for (let i = 1; i <= step.text.length; i++) {
              if (cancelled) return;
              replaceLast([
                { text: "$ ", cls: "text-ember-soft font-semibold" },
                { text: step.text.slice(0, i), cls: "text-bone" },
              ]);
              await sleep(35 + Math.random() * 55);
            }
          } else if (step.type === "out" && step.spans) {
            if (cancelled) return;
            append(step.spans);
            await sleep(28 + Math.random() * 60);
          } else if (step.type === "spinner" && step.frames) {
            append([{ text: step.frames[0]!, cls: "text-cyan-400" }]);
            for (const frame of step.frames) {
              if (cancelled) return;
              replaceLast([{ text: frame, cls: "text-cyan-400" }]);
              await sleep(280);
            }
          } else if (step.type === "wait" && step.duration) {
            await sleep(step.duration);
          }
        }
        await sleep(800);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto w-full">
      <div className="overflow-hidden rounded-sm border border-bone-faint/15 bg-ink-2/95 shadow-[0_30px_80px_rgba(0,0,0,0.5)] backdrop-blur">
        {/* mac chrome */}
        <header className="flex items-center justify-between border-b border-bone-faint/10 bg-ink-3 px-4 py-3">
          <div className="flex gap-2">
            <span className="h-3 w-3 rounded-full bg-rust-soft/80" aria-hidden />
            <span className="h-3 w-3 rounded-full bg-gold/70" aria-hidden />
            <span className="h-3 w-3 rounded-full bg-emerald-500/70" aria-hidden />
          </div>
          <span className="font-mono text-[11px] text-bone-faint">sigil — example</span>
          <span className="font-mono text-[10px] text-bone-faint/60">⌘ live</span>
        </header>

        {/* body — FIXED height, internal scroll. Layout never shifts. */}
        <div
          ref={bodyRef}
          className="terminal-body h-[420px] overflow-auto px-5 py-4 text-left font-mono text-[12px] leading-[1.6]"
          style={{ fontVariantLigatures: "none" }}
        >
          {lines.map((line, i) => {
            const isLast = i === lines.length - 1;
            return (
              <div key={i} className="whitespace-pre">
                {line.length === 0 ? (
                  <span className="opacity-0">.</span>
                ) : (
                  line.map((span, j) => (
                    <span key={j} className={span.cls ?? "text-bone"}>
                      {span.text}
                    </span>
                  ))
                )}
                {isLast && (
                  <span
                    className={`ml-0.5 inline-block h-[1em] w-[0.55em] -translate-y-[2px] bg-bone align-middle ${
                      showCursor ? "opacity-90" : "opacity-0"
                    }`}
                    aria-hidden
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
