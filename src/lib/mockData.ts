// Mock data for LOCKEDIN prototype
export type GoalCategory = "Career" | "Fitness" | "Creative" | "Academic" | "Personal" | "Side Hustle" | "Mental Health";
export type RevealFormat = "reel" | "final" | "highlights";

export interface User {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  vaultScore: number;
  streak: number;
}

export interface Goal {
  id: string;
  userId: string;
  title: string;
  category: GoalCategory;
  why?: string;
  deadline: number; // ms timestamp
  format: RevealFormat;
  sealedCount: number;
  hypeCount: number;
  status: "active" | "revealed" | "failed";
  buddy?: string;
}

export interface SealedPost {
  id: string;
  goalId: string;
  userId: string;
  timestamp: number;
  unlocksAt: number;
  type: "photo" | "video" | "text" | "voice";
  hype: { lock: number; fire: number; eyes: number };
}

const now = Date.now();
const hours = (h: number) => h * 60 * 60 * 1000;
const days = (d: number) => d * 24 * hours(1);

export const currentUser: User = {
  id: "u0",
  name: "you",
  handle: "lockedin_kid",
  avatar: "🔥",
  vaultScore: 1247,
  streak: 12,
};

export const users: User[] = [
  currentUser,
  { id: "u1", name: "Maya R.", handle: "mayagrinds", avatar: "🦅", vaultScore: 3421, streak: 47 },
  { id: "u2", name: "Devon", handle: "devon.eth", avatar: "🌑", vaultScore: 892, streak: 6 },
  { id: "u3", name: "Sana", handle: "sanaftw", avatar: "⚡", vaultScore: 2104, streak: 23 },
  { id: "u4", name: "Kai", handle: "kaixbuilds", avatar: "🛠", vaultScore: 5530, streak: 91 },
  { id: "u5", name: "Jules", handle: "julesoff", avatar: "🎧", vaultScore: 412, streak: 3 },
  { id: "u6", name: "Ren", handle: "ren.png", avatar: "🪞", vaultScore: 1880, streak: 19 },
];

export const goals: Goal[] = [
  { id: "g1", userId: "u1", title: "Ship my portfolio site", category: "Career", deadline: now + hours(2) + 14 * 60 * 1000, format: "reel", sealedCount: 23, hypeCount: 184, status: "active" },
  { id: "g2", userId: "u4", title: "Launch v1 in 7 days", category: "Side Hustle", deadline: now + days(1) + hours(8), format: "highlights", sealedCount: 41, hypeCount: 612, status: "active", buddy: "u3" },
  { id: "g3", userId: "u3", title: "Cut to 68kg", category: "Fitness", deadline: now + days(4), format: "final", sealedCount: 18, hypeCount: 92, status: "active" },
  { id: "g4", userId: "u2", title: "Finish the EP", category: "Creative", deadline: now + days(11), format: "reel", sealedCount: 9, hypeCount: 37, status: "active" },
  { id: "g5", userId: "u6", title: "Pass the bar", category: "Academic", deadline: now + days(28), format: "final", sealedCount: 52, hypeCount: 220, status: "active" },
  { id: "g6", userId: "u5", title: "30 days no doomscroll", category: "Mental Health", deadline: now + hours(6), format: "highlights", sealedCount: 28, hypeCount: 71, status: "active" },
  { id: "g0", userId: "u0", title: "Build LOCKEDIN MVP", category: "Side Hustle", why: "I keep talking, never shipping. This time it ships.", deadline: now + days(5) + hours(3), format: "reel", sealedCount: 7, hypeCount: 24, status: "active" },
  { id: "g0b", userId: "u0", title: "Run 5k under 22min", category: "Fitness", deadline: now + days(14), format: "final", sealedCount: 4, hypeCount: 8, status: "active" },
];

// Generate sealed posts
function genPosts(): SealedPost[] {
  const out: SealedPost[] = [];
  let id = 0;
  for (const g of goals) {
    const n = Math.min(g.sealedCount, 6);
    for (let i = 0; i < n; i++) {
      out.push({
        id: `p${id++}`,
        goalId: g.id,
        userId: g.userId,
        timestamp: now - hours(i * 5 + 1) - Math.random() * hours(3),
        unlocksAt: g.deadline,
        type: (["photo", "video", "text", "voice"] as const)[i % 4],
        hype: { lock: Math.floor(Math.random() * 40), fire: Math.floor(Math.random() * 80), eyes: Math.floor(Math.random() * 30) },
      });
    }
  }
  return out.sort((a, b) => b.timestamp - a.timestamp);
}

export const sealedPosts: SealedPost[] = genPosts();

export const userById = (id: string) => users.find((u) => u.id === id)!;
export const goalById = (id: string) => goals.find((g) => g.id === id)!;

// Recently revealed (for Drops tab)
export interface Reveal {
  id: string;
  goalId: string;
  userId: string;
  revealedAt: number;
  postsCount: number;
  outcome: "won" | "missed";
  hype: number;
  preview: string; // emoji preview
}

export const reveals: Reveal[] = [
  { id: "r1", goalId: "g2", userId: "u4", revealedAt: now - 1000 * 60 * 2, postsCount: 41, outcome: "won", hype: 1240, preview: "🚀" },
  { id: "r2", goalId: "g6", userId: "u5", revealedAt: now - 1000 * 60 * 14, postsCount: 28, outcome: "won", hype: 312, preview: "🧠" },
  { id: "r3", goalId: "g3", userId: "u3", revealedAt: now - 1000 * 60 * 47, postsCount: 18, outcome: "missed", hype: 198, preview: "💀" },
  { id: "r4", goalId: "g1", userId: "u1", revealedAt: now - 1000 * 60 * 92, postsCount: 23, outcome: "won", hype: 511, preview: "💻" },
];

export const categories: GoalCategory[] = ["Career", "Fitness", "Creative", "Academic", "Personal", "Side Hustle", "Mental Health"];
