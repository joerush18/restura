// The only file that talks to the email service.
// shortcut: Resend only; swap this file for SES at ~3k emails/month

export type OutgoingEmail = {
  to: string;
  from: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: string }[]; // content is plain text; encoded here
};

export type SendResult = { ok: true; id: string } | { ok: false; error: string; retry: boolean };

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/** "Joey's Kitchen via Restura" <orders@…>, using the address in EMAIL_FROM. */
export function fromFor(restaurantName: string): string {
  const raw = process.env.EMAIL_FROM ?? "";
  const address = raw.match(/<([^>]+)>/)?.[1] ?? raw.trim();
  const name = `${restaurantName || "Restura"} via Restura`.replace(/["<>]/g, "");
  return `"${name}" <${address}>`;
}

export async function sendViaProvider(msg: OutgoingEmail): Promise<SendResult> {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: msg.from,
        to: [msg.to],
        reply_to: msg.replyTo || undefined,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        attachments: msg.attachments?.map((a) => ({ filename: a.filename, content: Buffer.from(a.content).toString("base64") })),
      }),
      signal: AbortSignal.timeout(4_000), // a guest may be waiting on this; a timeout is retried later
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (res.ok && body.id) return { ok: true, id: body.id };
    return { ok: false, error: `${res.status} ${body.message ?? res.statusText}`.slice(0, 300), retry: res.status === 429 || res.status >= 500 };
  } catch (e) {
    return { ok: false, error: (e as Error).message.slice(0, 300), retry: true };
  }
}
