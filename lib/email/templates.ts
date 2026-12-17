// Branded guest emails: subject, HTML and plain text. Pure (no imports) so it runs under node --test.
// HTML is table-based with inline styles so it renders in Gmail and Outlook.

/** One solid colour per storefront palette (its primary), since email can't use CSS variables. */
export const BRAND_COLORS: Record<string, string> = {
  tomato: "#B3281E",
  olive: "#425C23",
  harbour: "#124D91",
  plum: "#8C2157",
  noir: "#1C1C1C",
};

export type Brand = {
  name: string;
  logo: string | null;
  address: string | null;
  phone: string | null;
  color: string;
  siteUrl: string;
  businessId: string;
};

export type OrderView = {
  type: "order";
  orderNumber: string;
  customerName: string;
  orderType: string;
  items: { title: string; qty: number; price: number }[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  status: string;
  unsubscribeUrl?: string;
  /** The order's single deal discount, if any. */
  discount?: number;
  discountLabel?: string | null;
  /** A one-time code for the next order, in "How was it?" emails. expires: yyyy-mm-dd. */
  comeBack?: { code: string; text: string; expires: string };
  /** Cancelled after paying online: the payment went back to the guest's card. */
  refunded?: boolean;
};

/** Club emails: a sign-in code, or a reward with its personal code (expires yyyy-mm-dd). */
export type ClubView = {
  type: "club";
  customerName: string;
  code?: string;
  reward?: { code: string; text: string; expires: string; why: string };
  unsubscribeUrl?: string;
};

/** An invite to join a restaurant's team in the dashboard. */
export type StaffInviteView = {
  type: "staff-invite";
  customerName: string;
  roleName: string;
  link: string;
  inviterName: string;
};

export type BookingView = {
  type: "booking";
  bookingNumber: string;
  customerName: string;
  date: string; // yyyy-mm-dd
  startTime: string; // HH:MM
  endTime: string;
  guests: number;
  specialRequests?: string | null;
  unsubscribeUrl?: string;
};

const esc = (s: string | number | null | undefined) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const money = (n: number) => `$${n.toFixed(2)}`;
const first = (name: string) => name.trim().split(/\s+/)[0] || "there";
const shortCode = (n: string) => n.split("-").pop() ?? n;
const pretty = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
const longDate = (ymd: string) =>
  new Date(`${ymd}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

type Block = { heading: string; lines: string[]; table?: string; button?: { label: string; href: string }; note?: string };
type Rendered = { subject: string; html: string; text: string };

function layout(brand: Brand, b: Block, unsubscribeUrl?: string): Rendered["html"] {
  const header = brand.logo
    ? `<img src="${esc(brand.logo)}" alt="${esc(brand.name)}" width="56" height="56" style="display:block;border-radius:12px;margin:0 auto 8px" />
       <div style="font-size:16px;font-weight:600;color:#111">${esc(brand.name)}</div>`
    : `<div style="font-size:22px;font-weight:700;color:${brand.color}">${esc(brand.name)}</div>`;
  const button = b.button
    ? `<tr><td style="padding:8px 0 4px"><a href="${esc(b.button.href)}" style="display:inline-block;background:${brand.color};color:#fff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px">${esc(b.button.label)}</a></td></tr>`
    : "";
  const contact = [brand.address, brand.phone].filter(Boolean).map(esc).join(" · ");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#f4f4f5;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#111">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td style="height:6px;background:${brand.color}"></td></tr>
<tr><td align="center" style="padding:28px 28px 8px">${header}</td></tr>
<tr><td style="padding:8px 28px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:22px;font-weight:700;padding:8px 0 12px">${esc(b.heading)}</td></tr>
${b.lines.map((l) => `<tr><td style="font-size:15px;line-height:1.55;padding:0 0 10px;color:#333">${l}</td></tr>`).join("")}
${b.table ? `<tr><td style="padding:8px 0 14px">${b.table}</td></tr>` : ""}
${button}
${b.note ? `<tr><td style="font-size:13px;color:#666;padding:14px 0 0">${b.note}</td></tr>` : ""}
</table></td></tr>
<tr><td style="padding:18px 28px;background:#fafafa;font-size:12px;line-height:1.6;color:#777;border-top:1px solid #eee">
<strong style="color:#444">${esc(brand.name)}</strong>${contact ? `<br>${contact}` : ""}<br>Reply to this email to reach ${esc(brand.name)}.
${unsubscribeUrl ? `<br><a href="${esc(unsubscribeUrl)}" style="color:#777">Unsubscribe from these emails</a>` : ""}
</td></tr></table></td></tr></table></body></html>`;
}

function receiptTable(o: OrderView) {
  const row = (l: string, r: string, bold = false) =>
    `<tr><td style="padding:6px 0;font-size:14px;${bold ? "font-weight:700;" : "color:#444;"}">${l}</td><td align="right" style="padding:6px 0;font-size:14px;${bold ? "font-weight:700;" : "color:#444;"}">${r}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px dashed #ddd;border-bottom:1px dashed #ddd">
${o.items.map((i) => row(`${i.qty} × ${esc(i.title)}`, money(i.qty * i.price))).join("")}
${o.deliveryCharge ? row("Delivery", money(o.deliveryCharge)) : ""}
${o.discount ? row(`Discount${o.discountLabel ? ` (${esc(o.discountLabel)})` : ""}`, `−${money(o.discount)}`) : ""}
${row("Total", money(o.total), true)}</table>`;
}

function bookingTable(b: BookingView) {
  const row = (l: string, r: string) =>
    `<tr><td style="padding:6px 0;font-size:14px;color:#666">${l}</td><td align="right" style="padding:6px 0;font-size:14px;font-weight:600">${r}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px dashed #ddd;border-bottom:1px dashed #ddd">
${row("Date", esc(longDate(b.date)))}${row("Time", `${pretty(b.startTime)} – ${pretty(b.endTime)}`)}${row("Guests", String(b.guests))}${row("Ref", esc(b.bookingNumber))}
</table>`;
}

function textOf(b: Block, brand: Brand, extra: string[] = []) {
  const strip = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  return [b.heading, "", ...b.lines.map(strip), ...extra, b.button ? `${b.button.label}: ${b.button.href}` : "", "", `— ${brand.name}`, [brand.address, brand.phone].filter(Boolean).join(" · ")]
    .filter((l) => l !== undefined)
    .join("\n");
}

const WHY: Record<string, string> = {
  LOYALTY: "You've filled your loyalty card — thank you for coming back.",
  WELCOME: "Welcome to the club! Here's a little something for your next order.",
  BIRTHDAY: "Happy birthday from all of us! Here's a treat on us.",
};

export function renderEmail(kind: string, brand: Brand, data: OrderView | BookingView | ClubView | StaffInviteView): Rendered {
  const site = brand.siteUrl.replace(/\/$/, "");
  const reviewUrl = `${site}/restaurant/${brand.businessId}/review`;
  const hi = `Hi ${esc(first(data.customerName))},`;
  let subject = "";
  let block: Block;
  let extraText: string[] = [];
  let unsubscribe: string | undefined;

  if (data.type === "staff-invite") {
    subject = `Join ${brand.name} on Restura`;
    block = {
      heading: `You're invited to ${esc(brand.name)}`,
      lines: [
        "Hi there,",
        `${esc(data.inviterName)} added you to the ${esc(brand.name)} team on Restura as <strong>${esc(data.roleName)}</strong>.`,
        "Sign in or create an account with this email address to join. The link works for 7 days.",
      ],
      button: { label: "Join the team", href: data.link },
      note: "If you weren't expecting this, you can ignore this email.",
    };
  } else if (data.type === "club") {
    const clubUrl = `${site}/restaurant/${brand.businessId}/club`;
    if (kind === "club-code") {
      subject = `${data.code} is your ${brand.name} sign-in code`;
      block = {
        heading: "Your sign-in code",
        lines: [
          `Enter this code to sign in to the ${esc(brand.name)} club:`,
          `<span style="font-family:monospace;font-size:30px;font-weight:700;letter-spacing:6px">${esc(data.code)}</span>`,
          "It works for 10 minutes. If you didn't ask for it, you can ignore this email.",
        ],
      };
      extraText = [`Code: ${data.code}`];
    } else {
      const r = data.reward!;
      subject = `Your reward at ${brand.name} is ready`;
      unsubscribe = data.unsubscribeUrl;
      block = {
        heading: "Your reward is ready",
        lines: [
          data.customerName.trim() ? hi : "Hi there,",
          esc(WHY[r.why] ?? "Here's a reward for your next order."),
          `It's <strong>${esc(r.text)}</strong>. Use code <strong style="font-family:monospace;letter-spacing:1px">${esc(r.code)}</strong> at checkout before ${esc(longDate(r.expires))}. It works with this email address.`,
        ],
        button: { label: "Order now", href: `${site}/restaurant/${brand.businessId}/order` },
        note: `See your stamps and rewards any time in <a href="${esc(clubUrl)}" style="color:#666">your club page</a>.`,
      };
      extraText = [`Your code: ${r.code} (${r.text}, until ${longDate(r.expires)})`, `Your club page: ${clubUrl}`];
    }
  } else if (data.type === "order") {
    const code = shortCode(data.orderNumber);
    const itemsText = [
      ...data.items.map((i) => `${i.qty} x ${i.title}  ${money(i.qty * i.price)}`),
      ...(data.discount ? [`Discount${data.discountLabel ? ` (${data.discountLabel})` : ""} −${money(data.discount)}`] : []),
      `Total ${money(data.total)}`,
    ];
    switch (kind) {
      case "order-received":
        subject = `Order received — ${brand.name} #${code}`;
        block = {
          heading: "We've got your order",
          lines: [hi, `Thanks for ordering from ${esc(brand.name)}. Order <strong>#${esc(code)}</strong> is in, and we'll let you know when it's ready.`],
          table: receiptTable(data),
          button: { label: "Track your order", href: `${site}/restaurant/${brand.businessId}/track?code=${encodeURIComponent(data.orderNumber)}` },
        };
        extraText = itemsText;
        break;
      case "order-ready":
        subject = "Your order is ready for pickup";
        block = { heading: "Your order is ready", lines: [hi, `Order <strong>#${esc(code)}</strong> is ready to collect from ${esc(brand.name)}. See you soon!`] };
        break;
      case "order-cancelled":
        subject = "Your order was cancelled";
        block = {
          heading: "Your order was cancelled",
          lines: [
            hi,
            `Sorry — order <strong>#${esc(code)}</strong> from ${esc(brand.name)} was cancelled.` +
              (data.refunded
                ? ` Your payment of ${money(data.total)} has been refunded. It can take 5–10 business days to show on your statement.`
                : " If you've paid, you won't be charged for it."),
            "Reply to this email if you have any questions.",
          ],
        };
        break;
      default:
        subject = `How was ${brand.name}?`;
        unsubscribe = data.unsubscribeUrl;
        block = {
          heading: `How was ${brand.name}?`,
          lines: [
            hi,
            "Thanks for ordering with us. If you have a minute, we'd love to hear how it was — it really helps a small restaurant.",
            ...(data.comeBack
              ? [`As a thank-you, here's <strong>${esc(data.comeBack.text)}</strong>: use code <strong style="font-family:monospace;letter-spacing:1px">${esc(data.comeBack.code)}</strong> at checkout before ${esc(longDate(data.comeBack.expires))}. It works with this email address.`]
              : []),
          ],
          button: { label: "Leave a review", href: reviewUrl },
        };
        if (data.comeBack) extraText = [`Your code: ${data.comeBack.code} (${data.comeBack.text}, until ${longDate(data.comeBack.expires)})`];
    }
  } else {
    const when = `${longDate(data.date)} at ${pretty(data.startTime)}`;
    const party = `${data.guests} ${data.guests === 1 ? "guest" : "guests"}`;
    switch (kind) {
      case "booking-received":
        subject = "We've got your booking request";
        block = {
          heading: "Booking request received",
          lines: [hi, `Thanks! We've got your request for <strong>${esc(party)}</strong> on <strong>${esc(when)}</strong>. We'll email you as soon as it's confirmed.`],
          table: bookingTable(data),
        };
        break;
      case "booking-confirmed":
        subject = `You're booked — ${longDate(data.date)} at ${pretty(data.startTime)}`;
        block = {
          heading: "You're booked!",
          lines: [hi, `Your table for <strong>${esc(party)}</strong> at ${esc(brand.name)} is confirmed.`],
          table: bookingTable(data),
          note: "A calendar invite is attached. Need to change plans? Just reply to this email.",
        };
        break;
      case "booking-cancelled":
        subject = "Your booking was cancelled";
        block = {
          heading: "Your booking was cancelled",
          lines: [hi, `Sorry — your booking for ${esc(party)} on ${esc(when)} at ${esc(brand.name)} has been cancelled.`, "Reply to this email if you'd like to find another time."],
        };
        break;
      case "booking-reminder":
        subject = `See you tomorrow at ${pretty(data.startTime)}`;
        block = {
          heading: "See you tomorrow",
          lines: [hi, `Just a reminder of your table for <strong>${esc(party)}</strong> at ${esc(brand.name)} tomorrow at <strong>${esc(pretty(data.startTime))}</strong>.`, "Can't make it? Please reply to let us know, so we can give the table to someone else."],
          table: bookingTable(data),
        };
        break;
      case "owner-booking-request":
        subject = `New booking request — ${data.customerName}, ${party}`;
        block = {
          heading: "New booking request",
          lines: [
            `<strong>${esc(data.customerName)}</strong> asked for a table for ${esc(party)} on ${esc(when)}.`,
            ...(data.specialRequests ? [`Note: “${esc(data.specialRequests)}”`] : []),
            "Confirm or decline it from your Restura dashboard.",
          ],
          table: bookingTable(data),
        };
        break;
      default:
        subject = `How was ${brand.name}?`;
        unsubscribe = data.unsubscribeUrl;
        block = {
          heading: `How was ${brand.name}?`,
          lines: [hi, "Thanks for dining with us. If you have a minute, we'd love to hear how it was — it really helps a small restaurant."],
          button: { label: "Leave a review", href: reviewUrl },
        };
    }
  }

  const text = textOf(block, brand, extraText) + (unsubscribe ? `\n\nUnsubscribe from these emails: ${unsubscribe}` : "");
  return { subject, html: layout(brand, block, unsubscribe), text };
}
