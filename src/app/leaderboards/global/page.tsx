import { GlassCard } from "@/components/ui/glass-card";
import { rankLeaderboard } from "@/lib/leaderboard";
import { prisma } from "@/lib/prisma";

export default async function GlobalLeaderboardPage() {
  const users = await prisma.user.findMany({
    orderBy: [{ points: "desc" }, { updatedAt: "asc" }],
    take: 100,
    select: {
      id: true,
      handle: true,
      name: true,
      points: true,
      streak: true,
      college: {
        select: {
          name: true,
        },
      },
    },
  });

  const solved = await prisma.submission.findMany({
    where: {
      userId: {
        in: users.map((user) => user.id),
      },
      verdict: "AC",
    },
    select: {
      userId: true,
      problemId: true,
    },
    distinct: ["userId", "problemId"],
  });

  const solvedByUser = solved.reduce<Record<string, number>>(
    (accumulator, entry) => ({
      ...accumulator,
      [entry.userId]: (accumulator[entry.userId] ?? 0) + 1,
    }),
    {},
  );

  const ranked = rankLeaderboard(
    users.map((user) => ({
      userId: user.id,
      handle: user.handle,
      name: user.name,
      collegeName: user.college?.name ?? null,
      points: user.points,
      solvedCount: solvedByUser[user.id] ?? 0,
      streak: user.streak,
    })),
  );

  return (
    <div className="space-y-6">
      <section>
        <h1 className="section-title">Global Leaderboard</h1>
        <p className="text-sm text-zinc-400">
          Top coders across all colleges based on points, solved count, and
          streak.
        </p>
      </section>

      <GlassCard className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-[#222] text-left text-zinc-400">
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Handle</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">College</th>
              <th className="px-4 py-3">Points</th>
              <th className="px-4 py-3">Solved</th>
              <th className="px-4 py-3">Streak</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((entry) => (
              <tr
                key={entry.userId}
                className="border-b border-[#151515] text-zinc-200 hover:bg-white/5"
              >
                <td className="px-4 py-3 font-semibold text-[#df7afe]">
                  #{entry.rank}
                </td>
                <td className="px-4 py-3">@{entry.handle}</td>
                <td className="px-4 py-3">{entry.name ?? "Anonymous"}</td>
                <td className="px-4 py-3 text-zinc-300">
                  {entry.collegeName ?? "—"}
                </td>
                <td className="px-4 py-3 font-semibold text-zinc-100">
                  {entry.points}
                </td>
                <td className="px-4 py-3">{entry.solvedCount}</td>
                <td className="px-4 py-3">🔥 {entry.streak}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
}
