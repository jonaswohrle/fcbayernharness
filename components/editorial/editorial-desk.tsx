"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, RefreshCw, Sparkles } from "lucide-react";
import { CanvasProvider } from "@/app/_components/canvas-context";
import { AppHeader } from "@/components/tm/app-header";
import { Button } from "@/components/ui/button";
import { EditorialDetailSplit } from "./editorial-detail";
import { KanbanBoard } from "./kanban-board";
import type { DraftDetail, DraftView, ReaderTab } from "./types";

const POLL_MS = 1500;

/**
 * The Editorial Desk orchestrator. Two surfaces share one live data layer:
 *
 *  - No draft selected → a full-width **Kanban board** grouped by editorial
 *    phase (Drafting → Awaiting review → Revising → Published), fed by the
 *    drafts poll so cards move between columns as the workflow advances.
 *  - A draft selected → a **detail split**: a live internal-persona agent chat
 *    (left) and the editorial canvas (right), bound to the draft so the agent
 *    revises THIS article and the canvas updates from the detail poll.
 */
export function EditorialDesk({ initialDraftId }: { readonly initialDraftId?: string }) {
  const [queue, setQueue] = useState<DraftView[]>([]);
  const [published, setPublished] = useState<DraftView[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialDraftId ?? null);
  const [detail, setDetail] = useState<DraftDetail | null>(null);
  const [tab, setTab] = useState<ReaderTab>("read");
  const [diffRevisionId, setDiffRevisionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const tabRef = useRef(tab);
  tabRef.current = tab;
  const prevHeadRef = useRef<string | null>(null);
  const selectedRef = useRef<string | null>(selectedId);
  selectedRef.current = selectedId;

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  const loadList = useCallback(async () => {
    try {
      const res = await fetch("/api/editorial/drafts");
      const data = await res.json();
      if (data.ok) {
        setQueue(data.queue as DraftView[]);
        setPublished(data.published as DraftView[]);
      }
    } catch {
      /* transient — next poll retries */
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/editorial/draft/${id}`);
      const data = await res.json();
      if (!data.ok) return;
      const next = data as DraftDetail;
      setDetail(next);

      // Diff-first: when a new head revision lands, surface it on the Diff tab
      // (unless the editor is mid-edit).
      const head = next.draft.headRevisionId;
      const prev = prevHeadRef.current;
      if (prev !== null && head && head !== prev && tabRef.current !== "edit") {
        setDiffRevisionId(head);
        setTab("diff");
      }
      prevHeadRef.current = head;
    } catch {
      /* transient */
    }
  }, []);

  // Initial + interval polling of the board.
  useEffect(() => {
    void loadList();
    const t = window.setInterval(() => void loadList(), POLL_MS);
    return () => window.clearInterval(t);
  }, [loadList]);

  // Poll the selected draft's detail so the canvas stays live.
  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      prevHeadRef.current = null;
      return;
    }
    void loadDetail(selectedId);
    const t = window.setInterval(() => {
      if (selectedRef.current) void loadDetail(selectedRef.current);
    }, POLL_MS);
    return () => window.clearInterval(t);
  }, [selectedId, loadDetail]);

  const onSelect = useCallback((id: string) => {
    setSelectedId(id);
    setDetail(null);
    setTab("read");
    setDiffRevisionId(null);
    prevHeadRef.current = null;
    window.history.replaceState(null, "", `/internal/${id}`);
  }, []);

  const onBack = useCallback(() => {
    setSelectedId(null);
    setDetail(null);
    setTab("read");
    setDiffRevisionId(null);
    prevHeadRef.current = null;
    window.history.replaceState(null, "", "/internal");
  }, []);

  const refreshAll = useCallback(() => {
    void loadList();
    if (selectedRef.current) void loadDetail(selectedRef.current);
  }, [loadList, loadDetail]);

  async function simulate() {
    setSimulating(true);
    try {
      const res = await fetch("/api/editorial/simulate-rumor", { method: "POST" });
      const data = await res.json();
      flash(data.ok ? data.message : `Error: ${data.error}`);
      window.setTimeout(refreshAll, 800);
    } catch (err) {
      flash(err instanceof Error ? err.message : String(err));
    } finally {
      setSimulating(false);
    }
  }

  const phase = detail?.draft.phase ?? "unknown";
  const working = phase === "drafting" || phase === "revising";

  return (
    <div className="flex h-screen flex-col bg-[var(--tm-body-bg)] text-[var(--tm-text)]">
      <AppHeader
        brandLabel="Editorial Desk"
        right={
          <>
            {selectedId ? (
              <Button type="button" variant="outline" size="sm" onClick={onBack}>
                <ChevronLeft />
                <span className="hidden sm:inline">Board</span>
              </Button>
            ) : null}
            <Button type="button" size="sm" disabled={simulating} onClick={simulate}>
              <Sparkles className={simulating ? "animate-pulse" : undefined} />
              <span className="hidden sm:inline">Simulate rumour</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Refresh"
              onClick={refreshAll}
            >
              <RefreshCw className={loading ? "animate-spin" : undefined} />
            </Button>
          </>
        }
      />

      {toast ? (
        <div
          className="border-b border-[var(--tm-border)] bg-[var(--tm-row-hover)] px-5 py-2 text-[13px] text-[var(--tm-text)]"
          role="status"
        >
          {toast}
        </div>
      ) : null}

      {selectedId ? (
        <CanvasProvider key={selectedId}>
          <EditorialDetailSplit
            draftId={selectedId}
            detail={detail}
            tab={tab}
            onTabChange={setTab}
            diffRevisionId={diffRevisionId}
            onSelectRevision={setDiffRevisionId}
            working={working}
            onRefresh={refreshAll}
          />
        </CanvasProvider>
      ) : (
        <main className="min-h-0 flex-1">
          <KanbanBoard
            queue={queue}
            published={published}
            selectedId={selectedId}
            onSelect={onSelect}
            loading={loading}
          />
        </main>
      )}
    </div>
  );
}
