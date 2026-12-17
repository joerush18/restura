// The one place that talks to the AI provider (OpenAI today). Swap this file to change provider.
import OpenAI, { APIUserAbortError } from "openai";
import { MENU_JSON_SCHEMA, parseAnswer, type MenuAnswer } from "@restura/lib/menu/import";
import type { MenuFile } from "@restura/lib/ai/files";

export type { MenuFile };

/** OpenAI's cheapest current model (image input, Structured Outputs); override with OPENAI_MODEL. */
export const AI_MODEL = process.env.OPENAI_MODEL || "gpt-6-luna";

export const aiEnabled = () => !!process.env.OPENAI_API_KEY;

let client: OpenAI | null = null;
const openai = () => (client ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY, maxRetries: 1 }));

export type AiUsage = { model: string; inputTokens: number; outputTokens: number };
export type MenuRead = { ok: true; answer: MenuAnswer; usage: AiUsage } | { ok: false; reason: "unreadable" | "timeout" | "failed"; usage: AiUsage | null };

const PROMPT = `Read this restaurant menu. List every dish under its section, in the order printed.
For each dish give the name and the description exactly as printed (empty if there is none) and the price as a number.
Leave the price null if you can't read it, and use null for "market price" or "ask staff". Never guess a price.
Return option groups only when the menu shows choices with prices or sizes (for example Regular / Large +4):
min 1 and max 1 when the guest must pick one, min 0 when the choice is optional; choice price is the extra on top of the dish price.
Don't invent dishes, descriptions or sections. If a page is blurry or cut off, say so in notes.
If these files are not a menu, return no categories.`;

const WRITE = `written_description: only when a dish has no printed description, write one sentence of 8 to 15 words
telling a guest what the dish is and how it is cooked or served, from common knowledge of the dish
(for example: momo are dumplings, chola is a chickpea curry, thukpa is a noodle soup, kothe momo are pan-fried).
Vary the wording from dish to dish. Don't repeat the dish name. No filler such as "a satisfying serving", "delicious",
"perfect for" or "classic". Never claim allergens, spice level or dietary labels (vegan, gluten-free, halal).
If you don't know what the dish is, leave it empty. Leave it empty when a description is printed.`;
const NO_WRITE = "written_description: always an empty string.";

const sameAs = (titles: string[]) =>
  titles.length
    ? `Dishes already on this restaurant's menu: ${JSON.stringify(titles)}.
same_as: if a printed dish is the same dish as one of those, give that name exactly as listed. Ignore spelling,
spacing and punctuation ("Chowmein" = "Chow mein", "Kothe" = "Kothey"), and words for the usual way it's served
("Veg Momo Steam" = "Veg Momo", since momo are steamed unless the name says otherwise). It is NOT the same dish
when the filling, main ingredient or cooking style differs (chicken vs veg, fried vs steamed, chowmein vs thukpa).
If unsure, or no listed dish matches, leave it empty.`
    : "same_as: always an empty string.";

/** Reads menu photos or a PDF into sections and dishes. Never throws. */
export async function readMenu(files: MenuFile[], signal: AbortSignal, opts: { writeDescriptions?: boolean; existingTitles?: string[] } = {}): Promise<MenuRead> {
  try {
    const res = await openai().responses.create(
      {
        model: AI_MODEL,
        max_output_tokens: 16000,
        input: [
          {
            role: "user",
            content: [
              ...files.map((f) =>
                f.kind === "pdf" ? { type: "input_file" as const, file_url: f.url } : { type: "input_image" as const, image_url: f.url, detail: "high" as const }
              ),
              { type: "input_text" as const, text: `${PROMPT}\n${opts.writeDescriptions ? WRITE : NO_WRITE}\n${sameAs((opts.existingTitles ?? []).slice(0, 400))}` },
            ],
          },
        ],
        text: { format: { type: "json_schema", name: "menu", strict: true, schema: MENU_JSON_SCHEMA as unknown as Record<string, unknown> } },
      },
      { signal }
    );
    const usage = { model: AI_MODEL, inputTokens: res.usage?.input_tokens ?? 0, outputTokens: res.usage?.output_tokens ?? 0 };
    // A refusal, a cut-off answer or one that isn't a menu all read as "couldn't find a menu".
    if (res.status !== "completed" || !res.output_text) return { ok: false, reason: "unreadable", usage };
    let raw: unknown;
    try {
      raw = JSON.parse(res.output_text);
    } catch {
      return { ok: false, reason: "unreadable", usage };
    }
    const answer = parseAnswer(raw);
    return answer ? { ok: true, answer, usage } : { ok: false, reason: "unreadable", usage };
  } catch (e) {
    if (e instanceof APIUserAbortError || signal.aborted) return { ok: false, reason: "timeout", usage: null };
    console.error("[AI] menu read failed:", (e as Error).message);
    return { ok: false, reason: "failed", usage: null };
  }
}

// ---- Guest assistant ----

export type ChatTool = "show_dishes" | "add_to_basket" | "offer_booking";
export type ChatRead = { ok: true; text: string; usage: AiUsage } | { ok: false; reason: "timeout" | "failed"; usage: AiUsage | null };

const CHAT_TOOLS: OpenAI.Responses.FunctionTool[] = [
  {
    type: "function",
    name: "show_dishes",
    description: "Show up to 3 dishes from the menu as cards the guest can add. Use whenever you suggest or mention dishes.",
    strict: true,
    parameters: { type: "object", additionalProperties: false, required: ["dish_ids"], properties: { dish_ids: { type: "array", items: { type: "string" } } } },
  },
  {
    type: "function",
    name: "add_to_basket",
    description: "Add dishes to the guest's basket, only when they clearly ask to. Choices use group and choice ids from the menu.",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["lines"],
      properties: {
        lines: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["dish_id", "quantity", "choices"],
            properties: {
              dish_id: { type: "string" },
              quantity: { type: "integer" },
              choices: {
                type: "array",
                items: { type: "object", additionalProperties: false, required: ["group_id", "choice_ids"], properties: { group_id: { type: "string" }, choice_ids: { type: "array", items: { type: "string" } } } },
              },
            },
          },
        },
      },
    },
  },
  {
    type: "function",
    name: "offer_booking",
    description: "Offer a button that opens the booking page with this date and party size filled in. It does not book.",
    strict: true,
    parameters: { type: "object", additionalProperties: false, required: ["date", "party_size"], properties: { date: { type: "string", description: "YYYY-MM-DD" }, party_size: { type: "integer" } } },
  },
];

/**
 * One guest reply: the model may call tools once (run by the caller, checked against the real menu),
 * then writes the text. At most two calls; never throws.
 */
export async function chatReply(
  input: { instructions: string; history: { role: "guest" | "bot"; text: string }[]; message: string; runTool: (name: ChatTool, args: unknown) => string },
  signal: AbortSignal
): Promise<ChatRead> {
  const usage: AiUsage = { model: AI_MODEL, inputTokens: 0, outputTokens: 0 };
  const add = (u: OpenAI.Responses.ResponseUsage | undefined) => {
    usage.inputTokens += u?.input_tokens ?? 0;
    usage.outputTokens += u?.output_tokens ?? 0;
  };
  const items: OpenAI.Responses.ResponseInputItem[] = [
    ...input.history.map((m) => ({ role: m.role === "guest" ? ("user" as const) : ("assistant" as const), content: m.text })),
    { role: "user", content: input.message },
  ];
  try {
    const first = await openai().responses.create({ model: AI_MODEL, store: false, max_output_tokens: 400, instructions: input.instructions, input: items, tools: CHAT_TOOLS }, { signal });
    add(first.usage);
    const calls = first.output.filter((o): o is OpenAI.Responses.ResponseFunctionToolCall => o.type === "function_call");
    if (!calls.length) return { ok: true, text: first.output_text.trim(), usage };
    for (const c of calls) {
      let args: unknown = null;
      try {
        args = JSON.parse(c.arguments);
      } catch {
        /* a malformed call does nothing */
      }
      const result = (["show_dishes", "add_to_basket", "offer_booking"] as const).includes(c.name as ChatTool) ? input.runTool(c.name as ChatTool, args) : "Unknown tool.";
      items.push({ type: "function_call", call_id: c.call_id, name: c.name, arguments: c.arguments }, { type: "function_call_output", call_id: c.call_id, output: result });
    }
    const second = await openai().responses.create({ model: AI_MODEL, store: false, max_output_tokens: 400, instructions: input.instructions, input: items }, { signal });
    add(second.usage);
    return { ok: true, text: second.output_text.trim(), usage };
  } catch (e) {
    if (e instanceof APIUserAbortError || signal.aborted) return { ok: false, reason: "timeout", usage: usage.inputTokens ? usage : null };
    console.error("[AI] chat failed:", (e as Error).message);
    return { ok: false, reason: "failed", usage: usage.inputTokens ? usage : null };
  }
}
