import React from "react";

/** Slow ink band of words. Decorative: the real content is the menu below. */
export default function Marquee({ words }: { words: string[] }) {
  if (words.length === 0) return null;
  const row = [...words, ...words, ...words].map((w, n) => ({ w, id: `${w}-${n}`, italic: n % 2 === 1 }));
  return (
    <div className="overflow-hidden bg-night py-6 text-night-foreground" aria-hidden>
      <div className="flex w-max animate-marquee">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center">
            {row.map((item) => (
              <span key={`${copy}-${item.id}`} className="flex items-center">
                <span className={`px-8 font-display text-4xl sm:text-5xl ${item.italic ? "italic text-night-accent" : ""}`}>
                  {item.w}
                </span>
                <span className="text-2xl text-night-highlight">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
