"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Search, Plus, Check, BookOpen, Star } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Book, LibraryEntry } from "@/types/models";

export default function BrowseBooksPage() {
  const { profile, authFetch } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [allCategories, setAllCategories] = useState<string[]>([]);
  const [libraryIds, setLibraryIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);

  const loadBooks = useCallback(async (q: string, cat: string) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (cat !== "all") params.set("category", cat);

    const res = await fetch(`/api/books?${params.toString()}`);
    const data = await res.json();
    const list: Book[] = data.books || [];
    setBooks(list);

    if (!q.trim() && cat === "all") {
      const cats = Array.from(new Set(list.map((b) => b.category))).sort();
      setAllCategories(cats);
    }
    setLoading(false);
  }, []);

  const loadLibrary = useCallback(async () => {
    if (!profile) return;
    const res = await authFetch("/api/library");
    if (!res.ok) return;
    const data = await res.json();
    const ids = new Set<string>((data.entries || []).map((e: LibraryEntry) => e.bookId));
    setLibraryIds(ids);
  }, [profile, authFetch]);

  useEffect(() => {
    loadBooks(search, category);
  }, [search, category, loadBooks]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const handleAddToLibrary = async (bookId: string) => {
    setAddingId(bookId);
    const res = await authFetch("/api/library", {
      method: "POST",
      body: JSON.stringify({ bookId }),
    });
    if (res.ok) {
      setLibraryIds((prev) => new Set(prev).add(bookId));
    }
    setAddingId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Browse Books</h1>
        <p className="text-sm text-zinc-500">Search the catalog, add books to your library, or start reading right away.</p>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, author, or category..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 bg-white border border-zinc-300 rounded-lg text-sm"
        >
          <option value="all">All Categories</option>
          {allCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Book Grid */}
      {loading ? (
        <p className="text-zinc-500">Loading catalog...</p>
      ) : books.length === 0 ? (
        <div className="bg-white p-10 rounded-xl border border-zinc-200 text-center text-zinc-500">
          No books matched your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {books.map((book) => {
            const inLibrary = libraryIds.has(book.id);
            return (
              <div
                key={book.id}
                className="bg-white rounded-xl border border-zinc-200 overflow-hidden flex flex-col shadow-sm"
              >
                <img
                  src={book.coverImage}
                  alt={book.title}
                  className="w-full h-48 object-cover bg-zinc-100"
                />
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-zinc-500 mb-1">
                      <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 font-medium">
                        {book.category}
                      </span>
                      <span>{book.totalPages} pages</span>
                    </div>
                    <h2 className="font-semibold text-lg text-zinc-900">{book.title}</h2>
                    <p className="text-sm text-zinc-500">by {book.author}</p>
                    {book.ratingCount > 0 && (
                      <div className="flex items-center gap-1 mt-2 text-xs text-amber-600 font-medium">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        <span>{book.averageRating.toFixed(1)}</span>
                        <span className="text-zinc-400">({book.ratingCount})</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
                    <Link
                      href={`/books/${book.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
                    >
                      <BookOpen className="w-4 h-4" /> Read
                    </Link>

                    {profile && (
                      <button
                        disabled={inLibrary || addingId === book.id}
                        onClick={() => handleAddToLibrary(book.id)}
                        className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium border cursor-pointer ${
                          inLibrary
                            ? "border-teal-200 bg-teal-50 text-teal-700 cursor-default"
                            : "border-zinc-300 text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        {inLibrary ? (
                          <>
                            <Check className="w-4 h-4" /> Added
                          </>
                        ) : (
                          <>
                            <Plus className="w-4 h-4" /> {addingId === book.id ? "..." : "Library"}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
