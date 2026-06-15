/**
 * Per-turn persona injection. At the start of every turn we recover the active
 * persona from the client context and swap in that persona's markdown system
 * instructions (Fan / Scout / Internal), so one agent presents three distinct
 * voices and tool policies without separate deployments. The base instructions
 * are static markdown; this is the only dynamic, persona-specific layer.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { defineDynamic, defineInstructions } from "eve/instructions";
import { personaFromMessages } from "../lib/persona-context.ts";

const PERSONA_FILES = {
  fan: "personas/fan.md",
  scout: "personas/scout.md",
  internal: "personas/internal.md",
} as const;

type PersonaId = keyof typeof PERSONA_FILES;

function readPersonaMarkdown(persona: PersonaId): string {
  const path = join(import.meta.dirname, PERSONA_FILES[persona]);
  return readFileSync(path, "utf8");
}

export default defineDynamic({
  events: {
    "turn.started": async (_event, ctx) => {
      const persona = personaFromMessages(ctx.messages);
      return defineInstructions({ markdown: readPersonaMarkdown(persona) });
    },
  },
});
