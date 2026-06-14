/**
 * Word-level diff for the editorial desk's "Diff" tab.
 *
 * A classic Longest-Common-Subsequence (LCS) diff over whitespace-delimited
 * tokens, returning a flat list of `{ type, value }` segments the UI renders as
 * green (insert) / red-strikethrough (delete) / plain (equal) runs. Tokenizing
 * on word boundaries (keeping the trailing whitespace with each token) keeps
 * the rendered diff readable for prose while still being precise.
 */

export type DiffOp = "equal" | "insert" | "delete";

export interface DiffSegment {
  readonly type: DiffOp;
  readonly value: string;
}

/** Split into word tokens, each keeping its trailing whitespace. */
function tokenize(text: string): string[] {
  if (text.length === 0) return [];
  // Match a run of non-space chars followed by trailing spaces, OR a run of
  // whitespace on its own (e.g. blank lines between paragraphs).
  return text.match(/\S+\s*|\s+/g) ?? [];
}

/**
 * Word-level LCS diff between two strings. Adjacent segments of the same type
 * are coalesced so the renderer emits tight, readable runs.
 */
export function diffWords(before: string, after: string): DiffSegment[] {
  const a = tokenize(before);
  const b = tokenize(after);
  const n = a.length;
  const m = b.length;

  // LCS length table (n+1 x m+1). For very large inputs this is O(n*m); article
  // bodies are bounded (<= 20k chars) so this stays well within budget.
  const lcs: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0),
  );
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      lcs[i][j] =
        a[i] === b[j]
          ? lcs[i + 1][j + 1] + 1
          : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const out: DiffSegment[] = [];
  const push = (type: DiffOp, value: string) => {
    if (value.length === 0) return;
    const last = out[out.length - 1];
    if (last && last.type === type) {
      out[out.length - 1] = { type, value: last.value + value };
    } else {
      out.push({ type, value });
    }
  };

  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      push("equal", a[i]);
      i += 1;
      j += 1;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      push("delete", a[i]);
      i += 1;
    } else {
      push("insert", b[j]);
      j += 1;
    }
  }
  while (i < n) {
    push("delete", a[i]);
    i += 1;
  }
  while (j < m) {
    push("insert", b[j]);
    j += 1;
  }

  return out;
}

/** True when the two strings differ (cheap pre-check before diffing). */
export function hasTextChange(before: string, after: string): boolean {
  return before !== after;
}

export interface FieldDiff {
  readonly field: string;
  readonly label: string;
  readonly before: string;
  readonly after: string;
  readonly segments: DiffSegment[];
}

/** Minimal article shape consumed by `diffArticlePayloads` (structural only). */
interface ArticleLike {
  readonly headline?: string;
  readonly dek?: string;
  readonly lede?: string;
  readonly body?: string;
  readonly sections?: ReadonlyArray<{ heading?: string; content?: string }>;
}

const FIELD_LABELS: Record<string, string> = {
  headline: "Headline",
  dek: "Dek",
  lede: "Lede",
  body: "Body",
};

/**
 * Compute the per-field word-level diff between two article payload snapshots.
 * Only fields that actually changed are returned, top-of-article first.
 */
export function diffArticlePayloads(
  before: ArticleLike | null | undefined,
  after: ArticleLike | null | undefined,
): FieldDiff[] {
  const a = before ?? {};
  const b = after ?? {};
  const diffs: FieldDiff[] = [];

  for (const field of ["headline", "dek", "lede", "body"] as const) {
    const prev = a[field] ?? "";
    const next = b[field] ?? "";
    if (prev !== next) {
      diffs.push({
        field,
        label: FIELD_LABELS[field],
        before: prev,
        after: next,
        segments: diffWords(prev, next),
      });
    }
  }

  const aSections = a.sections ?? [];
  const bSections = b.sections ?? [];
  const sectionCount = Math.max(aSections.length, bSections.length);
  for (let idx = 0; idx < sectionCount; idx += 1) {
    const prevSection = aSections[idx];
    const nextSection = bSections[idx];
    const prev = prevSection
      ? `${prevSection.heading ?? ""}\n${prevSection.content ?? ""}`.trim()
      : "";
    const next = nextSection
      ? `${nextSection.heading ?? ""}\n${nextSection.content ?? ""}`.trim()
      : "";
    if (prev !== next) {
      const heading = nextSection?.heading ?? prevSection?.heading ?? `${idx + 1}`;
      diffs.push({
        field: `sections.${idx}`,
        label: `Section · ${heading}`,
        before: prev,
        after: next,
        segments: diffWords(prev, next),
      });
    }
  }

  return diffs;
}
