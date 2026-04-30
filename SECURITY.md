# Security Policy

Sigil is itself a security tool. We take its own security seriously.

## Reporting a vulnerability in Sigil

**Do not** open a public GitHub issue for security vulnerabilities.

Email **security@derana.dev** with:

- A description of the vulnerability
- Steps to reproduce, ideally a minimal proof of concept
- The Sigil version and OS / Node version
- Your name and (optionally) your X / GitHub handle for credit

We aim to acknowledge reports within 72 hours and ship a fix within 30
days for critical issues. Coordinated disclosure is welcome — please
let us know if you need a CVE.

## In scope

- Code execution from a malicious contract being scanned
- Network exfiltration from `sigil scan`
- Tampering with the audit report (e.g. forging a clean report from a
  vulnerable contract input)
- Privilege escalation in the GitHub Action workflow
- Web dashboard XSS, SSRF, CSRF, IDOR, prototype pollution

## Out of scope

- Issues in the LLM's reasoning quality (false positives / negatives) —
  those are bugs, not vulnerabilities. Open a regular issue.
- Issues in third-party dependencies (`@solidity-parser/parser`, MiMo
  API, Vercel KV) — report those upstream.
- DoS via huge inputs (Sigil intentionally has no per-file size cap;
  we expect users to scope `scan` themselves).

## Safe harbor

We will not pursue legal action against researchers acting in good
faith who:

- Operate within the in-scope list above
- Do not access user data beyond what is necessary to demonstrate
- Disclose privately to us first and give a reasonable timeline for fix
- Do not exploit a vulnerability beyond proof of concept

## Security-relevant defaults

For users running Sigil:

- **No telemetry.** Sigil does not phone home, even with a MiMo key.
  The only outbound network call is to MiMo's API.
- **Mock mode is local-only.** With `MIMO_API_KEY` unset, the CLI
  performs zero network I/O.
- **The CLI does not execute scanned contracts.** It only parses them
  with `@solidity-parser/parser` and sends source text to MiMo.
- **Reports stay local by default.** `sigil scan` writes only to
  `./.sigil/`. The `--share` flag is opt-in and uploads to the web
  dashboard explicitly.

If you discover any deviation from these defaults, treat it as a
vulnerability and report it.

## Public key

Coming soon. For now, please use plaintext email (we operate a one-way
trust path: you trust us with the report; we do not require encrypted
inbound).
