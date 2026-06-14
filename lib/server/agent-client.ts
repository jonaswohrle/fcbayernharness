import "server-only";
import { Client } from "eve/client";
import type { HandleMessageStreamEvent } from "eve/client";

/**
 * Run the REAL Eve agent, headless, from a server-side workflow step.
 *
 * This is the v2 unlock: the durable editorial workflow no longer fills in a
 * deterministic template — it sends a natural-language instruction to the same
 * agent the chat UI talks to, on the `workflow` surface (so the editorial write
 * tools auto-approve and the agent's revision lands as the new draft head).
 *
 * The agent is reached through the app's own origin: `next.config.ts` proxies
 * `/eve/*` to the Eve agent service via `withEve`, and the Eve `Client` appends
 * the `/eve/v1/...` route prefix to `host`. So `host` is the app origin.
 */

function agentHost(): string {
  return (
    process.env.EVE_AGENT_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000"
  );
}

export interface RunEditorialAgentArgs {
  readonly draftId: string;
  readonly instruction: string;
  readonly feedbackId?: string;
}

export interface AgentRevisionResult {
  readonly ok: boolean;
  readonly revisionId?: string;
  readonly revNumber?: number;
  readonly changeSummary?: string;
  readonly message?: string;
  readonly error?: string;
}

interface RevisionToolOutput {
  readonly ok?: boolean;
  readonly revisionId?: unknown;
  readonly revNumber?: unknown;
  readonly changeSummary?: unknown;
  readonly message?: unknown;
}

/**
 * Scan a turn's stream events for the result of a revision-writing tool
 * (`create_article_revision` and its sugar all return `{ ok, revisionId,
 * revNumber, ... }`). Returns the last successful revision observed.
 */
function extractRevision(
  events: readonly HandleMessageStreamEvent[],
): AgentRevisionResult | null {
  let found: AgentRevisionResult | null = null;
  for (const event of events) {
    if (event.type !== "action.result") continue;
    const result = event.data?.result;
    if (!result || result.kind !== "tool-result") continue;
    const output = result.output as RevisionToolOutput | null;
    if (
      output &&
      typeof output === "object" &&
      output.ok === true &&
      typeof output.revisionId === "string"
    ) {
      found = {
        ok: true,
        revisionId: output.revisionId,
        revNumber:
          typeof output.revNumber === "number" ? output.revNumber : undefined,
        changeSummary:
          typeof output.changeSummary === "string" ? output.changeSummary : undefined,
        message: typeof output.message === "string" ? output.message : undefined,
      };
    }
  }
  return found;
}

export async function runEditorialAgent(
  args: RunEditorialAgentArgs,
): Promise<AgentRevisionResult> {
  const client = new Client({ host: agentHost() });
  const session = client.session();

  try {
    const response = await session.send({
      message: args.instruction,
      clientContext: {
        persona: "internal",
        surface: "workflow",
        draftId: args.draftId,
        ...(args.feedbackId ? { feedbackId: args.feedbackId } : {}),
      },
    });
    const result = await response.result();

    const revision = extractRevision(result.events);
    if (revision) {
      return { ...revision, message: revision.message ?? result.message };
    }
    if (result.status === "failed") {
      return { ok: false, error: "The agent run failed before writing a revision." };
    }
    return {
      ok: false,
      error: "The agent finished without writing a revision.",
      message: result.message,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
