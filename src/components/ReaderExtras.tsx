"use client";

import { useEffect, useState, useCallback } from "react";
import { Bookmark as BookmarkIcon, Star, Pencil, Trash2, Check, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Bookmark } from "@/types/models";

interface ReaderExtrasProps {
  bookId: string;
  currentPage: number;
  totalPages: number;
  onJumpToPage: (page: number) => void;
}

export default function ReaderExtras({
  bookId,
  currentPage,
  totalPages,
  onJumpToPage,
}: ReaderExtrasProps) {
  const { profile, authFetch } = useAuth();

  // Ratings state
  const [userRating, setUserRating] = useState<number | null>(null);
  const [avgRating, setAvgRating] = useState(0);
  const [ratingCount, setRatingCount] = useState(0);
  const [hoverStar, setHoverStar] = useState(0);
  const [savingRating, setSavingRating] = useState(false);

  // Bookmarks state
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [note, setNote] = useState("");
  const [addingBookmark, setAddingBookmark] = useState(false);

  // Edit bookmark state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNote, setEditNote] = useState("");
  const [editPage, setEditPage] = useState(1);

  const loadData = useCallback(async () => {
    if (!profile) return;
    const [bmRes, rtRes] = await Promise.all([
      authFetch(`/api/bookmarks?bookId=${bookId}`),
      authFetch(`/api/ratings?bookId=${bookId}`),
    ]);
    if (bmRes.ok) {
      const bmData = await bmRes.json();
      setBookmarks(bmData.bookmarks || []);
    }
    if (rtRes.ok) {
      const rtData = await rtRes.json();
      setUserRating(rtData.userRating);
      setAvgRating(rtData.averageRating || 0);
      setRatingCount(rtData.ratingCount || 0);
    }
  }, [profile, bookId, authFetch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRate = async (stars: number) => {
    if (!profile || savingRating) return;
    setSavingRating(true);
    const res = await authFetch("/api/ratings", {
      method: "POST",
      body: JSON.stringify({ bookId, rating: stars }),
    });
    if (res.ok) {
      const data = await res.json();
      setUserRating(data.userRating);
      setAvgRating(data.averageRating);
      setRatingCount(data.ratingCount);
    }
    setSavingRating(false);
  };

  const handleAddBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setAddingBookmark(true);
    const res = await authFetch("/api/bookmarks", {
      method: "POST",
      body: JSON.stringify({ bookId, pageNumber: currentPage, note }),
    });
    if (res.ok) {
      const data = await res.json();
      setBookmarks((prev) =>
        [...prev, data.bookmark as Bookmark].sort((a, b) => a.pageNumber - b.pageNumber)
      );
      setNote("");
    }
    setAddingBookmark(false);
  };

  const startEdit = (bm: Bookmark) => {
    setEditingId(bm.id);
    setEditNote(bm.note);
    setEditPage(bm.pageNumber);
  };

  const handleUpdateBookmark = async (id: string) => {
    const res = await authFetch(`/api/bookmarks/${id}`, {
      method: "PUT",
      body: JSON.stringify({ note: editNote, pageNumber: Number(editPage) }),
    });
    if (res.ok) {
      const data = await res.json();
      setBookmarks((prev) =>
        prev
          .map((b) => (b.id === id ? (data.bookmark as Bookmark) : b))
          .sort((a, b) => a.pageNumber - b.pageNumber)
      );
      setEditingId(null);
    }
  };

  const handleDeleteBookmark = async (id: string) => {
    const res = await authFetch(`/api/bookmarks/${id}`, { method: "DELETE" });
    if (res.ok) {
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
    }
  };

  if (!profile) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* Ratings Card */}
      <div className="bg-white p-5 rounded-xl border border-zinc-200 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-zinc-900">Rate this Book</h2>
          {ratingCount > 0 && (
            <span className="text-xs text-zinc-500">
              Avg: <strong className="text-zinc-800">{avgRating.toFixed(1)}</strong> ({ratingCount})
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((star) => {
            const filled = star <= (hoverStar || userRating || 0);
            return (
              <button
                key={star}
                type="button"
                disabled={savingRating}
                onMouseEnter={() => setHoverStar(star)}
                onMouseLeave={() => setHoverStar(0)}
                onClick={() => handleRate(star)}
                className="p-1 cursor-pointer disabled:opacity-50"
                title={`Rate ${star} star${star > 1 ? "s" : ""}`}
              >
                <Star
                  className={`w-6 h-6 transition-colors ${
                    filled ? "fill-amber-400 text-amber-400" : "text-zinc-300"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <p className="text-xs text-zinc-500">
          {userRating
            ? `Your rating: ${userRating}/5 (click any star to update)`
            : "Click a star to submit your rating."}
        </p>
      </div>

      {/* Bookmarks Card */}
      <div className="bg-white p-5 rounded-xl border border-zinc-200 space-y-4">
        <h2 className="font-semibold text-zinc-900 flex items-center gap-2">
          <BookmarkIcon className="w-4 h-4 text-teal-600" />
          Bookmarks ({bookmarks.length})
        </h2>

        <form onSubmit={handleAddBookmark} className="flex gap-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={`Optional note for Page ${currentPage}...`}
            className="flex-1 px-3 py-1.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="submit"
            disabled={addingBookmark}
            className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-50 shrink-0 cursor-pointer"
          >
            + Page {currentPage}
          </button>
        </form>

        {bookmarks.length === 0 ? (
          <p className="text-xs text-zinc-400">No bookmarks for this book yet.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 max-h-52 overflow-y-auto">
            {bookmarks.map((bm) => (
              <li key={bm.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                {editingId === bm.id ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={totalPages}
                      value={editPage}
                      onChange={(e) => setEditPage(Number(e.target.value))}
                      className="w-16 px-2 py-1 text-xs border border-zinc-300 rounded"
                    />
                    <input
                      type="text"
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="Bookmark note"
                      className="flex-1 px-2 py-1 text-xs border border-zinc-300 rounded"
                    />
                    <button
                      onClick={() => handleUpdateBookmark(bm.id)}
                      className="p-1 text-teal-600 hover:bg-teal-50 rounded cursor-pointer"
                      title="Save"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="p-1 text-zinc-400 hover:bg-zinc-100 rounded cursor-pointer"
                      title="Cancel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => onJumpToPage(bm.pageNumber)}
                      className="text-left flex-1 min-w-0 hover:text-teal-700 cursor-pointer"
                    >
                      <span className="font-medium text-teal-700 mr-2">Page {bm.pageNumber}</span>
                      <span className="text-zinc-600 truncate">
                        {bm.note || "Saved bookmark"}
                      </span>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => startEdit(bm)}
                        className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                        title="Edit bookmark"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteBookmark(bm.id)}
                        className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                        title="Delete bookmark"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}