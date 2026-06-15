// The "/harness" explainer: a single scrollable narrative assembled from the
// section components below, all reading from the canonical story in `lib/story.ts`
// + `lib/harness-registry.ts`. Order here is the reading order of the page.
import { AppHeader } from "@/components/tm/app-header";
import { HarnessHero } from "@/components/harness/hero";
import { ConvergenceVision } from "@/components/harness/vision";
import { Primitives } from "@/components/harness/primitives";
import { EveAutomatic } from "@/components/harness/eve-automatic";
import { D0Lesson } from "@/components/harness/d0-lesson";
import { HarnessExplorer } from "@/components/harness/harness-explorer";
import { Closing } from "@/components/harness/closing";
import "./harness.css";

export const metadata = {
  title: "Football Harness — one harness, many agents",
  description:
    "How Transfermarkt's research agents are built: many agents converging on one football harness, composed by Eve from Vercel's AI primitives.",
};

export default function HarnessPage() {
  return (
    <div className="hx flex min-h-dvh flex-col bg-[var(--tm-body-bg)] text-[var(--tm-text)]">
      <AppHeader />
      <main className="flex-1">
        <HarnessHero />
        <ConvergenceVision />
        <Primitives />
        <EveAutomatic />
        <D0Lesson />
        <HarnessExplorer />
        <Closing />
      </main>
    </div>
  );
}
