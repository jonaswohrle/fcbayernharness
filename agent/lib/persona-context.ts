import {
  DEFAULT_PERSONA,
  PERSONAS,
  isPersonaId,
  type PersonaId,
} from "../../lib/personas.ts";

/**
 * Shared persona-context helpers used by the agent runtime.
 *
 * The web client serializes `clientContext = { mode, persona }` into a
 * user-role context message (see `app/_components/agent-chat.tsx` →
 * `prepareSend`). Both the dynamic instructions resolver
 * (`agent/instructions/persona.ts`) and the dynamic write-tool resolvers
 * (`agent/tools/*.ts`) need to recover the active persona from that message,
 * so the parsing lives here once.
 */

type MessageLike = { readonly role: string; readonly content: unknown };

function textFromPart(part: unknown): string | null {
  if (typeof part !== "object" || part === null) return null;
  if ("text" in part && typeof (part as { text?: unknown }).text === "string") {
    return (part as { text: string }).text;
  }
  if ("content" in part && typeof (part as { content?: unknown }).content === "string") {
    return (part as { content: string }).content;
  }
  return null;
}

/**
 * Recover the active persona by scanning conversation history (newest first)
 * for the serialized client-context message. Falls back to the default persona
 * when none is present.
 */
export function personaFromMessages(
  messages: ReadonlyArray<MessageLike>,
): PersonaId {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.role !== "user") continue;
    const content = msg.content;
    const parts = Array.isArray(content)
      ? content
      : [{ type: "text", text: String(content) }];
    for (const part of parts) {
      const text = textFromPart(part);
      if (!text) continue;
      try {
        const parsed = JSON.parse(text) as { persona?: unknown };
        if (isPersonaId(parsed.persona)) return parsed.persona;
      } catch {
        if (text.includes('"persona":"scout"') || text.includes('"persona": "scout"')) {
          return "scout";
        }
        if (text.includes('"persona":"internal"') || text.includes('"persona": "internal"')) {
          return "internal";
        }
        if (text.includes('"persona":"fan"') || text.includes('"persona": "fan"')) {
          return "fan";
        }
      }
    }
  }
  return DEFAULT_PERSONA;
}

/** True when the persona is permitted to use the given write tool. */
export function personaAllowsWriteTool(persona: PersonaId, toolName: string): boolean {
  return PERSONAS[persona].writeTools.includes(toolName);
}

/**
 * The surface a turn originates from. The web chat omits it (defaults to
 * "chat"); the durable editorial workflow sends `surface: "workflow"` in its
 * clientContext so the editorial write tools auto-approve — the human gate
 * there is the workflow's own suspension at the desk, not a per-tool HITL.
 */
export type AgentSurface = "chat" | "workflow";

/**
 * Recover the active surface by scanning conversation history (newest first)
 * for the serialized client-context message. Falls back to "chat".
 */
export function surfaceFromMessages(
  messages: ReadonlyArray<MessageLike>,
): AgentSurface {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.role !== "user") continue;
    const content = msg.content;
    const parts = Array.isArray(content)
      ? content
      : [{ type: "text", text: String(content) }];
    for (const part of parts) {
      const text = textFromPart(part);
      if (!text) continue;
      try {
        const parsed = JSON.parse(text) as { surface?: unknown };
        if (parsed.surface === "workflow") return "workflow";
        if (parsed.surface === "chat") return "chat";
      } catch {
        if (text.includes('"surface":"workflow"') || text.includes('"surface": "workflow"')) {
          return "workflow";
        }
      }
    }
  }
  return "chat";
}

/**
 * Extract the `draftId` carried in the workflow's clientContext, when present.
 * Lets the editorial write tools default their target draft so the agent can't
 * accidentally write to the wrong draft during an automated workflow turn.
 */
export function draftIdFromMessages(
  messages: ReadonlyArray<MessageLike>,
): string | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.role !== "user") continue;
    const content = msg.content;
    const parts = Array.isArray(content)
      ? content
      : [{ type: "text", text: String(content) }];
    for (const part of parts) {
      const text = textFromPart(part);
      if (!text) continue;
      try {
        const parsed = JSON.parse(text) as { draftId?: unknown };
        if (typeof parsed.draftId === "string" && parsed.draftId.length > 0) {
          return parsed.draftId;
        }
      } catch {
        // ignore non-JSON parts
      }
    }
  }
  return null;
}
