/**
 * Single source of truth for the three product personas (Fan / Scout /
 * Internal). Each definition drives UI copy (label, tagline, suggestion chips)
 * AND server-side capability: `skills` selects which agent instruction set
 * loads, and `writeTools` is the allowlist enforced at runtime in the dynamic
 * tool resolvers (see `agent/lib/persona-context.ts`). Adding a write tool to a
 * persona therefore means listing it here — the gate reads this list, not the
 * instructions prose.
 */
export type PersonaId = "fan" | "scout" | "internal";

export type PersonaDefinition = {
  readonly id: PersonaId;
  readonly label: string;
  readonly tagline: string;
  readonly hint: string;
  readonly skills: readonly string[];
  readonly writeTools: readonly string[];
  readonly suggestions: readonly { readonly label: string; readonly prompt: string }[];
};

export const PERSONAS: Record<PersonaId, PersonaDefinition> = {
  fan: {
    id: "fan",
    label: "Fan",
    tagline: "Rich answers & savable dashboards",
    hint: "Explore Bundesliga data with charts and dashboards you can save",
    skills: ["build-rich-answers", "render-dashboard", "squad-comparison"],
    writeTools: [],
    suggestions: [
      {
        label: "Squad value dashboard",
        prompt:
          "Build a dashboard showing squad market value ranking for all Bundesliga clubs with a chart.",
      },
      {
        label: "Most valuable U21",
        prompt: "Who are the 10 most valuable players aged 21 or under in the Bundesliga right now?",
      },
      {
        label: "Compare two clubs",
        prompt: "Compare Bayern München and Borussia Dortmund by squad value, age and top players.",
      },
      {
        label: "Transfer rumors",
        prompt: "Which Bundesliga players are most likely to leave this window, and where to?",
      },
    ],
  },
  scout: {
    id: "scout",
    label: "Scout",
    tagline: "Signing cases, watchlists & reports",
    hint: "Deep scouting reports and transfer-market analysis with saveable artifacts",
    skills: ["scouting-report", "transfer-market-analysis", "squad-comparison", "watchlist"],
    writeTools: ["save_report", "save_watchlist", "refresh_watchlist"],
    suggestions: [
      {
        label: "Signing-case report",
        prompt:
          "Build a full signing-case scouting report on Jamal Musiala — fit, value, risk, comparables — then save it as a report.",
      },
      {
        label: "Scout a striker",
        prompt: "Give me a full scouting report on Harry Kane and save it when done.",
      },
      {
        label: "Watchlist U21 gems",
        prompt:
          "Create a watchlist of the 8 most promising U21 Bundesliga players with market values and save it.",
      },
      {
        label: "Transfer market scan",
        prompt: "Which Bundesliga players are most likely to leave this window? Rank by probability.",
      },
    ],
  },
  internal: {
    id: "internal",
    label: "Internal",
    tagline: "Editorial drafts, digests & publish",
    hint: "Draft articles from DB events, rumour digests, editorial workflow",
    skills: ["article-drafter", "article-reviser", "digest", "build-rich-answers"],
    writeTools: [
      "create_article_draft",
      "update_article_draft",
      "publish_article",
      "create_article_revision",
      "set_headline",
      "set_dek",
      "revise_text",
      "add_pull_quote",
      "add_source",
      "list_article_revisions",
      "save_digest",
    ],
    suggestions: [
      {
        label: "Article from rumors",
        prompt:
          "Draft a news article from the latest high-probability transfer rumors in our database and create an article draft for editorial review.",
      },
      {
        label: "Weekly rumour digest",
        prompt:
          "Compile a rumour digest of the top 10 transfer stories this week with probability and fee estimates, then save it.",
      },
      {
        label: "Club news roundup",
        prompt:
          "Write an editorial roundup from recent news table entries about Bayern München and save as an article draft.",
      },
      {
        label: "Review pipeline",
        prompt: "What article drafts are currently in editorial review?",
      },
    ],
  },
};

export const DEFAULT_PERSONA: PersonaId = "fan";

export const PERSONA_LIST = Object.values(PERSONAS);

export function isPersonaId(value: unknown): value is PersonaId {
  return value === "fan" || value === "scout" || value === "internal";
}

export function parsePersonaFromContext(
  ctx: Record<string, unknown> | undefined,
): PersonaId {
  const persona = ctx?.persona;
  return isPersonaId(persona) ? persona : DEFAULT_PERSONA;
}
