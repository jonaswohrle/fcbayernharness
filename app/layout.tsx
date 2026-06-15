/**
 * Root layout. Loads the Transfermarkt-matching typefaces, wraps the tree in a
 * single tooltip provider, and pulls in the global Transfermarkt theme tokens
 * (globals.css). All routes render inside this shell.
 */
import type { Metadata } from "next";
import { Geist_Mono, Source_Sans_3 } from "next/font/google";
import type { ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import "./globals.css";

// Source Sans 3 is the maintained successor to Source Sans Pro — the
// Transfermarkt UI typeface. Exposed as --font-source-sans (mapped to
// --font-sans in globals.css).
const sans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

const mono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Football Harness — Bundesliga research agent",
  description:
    "A Bundesliga 2025/26 research agent: a Supabase + filesystem semantic layer, dual answer modes, and savable dashboards in an authentic Transfermarkt interface.",
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html className={cn(sans.variable, mono.variable)} lang="en">
      <body>
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
