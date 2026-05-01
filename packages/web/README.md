# @sigil/web

Next.js 15 dashboard for Sigil — landing page + shareable audit reports.

The audit logic lives in [`@sigil/cli`](../cli) (the npm package). This
app only renders reports submitted via `--share` (or pasted as JSON).

## Local development

```bash
pnpm install        # from repo root
pnpm web            # → http://localhost:3000
```

Without environment variables, the share API uses a local file backend
under `~/.sigil/reports/`. That's fine for local dev; production needs
[Vercel KV](#vercel-kv-setup) to handle serverless cold starts.

## Deploy to Vercel

1. Connect the GitHub repo `deranalabs/sigil-audit` to Vercel.
2. In project settings:
   - **Root Directory**: `packages/web`
   - Framework Preset, Build Command, Install Command — leave default
     (Next.js + `next build` + `pnpm install`).
3. Add **Vercel KV** (or any Upstash Redis) under Storage → Create.
   Vercel will set `KV_REST_API_URL` + `KV_REST_API_TOKEN` automatically.
   The store auto-detects these env vars and switches from
   `FileReportStore` → `KvReportStore` at runtime.
4. Click Deploy.

That's it. No `vercel.json` needed — the framework auto-detection plus
the `Root Directory` setting is enough.

## Environment variables

| Name | When | What |
|---|---|---|
| `KV_REST_API_URL`        | production | Vercel KV REST endpoint (auto-set) |
| `KV_REST_API_TOKEN`      | production | Vercel KV write token (auto-set) |
| `SIGIL_REPORTS_DIR`      | optional   | Override local file store dir (dev only) |

If neither KV var is set, the file backend is used. This is intended
for local dev; serverless platforms with read-only filesystems will
silently lose reports.

## Routes

| Route | Method | Purpose |
|---|---|---|
| `/`              | GET  | Landing page |
| `/r/[id]`        | GET  | Render a stored report |
| `/api/reports`   | POST | Upload an `AuditReport` (body: `{report}`) |
| `/api/reports/[id]` | GET | Fetch the raw report JSON |

## What's NOT auth'd

Anyone with the URL can read the report. That's intentional — the URL
*is* the capability. Reports auto-expire after 90 days.

Don't paste contracts you can't share publicly.
