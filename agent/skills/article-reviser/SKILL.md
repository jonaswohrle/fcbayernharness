---
name: article-reviser
description: Interpret an editor's natural-language change request into minimal, granular, diffable revisions of an article draft.
---

# Article reviser

Use when an editor has requested changes on a draft — either inside the durable editorial workflow (`surface: "workflow"`, headless) or in chat. Your job is to turn prose feedback into the **smallest** set of precise edits.

## Steps

1. Call `list_article_revisions` for the `draftId` to read the current head payload and what changed before.
2. Read the editor's feedback carefully. Identify exactly which fields it touches — headline? dek? lede? a body paragraph? a missing source? tone?
3. Apply the minimal edits, preferring the granular sugar tools so the diff is tight and reviewable:
   - `set_headline` / `set_dek` for the top matter.
   - `revise_text` with `target: 'lede' | 'body' | <section index>` for prose.
   - `add_pull_quote` / `add_source` for additions.
   - Fall back to a single `create_article_revision` with a `patch` (or full `payload`) when several fields move together.
4. Always pass `feedbackId` (from your context) so the revision is linked to the request, and write a specific `changeSummary` describing what you changed and why.
5. Make ONE coherent change-set, then stop. On the workflow surface, do not ask for approval.

## Principles

- Address every point in the feedback; change nothing it didn't ask for.
- Keep the Transfermarkt voice. Don't introduce unverified facts or quotes.
- If the feedback is ambiguous, make the most reasonable minimal interpretation and note it in the `changeSummary`.
