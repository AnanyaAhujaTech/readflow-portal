import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { requireAdmin } from "@/lib/serverAuth";
import { UserRole } from "@/types/models";

type RouteContext = { params: Promise<{ uid: string }> };

export async function PUT(req: NextRequest, context: RouteContext) {
  const { error } = await requireAdmin(req);
  if (error) return error;

  try {
    const { uid } = await context.params;
    const { name, email, role, password } = await req.json();

    const authUpdates: { displayName?: string; email?: string; password?: string } = {};
    const dbUpdates: { name?: string; email?: string; role?: UserRole } = {};

    if (name?.trim()) {
      authUpdates.displayName = name.trim();
      dbUpdates.name = name.trim();
    }
    if (email?.trim()) {
      authUpdates.email = email.trim();
      dbUpdates.email = email.trim();
    }
    if (password && password.length >= 6) {
      authUpdates.password = password;
    }
    if (role === "admin" || role === "reader") {
      dbUpdates.role = role;
    }

    if (Object.keys(authUpdates).length > 0) {
      await adminAuth.updateUser(uid, authUpdates);
    }
    await adminDb.collection("users").doc(uid).update(dbUpdates);

    const updated = await adminDb.collection("users").doc(uid).get();
    return NextResponse.json({ user: updated.data() });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update user";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const { user, error } = await requireAdmin(req);
  if (error || !user) return error;

  try {
    const { uid } = await context.params;
    if (uid === user.uid) {
      return NextResponse.json(
        { error: "You cannot delete your own admin account." },
        { status: 400 }
      );
    }

    await adminAuth.deleteUser(uid).catch(() => {});
    await adminDb.collection("users").doc(uid).delete();
    return NextResponse.json({ deleted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete user";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}