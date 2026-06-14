import { EditorialDesk } from "@/components/editorial/editorial-desk";

/** Deep-link into a specific draft on the Editorial Desk. */
export default async function InternalDraftPage({
  params,
}: {
  params: Promise<{ draftId: string }>;
}) {
  const { draftId } = await params;
  return <EditorialDesk initialDraftId={draftId} />;
}
