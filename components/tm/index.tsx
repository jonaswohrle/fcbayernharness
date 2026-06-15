// Barrel for the Transfermarkt UI primitives — the reusable building blocks
// (header, badges, value boxes, content box, breadcrumb, stat grid, table) the
// football/answer components compose. Import from "@/components/tm" for these.
export { AppHeader } from "./app-header";
export { PositionBadge } from "./position-badge";
export { MarketValueBox, MarketValueCell, type MarketValueTrend } from "./market-value";
export { ContentBox } from "./content-box";
export { BreadcrumbBar } from "./breadcrumb-bar";
export { DataPointGrid } from "./data-point-grid";
export {
  TMTable,
  TMPlayerRow,
  TMRumourRow,
  type TableCell,
  type ColumnAlign,
} from "./data-table";
