# COBBA BOT

The product name is always COBBA BOT. Public pages never name a customer and never mention a form vendor.

Stack: Next.js App Router, TypeScript, Tailwind CSS v4, shadcn/ui, Motion, lucide-react, Supabase via `@supabase/ssr`. Functions are pinned to `syd1`. Checklist rules live in `src/lib/checklist` and are mirrored by `scripts/render-sql.ts`. Change the catalog, then run `npm run generate` and `npm test`.

Never commit real candidate names, phones, emails, documents, or CSV exports. Sample people stay fictional. Do not send email from the Mobe Pack stub.

Auth is email and password. Do not add a second factor unless the product decision changes. When Supabase env is missing or still the example placeholder, `/app` renders the sample workspace and the proxy does not redirect.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
