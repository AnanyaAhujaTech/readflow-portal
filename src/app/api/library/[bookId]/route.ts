import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { requireAuth } from "@/lib/serverAuth";
import { LibraryEntry, ReadingStatus } from "@/types/models";

type RouteContext = { params: Promise<{ bookId: string }> };

export async function GET(req: NextRequest, context: RouteContext) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const { bookId } = await context.params;
    const snap = await adminDb.collection("library").doc(`${user.uid}_${bookId}`).get();
    return NextResponse.json({ entry: snap.exists ? snap.data() : null });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch library entry";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const { bookId } = await context.params;
    const { status } = await req.json();

    const validStatuses: ReadingStatus[] = ["pending", "in_progress", "completed"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid reading status" }, { status: 400 });
    }

    const ref = adminDb.collection("library").doc(`${user.uid}_${bookId}`);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Book not in your library" }, { status: 404 });
    }

    const current = snap.data() as LibraryEntry;
    const updates: Partial<LibraryEntry> = { status };

    if (status === "completed") {
      updates.lastPage = current.totalPages;
      updates.maxPageReached = current.totalPages;
      updates.lastReadAt = new Date().toISOString();
    } else if (status === "pending") {
      updates.lastPage = 0;
    } else if (status === "in_progress" && current.lastPage === 0) {
      updates.lastPage = 1;
      updates.maxPageReached = Math.max(current.maxPageReached, 1);
      updates.lastReadAt = new Date().toISOString();
    }

    await ref.update(updates);
    return NextResponse.json({ entry: { ...current, ...updates } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update status";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const { bookId } = await context.params;
    await adminDb.collection("library").doc(`${user.uid}_${bookId}`).delete();
    return NextResponse.json({ deleted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to remove book";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}