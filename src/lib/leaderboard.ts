export type LeaderboardEntry = {
  userId: string;
  handle: string;
  name: string | null;
  collegeName: string | null;
  points: number;
  solvedCount: number;
  streak: number;
};

export type RankedLeaderboardEntry = LeaderboardEntry & {
  rank: number;
};

export function rankLeaderboard(
  entries: LeaderboardEntry[],
): RankedLeaderboardEntry[] {
  const sorted = [...entries].sort((left, right) => {
    if (right.points !== left.points) {
      return right.points - left.points;
    }

    if (right.solvedCount !== left.solvedCount) {
      return right.solvedCount - left.solvedCount;
    }

    if (right.streak !== left.streak) {
      return right.streak - left.streak;
    }

    return left.userId.localeCompare(right.userId);
  });

  let currentRank = 0;
  let previous: LeaderboardEntry | null = null;

  return sorted.map((entry, index) => {
    if (
      !previous ||
      previous.points !== entry.points ||
      previous.solvedCount !== entry.solvedCount ||
      previous.streak !== entry.streak
    ) {
      currentRank = index + 1;
    }

    previous = entry;

    return {
      ...entry,
      rank: currentRank,
    };
  });
}
