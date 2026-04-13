import { describe, expect, it } from "vitest";

import { rankLeaderboard } from "../src/lib/leaderboard";

describe("rankLeaderboard", () => {
  it("sorts by points, solved count, streak, then userId", () => {
    const ranked = rankLeaderboard([
      {
        userId: "u-2",
        handle: "b",
        name: "B",
        collegeName: "X",
        points: 120,
        solvedCount: 10,
        streak: 3,
      },
      {
        userId: "u-1",
        handle: "a",
        name: "A",
        collegeName: "X",
        points: 120,
        solvedCount: 10,
        streak: 3,
      },
      {
        userId: "u-3",
        handle: "c",
        name: "C",
        collegeName: "Y",
        points: 120,
        solvedCount: 9,
        streak: 10,
      },
      {
        userId: "u-4",
        handle: "d",
        name: "D",
        collegeName: "Z",
        points: 99,
        solvedCount: 50,
        streak: 50,
      },
    ]);

    expect(ranked.map((entry) => entry.userId)).toEqual([
      "u-1",
      "u-2",
      "u-3",
      "u-4",
    ]);
  });

  it("assigns same rank for tied entries", () => {
    const ranked = rankLeaderboard([
      {
        userId: "u-1",
        handle: "a",
        name: "A",
        collegeName: null,
        points: 100,
        solvedCount: 10,
        streak: 4,
      },
      {
        userId: "u-2",
        handle: "b",
        name: "B",
        collegeName: null,
        points: 100,
        solvedCount: 10,
        streak: 4,
      },
      {
        userId: "u-3",
        handle: "c",
        name: "C",
        collegeName: null,
        points: 99,
        solvedCount: 20,
        streak: 9,
      },
    ]);

    expect(ranked[0].rank).toBe(1);
    expect(ranked[1].rank).toBe(1);
    expect(ranked[2].rank).toBe(3);
  });
});
