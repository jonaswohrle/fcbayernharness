"use client";

/**
 * The chat thread list plus its persistence hook (`useChatThreads`). Threads
 * live entirely in the browser (localStorage) — each remembers the Eve session
 * id + continuation token so reopening one resumes the durable session. The
 * bootstrap cache makes lazy state init run exactly once per page load, which
 * also keeps server and first client render aligned (see the hydration gate in
 * agent-chat.tsx).
 */
import { MessageSquarePlusIcon, PanelLeftIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ChatThread = {
  readonly id: string;
  readonly title: string;
  readonly sessionId?: string;
  readonly streamIndex: number;
  /**
   * Eve continuation token for the parked session. Persisted so reopening a
   * saved chat can resume durably; without it the chat starts cleanly (Eve's
   * continue-session route requires a token).
   */
  readonly continuationToken?: string;
  readonly createdAt: number;
};

export type ThreadSession = {
  readonly sessionId?: string;
  readonly streamIndex: number;
  readonly continuationToken?: string;
};

const STORAGE_KEY = "football0.chats.v1";

/** Client-only bootstrap cache so lazy state init runs once per page load. */
let bootstrapCache: { threads: ChatThread[]; activeId: string } | null = null;

function bootstrapChatThreads(): { threads: ChatThread[]; activeId: string } {
  if (bootstrapCache) return bootstrapCache;
  if (typeof window === "undefined") {
    bootstrapCache = { threads: [], activeId: "" };
    return bootstrapCache;
  }
  try {
    const stored = loadChatThreads();
    if (stored.length === 0) {
      const first = createThread();
      saveChatThreads([first]);
      bootstrapCache = { threads: [first], activeId: first.id };
    } else {
      bootstrapCache = { threads: stored, activeId: stored[0]!.id };
    }
  } catch {
    const first = createThread();
    bootstrapCache = { threads: [first], activeId: first.id };
  }
  return bootstrapCache!;
}

export function loadChatThreads(): ChatThread[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatThread[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChatThreads(threads: ChatThread[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  } catch {
    // Quota / privacy mode — keep in-memory state; chats won't survive reload.
  }
}

export function createThread(title = "New chat"): ChatThread {
  return {
    id: crypto.randomUUID(),
    title,
    streamIndex: 0,
    createdAt: Date.now(),
  };
}

export function ChatSidebar({
  threads,
  activeId,
  collapsed,
  onToggleCollapsed,
  onSelect,
  onNew,
  onRename,
  onDelete,
}: {
  readonly threads: readonly ChatThread[];
  readonly activeId: string;
  readonly collapsed: boolean;
  readonly onToggleCollapsed: () => void;
  readonly onSelect: (id: string) => void;
  readonly onNew: () => void;
  readonly onRename: (id: string, title: string) => void;
  readonly onDelete: (id: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const startRename = (thread: ChatThread) => {
    setEditingId(thread.id);
    setEditTitle(thread.title);
  };

  const commitRename = () => {
    if (editingId && editTitle.trim()) {
      onRename(editingId, editTitle.trim());
    }
    setEditingId(null);
  };

  if (collapsed) {
    return (
      <aside className="flex w-12 shrink-0 flex-col items-center gap-1 border-r border-[var(--tm-border)] bg-[var(--tm-box-bg)] py-2">
        <Button onClick={onToggleCollapsed} size="icon-sm" variant="ghost" aria-label="Expand sidebar">
          <PanelLeftIcon className="size-4" />
        </Button>
        <Button onClick={onNew} size="icon-sm" variant="ghost" aria-label="New chat">
          <MessageSquarePlusIcon className="size-4" />
        </Button>
      </aside>
    );
  }

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-[var(--tm-border)] bg-[var(--tm-box-bg)]">
      <div className="flex items-center gap-2 px-2 py-2">
        <Button
          onClick={onNew}
          size="sm"
          variant="outline"
          className="h-8 flex-1 justify-start gap-2 text-[12px]"
          aria-label="New chat"
        >
          <MessageSquarePlusIcon className="size-4" />
          New chat
        </Button>
        <Button onClick={onToggleCollapsed} size="icon-sm" variant="ghost" aria-label="Collapse sidebar">
          <PanelLeftIcon className="size-4" />
        </Button>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 pb-2">
        {threads.length === 0 ? (
          <p className="px-2 py-4 text-center text-muted-foreground text-xs">No chats yet</p>
        ) : (
          <ul className="space-y-0.5">
            {threads.map((thread) => (
              <li key={thread.id}>
                {editingId === thread.id ? (
                  <input
                    autoFocus
                    className="w-full rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-2 py-1.5 text-[13px] outline-none focus:border-[var(--tm-blue)] focus:ring-2 focus:ring-[var(--tm-blue-bright)]/40"
                    value={editTitle}
                    onBlur={commitRename}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitRename();
                      if (e.key === "Escape") setEditingId(null);
                    }}
                  />
                ) : (
                  <div
                    className={cn(
                      "group flex items-center gap-1 rounded-sm border-l-2",
                      thread.id === activeId
                        ? "border-[var(--tm-blue-bright)] bg-[var(--tm-row-hover)]"
                        : "border-transparent hover:bg-[var(--tm-table-header-bg)]",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelect(thread.id)}
                      className={cn(
                        "min-w-0 flex-1 truncate px-2 py-2 text-left text-[13px]",
                        thread.id === activeId
                          ? "font-semibold text-[var(--tm-text)]"
                          : "text-[var(--tm-text-muted)]",
                      )}
                    >
                      {thread.title}
                    </button>
                    <div className="flex opacity-0 group-hover:opacity-100">
                      <Button
                        onClick={() => startRename(thread)}
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Rename"
                      >
                        <PencilIcon className="size-3" />
                      </Button>
                      <Button
                        onClick={() => onDelete(thread.id)}
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Delete"
                      >
                        <Trash2Icon className="size-3" />
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </nav>
    </aside>
  );
}

export function useChatThreads() {
  const [threads, setThreads] = useState<ChatThread[]>(() => bootstrapChatThreads().threads);
  const [activeId, setActiveId] = useState<string>(() => bootstrapChatThreads().activeId);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const persist = useCallback((next: ChatThread[]) => {
    setThreads(next);
    saveChatThreads(next);
  }, []);

  const updateActiveSession = useCallback(
    (session: ThreadSession) => {
      persist(
        threads.map((t) =>
          t.id === activeId
            ? {
                ...t,
                sessionId: session.sessionId,
                streamIndex: session.streamIndex,
                continuationToken: session.continuationToken,
              }
            : t,
        ),
      );
    },
    [activeId, persist, threads],
  );

  const setTitleFromMessage = useCallback(
    (text: string) => {
      const title = text.trim().slice(0, 48) + (text.length > 48 ? "…" : "");
      persist(threads.map((t) => (t.id === activeId && t.title === "New chat" ? { ...t, title } : t)));
    },
    [activeId, persist, threads],
  );

  return {
    threads,
    activeId,
    activeThread: threads.find((t) => t.id === activeId),
    sidebarCollapsed,
    setSidebarCollapsed,
    selectThread: setActiveId,
    updateActiveSession,
    setTitleFromMessage,
    newThread: () => {
      const t = createThread();
      persist([t, ...threads]);
      setActiveId(t.id);
    },
    renameThread: (id: string, title: string) => {
      persist(threads.map((t) => (t.id === id ? { ...t, title } : t)));
    },
    deleteThread: (id: string) => {
      const next = threads.filter((t) => t.id !== id);
      if (next.length === 0) {
        const t = createThread();
        persist([t]);
        setActiveId(t.id);
      } else {
        persist(next);
        if (activeId === id) setActiveId(next[0].id);
      }
    },
  };
}
