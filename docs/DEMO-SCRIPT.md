# Demo video script — 60-90 seconds

> Target: 75 seconds. Hard cap: 90 seconds. This narrates a screen
> recording of running Sigil on the famous-hacks fixtures.

## Setup before recording

- Terminal: 120×30 dark background, monospace font (e.g. Berkeley Mono),
  zoom large enough that text is readable on a phone.
- Cleared scrollback (`clear`)
- `cd /Users/derana/CodeDerana/sigil`
- `unset MIMO_API_KEY` so it runs in deterministic mock mode
- Browser tab parked on `https://github.com/deranalabs/sigil-audit`
  for the final beat.

## Beat sheet

| Time | Action | Voiceover |
|---|---|---|
| 0:00–0:05 | Static title card: "Sigil — multi-agent smart contract auditor" | "Three of the worst DeFi hacks in history. Let's see what an AI auditor would have said." |
| 0:05–0:15 | `ls examples/famous-hacks/` then `cat examples/famous-hacks/README.md \| head -30` | "Curve, Wormhole, and Nomad. $588 million across the three. All preventable." |
| 0:15–0:30 | `pnpm dev scan ./examples/famous-hacks/curve-reentrancy` runs to completion | "Curve, July 2023. Cross-function reentrancy. Sigil flags two criticals — the original CEI violation and the cross-function pivot." |
| 0:30–0:45 | `pnpm dev scan ./examples/famous-hacks/wormhole-bridge` runs | "Wormhole, February 2022. Three hundred and twenty-five million dollars. Missing signature verification on a single function. Sigil names it." |
| 0:45–1:00 | `pnpm dev scan ./examples/famous-hacks/nomad-bridge` runs | "Nomad, August 2022. Trivially-true require clause after a routine upgrade. Sigil tells you exactly which line, and why." |
| 1:00–1:10 | `cat examples/famous-hacks/curve-reentrancy/.sigil/sigil-report-*.md \| head -40` | "Every finding ships with file, line, severity, suggested fix, and links to write-ups." |
| 1:10–1:20 | Switch to browser, navigate to GitHub repo, click into `examples/famous-hacks/curve-reentrancy` | "Reports are committed to the repo. Reviewers can click through without running anything." |
| 1:20–1:25 | Hold on the closing line of the CLI: "◆ 2 wounds bleed deep. Tend the criticals first." | "Sigil. Powered by Xiaomi MiMo. MIT licensed." |

## Text overlays (kinetic typography style)

Use sparingly — only for the dollar-amount beats.

- 0:18  `~$73,000,000` slides in over Curve scan
- 0:33  `~$325,000,000` slides in over Wormhole scan
- 0:48  `~$190,000,000` slides in over Nomad scan
- 0:55  `~$588,000,000 — preventable` (sum)

## Voice direction

- Tone: matter-of-fact, slightly dry. The numbers do the dramatic work.
- Pace: leave air. The terminal output is the visual rhythm.
- Don't oversell — the script never says "Sigil would have prevented X."
  Sigil flags the bug class. Whether the team would have acted on it
  is a separate question.

## Asset list

- 1080p screen recording @ 30fps (Quicktime → ScreenStudio)
- Title card PNG at 1920×1080 (handcrafted in Figma — Inter, dark bg)
- One ambient music bed, royalty-free, sub-100bpm — try Pixabay / FreePD
- Closing card with GitHub URL and Xiaomi MiMo logo

## Distribution

- Upload to YouTube unlisted (so the URL is stable)
- Embed in the Xiaomi form Q05 proof field
- Tweet/X-post the YouTube URL with the three hack names + "Sigil"
- Append to root README.md as a `[demo](youtube-url)` link AFTER recording
