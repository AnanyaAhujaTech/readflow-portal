import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";

export async function GET() {
  try {
    await adminDb.collection("_health").doc("ping").set({
      ok: true,
      timestamp: new Date().toISOString(),
    });
    return NextResponse.json({ status: "connected" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ status: "error", message }, { status: 500 });
  }
}