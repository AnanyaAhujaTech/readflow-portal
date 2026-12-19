"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { CheckCircle2, BookOpen, Clock, FileText, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { LibraryEntry } from "@/types/models";

const STATUS_BADGE: Record<LibraryEntry["status"], string> = {
  completed: "bg-emerald-50 text-emerald-700",
  in_progress: "bg-teal-50 text-teal-700",
  pending: "bg-zinc-100 text-zinc-600",
};

const STATUS_LABEL: Record<LibraryEntry["status"], string> = {
  completed: "Completed",
  in_progress: "In Progress",
  pending: "Pending",
};

export default function ReaderDashboardPage() {
  const { profile, loading: authLoading, authFetch } = useAuth();
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const res = await authFetch("/api/library");
    if (res.ok) {
      const data = await res.json();
      setEntries(data.entries || []);
    }
    setLoading(false);
  }, [authFetch]);

  useEffect(() => {
    if (!authLoading && profile) loadDashboard();
    else if (!authLoading) setLoading(false);
  }, [authLoading, profile, loadDashboard]);

  if (authLoading || loading) return <p className="text-zinc-500">Loading dashboard...</p>;

  if (!profile) {
    return (
      <p className="text-zinc-600">
        Please{" "}
        <Link href="/login" className="text-teal-600 underline">
          log in
        </Link>{" "}
        to view your Reader Dashboard.
      </p>
    );
  }

  const completedCount = entries.filter((e) => e.status === "completed").length;
  const inProgressCount = entries.filter((e) => e.status === "in_progress").length;
  const pendingCount = entries.filter((e) => e.status === "pending").length;
  const totalPagesRead = entries.reduce(
    (sum, e) => sum + Math.max(e.maxPageReached || 0, e.lastPage || 0),
    0
  );

  const stats = [
    {
      label: "Books Completed",
      value: completedCount,
      icon: CheckCircle2,
      accent: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "In Progress",
      value: inProgressCount,
      icon: BookOpen,
      accent: "text-teal-600 bg-teal-50",
    },
    {
      label: "Pending",
      value: pendingCount,
      icon: Clock,
      accent: "text-amber-600 bg-amber-50",
    },
    {
      label: "Total Pages Read",
      value: totalPagesRead,
      icon: FileText,
      accent: "text-sky-600 bg-sky-50",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Reader Dashboard</h1>
          <p className="text-sm text-zinc-500">
            Your reading overview and book-by-book progress, {profile.name}.
          </p>
        </div>
        <Link
          href="/books"
          className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
        >
          Browse Books
        </Link>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-white p-5 rounded-xl border border-zinc-200 flex items-center gap-4"
            >
              <div className={`p-3 rounded-lg ${stat.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-zinc-900">{stat.value}</div>
                <div className="text-xs text-zinc-500">{stat.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Progress Bar for Each Book */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900">Your Books Progress</h2>
          <Link href="/library" className="text-sm text-teal-600 hover:underline">
            Manage Library
          </Link>
        </div>

        {entries.length === 0 ? (
          <p className="text-sm text-zinc-500">
            No books in your library yet.{" "}
            <Link href="/books" className="text-teal-600 underline">
              Browse the catalog
            </Link>{" "}
            to add your first book.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {entries.map((entry) => {
              const pct =
                entry.totalPages > 0
                  ? Math.min(100, Math.round((entry.lastPage / entry.totalPages) * 100))
                  : 0;

              return (
                <div
                  key={entry.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  <img
                    src={entry.bookCover}
                    alt={entry.bookTitle}
                    className="w-12 h-16 object-cover rounded border border-zinc-200 shrink-0"
                  />

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-medium text-zinc-900 truncate">{entry.bookTitle}</h3>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          STATUS_BADGE[entry.status]
                        }`}
                      >
                        {STATUS_LABEL[entry.status]}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span>
                        Page {entry.lastPage} of {entry.totalPages}
                      </span>
                      <span className="font-medium text-zinc-700">{pct}% complete</span>
                    </div>

                    <div className="w-full h-2.5 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          entry.status === "completed" ? "bg-emerald-600" : "bg-teal-600"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <Link
                    href={`/books/${entry.bookId}`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-teal-600 hover:text-teal-700 shrink-0"
                  >
                    {entry.status === "pending"
                      ? "Start"
                      : entry.status === "completed"
                        ? "Read Again"
                        : "Continue"}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}