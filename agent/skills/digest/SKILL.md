---
name: digest
description: Compile transfer rumour digests from the database for internal editorial.
---

# Rumour digest

Use when the Internal persona needs a roundup of transfer stories.

## Steps

1. Query `transfer_rumors` ordered by probability_pct desc, recent date.
2. Optionally cross-reference `news` for confirmed items.
3. Structure items: headline, summary, probability, player, linked club, sourceRumorId.
4. Call `save_digest` with title, periodLabel, intro, and items array.

## Style

Brief, scannable bullets. Lead with highest-probability moves.
