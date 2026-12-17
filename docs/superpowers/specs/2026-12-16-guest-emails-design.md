# Guest emails — design

## Why
Restaurants on Restura should email their guests automatically when something happens to an order or booking.
The aim is fewer "where's my order?" calls, fewer no-shows, more reviews, and a more polished feel than other platforms.
It must cost as close to nothing as possible while there are only a few restaurants.

## Goals
- Automatic emails to guests for order and booking events, branded with the restaurant's name, logo and colour.
- Each owner can switch each email on or off, preview it and send a test to themselves.
- A record of every email: sent, failed or skipped.
- Free on Resend's free plan (3,000 a month, 100 a day). Moving to Amazon SES later means changing one file.

## Non-goals
- Owners writing their own emails to customers (newsletters, promotions). This is a separate, bigger feature for later.
- Sending from each restaurant's own domain. Emails come from one Restura address, and replies go to the restaurant.
- Text messages (SMS).

## Anti-goals (failure even if it "works")
- An email problem blocks or slows down placing an order, a booking or a status change.
- A guest gets the same email twice, or gets emails while sitting at the table.
- The free allowance is wasted on emails nobody needs.

## Approaches considered
- **Resend now, switch to Amazon SES later (picked).** Resend is free up to 3,000 a month and set up in about 15 minutes. SES costs about $0.10–0.16 per 1,000 at scale.
- **Amazon SES from day one.** Cheapest long term, but about an hour of setup plus a 1–2 day approval wait before it can send to real guests.
- **Resend's paid plan.** $20 a month from the first day, which isn't needed yet.

## What gets sent

| Email | When | Skipped when |
|---|---|---|
| Order received | An order is created. Includes the receipt and a "Track your order" link (`/restaurant/<id>/track?code=<orderNumber>`). | The order was placed from a table (it has a `tableId`) |
| Order ready | The status becomes READY | It's not a TAKEAWAY order |
| Order cancelled | The status becomes CANCELLED, by hand or automatically | It was placed from a table |
| Booking request received | A booking is created as PENDING | — |
| Booking confirmed | The status becomes CONFIRMED. A calendar (.ics) file is attached. | — |
| Booking cancelled | The status becomes CANCELLED | — |
| Booking reminder | A daily job emails "See you tomorrow" | The booking was made less than 24 hours before its date, or isn't CONFIRMED |
| How was it? | An order is DELIVERED (not from a table) or a booking is COMPLETED. Links to `/restaurant/<id>/review`. | This guest got one from this restaurant in the last 30 days, or opted out |
| Owner: new booking request | A booking is created as PENDING | The owner switched it off (it's on by default, since requests need action) |

No email goes out when an order is CONFIRMED or PREPARING, and none to the owner for each new order. The dashboard's sound alert already covers that.

The owner's daily summary was proposed earlier and is left out for now.

**Change from the earlier proposal:** the reminder goes out the day before, not on the morning of the booking. Vercel's free plan runs a scheduled job only once a day. Restaurants are in different time zones, so one daily run can't hit "morning" everywhere. It can reliably catch "tomorrow".

## The rules that matter
- **Never blocks:** every send is wrapped so a failure is recorded and nothing is thrown. The order or booking change still succeeds.
- **No duplicates:** each email gets a unique key, such as `order-received:<orderId>`, stored in the record table. A second attempt with the same key does nothing.
- **Retries:** failed emails are retried by the daily job, at most 3 attempts in total.
- **Replies go to the restaurant:** the reply-to address is the restaurant's email. The sender name is "<Restaurant name> via Restura".
- **Opting out:** "How was it?" emails have an unsubscribe link, because they're the closest thing here to a promotional email. The opt-out is stored per guest email and restaurant. Emails about the guest's own order or booking never have one.
- **Owner switches:** each email type can be turned off per restaurant. Everything is on by default.
- **Time zone:** each restaurant stores its time zone, filled in automatically from the owner's browser. Without one, UTC is used. The reminder job uses it to work out "tomorrow".

## How it's built (calls made)
- **No email library:** one small file (`lib/email/send.ts`) calls Resend's web API directly. Switching to SES later means replacing this file only.
- **Templates are plain functions** that turn order or booking data into the subject, HTML and plain text. They share one branded layout: logo, name, theme colour, footer with address and phone. These functions are pure and tested with `node --test`.
- **Hooks:** order creation and the order status update in `services/order.service.ts`, including the automatic rules; booking creation and the booking status update in `services/booking.service.ts`, including no-show marking. Each hook calls one function, `sendGuestEmail(kind, target)`.
- **Database changes:**
  - a new table, `EmailLog`: id, businessId, kind, to, dedupeKey (unique), status (SENT/FAILED/SKIPPED), attempts, error, createdAt;
  - a new table, `EmailOptOut`: businessId and email, unique together;
  - two new `Business` fields: `emailsOff String[]` (the switched-off types) and `timeZone String?`.
- **Daily job:** one Vercel scheduled job (`/api/cron/emails`, once a day, guarded by `CRON_SECRET`). It sends tomorrow's reminders and retries failures.
- **Dashboard:** a new **Settings → Emails** page with a switch per email, "Preview" and "Send me a test", and the last 50 sends with their status.
- **Settings the owner of Restura adds** (never handled by Claude):
  - `RESEND_API_KEY`;
  - `EMAIL_FROM`: an address on a domain verified in Resend;
  - `CRON_SECRET`;
  - `NEXT_PUBLIC_APP_URL`, used for the links in emails.

## Left to the builder
- Exact wording and layout of each email, following the storefront's tone.
- Making the email layout render well in Gmail and Outlook: tables and inline styles, no web fonts.
- How the Emails settings page looks, following the Settings rules already in place.

## Testing
- **Template and rule tests:** which emails are skipped, the duplicate keys, the "tomorrow" calculation with a time zone, and the calendar file.
- **Real sends only to the owner's own address,** using "Send me a test" and a throwaway "Zz" order. Never to real guests' addresses.
- **The database change is applied only after the owner says yes.**
