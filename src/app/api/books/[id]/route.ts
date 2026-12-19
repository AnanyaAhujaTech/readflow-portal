import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { requireAdmin } from "@/lib/serverAuth";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const snap = await adminDb.collection("books").doc(id).get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }
    return NextResponse.json({ book: { id: snap.id, ...snap.data() } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch book";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, context: RouteContext) {
  const { error } = await requireAdmin(req);
  if (error) return error;

  try {
    const { id } = await context.params;
    const ref = adminDb.collection("books").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    const { title, author, category, coverImage, pages } = await req.json();
    const cleanPages: string[] = Array.isArray(pages)
      ? pages.map((p) => String(p).trim()).filter(Boolean)
      : [];

    if (!title?.trim() || !author?.trim() || !category?.trim() || cleanPages.length === 0) {
      return NextResponse.json(
        { error: "Title, author, category, and at least one page are required." },
        { status: 400 }
      );
    }

    const updates = {
      title: title.trim(),
      author: author.trim(),
      category: category.trim(),
      coverImage: coverImage?.trim() || snap.data()?.coverImage || "",
      pages: cleanPages,
      totalPages: cleanPages.length,
    };

    await ref.update(updates);
    return NextResponse.json({ book: { id, ...snap.data(), ...updates } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update book";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const { error } = await requireAdmin(req);
  if (error) return error;

  try {
    const { id } = await context.params;
    await adminDb.collection("books").doc(id).delete();
    return NextResponse.json({ deleted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete book";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}