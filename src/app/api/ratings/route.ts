import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { requireAuth } from "@/lib/serverAuth";
import { Rating } from "@/types/models";

export async function GET(req: NextRequest) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const bookId = req.nextUrl.searchParams.get("bookId");
    if (!bookId) {
      return NextResponse.json({ error: "bookId is required" }, { status: 400 });
    }

    const [ratingSnap, bookSnap] = await Promise.all([
      adminDb.collection("ratings").doc(`${user.uid}_${bookId}`).get(),
      adminDb.collection("books").doc(bookId).get(),
    ]);

    const userRating = ratingSnap.exists ? (ratingSnap.data() as Rating).rating : null;
    const bookData = bookSnap.exists ? bookSnap.data() : null;

    return NextResponse.json({
      userRating,
      averageRating: bookData?.averageRating || 0,
      ratingCount: bookData?.ratingCount || 0,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load rating";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireAuth(req);
  if (error || !user) return error;

  try {
    const { bookId, rating } = await req.json();
    if (!bookId || typeof rating !== "number" || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "bookId and rating between 1 and 5 are required" },
        { status: 400 }
      );
    }

    const roundedRating = Math.round(rating);
    const ratingId = `${user.uid}_${bookId}`;
    const ratingDoc: Rating = {
      id: ratingId,
      userId: user.uid,
      bookId,
      rating: roundedRating,
      updatedAt: new Date().toISOString(),
    };

    await adminDb.collection("ratings").doc(ratingId).set(ratingDoc);

    // Recalculate book's averageRating & ratingCount
    const allRatingsSnap = await adminDb
      .collection("ratings")
      .where("bookId", "==", bookId)
      .get();

    const values = allRatingsSnap.docs.map((d) => (d.data() as Rating).rating);
    const ratingCount = values.length;
    const averageRating =
      ratingCount > 0
        ? Number((values.reduce((sum, v) => sum + v, 0) / ratingCount).toFixed(2))
        : 0;

    await adminDb.collection("books").doc(bookId).update({
      averageRating,
      ratingCount,
    });

    return NextResponse.json({
      userRating: roundedRating,
      averageRating,
      ratingCount,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save rating";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}