// What an AI call cost, in millionths of a dollar. Prices are dollars per 1M tokens (checked 2026-12-18).
export const PRICES: Record<string, { in: number; out: number }> = {
  "gpt-6-luna": { in: 0.1, out: 0.5 },
  "gpt-6.2-sol": { in: 2, out: 10 },
};

/** 0 for a model not in PRICES: add it here when switching models. */
export function costMicros(model: string, inputTokens: number, outputTokens: number): number {
  const p = PRICES[model];
  return p ? Math.round(inputTokens * p.in + outputTokens * p.out) : 0;
}
