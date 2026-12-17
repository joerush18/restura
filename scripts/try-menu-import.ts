// Throwaway: try the menu reader on real menus. Delete when done.
// Usage: npx tsx --env-file=.env scripts/try-menu-import.ts <url> [url...]   (a URL ending in .pdf is read as a PDF)
import { readMenu, AI_MODEL } from "@restura/lib/ai/provider";
import { costMicros } from "@restura/lib/ai/cost";

const urls = process.argv.slice(2);
if (!urls.length) throw new Error("Give at least one menu URL.");
const t = Date.now();
readMenu(urls.map((url) => ({ url, kind: /\.pdf($|\?)/i.test(url) ? "pdf" : "image" })), AbortSignal.timeout(90_000), { writeDescriptions: true }).then((r) => {
  console.log(`model ${AI_MODEL} · ${((Date.now() - t) / 1000).toFixed(1)}s`);
  if (r.usage) console.log(`tokens in ${r.usage.inputTokens} out ${r.usage.outputTokens} · $${(costMicros(r.usage.model, r.usage.inputTokens, r.usage.outputTokens) / 1e6).toFixed(4)}`);
  if (!r.ok) return console.log("FAILED:", r.reason);
  const dishes = r.answer.categories.flatMap((c) => c.dishes.map((d) => ({ section: c.name, ...d })));
  console.log(`${r.answer.categories.length} sections, ${dishes.length} dishes; notes: ${r.answer.notes.join(" | ") || "none"}`);
  for (const d of dishes) console.log(`- [${d.section}] ${d.title} · ${d.price ?? "NO PRICE"} · "${d.description || d.written_description}"${d.options.length ? ` · options: ${d.options.map((o) => `${o.name}(${o.choices.map((c) => `${c.name}+${c.price}`).join("/")})`).join(", ")}` : ""}`);
});
