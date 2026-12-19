import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { requireAdmin } from "@/lib/serverAuth";

const SAMPLE_BOOKS = [
  {
    title: "The Clockwork Library",
    author: "Elena Vance",
    category: "Fantasy",
    coverImage:
      "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80",
    pages: [
      "Chapter 1: The Brass Door\n\nEvery midnight, the shelves of the Observatory Library shifted three inches to the left. Most apprentices blamed the damp river air, though Mara knew better. She had counted the brass gears humming beneath the floorboards.",
      "On her seventeenth birthday, the Head Archivist handed her a tarnished key. 'Never open the fourth gallery before dawn,' he warned. Naturally, Mara waited until the bell struck two.",
      "Inside the fourth gallery, books did not sit on wood; they hovered inside glass spheres, turning lazily like planets. One slender volume pulsed with faint teal light.",
      "When she cracked its spine, the ink rearranged itself into a map of the city—except half the streets had not been built yet.",
      "Chapter 2: The Missing Hour\n\nBy morning, Mara realized the clock tower outside had stopped at 2:14 AM. Only the library's pocket watch was still ticking, counting backward.",
    ],
  },
  {
    title: "Designing Calm Systems",
    author: "Arjun Mehta",
    category: "Technology",
    coverImage:
      "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=400&q=80",
    pages: [
      "Page 1: Why Speed Alone Fails\n\nGood software respects attention. When an interface shouts with twelve competing badges, users lose their place and abandon the workflow.",
      "Page 2: State Persistence\n\nThe simplest delight in any reading or productivity tool is memory. Returning to the exact line or page you left behind removes friction completely.",
      "Page 3: Designing for Interruption\n\nPeople rarely finish long tasks in one sitting. Assume every session will be interrupted by a train stop, a phone call, or a dead battery.",
      "Page 4: Honest Feedback\n\nProgress bars should reflect real milestones, not arbitrary animations. Clear numbers—like Page 4 of 4—build immediate trust.",
    ],
  },
  {
    title: "Monsoon Letters",
    author: "Meera Nair",
    category: "Fiction",
    coverImage:
      "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=400&q=80",
    pages: [
      "June 14\n\nThe first rain reached the verandah just as the postman bicycled past the gate. He left a single blue inland letter damp at the corners.",
      "June 19\n\nWe spent the afternoon drying old photographs above the kitchen stove. Grandfather swore the train to Shimla used to run slower so passengers could buy roasted corn at every halt.",
      "June 27\n\nThe power went out at dusk, which meant no phones and three uninterrupted hours of stories by candlelight. Nobody complained.",
      "July 3\n\nWhen the clouds finally broke, the hills looked freshly painted. I folded the last letter into my notebook and started packing for Delhi.",
    ],
  },
  {
    title: "Orbit of Glass",
    author: "Liam O'Connor",
    category: "Sci-Fi",
    coverImage:
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=400&q=80",
    pages: [
      "Log 01: Station Meridian\n\nFrom forty thousand kilometers up, storms look silent. Only the telemetry graphs remind you how violent the atmosphere below really is.",
      "Log 02: Signal Drift\n\nAt 0400 hours, Relay Four picked up a repeating prime-number sequence bounced off the lunar farside. Engineering called it solar interference; Commander Lin did not.",
      "Log 03: The Greenhouse\n\nEven in zero gravity, basil grew stubbornly toward the amber LEDs. It was the only room on the station that smelled like Earth.",
      "Log 04: Course Correction\n\nThrusters fired for twelve seconds. Through the viewport, the curved edge of the planet slid away as Meridian turned toward the outer belt.",
      "Log 05: Arrival\n\nAhead of them hung a ring of mirror-bright satellites—older than any launch record in the archive.",
    ],
  },
];

const SAMPLE_READERS = [
  { name: "Riya Sharma", email: "reader1@demo.com", password: "password123" },
  { name: "Kabir Verma", email: "reader2@demo.com", password: "password123" },
];

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin(req);
  if (error) return error;

  try {
    let booksAdded = 0;
    let usersAdded = 0;
    const now = new Date().toISOString();

    const existingBooks = await adminDb.collection("books").get();
    const existingTitles = new Set(existingBooks.docs.map((d) => d.data().title));

    for (const b of SAMPLE_BOOKS) {
      if (existingTitles.has(b.title)) continue;
      const ref = adminDb.collection("books").doc();
      await ref.set({
        id: ref.id,
        ...b,
        totalPages: b.pages.length,
        averageRating: 0,
        ratingCount: 0,
        readCount: 0,
        createdAt: now,
      });
      booksAdded++;
    }

    for (const r of SAMPLE_READERS) {
      try {
        await adminAuth.getUserByEmail(r.email);
      } catch {
        const rec = await adminAuth.createUser({
          email: r.email,
          password: r.password,
          displayName: r.name,
        });
        await adminDb.collection("users").doc(rec.uid).set({
          uid: rec.uid,
          name: r.name,
          email: r.email,
          role: "reader",
          createdAt: now,
          lastActiveAt: now,
        });
        usersAdded++;
      }
    }

    return NextResponse.json({
      message: `Seeded ${booksAdded} books and ${usersAdded} demo readers.`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Seed failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}