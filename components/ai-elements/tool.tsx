"use client";

/**
 * Presentational primitives for rendering a single tool call (header with state
 * glyph, collapsible input/output). Adapted from the ai-elements toolkit; the
 * football-specific addition is `summarizeToolOutput`, which turns a raw tool
 * result into the one-line summary shown in the collapsed activity trail.
 */
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import type { DynamicToolUIPart, ToolUIPart } from "ai";
import {
  CheckCircleIcon,
  ChevronDownIcon,
  CircleIcon,
  ClockIcon,
  WrenchIcon,
  XCircleIcon,
} from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { isValidElement } from "react";

export type ToolProps = ComponentProps<typeof Collapsible>;

export const Tool = ({ className, ...props }: ToolProps) => (
  <Collapsible
    className={cn("group not-prose mb-4 w-full rounded-md border", className)}
    {...props}
  />
);

export type ToolPart = ToolUIPart | DynamicToolUIPart;

export type ToolHeaderProps = {
  title?: string;
  className?: string;
} & (
  | { type: ToolUIPart["type"]; state: ToolUIPart["state"]; toolName?: never }
  | {
      type: DynamicToolUIPart["type"];
      state: DynamicToolUIPart["state"];
      toolName: string;
    }
);

const statusLabels: Record<ToolPart["state"], string> = {
  "approval-requested": "Awaiting Approval",
  "approval-responded": "Responded",
  "input-available": "Running",
  "input-streaming": "Pending",
  "output-available": "Completed",
  "output-denied": "Denied",
  "output-error": "Error",
};

const statusIcons: Record<ToolPart["state"], ReactNode> = {
  "approval-requested": <ClockIcon className="size-4 text-yellow-600" />,
  "approval-responded": <CheckCircleIcon className="size-4 text-blue-600" />,
  "input-available": <ClockIcon className="size-4 animate-pulse" />,
  "input-streaming": <CircleIcon className="size-4" />,
  "output-available": <CheckCircleIcon className="size-4 text-green-600" />,
  "output-denied": <XCircleIcon className="size-4 text-orange-600" />,
  "output-error": <XCircleIcon className="size-4 text-red-600" />,
};

export const getStatusBadge = (status: ToolPart["state"]) => (
  <Badge className="gap-1.5 rounded-full text-xs" variant="secondary">
    {statusIcons[status]}
    {statusLabels[status]}
  </Badge>
);

/**
 * A short, human-readable summary of a tool result, shown next to the tool
 * name so a collapsed tool still communicates what happened (e.g.
 * "query_database · 1 row") without expanding raw JSON.
 */
export const summarizeToolOutput = (output: unknown, errorText?: string): string | null => {
  if (errorText) return "error";
  if (output == null) return null;
  if (typeof output === "string") {
    const trimmed = output.trim();
    return trimmed.length > 0 ? `${trimmed.length} chars` : null;
  }
  if (typeof output !== "object") return String(output);
  const obj = output as Record<string, unknown>;
  if (Array.isArray(obj)) return `${obj.length} ${obj.length === 1 ? "item" : "items"}`;
  if (Array.isArray(obj.rows)) {
    const n = obj.rows.length;
    return `${n} ${n === 1 ? "row" : "rows"}`;
  }
  if (typeof obj.rowCount === "number") {
    return `${obj.rowCount} ${obj.rowCount === 1 ? "row" : "rows"}`;
  }
  if (obj.ok === false || typeof obj.error === "string") return "error";
  if (typeof obj.exitCode === "number") return `exit ${obj.exitCode}`;
  if (typeof obj.answer === "string") return "answer ready";
  return null;
};

export type ToolHeaderExtraProps = { summary?: string | null };

export const ToolHeader = ({
  className,
  title,
  type,
  state,
  toolName,
  summary,
  ...props
}: ToolHeaderProps & ToolHeaderExtraProps) => {
  const derivedName = type === "dynamic-tool" ? toolName : type.split("-").slice(1).join("-");

  return (
    <CollapsibleTrigger
      className={cn("flex w-full items-center justify-between gap-4 p-3 text-left", className)}
      {...props}
    >
      <div className="flex min-w-0 items-center gap-2">
        <WrenchIcon className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate font-medium font-mono text-sm">{title ?? derivedName}</span>
        {summary ? (
          <span className="shrink-0 text-muted-foreground text-xs">· {summary}</span>
        ) : null}
        {getStatusBadge(state)}
      </div>
      <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
    </CollapsibleTrigger>
  );
};

/**
 * Width-contained, pretty-printed view for tool input/output. JSON is
 * formatted with 2-space indent and wraps within the message column so a long
 * row (or embedded newlines in bash stdout) can never force the chat wider than
 * its container. Tall payloads scroll vertically inside a bounded box.
 */
const ToolJsonView = ({ value }: { value: unknown }) => {
  const text =
    typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return (
    <pre className="max-h-80 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted/50 p-3 font-mono text-foreground text-xs leading-relaxed">
      {text}
    </pre>
  );
};

export type ToolContentProps = ComponentProps<typeof CollapsibleContent>;

export const ToolContent = ({ className, ...props }: ToolContentProps) => (
  <CollapsibleContent
    className={cn(
      "data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2 space-y-4 p-4 text-popover-foreground outline-none data-[state=closed]:animate-out data-[state=open]:animate-in",
      className,
    )}
    {...props}
  />
);

export type ToolInputProps = ComponentProps<"div"> & {
  input: ToolPart["input"];
};

export const ToolInput = ({ className, input, ...props }: ToolInputProps) => (
  <div className={cn("min-w-0 space-y-2 overflow-hidden", className)} {...props}>
    <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
      Parameters
    </h4>
    <ToolJsonView value={input} />
  </div>
);

export type ToolOutputProps = ComponentProps<"div"> & {
  output: ToolPart["output"];
  errorText: ToolPart["errorText"];
};

export const ToolOutput = ({ className, output, errorText, ...props }: ToolOutputProps) => {
  if (!(output || errorText)) {
    return null;
  }

  // Already-rendered React elements pass through untouched; everything else
  // (objects, strings) goes through the width-contained JSON view.
  const isElement = isValidElement(output);

  return (
    <div className={cn("min-w-0 space-y-2 overflow-hidden", className)} {...props}>
      <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
        {errorText ? "Error" : "Result"}
      </h4>
      {errorText ? (
        <pre className="max-h-80 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-md bg-destructive/10 p-3 font-mono text-destructive text-xs leading-relaxed">
          {errorText}
        </pre>
      ) : isElement ? (
        <div className="min-w-0 overflow-x-auto rounded-md text-xs [&_table]:w-full">
          {output as ReactNode}
        </div>
      ) : (
        <ToolJsonView value={output} />
      )}
    </div>
  );
};
