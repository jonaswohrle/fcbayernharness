# Transfermarkt design system

Implementation-ready spec for rebranding Football0 to look unmistakably like Transfermarkt.
Extracted from live research of transfermarkt.com.

## Brand tokens

Drop these into the Tailwind v4 theme (`@theme`) / CSS variables in `app/globals.css`.

```css
:root {
  /* Core brand */
  --tm-navy: #00193F;        /* primary header / topbar background */
  --tm-navy-2: #051455;      /* darker navy elements, breadcrumb bar */
  --tm-blue: #5CA6FF;        /* bright accent: buttons, highlights, active */
  --tm-link: #1D75A3;        /* link blue */
  --tm-red: #D20515;         /* red accent (logo / alerts / value-down emphasis) */

  /* Surfaces */
  --tm-body-bg: #CCCCCC;     /* page background (light gray) */
  --tm-box-bg: #E9E9E9;      /* content "box" / panel background */
  --tm-table-bg: #FFFFFF;    /* table body */
  --tm-table-header: #00193F;/* table header row (navy, white text) */
  --tm-row-alt: #F2F2F2;     /* zebra alt row */
  --tm-row-hover: #FFF3CD;   /* row hover (subtle warm highlight) */
  --tm-border: #DFDFDF;      /* hairline borders */

  /* Text */
  --tm-text: #333333;        /* body text */
  --tm-text-muted: #6F6F6F;  /* secondary text */
  --tm-text-on-navy: #FFFFFF;

  /* Value indicators */
  --tm-value-up: #008000;    /* market value rising */
  --tm-value-down: #E3000B;  /* market value falling */

  --tm-radius: 0px;          /* Transfermarkt is boxy — no rounding */
}
```

Dark-mode note: Transfermarkt is a light UI. Keep the app light by default; the navy header provides the strong brand anchor.

## Typography

- Font family: **Source Sans Pro**, fallback `system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`.
  Load via `next/font/google` (Source Sans 3 is the maintained successor — acceptable).
- Base size: **12px** (data-dense). Body line-height compact (~1.4).
- Headings: bold, 16–20px. Section headers often **uppercase**, smaller, with navy text.
- Table cells: 12px; numeric columns **right-aligned**; market values bold.

## Global characteristics

- **0px border-radius everywhere** (sharp, boxy).
- **Flat — no box shadows.** Use 1px borders (`--tm-border`) to separate surfaces.
- Compact spacing; data-dense tables with ~32–40px row height.
- Page background is light gray (`--tm-body-bg`); content sits in white/`--tm-box-bg` boxes.

## Component recipes

Map onto existing components in `components/football/`, `components/charts/`, and `components/render/catalog.tsx`.

### App header / topbar
- Background `--tm-navy`, height ~56–60px, white text.
- Transfermarkt logo top-left (see logo usage). App name next to it.
- Mode toggle (Customer/Demo) styled as a boxy segmented control: navy border, active segment `--tm-blue`/white.

### Content box / panel
- `--tm-box-bg` or white background, 1px `--tm-border`, no radius, no shadow.
- Optional header strip: navy or light-gray bar with uppercase bold title.

### Data table (`SquadTable`, leaderboards) — signature look
- Header row: `--tm-table-header` background, white uppercase bold 11–12px text.
- Body: white background, zebra `--tm-row-alt` on odd rows, hover `--tm-row-hover`.
- 1px bottom borders `--tm-border`; compact row height; cells `px-2 py-1`.
- Numeric / market-value columns right-aligned, bold.
- Horizontal scroll contained within the box on overflow (never widen page).

### Market-value cell
- Bold, right-aligned, formatted `€XX.XXm` / `€XXXk`.
- Trend arrow + color: up `--tm-value-up`, down `--tm-value-down`.

### Player card (`PlayerCard`)
- Compact, square. White background, 1px border.
- Top: name (bold) + position badge; shirt number; nationality.
- Prominent market value (large, navy or red).
- Meta grid (age, club, contract) in small muted text.

### Club header (`ClubHeader`)
- Navy or white box; club name bold large; manager + stadium muted.
- Squad value displayed prominently right-aligned.

### Rumour board / row (`RumourBoard`)
- Compact rows; probability as a small navy/blue chip; status label (speculative/concrete/advanced) color-coded.

### Badge / label
- Navy background, white text, minimal/zero rounding, uppercase, 10–11px.
- Position badges and status labels follow this.

### Buttons / suggestion chips
- Primary: `--tm-blue` background, white, uppercase, no radius.
- Secondary: white/box-bg with navy border.

### Charts (`components/charts/chart-renderer.tsx`)
- Flat colors keyed to brand: bars `--tm-navy` / `--tm-blue`; positive/negative use value-up/down.
- Minimal grid lines (`--tm-border`), no rounded bar corners (boxy), compact axis labels in `--tm-text-muted`.

### json-render catalog (`components/render/catalog.tsx`)
- Ensure rendered chart/table blocks inherit the above table + chart styling so generative UI matches Transfermarkt.

## Logo usage

- Source provided by user; staged at `public/transfermarkt-logo.png`.
- Render in the header via **`next/image`** with optimization (explicit width/height, `priority` for above-the-fold).
- Place top-left in the navy header; keep clear space around it; do not distort.

## Implementation priorities

1. Theme tokens + Source Sans font + navy header with logo (biggest brand signal).
2. Data table restyle (zebra + navy header + numeric alignment) — most-seen surface.
3. Cards, badges, market-value cells, value up/down colors.
4. Chart palette + boxy bars.
5. json-render catalog inherits the same look + a few prebuilt Transfermarkt-style blocks.

## Screenshots

Research subagent captured homepage header, most-valuable-players table, player profile header, and squad table for reference (see research transcript).
