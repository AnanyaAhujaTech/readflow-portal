import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { UserProfile, UserRole } from "@/types/models";

export async function POST(req: NextRequest) {
  try {
    const header = req.headers.get("authorization");
    if (!header?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Missing auth token" }, { status: 401 });
    }

    const decoded = await adminAuth.verifyIdToken(header.slice(7));
    const { name, role } = await req.json();

    const safeRole: UserRole = role === "admin" ? "admin" : "reader";
    const now = new Date().toISOString();

    const profile: UserProfile = {
      uid: decoded.uid,
      name: (name || decoded.email?.split("@")[0] || "User").trim(),
      email: decoded.email || "",
      role: safeRole,
      createdAt: now,
      lastActiveAt: now,
    };

    await adminDb.collection("users").doc(decoded.uid).set(profile);
    return NextResponse.json({ user: profile }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Registration failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}