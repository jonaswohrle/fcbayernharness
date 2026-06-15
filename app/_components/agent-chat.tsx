"use client";

/**
 * The chat + canvas workspace — the app's primary surface. `AgentChat` wires the
 * canvas provider; `AgentWorkspace` lays out the header, thread sidebar, the
 * resizable chat column and the canvas pane (desktop split, mobile drawer,
 * fullscreen). `ChatPane` owns the live Eve session.
 *
 * The important architectural rule lives here: ChatPane is the SINGLE place that
 * pushes content to the canvas. It derives the latest dashboard / saved artifact
 * by scanning the conversation (not by letting child views push on mount), so a
 * dashboard is shown exactly once whether it's the first turn or a follow-up —
 * the double-push from per-message views was a flicker source. The same scan
 * also feeds the canvas's optimistic "pending" skeleton from in-flight tools.
 */
import { useEveAgent } from "eve/react";
import type { EveDynamicToolPart, EveMessage } from "eve/react";
import { AlertCircleIcon, LayersIcon, LayoutDashboardIcon, LibraryIcon } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  PromptInput,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { LibraryDrawer } from "@/components/artifacts/library-drawer";
import { ChatSidebar, useChatThreads } from "@/components/chat/chat-sidebar";
import { AppHeader } from "@/components/tm/app-header";
import { ArtifactKindSchema, type ArtifactKind, type SavedArtifact } from "@/lib/artifacts";
import { getFinalAnswer, type FinalAnswerPayload } from "@/lib/final-answer";
import { cn } from "@/lib/utils";
import { AgentMessage } from "./agent-message";
import { CanvasPane } from "./canvas";
import { type CanvasPending, CanvasProvider, hasDashboardVisuals, useCanvas } from "./canvas-context";
import { SuggestionChips } from "./final-answer-view";
import { DEFAULT_PERSONA, PERSONAS, type PersonaId } from "@/lib/personas";
import { type AnswerMode, ModeToggle } from "./mode-toggle";
import { PersonaToggle } from "./persona-toggle";
import { WorkingPlaceholder } from "./working-indicator";

const AGENT_NAME = "Football Harness";
const CHAT_WIDTH_KEY = "football0.canvas.chatWidth.v1";
const CHAT_WIDTH_DEFAULT = 33;
const CHAT_WIDTH_MIN = 22;
const CHAT_WIDTH_MAX = 60;

export type ThreadSession = {
  readonly sessionId?: string;
  readonly streamIndex: number;
  readonly continuationToken?: string;
};

/** A viewable artifact saved by a write tool during this turn. */
export type SavedRef = { readonly id: string; readonly kind: ArtifactKind; readonly title?: string };

/**
 * Scan the conversation for write-tool outputs that persisted a viewable
 * artifact (report / article / watchlist / digest). The output shape is the
 * tool's `{ ok, artifactId, kind, title }` return, so detection is independent
 * of the (persona-gated) tool name.
 */
function extractSaves(messages: readonly EveMessage[]): SavedRef[] {
  const saves: SavedRef[] = [];
  for (const message of messages) {
    if (message.role !== "assistant") continue;
    for (const part of message.parts) {
      if (part.type !== "dynamic-tool" || part.state !== "output-available") continue;
      const output = part.output as
        | { ok?: unknown; artifactId?: unknown; kind?: unknown; title?: unknown }
        | null
        | undefined;
      if (!output || output.ok !== true || typeof output.artifactId !== "string") continue;
      const kind = ArtifactKindSchema.safeParse(output.kind);
      if (!kind.success) continue;
      saves.push({
        id: output.artifactId,
        kind: kind.data,
        title: typeof output.title === "string" ? output.title : undefined,
      });
    }
  }
  return saves;
}

/** The latest dashboard that should be shown in the canvas. */
type DashboardRef = {
  readonly id: string;
  readonly payload: FinalAnswerPayload;
  readonly title: string;
};

/**
 * Derive a human-readable title from a finalize_answer payload, mirroring the
 * logic in FinalAnswerView so the canvas header is consistent.
 */
function deriveDashboardTitle(payload: FinalAnswerPayload): string {
  if (payload.table?.title) return payload.table.title;
  if (payload.charts[0]?.title) return payload.charts[0].title;
  const first = payload.answer.split(/[.\n]/)[0]?.trim() ?? "";
  return first.length > 80 ? `${first.slice(0, 77)}…` : first || "Dashboard";
}

/**
 * Scan the conversation for the most recent completed `finalize_answer` tool
 * call whose payload contains visual blocks (charts / table / cards). Messages
 * and parts are traversed in reverse so the latest result is found first.
 *
 * Returns null when the most-recent finalize has no visuals (prose-only answer)
 * — the canvas should stay as-is in that case.
 */
function extractLatestDashboard(messages: readonly EveMessage[]): DashboardRef | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message.role !== "assistant") continue;
    // Scan parts in reverse so the last finalize call in a message wins.
    for (let j = message.parts.length - 1; j >= 0; j--) {
      const part = message.parts[j];
      if (part.type !== "dynamic-tool") continue;
      if (!part.toolName.toLowerCase().includes("finalize")) continue;
      if (part.state !== "output-available") continue;
      const payload = getFinalAnswer(part.output);
      if (!payload) continue;
      // Prose-only answer: stop searching — the canvas should not be updated.
      if (!hasDashboardVisuals(payload)) return null;
      return { id: part.toolCallId, payload, title: deriveDashboardTitle(payload) };
    }
    // We found the most recent assistant message; no need to look further back.
    break;
  }
  return null;
}

function clampChatWidth(value: number): number {
  if (!Number.isFinite(value)) return CHAT_WIDTH_DEFAULT;
  return Math.min(CHAT_WIDTH_MAX, Math.max(CHAT_WIDTH_MIN, value));
}

type ToolState = EveDynamicToolPart["state"];

function isToolDone(state: ToolState): boolean {
  return state === "output-available" || state === "output-denied" || state === "output-error";
}

/** Classify a write-tool name into the artifact kind it persists, if any. */
function artifactKindForTool(name: string): ArtifactKind | null {
  const n = name.toLowerCase();
  if (n.includes("watchlist")) return "watchlist";
  if (n.includes("digest")) return "digest";
  if (
    n.includes("article") ||
    n.includes("publish") ||
    n.includes("headline") ||
    n.includes("dek") ||
    n.includes("draft") ||
    n.includes("revis") ||
    n.includes("quote")
  ) {
    return "article";
  }
  if (n.includes("report")) return "report";
  if (n.includes("save")) return "report";
  return null;
}

/**
 * Infer what the canvas is about to receive from the live tool activity, so the
 * right pane can show an optimistic skeleton while it's produced:
 *   - an in-flight write tool (save_report, create_article_draft, …) → its kind
 *   - a chart being built before finalize lands → a dashboard
 * Returns null once the producing tool has finished (the real item then lands
 * via `showItem`, which clears the pending skeleton).
 */
function deriveCanvasPending(messages: readonly EveMessage[]): CanvasPending | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message.role !== "assistant") continue;

    let hasChart = false;
    let finalizeDone = false;
    let activeArtifact: ArtifactKind | null = null;

    for (const part of message.parts) {
      if (part.type !== "dynamic-tool") continue;
      const name = part.toolName.toLowerCase();
      if (name.includes("finalize")) {
        if (isToolDone(part.state)) finalizeDone = true;
        continue;
      }
      if (name.includes("create_chart") || name.includes("chart")) {
        hasChart = true;
        continue;
      }
      const kind = artifactKindForTool(name);
      if (kind && !isToolDone(part.state)) {
        activeArtifact = kind;
      }
    }

    if (activeArtifact) return { kind: activeArtifact };
    if (hasChart && !finalizeDone) return { kind: "dashboard" };
    return null;
  }
  return null;
}

/** Whether the assistant has produced anything renderable in its latest turn yet. */
function assistantHasContent(messages: readonly EveMessage[]): boolean {
  const last = messages[messages.length - 1];
  if (!last || last.role !== "assistant") return false;
  return last.parts.some((p) => p.type !== "step-start");
}

export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isDesktop;
}

export type ChatPaneProps = {
  readonly mode: AnswerMode;
  readonly persona: PersonaId;
  readonly initialSession?: ThreadSession;
  readonly onSessionUpdate: (session: ThreadSession) => void;
  readonly onFirstMessage: (text: string) => void;
  readonly onArtifactSaved: (ref: SavedRef, nonce: number) => void;
  /**
   * Bind the chat to a specific editorial draft. Injected into `clientContext`
   * so the internal-persona write-tools default their target to this draft (see
   * `agent/lib/persona-context.ts` → `draftIdFromMessages`).
   */
  readonly draftId?: string;
  /** Replace the default empty-state hero (e.g. an editorial draft intro). */
  readonly hero?: ReactNode;
  /** Override the persona's starter suggestion chips. */
  readonly suggestions?: readonly { readonly label: string; readonly prompt: string }[];
  /** Override the composer placeholder. */
  readonly placeholder?: string;
  /** Show the "same harness" composition cue atop the conversation (default true). */
  readonly showHarnessCue?: boolean;
};

export function ChatPane({
  mode,
  persona,
  initialSession,
  onSessionUpdate,
  onFirstMessage,
  onArtifactSaved,
  draftId,
  hero,
  suggestions,
  placeholder,
  showHarnessCue = true,
}: ChatPaneProps) {
  const modeRef = useRef(mode);
  const personaRef = useRef(persona);
  const draftIdRef = useRef(draftId);
  modeRef.current = mode;
  personaRef.current = persona;
  draftIdRef.current = draftId;
  const personaDef = PERSONAS[persona];

  // Only resume a stored session when we have its continuation token. Resuming
  // with just a sessionId hits Eve's continue-session route, which rejects with
  // "Missing or empty 'continuationToken'". Without a token we start cleanly.
  const resumable = Boolean(initialSession?.continuationToken && initialSession?.sessionId);

  const agent = useEveAgent({
    initialSession: resumable
      ? {
          sessionId: initialSession?.sessionId,
          streamIndex: initialSession?.streamIndex ?? 0,
          continuationToken: initialSession?.continuationToken,
        }
      : undefined,
    onSessionChange: (session) => {
      onSessionUpdate({
        sessionId: session.sessionId,
        streamIndex: session.streamIndex,
        continuationToken: session.continuationToken,
      });
    },
    prepareSend: (input) => ({
      ...input,
      clientContext: {
        mode: modeRef.current,
        persona: personaRef.current,
        ...(draftIdRef.current ? { draftId: draftIdRef.current } : {}),
      },
    }),
  });

  const isBusy = agent.status === "submitted" || agent.status === "streaming";
  const isEmpty = agent.data.messages.length === 0;

  // Drive the canvas's optimistic skeleton from live tool activity, and show a
  // pre-stream placeholder so a freshly-submitted turn never looks frozen.
  const { setPending: setCanvasPending, showItem } = useCanvas();
  const pendingKind = useMemo<CanvasPending["kind"] | null>(
    () => deriveCanvasPending(agent.data.messages)?.kind ?? null,
    [agent.data.messages],
  );
  useEffect(() => {
    if (isBusy && pendingKind) setCanvasPending({ kind: pendingKind });
    else if (!isBusy) setCanvasPending(null);
  }, [isBusy, pendingKind, setCanvasPending]);
  const showPlaceholder = isBusy && !assistantHasContent(agent.data.messages);

  // Push dashboard visuals to the canvas whenever a new completed
  // finalize_answer with visual blocks arrives in the conversation. This runs
  // at the ChatPane level so it fires regardless of whether FinalAnswerView
  // is freshly mounting or just receiving updated props — covering both the
  // first turn and every follow-up turn in the same session.
  const latestDashboard = useMemo(
    () => extractLatestDashboard(agent.data.messages),
    [agent.data.messages],
  );
  const seenDashboardIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!latestDashboard) return;
    if (latestDashboard.id === seenDashboardIdRef.current) return;
    seenDashboardIdRef.current = latestDashboard.id;
    showItem(
      {
        type: "dashboard",
        id: latestDashboard.id,
        title: latestDashboard.title,
        payload: latestDashboard.payload,
        mode,
      },
      { openDrawer: false },
    );
  }, [latestDashboard, showItem, mode]);

  // Surface saved artifacts to the canvas. Track the running count so that an
  // in-place revision of the SAME artifact id (e.g. update_article_draft) still
  // re-pushes — the canvas stays bound to the report being edited.
  const saves = useMemo(() => extractSaves(agent.data.messages), [agent.data.messages]);
  const seenCountRef = useRef(0);
  useEffect(() => {
    if (saves.length > seenCountRef.current) {
      const latest = saves[saves.length - 1];
      onArtifactSaved(latest, saves.length);
      seenCountRef.current = saves.length;
    }
  }, [saves, onArtifactSaved]);

  const submitText = async (text: string) => {
    const value = text.trim();
    if (!value || isBusy) return;
    if (isEmpty) onFirstMessage(value);
    await agent.send({ message: value });
  };

  const handleSubmit = (message: PromptInputMessage) => void submitText(message.text);

  const composer = (
    <PromptInput onSubmit={handleSubmit}>
      <PromptInputTextarea
        placeholder={
          placeholder ??
          (mode === "demo"
            ? "Ask anything — I'll answer and show how…"
            : "Ask about any Bundesliga club, player, or transfer…")
        }
      />
      <PromptInputSubmit onStop={agent.stop} status={agent.status} />
    </PromptInput>
  );

  return (
    <>
      {agent.error ? (
        <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pt-3 sm:px-6">
          <div className="flex items-start gap-3 rounded-sm border border-[var(--tm-border)] border-l-[3px] border-l-[var(--tm-red)] bg-[var(--tm-box-bg)] px-3 py-2.5 text-sm">
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-[var(--tm-red)]" />
            <div>
              <p className="font-bold text-[var(--tm-text)]">Request failed</p>
              <p className="mt-0.5 text-[var(--tm-text-muted)]">{agent.error.message}</p>
            </div>
          </div>
        </div>
      ) : null}

      {isEmpty ? null : (
        <Conversation className="min-h-0 flex-1">
          <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-4 py-6 sm:px-6">
            {showHarnessCue ? <PersonaHarnessCue persona={persona} /> : null}
            {agent.data.messages.map((message, index) => (
              <AgentMessage
                canRespond={!isBusy}
                isStreaming={agent.status === "streaming" && index === agent.data.messages.length - 1}
                key={message.id}
                message={message}
                mode={mode}
                onInputResponses={(inputResponses) => agent.send({ inputResponses })}
              />
            ))}
            {showPlaceholder ? (
              <WorkingPlaceholder label={agent.status === "submitted" ? "Starting…" : "Thinking…"} />
            ) : null}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
      )}

      <div
        className={cn(
          "mx-auto w-full px-4 sm:px-6",
          isEmpty
            ? "flex max-w-2xl flex-1 flex-col items-center justify-center gap-8 pb-[8vh]"
            : "max-w-3xl shrink-0 pb-6",
        )}
      >
        {isEmpty
          ? (hero ?? (
              <div className="tm-fade-in-up flex w-full flex-col items-center gap-3 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-sm bg-[var(--tm-navy)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow-[var(--tm-shadow-xs)]">
                  {AGENT_NAME} · {personaDef.label}
                </span>
                <h1 className="text-balance font-bold text-2xl leading-tight tracking-tight text-[var(--tm-text)] sm:text-3xl">
                  {personaDef.tagline}
                </h1>
                <p className="max-w-md text-pretty text-[var(--tm-text-muted)] text-sm sm:text-base">
                  Ask about any Bundesliga club, player, market value or transfer — your dashboards
                  and reports open in the canvas.
                </p>
              </div>
            ))
          : null}

        <div className="w-full">{composer}</div>

        {isEmpty ? (
          <SuggestionChips
            disabled={isBusy}
            onSelect={(p) => void submitText(p)}
            suggestions={suggestions ?? personaDef.suggestions}
          />
        ) : null}
      </div>
    </>
  );
}

/**
 * A subtle, in-product cue for the "same harness, different composition"
 * strategy: the Fan / Scout / Internal personas are not three agents but one
 * harness reused, differing only in which skills and write-tools they compose.
 * Surfacing the composed shape (and the read-only vs write distinction) lets
 * the strategy read while using the app, without a heavy explainer.
 */
function PersonaHarnessCue({ persona }: { readonly persona: PersonaId }) {
  const def = PERSONAS[persona];
  const writeCount = def.writeTools.length;
  const composition =
    writeCount === 0
      ? "read-only"
      : `${writeCount} write-tool${writeCount === 1 ? "" : "s"}`;

  return (
    <div className="mt-1 flex flex-col items-center gap-1.5">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--tm-text-muted)] shadow-[var(--tm-shadow-xs)]">
        <LayersIcon className="size-3 text-[var(--tm-link)]" />
        Same harness · composed for the {def.label}
      </span>
      <span className="text-[11px] text-[var(--tm-text-muted)]">
        {def.skills.length} skills · {composition} · shared semantic layer
      </span>
    </div>
  );
}

export function AgentChat() {
  return (
    <CanvasProvider>
      <AgentWorkspace />
    </CanvasProvider>
  );
}

function AgentWorkspace() {
  const [mode, setMode] = useState<AnswerMode>("customer");
  const [persona, setPersona] = useState<PersonaId>(DEFAULT_PERSONA);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const chat = useChatThreads();
  const canvas = useCanvas();
  const isDesktop = useIsDesktop();

  // Gate the interactive workspace behind a mount flag so the server render and
  // the first client render are identical (both the loading shell). Chat threads
  // bootstrap synchronously on the client (crypto.randomUUID), so without this
  // gate the server (no threads → shell) and client (threads → full UI) diverge
  // and React throws a hydration mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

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

  const showItem = canvas.showItem;
  const handleArtifactSaved = useCallback(
    (ref: SavedRef, nonce: number) => {
      showItem(
        { type: "artifact", id: ref.id, kind: ref.kind, title: ref.title, justSaved: true, nonce },
        { openDrawer: true },
      );
    },
    [showItem],
  );

  const handleLibraryOpen = useCallback(
    (artifact: SavedArtifact) => {
      showItem(
        {
          type: "artifact",
          id: artifact.id,
          kind: artifact.kind,
          title: artifact.title,
          payload: artifact.payload,
        },
        { openDrawer: true },
      );
    },
    [showItem],
  );

  const openLibrary = useCallback(() => setLibraryOpen(true), []);

  const activeThread = chat.activeThread ?? chat.threads[0];

  if (!mounted || !activeThread) {
    return (
      <main className="flex h-dvh flex-col overflow-hidden bg-[var(--tm-body-bg)] text-[var(--tm-text)]">
        <AppHeader />
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-[var(--tm-text-muted)]">Loading…</p>
        </div>
      </main>
    );
  }

  const splitStyle = { "--chat-w": `${chatWidth}%` } as CSSProperties;

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-[var(--tm-body-bg)] text-[var(--tm-text)]">
      <AppHeader
        right={
          <>
            <PersonaToggle persona={persona} onChange={setPersona} />
            <ModeToggle mode={mode} onChange={setMode} />
            <button
              type="button"
              onClick={openLibrary}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-2.5 py-1.5 font-semibold text-[11px] uppercase tracking-wide text-[var(--tm-navy)] transition-colors hover:border-[var(--tm-navy)] hover:bg-[var(--tm-navy)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]"
              aria-label="Open Library"
            >
              <LibraryIcon className="size-4" />
              <span className="hidden sm:inline">Library</span>
            </button>
          </>
        }
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <ChatSidebar
          activeId={chat.activeId}
          collapsed={chat.sidebarCollapsed}
          onDelete={chat.deleteThread}
          onNew={chat.newThread}
          onRename={chat.renameThread}
          onSelect={chat.selectThread}
          onToggleCollapsed={() => chat.setSidebarCollapsed((v) => !v)}
          threads={chat.threads}
        />

        <div ref={splitRef} className="relative flex min-w-0 flex-1 overflow-hidden" style={splitStyle}>
          {/* LEFT — chat. Comfortable reading column on desktop; full width on mobile. */}
          <div className="flex min-h-0 w-full flex-col overflow-hidden lg:w-[var(--chat-w)] lg:min-w-[340px] lg:max-w-[60%]">
            <ChatPane
              key={`${activeThread.id}-${persona}`}
              mode={mode}
              persona={persona}
              initialSession={
                activeThread.sessionId || activeThread.continuationToken
                  ? {
                      sessionId: activeThread.sessionId,
                      streamIndex: activeThread.streamIndex,
                      continuationToken: activeThread.continuationToken,
                    }
                  : undefined
              }
              onArtifactSaved={handleArtifactSaved}
              onFirstMessage={chat.setTitleFromMessage}
              onSessionUpdate={chat.updateActiveSession}
            />
          </div>

          {/* Draggable divider (desktop only). */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize chat and canvas"
            onPointerDown={handleDividerDown}
            className="hidden w-1.5 shrink-0 cursor-col-resize bg-[var(--tm-border)] transition-colors hover:bg-[var(--tm-blue)] lg:block"
          />

          {/* RIGHT — canvas (desktop column). */}
          <div className="hidden min-h-0 min-w-0 flex-1 overflow-hidden border-l border-[var(--tm-border)] lg:flex">
            {isDesktop && !canvas.isFullscreen ? (
              <CanvasPane fullscreen={false} onOpenLibrary={openLibrary} />
            ) : null}
          </div>
        </div>
      </div>

      {/* Mobile: floating button to open the canvas drawer. */}
      {!isDesktop && !canvas.isFullscreen && canvas.item && !canvas.isDrawerOpen ? (
        <button
          type="button"
          onClick={canvas.focus}
          className="fixed bottom-24 right-4 z-30 flex items-center gap-2 rounded-sm bg-[var(--tm-navy)] px-4 py-2.5 font-bold text-[12px] uppercase tracking-wide text-white shadow-lg lg:hidden"
        >
          <LayoutDashboardIcon className="size-4" />
          {canvas.item.type === "artifact" ? "View report" : "View dashboard"}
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
            <CanvasPane fullscreen={false} onOpenLibrary={openLibrary} />
          </div>
        </div>
      ) : null}

      {/* Fullscreen — canvas takes the whole viewport; chat stays mounted behind it. */}
      {canvas.isFullscreen ? (
        <div className="fixed inset-0 z-50 bg-[var(--tm-body-bg)]">
          <CanvasPane fullscreen onOpenLibrary={openLibrary} />
        </div>
      ) : null}

      <LibraryDrawer open={libraryOpen} onOpenChange={setLibraryOpen} onOpen={handleLibraryOpen} />
    </main>
  );
}
