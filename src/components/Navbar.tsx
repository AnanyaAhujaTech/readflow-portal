"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, LogOut, Sun, Moon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const { profile, loading, logout } = useAuth();
  const router = useRouter();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("readflow-theme");
    const isDark = saved === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("readflow-theme", next ? "dark" : "light");
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <nav className="border-b border-zinc-200 bg-white sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-zinc-900">
          <BookOpen className="w-5 h-5 text-teal-600" />
          <span>ReadFlow</span>
        </Link>

        <div className="flex items-center gap-4 text-sm font-medium text-zinc-700">
          {!loading && profile && (
            <>
              <Link href="/" className="hover:text-teal-600">Home</Link>
              <Link href="/books" className="hover:text-teal-600">Browse</Link>
              {profile.role === "reader" ? (
                <>
                  <Link href="/library" className="hover:text-teal-600">My Library</Link>
                  <Link href="/dashboard" className="hover:text-teal-600">Dashboard</Link>
                </>
              ) : (
                <>
                  <Link href="/admin" className="hover:text-teal-600">Admin Dashboard</Link>
                  <Link href="/admin/books" className="hover:text-teal-600">Books</Link>
                  <Link href="/admin/users" className="hover:text-teal-600">Users</Link>
                </>
              )}
              <div className="flex items-center gap-3 pl-3 border-l border-zinc-200">
                <span className="text-xs px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 capitalize">
                  {profile.role}
                </span>
                <span className="text-zinc-900 hidden sm:inline">{profile.name}</span>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 text-zinc-500 hover:text-red-600 cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {!loading && !profile && (
            <div className="flex items-center gap-3">
              <Link href="/login" className="hover:text-teal-600">Login</Link>
              <Link
                href="/signup"
                className="px-3.5 py-1.5 rounded-lg bg-teal-600 text-white hover:bg-teal-700"
              >
                Sign Up
              </Link>
            </div>
          )}

          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
            title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label="Toggle theme"
          >
            {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </nav>
  );
}