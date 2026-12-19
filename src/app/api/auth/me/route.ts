import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { requireAuth } from "@/lib/serverAuth";

export async function GET(req: NextRequest) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  const now = new Date().toISOString();
  await adminDb.collection("users").doc(user.uid).update({ lastActiveAt: now });

  return NextResponse.json({ user: { ...user, lastActiveAt: now } });
}