export type UserRole = "admin" | "reader";
export type ReadingStatus = "pending" | "in_progress" | "completed";

// Collection: "users" | Document ID: uid (from Firebase Auth)
export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  lastActiveAt: string; // Updated on login & page turn (for 7-day active users)
}

// Collection: "books" | Document ID: auto-generated
export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  coverImage: string; // Image URL
  pages: string[]; // Each element is 1 page of text
  totalPages: number;
  averageRating: number;
  ratingCount: number;
  readCount: number; // Incremented when readers open/read the book
  createdAt: string;
}

// Collection: "library" | Document ID: `${userId}_${bookId}`
export interface LibraryEntry {
  id: string;
  userId: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCover: string;
  totalPages: number;
  status: ReadingStatus;
  lastPage: number; // 0 if pending, 1..totalPages once opened
  maxPageReached: number; // Used to calculate total pages read accurately
  addedAt: string;
  lastReadAt: string | null;
}

// Collection: "bookmarks" | Document ID: auto-generated
export interface Bookmark {
  id: string;
  userId: string;
  bookId: string;
  pageNumber: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

// Collection: "ratings" | Document ID: `${userId}_${bookId}`
export interface Rating {
  id: string;
  userId: string;
  bookId: string;
  rating: number; // 1 to 5
  updatedAt: string;
}

// Collection: "readingActivity" | Document ID: `${userId}_${bookId}_${YYYY-MM-DD}`
export interface ReadingActivity {
  id: string;
  userId: string;
  bookId: string;
  date: string; // "YYYY-MM-DD" for easy chart grouping
  pagesTurned: number;
  updatedAt: string;
}