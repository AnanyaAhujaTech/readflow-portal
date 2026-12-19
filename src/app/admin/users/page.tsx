"use client";

import { useEffect, useState, useCallback } from "react";
import { UserPlus, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { UserProfile, UserRole } from "@/types/models";

export default function AdminUsersPage() {
  const { profile, loading, authFetch } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [fetching, setFetching] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");

  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("reader");
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setFetching(true);
    const res = await authFetch("/api/admin/users");
    const data = await res.json();
    setUsers(data.users || []);
    setFetching(false);
  }, [authFetch]);

  useEffect(() => {
    if (profile?.role === "admin") loadUsers();
  }, [profile, loadUsers]);

  const resetForm = () => {
    setEditingUid(null);
    setName("");
    setEmail("");
    setPassword("");
    setRole("reader");
  };

  const startEdit = (u: UserProfile) => {
    setEditingUid(u.uid);
    setName(u.name);
    setEmail(u.email);
    setPassword("");
    setRole(u.role);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setStatusMsg("");
    setSaving(true);

    const url = editingUid ? `/api/admin/users/${editingUid}` : "/api/admin/users";
    const method = editingUid ? "PUT" : "POST";

    const res = await authFetch(url, {
      method,
      body: JSON.stringify({ name, email, password: password || undefined, role }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error || "Could not save user");
      return;
    }

    setStatusMsg(editingUid ? "User updated." : "User created.");
    resetForm();
    loadUsers();
  };

  const handleDelete = async (uid: string) => {
    if (!confirm("Delete this user permanently?")) return;
    setError("");
    const res = await authFetch(`/api/admin/users/${uid}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not delete user");
      return;
    }
    setStatusMsg("User deleted.");
    loadUsers();
  };

  if (loading) return <p className="text-zinc-500">Loading...</p>;
  if (!profile || profile.role !== "admin") {
    return <p className="text-red-600 font-medium">Admin access required.</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Manage Users</h1>
        <p className="text-sm text-zinc-500">Create, edit roles, or remove Reader and Admin accounts.</p>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-teal-50 text-teal-800 text-sm">{statusMsg}</div>
      )}
      {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}

      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded-xl border border-zinc-200 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-lg">
            {editingUid ? "Edit User" : "Create New User"}
          </h2>
          {editingUid && (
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
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name"
            className="px-3 py-2 border border-zinc-300 rounded-lg"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="px-3 py-2 border border-zinc-300 rounded-lg"
          />
          <input
            type="password"
            required={!editingUid}
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={editingUid ? "New Password (leave blank to keep)" : "Password (6+ chars)"}
            className="px-3 py-2 border border-zinc-300 rounded-lg"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="px-3 py-2 border border-zinc-300 rounded-lg bg-white"
          >
            <option value="reader">Reader</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-white font-medium hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          {saving ? "Saving..." : editingUid ? "Update User" : "Create User"}
        </button>
      </form>

      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Role</th>
              <th className="p-4">Last Active</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {fetching ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-zinc-500">
                  Loading users...
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.uid} className="hover:bg-zinc-50">
                  <td className="p-4 font-medium text-zinc-900">{u.name}</td>
                  <td className="p-4 text-zinc-600">{u.email}</td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs capitalize ${
                        u.role === "admin"
                          ? "bg-teal-50 text-teal-700"
                          : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="p-4 text-zinc-500 text-xs">
                    {new Date(u.lastActiveAt).toLocaleDateString()}
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      onClick={() => startEdit(u)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 hover:bg-zinc-100 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    {u.uid !== profile.uid && (
                      <button
                        onClick={() => handleDelete(u.uid)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    )}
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