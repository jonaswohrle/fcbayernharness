"use client";

/**
 * Shared state for the canvas pane: the single item currently on screen
 * (a dashboard or a saved artifact), an optimistic "pending" descriptor for the
 * in-progress build, and the drawer/fullscreen flags. Everything that opens or
 * mutates the canvas goes through `useCanvas()` so there is one owner of canvas
 * state — `agent-chat.tsx` is the only place that decides *what* to show.
 */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { ArtifactKind, ArtifactPayload } from "@/lib/artifacts";
import type { FinalAnswerPayload } from "@/lib/final-answer";
import type { AnswerMode } from "./mode-toggle";

/**
 * A dashboard built from a `finalize_answer` payload. Holds the visual blocks
 * (charts / table / cards / key observations) that used to render inline in the
 * chat. The chat now keeps only the prose summary + an affordance to focus this.
 */
export type DashboardCanvasItem = {
  readonly type: "dashboard";
  readonly id: string;
  readonly title: string;
  readonly payload: FinalAnswerPayload;
  readonly mode: AnswerMode;
};

/**
 * A saved artifact (report / article / watchlist / digest). Rendered via
 * {@link ArtifactPane}. `payload` is present when opened from the Library;
 * otherwise the canvas fetches it by `id`. `nonce` changes on every (re)save so
 * an in-place revision of the same artifact id forces the canvas to refetch.
 */
export type ArtifactCanvasItem = {
  readonly type: "artifact";
  readonly id: string;
  readonly title?: string;
  readonly kind?: ArtifactKind;
  readonly payload?: ArtifactPayload;
  readonly justSaved?: boolean;
  readonly nonce?: number;
};

export type CanvasItem = DashboardCanvasItem | ArtifactCanvasItem;

/**
 * What the agent is currently producing, surfaced as an optimistic skeleton in
 * the canvas so the right pane feels alive while a dashboard / report is being
 * built — then transitions smoothly when the real item lands.
 */
export type CanvasPending = {
  readonly kind: "dashboard" | ArtifactKind;
  readonly title?: string;
};

type ShowOptions = {
  /** Open the mobile slide-over drawer (no effect on desktop split). */
  readonly openDrawer?: boolean;
  /** Enter fullscreen immediately (e.g. popping a saved report open). */
  readonly fullscreen?: boolean;
};

type CanvasContextValue = {
  readonly item: CanvasItem | null;
  readonly pending: CanvasPending | null;
  readonly isDrawerOpen: boolean;
  readonly isFullscreen: boolean;
  readonly showItem: (item: CanvasItem, opts?: ShowOptions) => void;
  /** Mark that the agent is producing something for the canvas (optimistic). */
  readonly setPending: (pending: CanvasPending | null) => void;
  /** Bring the current canvas item into view (opens the mobile drawer). */
  readonly focus: () => void;
  readonly clear: () => void;
  readonly openDrawer: () => void;
  readonly closeDrawer: () => void;
  readonly setFullscreen: (value: boolean) => void;
  readonly toggleFullscreen: () => void;
};

const CanvasContext = createContext<CanvasContextValue | null>(null);

export function CanvasProvider({ children }: { readonly children: ReactNode }) {
  const [item, setItem] = useState<CanvasItem | null>(null);
  const [pending, setPendingState] = useState<CanvasPending | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const showItem = useCallback((next: CanvasItem, opts?: ShowOptions) => {
    setItem(next);
    // A real item just landed — drop any optimistic skeleton.
    setPendingState(null);
    if (opts?.openDrawer) setIsDrawerOpen(true);
    if (opts?.fullscreen) setIsFullscreen(true);
  }, []);

  const setPending = useCallback((next: CanvasPending | null) => setPendingState(next), []);

  const focus = useCallback(() => setIsDrawerOpen(true), []);
  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const clear = useCallback(() => {
    setItem(null);
    setPendingState(null);
    setIsDrawerOpen(false);
    setIsFullscreen(false);
  }, []);

  const setFullscreen = useCallback((value: boolean) => setIsFullscreen(value), []);
  const toggleFullscreen = useCallback(() => setIsFullscreen((v) => !v), []);

  const value = useMemo<CanvasContextValue>(
    () => ({
      item,
      pending,
      isDrawerOpen,
      isFullscreen,
      showItem,
      setPending,
      focus,
      clear,
      openDrawer,
      closeDrawer,
      setFullscreen,
      toggleFullscreen,
    }),
    [
      item,
      pending,
      isDrawerOpen,
      isFullscreen,
      showItem,
      setPending,
      focus,
      clear,
      openDrawer,
      closeDrawer,
      setFullscreen,
      toggleFullscreen,
    ],
  );

  return <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>;
}

export function useCanvas(): CanvasContextValue {
  const ctx = useContext(CanvasContext);
  if (!ctx) {
    throw new Error("useCanvas must be used within a CanvasProvider");
  }
  return ctx;
}

/** Whether a final-answer payload carries any visual block worth a canvas. */
export function hasDashboardVisuals(payload: FinalAnswerPayload): boolean {
  return payload.charts.length > 0 || Boolean(payload.table) || payload.cards.length > 0;
}
