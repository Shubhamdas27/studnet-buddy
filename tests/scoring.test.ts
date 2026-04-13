import { describe, expect, it } from "vitest";

import { calculateStreak, getPointsForDifficulty } from "../src/lib/scoring";

describe("getPointsForDifficulty", () => {
  it("returns weighted points for each difficulty", () => {
    expect(getPointsForDifficulty("EASY")).toBe(10);
    expect(getPointsForDifficulty("MEDIUM")).toBe(20);
    expect(getPointsForDifficulty("HARD")).toBe(30);
  });
});

describe("calculateStreak", () => {
  it("starts streak at one when there is no previous solve", () => {
    const result = calculateStreak({
      currentStreak: 0,
      longestStreak: 0,
      lastSolvedDate: null,
      now: new Date("2026-04-13T10:00:00.000Z"),
    });

    expect(result).toEqual({
      streak: 1,
      longestStreak: 1,
      isNewSolveDay: true,
    });
  });

  it("keeps streak unchanged for same-day solves", () => {
    const result = calculateStreak({
      currentStreak: 5,
      longestStreak: 8,
      lastSolvedDate: new Date("2026-04-13T06:00:00.000Z"),
      now: new Date("2026-04-13T20:00:00.000Z"),
    });

    expect(result).toEqual({
      streak: 5,
      longestStreak: 8,
      isNewSolveDay: false,
    });
  });

  it("increments streak for consecutive day solve", () => {
    const result = calculateStreak({
      currentStreak: 4,
      longestStreak: 4,
      lastSolvedDate: new Date("2026-04-12T12:00:00.000Z"),
      now: new Date("2026-04-13T08:00:00.000Z"),
    });

    expect(result).toEqual({
      streak: 5,
      longestStreak: 5,
      isNewSolveDay: true,
    });
  });

  it("resets streak when day gap is greater than one", () => {
    const result = calculateStreak({
      currentStreak: 9,
      longestStreak: 12,
      lastSolvedDate: new Date("2026-04-10T12:00:00.000Z"),
      now: new Date("2026-04-13T08:00:00.000Z"),
    });

    expect(result).toEqual({
      streak: 1,
      longestStreak: 12,
      isNewSolveDay: true,
    });
  });
});
