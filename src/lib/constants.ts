import type { Difficulty } from "@prisma/client";

export const BRAND = {
  background: "#000000",
  purple: "#814ac8",
  pink: "#df7afe",
  glass: "rgba(255,255,255,0.05)",
  border: "rgb(34,34,34)",
};

export const SUPPORTED_LANGUAGES = [
  "cpp",
  "java",
  "python",
  "javascript",
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  cpp: "C++17",
  java: "Java 17",
  python: "Python 3",
  javascript: "JavaScript (Node.js)",
};

export const POINTS_BY_DIFFICULTY: Record<Difficulty, number> = {
  EASY: 10,
  MEDIUM: 20,
  HARD: 30,
};

export const BADGE_RULES = {
  STREAK_10: "streak_10",
  SOLVED_50: "solved_50",
  SOLVED_100: "solved_100",
  CONTEST_ROOKIE: "contest_rookie",
} as const;
