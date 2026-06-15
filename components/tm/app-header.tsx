"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type NavItem = {
  readonly label: string;
  readonly href: string;
};

const NAV_ITEMS: readonly NavItem[] = [
  { label: "Ask", href: "/" },
  { label: "Internal", href: "/internal" },
  { label: "Harness", href: "/harness" },
  { label: "Infrastructure", href: "/infrastructure" },
];

/**
 * The global Transfermarkt application chrome — a full-width, two-tier header
 * that spans across the sidebar and content. Tier one is a white strip with
 * the brand wordmark (used exactly once, here) plus an optional right-hand
 * control cluster; tier two is the navy navigation bar with uppercase links.
 *
 * Designed to be reusable across routes: pass `right` for page-specific
 * controls (e.g. the persona / mode toggles on the Ask page).
 */
export function AppHeader({
  right,
  brandLabel = "Football Harness",
}: {
  readonly right?: ReactNode;
  readonly brandLabel?: string;
}) {
  const pathname = usePathname();

  return (
    <header className="relative z-20 flex shrink-0 flex-col shadow-[var(--tm-shadow-sm)]">
      {/* Tier 1 — white brand strip */}
      <div className="flex h-[60px] items-center justify-between gap-4 border-b border-[var(--tm-border)] bg-[var(--tm-strip-bg)] px-4 sm:px-6">
        <Link className="flex items-center gap-3" href="/" aria-label="Transfermarkt — home">
          <Image
            alt="Transfermarkt"
            className="h-9 w-auto"
            height={40}
            priority
            src="/transfermarkt-logo.png"
            width={100}
          />
          <span className="hidden h-5 w-px bg-[var(--tm-border)] sm:block" aria-hidden />
          <span className="hidden text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--tm-text-muted)] sm:inline">
            {brandLabel}
          </span>
        </Link>
        {right ? <div className="flex items-center gap-2 sm:gap-3">{right}</div> : null}
      </div>

      {/* Tier 2 — navy navigation bar */}
      <nav
        aria-label="Primary"
        className="flex h-10 items-stretch gap-1 bg-[var(--tm-navy)] px-2 sm:px-4"
      >
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative inline-flex items-center px-3 text-[13px] font-semibold uppercase tracking-wide transition-[color,background-color] duration-[var(--tm-duration-fast)]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--tm-blue-bright)]",
                active
                  ? "text-white after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:bg-[var(--tm-blue-bright)]"
                  : "text-white/75 hover:bg-white/10 hover:text-white",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
