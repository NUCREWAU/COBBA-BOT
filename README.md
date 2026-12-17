# COBBA BOT

Mobilisation tracker for labour-hire firms. This repository is the foundation: marketing home, sign-in, a 33-candidate board, checklist scoring, and the database the live workspace will use.

No real candidate data belongs in this repo. The people in `src/lib/sample/workspace.ts` and `supabase/seed.sql` are invented. Demo clients are Client A, Client B and so on. The sample pack inbox is `hello@cobbabot.com.au`.

## Run it without Supabase

```bash
npm install
npm test
npm run dev
```

With the placeholders in `.env.example`, `/` is the marketing home and `/app/mobilisation` shows the fictional board. `/sign-in` explains that and links into the sample. Nothing emails anyone.

## Supabase, Sydney

1. Create a Supabase project in the Sydney region.
2. Copy `.env.example` to `.env.local` and fill `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Apply `supabase/migrations/20261216140000_init.sql`, then `supabase/seed.sql`.
4. Add a user in Authentication. The `handle_new_user` trigger attaches them to the demo tenant as staff.
5. Restart the app. `/app` then requires that email and password. There is no second factor in this build.

`npm run generate` rewrites the migration and seed from the checklist catalog and the fictional workspace. `npm test` checks the TypeScript scorer against that SQL on PGlite, including the pack queue.

Regenerate the seed if the frozen as-of date (`2026-12-16`, Australia/Perth) is no longer useful for DOT and last-call checks. The no-Supabase preview rebuilds those dates from today.

## Vercel

`vercel.json` pins functions to `syd1`. Set the same env vars in the project. Leave `XAI_API_KEY` empty until Grok should run. `/api/assist` reads the key and does not call the model when it is missing. It does not call the model in this foundation even when the key is set.

## Mobe Pack

`candidates.pack_sent_at` and `pack_send_log` are in the migration. An update that takes `red_count` from above zero to zero, while `pack_sent_at` is still null, inserts one `queued` row aimed at the tenant `pack_destination_email`. The database does not send mail. The row’s detail says to `POST /api/mobe-pack/{id}`.

That route is a stub. It returns 501, `sent: false`, and the TODOs: build the PDF from the client checklist and stored documents, email `pack_destination_email`, then set `mobilisation_pack_sent` to `YES` and `pack_sent_at`. The detail page shows a disabled **Build Mobe Pack** button.

## What is still ahead

A real Supabase project, stored headshots, two-factor sign-in, a live Grok call, the pack PDF and the email send, and the official partner PNG logos.
