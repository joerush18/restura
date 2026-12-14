import localFont from "next/font/local";

/** Playfair Display, self-hosted (OFL). Used by the website and its previews in the dashboard. */
export const fontDisplay = localFont({
  src: [
    { path: "./PlayfairDisplay-Variable-normal-latin.woff2", style: "normal", weight: "400 900" },
    { path: "./PlayfairDisplay-Variable-italic-latin.woff2", style: "italic", weight: "400 900" },
  ],
  variable: "--font-display",
  display: "swap",
});
