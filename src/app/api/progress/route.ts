import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import { requireAuth } from "@/lib/serverAuth";
import { Book, LibraryEntry, ReadingStatus } from "@/types/models";

export async function POST(req: NextRequest) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const { bookId, pageNumber, recordActivity = true } = await req.json();
    if (!bookId || typeof pageNumber !== "number") {
      return NextResponse.json(
        { error: "bookId and numeric pageNumber are required" },
        { status: 400 }
      );
    }

    const bookRef = adminDb.collection("books").doc(bookId);
    const bookSnap = await bookRef.get();
    if (!bookSnap.exists) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }
    const book = { id: bookSnap.id, ...bookSnap.data() } as Book;

    const clampedPage = Math.max(1, Math.min(Math.floor(pageNumber), book.totalPages));
    const now = new Date().toISOString();
    const today = now.slice(0, 10); // "YYYY-MM-DD"

    const entryId = `${user.uid}_${book.id}`;
    const entryRef = adminDb.collection("library").doc(entryId);
    const existingSnap = await entryRef.get();
    const existing = existingSnap.exists ? (existingSnap.data() as LibraryEntry) : null;

    const isFirstTimeOpening = !existing || existing.lastPage === 0;
    const status: ReadingStatus =
      clampedPage >= book.totalPages ? "completed" : "in_progress";

    const updatedEntry: LibraryEntry = {
      id: entryId,
      userId: user.uid,
      bookId: book.id,
      bookTitle: book.title,
      bookAuthor: book.author,
      bookCover: book.coverImage,
      totalPages: book.totalPages,
      status,
      lastPage: clampedPage,
      maxPageReached: Math.max(existing?.maxPageReached || 0, clampedPage),
      addedAt: existing?.addedAt || now,
      lastReadAt: now,
    };

    const writes: Promise<unknown>[] = [
      entryRef.set(updatedEntry),
      adminDb.collection("users").doc(user.uid).update({ lastActiveAt: now }),
    ];

    // Increment book's readCount the first time this user starts reading it
    if (isFirstTimeOpening) {
      writes.push(bookRef.update({ readCount: FieldValue.increment(1) }));
    }

    // Log daily reading activity for Admin Dashboard charts
    if (recordActivity) {
      const activityId = `${user.uid}_${book.id}_${today}`;
      writes.push(
        adminDb
          .collection("readingActivity")
          .doc(activityId)
          .set(
            {
              id: activityId,
              userId: user.uid,
              bookId: book.id,
              date: today,
              pagesTurned: FieldValue.increment(1),
              updatedAt: now,
            },
            { merge: true }
          )
      );
    }

    await Promise.all(writes);

    return NextResponse.json({ entry: updatedEntry });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save progress";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}