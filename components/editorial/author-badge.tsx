import { Bot, PenLine, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";

const AUTHOR_META: Record<
  "agent" | "editor" | "system",
  { label: string; className: string; Icon: typeof Bot }
> = {
  agent: { label: "Agent", className: "text-[var(--tm-blue)]", Icon: Bot },
  editor: { label: "Editor", className: "text-[var(--tm-value-up)]", Icon: PenLine },
  system: { label: "System", className: "text-[var(--tm-text-muted)]", Icon: Settings2 },
};

/** Small badge identifying who authored a revision / feedback entry. */
export function AuthorBadge({
  author,
}: {
  readonly author: "agent" | "editor" | "system";
}) {
  const meta = AUTHOR_META[author] ?? AUTHOR_META.system;
  const Icon = meta.Icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-semibold text-[10px] uppercase tracking-wide",
        meta.className,
      )}
    >
      <Icon className="size-3" />
      {meta.label}
    </span>
  );
}
