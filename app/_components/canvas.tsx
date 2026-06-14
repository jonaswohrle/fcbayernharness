"use client";

import {
  DownloadIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  ListChecksIcon,
  MailIcon,
  MaximizeIcon,
  MessageSquareIcon,
  MinimizeIcon,
  NewspaperIcon,
  XIcon,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ArtifactPane } from "@/components/artifacts/artifact-pane";
import type { ArtifactKind, ArtifactPayload, SavedArtifact } from "@/lib/artifacts";
import type { FinalAnswerPayload } from "@/lib/final-answer";
import { cn } from "@/lib/utils";
import {
  type ArtifactCanvasItem,
  type CanvasItem,
  type CanvasPending,
  useCanvas,
} from "./canvas-context";
import { DashboardCanvas } from "./final-answer-view";

const KIND_ICON: Record<ArtifactKind, React.ComponentType<{ className?: string }>> = {
  report: FileTextIcon,
  article: NewspaperIcon,
  watchlist: ListChecksIcon,
  digest: MailIcon,
};

const KIND_LABEL: Record<ArtifactKind, string> = {
  report: "Report",
  article: "Article",
  watchlist: "Watchlist",
  digest: "Digest",
};

function downloadJson(filenameBase: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filenameBase.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "artifact"}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * The canvas pane — the single home for dashboards, reports and other
 * artifacts. Chat lives to its left (or behind it in fullscreen). It renders a
 * dashboard built from a `finalize_answer` payload, or a saved artifact via
 * {@link ArtifactPane}, with header actions for Export, Fullscreen and Close.
 */
export function CanvasPane({
  fullscreen,
  onOpenLibrary,
}: {
  readonly fullscreen: boolean;
  readonly onOpenLibrary: () => void;
}) {
  const { item, pending, clear, closeDrawer, toggleFullscreen, setFullscreen } = useCanvas();

  // Optimistic skeleton while the agent is producing a dashboard / report — but
  // ONLY for the first build, when the canvas is otherwise empty. When an item
  // is already shown and the agent is producing an update, we keep the existing
  // content on screen and overlay a subtle "updating" bar (see `updating`
  // below) instead of flashing back to a skeleton — so follow-up turns feel
  // like the dashboard refreshes in place rather than fully reloading.
  if (pending && !item) {
    return (
      <div className="flex h-full min-h-0 w-full flex-col bg-[var(--tm-body-bg)]">
        <CanvasBuildingHeader pending={pending} />
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div
            className={cn(
              "mx-auto w-full p-4",
              fullscreen && "max-w-4xl px-6 py-6",
            )}
          >
            <CanvasSkeleton kind={pending.kind} />
          </div>
        </div>
      </div>
    );
  }

  // An item is shown and the agent is building the next one: refresh in place.
  const updating = Boolean(pending && item);

  if (!item) {
    return (
      <div className="flex h-full w-full flex-col bg-[var(--tm-body-bg)]">
        <CanvasEmptyState />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-[var(--tm-body-bg)]">
      <header
        className="flex shrink-0 items-center justify-between gap-2 px-3 py-2.5"
        style={{ background: "var(--tm-navy)", color: "#fff" }}
      >
        <CanvasTitle item={item} />
        <div className="flex shrink-0 items-center gap-1.5">
          {fullscreen ? (
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              className="flex items-center gap-1.5 bg-[var(--tm-blue)] px-2.5 py-1 font-bold text-[11px] uppercase tracking-wide text-white transition-colors hover:bg-[var(--tm-blue-bright)]"
            >
              <MessageSquareIcon className="size-3.5" /> Resume chat
            </button>
          ) : null}
          <ExportButton item={item} />
          <button
            type="button"
            aria-label={fullscreen ? "Exit fullscreen" : "Open fullscreen"}
            title={fullscreen ? "Exit fullscreen" : "Open fullscreen"}
            onClick={toggleFullscreen}
            className="flex size-7 items-center justify-center rounded-sm text-white/90 transition-colors hover:bg-white/10"
          >
            {fullscreen ? <MinimizeIcon className="size-4" /> : <MaximizeIcon className="size-4" />}
          </button>
          <button
            type="button"
            aria-label="Close canvas"
            title="Close"
            onClick={() => {
              if (fullscreen) {
                setFullscreen(false);
              } else {
                closeDrawer();
                clear();
              }
            }}
            className="flex size-7 items-center justify-center rounded-sm text-white/90 transition-colors hover:bg-white/10"
          >
            <XIcon className="size-5" />
          </button>
        </div>
      </header>

      {updating ? (
        <div className="tm-indeterminate-bar h-[2px] w-full shrink-0 bg-[var(--tm-navy-2)]" />
      ) : null}

      {item.type === "artifact" && item.justSaved ? (
        <div
          className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2 text-sm"
          style={{ background: "var(--tm-row-hover)", borderColor: "var(--tm-border)" }}
        >
          <span className="font-semibold" style={{ color: "var(--tm-navy)" }}>
            Saved to Library
          </span>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="flex items-center gap-1 px-2 py-1 text-[11px] font-bold uppercase tracking-wide"
            style={{ background: "var(--tm-navy)", color: "#fff" }}
          >
            <LibraryIcon className="size-3.5" /> Open in Library
          </button>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div
          key={`${item.type}-${item.id}-${item.type === "artifact" ? (item.nonce ?? 0) : 0}`}
          className={cn(
            "tm-fade-in-up mx-auto w-full p-4",
            fullscreen && "max-w-4xl px-6 py-6",
          )}
        >
          {item.type === "dashboard" ? (
            <DashboardCanvas mode={item.mode} payload={item.payload} />
          ) : (
            <ArtifactCanvasBody item={item} />
          )}
        </div>
      </div>
    </div>
  );
}

function CanvasTitle({ item }: { readonly item: CanvasItem }) {
  if (item.type === "dashboard") {
    return (
      <div className="flex min-w-0 items-center gap-2">
        <LayoutDashboardIcon className="size-4 shrink-0" />
        <span className="truncate font-bold text-sm uppercase tracking-wide">Dashboard</span>
        <span className="truncate text-[12px] font-normal normal-case text-white/75">
          {item.title}
        </span>
      </div>
    );
  }
  const Icon = item.kind ? KIND_ICON[item.kind] : FileTextIcon;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Icon className="size-4 shrink-0" />
      <span className="truncate font-bold text-sm uppercase tracking-wide">
        {item.kind ? KIND_LABEL[item.kind] : "Artifact"}
      </span>
      {item.title ? (
        <span className="truncate text-[12px] font-normal normal-case text-white/75">
          {item.title}
        </span>
      ) : null}
    </div>
  );
}

function ExportButton({ item }: { readonly item: CanvasItem }) {
  const onClick = () => {
    if (item.type === "dashboard") {
      downloadJson(`dashboard-${item.title}`, item.payload satisfies FinalAnswerPayload);
    } else if (item.payload) {
      downloadJson(`${item.kind ?? "artifact"}-${item.title ?? item.id}`, {
        id: item.id,
        kind: item.kind ?? item.payload.kind,
        title: item.title,
        payload: item.payload,
      });
    }
  };
  // For artifacts that haven't loaded a payload yet, still allow export of what
  // we have once loaded; the ArtifactCanvasBody updates the item payload.
  if (item.type === "artifact" && !item.payload) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1 bg-[var(--tm-blue)] px-2 py-1 text-[11px] font-semibold uppercase text-white transition-colors hover:bg-[var(--tm-blue-bright)]"
    >
      <DownloadIcon className="size-3.5" /> Export
    </button>
  );
}

const PENDING_LABEL: Record<CanvasPending["kind"], string> = {
  dashboard: "Building dashboard",
  report: "Writing report",
  article: "Drafting article",
  watchlist: "Building watchlist",
  digest: "Compiling digest",
};

/**
 * The canvas header while an item is being produced. Mirrors the real item
 * header chrome (navy bar) so the swap to the finished item is seamless, and
 * carries a thin indeterminate bar + pulsing label to signal live work.
 */
function CanvasBuildingHeader({ pending }: { readonly pending: CanvasPending }) {
  const Icon = pending.kind === "dashboard" ? LayoutDashboardIcon : KIND_ICON[pending.kind];
  return (
    <header className="shrink-0" style={{ background: "var(--tm-navy)", color: "#fff" }}>
      <div className="flex items-center gap-2 px-3 py-2.5">
        <Icon className="size-4 shrink-0 tm-pulse-soft" />
        <span className="truncate font-bold text-sm uppercase tracking-wide">
          {PENDING_LABEL[pending.kind]}
        </span>
        <span className="ml-0.5 inline-flex gap-1" aria-hidden>
          <span className="size-1 animate-bounce rounded-full bg-white/80 [animation-delay:-0.3s]" />
          <span className="size-1 animate-bounce rounded-full bg-white/80 [animation-delay:-0.15s]" />
          <span className="size-1 animate-bounce rounded-full bg-white/80" />
        </span>
        {pending.title ? (
          <span className="ml-1 truncate text-[12px] font-normal normal-case text-white/70">
            {pending.title}
          </span>
        ) : null}
      </div>
      <div className="tm-indeterminate-bar h-[2px] w-full bg-[var(--tm-navy-2)]" />
    </header>
  );
}

function SkeletonLine({ className }: { readonly className?: string }) {
  return <div className={cn("tm-skeleton h-3 rounded-sm", className)} />;
}

function SkeletonCard() {
  return (
    <div className="flex flex-col gap-2 border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-3">
      <SkeletonLine className="h-2.5 w-12" />
      <SkeletonLine className="h-5 w-3/4" />
      <SkeletonLine className="h-2.5 w-2/5" />
    </div>
  );
}

/**
 * Skeleton placeholder shaped to match the artifact being produced, so the
 * canvas previews the layout that is about to land rather than a blank wait.
 */
function CanvasSkeleton({ kind }: { readonly kind: CanvasPending["kind"] }) {
  if (kind === "dashboard") {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-4">
          <SkeletonLine className="mb-3 h-3.5 w-40" />
          <div className="flex h-48 items-end gap-2">
            {[60, 85, 45, 72, 38, 90, 55, 68].map((h, i) => (
              <div className="tm-skeleton flex-1 rounded-sm" key={i} style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
        <div className="space-y-2 border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div className="flex items-center gap-3" key={i}>
              <SkeletonLine className="size-6 shrink-0 rounded-full" />
              <SkeletonLine className="h-3.5 flex-1" />
              <SkeletonLine className="h-3.5 w-16 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (kind === "watchlist" || kind === "digest") {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <SkeletonLine className="h-6 w-2/3" />
          <SkeletonLine className="h-3 w-1/2" />
        </div>
        <div className="space-y-2 border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div className="flex items-center gap-3" key={i}>
              <SkeletonLine className="h-5 w-8 shrink-0" />
              <SkeletonLine className="h-3.5 flex-1" />
              <SkeletonLine className="h-3.5 w-20 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // report / article — a headline + dek + a few prose sections.
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <SkeletonLine className="h-7 w-4/5" />
        <SkeletonLine className="h-3.5 w-3/5" />
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div className="space-y-2 border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-4" key={i}>
          <SkeletonLine className="mb-1 h-3 w-32" />
          <SkeletonLine className="w-full" />
          <SkeletonLine className="w-full" />
          <SkeletonLine className="w-2/3" />
        </div>
      ))}
    </div>
  );
}

function CanvasEmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <span className="flex size-16 items-center justify-center rounded-md bg-[var(--tm-navy)] text-white shadow-[var(--tm-shadow-md)]">
        <LayoutDashboardIcon className="size-8" />
      </span>
      <div className="space-y-1.5">
        <h2 className="font-bold text-lg tracking-tight text-[var(--tm-text)]">
          Your canvas is ready
        </h2>
        <p className="mx-auto max-w-xs text-[13px] leading-relaxed text-[var(--tm-text-muted)]">
          Dashboards, scouting reports and watchlists open here as the agent builds them. Ask for a
          ranking, a signing case, or open something from the Library.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
        {(["report", "article", "watchlist", "digest"] as const).map((k) => {
          const Icon = KIND_ICON[k];
          return (
            <span
              key={k}
              className="inline-flex items-center gap-1 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--tm-text-muted)]"
            >
              <Icon className="size-3" />
              {KIND_LABEL[k]}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Loads (when needed) and renders a saved artifact in the canvas. The payload
 * is used directly when present (Library opens); otherwise it's fetched by id.
 * `nonce` changes on every save so an in-place revision of the same artifact id
 * refetches and the canvas stays bound to the report being edited.
 */
function ArtifactCanvasBody({ item }: { readonly item: ArtifactCanvasItem }) {
  const { showItem } = useCanvas();
  const [payload, setPayload] = useState<ArtifactPayload | null>(item.payload ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (id: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/artifacts?id=${encodeURIComponent(id)}`);
        const data = await res.json();
        if (data.ok) {
          const saved = data.artifact as SavedArtifact;
          setPayload(saved.payload);
          // Backfill the canvas item so Export/title reflect the loaded artifact.
          showItem(
            {
              type: "artifact",
              id: item.id,
              kind: saved.kind,
              title: saved.title,
              payload: saved.payload,
              justSaved: item.justSaved,
              nonce: item.nonce,
            },
            { openDrawer: false },
          );
        } else {
          setError(data.error ?? "Could not load this artifact.");
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setLoading(false);
      }
    },
    // Intentionally exclude `showItem`/item fields that would re-run the loader;
    // we only want to fetch on id/nonce changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [item.id, item.nonce],
  );

  useEffect(() => {
    if (item.payload) {
      setPayload(item.payload);
      return;
    }
    void load(item.id);
  }, [item.id, item.nonce, item.payload, load]);

  if (payload) return <ArtifactPane payload={payload} />;
  if (loading) return <CanvasSkeleton kind={item.kind ?? "report"} />;
  if (error) {
    return (
      <div className="flex flex-col items-center gap-2 border border-[var(--tm-border)] border-l-[3px] border-l-[var(--tm-red)] bg-[var(--tm-box-bg)] p-4 text-center">
        <p className="font-bold text-sm text-[var(--tm-text)]">Couldn’t load this artifact</p>
        <p className="text-[13px] text-[var(--tm-text-muted)]">{error}</p>
      </div>
    );
  }
  return null;
}
