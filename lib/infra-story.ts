/**
 * Infra story — the single, canonical narrative for the `/infrastructure` route.
 *
 * Where `lib/story.ts` argues *how Transfermarkt should build agents*, this file
 * tells the companion story: *how Transfermarkt should ship and run the product*.
 * Transfermarkt today self-hosts in Frankfurt behind a hand-maintained PHP layer;
 * the frontend is moving to Svelte, which unlocks SvelteKit + Vercel's
 * framework-defined, secure, self-driving frontend cloud.
 *
 * Tone is deliberately positive and benefit-led: credit what they have built,
 * frame today's pains as friction worth removing, and lead with the upside.
 *
 * Platform numbers are Vercel's own, sourced from public posts:
 *   - framework-defined-infrastructure, behind-the-scenes-of-vercels-infrastructure
 *   - a-deep-dive-into-hive (build infra), the-developer-experience-of-the-frontend-cloud
 *   - iterate-faster-with-a-streamlined-development-workflow
 *   - self-driving-infrastructure, agentic-infrastructure
 * Transfermarkt-specifics (Frankfurt, the PHP layer, the Svelte migration, the
 * Svelte-team co-innovation, ad loading) are the customer narrative.
 */

/* -------------------------------------------------------------------------- */
/* Hero + framing                                                              */
/* -------------------------------------------------------------------------- */

export const INFRA_THESIS = {
  eyebrow: "Transfermarkt · infrastructure for the next decade",
  headline: "Spend your time on the product, not the plumbing.",
  lead: "Transfermarkt runs its own stack in Frankfurt today — a serious platform held together by a capable PHP layer and a lot of careful manual work. The move to Svelte is the moment to let that effort compound: with SvelteKit on Vercel, your framework code defines the infrastructure, and the perfect global setup is built for you on every push.",
} as const;

/** The opportunity aside under the hero — pains framed as what you get back. */
export const INFRA_OPENER = {
  name: "What this unlocks",
  body: "You keep everything that makes Transfermarkt great and hand off the parts that slow you down: the manual deploys, the bespoke glue, the siloed ops knowledge, the long path from commit to live. The infrastructure becomes a by-product of the code your team already writes.",
} as const;

/* -------------------------------------------------------------------------- */
/* The business outcomes — the frame for the whole story                       */
/* -------------------------------------------------------------------------- */

/**
 * The five outcomes the migration drives, each measured against Transfermarkt's
 * current reality: a highly unoptimised, self-stitched stack running on
 * always-on hardware in one Frankfurt region. These frame the page near the top
 * and tag each chapter, so every capability maps to a business result.
 */
export interface Outcome {
  readonly id: "cost" | "performance" | "ops" | "velocity" | "security";
  /** Short, business-facing label. */
  readonly label: string;
  /** Direction of the win. */
  readonly dir: "up" | "down";
  /** A 1–2 word tag for the trend pill. */
  readonly metric: string;
  /** Where they are today. */
  readonly from: string;
  /** Where they land. */
  readonly to: string;
  /** The chapter that proves it. */
  readonly anchor: string;
}

export const OUTCOMES: readonly Outcome[] = [
  {
    id: "cost",
    label: "Lower infrastructure cost",
    dir: "down",
    metric: "pay-for-use",
    from: "Always-on servers in Frankfurt, provisioned and paid for at peak size",
    to: "Compute that scales to zero and an edge cache that offloads the origin — you pay for traffic, not idle capacity",
    anchor: "#global",
  },
  {
    id: "performance",
    label: "Faster for every fan",
    dir: "up",
    metric: "global edge",
    from: "Every request round-trips to one region in Frankfurt",
    to: "Served from the point of presence nearest each fan, worldwide",
    anchor: "#global",
  },
  {
    id: "ops",
    label: "Less time operating infra",
    dir: "down",
    metric: "managed",
    from: "A self-stitched stack with manual deploys, on-call, and siloed knowledge",
    to: "A managed platform that provisions, secures, and increasingly heals itself",
    anchor: "#shift",
  },
  {
    id: "velocity",
    label: "Ship more, more often",
    dir: "up",
    metric: "every commit",
    from: "Rationed, manual, risky releases",
    to: "A preview deploy on every push and instant rollback — release when ready",
    anchor: "#dx",
  },
  {
    id: "security",
    label: "Higher security",
    dir: "up",
    metric: "by default",
    from: "Hardening, patching, and bot defence stitched together by hand",
    to: "Firewall, bot protection, and DDoS absorption in front of every deploy by default",
    anchor: "#security",
  },
];

/** Section framing copy for the outcomes band. */
export const OUTCOMES_INTRO = {
  eyebrow: "What we drive together",
  title: "The outcomes, not just the architecture.",
  lead: "Transfermarkt runs a capable but highly hand-stitched stack on always-on hardware in Frankfurt. Moving to SvelteKit on Vercel is not a lateral move — it changes five business results at once. The rest of this page is how each one is delivered.",
} as const;

/* -------------------------------------------------------------------------- */
/* Section 2 — today's strengths → tomorrow's leverage                         */
/* -------------------------------------------------------------------------- */

export interface ShiftRow {
  /** What it looks like today (credited, not criticised). */
  readonly today: string;
  /** The friction it currently creates. */
  readonly friction: string;
  /** What it becomes on the frontend cloud. */
  readonly tomorrow: string;
}

export const SHIFT_ROWS: readonly ShiftRow[] = [
  {
    today: "Self-hosted in Frankfurt, one region",
    friction: "Capacity, failover and global reach are yours to plan",
    tomorrow: "Served from a global edge network, automatically",
  },
  {
    today: "A hand-maintained PHP layer ties it together",
    friction: "Knowledge lives with a few people; changes are careful",
    tomorrow: "The SvelteKit code is the source of truth for infra",
  },
  {
    today: "Releases are a manual, scheduled event",
    friction: "Shipping is slow and a little risky, so it's rationed",
    tomorrow: "Every commit is an immutable deploy with a live URL",
  },
  {
    today: "Staging and prod are scarce, shared environments",
    friction: "Hard to preview a change in true-to-prod conditions",
    tomorrow: "Unlimited preview environments, one per change",
  },
];

/* -------------------------------------------------------------------------- */
/* Section 3 — SvelteKit → framework-defined infrastructure                    */
/* -------------------------------------------------------------------------- */

export interface FdiMapping {
  readonly id: string;
  /** The SvelteKit concept the developer writes. */
  readonly pattern: string;
  /** A short code-ish hint of the pattern. */
  readonly code: string;
  /** The Vercel primitive it is automatically provisioned as. */
  readonly primitive: string;
  /** Plain-language explanation of the mapping. */
  readonly blurb: string;
}

export const FDI_MAPPINGS: readonly FdiMapping[] = [
  {
    id: "load-ssr",
    pattern: "Server load",
    code: "+page.server.ts · load()",
    primitive: "Fluid Function",
    blurb: "Dynamic, per-request rendering becomes a serverless function that scales with traffic and to zero when idle.",
  },
  {
    id: "actions-endpoints",
    pattern: "Form actions & endpoints",
    code: "actions · +server.ts",
    primitive: "Serverless Function",
    blurb: "Each action and API route is provisioned as its own function — no servers to size, no routes to wire by hand.",
  },
  {
    id: "hooks",
    pattern: "Server hooks",
    code: "hooks.server.ts",
    primitive: "Edge Middleware",
    blurb: "Request-time logic (auth, redirects, personalization) runs at the edge, close to the user, before the cache.",
  },
  {
    id: "prerender",
    pattern: "Prerendered routes",
    code: "export const prerender = true",
    primitive: "Static + global CDN",
    blurb: "Pages that can be static are built once and served from the edge CDN — no compute on the request path.",
  },
  {
    id: "images",
    pattern: "Images",
    code: "@sveltejs/enhanced-img",
    primitive: "Image Optimization",
    blurb: "Images are resized, reformatted and cached per device automatically — sharper pages, fewer bytes.",
  },
];

/* -------------------------------------------------------------------------- */
/* Section 4 — the perfect global infrastructure, automatically                */
/* -------------------------------------------------------------------------- */

/**
 * The operational burden of running a global stack yourself — modelled on the
 * "operating by yourself" reference. Framed positively: these are the roles and
 * recurring hours you no longer have to staff once the platform is managed.
 */
export interface OpsRole {
  readonly role: string;
  /** Weekly load it normally carries (illustrative, from the reference). */
  readonly load: string;
  /** What that role spends its time keeping alive. */
  readonly owns: string;
}

export const OPS_ROLES: readonly OpsRole[] = [
  { role: "Infrastructure Eng", load: "10–25 hrs/wk", owns: "VPC, subnets, scaling, capacity" },
  { role: "Site Reliability Eng", load: "5–15 hrs/wk", owns: "Uptime, on-call, incidents" },
  { role: "Network Eng", load: "2–10 hrs/wk", owns: "CDN, routing, load balancing" },
  { role: "Security Eng", load: "5–8 hrs/wk", owns: "WAF, DDoS, patching" },
  { role: "QA Eng", load: "10–15 hrs/wk", owns: "Staging, release testing" },
  { role: "Database Admin", load: "3–8 hrs/wk", owns: "Replication, backups, tuning" },
  { role: "Cloud Architect", load: "2–5 hrs/wk", owns: "Topology, cost, reviews" },
];

/** "What you get for free" once it is framework-defined. */
export interface FreeBenefit {
  readonly id: string;
  readonly title: string;
  readonly blurb: string;
}

export const FREE_BENEFITS: readonly FreeBenefit[] = [
  { id: "immutable", title: "Immutable deploys", blurb: "Every commit gets its own production-grade deployment that never changes." },
  { id: "preview", title: "Preview URL per commit", blurb: "A shareable, true-to-prod link for every push — review before you release." },
  { id: "edge", title: "Global anycast edge", blurb: "Traffic routes to the nearest point of presence by latency, not geography." },
  { id: "scale", title: "Scale to zero", blurb: "Compute flexes with demand and costs nothing while idle." },
  { id: "isr", title: "Caching & ISR", blurb: "Hot pages are served static and regenerated in the background." },
  { id: "failover", title: "Failover & DDoS", blurb: "Automatic failover and absorption built into the network layer." },
];

/**
 * The CDN highlight — called out as its own emphasised element. Replaces the
 * self-managed CDN / cache-tuning effort (Akamai/Fastly + a network team).
 */
export const CDN_HIGHLIGHT = {
  title: "A global CDN, tuned for you",
  lead: "The CDN is the part that turns one region in Frankfurt into low latency everywhere — and on the frontend cloud you don't operate it, you inherit it.",
  points: [
    { label: "Edge caching", detail: "Static assets and cached pages served from the PoP nearest each fan." },
    { label: "Anycast routing", detail: "One IP, hundreds of locations — requests take the fastest path automatically." },
    { label: "Deploy-tied invalidation", detail: "Each immutable deploy ships its own cache; no stale-asset firefighting." },
    { label: "Asset & image delivery", detail: "Fonts, media and optimized images delivered and cached at the edge." },
  ],
} as const;

/** A few edge PoPs to populate the global-reach visual (Frankfurt highlighted). */
export interface EdgeNode {
  readonly code: string;
  readonly city: string;
  /** Rough position on a 0–100 equirectangular grid (x = lon, y = lat). */
  readonly x: number;
  readonly y: number;
  readonly home?: boolean;
}

export const EDGE_NODES: readonly EdgeNode[] = [
  { code: "fra1", city: "Frankfurt", x: 51, y: 33, home: true },
  { code: "lhr1", city: "London", x: 47, y: 30 },
  { code: "iad1", city: "Washington", x: 27, y: 38 },
  { code: "sfo1", city: "San Francisco", x: 15, y: 39 },
  { code: "gru1", city: "São Paulo", x: 33, y: 70 },
  { code: "hnd1", city: "Tokyo", x: 86, y: 39 },
  { code: "syd1", city: "Sydney", x: 90, y: 76 },
  { code: "bom1", city: "Mumbai", x: 70, y: 49 },
];

/* -------------------------------------------------------------------------- */
/* Section 5 — security                                                        */
/* -------------------------------------------------------------------------- */

export interface SecurityLayer {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
}

/** Ordered outside-in — the layers a request passes through before your code. */
export const SECURITY_LAYERS: readonly SecurityLayer[] = [
  { id: "ddos", name: "DDoS mitigation", blurb: "The anycast network absorbs volumetric attacks across every PoP." },
  { id: "waf", name: "Firewall / WAF", blurb: "Managed and custom rules block malicious traffic at the edge." },
  { id: "botid", name: "BotID", blurb: "Invisible bot detection guards endpoints from scraping and abuse." },
  { id: "passport", name: "Passport", blurb: "Identity-aware access will protect deployments and agent experiences as that product lands." },
  { id: "ratelimit", name: "Rate limiting", blurb: "Per-route limits keep spikes and credential-stuffing in check." },
  { id: "secure-compute", name: "Secure Compute", blurb: "Isolated, private network paths for sensitive backend connectivity." },
];

export const SECURITY_NOTE =
  "Security matters double for a data-rich site like Transfermarkt — values, rumours and squads are exactly what scrapers want. On the frontend cloud the firewall, BotID, Passport, rate limits and DDoS absorption sit in front of every deploy and protected experience.";

/* -------------------------------------------------------------------------- */
/* Section 6 — build times & developer experience                             */
/* -------------------------------------------------------------------------- */

export interface DxStat {
  readonly id: string;
  readonly value: string;
  readonly label: string;
  readonly source: string;
}

export const DX_STATS: readonly DxStat[] = [
  { id: "ship", value: "6×", label: "faster shipping for teams on the Vercel DX platform", source: "Vercel" },
  { id: "builds", value: "30%", label: "faster builds on Vercel's Hive build platform", source: "Hive" },
  { id: "provision", value: "90s → 5s", label: "build-machine provisioning time", source: "Hive" },
];

export interface DxFeature {
  readonly id: string;
  readonly title: string;
  readonly blurb: string;
}

/** The everyday deploy workflow, commit → production. */
export interface DxStep {
  readonly id: string;
  readonly title: string;
  readonly blurb: string;
}

export const DX_WORKFLOW: readonly DxStep[] = [
  { id: "push", title: "git push", blurb: "Any branch, any change — the only action your team takes." },
  { id: "preview", title: "Preview URL", blurb: "A live, production-grade link for every commit. No staging to maintain." },
  { id: "review", title: "Review on it", blurb: "Editors and marketers comment on the real page; comments become tickets." },
  { id: "ship", title: "Ship to prod", blurb: "Merge to release — or roll back instantly to any prior deploy." },
];

/** The two capabilities that sit around the workflow. */
export const DX_SUPPORT: readonly DxFeature[] = [
  { id: "flags", title: "Feature flags", blurb: "Decouple deploy from release — ship code dark, then roll out to fans when ready." },
  { id: "observability", title: "Observability", blurb: "Real-user performance, traffic and logs per deployment, in real time." },
];

export const DX_NOTE =
  "Decouple deploys from releases the way the biggest teams do: deploy thousands of times to preview and test, release only what fans should see — and roll back instantly if anything looks off.";

/* -------------------------------------------------------------------------- */
/* Section 7 — the future: self-driving infrastructure                         */
/* -------------------------------------------------------------------------- */

export interface SdiStep {
  readonly id: string;
  readonly title: string;
  readonly blurb: string;
}

/** The closed loop: code → production → insight → code. */
export const SDI_LOOP: readonly SdiStep[] = [
  { id: "observe", title: "Observe", blurb: "Vercel Agent watches the health and behaviour of every deployment in real time." },
  { id: "investigate", title: "Investigate", blurb: "On an anomaly it queries observability data, reads logs, and inspects the source." },
  { id: "root-cause", title: "Root-cause", blurb: "It performs automated root-cause analysis and proposes a fix." },
  { id: "review", title: "Review in a sandbox", blurb: "Proposed code is tested in an isolated sandbox to catch bugs and regressions early." },
  { id: "pr", title: "Open a PR", blurb: "It opens a pull request that strengthens stability, security or performance — with human approval." },
];

export const SDI_NOTE =
  "Framework-defined infrastructure made code → infrastructure a one-way street. Self-driving infrastructure closes the loop: production informs the code, and the platform takes the night shift while your team focuses on the product. Every action keeps a human in the loop today.";

/* -------------------------------------------------------------------------- */
/* Section 8 — co-innovate with the Svelte team                                */
/* -------------------------------------------------------------------------- */

export const SVELTE_PARTNERSHIP = {
  eyebrow: "Not a vendor — a partner",
  title: "The Svelte core team works at Vercel.",
  body: "Transfermarkt's move to Svelte and SvelteKit isn't just adopting a framework — it puts you next to the people who build it. That's a rare chance to co-innovate on the problems specific to a site at your scale, like how ads are loaded without hurting Core Web Vitals.",
  ideas: [
    "Ad loading patterns that keep LCP and CLS clean",
    "SvelteKit primitives shaped around real Transfermarkt traffic",
    "Early access and direct feedback into the framework roadmap",
  ],
} as const;

/* -------------------------------------------------------------------------- */
/* Section 9 — closing                                                         */
/* -------------------------------------------------------------------------- */

export const INFRA_CTA = {
  headline: "Let the code define the cloud.",
  body: "Keep building the best football data in the world. Let the frontend cloud handle where it runs, how it scales, how it's secured, and how it heals — built automatically from the SvelteKit code your team already writes.",
  chips: ["Lower cost", "Faster for fans", "Less time on ops", "Ship more", "Higher security"],
} as const;
