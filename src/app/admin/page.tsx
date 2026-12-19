"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Users, Activity, BookOpen, BookMarked, Star } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useAuth } from "@/context/AuthContext";

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalBooks: number;
  booksCurrentlyBeingRead: number;
  activeReadingSessions: number;
  mostReadBooks: {
    id: string;
    title: string;
    author: string;
    category: string;
    reads: number;
    averageRating: number;
  }[];
  dailyActivity: {
    date: string;
    label: string;
    pagesTurned: number;
    activeReaders: number;
  }[];
  statusBreakdown: {
    status: string;
    count: number;
  }[];
}

export default function AdminDashboardPage() {
  const { profile, loading: authLoading, authFetch } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await authFetch("/api/admin/stats");
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to load dashboard");
      setLoading(false);
      return;
    }
    setStats(data as AdminStats);
    setLoading(false);
  }, [authFetch]);

  useEffect(() => {
    if (!authLoading && profile?.role === "admin") {
      loadStats();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, profile, loadStats]);

  if (authLoading || loading) return <p className="text-zinc-500">Loading admin dashboard...</p>;

  if (!profile || profile.role !== "admin") {
    return <p className="text-red-600 font-medium">Admin access required.</p>;
  }

  if (error || !stats) {
    return <p className="text-red-600">{error || "Could not load analytics."}</p>;
  }

  const kpis = [
    {
      label: "Total Users",
      value: stats.totalUsers,
      sub: "Registered accounts",
      icon: Users,
      accent: "text-teal-700 bg-teal-50",
    },
    {
      label: "Active Users (7d)",
      value: stats.activeUsers,
      sub: "Read in the last 7 days",
      icon: Activity,
      accent: "text-emerald-700 bg-emerald-50",
    },
    {
      label: "Total Books",
      value: stats.totalBooks,
      sub: "Available in catalog",
      icon: BookOpen,
      accent: "text-sky-700 bg-sky-50",
    },
    {
      label: "Currently Being Read",
      value: stats.booksCurrentlyBeingRead,
      sub: `${stats.activeReadingSessions} active reader session${
        stats.activeReadingSessions === 1 ? "" : "s"
      }`,
      icon: BookMarked,
      accent: "text-amber-700 bg-amber-50",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Admin Dashboard</h1>
          <p className="text-sm text-zinc-500">
            Portal-wide overview of users, books, and reading activity.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/books"
            className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
          >
            Manage Books
          </Link>
          <Link
            href="/admin/users"
            className="px-4 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-700 text-sm font-medium hover:bg-zinc-50"
          >
            Manage Users
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white p-5 rounded-xl border border-zinc-200 flex items-start gap-4"
            >
              <div className={`p-3 rounded-lg shrink-0 ${kpi.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-zinc-900">{kpi.value}</div>
                <div className="text-sm font-medium text-zinc-700">{kpi.label}</div>
                <div className="text-xs text-zinc-400 mt-0.5">{kpi.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Pages Read Chart */}
        <div className="bg-white p-6 rounded-xl border border-zinc-200 space-y-4">
          <div>
            <h2 className="font-semibold text-zinc-900">Reading Activity (Last 7 Days)</h2>
            <p className="text-xs text-zinc-500">Total pages turned per day across all readers</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.dailyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#71717a" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#71717a" />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="pagesTurned"
                  name="Pages Turned"
                  stroke="#9333ea"
                  fill="#e9d5ff"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Library Status Breakdown Chart */}
        <div className="bg-white p-6 rounded-xl border border-zinc-200 space-y-4">
          <div>
            <h2 className="font-semibold text-zinc-900">Reader Library Status</h2>
            <p className="text-xs text-zinc-500">
              Distribution of completed, in-progress, and pending books
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.statusBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} stroke="#71717a" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#71717a" />
                <Tooltip />
                <Bar dataKey="count" name="Books" fill="#9333ea" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Most-Read Books */}
      <div className="bg-white p-6 rounded-xl border border-zinc-200 space-y-4">
        <div>
          <h2 className="font-semibold text-zinc-900">Most-Read Books</h2>
          <p className="text-xs text-zinc-500">Top titles ranked by total reads</p>
        </div>

        {stats.mostReadBooks.length === 0 ? (
          <p className="text-sm text-zinc-500">No reading data yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 text-zinc-500 text-xs uppercase">
                <tr>
                  <th className="py-2 pr-4">#</th>
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Author</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Rating</th>
                  <th className="py-2 text-right">Reads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {stats.mostReadBooks.map((book, idx) => (
                  <tr key={book.id} className="hover:bg-zinc-50">
                    <td className="py-3 pr-4 font-medium text-zinc-400">{idx + 1}</td>
                    <td className="py-3 pr-4 font-medium text-zinc-900">{book.title}</td>
                    <td className="py-3 pr-4 text-zinc-600">{book.author}</td>
                    <td className="py-3 pr-4">
                      <span className="px-2 py-0.5 rounded-full text-xs bg-zinc-100 text-zinc-700">
                        {book.category}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-zinc-600">
                      {book.averageRating > 0 ? (
                        <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {book.averageRating.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>
                    <td className="py-3 text-right font-semibold text-teal-700">{book.reads}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}