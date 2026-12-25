# Email/mailer audit (Stage 7U)

`src/lib/server/mailer.ts`: no mail library; Resend HTTP
API (`RESEND_API_KEY` + `EMAIL_FROM`) or generic webhook
(`EMAIL_WEBHOOK_URL` + optional token) via fetch.
`mailConfigured()` false when neither set; verification
only enforced when mail can be delivered. Dev fallback
logs the message (including action link) to server log —
documented in 5C; production must configure a transport
so links/secrets never sit in logs. Keys never logged;
error detail truncated to 200 chars.

Dictionary: `email.verify/reset/welcome/receipt` keys with
`{expiry_time}`, `{verification_link}`, `{reset_link}`
placeholders preserved (4D). Receipt is test-mode copy;
no live charge email exists. No real email sent in smoke.

Smoke (os): transport env cleared → mailConfigured false,
sendMail dev fallback resolves without throw/send.
