/**
 * Transactional email for authentication flows.
 *
 * No mail library is installed. Delivery uses `fetch` against whichever
 * transport the operator configures, so the app stays dependency-free and can
 * run on a free tier:
 *
 * - RESEND_API_KEY (+ EMAIL_FROM)  → Resend's HTTP API
 * - EMAIL_WEBHOOK_URL (+ optional EMAIL_WEBHOOK_TOKEN) → generic JSON webhook
 *
 * When neither is set, `mailConfigured()` is false and the message (including
 * the action link) is written to the server log instead. That keeps local
 * development and small self-hosted setups working, and it means verification
 * is only *enforced* when mail can actually be delivered.
 */

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
};

export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() || process.env.EMAIL_WEBHOOK_URL?.trim());
}

function fromAddress(): string {
  return process.env.EMAIL_FROM?.trim() || "DOCNYX <no-reply@localhost>";
}

export async function sendMail(message: MailMessage): Promise<void> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${resendKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress(),
        to: message.to,
        subject: message.subject,
        text: message.text,
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Resend rejected the message (${response.status}): ${detail.slice(0, 200)}`);
    }
    return;
  }

  const webhook = process.env.EMAIL_WEBHOOK_URL?.trim();
  if (webhook) {
    const response = await fetch(webhook, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(process.env.EMAIL_WEBHOOK_TOKEN?.trim()
          ? { authorization: `Bearer ${process.env.EMAIL_WEBHOOK_TOKEN.trim()}` }
          : {}),
      },
      body: JSON.stringify({ from: fromAddress(), ...message }),
    });
    if (!response.ok) {
      throw new Error(`Email webhook rejected the message (${response.status})`);
    }
    return;
  }

  console.info(
    `[mail] No transport configured. Message for ${message.to}: ${message.subject}\n${message.text}`,
  );
}
