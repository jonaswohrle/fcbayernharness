/**
 * Story — the single, canonical narrative for the whole app.
 *
 * Football0 is a Bundesliga research agent, but the football product is NOT the
 * point. The point is the *strategy*: how a company like Transfermarkt should
 * build AI durably. Every executive-facing surface — the `/harness` scroll and
 * the `/deck` print pages — reads from this one file, so the message never
 * drifts between the pitch and the proof. Deck and harness are two presentations
 * of the same story, not two stories.
 *
 * The thesis, in one line: don't buy AI features and don't build them one at a
 * time — build one harness.
 *
 * Three pillars, each a "what to remember" for a leader:
 *   1. headless-composable — agents need a headless, composable architecture.
 *   2. data-foundation     — agents require you to invest in your data.
 *   3. build-vs-buy        — agents flip the build-vs-buy calculus.
 *
 * Pillar `infraIds` reference the INFRA block ids in `lib/harness-registry.ts`;
 * the registry's `PILLAR_EVIDENCE` / `pillarBlocks()` resolve those (and the
 * skills / semantic blocks) into the concrete agent surface that proves each
 * claim. This module is intentionally dependency-free copy + types so it can be
 * imported anywhere without coupling to the registry.
 */

export type PillarId = "headless-composable" | "data-foundation" | "build-vs-buy";

/** The top-line claim the whole app argues for. */
export interface Thesis {
  /** The memorable phrase — used as the deck cover and harness header. */
  readonly headline: string;
  /** The argument in one breath, for a CEO who reads nothing else. */
  readonly oneLiner: string;
}

/** The status quo we're arguing against — the reason the thesis matters. */
export interface ProblemFraming {
  /** Short name for the anti-pattern, repeated across surfaces. */
  readonly name: string;
  /** Why the obvious path (buy / ship features) decays — executive framing. */
  readonly body: string;
}

/**
 * One load-bearing reason the harness approach wins. Three pillars, ordered.
 * Each pairs an engineering claim with a CEO-facing "so what", and points at a
 * concrete spot in THIS app plus the infra that backs it.
 */
export interface Pillar {
  readonly id: PillarId;
  /** Display name — short, board-deck ready. */
  readonly name: string;
  /** A one-line "what to remember" — the headline of the pillar. */
  readonly remember: string;
  /** The engineering claim, stated plainly. */
  readonly claim: string;
  /** Why a CEO cares — framed as leverage / ROI / advantage, not features. */
  readonly whyItMatters: string;
  /** Where to see it working in Football0, concretely. */
  readonly proof: string;
  /** INFRA block ids (see harness-registry INFRA) that evidence this pillar. */
  readonly infraIds: readonly string[];
}

/** What committing to the harness approach looks like for the buyer. */
export interface CallToAction {
  readonly headline: string;
  readonly body: string;
}

export interface Story {
  readonly thesis: Thesis;
  readonly problemFraming: ProblemFraming;
  readonly pillars: readonly Pillar[];
  readonly callToAction: CallToAction;
}

export const THESIS: Thesis = {
  headline: "One harness, many agents.",
  oneLiner:
    "Don't buy AI features, and don't build them one at a time. Build one harness — a headless, composable foundation over your own data — and every new agent becomes a cheap composition, not a rebuild.",
};

export const PROBLEM_FRAMING: ProblemFraming = {
  name: "The point-solution trap",
  body:
    "The instinct is to buy or build AI one feature at a time: a chatbot here, a summarizer there, a copilot next quarter. Each arrives with its own prompts, glue code, and data plumbing — so each is a silo that rots on its own schedule, and the work never compounds. The durable move is the opposite: invest once in a headless, composable harness over your own data, then point it at new audiences. Every agent becomes a composition of parts you already own.",
};

/**
 * The three pillars, in narrative order: first the architecture (headless &
 * composable), then the asset that makes it work (the data foundation), then
 * the economics it unlocks (build vs. buy).
 */
export const PILLARS: readonly Pillar[] = [
  {
    id: "headless-composable",
    name: "One harness, many agents",
    remember: "Agents need a headless, composable architecture.",
    claim:
      "Fan, scout, and editorial aren't three builds — they're three compositions of the same harness: one model, one sandbox, one semantic layer, differing only in which skills and tools each one switches on.",
    whyItMatters:
      "You build the foundation once. Every new audience is a configuration of parts you already own — not a new system to staff, secure, and maintain — so the org ships faster with a smaller surface to govern.",
    proof:
      "Three personas (Fan, Scout, Internal) run on a single agent in this app — the same query_database, create_chart, and semantic layer underneath; only the loaded skills and write-tools change.",
    infraIds: ["ai-sdk", "sandbox"],
  },
  {
    id: "data-foundation",
    name: "Invest in the data foundation",
    remember: "Agents require you to invest in your data.",
    claim:
      "An agent is only as good as the data it can read. Model your data once as a semantic layer of files — then all you need is bash: a model, a sandbox filesystem, and a tight read → act → artifact loop.",
    whyItMatters:
      "The semantic layer is the compounding asset. A model that greps a well-described filesystem beats a tools-heavy agent on every axis — and the layer you build for one agent makes every later agent smarter for free.",
    proof:
      "Vercel's d0 benchmark: the bash-and-filesystem harness ran 3.5× faster, used ~37% fewer tokens, and hit 100% success versus a tools-heavy agent — the same read → act → artifact loop this app runs.",
    infraIds: ["sandbox", "ai-sdk", "ai-gateway"],
  },
  {
    id: "build-vs-buy",
    name: "Build your own, not point solutions",
    remember: "Agents change the build-vs-buy calculus.",
    claim:
      "Once the harness exists, a new agent is a cheap composition — not a procurement cycle. The calculus flips: you build on an asset you own instead of stitching together disconnected point solutions.",
    whyItMatters:
      "Every bought chatbot is a silo with its own data plumbing and its own bill. Every agent you compose on the harness compounds the same foundation — so cost per use case falls while capability rises, and the advantage stays in-house.",
    proof:
      "Adding the scout and editorial agents reused the fan agent's semantic layer and read-tools verbatim — the marginal cost of a new audience is a few skills and write-tools, not a new stack.",
    infraIds: ["workflow", "ai-gateway", "observability"],
  },
];

export const CALL_TO_ACTION: CallToAction = {
  headline: "Build the harness once. Compound it forever.",
  body:
    "For Transfermarkt, the harness means one foundation: your data modeled once as a semantic layer, your domain expertise captured as reusable skills, every agent running on the same managed infrastructure. The first agent — fan-facing research — ships today. The next — scouting, editorial, internal ops — is a composition away. You stop buying disconnected point solutions and start growing a single asset that gets more valuable with every audience you add.",
};

export const STORY: Story = {
  thesis: THESIS,
  problemFraming: PROBLEM_FRAMING,
  pillars: PILLARS,
  callToAction: CALL_TO_ACTION,
};

/** Lookup a pillar by id. Returns undefined for unknown ids. */
export function pillarById(id: PillarId): Pillar | undefined {
  return PILLARS.find((p) => p.id === id);
}

export const PILLAR_ORDER: readonly PillarId[] = PILLARS.map((p) => p.id);

export default STORY;
