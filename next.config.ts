import type { NextConfig } from "next";
import { withEve } from "eve/next";
import { withWorkflow } from "workflow/next";

const nextConfig: NextConfig = {
  // Pin the workspace root so Next doesn't pick up an unrelated parent lockfile.
  turbopack: { root: import.meta.dirname },
};

// `withEve` adds rewrites proxying the Eve agent service; `withWorkflow` layers
// the Workflow DevKit directive transform so the editorial-review workflow under
// `workflows/` compiles into durable steps.
//
// CRITICAL: the `workflow` package version MUST match the `@workflow/*` runtime
// that Eve (0.7.x → 5.0.0-beta) bundles. A 4.x `workflow` here installs a 4.x
// `@workflow/world-local` queue worker that posts to Eve's 5.0-beta queue handler
// without the expected `x-vqs-*` headers ("Missing required headers" → infinite
// retry → agent turns never stream). Keep `workflow` pinned to Eve's beta line.
const eveConfig = withEve(nextConfig);

export default withWorkflow((phase, ctx) => Promise.resolve(eveConfig(phase, ctx)));
