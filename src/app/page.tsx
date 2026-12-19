"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ArrowRight, Clock, Star } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Book, LibraryEntry } from "@/types/models";
import VioletVortexSplash from "@/components/VioletVortexSplash";

export default function HomePage() {
  const { profile, loading: authLoading, login, authFetch } = useAuth();
  const router = useRouter();

  const [showSplash, setShowSplash] = useState(true);
  const [continueReading, setContinueReading] = useState<LibraryEntry[]>([]);
  const [recentBooks, setRecentBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  // Inline Login form state (revealed right after the vortex fades out)
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  const loadHomeData = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [booksRes, libRes] = await Promise.all([
        fetch("/api/books"),
        authFetch("/api/library"),
      ]);

      if (booksRes.ok) {
        const data = await booksRes.json();
        setRecentBooks((data.books || []).slice(0, 6));
      }
      if (libRes.ok) {
        const libData = await libRes.json();
        const entries: LibraryEntry[] = libData.entries || [];
        setContinueReading(entries.filter((e) => e.status === "in_progress"));
      }
    } finally {
      setLoading(false);
    }
  }, [profile, authFetch]);

  useEffect(() => {
    if (!authLoading) loadHomeData();
  }, [authLoading, loadHomeData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (user.role === "admin") {
        router.push("/admin");
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Invalid email or password");
    } finally {
      setSubmitting(false);
    }
  };

  // Match vortex background during initial auth check to prevent any flash
  if (authLoading) {
    return <div className="fixed inset-0 z-50 bg-[#070312]" />;
  }

  // Logged-out experience: Violet Vortex Splash -> dissolves into Login page
  if (!profile) {
    return (
      <>
        {showSplash && <VioletVortexSplash onComplete={handleSplashComplete} />}

        <div className="max-w-md mx-auto mt-10 bg-white p-8 rounded-xl border border-zinc-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-lg bg-teal-600 text-white flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg text-zinc-900">ReadFlow</span>
          </div>

          <h1 className="text-2xl font-bold mb-1 text-zinc-900">Welcome back</h1>
          <p className="text-sm text-zinc-500 mb-6">
            Log in to pick up right where you left off.
          </p>

          {loginError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-teal-600 text-white font-medium hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-zinc-600">
            New here?{" "}
            <Link href="/signup" className="text-teal-600 font-medium hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </>
    );
  }

  // Logged-in Home Page (Continue Reading + Featured Books)
  return (
    <div className="space-y-10">
      <section className="bg-white border border-zinc-200 rounded-2xl p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
            Welcome back, {profile.name}
          </h1>
          <p className="text-zinc-600 text-sm sm:text-base">
            Every page turn syncs to your account so you can pick up on the exact page across
            sessions and devices.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            href="/books"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
          >
            <BookOpen className="w-4 h-4" /> Browse Catalog
          </Link>
          {profile.role === "reader" ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-zinc-300 bg-white text-zinc-700 text-sm font-medium hover:bg-zinc-50"
            >
              My Dashboard
            </Link>
          ) : (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-zinc-300 bg-white text-zinc-700 text-sm font-medium hover:bg-zinc-50"
            >
              Admin Dashboard
            </Link>
          )}
        </div>
      </section>

      {/* Continue Reading Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-zinc-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-teal-600" />
            Continue Reading
          </h2>
          <Link
            href="/library"
            className="text-sm text-teal-600 hover:underline inline-flex items-center gap-1"
          >
            View Library <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-zinc-500">Loading your current reads...</p>
        ) : continueReading.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-6 text-sm text-zinc-500">
            You have no books in progress right now. Open any book from the catalog to start
            tracking your progress.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {continueReading.map((entry) => {
              const pct =
                entry.totalPages > 0
                  ? Math.min(100, Math.round((entry.lastPage / entry.totalPages) * 100))
                  : 0;

              return (
                <div
                  key={entry.id}
                  className="bg-white border border-zinc-200 rounded-xl p-4 flex gap-4 items-center shadow-sm"
                >
                  <img
                    src={entry.bookCover}
                    alt={entry.bookTitle}
                    className="w-16 h-24 object-cover rounded-lg border border-zinc-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div>
                      <h3 className="font-semibold text-zinc-900 truncate">{entry.bookTitle}</h3>
                      <p className="text-xs text-zinc-500 truncate">{entry.bookAuthor}</p>
                    </div>

                    <div className="space-y-1">
                      <div className="text-xs font-medium text-zinc-700">
                        Page {entry.lastPage} of {entry.totalPages}, {pct}% complete
                      </div>
                      <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-teal-600 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      href={`/books/${entry.bookId}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800"
                    >
                      Resume Reading <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Catalog Preview */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-zinc-900">Featured Books</h2>
          <Link
            href="/books"
            className="text-sm text-teal-600 hover:underline inline-flex items-center gap-1"
          >
            See all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-zinc-500">Loading books...</p>
        ) : recentBooks.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-6 text-sm text-zinc-500">
            No books available yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {recentBooks.map((book) => (
              <Link
                key={book.id}
                href={`/books/${book.id}`}
                className="group bg-white border border-zinc-200 rounded-xl overflow-hidden hover:border-teal-400 transition-colors"
              >
                <img
                  src={book.coverImage}
                  alt={book.title}
                  className="w-full h-40 object-cover bg-zinc-100"
                />
                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span className="text-teal-700 font-medium">{book.category}</span>
                    <span>{book.totalPages} pages</span>
                  </div>
                  <h3 className="font-semibold text-zinc-900 group-hover:text-teal-700 truncate">
                    {book.title}
                  </h3>
                  <p className="text-xs text-zinc-500 truncate">by {book.author}</p>
                  {book.ratingCount > 0 && (
                    <div className="flex items-center gap-1 pt-1 text-xs text-amber-600 font-medium">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {book.averageRating.toFixed(1)} ({book.ratingCount})
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}