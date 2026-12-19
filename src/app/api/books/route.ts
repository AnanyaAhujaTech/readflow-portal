import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { requireAdmin } from "@/lib/serverAuth";
import { Book } from "@/types/models";

const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80";

export async function GET(req: NextRequest) {
  try {
    const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
    const category = (req.nextUrl.searchParams.get("category") || "").trim().toLowerCase();

    const snap = await adminDb.collection("books").orderBy("createdAt", "desc").get();
    let books: Book[] = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Book));

    if (q) {
      books = books.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
      );
    }
    if (category && category !== "all") {
      books = books.filter((b) => b.category.toLowerCase() === category);
    }

    return NextResponse.json({ books });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load books";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin(req);
  if (error) return error;

  try {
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

    const docRef = adminDb.collection("books").doc();
    const newBook: Book = {
      id: docRef.id,
      title: title.trim(),
      author: author.trim(),
      category: category.trim(),
      coverImage: coverImage?.trim() || FALLBACK_COVER,
      pages: cleanPages,
      totalPages: cleanPages.length,
      averageRating: 0,
      ratingCount: 0,
      readCount: 0,
      createdAt: new Date().toISOString(),
    };

    await docRef.set(newBook);
    return NextResponse.json({ book: newBook }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create book";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}