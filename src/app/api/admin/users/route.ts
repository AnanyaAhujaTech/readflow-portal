import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { requireAdmin } from "@/lib/serverAuth";
import { UserProfile, UserRole } from "@/types/models";

export async function GET(req: NextRequest) {
  const { error } = await requireAdmin(req);
  if (error) return error;

  try {
    const snap = await adminDb.collection("users").orderBy("createdAt", "desc").get();
    const users = snap.docs.map((doc) => doc.data() as UserProfile);
    return NextResponse.json({ users });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load users";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin(req);
  if (error) return error;

  try {
    const { name, email, password, role } = await req.json();
    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      return NextResponse.json(
        { error: "Name, valid email, and password (6+ chars) are required." },
        { status: 400 }
      );
    }

    const userRecord = await adminAuth.createUser({
      email: email.trim(),
      password,
      displayName: name.trim(),
    });

    const safeRole: UserRole = role === "admin" ? "admin" : "reader";
    const now = new Date().toISOString();
    const profile: UserProfile = {
      uid: userRecord.uid,
      name: name.trim(),
      email: email.trim(),
      role: safeRole,
      createdAt: now,
      lastActiveAt: now,
    };

    await adminDb.collection("users").doc(userRecord.uid).set(profile);
    return NextResponse.json({ user: profile }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create user";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}