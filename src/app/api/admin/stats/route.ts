import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { requireAdmin } from "@/lib/serverAuth";
import { Book, LibraryEntry, ReadingActivity, UserProfile } from "@/types/models";

function getLast7Days(): string[] {
  const days: string[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    days.push(d.toISOString().slice(0, 10)); // "YYYY-MM-DD"
  }
  return days;
}

export async function GET(req: NextRequest) {
  const { error } = await requireAdmin(req);
  if (error) return error;

  try {
    const [usersSnap, booksSnap, librarySnap, activitySnap] = await Promise.all([
      adminDb.collection("users").get(),
      adminDb.collection("books").get(),
      adminDb.collection("library").get(),
      adminDb.collection("readingActivity").get(),
    ]);

    const users = usersSnap.docs.map((d) => d.data() as UserProfile);
    const books = booksSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Book));
    const libraryEntries = librarySnap.docs.map((d) => d.data() as LibraryEntry);
    const activities = activitySnap.docs.map((d) => d.data() as ReadingActivity);

    const last7Days = getLast7Days();
    const cutoffDate = last7Days[0]; // 6 days ago ("YYYY-MM-DD")
    const cutoffIso = new Date(`${cutoffDate}T00:00:00.000Z`).toISOString();

    // Active users who read in the last 7 days
    const activeReaderIds = new Set<string>();
    for (const act of activities) {
      if (act.date >= cutoffDate && act.pagesTurned > 0) {
        activeReaderIds.add(act.userId);
      }
    }
    for (const entry of libraryEntries) {
      if (entry.lastReadAt && entry.lastReadAt >= cutoffIso) {
        activeReaderIds.add(entry.userId);
      }
    }

    // Books currently being read
    const inProgressEntries = libraryEntries.filter((e) => e.status === "in_progress");
    const uniqueBooksBeingRead = new Set(inProgressEntries.map((e) => e.bookId)).size;

    // Library status breakdown
    const statusBreakdown = [
      {
        status: "Completed",
        count: libraryEntries.filter((e) => e.status === "completed").length,
      },
      {
        status: "In Progress",
        count: inProgressEntries.length,
      },
      {
        status: "Pending",
        count: libraryEntries.filter((e) => e.status === "pending").length,
      },
    ];

    // Most-read books (ranked by readCount / library readers)
    const readersPerBook = new Map<string, number>();
    for (const entry of libraryEntries) {
      if (entry.lastPage > 0 || entry.status !== "pending") {
        readersPerBook.set(entry.bookId, (readersPerBook.get(entry.bookId) || 0) + 1);
      }
    }

    const mostReadBooks = books
      .map((book) => ({
        id: book.id,
        title: book.title,
        author: book.author,
        category: book.category,
        reads: Math.max(book.readCount || 0, readersPerBook.get(book.id) || 0),
        averageRating: book.averageRating || 0,
      }))
      .sort((a, b) => b.reads - a.reads)
      .slice(0, 5);

    // Daily reading activity for the last 7 days
    const pagesByDate = new Map<string, number>();
    const usersByDate = new Map<string, Set<string>>();

    for (const day of last7Days) {
      pagesByDate.set(day, 0);
      usersByDate.set(day, new Set());
    }

    for (const act of activities) {
      if (pagesByDate.has(act.date)) {
        pagesByDate.set(act.date, (pagesByDate.get(act.date) || 0) + (act.pagesTurned || 0));
        usersByDate.get(act.date)?.add(act.userId);
      }
    }

    const dailyActivity = last7Days.map((date) => {
      const d = new Date(`${date}T00:00:00Z`);
      const label = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
      return {
        date,
        label,
        pagesTurned: pagesByDate.get(date) || 0,
        activeReaders: usersByDate.get(date)?.size || 0,
      };
    });

    return NextResponse.json({
      totalUsers: users.length,
      activeUsers: activeReaderIds.size,
      totalBooks: books.length,
      booksCurrentlyBeingRead: uniqueBooksBeingRead,
      activeReadingSessions: inProgressEntries.length,
      mostReadBooks,
      dailyActivity,
      statusBreakdown,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load admin stats";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}