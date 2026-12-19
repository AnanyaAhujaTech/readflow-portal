import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { requireAuth } from "@/lib/serverAuth";
import { Bookmark } from "@/types/models";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, context: RouteContext) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const { id } = await context.params;
    const ref = adminDb.collection("bookmarks").doc(id);
    const snap = await ref.get();

    if (!snap.exists) {
      return NextResponse.json({ error: "Bookmark not found" }, { status: 404 });
    }
    const existing = snap.data() as Bookmark;
    if (existing.userId !== user.uid) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { note, pageNumber } = await req.json();
    const updates: Partial<Bookmark> = {
      updatedAt: new Date().toISOString(),
    };
    if (typeof note === "string") updates.note = note.trim();
    if (typeof pageNumber === "number" && pageNumber >= 1) {
      updates.pageNumber = Math.floor(pageNumber);
    }

    await ref.update(updates);
    return NextResponse.json({ bookmark: { ...existing, ...updates } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update bookmark";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const { id } = await context.params;
    const ref = adminDb.collection("bookmarks").doc(id);
    const snap = await ref.get();

    if (!snap.exists) {
      return NextResponse.json({ error: "Bookmark not found" }, { status: 404 });
    }
    const existing = snap.data() as Bookmark;
    if (existing.userId !== user.uid) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await ref.delete();
    return NextResponse.json({ deleted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete bookmark";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}