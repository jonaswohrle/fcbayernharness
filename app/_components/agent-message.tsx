"use client";

/**
 * Renders one assistant/user turn in the chat. Its main job is editorial: it
 * groups routine tool calls into a single collapsible "activity" trail (so the
 * chat never becomes a wall of tool JSON), keeps reasoning and human-approval
 * tools in place, and — crucially — once a `finalize_answer` exists it SUPPRESSES
 * the assistant's free-text answer parts and the finalize/chart tool echoes,
 * because the finalized answer and its visuals live in the canvas. Only
 * prose-only answers (no canvas visuals) keep their text here via FinalAnswerView.
 */
import type { EveDynamicToolPart, EveMessage, EveMessagePart } from "eve/react";
import { CheckCircle2Icon, ChevronDownIcon } from "lucide-react";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/ai-elements/reasoning";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
  summarizeToolOutput,
} from "@/components/ai-elements/tool";
import { Button } from "@/components/ui/button";
import { getFinalAnswer } from "@/lib/final-answer";
import { cn } from "@/lib/utils";
import type { AnswerMode } from "./mode-toggle";
import { FinalAnswerView } from "./final-answer-view";
import { WorkingIndicator, deriveToolSteps } from "./working-indicator";

export type AgentInputResponse = {
  readonly optionId?: string;
  readonly requestId: string;
  readonly text?: string;
};

function isFinalizeTool(part: EveDynamicToolPart): boolean {
  return (
    part.toolName.toLowerCase().includes("finalize") &&
    part.state === "output-available" &&
    getFinalAnswer(part.output) !== null
  );
}

function isChartTool(part: EveDynamicToolPart): boolean {
  return (
    part.toolName.toLowerCase().includes("create_chart") && part.state === "output-available"
  );
}

function hasInputRequest(part: EveDynamicToolPart): boolean {
  return Boolean(part.toolMetadata?.eve?.inputRequest);
}

type RenderNode =
  | { readonly kind: "text"; readonly part: EveMessagePart; readonly key: string; readonly caret: boolean }
  | { readonly kind: "reasoning"; readonly part: EveMessagePart; readonly key: string }
  | { readonly kind: "approval"; readonly part: EveDynamicToolPart; readonly key: string }
  | { readonly kind: "activity"; readonly parts: readonly EveDynamicToolPart[]; readonly key: string };

export function AgentMessage({
  canRespond,
  isStreaming,
  message,
  mode,
  onInputResponses,
  onRegenerate,
}: {
  readonly canRespond: boolean;
  readonly isStreaming: boolean;
  readonly message: EveMessage;
  readonly mode: AnswerMode;
  readonly onInputResponses: (responses: readonly AgentInputResponse[]) => void | Promise<void>;
  readonly onRegenerate?: () => void;
}) {
  const finalizePart = message.parts.find(
    (p): p is EveDynamicToolPart => p.type === "dynamic-tool" && isFinalizeTool(p),
  );
  const finalizePayload = finalizePart ? getFinalAnswer(finalizePart.output) : null;
  const dashboardId = finalizePart?.toolCallId ?? `${message.id}-final`;

  const lastTextIndex = message.parts.reduce(
    (last, part, index) => (part.type === "text" ? index : last),
    -1,
  );

  // Group the parts: routine tool calls (query_database / bash / create_chart /
  // the finalize call itself) collapse into a single condensed "activity"
  // disclosure so the conversation never becomes a wall of tool rows. Text,
  // reasoning and approval-gated tools render in place.
  const nodes: RenderNode[] = [];
  let activityBuffer: EveDynamicToolPart[] = [];
  const flushActivity = () => {
    if (activityBuffer.length > 0) {
      nodes.push({ kind: "activity", parts: activityBuffer, key: `activity-${nodes.length}` });
      activityBuffer = [];
    }
  };

  message.parts.forEach((part, index) => {
    if (part.type === "step-start") return;
    if (part.type === "text") {
      // Once the turn has finalized, the answer lives in the canvas (and, for
      // prose-only answers, in FinalAnswerView below). The chat itself shows
      // only the reasoning and the actions, never the full answer prose — so
      // we drop the assistant's free-text answer parts when a finalize exists.
      if (finalizePayload && message.role === "assistant") return;
      flushActivity();
      nodes.push({
        kind: "text",
        part,
        key: `text-${index}`,
        caret: isStreaming && message.role === "assistant" && index === lastTextIndex,
      });
      return;
    }
    if (part.type === "reasoning") {
      flushActivity();
      nodes.push({ kind: "reasoning", part, key: `reasoning-${index}` });
      return;
    }
    if (part.type === "dynamic-tool") {
      // The finalized answer + its charts move to the canvas; never echo them
      // in the chat (that was the duplicated content).
      if (finalizePayload && (isFinalizeTool(part) || isChartTool(part))) return;
      if (hasInputRequest(part)) {
        flushActivity();
        nodes.push({ kind: "approval", part, key: part.toolCallId });
        return;
      }
      activityBuffer.push(part);
    }
  });
  flushActivity();

  return (
    <Message
      data-optimistic={message.metadata?.optimistic ? "true" : undefined}
      from={message.role}
    >
      <MessageContent>
        {nodes.map((node) => {
          switch (node.kind) {
            case "text":
              return (
                <MessageResponse caret="block" isAnimating={node.caret} key={node.key}>
                  {(node.part as Extract<EveMessagePart, { type: "text" }>).text}
                </MessageResponse>
              );
            case "reasoning":
              return (
                <Reasoning
                  defaultOpen={mode === "demo"}
                  isStreaming={
                    (node.part as Extract<EveMessagePart, { type: "reasoning" }>).state ===
                    "streaming"
                  }
                  key={node.key}
                >
                  <ReasoningTrigger />
                  <ReasoningContent>
                    {(node.part as Extract<EveMessagePart, { type: "reasoning" }>).text}
                  </ReasoningContent>
                </Reasoning>
              );
            case "approval":
              return (
                <ApprovalTool
                  canRespond={canRespond}
                  key={node.key}
                  onInputResponses={onInputResponses}
                  part={node.part}
                />
              );
            case "activity":
              return <ToolActivity key={node.key} mode={mode} parts={node.parts} />;
          }
        })}

        {finalizePayload && message.role === "assistant" ? (
          <FinalAnswerView
            canRegenerate={canRespond && !isStreaming}
            dashboardId={dashboardId}
            mode={mode}
            onRegenerate={onRegenerate}
            payload={finalizePayload}
          />
        ) : null}
      </MessageContent>
    </Message>
  );
}

/**
 * Renders the routine tool calls of a turn. While the turn is live it shows a
 * tasteful, per-step "working" indicator (Querying database → Building chart →
 * Composing the answer) derived from tool activity. Once complete it collapses
 * to a single "Done" line whose phase trail stays legible and whose raw tool
 * detail is one click away (open by default in demo mode). The actual result
 * lands in the canvas — this is the narrative of how it got there.
 */
function ToolActivity({
  parts,
  mode,
}: {
  readonly parts: readonly EveDynamicToolPart[];
  readonly mode: AnswerMode;
}) {
  if (parts.length === 0) return null;

  const running = parts.some(
    (p) =>
      p.state === "input-available" ||
      p.state === "input-streaming" ||
      p.state === "approval-requested",
  );
  const errored = parts.some((p) => p.state === "output-error");
  const steps = deriveToolSteps(parts);

  // Live turn: the alive, per-step progress trail replaces the tool-call wall.
  if (running) {
    return <WorkingIndicator className="mb-1" steps={steps} />;
  }

  const stepLabel = `${parts.length} ${parts.length === 1 ? "step" : "steps"}`;
  const trail = steps.map((s) => s.label).slice(0, 4).join(" › ");

  return (
    <Collapsible
      defaultOpen={mode === "demo"}
      className="not-prose mb-1 w-full overflow-hidden rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] shadow-[var(--tm-shadow-xs)]"
    >
      <CollapsibleTrigger className="group flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-[var(--tm-navy-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--tm-blue-bright)]">
        <span className="flex min-w-0 items-center gap-2">
          <CheckCircle2Icon
            className={cn(
              "size-4 shrink-0",
              errored ? "text-[var(--tm-value-down)]" : "text-[var(--tm-value-up)]",
            )}
          />
          <span className="shrink-0 font-bold text-[12px] text-[var(--tm-text)]">
            {errored ? "Completed with errors" : "Done"}
          </span>
          <span className="truncate text-[11px] text-[var(--tm-text-muted)]">
            · {stepLabel}
            {trail ? ` · ${trail}` : ""}
          </span>
        </span>
        <ChevronDownIcon className="size-4 shrink-0 text-[var(--tm-text-muted)] transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-2 border-t border-[var(--tm-border)] px-3 py-3">
        {parts.map((part) => (
          <Tool key={part.toolCallId}>
            <ToolHeader
              state={part.state}
              summary={
                part.state === "output-available"
                  ? summarizeToolOutput(part.output, part.errorText)
                  : null
              }
              title={part.toolName}
              toolName={part.toolName}
              type="dynamic-tool"
            />
            <ToolContent>
              <ToolInput input={part.input} />
              {!isChartTool(part) ? (
                <ToolOutput errorText={part.errorText} output={part.output} />
              ) : null}
            </ToolContent>
          </Tool>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}

/** A tool call that is gated on a human approval — always shown prominently. */
function ApprovalTool({
  canRespond,
  onInputResponses,
  part,
}: {
  readonly canRespond: boolean;
  readonly onInputResponses: (responses: readonly AgentInputResponse[]) => void | Promise<void>;
  readonly part: EveDynamicToolPart;
}) {
  return (
    <Tool defaultOpen>
      <ToolHeader
        state={part.state}
        summary={
          part.state === "output-available"
            ? summarizeToolOutput(part.output, part.errorText)
            : null
        }
        title={part.toolName}
        toolName={part.toolName}
        type="dynamic-tool"
      />
      <ToolContent>
        <ToolInput input={part.input} />
        <InputRequestActions
          canRespond={canRespond}
          onInputResponses={onInputResponses}
          part={part}
        />
        {!isChartTool(part) ? (
          <ToolOutput errorText={part.errorText} output={part.output} />
        ) : null}
      </ToolContent>
    </Tool>
  );
}

function InputRequestActions({
  canRespond,
  onInputResponses,
  part,
}: {
  readonly canRespond: boolean;
  readonly onInputResponses: (responses: readonly AgentInputResponse[]) => void | Promise<void>;
  readonly part: EveDynamicToolPart;
}) {
  const inputRequest = part.toolMetadata?.eve?.inputRequest;
  if (!inputRequest) {
    return null;
  }

  const inputResponse = part.toolMetadata?.eve?.inputResponse;
  const selectedOption = inputRequest.options?.find(
    (option) => option.id === inputResponse?.optionId,
  );

  return (
    <div className="space-y-3 rounded-sm border border-[var(--tm-border)] border-l-[3px] border-l-[var(--tm-blue)] bg-[var(--tm-table-header-bg)] p-3">
      <p className="text-[var(--tm-text-muted)] text-sm">{inputRequest.prompt}</p>
      {inputResponse ? (
        <p className="font-bold text-sm">
          Responded: {selectedOption?.label ?? inputResponse.text ?? inputResponse.optionId}
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {inputRequest.options?.map((option) => (
            <Button
              disabled={!canRespond}
              key={option.id}
              onClick={() => {
                void onInputResponses([
                  {
                    optionId: option.id,
                    requestId: inputRequest.requestId,
                  },
                ]);
              }}
              size="sm"
              type="button"
              variant={option.style === "danger" ? "destructive" : "default"}
            >
              {option.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
