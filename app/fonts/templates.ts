import localFont from "next/font/local";
import type { TemplateId } from "@restura/lib/storefront/templates";

/* Each template's own faces, self-hosted (see templates/LICENSES.md). preload: false so a site only downloads the faces its template uses. */

const cornerDisplay = localFont({
  src: [
    { path: "./templates/Fraunces-400-800-latin.woff2", weight: "400 800", style: "normal" },
  ],
  variable: "--tf-corner-display",
  display: "swap",
  preload: false,
});

const cornerBody = localFont({
  src: [
    { path: "./templates/NunitoSans-400-800-latin.woff2", weight: "400 800", style: "normal" },
  ],
  variable: "--tf-corner-body",
  display: "swap",
  preload: false,
});

const maisonDisplay = localFont({
  src: [
    { path: "./templates/CormorantGaramond-400-700-latin.woff2", weight: "400 700", style: "normal" },
  ],
  variable: "--tf-maison-display",
  display: "swap",
  preload: false,
});

const maisonBody = localFont({
  src: [
    { path: "./templates/Jost-400-700-latin.woff2", weight: "400 700", style: "normal" },
  ],
  variable: "--tf-maison-body",
  display: "swap",
  preload: false,
});

const streetDisplay = localFont({
  src: [
    { path: "./templates/AlfaSlabOne-400-latin.woff2", weight: "400", style: "normal" },
  ],
  variable: "--tf-street-display",
  display: "swap",
  preload: false,
});

const streetBody = localFont({
  src: [
    { path: "./templates/Archivo-400-800-latin.woff2", weight: "400 800", style: "normal" },
  ],
  variable: "--tf-street-body",
  display: "swap",
  preload: false,
});

const studioDisplay = localFont({
  src: [
    { path: "./templates/InstrumentSerif-400-latin.woff2", weight: "400", style: "normal" },
  ],
  variable: "--tf-studio-display",
  display: "swap",
  preload: false,
});

const studioBody = localFont({
  src: [
    { path: "./templates/Inter-400-700-latin.woff2", weight: "400 700", style: "normal" },
  ],
  variable: "--tf-studio-body",
  display: "swap",
  preload: false,
});

const gazetteDisplay = localFont({
  src: [
    { path: "./templates/ZillaSlab-500-latin.woff2", weight: "500", style: "normal" },
    { path: "./templates/ZillaSlab-700-latin.woff2", weight: "700", style: "normal" },
  ],
  variable: "--tf-gazette-display",
  display: "swap",
  preload: false,
});

const gazetteBody = localFont({
  src: [
    { path: "./templates/Spectral-400-latin.woff2", weight: "400", style: "normal" },
    { path: "./templates/Spectral-600-latin.woff2", weight: "600", style: "normal" },
  ],
  variable: "--tf-gazette-body",
  display: "swap",
  preload: false,
});

const gazettePrice = localFont({
  src: [
    { path: "./templates/LibreFranklin-400-700-latin.woff2", weight: "400 700", style: "normal" },
  ],
  variable: "--tf-gazette-price",
  display: "swap",
  preload: false,
});

const orchardDisplay = localFont({
  src: [
    { path: "./templates/Prata-400-latin.woff2", weight: "400", style: "normal" },
  ],
  variable: "--tf-orchard-display",
  display: "swap",
  preload: false,
});

const orchardBody = localFont({
  src: [
    { path: "./templates/Manrope-400-800-latin.woff2", weight: "400 800", style: "normal" },
  ],
  variable: "--tf-orchard-body",
  display: "swap",
  preload: false,
});

const bakehouseDisplay = localFont({
  src: [
    { path: "./templates/Chillax-500.woff2", weight: "500", style: "normal" },
    { path: "./templates/Chillax-600.woff2", weight: "600", style: "normal" },
  ],
  variable: "--tf-bakehouse-display",
  display: "swap",
  preload: false,
});

const popDisplay = localFont({
  src: [
    { path: "./templates/BowlbyOneSC-400-latin.woff2", weight: "400", style: "normal" },
  ],
  variable: "--tf-pop-display",
  display: "swap",
  preload: false,
});

const popBody = localFont({
  src: [
    { path: "./templates/SofiaSans-400-800-latin.woff2", weight: "400 800", style: "normal" },
  ],
  variable: "--tf-pop-body",
  display: "swap",
  preload: false,
});

const ticketDisplay = localFont({
  src: [
    { path: "./templates/ChivoMono-400-800-latin.woff2", weight: "400 800", style: "normal" },
  ],
  variable: "--tf-ticket-display",
  display: "swap",
  preload: false,
});

const CLASSES: Record<TemplateId, string> = {
  bistro: "",
  corner: [cornerDisplay.variable, cornerBody.variable].join(" "),
  maison: [maisonDisplay.variable, maisonBody.variable].join(" "),
  street: [streetDisplay.variable, streetBody.variable].join(" "),
  studio: [studioDisplay.variable, studioBody.variable].join(" "),
  gazette: [gazetteDisplay.variable, gazetteBody.variable, gazettePrice.variable].join(" "),
  orchard: [orchardDisplay.variable, orchardBody.variable].join(" "),
  bakehouse: [bakehouseDisplay.variable].join(" "),
  pop: [popDisplay.variable, popBody.variable].join(" "),
  ticket: [ticketDisplay.variable].join(" "),
};

/** The class names that define a template's --tf-* font variables. */
export const templateFontClass = (id: TemplateId): string => CLASSES[id];
