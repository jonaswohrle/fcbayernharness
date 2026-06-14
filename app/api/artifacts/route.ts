import { NextResponse } from "next/server";
import {
  ArtifactPayloadSchema,
  coercePayload,
  type SavedArtifact,
} from "@/lib/artifacts";
import { getArtifactById, listArtifacts } from "@/lib/server/artifact-store";

export const runtime = "nodejs";

/**
 * Library API. `GET /api/artifacts` lists saved artifacts (reports, articles,
 * watchlists, digests). `GET /api/artifacts?id=<uuid>` fetches one. Reads go
 * through the same store the agent tools write to.
 */

function toSavedArtifact(row: Record<string, unknown>): SavedArtifact | null {
  const parsed = ArtifactPayloadSchema.safeParse(coercePayload(row.payload));
  if (!parsed.success) return null;
  return {
    id: String(row.id),
    kind: parsed.data.kind,
    title: String(row.title ?? ""),
    payload: parsed.data,
    status: row.status ? (String(row.status) as SavedArtifact["status"]) : undefined,
    createdAt: row.created_at ? String(row.created_at) : "",
    updatedAt: row.updated_at ? String(row.updated_at) : "",
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  try {
    if (id) {
      const row = await getArtifactById(id);
      if (!row) {
        return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
      }
      const artifact = toSavedArtifact(row);
      if (!artifact) {
        return NextResponse.json(
          { ok: false, error: "Artifact payload could not be parsed." },
          { status: 422 },
        );
      }
      return NextResponse.json({ ok: true, artifact });
    }

    const rows = await listArtifacts();
    const artifacts = rows
      .map(toSavedArtifact)
      .filter((a): a is SavedArtifact => a !== null);
    return NextResponse.json({ ok: true, artifacts });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
