import type { Metadata } from "next";
import "./globals.css";

import localFont from "next/font/local";

import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@restura/providers/ThemeProvider";

import { Toaster } from "@restura/components/ui/toaster";

// Self-hosted (OFL) so builds never depend on downloading from Google Fonts.
// next/font/google silently fell back to Arial when that download failed.
const fontSans = localFont({
  src: "./fonts/PlusJakartaSans-Variable-latin.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Restura",
  description: "A restaurant management system",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html lang="en" className={fontSans.variable} suppressHydrationWarning>
        <body className="font-sans">
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            {children}
            <Toaster />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
