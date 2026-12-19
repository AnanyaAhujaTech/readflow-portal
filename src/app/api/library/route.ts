import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { requireAuth } from "@/lib/serverAuth";
import { Book, LibraryEntry } from "@/types/models";

export async function GET(req: NextRequest) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const snap = await adminDb
      .collection("library")
      .where("userId", "==", user.uid)
      .get();

    const entries = snap.docs
      .map((doc) => doc.data() as LibraryEntry)
      .sort((a, b) => {
        const timeA = a.lastReadAt || a.addedAt;
        const timeB = b.lastReadAt || b.addedAt;
        return timeB.localeCompare(timeA);
      });

    return NextResponse.json({ entries });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load library";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const { bookId } = await req.json();
    if (!bookId) {
      return NextResponse.json({ error: "bookId is required" }, { status: 400 });
    }

    const bookSnap = await adminDb.collection("books").doc(bookId).get();
    if (!bookSnap.exists) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }
    const book = { id: bookSnap.id, ...bookSnap.data() } as Book;

    const entryId = `${user.uid}_${book.id}`;
    const entryRef = adminDb.collection("library").doc(entryId);
    const existing = await entryRef.get();

    if (existing.exists) {
      return NextResponse.json({ entry: existing.data() });
    }

    const entry: LibraryEntry = {
      id: entryId,
      userId: user.uid,
      bookId: book.id,
      bookTitle: book.title,
      bookAuthor: book.author,
      bookCover: book.coverImage,
      totalPages: book.totalPages,
      status: "pending",
      lastPage: 0,
      maxPageReached: 0,
      addedAt: new Date().toISOString(),
      lastReadAt: null,
    };

    await entryRef.set(entry);
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to add book";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}