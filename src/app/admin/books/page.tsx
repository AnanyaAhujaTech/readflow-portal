"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Book } from "@/types/models";

const PAGE_DELIMITER = "\n---\n";

export default function AdminBooksPage() {
  const { profile, loading, authFetch } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [fetching, setFetching] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");

  // Form state (Create + Edit)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [pagesText, setPagesText] = useState("");
  const [saving, setSaving] = useState(false);

  const loadBooks = useCallback(async () => {
    setFetching(true);
    const res = await fetch("/api/books");
    const data = await res.json();
    setBooks(data.books || []);
    setFetching(false);
  }, []);

  useEffect(() => {
    if (profile?.role === "admin") loadBooks();
  }, [profile, loadBooks]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setAuthor("");
    setCategory("");
    setCoverImage("");
    setPagesText("");
  };

  const startEdit = (book: Book) => {
    setEditingId(book.id);
    setTitle(book.title);
    setAuthor(book.author);
    setCategory(book.category);
    setCoverImage(book.coverImage);
    setPagesText(book.pages.join(PAGE_DELIMITER));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setStatusMsg("");
    setSaving(true);

    const pages = pagesText
      .split(/\n---+\n/g)
      .map((p) => p.trim())
      .filter(Boolean);

    const url = editingId ? `/api/books/${editingId}` : "/api/books";
    const method = editingId ? "PUT" : "POST";

    const res = await authFetch(url, {
      method,
      body: JSON.stringify({ title, author, category, coverImage, pages }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error || "Could not save book");
      return;
    }

    setStatusMsg(editingId ? "Book updated." : "Book created.");
    resetForm();
    loadBooks();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this book?")) return;
    const res = await authFetch(`/api/books/${id}`, { method: "DELETE" });
    if (res.ok) {
      setStatusMsg("Book deleted.");
      loadBooks();
    }
  };

  const handleSeed = async () => {
    setError("");
    setStatusMsg("Seeding sample data...");
    const res = await authFetch("/api/admin/seed", { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Seed failed");
      setStatusMsg("");
      return;
    }
    setStatusMsg(data.message);
    loadBooks();
  };

  if (loading) return <p className="text-zinc-500">Loading...</p>;
  if (!profile || profile.role !== "admin") {
    return <p className="text-red-600 font-medium">Admin access required.</p>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Manage Books</h1>
          <p className="text-sm text-zinc-500">Create, edit, or delete books and their pages.</p>
        </div>
        <button
          onClick={handleSeed}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          Seed Sample Books & Readers
        </button>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-teal-50 text-teal-800 text-sm">{statusMsg}</div>
      )}
      {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}

      {/* Create / Edit Book Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded-xl border border-zinc-200 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-lg">
            {editingId ? "Edit Book" : "Add New Book"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-sm text-zinc-500 hover:text-zinc-800 cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Book Title"
            className="px-3 py-2 border border-zinc-300 rounded-lg"
          />
          <input
            required
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Author"
            className="px-3 py-2 border border-zinc-300 rounded-lg"
          />
          <input
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (e.g., Fantasy, Sci-Fi, Tech)"
            className="px-3 py-2 border border-zinc-300 rounded-lg"
          />
          <input
            value={coverImage}
            onChange={(e) => setCoverImage(e.target.value)}
            placeholder="Cover Image URL (optional)"
            className="px-3 py-2 border border-zinc-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Book Content (separate pages with <code className="bg-zinc-100 px-1 rounded">---</code> on its own line)
          </label>
          <textarea
            required
            rows={7}
            value={pagesText}
            onChange={(e) => setPagesText(e.target.value)}
            placeholder={"Page 1 text here...\n---\nPage 2 text here...\n---\nPage 3 text here..."}
            className="w-full px-3 py-2 border border-zinc-300 rounded-lg font-mono text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-white font-medium hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {saving ? "Saving..." : editingId ? "Update Book" : "Create Book"}
        </button>
      </form>

      {/* Books List */}
      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
            <tr>
              <th className="p-4">Book</th>
              <th className="p-4">Category</th>
              <th className="p-4">Pages</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {fetching ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-zinc-500">
                  Loading books...
                </td>
              </tr>
            ) : books.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-zinc-500">
                  No books yet. Click &quot;Seed Sample Books &amp; Readers&quot; or add one above.
                </td>
              </tr>
            ) : (
              books.map((book) => (
                <tr key={book.id} className="hover:bg-zinc-50">
                  <td className="p-4 flex items-center gap-3">
                    <img
                      src={book.coverImage}
                      alt={book.title}
                      className="w-10 h-14 object-cover rounded border border-zinc-200"
                    />
                    <div>
                      <div className="font-medium text-zinc-900">{book.title}</div>
                      <div className="text-xs text-zinc-500">{book.author}</div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-0.5 rounded-full text-xs bg-zinc-100 text-zinc-700">
                      {book.category}
                    </span>
                  </td>
                  <td className="p-4 text-zinc-600">{book.totalPages} pages</td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      onClick={() => startEdit(book)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 hover:bg-zinc-100 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(book.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}