import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { UserProfile } from "@/types/models";

export async function getAuthUser(req: NextRequest): Promise<UserProfile | null> {
  const header = req.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;

  const token = header.slice(7);
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const snap = await adminDb.collection("users").doc(decoded.uid).get();
    if (!snap.exists) return null;
    return snap.data() as UserProfile;
  } catch {
    return null;
  }
}

export async function requireAuth(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { user, error: null };
}

export async function requireAdmin(req: NextRequest) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return { user: null, error };
  if (user.role !== "admin") {
    return {
      user: null,
      error: NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 }),
    };
  }
  return { user, error: null };
}