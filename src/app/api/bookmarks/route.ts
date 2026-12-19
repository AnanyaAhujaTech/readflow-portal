import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { requireAuth } from "@/lib/serverAuth";
import { Bookmark } from "@/types/models";

export async function GET(req: NextRequest) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const bookId = req.nextUrl.searchParams.get("bookId");
    const snap = await adminDb
      .collection("bookmarks")
      .where("userId", "==", user.uid)
      .get();

    let bookmarks = snap.docs.map((doc) => doc.data() as Bookmark);
    if (bookId) {
      bookmarks = bookmarks.filter((b) => b.bookId === bookId);
    }
    bookmarks.sort((a, b) => a.pageNumber - b.pageNumber);

    return NextResponse.json({ bookmarks });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load bookmarks";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const { bookId, pageNumber, note = "" } = await req.json();
    if (!bookId || typeof pageNumber !== "number" || pageNumber < 1) {
      return NextResponse.json(
        { error: "bookId and valid pageNumber are required" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const ref = adminDb.collection("bookmarks").doc();
    const bookmark: Bookmark = {
      id: ref.id,
      userId: user.uid,
      bookId,
      pageNumber: Math.floor(pageNumber),
      note: String(note).trim(),
      createdAt: now,
      updatedAt: now,
    };

    await ref.set(bookmark);
    return NextResponse.json({ bookmark }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create bookmark";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}