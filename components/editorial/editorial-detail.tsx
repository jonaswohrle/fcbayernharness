"use client";

/**
 * The selected-draft detail split on the Editorial Desk: a live internal-persona
 * agent chat on the left (bound to this draft via `draftId` so its edits target
 * THIS article) and the editorial canvas on the right. Reuses the same `ChatPane`
 * as the main Ask page — the desk is just the chat composed for the editorial
 * surface — with a draggable divider whose width persists to localStorage.
 */
import { LayoutDashboardIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ChatPane,
  type SavedRef,
  useIsDesktop,
} from "@/app/_components/agent-chat";
import { useCanvas } from "@/app/_components/canvas-context";
import { cn } from "@/lib/utils";
import { EditorialCanvas } from "./editorial-canvas";
import type { DraftDetail, ReaderTab } from "./types";

const CHAT_WIDTH_KEY = "football0.editorial.chatWidth.v1";
const CHAT_WIDTH_DEFAULT = 38;
const CHAT_WIDTH_MIN = 26;
const CHAT_WIDTH_MAX = 62;

const EDITORIAL_SUGGESTIONS: ReadonlyArray<{ readonly label: string; readonly prompt: string }> = [
  { label: "Tighten the headline", prompt: "Tighten the headline so it's sharper and under 9 words." },
  { label: "Add the fee", prompt: "Work the transfer fee into the lede and key facts." },
  { label: "Add a pull quote", prompt: "Add a punchy pull quote that fits the story." },
  { label: "Trim for length", prompt: "Trim the body to two tight paragraphs without losing the key facts." },
];

function clampChatWidth(value: number): number {
  if (!Number.isFinite(value)) return CHAT_WIDTH_DEFAULT;
  return Math.min(CHAT_WIDTH_MAX, Math.max(CHAT_WIDTH_MIN, value));
}

/**
 * The draft detail experience: a live internal-persona agent chat on the LEFT
 * and the editorial canvas on the RIGHT — the same split, resize, mobile
 * drawer and fullscreen behaviour as the Ask page's `AgentWorkspace`.
 *
 * The chat is bound to this draft via `clientContext.draftId` (so the internal
 * write-tools target it) and `persona="internal"`. When the agent saves a
 * revision, `onRefresh` re-polls the editorial detail so the canvas updates;
 * the desk's diff-first behaviour then surfaces the new head on the Diff tab.
 *
 * Must be rendered inside a `CanvasProvider`.
 */
export function EditorialDetailSplit({
  draftId,
  detail,
  tab,
  onTabChange,
  diffRevisionId,
  onSelectRevision,
  working,
  onRefresh,
}: {
  readonly draftId: string;
  readonly detail: DraftDetail | null;
  readonly tab: ReaderTab;
  readonly onTabChange: (tab: ReaderTab) => void;
  readonly diffRevisionId: string | null;
  readonly onSelectRevision: (revisionId: string) => void;
  readonly working: boolean;
  readonly onRefresh: () => void;
}) {
  const canvas = useCanvas();
  const isDesktop = useIsDesktop();

  const [chatWidth, setChatWidth] = useState(CHAT_WIDTH_DEFAULT);
  const chatWidthRef = useRef(chatWidth);
  chatWidthRef.current = chatWidth;
  const splitRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem(CHAT_WIDTH_KEY);
    if (stored) setChatWidth(clampChatWidth(Number.parseFloat(stored)));
  }, []);

  const handleDividerDown = useCallback((event: React.PointerEvent) => {
    event.preventDefault();
    const onMove = (e: PointerEvent) => {
      const rect = splitRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setChatWidth(clampChatWidth(pct));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.style.userSelect = "";
      localStorage.setItem(CHAT_WIDTH_KEY, String(chatWidthRef.current));
    };
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }, []);

  // A saved revision lands via the chat's write-tools → re-poll so the canvas
  // reflects it. The artifact ref itself is unused (drafts live in the
  // editorial store, not the artifact store).
  const handleArtifactSaved = useCallback((_ref: SavedRef, _nonce: number) => onRefresh(), [onRefresh]);

  const splitStyle = { "--chat-w": `${chatWidth}%` } as CSSProperties;

  const chat = (
    <ChatPane
      key={draftId}
      mode="customer"
      persona="internal"
      draftId={draftId}
      onArtifactSaved={handleArtifactSaved}
      onFirstMessage={() => {}}
      onSessionUpdate={() => {}}
      placeholder="Ask the editor agent to revise this draft…"
      showHarnessCue={false}
      suggestions={EDITORIAL_SUGGESTIONS}
      hero={<EditorialChatHero title={detail?.draft.title} />}
    />
  );

  const canvasBody = detail ? (
    <EditorialCanvas
      detail={detail}
      tab={tab}
      onTabChange={onTabChange}
      diffRevisionId={diffRevisionId}
      onSelectRevision={onSelectRevision}
      working={working}
      onSaved={onRefresh}
      onPublished={onRefresh}
      fullscreen={canvas.isFullscreen}
    />
  ) : (
    <div className="flex h-full items-center justify-center bg-[var(--tm-body-bg)] p-8">
      <p className="text-[13px] text-[var(--tm-text-muted)]">Loading draft…</p>
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <div ref={splitRef} className="relative flex min-w-0 flex-1 overflow-hidden" style={splitStyle}>
        {/* LEFT — live agent chat. Full width on mobile, resizable column on desktop. */}
        <div className="flex min-h-0 w-full flex-col overflow-hidden lg:w-[var(--chat-w)] lg:min-w-[340px] lg:max-w-[62%]">
          {chat}
        </div>

        {/* Draggable divider (desktop only). */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize chat and canvas"
          onPointerDown={handleDividerDown}
          className="hidden w-1.5 shrink-0 cursor-col-resize bg-[var(--tm-border)] transition-colors hover:bg-[var(--tm-blue)] lg:block"
        />

        {/* RIGHT — editorial canvas (desktop column). */}
        <div className="hidden min-h-0 min-w-0 flex-1 overflow-hidden border-l border-[var(--tm-border)] lg:flex">
          {isDesktop && !canvas.isFullscreen ? canvasBody : null}
        </div>
      </div>

      {/* Mobile: floating button to open the canvas drawer. */}
      {!isDesktop && !canvas.isFullscreen && detail && !canvas.isDrawerOpen ? (
        <button
          type="button"
          onClick={canvas.focus}
          className="fixed bottom-24 right-4 z-30 flex items-center gap-2 rounded-sm bg-[var(--tm-navy)] px-4 py-2.5 font-bold text-[12px] uppercase tracking-wide text-white shadow-lg lg:hidden"
        >
          <LayoutDashboardIcon className="size-4" />
          View article
        </button>
      ) : null}

      {/* Mobile: canvas as a slide-over drawer. */}
      {!isDesktop && !canvas.isFullscreen && canvas.isDrawerOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Close canvas"
            className="absolute inset-0 bg-black/40"
            onClick={canvas.closeDrawer}
          />
          <div className="relative ml-auto flex h-full w-full max-w-md flex-col bg-[var(--tm-body-bg)] shadow-xl">
            {canvasBody}
          </div>
        </div>
      ) : null}

      {/* Fullscreen — canvas takes the whole viewport; chat stays mounted behind it. */}
      {canvas.isFullscreen ? (
        <div className="fixed inset-0 z-50 bg-[var(--tm-body-bg)]">{canvasBody}</div>
      ) : null}
    </div>
  );
}

function EditorialChatHero({ title }: { readonly title?: string }) {
  return (
    <div className="tm-fade-in-up flex w-full flex-col items-center gap-3 text-center">
      <span className="inline-flex items-center gap-1.5 rounded-sm bg-[var(--tm-navy)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow-[var(--tm-shadow-xs)]">
        Editorial Desk · Internal
      </span>
      <h1 className="text-balance font-bold text-xl leading-tight tracking-tight text-[var(--tm-text)] sm:text-2xl">
        Edit with the agent
      </h1>
      <p className="max-w-md text-pretty text-[var(--tm-text-muted)] text-sm">
        {title ? (
          <>
            Ask for changes to <span className="font-semibold text-[var(--tm-navy)]">“{title}”</span>{" "}
            — revisions stream into the canvas on the right.
          </>
        ) : (
          "Ask for changes to this draft — revisions stream into the canvas on the right."
        )}
      </p>
    </div>
  );
}
