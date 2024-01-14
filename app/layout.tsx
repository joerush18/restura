import type { Metadata } from "next";
import "./globals.css";

import { Open_Sans } from "next/font/google";

import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@restura/providers/ThemeProvider";

import { Toaster } from "@restura/components/ui/toaster";

const open = Open_Sans({ subsets: ["latin"] });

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
      <html lang="en">
        <body className={open.className}>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            {children}
            <Toaster />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
