"use client";

/**
 * The right-hand canvas of the editorial detail split: the article reader with
 * Read / Edit / Diff / History tabs, the publish bar, and the phase/status
 * chrome. The editorial twin of the Ask page's canvas pane, themed for the desk.
 */
import { MaximizeIcon, MessageSquareIcon, MinimizeIcon, NewspaperIcon, XIcon } from "lucide-react";
import { useCanvas } from "@/app/_components/canvas-context";
import type { EditorialPhase } from "@/lib/editorial";
import { cn } from "@/lib/utils";
import { ArticleReader } from "./article-reader";
import { PhaseChip } from "./phase-chip";
import { PublishBar } from "./publish-bar";
import { StatusTimeline } from "./status-timeline";
import type { DraftDetail, ReaderTab } from "./types";

/**
 * The editorial right pane — the same "canvas" as the Ask page (navy header
 * chrome, identical paddings/tokens), but its body is the live draft rather
 * than a saved artifact. It renders the article + the desk's revision tools
 * (Read / Edit / Diff / History) and the status timeline + publish control,
 * all driven by the polled editorial `detail` so it stays live as the agent
 * revises in the chat to its left. Fullscreen / drawer chrome is shared with
 * the Ask canvas via {@link useCanvas}.
 */
export function EditorialCanvas({
  detail,
  tab,
  onTabChange,
  diffRevisionId,
  onSelectRevision,
  working,
  onSaved,
  onPublished,
  fullscreen,
}: {
  readonly detail: DraftDetail;
  readonly tab: ReaderTab;
  readonly onTabChange: (tab: ReaderTab) => void;
  readonly diffRevisionId: string | null;
  readonly onSelectRevision: (revisionId: string) => void;
  readonly working: boolean;
  readonly onSaved: () => void;
  readonly onPublished: () => void;
  readonly fullscreen: boolean;
}) {
  const { pending, toggleFullscreen, setFullscreen, closeDrawer } = useCanvas();
  const phase: EditorialPhase = detail.draft.phase;
  // The agent is producing a revision (live tool activity) or the workflow is
  // mid-phase — surface the same "working" pulse the Ask canvas uses.
  const busy = working || pending !== null;

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--tm-body-bg)]">
      <header
        className="flex shrink-0 items-center justify-between gap-2 px-3 py-2.5"
        style={{ background: "var(--tm-navy)", color: "#fff" }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <NewspaperIcon className={cn("size-4 shrink-0", busy && "tm-pulse-soft")} />
          <span className="shrink-0 font-bold text-sm uppercase tracking-wide">Article</span>
          <span className="truncate text-[12px] font-normal normal-case text-white/75">
            {detail.draft.title}
          </span>
          {busy ? (
            <span className="ml-0.5 inline-flex gap-1" aria-hidden>
              <span className="size-1 animate-bounce rounded-full bg-white/80 [animation-delay:-0.3s]" />
              <span className="size-1 animate-bounce rounded-full bg-white/80 [animation-delay:-0.15s]" />
              <span className="size-1 animate-bounce rounded-full bg-white/80" />
            </span>
          ) : null}
        </div>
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
          <button
            type="button"
            aria-label={fullscreen ? "Exit fullscreen" : "Open fullscreen"}
            title={fullscreen ? "Exit fullscreen" : "Open fullscreen"}
            onClick={toggleFullscreen}
            className="flex size-7 items-center justify-center rounded-sm text-white/90 transition-colors hover:bg-white/10"
          >
            {fullscreen ? <MinimizeIcon className="size-4" /> : <MaximizeIcon className="size-4" />}
          </button>
          {/* Close = collapse the mobile drawer (the canvas itself stays bound to the draft). */}
          <button
            type="button"
            aria-label="Close canvas"
            title="Close"
            onClick={() => (fullscreen ? setFullscreen(false) : closeDrawer())}
            className="flex size-7 items-center justify-center rounded-sm text-white/90 transition-colors hover:bg-white/10 lg:hidden"
          >
            <XIcon className="size-5" />
          </button>
        </div>
      </header>

      {/* Status band — pipeline stepper + publish control. */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--tm-border)] bg-[var(--tm-strip-bg)] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <PhaseChip phase={phase} />
          <span className="hidden sm:block">
            <StatusTimeline phase={phase} />
          </span>
        </div>
        <div className="min-w-[180px] shrink-0">
          <PublishBar draftId={detail.draft.id} phase={phase} onPublished={onPublished} />
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <div className={cn("mx-auto h-full w-full", fullscreen && "max-w-4xl")}>
          <ArticleReader
            detail={detail}
            tab={tab}
            onTabChange={onTabChange}
            diffRevisionId={diffRevisionId}
            onSelectRevision={onSelectRevision}
            working={working}
            onSaved={onSaved}
          />
        </div>
      </div>
    </div>
  );
}
