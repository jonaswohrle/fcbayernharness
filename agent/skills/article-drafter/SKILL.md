---
name: article-drafter
description: Draft editorial articles from news and transfer_rumors database events for internal review.
---

# Article drafter

Use when the Internal persona needs a news article or feature from our database, OR when the durable editorial workflow asks you (headless, `surface: "workflow"`) to write the first revision for a draft shell.

## Steps

1. Read the rumour/news facts you were given (the workflow passes them inline; in chat, query `news` / `transfer_rumors`).
2. Optionally run ONE read-only query for extra colour (player age, market value, club form) if it sharpens the piece. Never invent facts or quotes.
3. Structure the `ArticlePayload`: headline, dek, lede, 2–4 paragraph body, key-facts list, related player/club ids.
4. Write the draft:
   - **Workflow surface:** call `create_article_revision` with `{ draftId, payload, changeSummary: "Initial draft from rumour" }`. Write exactly ONE revision, then stop. Do not ask for approval.
   - **Chat surface:** call `create_article_draft` with the full payload and `sourceRumorId`. Wait for the editor's approval.

## Style

Transfermarkt editorial: factual, attributed to DB source fields, no speculation beyond `probability_pct`.
