---
name: watchlist
description: Build and save player watchlists with refresh-and-diff for scouts.
---

# Watchlist

Use when the Scout persona tracks multiple players over time.

## Steps

1. Query players matching criteria (age, position, value, club).
2. Present ranked list with market values.
3. On save request, call `save_watchlist` with entries (playerId, playerName, clubName, position, marketValueEur, notes).
4. On refresh request, call `refresh_watchlist` with watchlistId — highlight value diffs.

## Tips

Include 5–15 players. Add short scout notes per entry when relevant.
