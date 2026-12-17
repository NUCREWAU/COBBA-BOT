# Cobba Bot

Mobilisation software. The marketing site takes trial and demo enquiries. The workspace is an empty multi-tenant platform: a company adds its own clients, sites, job roles, templates and people. Nothing in this repository is a real customer.

Data lives in the Sydney Supabase project. Vercel functions are pinned to `syd1`.

## Run it

```bash
npm install
npm test
npm run dev
```

Copy `.env.example` to `.env.local` and set the public Supabase URL and anon key. Leave every secret blank until that connection is deliberately switched on.

`npm test` checks that one company cannot read another company's clients, checklist or mobilisation. It does not call an outside service.

## Accounts

Creating an account makes an empty company and an owner. Team accounts need an authenticator before the workspace opens. Candidates can use an email link. Text-message codes stay off until the Kudosity key, the registered sender, and the service role key are set.

Sessions end after 30 idle minutes, or 12 hours, whichever comes first.

## What stays off until you add keys

- Email waits in the Sydney queue unless `SMTP_HOST` points at a mail server you choose.
- Text messages wait until `KUDOSITY_API_KEY` and `KUDOSITY_SENDER` are set. Sends go through Kudosity.
- Deploy on a person starts the mobilisation bot straight away. Pause holds it and keeps every step. Archive sets it aside and keeps the history. Nudges run from 7am to 7pm Perth time, three times, then a person is flagged. While the desk is open it keeps ticking. The closed-desk check runs once a day at 9am Perth. The pack is built at 100 percent and emailed when mail is connected.
- Grok writes every candidate text and every nudge. On Vercel that call goes through the AI Gateway as `spacexai/grok-4.20-non-reasoning`, using the deployment sign-in. `XAI_API_KEY` sends the same request straight to `https://api.x.ai/v1/responses` as `grok-4.7`. If Grok does not answer, nothing is sent. The call leaves Australia. Names, phone numbers, email addresses and files stay out of it. The 7am to 7pm window, the three nudges and the human flag stay in the engine.
- Files and pack downloads wait until the service role key is set. The bucket is private. Download links last 60 seconds.
- Document checks stay off unless `XAI_DOCUMENT_CHECKS=on`. That sends the image outside Australia.
- Card checkout stays off until the Stripe keys and price ids are set. Stripe processes the payment outside Australia.
- E-sign stays off until the DocuSign values are set. It sends the name, email and note outside Australia.

Medical and background items only record a request or a result inside Cobba Bot. They do not call another service.
