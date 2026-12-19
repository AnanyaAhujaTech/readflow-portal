"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { BookOpen, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { LibraryEntry, ReadingStatus } from "@/types/models";

export default function MyLibraryPage() {
  const { profile, loading, authFetch } = useAuth();
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [filter, setFilter] = useState<"all" | ReadingStatus>("all");
  const [fetching, setFetching] = useState(true);

  const loadLibrary = useCallback(async () => {
    setFetching(true);
    const res = await authFetch("/api/library");
    if (res.ok) {
      const data = await res.json();
      setEntries(data.entries || []);
    }
    setFetching(false);
  }, [authFetch]);

  useEffect(() => {
    if (profile) loadLibrary();
  }, [profile, loadLibrary]);

  const handleStatusChange = async (bookId: string, status: ReadingStatus) => {
    const res = await authFetch(`/api/library/${bookId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setEntries((prev) => prev.map((e) => (e.bookId === bookId ? data.entry : e)));
    }
  };

  const handleRemove = async (bookId: string) => {
    if (!confirm("Remove this book from your library?")) return;
    const res = await authFetch(`/api/library/${bookId}`, { method: "DELETE" });
    if (res.ok) {
      setEntries((prev) => prev.filter((e) => e.bookId !== bookId));
    }
  };

  if (loading) return <p className="text-zinc-500">Loading...</p>;
  if (!profile) {
    return (
      <p className="text-zinc-600">
        Please{" "}
        <Link href="/login" className="text-teal-600 underline">
          log in
        </Link>{" "}
        to view your library.
      </p>
    );
  }

  const filtered =
    filter === "all" ? entries : entries.filter((e) => e.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Library</h1>
          <p className="text-sm text-zinc-500">Track reading status or jump back into a book.</p>
        </div>
        <Link
          href="/books"
          className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
        >
          + Browse More Books
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(["all", "in_progress", "pending", "completed"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium capitalize cursor-pointer ${
              filter === tab
                ? "bg-teal-600 text-white"
                : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            {tab.replace("_", " ")}
          </button>
        ))}
      </div>

      {fetching ? (
        <p className="text-zinc-500">Loading library...</p>
      ) : filtered.length === 0 ? (
        <div className="bg-white p-10 rounded-xl border border-zinc-200 text-center text-zinc-500">
          No books in this section yet.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => {
            const pct =
              entry.totalPages > 0
                ? Math.min(100, Math.round((entry.lastPage / entry.totalPages) * 100))
                : 0;

            return (
              <div
                key={entry.id}
                className="bg-white p-4 rounded-xl border border-zinc-200 flex flex-col sm:flex-row items-start sm:items-center gap-4"
              >
                <img
                  src={entry.bookCover}
                  alt={entry.bookTitle}
                  className="w-16 h-22 object-cover rounded border border-zinc-200 shrink-0"
                />

                <div className="flex-1 min-w-0 w-full">
                  <h2 className="font-semibold text-zinc-900 truncate">{entry.bookTitle}</h2>
                  <p className="text-sm text-zinc-500 mb-2">{entry.bookAuthor}</p>

                  <div className="flex items-center justify-between text-xs text-zinc-500 mb-1">
                    <span>
                      Page {entry.lastPage} of {entry.totalPages}
                    </span>
                    <span>{pct}% complete</span>
                  </div>
                  <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={entry.status}
                    onChange={(e) =>
                      handleStatusChange(entry.bookId, e.target.value as ReadingStatus)
                    }
                    className="px-2.5 py-1.5 text-sm border border-zinc-300 rounded-lg bg-white"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>

                  <Link
                    href={`/books/${entry.bookId}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
                  >
                    <BookOpen className="w-4 h-4" />
                    {entry.lastPage > 0 ? "Resume" : "Read"}
                  </Link>

                  <button
                    onClick={() => handleRemove(entry.bookId)}
                    className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Remove from library"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}