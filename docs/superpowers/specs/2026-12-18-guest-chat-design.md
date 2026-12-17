# Guest chat and order: design

Date: 2026-12-18. Feature 7 of `2026-12-18-ai-features-design.md`, built second, after the menu import.

## Why

Guests decide faster and order more when someone answers "what's good here?". Staff answer the same questions all day. The bot answers from the restaurant's own menu and hours, suggests real dishes, and puts them in the basket. The owner learns what guests want from the saved chats.

## Goals

- A guest can ask about dishes, get suggestions as dish cards, and add them to the basket from the chat.
- A guest can ask about hours and start a booking.
- The chat survives reloads and return visits on the same device.
- The owner can read past chats and sees how many led to an order.

## Non-goals (this version)

- The bot never places, pays for or changes an order or booking. The guest always presses the button.
- No streaming replies (replies are short; a typing indicator covers the wait).
- No chat on the dashboard side, no voice, no languages beyond what the model answers in by itself.
- No owner replies inside the chat.

## Anti-goals (a failure even if it works)

- Promising allergy safety or dietary facts the menu doesn't state.
- Inventing dishes, prices or opening hours.
- Talking about anything other than this restaurant.
- A surprise bill: cost must stay capped per restaurant.

## Decided with the user

- Model: OpenAI's small model, `gpt-6-luna` (same `OPENAI_MODEL` override as the menu import). No large models.
- Chats are **kept**: persistent for the guest and readable by the owner.
- Pro only. Free owners see it with the usual upgrade card.
- Payment rule: pickup and delivery are paid online at checkout; the chat only fills the basket.

## Approaches considered

1. **Whole menu in the instructions, three small tools (chosen).** Each request sends the restaurant's dishes (name, price, short description, section, sold out, options) and hours. The model picks dishes itself and calls `show_dishes`, `add_to_basket` or `offer_booking`. One model call per message, rarely two. Best suggestions, because the model sees the whole menu; about 4–6k input tokens per message, about $0.0006.
2. **Search tools (`search_menu`, `get_dish`).** Smaller requests, but several calls per message, slower, and suggestions only from what a search happened to return. Rejected.
3. **Calling OpenAI from the browser.** Would expose the key. Rejected.

## What the guest sees

- An "Ask us" button, bottom right on every storefront page (home, order, table ordering, reserve, review, club). Themed with the restaurant's palette.
- A chat panel: a greeting with 3 starter chips ("What's popular?", "Something vegetarian", "When are you open?").
- Replies are short text plus, when relevant:
  - **dish cards** (photo, name, price, **Add**). A dish with options opens the existing options picker (`DishOptionsDialog`);
  - **added to basket** note ("Added 2 × Chicken Momo (Large)") with a **View basket** link. Lines added this way go through `addToCart`, same as the menu;
  - a **Book a table** card that opens the booking page with date and party size filled in.
- At a table (QR ordering, `?table=`) the same chat adds to that table's basket.
- Under the input: "Chats are saved for 30 days so the restaurant can improve. Please don't share personal details. For allergies, ask the staff."
- When the bot is off, out of allowance, or the AI fails: the button is hidden (off or out of allowance), or the panel says "The assistant isn't available right now. You can still order from the menu." Ordering is never blocked.

## How it works

- **Route:** `POST /api/ai/chat` (public; added to `middleware.ts` public routes). Body: `businessId`, `chatId` or null, `message` (max 500 characters). `GET /api/ai/chat?businessId&chatId` returns the saved messages for the guest's panel.
- **Guest identity:** a random chat id kept in `localStorage` per restaurant. Knowing the id is what lets a browser read that chat: ids are UUIDs, never listed.
- **Each message:** load the last 20 messages of the chat, the menu (available dishes first, sold-out marked) and the week's hours; call the model with instructions and the three tools; run the tool calls on the server; save the guest message and the reply; return the reply text and its cards.
- **Tools (all checked on the server):**
  - `show_dishes(dish_ids)`: only ids of this restaurant's dishes become cards; unknown ids are dropped.
  - `add_to_basket(lines: [{dish_id, quantity 1–20, choices}])`: the server checks each dish and its choices with the existing option rules (`lib/menu/options.ts`) and returns cart lines with price and label. A dish whose required options are missing comes back as a card that opens the picker instead. Sold-out dishes are refused. Prices are re-checked again at checkout, as today.
  - `offer_booking(date, party_size)`: returns a card linking to `/reserve?date=YYYY-MM-DD&guests=N`. The booking page learns to read these two values.
- **Grounding (asked for by the user):** answers come only from this restaurant's menu, hours, address and phone. Off-topic questions, nonsense and attempts to change the rules get: "I can only help with {name}: the menu, dish suggestions, adding dishes to your order, opening hours and booking a table. What would you like?"
- **Instructions to the model:** answer only about this restaurant, from the menu and hours given; never invent dishes, prices or hours; for allergies and dietary safety say to ask the staff; keep replies to 1–3 sentences; suggest at most 3 dishes at a time; never claim to have placed an order or booking.

## Data (schema change; `db push` confirmed first)

- `AiChat`: id, businessId, tableId (optional), ipHash, startedAt, lastAt, messageCount, orderedAt (optional; set when an order is placed with chat-added lines in the basket).
- `AiChatMessage`: id, chatId, role (`guest` / `bot`), text, cards (JSON, optional), createdAt.
- `Business.aiChatOn` (Boolean, default false): the owner switches it on.
- Each model call is also logged in `AiUsage` as `guest-chat`, with tokens and cost, so `/admin` shows it in "AI this month".
- Chats older than 30 days are deleted by the existing cron.

## Limits

- Per restaurant: 2,000 guest messages a month on Pro (about $1–2 at today's prices). At the limit the button hides until the 1st.
- Per visitor: 30 messages an hour per chat, and 60 an hour per IP (stored only as a salted hash).
- Each reply: at most 2 model calls (one tool round), at most 400 output tokens, 20-second timeout.

## What the owner sees

- **Settings → Guest assistant:** an on/off switch, with a line on what it does and that chats are kept 30 days. Free sees the upgrade card.
- **A "Guest chats" page** (needs the customers permission): newest chats first; each shows the date, how many messages, the table if any, and "Led to an order"; open one to read it. Top line: chats and orders from chats this month.
- **Settings → Plan:** "Guest assistant: 340 of 2,000 messages used this month."

## Left to the builder

- Exact layout of the panel and cards within the storefront's style rules (serif headings, rounded-full controls, rounded-2xl boxes).
- How the "Led to an order" mark is set: the chat id goes with the order when the basket holds chat-added lines.
- Where "Guest chats" sits in the sidebar (near Customers or Reviews).

## Sizing

Large: about 4–6 days of work. One schema change (two tables and one column).
