export type Mood = 'triste' | 'reflexivo' | 'calmo' | 'feliz' | 'radiante';

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  streak: number;
  totalGratitudes: number;
  hydrationGoal: number;
  sleepGoal: number;
  createdAt: string;
}

export interface JournalEntry {
  id?: string;
  uid: string;
  date: string;
  mood: Mood;
  gratitudes: string[];
  notes: string;
  categories: string[];
  hydration_ml: number;
  sleep_hours: number;
  createdAt: string;
}

export interface Category {
  id?: string;
  uid: string;
  name: string;
  icon: string;
  createdAt: string;
}

export interface Quote {
  id?: string;
  text: string;
  author: string;
  category?: string;
}
