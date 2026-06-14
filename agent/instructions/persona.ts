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
