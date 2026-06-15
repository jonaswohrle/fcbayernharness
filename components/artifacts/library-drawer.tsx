"use client";

/**
 * The Library slide-over: lists every saved artifact (from GET /api/artifacts)
 * and previews the selected one with ArtifactPane, with an Export to JSON action.
 * Opening an item hands it back to the workspace so it lands in the main canvas.
 */
import { useCallback, useEffect, useState } from "react";
import { X, Download, FileText, Newspaper, ListChecks, Mail } from "lucide-react";
import { ArtifactPane } from "@/components/artifacts/artifact-pane";
import type { ArtifactKind, SavedArtifact } from "@/lib/artifacts";

const KIND_ICON: Record<
  ArtifactKind,
  React.ComponentType<{ className?: string; style?: React.CSSProperties }>
> = {
  report: FileText,
  article: Newspaper,
  watchlist: ListChecks,
  digest: Mail,
};

const KIND_LABEL: Record<ArtifactKind, string> = {
  report: "Report",
  article: "Article",
  watchlist: "Watchlist",
  digest: "Digest",
};

function downloadJson(artifact: SavedArtifact) {
  const blob = new Blob([JSON.stringify(artifact, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${artifact.kind}-${artifact.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function LibraryDrawer({
  open,
  onOpenChange,
  onOpen,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /**
   * When provided, opening an item delegates to the caller (e.g. to show it in
   * the chat-side artifact pane) and closes the drawer instead of previewing
   * inline.
   */
  readonly onOpen?: (artifact: SavedArtifact) => void;
}) {
  const [artifacts, setArtifacts] = useState<SavedArtifact[]>([]);
  const [selected, setSelected] = useState<SavedArtifact | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/artifacts");
      const data = await res.json();
      if (data.ok) setArtifacts(data.artifacts as SavedArtifact[]);
      else setError(data.error ?? "Failed to load library.");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      load();
      setSelected(null);
    }
  }, [open, load]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close library"
        className="absolute inset-0 bg-black/40"
        onClick={() => onOpenChange(false)}
      />
      <aside
        className="relative flex h-full w-full max-w-2xl flex-col overflow-hidden shadow-xl"
        style={{ background: "var(--tm-body-bg, #ccc)" }}
      >
        <header
          className="flex items-center justify-between px-4 py-3"
          style={{ background: "var(--tm-navy)", color: "var(--tm-text-on-navy, #fff)" }}
        >
          <h2 className="font-bold text-base uppercase tracking-wide">
            {selected ? KIND_LABEL[selected.kind] : "Library"}
          </h2>
          <div className="flex items-center gap-2">
            {selected ? (
              <>
                <button
                  type="button"
                  className="flex items-center gap-1 px-2 py-1 text-xs uppercase"
                  style={{ background: "var(--tm-blue)", color: "#fff" }}
                  onClick={() => downloadJson(selected)}
                >
                  <Download className="size-3.5" /> Export
                </button>
                <button
                  type="button"
                  className="px-2 py-1 text-xs uppercase underline"
                  onClick={() => setSelected(null)}
                >
                  Back
                </button>
              </>
            ) : null}
            <button type="button" aria-label="Close" onClick={() => onOpenChange(false)}>
              <X className="size-5" />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {selected ? (
            <ArtifactPane payload={selected.payload} />
          ) : loading ? (
            <p className="text-sm" style={{ color: "var(--tm-text-muted)" }}>
              Loading…
            </p>
          ) : error ? (
            <p className="text-sm" style={{ color: "var(--tm-value-down)" }}>
              {error}
            </p>
          ) : artifacts.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--tm-text-muted)" }}>
              No saved artifacts yet. Save a report, watchlist, digest, or article from the chat.
            </p>
          ) : (
            <ul className="space-y-2">
              {artifacts.map((a) => {
                const Icon = KIND_ICON[a.kind];
                return (
                  <li key={a.id}>
                    <div
                      className="flex items-center gap-3 p-3"
                      style={{ background: "var(--tm-table-bg, #fff)", border: "1px solid var(--tm-border)" }}
                    >
                      <Icon className="size-5 shrink-0" style={{ color: "var(--tm-navy)" }} />
                      <button
                        type="button"
                        className="min-w-0 flex-1 text-left"
                        onClick={() => {
                          if (onOpen) {
                            onOpen(a);
                            onOpenChange(false);
                          } else {
                            setSelected(a);
                          }
                        }}
                      >
                        <p className="truncate font-semibold text-sm" style={{ color: "var(--tm-navy)" }}>
                          {a.title}
                        </p>
                        <p className="text-xs uppercase tracking-wide" style={{ color: "var(--tm-text-muted)" }}>
                          {KIND_LABEL[a.kind]}
                          {a.status ? ` · ${a.status}` : ""}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label="Export JSON"
                        className="shrink-0 p-1"
                        onClick={() => downloadJson(a)}
                      >
                        <Download className="size-4" style={{ color: "var(--tm-link)" }} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
