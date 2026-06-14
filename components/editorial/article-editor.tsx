"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Save } from "lucide-react";
import type { ArticlePayload } from "@/lib/artifacts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/**
 * Inline editor for the head payload. Writes an `editor`-authored revision via
 * POST /api/editorial/edit (no workflow resume). Only changed fields are sent.
 * Disabled while the agent is actively working to avoid clobbering its write.
 */
export function ArticleEditor({
  draftId,
  payload,
  disabled,
  onSaved,
}: {
  readonly draftId: string;
  readonly payload: ArticlePayload;
  readonly disabled: boolean;
  readonly onSaved: () => void;
}) {
  const [headline, setHeadline] = useState(payload.headline);
  const [dek, setDek] = useState(payload.dek ?? "");
  const [lede, setLede] = useState(payload.lede);
  const [body, setBody] = useState(payload.body);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Re-sync when the underlying head changes (e.g. agent wrote a new revision).
  useEffect(() => {
    setHeadline(payload.headline);
    setDek(payload.dek ?? "");
    setLede(payload.lede);
    setBody(payload.body);
  }, [payload]);

  const patch = useMemo(() => {
    const next: Record<string, string> = {};
    if (headline !== payload.headline) next.headline = headline;
    if ((payload.dek ?? "") !== dek) next.dek = dek;
    if (lede !== payload.lede) next.lede = lede;
    if (body !== payload.body) next.body = body;
    return next;
  }, [headline, dek, lede, body, payload]);

  const dirty = Object.keys(patch).length > 0;

  async function save() {
    if (!dirty) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/editorial/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId, patch, changeSummary: "Editor inline edit" }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error ?? "Could not save the edit.");
        return;
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <Field label="Headline">
        <Input
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          disabled={disabled || saving}
          maxLength={200}
          className="rounded-sm text-[13px]"
        />
      </Field>
      <Field label="Dek">
        <Input
          value={dek}
          onChange={(e) => setDek(e.target.value)}
          disabled={disabled || saving}
          maxLength={500}
          className="rounded-sm text-[13px]"
        />
      </Field>
      <Field label="Lede">
        <Textarea
          value={lede}
          onChange={(e) => setLede(e.target.value)}
          disabled={disabled || saving}
          rows={3}
          maxLength={2000}
          className="rounded-sm text-[13px]"
        />
      </Field>
      <Field label="Body">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          disabled={disabled || saving}
          rows={12}
          maxLength={20000}
          className="rounded-sm font-mono text-[13px]"
        />
      </Field>

      {error ? (
        <p className="text-[12px] text-[var(--tm-red)]" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex items-center gap-3">
        <Button
          type="button"
          onClick={save}
          disabled={!dirty || disabled || saving}
          className="bg-[var(--tm-value-up)] hover:bg-[var(--tm-value-up)]/90"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? "Saving…" : "Save edit"}
        </Button>
        {dirty && !disabled ? (
          <span className="text-[12px] text-[var(--tm-text-muted)]">
            {Object.keys(patch).length} field{Object.keys(patch).length === 1 ? "" : "s"} changed
          </span>
        ) : null}
        {disabled ? (
          <span className="text-[12px] text-[var(--tm-amber)]">
            Agent is working — editing is paused.
          </span>
        ) : null}
      </div>
    </div>
  );
}

function Field({ label, children }: { readonly label: string; readonly children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-bold text-[11px] uppercase tracking-wide text-[var(--tm-navy)]">
        {label}
      </span>
      {children}
    </label>
  );
}
