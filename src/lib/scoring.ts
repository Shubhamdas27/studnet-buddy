import type { Difficulty } from "@prisma/client";

import { POINTS_BY_DIFFICULTY } from "./constants";

type StreakInput = {
  currentStreak: number;
  longestStreak: number;
  lastSolvedDate: Date | null;
  now: Date;
};

type StreakResult = {
  streak: number;
  longestStreak: number;
  isNewSolveDay: boolean;
};

export function getPointsForDifficulty(difficulty: Difficulty): number {
  return POINTS_BY_DIFFICULTY[difficulty] ?? 0;
}

function toUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function calculateStreak(input: StreakInput): StreakResult {
  const today = toUtcDay(input.now);

  if (!input.lastSolvedDate) {
    return {
      streak: 1,
      longestStreak: Math.max(input.longestStreak, 1),
      isNewSolveDay: true,
    };
  }

  const lastSolvedDay = toUtcDay(input.lastSolvedDate);
  const difference = today.getTime() - lastSolvedDay.getTime();
  const oneDayMs = 24 * 60 * 60 * 1000;

  if (difference === 0) {
    return {
      streak: input.currentStreak,
      longestStreak: input.longestStreak,
      isNewSolveDay: false,
    };
  }

  if (difference === oneDayMs) {
    const nextStreak = input.currentStreak + 1;
    return {
      streak: nextStreak,
      longestStreak: Math.max(input.longestStreak, nextStreak),
      isNewSolveDay: true,
    };
  }

  return {
    streak: 1,
    longestStreak: Math.max(input.longestStreak, 1),
    isNewSolveDay: true,
  };
}
