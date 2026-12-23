# Cobba Bot

Mobilisation software. While `NEXT_PUBLIC_COMING_SOON` is unset, or set to anything other than `false`, the public site shows the Coming Soon waitlist page. Set it to `false` and rebuild to show the full marketing site. The workspace, sign-in, candidate links, referee links and API routes stay open. The workspace is an empty multi-tenant platform: a company adds its own clients, sites, job roles, templates and people. Nothing in this repository is a real customer.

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

Creating an account makes an empty company and an owner. Team accounts need an authenticator before the workspace opens. Candidates can use an email link. Text-message codes stay off until `KUDOSITY_API_KEY`, `KUDOSITY_API_SECRET`, `KUDOSITY_SENDER`, and the service role key are set.

Sessions end after 30 idle minutes, or 12 hours, whichever comes first.

## What stays off until you add keys

- Email waits in the Sydney queue unless `SMTP_HOST` points at a mail server you choose.
- Text messages wait until `KUDOSITY_API_KEY`, `KUDOSITY_API_SECRET` and `KUDOSITY_SENDER` are set. When all three are present, sends go live through Kudosity at `https://api.transmitsms.com/send-sms.json`.
- Candidate replies to the dedicated Cobba Bot number arrive at `/api/webhooks/kudosity` and show on that mobilisation in the desk. A copy goes to `COBBA_INBOUND_SMS_CC_EMAIL`, or to `hello@cobbabot.com.au` when that value is blank. The copy waits until SMTP or Resend is connected. The webhook still accepts the reply.
- Deploy builds one form for that person: the general mobilisation form, plus only the extra items on that client's template. The text and email link opens that form. Finished answers and photos are named, ticked and packed. Edit the general form in Setup. It ships with no client names and no answers.
- Deploy on a person starts the mobilisation bot straight away. Pause holds it and keeps every step. Archive sets it aside and keeps the history. Nudges run from 7am to 7pm Perth time, three times, then a person is flagged. While the desk is open it keeps ticking. The closed-desk check runs once a day at 9am Perth. The pack is built at 100 percent. It is emailed when mail is connected. Until text, email or e-sign is connected, each would-be send is written on the timeline and the mobilisation keeps moving.
- Grok writes the candidate texts when it answers. If it does not, Cobba Bot sends a fixed line and the mobilisation keeps moving. Sections run in order. A viewed item with work still outstanding is chased after four hours, up to three times, then flagged. On Vercel the Grok call goes through the AI Gateway as `spacexai/grok-4.20-non-reasoning`, using the deployment sign-in. `XAI_API_KEY` sends the same request straight to `https://api.x.ai/v1/responses` as `grok-4.7`. Ask COBBA and CV reading use the same two paths. The call leaves Australia. Names, phone numbers, email addresses and files stay out of the mobilisation texts. The 7am to 7pm window stays in the engine. The closed-desk check runs once a day at 9am Perth. The desk timeline shows each automatic step.
- Files and pack downloads wait until the service role key is set. The bucket is private. Download links last 60 seconds.
- Document checks stay off unless `XAI_DOCUMENT_CHECKS=on`. When they are on, the stored preview is checked through the same Grok path as the mobilisation engine. That sends the image outside Australia. A flagged image marks the item as needing a person.
- Card checkout stays off until the Stripe keys and price ids are set. Stripe processes the payment outside Australia.
- E-sign stays off until the DocuSign values are set. It sends the name, email and note outside Australia.

Medical and background items only record a request or a result inside Cobba Bot. They do not call another service.
