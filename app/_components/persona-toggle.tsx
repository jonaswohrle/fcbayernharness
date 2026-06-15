"use client";

/**
 * Switch the active persona (Fan / Scout / Internal). Changing it re-keys the
 * chat session in `agent-chat.tsx` and is sent to the agent via `clientContext`,
 * which selects the persona's instructions and write-tool allowlist server-side.
 */
import type { PersonaId } from "@/lib/personas";
import { PERSONA_LIST } from "@/lib/personas";
import { cn } from "@/lib/utils";

export function PersonaToggle({
  persona,
  onChange,
}: {
  readonly persona: PersonaId;
  readonly onChange: (persona: PersonaId) => void;
}) {
  return (
    <div
      className="inline-flex items-center overflow-hidden rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] text-[11px]"
      role="tablist"
      aria-label="Agent persona"
    >
      {PERSONA_LIST.map((p, i) => {
        const active = p.id === persona;
        return (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={active}
            title={p.hint}
            onClick={() => onChange(p.id)}
            className={cn(
              "px-2.5 py-1.5 font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--tm-blue-bright)] sm:px-3",
              i > 0 && "border-l border-[var(--tm-border)]",
              active
                ? "bg-[var(--tm-blue)] text-white"
                : "text-[var(--tm-navy)] hover:bg-[var(--tm-table-header-bg)]",
            )}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}
