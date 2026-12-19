"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight, CheckCircle2, Cloud } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Book, LibraryEntry } from "@/types/models";
import ReaderExtras from "@/components/ReaderExtras";

function BookReaderContent() {
  const params = useParams<{ id: string }>();
  const bookId = params?.id;
  const { profile, loading: authLoading, authFetch } = useAuth();

  const [book, setBook] = useState<Book | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [resumedFrom, setResumedFrom] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  const saveProgress = useCallback(
    async (pageNum: number, recordActivity = true) => {
      if (!profile || !bookId) return;
      setSyncState("saving");
      try {
        const res = await authFetch("/api/progress", {
          method: "POST",
          body: JSON.stringify({ bookId, pageNumber: pageNum, recordActivity }),
        });
        if (res.ok) setSyncState("saved");
      } catch {
        setSyncState("idle");
      }
    },
    [profile, bookId, authFetch]
  );

  // Load book + saved progress so it resumes on the exact last page
  useEffect(() => {
    if (!bookId || authLoading) return;

    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");

      const bookRes = await fetch(`/api/books/${bookId}`);
      if (!bookRes.ok) {
        if (!cancelled) {
          setError("Book not found.");
          setLoading(false);
        }
        return;
      }
      const { book: loadedBook } = (await bookRes.json()) as { book: Book };
      if (cancelled) return;
      setBook(loadedBook);

      let startPage = 1;
      let existingEntry: LibraryEntry | null = null;

      if (profile) {
        const libRes = await authFetch(`/api/library/${bookId}`);
        if (libRes.ok) {
          const libData = await libRes.json();
          existingEntry = libData.entry as LibraryEntry | null;
        }

        if (existingEntry && existingEntry.lastPage >= 1) {
          startPage = Math.min(existingEntry.lastPage, loadedBook.totalPages);
          if (startPage > 1) setResumedFrom(startPage);
        } else {
          // First time opening: save page 1 immediately so it appears in Continue Reading
          saveProgress(1, true);
        }
      }

      if (!cancelled) {
        setCurrentPage(startPage);
        setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [bookId, authLoading, profile, authFetch, saveProgress]);

  const goToPage = useCallback(
    (nextPage: number) => {
      if (!book) return;
      const clamped = Math.max(1, Math.min(nextPage, book.totalPages));
      if (clamped === currentPage) return;
      setCurrentPage(clamped);
      setResumedFrom(null);
      saveProgress(clamped, true);
    },
    [book, currentPage, saveProgress]
  );

  // Keyboard support: Left/Right arrows turn pages
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") goToPage(currentPage + 1);
      if (e.key === "ArrowLeft") goToPage(currentPage - 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentPage, goToPage]);

  if (loading) return <p className="text-zinc-500">Opening book...</p>;
  if (error || !book) {
    return (
      <div className="space-y-3">
        <p className="text-red-600">{error || "Could not load book."}</p>
        <Link href="/books" className="text-teal-600 underline text-sm">
          Back to Browse
        </Link>
      </div>
    );
  }

  const progressPct = Math.round((currentPage / book.totalPages) * 100);
  const pageContent = book.pages[currentPage - 1] || "";

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/library"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-teal-600"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Library
        </Link>

        <div className="flex items-center gap-3 text-xs text-zinc-500">
          {profile ? (
            <span className="inline-flex items-center gap-1 text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">
              <Cloud className="w-3.5 h-3.5" />
              {syncState === "saving" ? "Saving page..." : "Progress synced"}
            </span>
          ) : (
            <Link href="/login" className="text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
              Log in to sync progress
            </Link>
          )}
        </div>
      </div>

      {resumedFrom && (
        <div className="px-4 py-2.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-sm">
          Resumed from where you left off — <strong>Page {resumedFrom}</strong>.
        </div>
      )}

      {/* Kindle-Style Reading Card */}
      <div className="bg-[#fffdf8] border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Header + Progress Bar */}
        <div className="px-6 sm:px-10 pt-6 pb-4 border-b border-zinc-100">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-zinc-900">{book.title}</h1>
              <p className="text-sm text-zinc-500">by {book.author}</p>
            </div>
            <div className="text-right text-xs text-zinc-500 shrink-0">
              <div className="font-medium text-zinc-800">
                Page {currentPage} of {book.totalPages}
              </div>
              <div>{progressPct}% complete</div>
            </div>
          </div>

          <div className="mt-3 w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Page Text */}
        <article className="px-6 sm:px-10 py-10 min-h-[340px] text-zinc-800 text-lg leading-8 font-serif whitespace-pre-wrap">
          {pageContent}
        </article>

        {/* Footer Navigation */}
        <div className="px-6 sm:px-10 py-4 bg-zinc-50/80 border-t border-zinc-200 flex items-center justify-between">
          <button
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          <div className="text-xs text-zinc-500 flex items-center gap-1.5">
            {currentPage === book.totalPages ? (
              <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                <CheckCircle2 className="w-4 h-4" /> Book Completed
              </span>
            ) : (
              <span>Use ← / → keys or buttons</span>
            )}
          </div>

          <button
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= book.totalPages}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bookmarks & Ratings Panel */}
      <ReaderExtras
        bookId={book.id}
        currentPage={currentPage}
        totalPages={book.totalPages}
        onJumpToPage={goToPage}
      />
    </div>
  );
}

export default function BookReaderPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Opening book...</p>}>
      <BookReaderContent />
    </Suspense>
  );
}