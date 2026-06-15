"use client";

/**
 * The convergence section of /harness: the visual argument that the three
 * personas are not three agents but many surfaces converging on one shared
 * harness. Persona accents colour-code the audiences across the diagram.
 */
import { useState } from "react";
import { Layers, Users } from "lucide-react";
import { SectionShell, SectionHeader, SoWhat } from "@/components/harness/shared";
import { PERSONA_ACCENT, FUTURE_ACCENT } from "@/components/harness/accents";
import { PERSONA_META, PERSONA_ORDER, type PersonaId } from "@/lib/harness-registry";
import { cn } from "@/lib/utils";

type NodeId = PersonaId | "future";

interface DiagramNode {
  readonly id: NodeId;
  readonly name: string;
  readonly sub: string;
  readonly color: string;
  /** Vertical center of the node in viewBox units. */
  readonly cy: number;
  /** Where its connector meets the hub's left edge. */
  readonly target: number;
  readonly dashed?: boolean;
}

const COLOR: Record<NodeId, string> = {
  fan: "var(--tm-blue)",
  scout: "var(--tm-red)",
  internal: "#1c7d1c",
  future: "var(--tm-text-muted)",
};

const NODES: DiagramNode[] = [
  { id: "fan", name: "Fan", sub: "chat · dashboards", color: COLOR.fan, cy: 66, target: 198 },
  { id: "scout", name: "Scout", sub: "reports · watchlists", color: COLOR.scout, cy: 162, target: 226 },
  { id: "internal", name: "Internal", sub: "editorial · publish", color: COLOR.internal, cy: 258, target: 254 },
  { id: "future", name: "Future agents", sub: "loyalty · ops · betting", color: COLOR.future, cy: 356, target: 290, dashed: true },
];

const NODE_X = 28;
const NODE_W = 196;
const NODE_RIGHT = NODE_X + NODE_W;
const HUB_LEFT = 430;

/** Cubic path from a node's right edge into the hub's left edge. */
function connector(node: DiagramNode): string {
  const x1 = NODE_RIGHT;
  const y1 = node.cy;
  const x2 = HUB_LEFT;
  const y2 = node.target;
  const c = (x1 + x2) / 2;
  return `M${x1},${y1} C ${c},${y1} ${c},${y2} ${x2},${y2}`;
}

export function ConvergenceVision() {
  const [active, setActive] = useState<NodeId | null>(null);

  return (
    <SectionShell id="vision" tint="soft">
      <SectionHeader
        eyebrow="The vision"
        eyebrowTone="navy"
        title={
          <>
            Many agents converge into <span className="text-[var(--tm-blue)]">one football harness.</span>
          </>
        }
        lead="A fan exploring the league, a scout building a signing case, an editor shipping a story — and the agents we haven't built yet. Different surfaces, different goals, but a single foundation underneath: the same model, the same sandbox, the same semantic layer over Transfermarkt's data."
      />

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        {/* The convergence diagram — decorative; the cards below are the controls. */}
        <div className="overflow-hidden rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] shadow-[var(--tm-shadow-sm)]">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--tm-border)] bg-[var(--tm-table-header-bg)] px-3.5 py-2">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-text-muted)]">
              Convergence map
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-[var(--tm-text-muted)]">
              <span aria-hidden className="size-1.5 rounded-full bg-[var(--tm-value-up)] hx-blink" />
              live
            </span>
          </div>
          <ConvergenceDiagram active={active} />
        </div>

        {/* Persona legend — the interactive controls that drive the diagram. */}
        <div className="flex flex-col gap-2.5">
          {NODES.map((node) => (
            <PersonaCard
              key={node.id}
              node={node}
              active={active === node.id}
              onActivate={() => setActive(node.id)}
              onDeactivate={() => setActive((cur) => (cur === node.id ? null : cur))}
            />
          ))}
        </div>
      </div>

      <SoWhat className="mt-8">
        You invest in the foundation once. Every new audience is a composition of parts you already own — not a new
        system to staff, secure, and maintain.
      </SoWhat>
    </SectionShell>
  );
}

function PersonaCard({
  node,
  active,
  onActivate,
  onDeactivate,
}: {
  readonly node: DiagramNode;
  readonly active: boolean;
  readonly onActivate: () => void;
  readonly onDeactivate: () => void;
}) {
  const meta = node.id === "future" ? null : PERSONA_META[node.id];
  const accent = node.id === "future" ? FUTURE_ACCENT : PERSONA_ACCENT[node.id];
  return (
    <button
      type="button"
      onMouseEnter={onActivate}
      onMouseLeave={onDeactivate}
      onFocus={onActivate}
      onBlur={onDeactivate}
      aria-pressed={active}
      className={cn(
        "group flex items-start gap-3 rounded-sm border bg-[var(--tm-box-bg)] px-3.5 py-3 text-left transition-all",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]",
        node.dashed && "border-dashed",
      )}
      style={{
        borderColor: active ? node.color : "var(--tm-border)",
        background: active ? accent.soft : "var(--tm-box-bg)",
        boxShadow: active ? "var(--tm-shadow-sm)" : "var(--tm-shadow-xs)",
      }}
    >
      <span
        aria-hidden
        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-sm"
        style={{ background: accent.soft, color: node.color, border: `1px solid ${node.color}` }}
      >
        {node.id === "future" ? <Layers className="size-4" /> : <Users className="size-4" />}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="font-bold text-[15px] text-[var(--tm-navy)]">{node.name}</span>
          <span
            className="rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wide"
            style={{ background: node.color, color: "#fff" }}
          >
            {node.id === "future" ? "next" : "live"}
          </span>
        </span>
        <span className="mt-1 block text-[12.5px] leading-snug text-[var(--tm-text-muted)]">
          {meta ? meta.tagline : "The same harness, recomposed for whatever audience comes next."}
        </span>
      </span>
    </button>
  );
}

function ConvergenceDiagram({ active }: { readonly active: NodeId | null }) {
  return (
    <svg
      viewBox="0 0 960 410"
      className="block h-auto w-full"
      role="img"
      aria-label="Diagram: the Fan, Scout, Internal and future agents all converge into one shared football harness that runs on Vercel and Eve."
    >
      {/* Connectors (drawn first, behind the nodes). */}
      {NODES.map((node) => {
        const d = connector(node);
        const isActive = active === node.id;
        const dim = active !== null && !isActive;
        return (
          <g key={node.id} style={{ transition: "opacity .25s ease", opacity: dim ? 0.28 : 1 }}>
            <path d={d} fill="none" stroke={node.color} strokeWidth={isActive ? 2.4 : 1.4} opacity={0.45} />
            <path
              d={d}
              fill="none"
              stroke={node.color}
              strokeWidth={isActive ? 2.4 : 1.6}
              strokeLinecap="round"
              className="hx-flow"
            />
          </g>
        );
      })}

      {/* Persona / agent nodes. */}
      {NODES.map((node) => {
        const isActive = active === node.id;
        const dim = active !== null && !isActive;
        return (
          <g key={node.id} style={{ transition: "opacity .25s ease", opacity: dim ? 0.4 : 1 }}>
            <rect
              x={NODE_X}
              y={node.cy - 28}
              width={NODE_W}
              height={56}
              rx={6}
              fill="var(--tm-box-bg)"
              stroke={node.color}
              strokeWidth={isActive ? 2 : 1.25}
              strokeDasharray={node.dashed ? "5 4" : undefined}
            />
            <rect x={NODE_X} y={node.cy - 28} width={4} height={56} rx={2} fill={node.color} />
            <text x={NODE_X + 18} y={node.cy - 4} fontSize={16} fontWeight={700} fill="var(--tm-navy)">
              {node.name}
            </text>
            <text x={NODE_X + 18} y={node.cy + 15} fontSize={11.5} fill="var(--tm-text-muted)" fontFamily="var(--font-mono)">
              {node.sub}
            </text>
          </g>
        );
      })}

      {/* Pulsing ring behind the hub. */}
      <rect x={HUB_LEFT - 16} y={134} width={282} height={172} rx={16} fill="var(--tm-blue)" opacity={0.1} className="hx-pulse" />

      {/* The hub — the one harness. */}
      <g>
        <rect x={HUB_LEFT} y={150} width={250} height={140} rx={12} fill="var(--tm-navy)" />
        <rect x={HUB_LEFT} y={150} width={250} height={140} rx={12} fill="none" stroke="var(--tm-blue-bright)" strokeWidth={1} opacity={0.5} />
        {/* hub glyph */}
        <g transform={`translate(${HUB_LEFT + 26}, 178)`} stroke="#fff" fill="none">
          <circle cx="9" cy="9" r="6" strokeWidth="1.6" />
          <circle cx="9" cy="9" r="11" strokeWidth="1" opacity="0.4" />
          <circle cx="9" cy="9" r="2" fill="#fff" stroke="none" />
        </g>
        <text x={HUB_LEFT + 56} y={192} fontSize={18} fontWeight={700} fill="#fff">
          The Football Harness
        </text>
        <text x={HUB_LEFT + 24} y={224} fontSize={12.5} fill="rgba(255,255,255,0.82)" fontFamily="var(--font-mono)">
          one model
        </text>
        <text x={HUB_LEFT + 24} y={246} fontSize={12.5} fill="rgba(255,255,255,0.82)" fontFamily="var(--font-mono)">
          one sandbox
        </text>
        <text x={HUB_LEFT + 24} y={268} fontSize={12.5} fill="rgba(255,255,255,0.82)" fontFamily="var(--font-mono)">
          one semantic layer
        </text>
      </g>

      {/* Connector down to the runtime base plate. */}
      <path d={`M${HUB_LEFT + 125},290 L ${HUB_LEFT + 125},322`} stroke="var(--tm-border)" strokeWidth={1.5} />
      <rect
        x={HUB_LEFT + 6}
        y={322}
        width={238}
        height={44}
        rx={8}
        fill="var(--tm-box-bg)"
        stroke="var(--tm-border)"
        strokeWidth={1.25}
      />
      <text
        x={HUB_LEFT + 125}
        y={349}
        fontSize={12}
        fontWeight={700}
        fill="var(--tm-navy)"
        textAnchor="middle"
        fontFamily="var(--font-mono)"
      >
        runs on Vercel · powered by Eve
      </text>
    </svg>
  );
}
