import { EditorialDesk } from "@/components/editorial/editorial-desk";

export const metadata = {
  title: "Football Harness — Editorial Desk",
  description:
    "A Transfermarkt newsroom for the agentic editorial workflow: draft, review, revise and publish articles from live transfer data.",
};

/**
 * The Editorial Desk — a Transfermarkt newsroom for the agentic editorial
 * workflow. A Kanban board grouped by editorial phase (Drafting → Awaiting
 * review → Revising → Published) is the home view; clicking a card opens a
 * detail split with a live internal-persona agent chat (left) and the
 * editorial canvas (right). Both surfaces poll the editorial API so the desk
 * reflects the durable workflow live.
 */
export default function InternalPage() {
  return <EditorialDesk />;
}
